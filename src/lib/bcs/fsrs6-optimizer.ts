import {
  computeParameters,
  convertCsvToFsrsItems,
} from "@open-spaced-repetition/binding";
import {
  FSRS6Model,
  prepareFSRS6Parameters,
  type RatingValue,
} from "./fsrs6";

export interface RevlogCsvRow {
  cardId: string;
  reviewedAt: Date;
  rating: number;
  stateBefore: number;
  reviewDurationMs: number | null;
}

export interface OptimizerRevlogRow extends RevlogCsvRow {
  elapsedDays: number;
}

export interface Fsrs6OptimizationResult {
  adopted: boolean;
  weights: number[];
  revlogCount: number;
  itemCount: number;
  currentLogLoss: number | null;
  candidateLogLoss: number | null;
  message: string;
}

/**
 * Formats chronological review logs into Open Spaced Repetition's canonical CSV
 * (`card_id,review_time,review_rating,review_state,review_duration`).
 */
export function buildFsrsRevlogCsv(revlogs: readonly RevlogCsvRow[]): string {
  const sorted = [...revlogs].sort(
    (a, b) => a.reviewedAt.getTime() - b.reviewedAt.getTime()
  );
  const lines = [
    "card_id,review_time,review_rating,review_state,review_duration",
    ...sorted.map(
      (r) =>
        `${r.cardId},${r.reviewedAt.getTime()},${r.rating},${r.stateBefore},${
          r.reviewDurationMs ?? 0
        }`
    ),
  ];
  return lines.join("\n");
}

/**
 * Optimizes the 21 FSRS-6 parameters via @open-spaced-repetition/binding (Rust fsrs-rs),
 * explicitly pinned to `modelVersion: "FSRS-6"` (never FSRS-7), and applies Anki's
 * binary cross-entropy log-loss safety gate before adopting candidate weights.
 */
export async function optimizeFsrs6ParametersFromRevlogs(params: {
  revlogs: readonly OptimizerRevlogRow[];
  currentWeights: readonly number[];
  timezone: string;
  rolloverHour: number;
  numRelearningSteps: number;
}): Promise<Fsrs6OptimizationResult> {
  const sorted = [...params.revlogs].sort(
    (a, b) => a.reviewedAt.getTime() - b.reviewedAt.getTime()
  );
  const csv = buildFsrsRevlogCsv(sorted);
  const items = convertCsvToFsrsItems(
    Buffer.from(csv, "utf8"),
    params.rolloverHour,
    params.timezone,
    "FSRS-6"
  );

  if (items.length < 16) {
    return {
      adopted: false,
      weights: [...params.currentWeights],
      revlogCount: sorted.length,
      itemCount: items.length,
      currentLogLoss: null,
      candidateLogLoss: null,
      message: `Need at least 16 multi-day review items to personalize FSRS-6 weights (currently ${items.length}). Retained active weights.`,
    };
  }

  const numRelearningSteps = Math.max(1, params.numRelearningSteps);
  const trained = await computeParameters(items, {
    modelVersion: "FSRS-6",
    enableShortTerm: true,
    numRelearningSteps,
  });

  const clipped = prepareFSRS6Parameters(trained, {
    numRelearningSteps,
    enableShortTerm: true,
    clip: true,
  });

  const byCard = new Map<
    string,
    Array<{ elapsedDays: number; rating: RatingValue }>
  >();
  for (const r of sorted) {
    if (r.rating < 1 || r.rating > 4) continue;
    const arr = byCard.get(r.cardId) ?? [];
    arr.push({
      elapsedDays: r.elapsedDays,
      rating: r.rating as RatingValue,
    });
    byCard.set(r.cardId, arr);
  }
  const seqs = Array.from(byCard.values());

  const currentEval = new FSRS6Model(params.currentWeights).evaluateRevlogLogLoss(
    seqs
  );
  const candidateEval = new FSRS6Model(clipped).evaluateRevlogLogLoss(seqs);

  if (
    candidateEval.evaluatedCount > 0 &&
    Number.isFinite(candidateEval.logLoss) &&
    candidateEval.logLoss < currentEval.logLoss - 1e-6
  ) {
    return {
      adopted: true,
      weights: clipped,
      revlogCount: sorted.length,
      itemCount: items.length,
      currentLogLoss: currentEval.logLoss,
      candidateLogLoss: candidateEval.logLoss,
      message: `Optimized 21 FSRS-6 weights on ${items.length} items (log-loss improved ${currentEval.logLoss.toFixed(4)} -> ${candidateEval.logLoss.toFixed(4)}).`,
    };
  }

  return {
    adopted: false,
    weights: [...params.currentWeights],
    revlogCount: sorted.length,
    itemCount: items.length,
    currentLogLoss: Number.isFinite(currentEval.logLoss)
      ? currentEval.logLoss
      : null,
    candidateLogLoss: Number.isFinite(candidateEval.logLoss)
      ? candidateEval.logLoss
      : null,
    message: `Retained active weights: candidate log-loss (${
      Number.isFinite(candidateEval.logLoss)
        ? candidateEval.logLoss.toFixed(4)
        : "N/A"
    }) did not improve on current (${
      Number.isFinite(currentEval.logLoss)
        ? currentEval.logLoss.toFixed(4)
        : "N/A"
    }).`,
  };
}
