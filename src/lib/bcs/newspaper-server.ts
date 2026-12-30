import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsNewspaperDailyLogs,
  bcsNewspaperMonthlyAudits,
} from "@/db/schema";
import { getLogicalDateString } from "@/lib/utils";
import { ensureUserVocabPreset } from "./vocab-server";
import {
  computeNewspaperCampaignPhase,
  getRecommendedWeeklyErrors,
  type MonthlyAuditDTO,
  type NewspaperDailyLogDTO,
  type NewspaperSessionMode,
  type NewspaperStatsDTO,
  type NewspaperWorkspacePayload,
  type RecentSessionPointDTO,
} from "./newspaper-types";

function emptyNewspaperDailyLog(
  logDate: string,
  campaignDay: number,
  phaseTask: string
): NewspaperDailyLogDTO {
  const [y, m, d] = logDate.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const isFriday = dow === 5;
  return {
    logDate,
    sessionMode: isFriday ? "friday_simulation" : "weekday_3x30",
    pdfName: null,
    englishTitle: null,
    englishSource: null,
    englishPage: null,
    englishThemeTab: null,
    englishWordCount: null,
    pass1ReadSecs: null,
    readingWpm: null,
    pass1Done: false,
    pass2Done: false,
    pass3Done: false,
    banglaTitle: null,
    banglaSource: null,
    banglaPage: null,
    banglaThemeTab: null,
    banglaReadDone: false,
    skipSummary: null,
    block1Done: false,
    collocations: [],
    mentorSentences: [],
    sentenceCombiningDone: false,
    translationDone: false,
    translationScore25: null,
    translationTrapsNote: null,
    block2Done: false,
    focusErrors: getRecommendedWeeklyErrors(campaignDay),
    outlineDone: false,
    writingTaskType: phaseTask,
    handwrittenDone: false,
    handwrittenWordsEst: null,
    writingScore10: null,
    weakestSentencesNote: null,
    khataNoteSummary: null,
    khataLoggedDone: false,
    block3Done: false,
    shadowingDone: false,
    shadowingPasses: 0,
    speakingDrillDone: false,
    speakingTop3Slips: null,
    vivaQaDone: false,
    block4Done: false,
    fridayTimedWriteDone: false,
    fridayKhataAuditDone: false,
    fridayCollocationRepairDone: false,
    fridayVivaMockDone: false,
  };
}

function normalizeSessionMode(raw: string): NewspaperSessionMode {
  if (raw === "friday_simulation") return "friday_simulation";
  if (
    raw === "zero_day_10m" ||
    raw === "zero_day_15m" ||
    raw === "zero_day_20m"
  ) {
    return "zero_day_10m";
  }
  return "weekday_3x30";
}

function dailyRowToDto(
  row: typeof bcsNewspaperDailyLogs.$inferSelect,
  campaignDay: number,
  phaseTask: string
): NewspaperDailyLogDTO {
  return {
    logDate: row.logDate,
    sessionMode: normalizeSessionMode(row.sessionMode),
    pdfName: row.pdfName ?? null,
    englishTitle: row.englishTitle ?? null,
    englishSource: row.englishSource ?? null,
    englishPage: row.englishPage ?? null,
    englishThemeTab: row.englishThemeTab ?? null,
    englishWordCount: row.englishWordCount ?? null,
    pass1ReadSecs: row.pass1ReadSecs ?? null,
    readingWpm: row.readingWpm ?? null,
    pass1Done: row.pass1Done,
    pass2Done: row.pass2Done,
    pass3Done: row.pass3Done,
    banglaTitle: row.banglaTitle ?? null,
    banglaSource: row.banglaSource ?? null,
    banglaPage: row.banglaPage ?? null,
    banglaThemeTab: row.banglaThemeTab ?? null,
    banglaReadDone: row.banglaReadDone,
    skipSummary: row.skipSummary ?? null,
    block1Done: row.block1Done,
    collocations: row.collocations ?? [],
    mentorSentences: row.mentorSentences ?? [],
    sentenceCombiningDone: row.sentenceCombiningDone,
    translationDone: row.translationDone,
    translationScore25: row.translationScore25 ?? null,
    translationTrapsNote: row.translationTrapsNote ?? null,
    block2Done: row.block2Done,
    focusErrors:
      row.focusErrors && row.focusErrors.length > 0
        ? row.focusErrors
        : getRecommendedWeeklyErrors(campaignDay),
    outlineDone: row.outlineDone,
    writingTaskType: row.writingTaskType ?? phaseTask,
    handwrittenDone: row.handwrittenDone,
    handwrittenWordsEst: row.handwrittenWordsEst ?? null,
    writingScore10: row.writingScore10 ?? null,
    weakestSentencesNote: row.weakestSentencesNote ?? null,
    khataNoteSummary: row.khataNoteSummary ?? null,
    khataLoggedDone: row.khataLoggedDone,
    block3Done: row.block3Done,
    shadowingDone: row.shadowingDone,
    shadowingPasses: row.shadowingPasses,
    speakingDrillDone: row.speakingDrillDone,
    speakingTop3Slips: row.speakingTop3Slips ?? null,
    vivaQaDone: row.vivaQaDone,
    block4Done: row.block4Done,
    fridayTimedWriteDone: row.fridayTimedWriteDone,
    fridayKhataAuditDone: row.fridayKhataAuditDone,
    fridayCollocationRepairDone: row.fridayCollocationRepairDone,
    fridayVivaMockDone: row.fridayVivaMockDone,
  };
}

function countBlocksDoneForRow(
  row: typeof bcsNewspaperDailyLogs.$inferSelect
): number {
  const mode = normalizeSessionMode(row.sessionMode);
  if (mode === "friday_simulation") {
    return (
      (row.fridayTimedWriteDone ? 1 : 0) +
      (row.fridayKhataAuditDone ? 1 : 0) +
      (row.fridayCollocationRepairDone ? 1 : 0)
    );
  }
  if (mode === "zero_day_10m") {
    return (row.pass1Done ? 1 : 0) + (row.khataLoggedDone ? 1 : 0);
  }
  return (
    (row.block1Done ? 1 : 0) +
    (row.block2Done ? 1 : 0) +
    (row.block3Done ? 1 : 0)
  );
}

export async function loadBcsNewspaperWorkspaceData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<NewspaperWorkspacePayload> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);

  const [preset, allDailyRows, auditRows] = await Promise.all([
    ensureUserVocabPreset(userId),
    db
      .select()
      .from(bcsNewspaperDailyLogs)
      .where(eq(bcsNewspaperDailyLogs.userId, userId))
      .orderBy(desc(bcsNewspaperDailyLogs.logDate)),
    db
      .select()
      .from(bcsNewspaperMonthlyAudits)
      .where(eq(bcsNewspaperMonthlyAudits.userId, userId))
      .orderBy(desc(bcsNewspaperMonthlyAudits.auditMonth)),
  ]);

  const campaign = computeNewspaperCampaignPhase(
    preset.campaignStartDate,
    todayLogical
  );

  const todayRow = allDailyRows.find((r) => r.logDate === todayLogical);
  const dailyLog = todayRow
    ? dailyRowToDto(
        todayRow,
        campaign.campaignDay,
        campaign.phase.dailyWritingTask
      )
    : emptyNewspaperDailyLog(
        todayLogical,
        campaign.campaignDay,
        campaign.phase.dailyWritingTask
      );

  let totalEditorialsRead = 0;
  let totalCollocationsLogged = 0;
  let totalHandwrittenDrafts = 0;
  let totalSpeakingSessions = 0;
  let fridayMocksCompleted = 0;
  let khataDaysLogged = 0;

  let latestWpm: number | null = null;
  let wpmSum = 0;
  let wpmCnt = 0;
  let trSum = 0;
  let trCnt = 0;
  let wrSum = 0;
  let wrCnt = 0;

  for (const d of allDailyRows) {
    if (d.block1Done || d.pass1Done || d.englishTitle) {
      totalEditorialsRead += 1;
    }
    totalCollocationsLogged += (d.collocations ?? []).filter(
      (c) => c.chunkEn?.trim().length > 0
    ).length;
    if (d.handwrittenDone) totalHandwrittenDrafts += 1;
    if (d.speakingDrillDone || d.vivaQaDone || d.block4Done) {
      totalSpeakingSessions += 1;
    }
    if (d.fridayTimedWriteDone) fridayMocksCompleted += 1;
    if (
      d.khataLoggedDone ||
      (d.khataNoteSummary && d.khataNoteSummary.trim().length > 0)
    ) {
      khataDaysLogged += 1;
    }

    if (d.readingWpm && d.readingWpm > 0) {
      if (latestWpm === null) latestWpm = d.readingWpm;
      wpmSum += d.readingWpm;
      wpmCnt += 1;
    }
    if (
      d.translationScore25 !== null &&
      d.translationScore25 !== undefined &&
      d.translationScore25 > 0
    ) {
      trSum += d.translationScore25;
      trCnt += 1;
    }
    if (
      d.writingScore10 !== null &&
      d.writingScore10 !== undefined &&
      d.writingScore10 > 0
    ) {
      wrSum += d.writingScore10;
      wrCnt += 1;
    }
  }

  const recentSessions: RecentSessionPointDTO[] = allDailyRows
    .slice(0, 14)
    .map((r) => ({
      logDate: r.logDate,
      englishTitle: r.englishTitle ?? null,
      readingWpm: r.readingWpm ?? null,
      translationScore25: r.translationScore25 ?? null,
      writingScore10: r.writingScore10 ?? null,
      blocksDone: countBlocksDoneForRow(r),
    }));

  const monthlyAudits: MonthlyAuditDTO[] = auditRows.map((a) => ({
    id: a.id,
    auditMonth: a.auditMonth,
    auditDate: a.auditDate,
    unseenReadingWpm: a.unseenReadingWpm ?? null,
    errorsPer100Words: a.errorsPer100Words ?? null,
    timedEssayWords55m: a.timedEssayWords55m ?? null,
    speaking60sSlips: a.speaking60sSlips ?? null,
    khataCitationsCount: a.khataCitationsCount ?? null,
    notes: a.notes ?? null,
  }));

  const stats: NewspaperStatsDTO = {
    totalDailySessions: allDailyRows.length,
    totalEditorialsRead,
    totalCollocationsLogged,
    totalHandwrittenDrafts,
    totalSpeakingSessions,
    fridayMocksCompleted,
    khataDaysLogged,
    latestWpm,
    avgWpm: wpmCnt > 0 ? Math.round(wpmSum / wpmCnt) : null,
    avgTranslation25:
      trCnt > 0 ? Math.round((trSum / trCnt) * 10) / 10 : null,
    avgWriting10: wrCnt > 0 ? Math.round((wrSum / wrCnt) * 10) / 10 : null,
    recentSessions,
  };

  return {
    todayLogical,
    campaign,
    dailyLog,
    monthlyAudits,
    stats,
  };
}

export async function loadBcsNewspaperHubSummary(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
) {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);

  const [preset, allDailyRows] = await Promise.all([
    ensureUserVocabPreset(userId),
    db
      .select({
        logDate: bcsNewspaperDailyLogs.logDate,
        sessionMode: bcsNewspaperDailyLogs.sessionMode,
        englishTitle: bcsNewspaperDailyLogs.englishTitle,
        readingWpm: bcsNewspaperDailyLogs.readingWpm,
        writingScore10: bcsNewspaperDailyLogs.writingScore10,
        block1Done: bcsNewspaperDailyLogs.block1Done,
        block2Done: bcsNewspaperDailyLogs.block2Done,
        block3Done: bcsNewspaperDailyLogs.block3Done,
        pass1Done: bcsNewspaperDailyLogs.pass1Done,
        handwrittenDone: bcsNewspaperDailyLogs.handwrittenDone,
        khataNoteSummary: bcsNewspaperDailyLogs.khataNoteSummary,
        khataLoggedDone: bcsNewspaperDailyLogs.khataLoggedDone,
        collocations: bcsNewspaperDailyLogs.collocations,
        fridayTimedWriteDone: bcsNewspaperDailyLogs.fridayTimedWriteDone,
        fridayKhataAuditDone: bcsNewspaperDailyLogs.fridayKhataAuditDone,
        fridayCollocationRepairDone:
          bcsNewspaperDailyLogs.fridayCollocationRepairDone,
      })
      .from(bcsNewspaperDailyLogs)
      .where(eq(bcsNewspaperDailyLogs.userId, userId))
      .orderBy(desc(bcsNewspaperDailyLogs.logDate)),
  ]);

  const campaign = computeNewspaperCampaignPhase(
    preset.campaignStartDate,
    todayLogical
  );

  const todayRow = allDailyRows.find((r) => r.logDate === todayLogical);
  const [y, m, d] = todayLogical.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const defaultMode: NewspaperSessionMode =
    dow === 5 ? "friday_simulation" : "weekday_3x30";
  const sessionMode = todayRow
    ? normalizeSessionMode(todayRow.sessionMode)
    : defaultMode;

  let totalEditorialsRead = 0;
  let totalCollocationsLogged = 0;
  let totalHandwrittenDrafts = 0;
  let khataDaysLogged = 0;
  let latestWpm: number | null = null;
  let wrSum = 0;
  let wrCnt = 0;

  for (const r of allDailyRows) {
    if (r.block1Done || r.pass1Done || r.englishTitle) {
      totalEditorialsRead += 1;
    }
    totalCollocationsLogged += (r.collocations ?? []).filter(
      (c) => c.chunkEn?.trim().length > 0
    ).length;
    if (r.handwrittenDone) totalHandwrittenDrafts += 1;
    if (
      r.khataLoggedDone ||
      (r.khataNoteSummary && r.khataNoteSummary.trim().length > 0)
    ) {
      khataDaysLogged += 1;
    }
    if (r.readingWpm && r.readingWpm > 0 && latestWpm === null) {
      latestWpm = r.readingWpm;
    }
    if (
      r.writingScore10 !== null &&
      r.writingScore10 !== undefined &&
      r.writingScore10 > 0
    ) {
      wrSum += r.writingScore10;
      wrCnt += 1;
    }
  }

  const blocksDone = todayRow
    ? sessionMode === "friday_simulation"
      ? (todayRow.fridayTimedWriteDone ? 1 : 0) +
        (todayRow.fridayKhataAuditDone ? 1 : 0) +
        (todayRow.fridayCollocationRepairDone ? 1 : 0)
      : sessionMode === "zero_day_10m"
      ? (todayRow.pass1Done ? 1 : 0) + (todayRow.khataLoggedDone ? 1 : 0)
      : (todayRow.block1Done ? 1 : 0) +
        (todayRow.block2Done ? 1 : 0) +
        (todayRow.block3Done ? 1 : 0)
    : 0;

  return {
    todayLogical,
    campaign,
    sessionMode,
    blocksDone,
    blocksTotal: sessionMode === "zero_day_10m" ? 2 : 3,
    totalEditorialsRead,
    totalCollocationsLogged,
    totalHandwrittenDrafts,
    khataDaysLogged,
    latestWpm,
    avgWriting10: wrCnt > 0 ? Math.round((wrSum / wrCnt) * 10) / 10 : null,
    englishTitle: todayRow?.englishTitle ?? null,
  };
}
