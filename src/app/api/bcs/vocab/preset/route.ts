import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsVocabPresets,
  bcsVocabRevlogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  FSRS6_DEFAULT_PARAMETERS,
  FSRS6Model,
  prepareFSRS6Parameters,
  validateIntradayStepsSecs,
  type RatingValue,
} from "@/lib/bcs/fsrs6";
import {
  optimizeFsrs6ParametersFromRevlogs,
  type Fsrs6OptimizationResult,
} from "@/lib/bcs/fsrs6-optimizer";
import { ensureUserVocabPreset } from "@/lib/bcs/vocab-server";

const presetPatchZ = z.object({
  desiredRetention: z.number().min(0.7).max(0.97).optional(),
  campaignStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  backlogRecoveryMode: z.boolean().optional(),
  enableFuzz: z.boolean().optional(),
  learningStepsSecs: z.array(z.number()).max(4).optional(),
  relearningStepsSecs: z.array(z.number()).max(3).optional(),
  weights: z.array(z.number().finite()).optional(),
  resetDefaultWeights: z.boolean().optional(),
  optimizeWeights: z.boolean().optional(),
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

  try {
    if (d.learningStepsSecs !== undefined) {
      updateSet.learningStepsSecs = validateIntradayStepsSecs(
        d.learningStepsSecs,
        "learningStepsSecs"
      );
    }
    if (d.relearningStepsSecs !== undefined) {
      updateSet.relearningStepsSecs = validateIntradayStepsSecs(
        d.relearningStepsSecs,
        "relearningStepsSecs"
      );
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Invalid intraday step config.",
      },
      { status: 400 }
    );
  }

  const effectiveRelearningLen = Math.max(
    1,
    (
      (updateSet.relearningStepsSecs as number[] | undefined) ??
      preset.relearningStepsSecs ?? [600]
    ).length
  );

  let optimization: Fsrs6OptimizationResult | undefined;

  if (d.resetDefaultWeights) {
    updateSet.weights = [...FSRS6_DEFAULT_PARAMETERS];
    updateSet.lastOptimizedAt = null;
    updateSet.optimizedRevlogCount = 0;
  } else if (d.optimizeWeights) {
    const [settingsRows, revRows] = await Promise.all([
      db
        .select({
          timezone: userSettings.timezone,
          dayCutoffHour: userSettings.dayCutoffHour,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, owner.userId))
        .limit(1),
      db
        .select({
          cardId: bcsVocabRevlogs.cardId,
          reviewedAt: bcsVocabRevlogs.reviewedAt,
          rating: bcsVocabRevlogs.rating,
          stateBefore: bcsVocabRevlogs.stateBefore,
          elapsedDays: bcsVocabRevlogs.elapsedDays,
          reviewDurationMs: bcsVocabRevlogs.reviewDurationMs,
        })
        .from(bcsVocabRevlogs)
        .where(eq(bcsVocabRevlogs.userId, owner.userId))
        .orderBy(asc(bcsVocabRevlogs.reviewedAt)),
    ]);

    optimization = await optimizeFsrs6ParametersFromRevlogs({
      revlogs: revRows,
      currentWeights: preset.weights ?? [...FSRS6_DEFAULT_PARAMETERS],
      timezone: settingsRows[0]?.timezone ?? "Asia/Dhaka",
      rolloverHour: settingsRows[0]?.dayCutoffHour ?? 4,
      numRelearningSteps: effectiveRelearningLen,
    });

    if (optimization.adopted) {
      updateSet.weights = optimization.weights;
      updateSet.lastOptimizedAt = now;
      updateSet.optimizedRevlogCount = optimization.revlogCount;
    }
  } else if (d.weights) {
    let clippedWeights: number[];
    try {
      clippedWeights = prepareFSRS6Parameters(d.weights, {
        numRelearningSteps: effectiveRelearningLen,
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
        nextEval.logLoss >= currentEval.logLoss
      ) {
        return NextResponse.json(
          {
            error: `Safety gate rejected weights: new log-loss (${nextEval.logLoss.toFixed(
              4
            )}) did not improve on current (${currentEval.logLoss.toFixed(4)}).`,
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

  return NextResponse.json(
    optimization ? { preset: updated, optimization } : { preset: updated }
  );
}
