import type { SubjectCode } from "@/lib/syllabus/types";

export type FsrsRating = "again" | "hard" | "good" | "easy";
export type FsrsStateCode = 0 | 1 | 2 | 3; // 0=unscheduled, 1=learning, 2=review, 3=relearning
export type DesiredRetention = 0.8 | 0.85 | 0.9;

export interface FsrsCardState {
  state: FsrsStateCode;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  lastReviewAt: string | null;
  nextReviewAt: string | null;
  intervalDays: number;
}

export interface LegacyMcqFsrsInput {
  fsrsState?: number | null;
  fsrsStability?: number | null;
  fsrsDifficulty?: number | null;
  fsrsReps?: number | null;
  fsrsLapses?: number | null;
  fsrsLastReview?: string | Date | null;
  nextReviewAt?: string | Date | null;
  srIntervalDays?: number | null;
  mistakeWeight?: number | null;
  timesAttempted?: number | null;
  timesWrong?: number | null;
  lastMissedAt?: string | Date | null;
}

const FSRS6_W20 = 0.1542;
const FSRS_DECAY = -FSRS6_W20;
const FSRS_FACTOR = Math.pow(0.9, -1 / FSRS6_W20) - 1; // ~0.981853, ensuring R(S, S) = 0.90
const MS_PER_DAY = 86_400_000;

function toIsoOrNull(val: string | Date | null | undefined): string | null {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.toISOString();
  return typeof val === "string" && val.trim().length > 0 ? val : null;
}

export function normalizeDesiredRetention(raw: number | null | undefined): DesiredRetention {
  if (raw === 0.8 || raw === 0.85 || raw === 0.9) return raw;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    if (raw <= 0.82) return 0.8;
    if (raw >= 0.88) return 0.9;
  }
  return 0.85;
}

/**
 * Seamlessly hydrates FSRS-6 DSR state from either native FSRS columns or
 * legacy mistakeWeight / srIntervalDays rows without wiping existing progress.
 */
export function hydrateFsrsState(mcq: LegacyMcqFsrsInput): FsrsCardState {
  const rawState = mcq.fsrsState ?? 0;
  const rawStability = mcq.fsrsStability ?? 0;
  const rawDifficulty = mcq.fsrsDifficulty ?? 0;
  const nextReviewIso = toIsoOrNull(mcq.nextReviewAt);
  const lastReviewIso = toIsoOrNull(mcq.fsrsLastReview) ?? toIsoOrNull(mcq.lastMissedAt);

  if (rawState > 0 && rawStability > 0) {
    return {
      state: (rawState === 1 || rawState === 2 || rawState === 3 ? rawState : 2) as FsrsStateCode,
      stability: Number(rawStability.toFixed(4)),
      difficulty: Math.min(10, Math.max(1, Number((rawDifficulty || 5).toFixed(4)))),
      reps: Math.max(0, mcq.fsrsReps ?? 0),
      lapses: Math.max(0, mcq.fsrsLapses ?? 0),
      lastReviewAt: lastReviewIso,
      nextReviewAt: nextReviewIso,
      intervalDays: Math.max(0, mcq.srIntervalDays ?? Math.round(rawStability)),
    };
  }

  const weight = mcq.mistakeWeight ?? 0;
  const legacyInterval = mcq.srIntervalDays ?? 0;
  if (weight > 0 || legacyInterval > 0) {
    const wrong = Math.max(0, mcq.timesWrong ?? 0);
    return {
      state: 2,
      stability: Math.max(1, legacyInterval || 1),
      difficulty: Math.min(10, Math.max(3, 5 + wrong * 0.8)),
      reps: Math.max(1, mcq.timesAttempted ?? 1),
      lapses: wrong,
      lastReviewAt: lastReviewIso,
      nextReviewAt: nextReviewIso,
      intervalDays: Math.max(1, legacyInterval || 1),
    };
  }

  return {
    state: 0,
    stability: 0,
    difficulty: 0,
    reps: 0,
    lapses: 0,
    lastReviewAt: null,
    nextReviewAt: null,
    intervalDays: 0,
  };
}

/**
 * FSRS-6 power-law forgetting curve (w20 = 0.1542):
 * R(t, S) = (1 + factor * (t / S))^(-w20), where factor = 0.9^(-1/w20) - 1
 * Returns percentage 0..100.
 */
export function computeRetrievability(
  stabilityDays: number,
  lastReviewIso: string | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!stabilityDays || stabilityDays <= 0) return 0;
  if (!lastReviewIso) return 90;
  const lastMs = Date.parse(lastReviewIso);
  if (Number.isNaN(lastMs)) return 90;
  const elapsedDays = Math.max(0, (nowMs - lastMs) / MS_PER_DAY);
  const r = Math.pow(1 + FSRS_FACTOR * (elapsedDays / stabilityDays), FSRS_DECAY);
  return Math.max(0, Math.min(100, Math.round(r * 100)));
}

/**
 * FSRS-6 optimal interval for target desired retention r:
 * I(r, S) = round((S / factor) * (r^(-1/w20) - 1)), clamped to [1, 365] days.
 * Gives ~1.906*S at 85% DR, 1.000*S at 90% DR, and ~0.403*S at 95% DR.
 */
export function computeNextFsrsIntervalDays(
  stabilityDays: number,
  desiredRetention: number = 0.85
): number {
  const dr = Math.min(0.97, Math.max(0.7, desiredRetention || 0.85));
  const raw =
    (Math.max(0.5, stabilityDays) / FSRS_FACTOR) *
    (Math.pow(dr, -1 / FSRS6_W20) - 1);
  return Math.max(1, Math.min(365, Math.round(raw)));
}

const INITIAL_STABILITY: Record<FsrsRating, number> = {
  again: 0.6,
  hard: 1.5,
  good: 3.2,
  easy: 8.5,
};

const INITIAL_DIFFICULTY: Record<FsrsRating, number> = {
  again: 7.2,
  hard: 6.1,
  good: 5.0,
  easy: 3.6,
};

const GRADE_MULTIPLIER: Record<Exclude<FsrsRating, "again">, number> = {
  hard: 0.65,
  good: 1.0,
  easy: 1.38,
};

const GRADE_DIFFICULTY_STEP: Record<FsrsRating, number> = {
  again: 1.4,
  hard: 0.55,
  good: -0.15,
  easy: -0.75,
};

/**
 * Schedules the next FSRS-6 review given current card state and honest 4-grade rating.
 */
export function scheduleFsrsReview(
  card: FsrsCardState,
  rating: FsrsRating,
  desiredRetention: number = 0.85,
  now: Date = new Date()
): FsrsCardState {
  const dr = normalizeDesiredRetention(desiredRetention);
  const nowIso = now.toISOString();

  // First-time FSRS scheduling
  if (card.state === 0 || card.stability <= 0) {
    const baseS = INITIAL_STABILITY[rating];
    const nextD = INITIAL_DIFFICULTY[rating];
    const nextState: FsrsStateCode = rating === "again" ? 1 : 2;
    const intervalDays =
      rating === "again" ? 1 : computeNextFsrsIntervalDays(baseS, dr);
    const nextReviewAt = new Date(now.getTime() + intervalDays * MS_PER_DAY).toISOString();

    return {
      state: nextState,
      stability: Number(baseS.toFixed(4)),
      difficulty: Number(nextD.toFixed(4)),
      reps: card.reps + 1,
      lapses: rating === "again" ? card.lapses + 1 : card.lapses,
      lastReviewAt: nowIso,
      nextReviewAt,
      intervalDays,
    };
  }

  const lastMs = card.lastReviewAt ? Date.parse(card.lastReviewAt) : now.getTime();
  const elapsedDays = Number.isNaN(lastMs)
    ? Math.max(1, card.intervalDays)
    : Math.max(0.25, (now.getTime() - lastMs) / MS_PER_DAY);

  const r = Math.pow(1 + FSRS_FACTOR * (elapsedDays / Math.max(0.5, card.stability)), FSRS_DECAY);

  // Mean-reverting difficulty update clamped to [1, 10]
  const rawD = card.difficulty + GRADE_DIFFICULTY_STEP[rating];
  const meanRevertedD = 0.1 * 5.0 + 0.9 * rawD;
  const nextD = Math.min(10, Math.max(1, Number(meanRevertedD.toFixed(4))));

  if (rating === "again") {
    const postLapseS = Math.max(
      0.8,
      Math.min(card.stability * 0.35, 2.0 * Math.pow(nextD, -0.3))
    );
    const intervalDays = 1;
    return {
      state: 3,
      stability: Number(postLapseS.toFixed(4)),
      difficulty: nextD,
      reps: card.reps + 1,
      lapses: card.lapses + 1,
      lastReviewAt: nowIso,
      nextReviewAt: new Date(now.getTime() + intervalDays * MS_PER_DAY).toISOString(),
      intervalDays,
    };
  }

  // FSRS-6 recall stability growth
  const mult = GRADE_MULTIPLIER[rating];
  const growth =
    Math.exp(1.15) *
    (11 - nextD) *
    Math.pow(Math.max(0.5, card.stability), -0.2) *
    (Math.exp((1 - r) * 0.9) - 1) *
    mult;

  const nextS = Math.min(3650, Math.max(card.stability + 0.5, card.stability * (1 + Math.max(0.12, growth))));
  const intervalDays = computeNextFsrsIntervalDays(nextS, dr);

  return {
    state: 2,
    stability: Number(nextS.toFixed(4)),
    difficulty: nextD,
    reps: card.reps + 1,
    lapses: card.lapses,
    lastReviewAt: nowIso,
    nextReviewAt: new Date(now.getTime() + intervalDays * MS_PER_DAY).toISOString(),
    intervalDays,
  };
}

export function previewFsrsIntervals(
  card: FsrsCardState,
  desiredRetention: number = 0.85,
  now: Date = new Date()
): Record<FsrsRating, number> {
  return {
    again: scheduleFsrsReview(card, "again", desiredRetention, now).intervalDays,
    hard: scheduleFsrsReview(card, "hard", desiredRetention, now).intervalDays,
    good: scheduleFsrsReview(card, "good", desiredRetention, now).intervalDays,
    easy: scheduleFsrsReview(card, "easy", desiredRetention, now).intervalDays,
  };
}

export const SUBJECT_COGNITIVE_TRIAGE: Record<
  SubjectCode,
  { badge: string; srsPercent: number; advice: string }
> = {
  bangla: {
    badge: "High-SRS (60% · 30m)",
    srsPercent: 60,
    advice:
      "FSRS for poets, works, quotes, idioms & synonyms; rule drills for কারক/সমাস/সন্ধি. Core: NCTB 9–10 ব্যাকরণ, লাল নীল দীপাবলি, জিজ্ঞাসা.",
  },
  english: {
    badge: "High-SRS (63% · 30m)",
    srsPercent: 63,
    advice:
      "FSRS for literary periods, authors, prepositions, idioms & spelling; sentence drills for grammar. Core: Fitikides, Competitive Exams.",
  },
  gk: {
    badge: "High-SRS (64% · 75m)",
    srsPercent: 64,
    advice:
      "BD (76%), Intl (64%), Geo (80% Map Occlusion), Ethics (33% scenario drills). Core: Bare Constitution, NCTB 9–10 BGS/Geo, Economic Review.",
  },
  math: {
    badge: "Procedural (14% SRS · 35m)",
    srsPercent: 14,
    advice:
      "Math (20m, 15% SRS) + Mental Ability (15m, 13% SRS): interleaved pen-and-paper drills daily; FSRS ONLY for formulas & traps (Khairul's/NCTB).",
  },
  academic: {
    badge: "High-SRS (77% · 30m)",
    srsPercent: 77,
    advice:
      "Science (73%: vitamins, diseases, units) & ICT (80%: memory, gates, OSI, protocols). Core: NCTB 6–10 Science & 9–12 ICT.",
  },
  departmental: {
    badge: "Hybrid Drill + SRS",
    srsPercent: 45,
    advice: "Trace algorithms & SQL/OS problems by hand; FSRS for complexity & protocol facts.",
  },
  other: {
    badge: "Custom",
    srsPercent: 50,
    advice: "Curate only high-yield atomic recall items into FSRS.",
  },
};
