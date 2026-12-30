// ============================================================================
// FSRS-6 Core Algorithm + Anki-Parity Scheduler (Zero-Dependency TypeScript)
// Matches: FSRS-6 specification (21 parameters), fsrs-rs 6.6.2 / PR #479,
// py-fsrs >= 6.3.2, and Anki rslib/src/scheduler/states/*.rs
// ============================================================================

export const Rating = {
  Again: 1,
  Hard: 2,
  Good: 3,
  Easy: 4,
} as const;

export type RatingValue = (typeof Rating)[keyof typeof Rating];

export const CardState = {
  New: 0,
  Learning: 1,
  Review: 2,
  Relearning: 3,
} as const;

export type CardStateValue = (typeof CardState)[keyof typeof CardState];

/**
 * Official 21 FSRS-6 default parameters (fitted on hundreds of millions of reviews).
 */
export const FSRS6_DEFAULT_PARAMETERS: readonly number[] = Object.freeze([
  0.212, 1.2931, 2.3065, 8.2956, // w0..w3: initial stability (Again..Easy)
  6.4133, 0.8334, 3.0194, 0.001, // w4..w7: initial D, D slope, delta scale, mean reversion
  1.8722, 0.1666, 0.796, // w8..w10: post-recall S growth
  1.4835, 0.0614, 0.2629, 1.6483, // w11..w14: post-lapse S
  0.6014, 1.8729, // w15..w16: Hard penalty, Easy bonus
  0.5425, 0.0912, 0.0658, // w17..w19: same-day S update
  0.1542, // w20: trainable power-law decay
]);

export const FSRS6_DEFAULT_DECAY = 0.1542;
export const S_MIN = 0.001;
export const S_MAX = 36500.0;
export const D_MIN = 1.0;
export const D_MAX = 10.0;

const PARAM_MIN: readonly number[] = [
  0.0001, 0.0001, 0.0001, 0.0001,
  1.0, 0.001, 0.001, 0.001,
  0.0, 0.0, 0.001,
  0.001, 0.001, 0.001, 0.0,
  0.0, 1.0,
  0.0, 0.0, 0.01,
  0.1,
];

const PARAM_MAX: readonly number[] = [
  100.0, 100.0, 100.0, 100.0,
  10.0, 4.0, 4.0, 0.75,
  4.5, 0.8, 3.5,
  5.0, 0.25, 0.9, 4.0,
  1.0, 6.0,
  2.0, 2.0, 0.8,
  0.8,
];

export interface MemoryState {
  stability: number;
  difficulty: number;
}

export interface RawNextState {
  memory: MemoryState;
  intervalDays: number;
}

export interface RawNextStates {
  again: RawNextState;
  hard: RawNextState;
  good: RawNextState;
  easy: RawNextState;
}

export interface Card {
  id: string;
  state: CardStateValue;
  step: number | null;
  stability: number | null;
  difficulty: number | null;
  dueAt: Date;
  dueStudyDay: number | null;
  lastReviewAt: Date | null;
  scheduledDays: number;
  reps: number;
  lapses: number;
  leeched: boolean;
}

export interface ReviewLog {
  cardId: string;
  rating: RatingValue;
  stateBefore: CardStateValue;
  reviewedAt: Date;
  elapsedDays: number;
  scheduledDays: number;
  scheduledSecs: number;
  stabilityBefore: number | null;
  difficultyBefore: number | null;
  stabilityAfter: number;
  difficultyAfter: number;
  reviewDurationMs?: number;
}

export interface SchedulerOptions {
  parameters?: readonly number[];
  clipParameters?: boolean;
  desiredRetention?: number;
  maximumInterval?: number;
  learningStepsSecs?: readonly number[];
  relearningStepsSecs?: readonly number[];
  allowShortTermFSRS?: boolean;
  enableFuzz?: boolean;
  enforceMonotonicity?: boolean;
  hardSameDayFloor?: boolean;
  timezone?: string;
  rolloverHour?: number;
  leechThreshold?: number;
  loadBalancer?: (
    minDays: number,
    maxDays: number,
    reviewDate: Date,
    preferredDay?: number
  ) => number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Accepts 21 FSRS-6 weights or 19 FSRS-5 weights (migrated via w19=0.0, w20=0.5),
 * rejects 34-parameter FSRS-7 arrays, validates finiteness, and applies
 * fsrs-rs parameter_clipper.rs bounds including the derived w17/w18 ceiling.
 */
export function prepareFSRS6Parameters(
  rawParams?: readonly number[],
  options?: { numRelearningSteps?: number; enableShortTerm?: boolean; clip?: boolean }
): number[] {
  const enableShortTerm = options?.enableShortTerm ?? true;
  const numRelearningSteps = Math.max(1, options?.numRelearningSteps ?? 1);
  const shouldClip = options?.clip ?? true;
  const isMigratedFsrs5 = rawParams?.length === 19;

  let w: number[];
  if (!rawParams || rawParams.length === 0) {
    w = [...FSRS6_DEFAULT_PARAMETERS];
  } else if (isMigratedFsrs5) {
    w = [...rawParams, 0.0, 0.5];
  } else if (rawParams.length === 21) {
    w = [...rawParams];
  } else {
    throw new Error(
      `Expected 21 FSRS-6 parameters (or 19 FSRS-5 parameters), received ${rawParams.length}. ` +
        `Note: 34-parameter arrays belong to FSRS-7, not FSRS-6.`
    );
  }

  for (let i = 0; i < 21; i++) {
    if (!Number.isFinite(w[i])) {
      throw new Error(`FSRS-6 parameter w[${i}] is not finite: ${w[i]}`);
    }
  }

  if (!shouldClip) return w;

  // Clamp independent weights first so Math.log never produces NaN/-Infinity
  for (let i = 0; i < 21; i++) {
    if (i === 17 || i === 18) continue;
    const minVal =
      i === 19 && (!enableShortTerm || isMigratedFsrs5) ? 0.0 : PARAM_MIN[i];
    w[i] = clamp(w[i], minVal, PARAM_MAX[i]);
  }

  const numerator = -(
    Math.log(w[11]) +
    Math.log(Math.pow(2, w[13]) - 1) +
    0.3 * w[14]
  );
  const maxW17W18 = Math.min(
    Math.sqrt(Math.max(0, numerator / numRelearningSteps)),
    2.0
  );
  w[17] = clamp(w[17], 0.0, maxW17W18);
  w[18] = clamp(w[18], 0.0, maxW17W18);

  return w;
}

/**
 * Returns an integer study-day ordinal (days since 1970-01-01) in the user's
 * local timezone using rolloverHour (default 4 AM). DST-safe across transitions.
 */
export function getStudyDayNumber(
  date: Date,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")!.value);
  const month = Number(parts.find((p) => p.type === "month")!.value);
  const day = Number(parts.find((p) => p.type === "day")!.value);
  const hour = Number(parts.find((p) => p.type === "hour")!.value) % 24;

  const calendarDay = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  return hour < rolloverHour ? calendarDay - 1 : calendarDay;
}

export function elapsedStudyDays(
  lastReviewAt: Date | null,
  now: Date,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): number {
  if (!lastReviewAt) return 0;
  return Math.max(
    0,
    getStudyDayNumber(now, timezone, rolloverHour) -
      getStudyDayNumber(lastReviewAt, timezone, rolloverHour)
  );
}

// ============================================================================
// Pure FSRS-6 Mathematical Engine
// ============================================================================

export class FSRS6Model {
  readonly w: readonly number[];
  readonly decay: number;
  readonly factor: number;
  readonly hardSameDayFloor: boolean;
  readonly enableShortTerm: boolean;

  constructor(
    parameters?: readonly number[],
    options?: {
      hardSameDayFloor?: boolean;
      clipParameters?: boolean;
      numRelearningSteps?: number;
      enableShortTerm?: boolean;
    }
  ) {
    this.enableShortTerm = options?.enableShortTerm ?? true;
    this.w = prepareFSRS6Parameters(parameters, {
      clip: options?.clipParameters ?? false,
      numRelearningSteps: options?.numRelearningSteps ?? 1,
      enableShortTerm: this.enableShortTerm,
    });
    this.decay = -this.w[20];
    this.factor = Math.pow(0.9, 1.0 / this.decay) - 1.0;
    this.hardSameDayFloor = options?.hardSameDayFloor ?? true;
  }

  private clampS(s: number): number {
    return clamp(s, S_MIN, S_MAX);
  }

  private clampD(d: number): number {
    return clamp(d, D_MIN, D_MAX);
  }

  /** R(t, S) = (1 + factor * t / S)^(-w20). Exact identity: R(S, S) = 0.9. */
  retrievability(elapsedDays: number, stability: number): number {
    if (stability <= 0) return 0;
    const t = Math.max(0, elapsedDays);
    return Math.pow(1.0 + this.factor * (t / stability), this.decay);
  }

  /** Continuous interval I(r, S) in days. Exact identity: I(0.9, S) = S. */
  nextIntervalRaw(stability: number, desiredRetention: number): number {
    return (
      (stability / this.factor) * (Math.pow(desiredRetention, 1.0 / this.decay) - 1.0)
    );
  }

  /** Initial stability S0(G) = clampS(w[G - 1]). */
  initStability(rating: RatingValue): number {
    return this.clampS(this.w[rating - 1]);
  }

  /** Unclamped D0(G) = w4 - exp(w5 * (G - 1)) + 1. Must stay unclamped for mean reversion. */
  initDifficultyRaw(rating: RatingValue): number {
    return this.w[4] - Math.exp(this.w[5] * (rating - 1)) + 1.0;
  }

  /** Clamped initial difficulty in [1, 10]. */
  initDifficulty(rating: RatingValue): number {
    return this.clampD(this.initDifficultyRaw(rating));
  }

  /** Linear damping + mean reversion toward UNCLAMPED D0(4). */
  nextDifficulty(difficulty: number, rating: RatingValue): number {
    const deltaD = -this.w[6] * (rating - 3);
    const damped = difficulty + (deltaD * (10.0 - difficulty)) / 9.0;
    const targetD0Easy = this.initDifficultyRaw(Rating.Easy);
    const reverted = this.w[7] * targetD0Easy + (1.0 - this.w[7]) * damped;
    return this.clampD(reverted);
  }

  /** Same-day (t = 0) stability update for all ratings including Again. */
  shortTermStability(stability: number, rating: RatingValue): number {
    let sInc =
      Math.exp(this.w[17] * (rating - 3 + this.w[18])) *
      Math.pow(stability, -this.w[19]);
    const applyFloor = this.hardSameDayFloor
      ? rating >= Rating.Hard
      : rating >= Rating.Good;
    if (applyFloor) {
      sInc = Math.max(sInc, 1.0);
    }
    return this.clampS(stability * sInc);
  }

  /** Multi-day (t >= 1) recall stability for Hard, Good, Easy. */
  nextRecallStability(
    difficulty: number,
    stability: number,
    retrievability: number,
    rating: RatingValue
  ): number {
    const hardPenalty = rating === Rating.Hard ? this.w[15] : 1.0;
    const easyBonus = rating === Rating.Easy ? this.w[16] : 1.0;
    const growth =
      Math.exp(this.w[8]) *
      (11.0 - difficulty) *
      Math.pow(stability, -this.w[9]) *
      Math.expm1(this.w[10] * (1.0 - retrievability)) *
      hardPenalty *
      easyBonus;
    return this.clampS(stability * (1.0 + growth));
  }

  /** Multi-day (t >= 1) post-lapse stability for Again, capped by short-term bound. */
  nextForgetStability(
    difficulty: number,
    stability: number,
    retrievability: number
  ): number {
    const sLong =
      this.w[11] *
      Math.pow(difficulty, -this.w[12]) *
      (Math.pow(stability + 1.0, this.w[13]) - 1.0) *
      Math.exp(this.w[14] * (1.0 - retrievability));
    const sCap = this.enableShortTerm
      ? stability / Math.exp(this.w[17] * this.w[18])
      : stability;
    return this.clampS(Math.min(sLong, sCap));
  }

  /** Computes the next (S, D) state for a single review transition. */
  step(
    current: MemoryState | null,
    elapsedDays: number,
    rating: RatingValue
  ): MemoryState {
    if (current === null) {
      return {
        stability: this.initStability(rating),
        difficulty: this.initDifficulty(rating),
      };
    }

    const s = this.clampS(current.stability);
    const d = this.clampD(current.difficulty);
    const dt = Math.max(0, Math.round(elapsedDays));
    const nextD = this.nextDifficulty(d, rating);

    if (dt < 1 && this.enableShortTerm) {
      return {
        stability: this.shortTermStability(s, rating),
        difficulty: nextD,
      };
    }

    const r = this.retrievability(dt, s);
    const nextS =
      rating === Rating.Again
        ? this.nextForgetStability(d, s, r)
        : this.nextRecallStability(d, s, r, rating);

    return { stability: nextS, difficulty: nextD };
  }

  /** Evaluates all 4 answer buttons at once. */
  nextStates(
    current: MemoryState | null,
    desiredRetention: number,
    elapsedDays: number
  ): RawNextStates {
    const evalBtn = (rating: RatingValue): RawNextState => {
      const memory = this.step(current, elapsedDays, rating);
      return {
        memory,
        intervalDays: this.nextIntervalRaw(memory.stability, desiredRetention),
      };
    };

    return {
      again: evalBtn(Rating.Again),
      hard: evalBtn(Rating.Hard),
      good: evalBtn(Rating.Good),
      easy: evalBtn(Rating.Easy),
    };
  }

  /** Approximate FSRS-6 state from SM-2 values when revlogs are unavailable. */
  memoryStateFromSM2(
    easeFactor: number,
    intervalDays: number,
    historicalRetention = 0.9
  ): MemoryState {
    const s = this.clampS(
      (Math.max(intervalDays, S_MIN) * this.factor) /
        (Math.pow(historicalRetention, 1.0 / this.decay) - 1.0)
    );
    const denom =
      Math.exp(this.w[8]) *
      Math.pow(s, -this.w[9]) *
      Math.expm1((1.0 - historicalRetention) * this.w[10]);
    const d = this.clampD(11.0 - (easeFactor - 1.0) / denom);
    return { stability: s, difficulty: d };
  }

  /** Rebuilds memory state cleanly by replaying chronological (elapsedDays, rating) pairs. */
  replayHistory(
    reviews: readonly { elapsedDays: number; rating: RatingValue }[],
    startingState: MemoryState | null = null
  ): MemoryState | null {
    let state = startingState;
    for (const rev of reviews) {
      state = this.step(state, rev.elapsedDays, rev.rating);
    }
    return state;
  }

  /**
   * Evaluates binary cross-entropy log-loss over multi-day card review sequences.
   * Used as a safety gate before accepting custom/optimized 21-weight arrays.
   */
  evaluateRevlogLogLoss(
    sequences: ReadonlyArray<ReadonlyArray<{ elapsedDays: number; rating: RatingValue }>>
  ): { logLoss: number; evaluatedCount: number } {
    let totalLoss = 0;
    let count = 0;

    for (const seq of sequences) {
      let state: MemoryState | null = null;
      for (const rev of seq) {
        if (state !== null && rev.elapsedDays >= 1) {
          const p = clamp(
            this.retrievability(rev.elapsedDays, state.stability),
            1e-7,
            1 - 1e-7
          );
          const y = rev.rating === Rating.Again ? 0 : 1;
          totalLoss += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
          count += 1;
        }
        state = this.step(state, rev.elapsedDays, rev.rating);
      }
    }

    return {
      logLoss: count > 0 ? totalLoss / count : Number.POSITIVE_INFINITY,
      evaluatedCount: count,
    };
  }
}

// ============================================================================
// Deterministic Anki Fuzzing (FNV-1a + Mulberry32 + Anki fuzz.rs)
// ============================================================================

const FUZZ_RANGES = [
  { start: 2.5, end: 7.0, factor: 0.15 },
  { start: 7.0, end: 20.0, factor: 0.1 },
  { start: 20.0, end: Number.POSITIVE_INFINITY, factor: 0.05 },
] as const;

export function fuzzDelta(interval: number): number {
  if (interval < 2.5) return 0.0;
  let delta = 1.0;
  for (const range of FUZZ_RANGES) {
    delta +=
      range.factor * Math.max(0.0, Math.min(interval, range.end) - range.start);
  }
  return delta;
}

export function constrainedFuzzBounds(
  interval: number,
  minimum: number,
  maximum: number
): [number, number] {
  const safeMin = Math.min(minimum, maximum);
  const clamped = clamp(interval, safeMin, maximum);
  const delta = fuzzDelta(clamped);
  let lower = clamp(Math.round(clamped - delta), safeMin, maximum);
  const upper = clamp(Math.round(clamped + delta), safeMin, maximum);
  if (upper === lower && upper > 2 && upper < maximum) {
    return [lower, lower + 1];
  }
  lower = Math.min(lower, upper);
  return [lower, upper];
}

export function withReviewFuzz(
  fuzzFactor: number | null,
  interval: number,
  minimum: number,
  maximum: number
): number {
  const safeMin = Math.min(minimum, maximum);
  if (fuzzFactor === null) {
    return clamp(Math.round(interval), safeMin, maximum);
  }
  const [lower, upper] = constrainedFuzzBounds(interval, safeMin, maximum);
  const f = clamp(fuzzFactor, 0, 1 - 1e-12);
  return Math.floor(lower + f * (1 + upper - lower));
}

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): number {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function deterministicFuzzFactor(cardId: string, reps: number): number {
  return mulberry32(fnv1a32(`${cardId}:${reps}`));
}

export function formatIntervalHuman(
  scheduledSecs: number,
  scheduledDays: number
): string {
  if (scheduledDays <= 0) {
    if (scheduledSecs < 60) {
      return `${Math.max(1, Math.round(scheduledSecs))}s`;
    }
    const mins = Math.max(1, Math.round(scheduledSecs / 60));
    if (mins < 60) return `${mins}m`;
    const hrs = Math.round(mins / 60);
    return `${hrs}h`;
  }
  if (scheduledDays < 30) return `${scheduledDays}d`;
  if (scheduledDays < 365) {
    const mo = Math.round((scheduledDays / 30) * 10) / 10;
    return `${mo}mo`;
  }
  const yr = Math.round((scheduledDays / 365) * 10) / 10;
  return `${yr}y`;
}

/**
 * Validates intraday learning/relearning steps in seconds:
 * - Each step must be finite, >= 1s, and strictly < 1 day (86400s)
 * - Steps must be strictly increasing (prevents duplicate 10m/10m or decreasing 30m/15m traps)
 */
export function validateIntradayStepsSecs(
  steps: readonly number[],
  label = "learningStepsSecs"
): number[] {
  const out: number[] = [];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (!Number.isFinite(s) || s < 1 || s >= 86_400) {
      throw new Error(
        `Invalid ${label}[${i}]=${s}. Every step must be >= 1s and strictly < 86400s (1 day).`
      );
    }
    const rounded = Math.round(s);
    if (i > 0 && rounded <= out[i - 1]) {
      throw new Error(
        `Invalid ${label}: steps must be strictly increasing (${out[i - 1]}s followed by ${rounded}s).`
      );
    }
    out.push(rounded);
  }
  return out;
}

/**
 * Computes Anki's observed True Retention % from chronological revlogs:
 * counts only each card's first cross-day (elapsedDays >= 1) review per study day,
 * mapping Again (1) = Fail and Hard/Good/Easy (2, 3, 4) = Pass.
 */
export function computeTrueRetentionFromRevlogs(
  revlogs: ReadonlyArray<{
    cardId: string;
    logDate: string;
    rating: number;
    elapsedDays: number;
  }>
): { trueRetentionPct: number | null; passedCount: number; totalCount: number } {
  const seenCardDay = new Set<string>();
  let passedCount = 0;
  let totalCount = 0;

  for (const r of revlogs) {
    if (r.elapsedDays < 1 || r.rating < 1 || r.rating > 4) continue;
    const key = `${r.cardId}:${r.logDate}`;
    if (seenCardDay.has(key)) continue;
    seenCardDay.add(key);
    totalCount += 1;
    if (r.rating >= Rating.Hard) {
      passedCount += 1;
    }
  }

  return {
    trueRetentionPct:
      totalCount > 0 ? Math.round((passedCount / totalCount) * 1000) / 10 : null,
    passedCount,
    totalCount,
  };
}

/**
 * Clamps an optional client review timestamp against server clock skew (±maxSkewMs)
 * and guarantees strict monotonicity after card.lastReviewAt.
 */
export function clampClientReviewTimestamp(
  reviewedAtClient: string | number | undefined | null,
  serverNow: Date,
  lastReviewAt: Date | null,
  maxSkewMs = 300_000
): Date {
  let candidate = serverNow;
  if (reviewedAtClient !== undefined && reviewedAtClient !== null && reviewedAtClient !== "") {
    const parsedMs =
      typeof reviewedAtClient === "number"
        ? reviewedAtClient
        : Date.parse(reviewedAtClient);
    if (
      Number.isFinite(parsedMs) &&
      Math.abs(parsedMs - serverNow.getTime()) <= maxSkewMs
    ) {
      candidate = new Date(parsedMs);
    }
  }

  if (lastReviewAt !== null && candidate.getTime() <= lastReviewAt.getTime()) {
    return new Date(Math.max(serverNow.getTime(), lastReviewAt.getTime() + 1));
  }
  return candidate;
}

// ============================================================================
// Anki-Parity Stateful Scheduler
// ============================================================================

export interface ReviewOutcome {
  card: Card;
  revlog: ReviewLog;
  scheduledSecs: number;
  scheduledDays: number;
}

export type PreviewOutcomes = Record<RatingValue, ReviewOutcome>;

export class AnkiFSRS6Scheduler {
  readonly model: FSRS6Model;
  readonly desiredRetention: number;
  readonly maximumInterval: number;
  readonly learningStepsSecs: readonly number[];
  readonly relearningStepsSecs: readonly number[];
  readonly allowShortTermFSRS: boolean;
  readonly enableFuzz: boolean;
  readonly enforceMonotonicity: boolean;
  readonly timezone: string;
  readonly rolloverHour: number;
  readonly leechThreshold: number;
  readonly loadBalancer?: (
    minDays: number,
    maxDays: number,
    reviewDate: Date,
    preferredDay?: number
  ) => number;

  constructor(options: SchedulerOptions = {}) {
    this.learningStepsSecs = options.learningStepsSecs ?? [60, 600];
    this.relearningStepsSecs = options.relearningStepsSecs ?? [600];
    this.desiredRetention = options.desiredRetention ?? 0.9;
    this.maximumInterval = options.maximumInterval ?? 36500;
    this.allowShortTermFSRS = options.allowShortTermFSRS ?? true;
    this.enableFuzz = options.enableFuzz ?? true;
    this.enforceMonotonicity = options.enforceMonotonicity ?? true;
    this.timezone = options.timezone ?? "Asia/Dhaka";
    this.rolloverHour = options.rolloverHour ?? 4;
    this.leechThreshold = options.leechThreshold ?? 8;
    this.loadBalancer = options.loadBalancer;

    this.model = new FSRS6Model(options.parameters, {
      hardSameDayFloor: options.hardSameDayFloor ?? true,
      clipParameters: options.clipParameters ?? false,
      numRelearningSteps: Math.max(1, this.relearningStepsSecs.length),
      enableShortTerm: this.allowShortTermFSRS,
    });
  }

  createNewCard(id: string, now: Date = new Date()): Card {
    return {
      id,
      state: CardState.New,
      step: null,
      stability: null,
      difficulty: null,
      dueAt: now,
      dueStudyDay: null,
      lastReviewAt: null,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      leeched: false,
    };
  }

  isCardDue(card: Card, now: Date = new Date(), learnAheadSecs = 0): boolean {
    if (card.state === CardState.New) return true;
    if (card.state === CardState.Review) {
      if (card.dueStudyDay !== null) {
        return (
          getStudyDayNumber(now, this.timezone, this.rolloverHour) >=
          card.dueStudyDay
        );
      }
      return card.dueAt.getTime() <= now.getTime();
    }
    return card.dueAt.getTime() <= now.getTime() + learnAheadSecs * 1000;
  }

  getCardRetrievability(card: Card, now: Date = new Date()): number {
    if (card.stability === null || card.lastReviewAt === null) return 0;
    const dt = elapsedStudyDays(
      card.lastReviewAt,
      now,
      this.timezone,
      this.rolloverHour
    );
    return this.model.retrievability(dt, card.stability);
  }

  private hardStepDelaySecs(steps: readonly number[], stepIdx: number): number {
    if (stepIdx === 0 && steps.length === 1) {
      return Math.min(Math.round(steps[0] * 1.5), steps[0] + 86400);
    }
    if (stepIdx === 0 && steps.length >= 2) {
      return Math.round((steps[0] + steps[1]) / 2);
    }
    return steps[Math.min(stepIdx, steps.length - 1)];
  }

  private resolveReviewDays(
    rawInterval: number,
    minDays: number,
    fuzzFactor: number | null,
    now: Date
  ): number {
    const safeMin = Math.min(Math.max(1, minDays), this.maximumInterval);
    if (!this.enableFuzz || fuzzFactor === null) {
      return clamp(Math.round(rawInterval), safeMin, this.maximumInterval);
    }
    const preferredDay = withReviewFuzz(
      fuzzFactor,
      rawInterval,
      safeMin,
      this.maximumInterval
    );
    if (this.loadBalancer) {
      const [lo, hi] = constrainedFuzzBounds(
        rawInterval,
        safeMin,
        this.maximumInterval
      );
      return clamp(this.loadBalancer(lo, hi, now, preferredDay), lo, hi);
    }
    return preferredDay;
  }

  private isLeechHit(lapses: number): boolean {
    if (this.leechThreshold <= 0 || lapses < this.leechThreshold) return false;
    const half = Math.max(1, Math.floor(this.leechThreshold / 2));
    return (lapses - this.leechThreshold) % half === 0;
  }

  preview(
    card: Card,
    now: Date = new Date(),
    reviewDurationMs?: number
  ): PreviewOutcomes {
    const todayOrdinal = getStudyDayNumber(now, this.timezone, this.rolloverHour);
    const dt = elapsedStudyDays(
      card.lastReviewAt,
      now,
      this.timezone,
      this.rolloverHour
    );

    const currentMem: MemoryState | null =
      card.stability !== null && card.difficulty !== null
        ? { stability: card.stability, difficulty: card.difficulty }
        : null;

    const raw = this.model.nextStates(currentMem, this.desiredRetention, dt);
    const fuzzFactor = this.enableFuzz
      ? deterministicFuzzFactor(card.id, card.reps)
      : null;

    const hardGradDays = this.resolveReviewDays(
      raw.hard.intervalDays,
      1,
      fuzzFactor,
      now
    );
    const goodGradDays = this.resolveReviewDays(
      raw.good.intervalDays,
      1,
      fuzzFactor,
      now
    );
    const easyGradMin = this.enforceMonotonicity ? goodGradDays + 1 : 1;
    const easyGradDays = this.resolveReviewDays(
      raw.easy.intervalDays,
      easyGradMin,
      fuzzFactor,
      now
    );

    const hardStaysShortTerm =
      this.allowShortTermFSRS && raw.hard.intervalDays < 0.5;
    const goodEmptyMin =
      this.enforceMonotonicity && !hardStaysShortTerm ? hardGradDays + 1 : 1;
    const goodEmptyDays = this.resolveReviewDays(
      raw.good.intervalDays,
      goodEmptyMin,
      fuzzFactor,
      now
    );
    const easyEmptyMin = this.enforceMonotonicity ? goodEmptyDays + 1 : 1;
    const easyEmptyDays = this.resolveReviewDays(
      raw.easy.intervalDays,
      easyEmptyMin,
      fuzzFactor,
      now
    );

    const hardRevDays = this.resolveReviewDays(
      raw.hard.intervalDays,
      1,
      fuzzFactor,
      now
    );
    const goodRevMin = this.enforceMonotonicity ? hardRevDays + 1 : 1;
    const goodRevDays = this.resolveReviewDays(
      raw.good.intervalDays,
      goodRevMin,
      fuzzFactor,
      now
    );
    const easyRevMin = this.enforceMonotonicity ? goodRevDays + 1 : 1;
    const easyRevDays = this.resolveReviewDays(
      raw.easy.intervalDays,
      easyRevMin,
      fuzzFactor,
      now
    );

    const buildOutcome = (
      rating: RatingValue,
      nextMem: MemoryState,
      nextState: CardStateValue,
      nextStep: number | null,
      scheduledDays: number,
      scheduledSecs: number,
      lapses: number,
      leeched: boolean
    ): ReviewOutcome => {
      const dueAt = new Date(now.getTime() + scheduledSecs * 1000);
      const dueStudyDay =
        nextState === CardState.Review ? todayOrdinal + scheduledDays : null;

      const nextCard: Card = {
        ...card,
        state: nextState,
        step: nextStep,
        stability: nextMem.stability,
        difficulty: nextMem.difficulty,
        dueAt,
        dueStudyDay,
        lastReviewAt: now,
        scheduledDays,
        reps: card.reps + 1,
        lapses,
        leeched,
      };

      const revlog: ReviewLog = {
        cardId: card.id,
        rating,
        stateBefore: card.state,
        reviewedAt: now,
        elapsedDays: dt,
        scheduledDays,
        scheduledSecs,
        stabilityBefore: card.stability,
        difficultyBefore: card.difficulty,
        stabilityAfter: nextMem.stability,
        difficultyAfter: nextMem.difficulty,
        reviewDurationMs,
      };

      return { card: nextCard, revlog, scheduledDays, scheduledSecs };
    };

    const scheduleStepOrGraduate = (
      rating: RatingValue,
      rawState: RawNextState,
      steps: readonly number[],
      activeState: typeof CardState.Learning | typeof CardState.Relearning,
      currentStep: number,
      lapses: number,
      leeched: boolean
    ): ReviewOutcome => {
      if (rating === Rating.Easy) {
        const targetEasyDays =
          steps.length === 0 ? easyEmptyDays : easyGradDays;
        return buildOutcome(
          rating,
          rawState.memory,
          CardState.Review,
          null,
          targetEasyDays,
          targetEasyDays * 86400,
          lapses,
          leeched
        );
      }

      if (steps.length === 0) {
        if (this.allowShortTermFSRS && rawState.intervalDays < 0.5) {
          const secs = Math.max(60, Math.floor(rawState.intervalDays * 86400));
          return buildOutcome(
            rating,
            rawState.memory,
            activeState,
            0,
            0,
            secs,
            lapses,
            leeched
          );
        }
        const days =
          rating === Rating.Good
            ? goodEmptyDays
            : rating === Rating.Hard
            ? hardGradDays
            : this.resolveReviewDays(rawState.intervalDays, 1, fuzzFactor, now);
        return buildOutcome(
          rating,
          rawState.memory,
          CardState.Review,
          null,
          days,
          days * 86400,
          lapses,
          leeched
        );
      }

      if (rating === Rating.Again) {
        return buildOutcome(
          rating,
          rawState.memory,
          activeState,
          0,
          0,
          steps[0],
          lapses,
          leeched
        );
      }

      if (rating === Rating.Hard) {
        if (currentStep >= steps.length) {
          const days = this.resolveReviewDays(
            rawState.intervalDays,
            1,
            fuzzFactor,
            now
          );
          return buildOutcome(
            rating,
            rawState.memory,
            CardState.Review,
            null,
            days,
            days * 86400,
            lapses,
            leeched
          );
        }
        const secs = this.hardStepDelaySecs(steps, currentStep);
        return buildOutcome(
          rating,
          rawState.memory,
          activeState,
          currentStep,
          0,
          secs,
          lapses,
          leeched
        );
      }

      const nextStep = currentStep + 1;
      if (nextStep >= steps.length) {
        return buildOutcome(
          rating,
          rawState.memory,
          CardState.Review,
          null,
          goodGradDays,
          goodGradDays * 86400,
          lapses,
          leeched
        );
      }
      return buildOutcome(
        rating,
        rawState.memory,
        activeState,
        nextStep,
        0,
        steps[nextStep],
        lapses,
        leeched
      );
    };

    if (card.state === CardState.New || card.state === CardState.Learning) {
      const stepIdx = card.step ?? 0;
      return {
        [Rating.Again]: scheduleStepOrGraduate(
          Rating.Again,
          raw.again,
          this.learningStepsSecs,
          CardState.Learning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
        [Rating.Hard]: scheduleStepOrGraduate(
          Rating.Hard,
          raw.hard,
          this.learningStepsSecs,
          CardState.Learning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
        [Rating.Good]: scheduleStepOrGraduate(
          Rating.Good,
          raw.good,
          this.learningStepsSecs,
          CardState.Learning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
        [Rating.Easy]: scheduleStepOrGraduate(
          Rating.Easy,
          raw.easy,
          this.learningStepsSecs,
          CardState.Learning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
      };
    }

    if (card.state === CardState.Relearning) {
      const stepIdx = card.step ?? 0;
      return {
        [Rating.Again]: scheduleStepOrGraduate(
          Rating.Again,
          raw.again,
          this.relearningStepsSecs,
          CardState.Relearning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
        [Rating.Hard]: scheduleStepOrGraduate(
          Rating.Hard,
          raw.hard,
          this.relearningStepsSecs,
          CardState.Relearning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
        [Rating.Good]: scheduleStepOrGraduate(
          Rating.Good,
          raw.good,
          this.relearningStepsSecs,
          CardState.Relearning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
        [Rating.Easy]: scheduleStepOrGraduate(
          Rating.Easy,
          raw.easy,
          this.relearningStepsSecs,
          CardState.Relearning,
          stepIdx,
          card.lapses,
          card.leeched
        ),
      };
    }

    // CardState.Review
    const nextLapses = card.lapses + 1;
    const nextLeeched = card.leeched || this.isLeechHit(nextLapses);

    let againOutcome: ReviewOutcome;
    if (this.relearningStepsSecs.length > 0) {
      againOutcome = buildOutcome(
        Rating.Again,
        raw.again.memory,
        CardState.Relearning,
        0,
        0,
        this.relearningStepsSecs[0],
        nextLapses,
        nextLeeched
      );
    } else if (this.allowShortTermFSRS && raw.again.intervalDays < 0.5) {
      const secs = Math.max(60, Math.floor(raw.again.intervalDays * 86400));
      againOutcome = buildOutcome(
        Rating.Again,
        raw.again.memory,
        CardState.Relearning,
        0,
        0,
        secs,
        nextLapses,
        nextLeeched
      );
    } else {
      const days = clamp(
        Math.round(raw.again.intervalDays),
        1,
        this.maximumInterval
      );
      againOutcome = buildOutcome(
        Rating.Again,
        raw.again.memory,
        CardState.Review,
        null,
        days,
        days * 86400,
        nextLapses,
        nextLeeched
      );
    }

    return {
      [Rating.Again]: againOutcome,
      [Rating.Hard]: buildOutcome(
        Rating.Hard,
        raw.hard.memory,
        CardState.Review,
        null,
        hardRevDays,
        hardRevDays * 86400,
        card.lapses,
        card.leeched
      ),
      [Rating.Good]: buildOutcome(
        Rating.Good,
        raw.good.memory,
        CardState.Review,
        null,
        goodRevDays,
        goodRevDays * 86400,
        card.lapses,
        card.leeched
      ),
      [Rating.Easy]: buildOutcome(
        Rating.Easy,
        raw.easy.memory,
        CardState.Review,
        null,
        easyRevDays,
        easyRevDays * 86400,
        card.lapses,
        card.leeched
      ),
    };
  }

  review(
    card: Card,
    rating: RatingValue,
    now: Date = new Date(),
    reviewDurationMs?: number
  ): ReviewOutcome {
    return this.preview(card, now, reviewDurationMs)[rating];
  }
}
