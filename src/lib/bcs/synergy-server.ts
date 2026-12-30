import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsConstitutionDailyLogs,
  bcsMapDailyLogs,
  bcsMathDailyLogs,
  bcsNewspaperDailyLogs,
  bcsSpeakingDailyLogs,
  bcsUttoronDailyLogs,
  bcsUttoronLectureProgress,
  bcsUttoronPresets,
  bcsVocabDailyLogs,
} from "@/db/schema";
import {
  computeBcsHeatmapStats,
  type BcsDayActivityDTO,
  type BcsHeatmapPayload,
} from "./synergy-governor";

function addDaysIsoUtc(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Aggregates daily study logs across all 7 BCS modules to power the
 * Codeforces-style 10-month activity heatmap & streak counters.
 * Zero schema changes required — reads directly from existing daily logs.
 */
export async function loadBcsActivityHeatmap(
  userId: string,
  todayLogical: string,
  fallbackCampaignStartDate = "2027-01-01",
  fallbackCampaignMonthsTarget = 10
): Promise<BcsHeatmapPayload> {
  const [
    presetRows,
    uttoronDailyRows,
    uttoronLectureRows,
    vocabRows,
    newsRows,
    speakingRows,
    mathRows,
    constRows,
    mapRows,
  ] = await Promise.all([
    db
      .select({
        campaignStartDate: bcsUttoronPresets.campaignStartDate,
        campaignMonthsTarget: bcsUttoronPresets.campaignMonthsTarget,
      })
      .from(bcsUttoronPresets)
      .where(eq(bcsUttoronPresets.userId, userId))
      .limit(1),
    db
      .select({
        logDate: bcsUttoronDailyLogs.logDate,
        stepFsrsDone: bcsUttoronDailyLogs.stepFsrsDone,
        stepLecturePipelineDone: bcsUttoronDailyLogs.stepLecturePipelineDone,
        stepConfusionHarvestDone: bcsUttoronDailyLogs.stepConfusionHarvestDone,
        reviewsCompleted: bcsUttoronDailyLogs.reviewsCompleted,
        newCardsLearned: bcsUttoronDailyLogs.newCardsLearned,
        preExamPracticeCount: bcsUttoronDailyLogs.preExamPracticeCount,
      })
      .from(bcsUttoronDailyLogs)
      .where(eq(bcsUttoronDailyLogs.userId, userId)),
    db
      .select({
        lastStudiedLogDate: bcsUttoronLectureProgress.lastStudiedLogDate,
        foundationVideosUsed: bcsUttoronLectureProgress.foundationVideosUsed,
      })
      .from(bcsUttoronLectureProgress)
      .where(eq(bcsUttoronLectureProgress.userId, userId)),
    db
      .select({
        logDate: bcsVocabDailyLogs.logDate,
        reviewsCompleted: bcsVocabDailyLogs.reviewsCompleted,
        newNotesAdded: bcsVocabDailyLogs.newNotesAdded,
        mfiDone: bcsVocabDailyLogs.mfiDone,
        weekendWrittenDrillDone: bcsVocabDailyLogs.weekendWrittenDrillDone,
      })
      .from(bcsVocabDailyLogs)
      .where(eq(bcsVocabDailyLogs.userId, userId)),
    db
      .select({
        logDate: bcsNewspaperDailyLogs.logDate,
        block1Done: bcsNewspaperDailyLogs.block1Done,
        block2Done: bcsNewspaperDailyLogs.block2Done,
        block3Done: bcsNewspaperDailyLogs.block3Done,
        pass1Done: bcsNewspaperDailyLogs.pass1Done,
        fridayTimedWriteDone: bcsNewspaperDailyLogs.fridayTimedWriteDone,
      })
      .from(bcsNewspaperDailyLogs)
      .where(eq(bcsNewspaperDailyLogs.userId, userId)),
    db
      .select({
        logDate: bcsSpeakingDailyLogs.logDate,
        warmupDone: bcsSpeakingDailyLogs.warmupDone,
        shadowingDone: bcsSpeakingDailyLogs.shadowingDone,
        speakingDone: bcsSpeakingDailyLogs.speakingDone,
        neonAuditDone: bcsSpeakingDailyLogs.neonAuditDone,
        spacedErrorsReviewed: bcsSpeakingDailyLogs.spacedErrorsReviewed,
      })
      .from(bcsSpeakingDailyLogs)
      .where(eq(bcsSpeakingDailyLogs.userId, userId)),
    db
      .select({
        logDate: bcsMathDailyLogs.logDate,
        block1Done: bcsMathDailyLogs.block1Done,
        block2Done: bcsMathDailyLogs.block2Done,
        block3Done: bcsMathDailyLogs.block3Done,
        block4Done: bcsMathDailyLogs.block4Done,
        fridayMockDone: bcsMathDailyLogs.fridayMockDone,
        emergencyFormula10mDone: bcsMathDailyLogs.emergencyFormula10mDone,
        interleavedSolvedCount: bcsMathDailyLogs.interleavedSolvedCount,
      })
      .from(bcsMathDailyLogs)
      .where(eq(bcsMathDailyLogs.userId, userId)),
    db
      .select({
        logDate: bcsConstitutionDailyLogs.logDate,
        block1Done: bcsConstitutionDailyLogs.block1Done,
        block2Done: bcsConstitutionDailyLogs.block2Done,
        block3Done: bcsConstitutionDailyLogs.block3Done,
        reviewsCompleted: bcsConstitutionDailyLogs.reviewsCompleted,
        mvd10mFsrsDone: bcsConstitutionDailyLogs.mvd10mFsrsDone,
      })
      .from(bcsConstitutionDailyLogs)
      .where(eq(bcsConstitutionDailyLogs.userId, userId)),
    db
      .select({
        logDate: bcsMapDailyLogs.logDate,
        block1Done: bcsMapDailyLogs.block1Done,
        block2Done: bcsMapDailyLogs.block2Done,
        block3Done: bcsMapDailyLogs.block3Done,
        coldDueMapsAttempted: bcsMapDailyLogs.coldDueMapsAttempted,
        targetDrawsCount: bcsMapDailyLogs.targetDrawsCount,
        emergencyColdDueDone: bcsMapDailyLogs.emergencyColdDueDone,
      })
      .from(bcsMapDailyLogs)
      .where(eq(bcsMapDailyLogs.userId, userId)),
  ]);

  const moduleSets = new Map<string, Set<string>>();
  const reviewCounts = new Map<string, number>();

  function markDay(date: string | null | undefined, moduleLabel: string, count = 0) {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let set = moduleSets.get(date);
    if (!set) {
      set = new Set<string>();
      moduleSets.set(date, set);
    }
    set.add(moduleLabel);
    if (count > 0) {
      reviewCounts.set(date, (reviewCounts.get(date) ?? 0) + count);
    }
  }

  for (const r of uttoronDailyRows) {
    const activity =
      r.stepFsrsDone ||
      r.stepLecturePipelineDone ||
      r.stepConfusionHarvestDone ||
      r.reviewsCompleted > 0 ||
      r.newCardsLearned > 0 ||
      r.preExamPracticeCount > 0;
    if (activity) {
      markDay(
        r.logDate,
        "Uttoron",
        r.reviewsCompleted + r.newCardsLearned + r.preExamPracticeCount
      );
    }
  }

  for (const r of uttoronLectureRows) {
    if (r.lastStudiedLogDate) {
      markDay(r.lastStudiedLogDate, "Uttoron", r.foundationVideosUsed > 0 ? 1 : 0);
    }
  }

  for (const r of vocabRows) {
    const activity =
      r.reviewsCompleted > 0 ||
      r.newNotesAdded > 0 ||
      r.mfiDone ||
      r.weekendWrittenDrillDone;
    if (activity) {
      markDay(r.logDate, "Vocab", r.reviewsCompleted + r.newNotesAdded);
    }
  }

  for (const r of newsRows) {
    const activity =
      r.block1Done ||
      r.block2Done ||
      r.block3Done ||
      r.pass1Done ||
      r.fridayTimedWriteDone;
    if (activity) {
      markDay(r.logDate, "Newspaper", 1);
    }
  }

  for (const r of speakingRows) {
    const activity =
      r.warmupDone ||
      r.shadowingDone ||
      r.speakingDone ||
      r.neonAuditDone ||
      r.spacedErrorsReviewed > 0;
    if (activity) {
      markDay(r.logDate, "Speaking", Math.max(1, r.spacedErrorsReviewed));
    }
  }

  for (const r of mathRows) {
    const activity =
      r.block1Done ||
      r.block2Done ||
      r.block3Done ||
      r.block4Done ||
      r.fridayMockDone ||
      r.emergencyFormula10mDone ||
      r.interleavedSolvedCount > 0;
    if (activity) {
      markDay(r.logDate, "Math", Math.max(1, r.interleavedSolvedCount));
    }
  }

  for (const r of constRows) {
    const activity =
      r.block1Done ||
      r.block2Done ||
      r.block3Done ||
      r.reviewsCompleted > 0 ||
      r.mvd10mFsrsDone;
    if (activity) {
      markDay(r.logDate, "Constitution", r.reviewsCompleted);
    }
  }

  for (const r of mapRows) {
    const activity =
      r.block1Done ||
      r.block2Done ||
      r.block3Done ||
      r.coldDueMapsAttempted > 0 ||
      r.targetDrawsCount > 0 ||
      r.emergencyColdDueDone;
    if (activity) {
      markDay(
        r.logDate,
        "Maps",
        r.coldDueMapsAttempted + r.targetDrawsCount
      );
    }
  }

  const daysMap: Record<string, BcsDayActivityDTO> = {};
  for (const [date, mods] of moduleSets.entries()) {
    const activeModules = Array.from(mods);
    daysMap[date] = {
      logDate: date,
      activeModules,
      moduleCount: activeModules.length,
      reviewsCount: reviewCounts.get(date) ?? 0,
    };
  }

  const stats = computeBcsHeatmapStats(daysMap, todayLogical);

  const campaignStartDate =
    presetRows[0]?.campaignStartDate ?? fallbackCampaignStartDate;
  const campaignMonthsTarget = Math.min(
    12,
    Math.max(
      1,
      presetRows[0]?.campaignMonthsTarget ?? fallbackCampaignMonthsTarget
    )
  );

  // Align grid across the user's earliest recent activity (or campaignStartDate) through the full campaign horizon
  const totalDays = Math.max(1, campaignMonthsTarget) * 30;
  const campaignEnd = addDaysIsoUtc(campaignStartDate, totalDays - 1);
  const historyFloor = addDaysIsoUtc(todayLogical, -120);

  const recentActive = Object.keys(daysMap)
    .filter((d) => d >= historyFloor)
    .sort()[0];

  let rawStart = campaignStartDate;
  if (todayLogical < rawStart) rawStart = todayLogical;
  if (recentActive && recentActive < rawStart) rawStart = recentActive;

  const [sy, sm, sd] = rawStart.split("-").map(Number);
  const startDow = new Date(Date.UTC(sy, sm - 1, sd)).getUTCDay();
  const gridStartDate = addDaysIsoUtc(rawStart, -startDow);

  const gridEndDate = todayLogical > campaignEnd ? todayLogical : campaignEnd;

  return {
    todayLogical,
    gridStartDate,
    gridEndDate,
    daysMap,
    stats,
  };
}
