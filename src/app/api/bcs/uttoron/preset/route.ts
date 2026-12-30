import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsUttoronPresets, bcsUttoronRevlogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  FSRS6Model,
  FSRS6_DEFAULT_PARAMETERS,
  prepareFSRS6Parameters,
  type RatingValue,
} from "@/lib/bcs/fsrs6";
import { ensureUserUttoronPreset } from "@/lib/bcs/uttoron-server";

const presetPatchSchema = z.object({
  desiredRetentionCore: z.number().min(0.75).max(0.97).optional(),
  desiredRetentionConfusion: z.number().min(0.75).max(0.97).optional(),
  maximumInterval: z.number().int().min(30).max(36500).optional(),
  dailyNewCardsCap: z.number().int().min(0).max(60).optional(),
  hardDeckCeiling: z.number().int().min(1000).max(15000).optional(),
  campaignStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  campaignMonthsTarget: z.number().int().min(6).max(18).optional(),
  ramadanMode: z.boolean().optional(),
  backlogRecoveryMode: z.boolean().optional(),
  enableFuzz: z.boolean().optional(),
  holidayDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(60).optional(),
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

  const parsed = presetPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const preset = await ensureUserUttoronPreset(owner.userId);
  const d = parsed.data;
  const now = new Date();

  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.desiredRetentionCore !== undefined)
    updateSet.desiredRetentionCore =
      Math.round(d.desiredRetentionCore * 100) / 100;
  if (d.desiredRetentionConfusion !== undefined)
    updateSet.desiredRetentionConfusion =
      Math.round(d.desiredRetentionConfusion * 100) / 100;
  if (d.maximumInterval !== undefined)
    updateSet.maximumInterval = d.maximumInterval;
  if (d.dailyNewCardsCap !== undefined)
    updateSet.dailyNewCardsCap = d.dailyNewCardsCap;
  if (d.hardDeckCeiling !== undefined)
    updateSet.hardDeckCeiling = d.hardDeckCeiling;
  if (d.campaignStartDate !== undefined)
    updateSet.campaignStartDate = d.campaignStartDate;
  if (d.campaignMonthsTarget !== undefined)
    updateSet.campaignMonthsTarget = d.campaignMonthsTarget;
  if (d.ramadanMode !== undefined) updateSet.ramadanMode = d.ramadanMode;
  if (d.backlogRecoveryMode !== undefined)
    updateSet.backlogRecoveryMode = d.backlogRecoveryMode;
  if (d.enableFuzz !== undefined) updateSet.enableFuzz = d.enableFuzz;
  if (d.holidayDates !== undefined) updateSet.holidayDates = d.holidayDates;

  if (d.resetDefaultWeights) {
    updateSet.weights = [...FSRS6_DEFAULT_PARAMETERS];
    updateSet.lastOptimizedAt = null;
    updateSet.optimizedRevlogCount = 0;
  } else if (d.weights) {
    let clipped: number[];
    try {
      clipped = prepareFSRS6Parameters(d.weights, {
        numRelearningSteps: Math.max(
          1,
          (preset.relearningStepsSecs ?? [900]).length
        ),
      });
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error ? err.message : "Invalid FSRS-6 parameters",
        },
        { status: 400 }
      );
    }

    const revlogs = await db
      .select({
        cardId: bcsUttoronRevlogs.cardId,
        elapsedDays: bcsUttoronRevlogs.elapsedDays,
        rating: bcsUttoronRevlogs.rating,
      })
      .from(bcsUttoronRevlogs)
      .where(eq(bcsUttoronRevlogs.userId, owner.userId))
      .orderBy(asc(bcsUttoronRevlogs.reviewedAt));

    if (revlogs.length >= 200) {
      const byCard = new Map<
        string,
        Array<{ elapsedDays: number; rating: RatingValue }>
      >();
      for (const r of revlogs) {
        const arr = byCard.get(r.cardId) ?? [];
        arr.push({
          elapsedDays: r.elapsedDays,
          rating: r.rating as RatingValue,
        });
        byCard.set(r.cardId, arr);
      }
      const seqs = Array.from(byCard.values());
      const curModel = new FSRS6Model(
        preset.weights ?? [...FSRS6_DEFAULT_PARAMETERS]
      );
      const nextModel = new FSRS6Model(clipped);
      const curEval = curModel.evaluateRevlogLogLoss(seqs);
      const nextEval = nextModel.evaluateRevlogLogLoss(seqs);

      if (curEval.evaluatedCount > 0 && nextEval.logLoss > curEval.logLoss) {
        return NextResponse.json(
          {
            error: `Log-loss safety gate rejected weights (${nextEval.logLoss.toFixed(
              4
            )} > current ${curEval.logLoss.toFixed(4)}).`,
          },
          { status: 400 }
        );
      }
    }

    updateSet.weights = clipped;
    updateSet.lastOptimizedAt = now;
    updateSet.optimizedRevlogCount = revlogs.length;
  }

  const [updated] = await db
    .update(bcsUttoronPresets)
    .set(updateSet)
    .where(eq(bcsUttoronPresets.id, preset.id))
    .returning();

  return NextResponse.json({ preset: updated });
}
