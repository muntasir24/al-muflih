import type { bcsConstitutionCards, bcsConstitutionPresets } from "@/db/schema";
import {
  AnkiFSRS6Scheduler,
  FSRS6_DEFAULT_PARAMETERS,
  type Card,
  type CardStateValue,
} from "./fsrs6";
import {
  CONSTITUTION_PHASES,
  type ConstSessionMode,
  type ConstitutionCampaignInfo,
} from "./constitution-types";

export const CONSTITUTION_BACKLOG_REVIEW_CAP = 85;

export function toConstitutionScheduler(
  preset: typeof bcsConstitutionPresets.$inferSelect,
  timezone: string,
  rolloverHour: number,
  loadBalancer?: (
    minDays: number,
    maxDays: number,
    reviewDate: Date,
    preferredDay?: number
  ) => number
): AnkiFSRS6Scheduler {
  return new AnkiFSRS6Scheduler({
    parameters: preset.weights ?? [...FSRS6_DEFAULT_PARAMETERS],
    desiredRetention: preset.desiredRetention ?? 0.9,
    maximumInterval: preset.maximumInterval ?? 365,
    learningStepsSecs: preset.learningStepsSecs ?? [60, 600],
    relearningStepsSecs: preset.relearningStepsSecs ?? [600],
    leechThreshold: preset.leechThreshold ?? 3,
    enableFuzz: preset.enableFuzz ?? true,
    enforceMonotonicity: true,
    timezone,
    rolloverHour,
    loadBalancer,
  });
}

export function constCardRowToFsrsCard(
  row: typeof bcsConstitutionCards.$inferSelect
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

function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

export function computeConstitutionCampaignState(
  campaignStartDate: string,
  todayLogical: string,
  unitsDecodedCount = 0
): ConstitutionCampaignInfo {
  const diff = diffDaysIso(campaignStartDate, todayLogical);
  const [y, m, d] = todayLogical.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..5=Fri..6=Sat

  const isPreCampaign = diff < 0;
  const daysUntilStart = isPreCampaign ? Math.abs(diff) : 0;
  const campaignDay = isPreCampaign ? 0 : diff + 1;
  const campaignMonth = isPreCampaign
    ? 1
    : Math.min(10, Math.max(1, Math.ceil(campaignDay / 30)));

  const phase = isPreCampaign
    ? CONSTITUTION_PHASES[0]
    : CONSTITUTION_PHASES.find(
        (p) => campaignDay >= p.dayStart && campaignDay <= p.dayEnd
      ) ?? CONSTITUTION_PHASES[CONSTITUTION_PHASES.length - 1];

  let recommendedMode: ConstSessionMode = "regular_45m";
  if (dow === 5) {
    recommendedMode = "day6_synthesis_45m";
  } else if (dow === 6) {
    recommendedMode = "day7_audit_45m";
  } else if (campaignMonth >= 7 || unitsDecodedCount >= 150) {
    recommendedMode = "production_essay_45m";
  }

  // Week number since campaign start (odd weeks Bangla, even weeks English)
  const weekNum = Math.max(1, Math.ceil(Math.max(1, campaignDay) / 7));
  const recommendedWrittenLang: "bn" | "en" = weekNum % 2 === 1 ? "bn" : "en";

  return {
    isPreCampaign,
    daysUntilStart,
    campaignDay,
    campaignMonth,
    phase,
    recommendedMode,
    recommendedWrittenLang,
  };
}

export function resolveConstitutionDailyNewCap(params: {
  dailyNewCardsCap: number;
  hardDeckCeiling: number;
  backlogRecoveryMode: boolean;
  sessionMode: ConstSessionMode;
  campaignMonth: number;
  totalUnlockedActiveCards: number;
  newCardsLearnedToday: number;
}): number {
  const {
    dailyNewCardsCap,
    hardDeckCeiling,
    backlogRecoveryMode,
    sessionMode,
    campaignMonth,
    totalUnlockedActiveCards,
    newCardsLearnedToday,
  } = params;

  if (backlogRecoveryMode) return 0;
  if (
    sessionMode === "day6_synthesis_45m" ||
    sessionMode === "day7_audit_45m" ||
    sessionMode === "mvd_12m" ||
    sessionMode === "prelim_sprint_45m" ||
    sessionMode === "production_essay_45m"
  ) {
    return 0;
  }
  if (totalUnlockedActiveCards >= hardDeckCeiling) return 0;
  if (campaignMonth === 8 || campaignMonth >= 10) return 0;

  const baseCap = campaignMonth === 9 ? 2 : Math.max(0, dailyNewCardsCap);
  return Math.max(0, baseCap - newCardsLearnedToday);
}

export function computeBpscMcqNet(correct: number, wrong: number): number {
  return Math.round((correct - 0.5 * wrong) * 100) / 100;
}

export interface ConstitutionExitGateStatus {
  id: "gate_m2" | "gate_m5" | "gate_m8" | "gate_m10";
  status: "passed" | "in_progress" | "pending";
  progressLabel: string;
}

/**
 * Evaluates all 4 Constitution Milestone Exit Gates against actual decoded unit
 * counts, logged Preli MCQ net scores (-0.50), and scored IRAC-BD written scripts
 * rather than trusting calendar elapsed time alone.
 */
export function evaluateConstitutionExitGates(params: {
  writtenLogs: ReadonlyArray<{
    entryKind: string;
    totalScoreOutOf20: number | null;
    preliMcqTotal: number | null;
    preliNetScore: number | null;
    durationMins: number | null;
  }>;
  unitsDecodedCount: number;
  writtenEssaysCompleted: number;
}): ConstitutionExitGateStatus[] {
  const { writtenLogs, unitsDecodedCount, writtenEssaysCompleted } = params;

  const hasMcqPassing = (minQ: number, minRatio: number): boolean =>
    writtenLogs.some(
      (w) =>
        w.preliMcqTotal !== null &&
        w.preliMcqTotal >= minQ &&
        w.preliNetScore !== null &&
        w.preliNetScore / w.preliMcqTotal >= minRatio
    );

  const hasIracPassing = (minScore20: number): boolean =>
    writtenLogs.some(
      (w) => w.totalScoreOutOf20 !== null && w.totalScoreOutOf20 >= minScore20
    );

  const g1Mcq = hasMcqPassing(30, 0.8);
  const g1Pass = unitsDecodedCount >= 40 && g1Mcq;

  const g2Mcq = hasMcqPassing(40, 0.82);
  const g2Pass =
    unitsDecodedCount >= 105 && g2Mcq && writtenEssaysCompleted >= 3;

  const g3Mcq = hasMcqPassing(50, 0.85);
  const g3Irac = hasIracPassing(14);
  const g3Pass = unitsDecodedCount >= 150 && g3Mcq && g3Irac;

  const g4Mcq = hasMcqPassing(30, 0.88);
  const g4Endurance =
    writtenLogs.some(
      (w) =>
        (w.entryKind === "monthly_exit_gate" ||
          (w.durationMins !== null && w.durationMins <= 69)) &&
        (w.totalScoreOutOf20 ?? 0) >= 14
    ) || writtenEssaysCompleted >= 12;
  const g4Pass = g4Mcq && g4Endurance;

  const statusOf = (
    passed: boolean,
    started: boolean
  ): "passed" | "in_progress" | "pending" =>
    passed ? "passed" : started ? "in_progress" : "pending";

  return [
    {
      id: "gate_m2",
      status: statusOf(g1Pass, unitsDecodedCount > 0 || g1Mcq),
      progressLabel: g1Pass
        ? "Verified ✓"
        : `Units ${Math.min(40, unitsDecodedCount)}/40 · ${
            g1Mcq ? "MCQ ≥80% ✓" : "Needs ≥80% MCQ"
          }`,
    },
    {
      id: "gate_m5",
      status: statusOf(
        g2Pass,
        unitsDecodedCount >= 40 || g2Mcq || writtenEssaysCompleted > 0
      ),
      progressLabel: g2Pass
        ? "Verified ✓"
        : `Units ${Math.min(105, unitsDecodedCount)}/105 · Essays ${Math.min(
            3,
            writtenEssaysCompleted
          )}/3 · ${g2Mcq ? "MCQ ≥82% ✓" : "Needs ≥82% MCQ"}`,
    },
    {
      id: "gate_m8",
      status: statusOf(
        g3Pass,
        unitsDecodedCount >= 105 || g3Mcq || g3Irac
      ),
      progressLabel: g3Pass
        ? "Verified ✓"
        : `Units ${Math.min(150, unitsDecodedCount)}/150 · ${
            g3Mcq ? "MCQ ≥85% ✓" : "Needs ≥85% MCQ"
          } · ${g3Irac ? "IRAC ≥14/20 ✓" : "Needs ≥14/20"}`,
    },
    {
      id: "gate_m10",
      status: statusOf(g4Pass, g4Mcq || g4Endurance),
      progressLabel: g4Pass
        ? "Verified ✓"
        : `${g4Mcq ? "MCQ ≥88% ✓" : "Needs ≥88% MCQ"} · ${
            g4Endurance ? "60m Endurance ✓" : "Needs 69m / 12 Essays"
          }`,
    },
  ];
}
