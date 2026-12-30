import type {
  bcsUttoronCards,
  bcsUttoronExamLogs,
  bcsUttoronPresets,
} from "@/db/schema";
import {
  AnkiFSRS6Scheduler,
  CardState,
  FSRS6_DEFAULT_PARAMETERS,
  type Card,
  type CardStateValue,
} from "./fsrs6";
import {
  UTTORON_PHASES,
  type UttoronCampaignInfo,
  type UttoronCardDTO,
  type UttoronDayMode,
  type UttoronPresetTier,
} from "./uttoron-types";

export const UTTORON_BACKLOG_TRIGGER = 180;
export const UTTORON_BACKLOG_DAILY_CAP = 250;

export function uttoronCardRowToFsrsCard(
  row: typeof bcsUttoronCards.$inferSelect
): Card {
  return {
    id: row.id,
    state: row.state as CardStateValue,
    step: row.step,
    stability: row.stability,
    difficulty: row.difficulty,
    dueAt: row.dueAt,
    dueStudyDay: row.dueStudyDay,
    lastReviewAt: row.lastReviewAt,
    scheduledDays: row.scheduledDays,
    reps: row.reps,
    lapses: row.lapses,
    leeched: row.leeched,
  };
}

/**
 * Exam-Aware Weighted Easy-Day Load Balancer:
 * Chooses candidate day `d` in [minDays, maxDays] minimizing:
 *   existingDueCount(todayStudyDay + d) / dayWeight(todayStudyDay + d)
 * Ties break closest to FSRS deterministic `preferredDay`.
 */
export function createUttoronExamAwareLoadBalancer(
  dueHistogram: ReadonlyMap<number, number>,
  dayWeightMap: ReadonlyMap<number, number>,
  todayStudyDay: number,
  fallbackFridayWeight = 0.5,
  fallbackSaturdayWeight = 1.0
): (
  minDays: number,
  maxDays: number,
  reviewDate: Date,
  preferredDay?: number
) => number {
  return (minDays, maxDays, _reviewDate, preferredDay) => {
    const target =
      preferredDay !== undefined
        ? Math.min(Math.max(preferredDay, minDays), maxDays)
        : Math.round((minDays + maxDays) / 2);

    const getWeight = (studyDayOrdinal: number): number => {
      const explicit = dayWeightMap.get(studyDayOrdinal);
      if (explicit !== undefined && explicit > 0) return explicit;
      // 1970-01-01 was Thursday (dow=4); Friday => 5, Saturday => 6
      const dow = (((studyDayOrdinal + 4) % 7) + 7) % 7;
      if (dow === 5) return Math.max(0.05, fallbackFridayWeight);
      if (dow === 6) return Math.max(0.05, fallbackSaturdayWeight);
      return 1.0;
    };

    const getCost = (d: number): number => {
      const ord = todayStudyDay + d;
      const cnt = dueHistogram.get(ord) ?? 0;
      const weight = getWeight(ord);
      return cnt / Math.max(0.05, weight);
    };

    let bestDay = target;
    let bestCost = getCost(target);

    for (let d = minDays; d <= maxDays; d++) {
      const cost = getCost(d);
      if (
        cost < bestCost - 1e-9 ||
        (Math.abs(cost - bestCost) <= 1e-9 &&
          Math.abs(d - target) < Math.abs(bestDay - target))
      ) {
        bestCost = cost;
        bestDay = d;
      }
    }

    return bestDay;
  };
}

export function buildUttoronSchedulers(
  preset: typeof bcsUttoronPresets.$inferSelect,
  timezone: string,
  rolloverHour: number,
  loadBalancer?: (
    minDays: number,
    maxDays: number,
    reviewDate: Date,
    preferredDay?: number
  ) => number
): {
  coreScheduler: AnkiFSRS6Scheduler;
  confusionScheduler: AnkiFSRS6Scheduler;
} {
  const weights = preset.weights ?? [...FSRS6_DEFAULT_PARAMETERS];
  const learningStepsSecs = preset.learningStepsSecs ?? [600];
  const relearningStepsSecs = preset.relearningStepsSecs ?? [900];
  const maxIvl = preset.maximumInterval ?? 180;
  const enableFuzz = preset.enableFuzz ?? true;

  const coreScheduler = new AnkiFSRS6Scheduler({
    parameters: weights,
    desiredRetention: preset.desiredRetentionCore ?? 0.88,
    maximumInterval: maxIvl,
    learningStepsSecs,
    relearningStepsSecs,
    leechThreshold: preset.leechThresholdCore ?? 6,
    enableFuzz,
    enforceMonotonicity: true,
    timezone,
    rolloverHour,
    loadBalancer,
  });

  const confusionScheduler = new AnkiFSRS6Scheduler({
    parameters: weights,
    desiredRetention: preset.desiredRetentionConfusion ?? 0.9,
    maximumInterval: maxIvl,
    learningStepsSecs,
    relearningStepsSecs,
    leechThreshold: preset.leechThresholdConfusion ?? 4,
    enableFuzz,
    enforceMonotonicity: true,
    timezone,
    rolloverHour,
    loadBalancer,
  });

  return { coreScheduler, confusionScheduler };
}

export function getSchedulerForTier(
  schedulers: {
    coreScheduler: AnkiFSRS6Scheduler;
    confusionScheduler: AnkiFSRS6Scheduler;
  },
  presetTier: UttoronPresetTier | string
): AnkiFSRS6Scheduler {
  return presetTier === "confusion_90"
    ? schedulers.confusionScheduler
    : schedulers.coreScheduler;
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

export function computeUttoronCampaignState(
  campaignStartDate: string,
  todayLogical: string,
  ramadanMode: boolean,
  campaignMonthsTarget = 12
): UttoronCampaignInfo {
  const diff = diffDaysIso(campaignStartDate, todayLogical);
  const isPreCampaign = diff < 0;
  const daysUntilStart = isPreCampaign ? Math.abs(diff) : 0;
  const campaignDay = isPreCampaign ? 0 : diff + 1;
  const maxMonths = Math.max(6, Math.min(18, campaignMonthsTarget || 12));
  const campaignMonth = isPreCampaign
    ? 1
    : Math.min(maxMonths, Math.max(1, Math.ceil(campaignDay / 30)));

  let phase = UTTORON_PHASES[0];
  if (!isPreCampaign) {
    if (maxMonths <= 10) {
      if (campaignDay <= 60) phase = UTTORON_PHASES[0];
      else if (campaignDay <= 180) phase = UTTORON_PHASES[1];
      else if (campaignDay <= 240) phase = UTTORON_PHASES[2];
      else phase = UTTORON_PHASES[3];
    } else {
      phase =
        UTTORON_PHASES.find(
          (p) => campaignDay >= p.dayStart && campaignDay <= p.dayEnd
        ) ?? UTTORON_PHASES[UTTORON_PHASES.length - 1];
    }
  }

  const [y, m, d] = todayLogical.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

  let recommendedMode: UttoronDayMode = "recorded_pipeline";
  if (ramadanMode) {
    recommendedMode = "ramadan_morning";
  } else if (dow === 5) {
    recommendedMode = "exam_confusion_autopsy";
  }

  return {
    isPreCampaign,
    daysUntilStart,
    campaignDay,
    campaignMonth,
    phase,
    recommendedMode,
  };
}

export function resolveUttoronDailyNewCap(params: {
  dailyNewCardsCap: number;
  hardDeckCeiling: number;
  backlogRecoveryActive: boolean;
  dayMode: UttoronDayMode;
  ramadanMode: boolean;
  campaignMonth: number;
  campaignMonthsTarget?: number;
  totalActiveCards: number;
  newCardsLearnedToday: number;
}): number {
  const {
    dailyNewCardsCap,
    hardDeckCeiling,
    backlogRecoveryActive,
    dayMode,
    ramadanMode,
    campaignMonth,
    campaignMonthsTarget = 12,
    totalActiveCards,
    newCardsLearnedToday,
  } = params;

  if (backlogRecoveryActive || dayMode === "emergency_due_only") return 0;
  if (totalActiveCards >= hardDeckCeiling) return 0;

  const taperStartMonth =
    campaignMonthsTarget <= 10 ? 9 : Math.max(9, campaignMonthsTarget - 2);

  let baseCap = Math.max(0, dailyNewCardsCap);
  if (campaignMonth >= taperStartMonth) {
    baseCap = Math.min(baseCap, 5);
  } else if (campaignMonth === 1) {
    baseCap = Math.min(baseCap, 20);
  }

  if (ramadanMode || dayMode === "ramadan_morning") {
    baseCap = Math.min(baseCap, 25);
  }

  return Math.max(0, baseCap - newCardsLearnedToday);
}

/**
 * Non-Destructive Pre-Exam Filtered Practice Queue (reschedule = false):
 * Queries active cards matching `scopeLectureCodes`, excludes untouched New cards
 * unless `includeNew` is requested, and sorts by Ascending Retrievability (weakest first).
 * NEVER mutates card stability, difficulty, or revlogs.
 */
export function buildNonDestructivePreExamQueue<
  T extends Pick<
    UttoronCardDTO,
    "id" | "lectureCode" | "state" | "suspended" | "retrievability"
  >,
>(
  cards: readonly T[],
  scopeLectureCodes: readonly string[],
  maxRetrievability = 0.92,
  includeNew = false
): T[] {
  const scopeSet = new Set(scopeLectureCodes);
  const filtered = cards.filter((c) => {
    if (c.suspended) return false;
    if (scopeSet.size > 0 && !scopeSet.has(c.lectureCode)) return false;
    if (c.state === CardState.New) return includeNew;
    return c.retrievability <= maxRetrievability;
  });

  // Weakest learned cards first (ascending retrievability), then New cards
  return [...filtered].sort((a, b) => {
    const aNew = a.state === CardState.New ? 1 : 0;
    const bNew = b.state === CardState.New ? 1 : 0;
    if (aNew !== bNew) return aNew - bNew;
    return a.retrievability - b.retrievability;
  });
}

/**
 * Sorts due Review cards for Backlog Recovery (Descending Retrievability: highest R first
 * so cards closest to the 90% boundary are rescued before slipping) or normal mode
 * (Ascending Retrievability: most urgent first).
 */
export function sortReviewQueue<
  T extends Pick<UttoronCardDTO, "retrievability" | "presetTier">,
>(cards: readonly T[], backlogRecoveryActive: boolean): T[] {
  return [...cards].sort((a, b) => {
    if (backlogRecoveryActive) {
      return b.retrievability - a.retrievability;
    }
    // Slight priority to Confusion Khata cards when retrievability is close
    const aBoost = a.presetTier === "confusion_90" ? -0.02 : 0;
    const bBoost = b.presetTier === "confusion_90" ? -0.02 : 0;
    return a.retrievability + aBoost - (b.retrievability + bBoost);
  });
}

/**
 * Computes -0.50 BPSC Expected Value and empirical confidence calibration stats.
 * EV(p) = 1 * p - 0.5 * (1 - p) = 1.5 * p - 0.5
 */
export function computeBpscExpectedValuePerQuestion(
  probabilityCorrect: number
): number {
  const p = Math.min(1, Math.max(0, probabilityCorrect));
  return Math.round((1.5 * p - 0.5) * 1000) / 1000;
}

export function computeBpscNetScore(correct: number, wrong: number): number {
  return Math.round((correct - 0.5 * wrong) * 100) / 100;
}

export function computeBpscEvCalibration(
  logs: ReadonlyArray<typeof bcsUttoronExamLogs.$inferSelect>
) {
  if (logs.length === 0) {
    return {
      examsLogged: 0,
      avgNetScore: 0,
      sureAccuracyPct: null,
      fiftyFiftyAccuracyPct: null,
      fiftyFiftyEvPerQ: null,
      oneElimAccuracyPct: null,
      blindGuessAccuracyPct: null,
      totalOptionConfusions: 0,
      totalUnseenQuestions: 0,
      totalMisreads: 0,
      overconfidenceAlert: false,
    };
  }

  let sureAtt = 0;
  let sureCor = 0;
  let fiftyAtt = 0;
  let fiftyCor = 0;
  let oneAtt = 0;
  let oneCor = 0;
  let blindAtt = 0;
  let blindCor = 0;
  let netSum = 0;
  let totalOptConf = 0;
  let totalUnseen = 0;
  let totalMisread = 0;

  for (const row of logs) {
    sureAtt += row.sureAttempted;
    sureCor += row.sureCorrect;
    fiftyAtt += row.fiftyFiftyAttempted;
    fiftyCor += row.fiftyFiftyCorrect;
    oneAtt += row.oneElimAttempted;
    oneCor += row.oneElimCorrect;
    blindAtt += row.blindGuessAttempted;
    blindCor += row.blindGuessCorrect;
    netSum += row.netScore;
    totalOptConf += row.optionConfusionCount;
    totalUnseen += row.unseenQuestionCount;
    totalMisread += row.sillyMisreadCount;
  }

  const pct = (cor: number, att: number) =>
    att > 0 ? Math.round((cor / att) * 1000) / 10 : null;

  const fiftyPct = pct(fiftyCor, fiftyAtt);
  const fiftyEv =
    fiftyAtt > 0
      ? computeBpscExpectedValuePerQuestion(fiftyCor / fiftyAtt)
      : null;

  return {
    examsLogged: logs.length,
    avgNetScore: Math.round((netSum / logs.length) * 100) / 100,
    sureAccuracyPct: pct(sureCor, sureAtt),
    fiftyFiftyAccuracyPct: fiftyPct,
    fiftyFiftyEvPerQ: fiftyEv,
    oneElimAccuracyPct: pct(oneCor, oneAtt),
    blindGuessAccuracyPct: pct(blindCor, blindAtt),
    totalOptionConfusions: totalOptConf,
    totalUnseenQuestions: totalUnseen,
    totalMisreads: totalMisread,
    overconfidenceAlert:
      fiftyAtt >= 10 && fiftyPct !== null && fiftyPct < 42,
  };
}
