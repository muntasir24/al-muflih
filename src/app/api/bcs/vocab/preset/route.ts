import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsVocabPresets, bcsVocabRevlogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  FSRS6Model,
  prepareFSRS6Parameters,
  type RatingValue,
} from "@/lib/bcs/fsrs6";
import { ensureUserVocabPreset } from "@/lib/bcs/vocab-server";

const presetPatchZ = z.object({
  desiredRetention: z.number().min(0.7).max(0.97).optional(),
  campaignStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  backlogRecoveryMode: z.boolean().optional(),
  enableFuzz: z.boolean().optional(),
  weights: z.array(z.number().finite()).optional(),
  resetDefaultWeights: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = presetPatchZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const preset = await ensureUserVocabPreset(owner.userId);
  const d = parsed.data;
  const now = new Date();

  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.desiredRetention !== undefined) {
    updateSet.desiredRetention = Math.round(d.desiredRetention * 100) / 100;
  }
  if (d.campaignStartDate !== undefined) {
    updateSet.campaignStartDate = d.campaignStartDate;
  }
  if (d.backlogRecoveryMode !== undefined) {
    updateSet.backlogRecoveryMode = d.backlogRecoveryMode;
  }
  if (d.enableFuzz !== undefined) {
    updateSet.enableFuzz = d.enableFuzz;
  }

  if (d.resetDefaultWeights) {
    updateSet.weights = prepareFSRS6Parameters(undefined, { clip: true });
    updateSet.lastOptimizedAt = now;
  } else if (d.weights) {
    let clippedWeights: number[];
    try {
      clippedWeights = prepareFSRS6Parameters(d.weights, {
        numRelearningSteps: Math.max(1, preset.relearningStepsSecs.length),
        clip: true,
      });
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Invalid FSRS-6 parameter array.",
        },
        { status: 400 }
      );
    }

    // Safety Gate: compare log-loss against current weights when revlogs exist
    const revRows = await db
      .select({
        cardId: bcsVocabRevlogs.cardId,
        elapsedDays: bcsVocabRevlogs.elapsedDays,
        rating: bcsVocabRevlogs.rating,
      })
      .from(bcsVocabRevlogs)
      .where(eq(bcsVocabRevlogs.userId, owner.userId))
      .orderBy(asc(bcsVocabRevlogs.reviewedAt));

    if (revRows.length >= 200) {
      const byCard = new Map<
        string,
        Array<{ elapsedDays: number; rating: RatingValue }>
      >();
      for (const r of revRows) {
        const arr = byCard.get(r.cardId) ?? [];
        arr.push({
          elapsedDays: r.elapsedDays,
          rating: r.rating as RatingValue,
        });
        byCard.set(r.cardId, arr);
      }
      const seqs = Array.from(byCard.values());
      const currentEval = new FSRS6Model(preset.weights).evaluateRevlogLogLoss(
        seqs
      );
      const nextEval = new FSRS6Model(clippedWeights).evaluateRevlogLogLoss(
        seqs
      );
      if (
        nextEval.evaluatedCount > 0 &&
        nextEval.logLoss > currentEval.logLoss
      ) {
        return NextResponse.json(
          {
            error: `Safety gate rejected weights: new log-loss (${nextEval.logLoss.toFixed(
              4
            )}) is worse than current (${currentEval.logLoss.toFixed(4)}).`,
          },
          { status: 400 }
        );
      }
      updateSet.optimizedRevlogCount = revRows.length;
    }

    updateSet.weights = clippedWeights;
    updateSet.lastOptimizedAt = now;
  }

  const [updated] = await db
    .update(bcsVocabPresets)
    .set(updateSet)
    .where(eq(bcsVocabPresets.id, preset.id))
    .returning();

  return NextResponse.json({ preset: updated });
}
