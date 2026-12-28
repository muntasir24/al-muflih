import { and, asc, desc, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsMathDailyLogs,
  bcsMathErrorItems,
  bcsMathMockLogs,
  bcsMathWeekProgress,
} from "@/db/schema";
import { getLogicalDateString } from "@/lib/utils";
import { ensureUserVocabPreset } from "./vocab-server";
import {
  computeMathCampaignState,
  getMathWeekSpec,
  getRecommendedInterleavedClusters,
} from "./math-curriculum";
import {
  normalizeMathCluster,
  normalizeMathErrorCode,
} from "./math-parser";
import type {
  MathDailyLogDTO,
  MathDailyRole,
  MathErrorCode,
  MathErrorItemDTO,
  MathMockKind,
  MathMockLogDTO,
  MathSessionMode,
  MathStatsDTO,
  MathVaultItemKind,
  MathWeekProgressDTO,
  MathWorkspacePayload,
} from "./math-types";

function normalizeSessionMode(raw: string): MathSessionMode {
  if (raw === "friday_3h") return "friday_3h";
  if (raw === "emergency_15m") return "emergency_15m";
  return "weekday_60m";
}

function normalizeDailyRole(raw: string): MathDailyRole {
  const valid: readonly MathDailyRole[] = [
    "math_core",
    "math_written",
    "ma_focus",
    "math_ma_mix",
    "friday_engine",
  ];
  return (valid as readonly string[]).includes(raw)
    ? (raw as MathDailyRole)
    : "math_core";
}

function emptyMathDailyLog(
  logDate: string,
  weekNumber: number,
  defaultMode: MathSessionMode,
  defaultRole: MathDailyRole,
  warmupMode: "fluency_bootcamp" | "blank_sheet_formulas"
): MathDailyLogDTO {
  const wk = getMathWeekSpec(weekNumber);
  const defaultTarget =
    defaultRole === "ma_focus"
      ? 20
      : defaultRole === "math_ma_mix"
      ? 15
      : 8;

  return {
    logDate,
    sessionMode: defaultMode,
    dailyRole: defaultRole,
    weekNumber,
    activeTopicTitle:
      defaultRole === "ma_focus" ? wk.maFocusEn : wk.nctbRef,
    warmupKind: warmupMode,
    warmupDrillsAnswered: 0,
    warmupDrillsCorrect: 0,
    formulasReviewedCount: 0,
    warmupNote: null,
    block1Done: false,
    fadingStep1WorkedDone: false,
    fadingStep2Last1Done: false,
    fadingStep3Last2Done: false,
    fadingStep4ColdWrittenDone: false,
    videoCapRespected: true,
    block2Done: false,
    interleavedTargetCount: defaultTarget,
    interleavedSolvedCount: 0,
    interleavedDurationSecs: 0,
    noCalculatorHonored: true,
    writtenFiveMarkDone: false,
    block3Done: false,
    dueErrorsResolvedCount: 0,
    newErrorsLoggedCount: 0,
    formulaNotebookUpdated: false,
    block4Done: false,
    fridayErrorPurgeDone: false,
    fridayMockDone: false,
    fridayPostMortemDone: false,
    emergencyFormula10mDone: false,
    emergencyFiveMcq5mDone: false,
    reflectionNote: null,
  };
}

function dailyRowToDto(
  row: typeof bcsMathDailyLogs.$inferSelect
): MathDailyLogDTO {
  return {
    logDate: row.logDate,
    sessionMode: normalizeSessionMode(row.sessionMode),
    dailyRole: normalizeDailyRole(row.dailyRole),
    weekNumber: Math.min(43, Math.max(1, row.weekNumber || 1)),
    activeTopicTitle: row.activeTopicTitle ?? null,
    warmupKind:
      row.warmupKind === "blank_sheet_formulas"
        ? "blank_sheet_formulas"
        : "fluency_bootcamp",
    warmupDrillsAnswered: row.warmupDrillsAnswered,
    warmupDrillsCorrect: row.warmupDrillsCorrect,
    formulasReviewedCount: row.formulasReviewedCount,
    warmupNote: row.warmupNote ?? null,
    block1Done: row.block1Done,
    fadingStep1WorkedDone: row.fadingStep1WorkedDone,
    fadingStep2Last1Done: row.fadingStep2Last1Done,
    fadingStep3Last2Done: row.fadingStep3Last2Done,
    fadingStep4ColdWrittenDone: row.fadingStep4ColdWrittenDone,
    videoCapRespected: row.videoCapRespected,
    block2Done: row.block2Done,
    interleavedTargetCount: row.interleavedTargetCount,
    interleavedSolvedCount: row.interleavedSolvedCount,
    interleavedDurationSecs: row.interleavedDurationSecs,
    noCalculatorHonored: row.noCalculatorHonored,
    writtenFiveMarkDone: row.writtenFiveMarkDone,
    block3Done: row.block3Done,
    dueErrorsResolvedCount: row.dueErrorsResolvedCount,
    newErrorsLoggedCount: row.newErrorsLoggedCount,
    formulaNotebookUpdated: row.formulaNotebookUpdated,
    block4Done: row.block4Done,
    fridayErrorPurgeDone: row.fridayErrorPurgeDone,
    fridayMockDone: row.fridayMockDone,
    fridayPostMortemDone: row.fridayPostMortemDone,
    emergencyFormula10mDone: row.emergencyFormula10mDone,
    emergencyFiveMcq5mDone: row.emergencyFiveMcq5mDone,
    reflectionNote: row.reflectionNote ?? null,
  };
}

function errorRowToDto(
  row: typeof bcsMathErrorItems.$inferSelect
): MathErrorItemDTO {
  return {
    id: row.id,
    itemKind: (row.itemKind === "formula_sheet"
      ? "formula_sheet"
      : "error_problem") as MathVaultItemKind,
    createdLogDate: row.createdLogDate,
    syllabusCluster: normalizeMathCluster(row.syllabusCluster),
    errorCode: normalizeMathErrorCode(row.errorCode),
    sourceRef: row.sourceRef ?? null,
    problemCue: row.problemCue,
    selfExplanation: row.selfExplanation,
    correctStrategy: row.correctStrategy,
    shortcutBreakNote: row.shortcutBreakNote ?? null,
    timeTakenSecs: row.timeTakenSecs ?? null,
    intervalStage: row.intervalStage,
    nextDueLogDate: row.nextDueLogDate,
    cleanSolveCount: row.cleanSolveCount,
    isRedStarred: row.isRedStarred,
    isMastered: row.isMastered,
    lastPracticedDate: row.lastPracticedDate ?? null,
  };
}

function estimateRowMinutes(row: typeof bcsMathDailyLogs.$inferSelect): number {
  const mode = normalizeSessionMode(row.sessionMode);
  if (mode === "emergency_15m") {
    return (
      (row.emergencyFormula10mDone ? 10 : 0) +
      (row.emergencyFiveMcq5mDone ? 5 : 0)
    );
  }
  if (mode === "friday_3h") {
    return (
      (row.fridayErrorPurgeDone ? 40 : 0) +
      (row.fridayMockDone ? 95 : 0) +
      (row.fridayPostMortemDone ? 45 : 0)
    );
  }
  return (
    (row.block1Done ? 10 : 0) +
    (row.block2Done ? 20 : 0) +
    (row.block3Done ? 20 : 0) +
    (row.block4Done ? 10 : 0)
  );
}

export async function loadBcsMathWorkspaceData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<MathWorkspacePayload> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);

  const [preset, allDailyRows, allVaultRows, weekRows, mockRows] =
    await Promise.all([
      ensureUserVocabPreset(userId),
      db
        .select()
        .from(bcsMathDailyLogs)
        .where(eq(bcsMathDailyLogs.userId, userId))
        .orderBy(desc(bcsMathDailyLogs.logDate)),
      db
        .select()
        .from(bcsMathErrorItems)
        .where(eq(bcsMathErrorItems.userId, userId))
        .orderBy(
          asc(bcsMathErrorItems.isMastered),
          asc(bcsMathErrorItems.nextDueLogDate),
          desc(bcsMathErrorItems.isRedStarred),
          desc(bcsMathErrorItems.createdAt)
        ),
      db
        .select()
        .from(bcsMathWeekProgress)
        .where(eq(bcsMathWeekProgress.userId, userId)),
      db
        .select()
        .from(bcsMathMockLogs)
        .where(eq(bcsMathMockLogs.userId, userId))
        .orderBy(desc(bcsMathMockLogs.mockDate), desc(bcsMathMockLogs.createdAt)),
    ]);

  const campaign = computeMathCampaignState(
    preset.campaignStartDate,
    todayLogical
  );

  const todayRow = allDailyRows.find((r) => r.logDate === todayLogical);
  const dailyLog = todayRow
    ? dailyRowToDto(todayRow)
    : emptyMathDailyLog(
        todayLogical,
        campaign.currentWeekNumber,
        campaign.todaySchedule.sessionMode,
        campaign.todaySchedule.dailyRole,
        campaign.phase.warmupMode
      );

  const allVaultItems = allVaultRows.map(errorRowToDto);
  const dueErrors = allVaultItems.filter(
    (it) =>
      it.itemKind === "error_problem" &&
      !it.isMastered &&
      it.nextDueLogDate <= todayLogical
  );
  const dueFormulas = allVaultItems.filter(
    (it) =>
      it.itemKind === "formula_sheet" &&
      !it.isMastered &&
      it.nextDueLogDate <= todayLogical
  );

  const weekProgressMap: Record<number, MathWeekProgressDTO> = {};
  const theoremsDoneMap: Record<string, boolean> = {};

  for (const w of weekRows) {
    weekProgressMap[w.weekNumber] = {
      weekNumber: w.weekNumber,
      nctbDone: w.nctbDone,
      maDone: w.maDone,
      formulaSheetDone: w.formulaSheetDone,
      deliverableDone: w.deliverableDone,
      notes: w.notes ?? null,
    };
    if (w.theoremsDone && typeof w.theoremsDone === "object") {
      for (const [thId, doneVal] of Object.entries(w.theoremsDone)) {
        if (doneVal) theoremsDoneMap[thId] = true;
      }
    }
  }

  const mocks: MathMockLogDTO[] = mockRows.map((m) => ({
    id: m.id,
    mockDate: m.mockDate,
    mockKind: m.mockKind as MathMockKind,
    title: m.title,
    preliMathCorrect: m.preliMathCorrect ?? null,
    preliMathWrong: m.preliMathWrong ?? null,
    preliMathBlank: m.preliMathBlank ?? null,
    preliMaCorrect: m.preliMaCorrect ?? null,
    preliMaWrong: m.preliMaWrong ?? null,
    preliMaBlank: m.preliMaBlank ?? null,
    preliNetScore35: m.preliNetScore35 ?? null,
    writtenMathScore50: m.writtenMathScore50 ?? null,
    writtenMaCorrect: m.writtenMaCorrect ?? null,
    writtenMaWrong: m.writtenMaWrong ?? null,
    writtenMaNet50: m.writtenMaNet50 ?? null,
    durationMins: m.durationMins ?? null,
    calculatorRuleHonored: m.calculatorRuleHonored,
    blindGuessesCount: m.blindGuessesCount,
    kcstReflection: m.kcstReflection ?? null,
  }));

  let totalMinutes = 0;
  let totalSessionsCompleted = 0;
  let fridaySessionsCompleted = 0;
  let writtenFiveMarkTotal = 0;

  for (const r of allDailyRows) {
    const mins = estimateRowMinutes(r);
    totalMinutes += mins;
    if (mins >= 15) totalSessionsCompleted += 1;
    if (
      r.sessionMode === "friday_3h" &&
      (r.fridayMockDone || r.fridayErrorPurgeDone)
    ) {
      fridaySessionsCompleted += 1;
    }
    if (r.writtenFiveMarkDone) writtenFiveMarkTotal += 1;
  }

  const kcstCounts: Record<MathErrorCode, number> = { K: 0, C: 0, S: 0, T: 0 };
  for (const it of allVaultItems) {
    if (it.itemKind === "error_problem") {
      kcstCounts[it.errorCode] = (kcstCounts[it.errorCode] ?? 0) + 1;
    }
  }

  const latestPreliMock = mocks.find((m) => m.preliNetScore35 !== null);
  const latestWrittenMock = mocks.find(
    (m) => m.writtenMathScore50 !== null || m.writtenMaNet50 !== null
  );
  const latestWrittenCombined100 = latestWrittenMock
    ? Math.round(
        ((latestWrittenMock.writtenMathScore50 ?? 0) +
          (latestWrittenMock.writtenMaNet50 ?? 0)) *
          10
      ) / 10
    : null;

  const weeksCompletedCount = Object.values(weekProgressMap).filter(
    (w) => w.nctbDone && w.maDone
  ).length;
  const formulaSheetsCreatedCount = Object.values(weekProgressMap).filter(
    (w) => w.formulaSheetDone
  ).length;

  const stats: MathStatsDTO = {
    totalSessionsCompleted,
    fridaySessionsCompleted,
    estimatedStudyHours: Math.round((totalMinutes / 60) * 10) / 10,
    targetTotalHours: 387, // 6h/wk Sat-Thu + 3h Friday * 43 weeks = 387h
    weeksCompletedCount,
    formulaSheetsCreatedCount,
    theoremsMasteredCount: Object.entries(theoremsDoneMap).filter(
      ([k, v]) => k.startsWith("th_") && v
    ).length,
    dueErrorsCount: dueErrors.length,
    dueFormulasCount: dueFormulas.length,
    activeErrorsCount: allVaultItems.filter(
      (i) => i.itemKind === "error_problem" && !i.isMastered
    ).length,
    masteredErrorsCount: allVaultItems.filter(
      (i) => i.itemKind === "error_problem" && i.isMastered
    ).length,
    redStarredCount: allVaultItems.filter((i) => i.isRedStarred).length,
    kcstCounts,
    latestPreliNet35: latestPreliMock?.preliNetScore35 ?? null,
    latestWrittenCombined100,
    writtenFiveMarkTotal,
  };

  return {
    todayLogical,
    campaignStartDate: preset.campaignStartDate,
    campaign,
    dailyLog,
    dueErrors,
    dueFormulas,
    allVaultItems,
    weekProgressMap,
    theoremsDoneMap,
    mocks,
    recommendedInterleavedClusters: getRecommendedInterleavedClusters(
      dailyLog.weekNumber
    ),
    stats,
  };
}

export async function loadBcsMathHubSummary(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
) {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);

  const [preset, todayRows, dueRows, weekRows, mockRows] = await Promise.all([
    ensureUserVocabPreset(userId),
    db
      .select()
      .from(bcsMathDailyLogs)
      .where(
        and(
          eq(bcsMathDailyLogs.userId, userId),
          eq(bcsMathDailyLogs.logDate, todayLogical)
        )
      )
      .limit(1),
    db
      .select({ id: bcsMathErrorItems.id })
      .from(bcsMathErrorItems)
      .where(
        and(
          eq(bcsMathErrorItems.userId, userId),
          eq(bcsMathErrorItems.isMastered, false),
          lte(bcsMathErrorItems.nextDueLogDate, todayLogical)
        )
      ),
    db
      .select({
        nctbDone: bcsMathWeekProgress.nctbDone,
        maDone: bcsMathWeekProgress.maDone,
      })
      .from(bcsMathWeekProgress)
      .where(eq(bcsMathWeekProgress.userId, userId)),
    db
      .select({
        preliNetScore35: bcsMathMockLogs.preliNetScore35,
        writtenMathScore50: bcsMathMockLogs.writtenMathScore50,
        writtenMaNet50: bcsMathMockLogs.writtenMaNet50,
      })
      .from(bcsMathMockLogs)
      .where(eq(bcsMathMockLogs.userId, userId))
      .orderBy(desc(bcsMathMockLogs.mockDate), desc(bcsMathMockLogs.createdAt))
      .limit(5),
  ]);

  const campaign = computeMathCampaignState(
    preset.campaignStartDate,
    todayLogical
  );
  const t = todayRows[0];
  const mode = t
    ? normalizeSessionMode(t.sessionMode)
    : campaign.todaySchedule.sessionMode;

  let blocksDone = 0;
  let blocksTotal = 4;

  if (mode === "emergency_15m") {
    blocksTotal = 2;
    blocksDone = t
      ? (t.emergencyFormula10mDone ? 1 : 0) + (t.emergencyFiveMcq5mDone ? 1 : 0)
      : 0;
  } else if (mode === "friday_3h") {
    blocksTotal = 3;
    blocksDone = t
      ? (t.fridayErrorPurgeDone ? 1 : 0) +
        (t.fridayMockDone ? 1 : 0) +
        (t.fridayPostMortemDone ? 1 : 0)
      : 0;
  } else {
    blocksTotal = 4;
    blocksDone = t
      ? (t.block1Done ? 1 : 0) +
        (t.block2Done ? 1 : 0) +
        (t.block3Done ? 1 : 0) +
        (t.block4Done ? 1 : 0)
      : 0;
  }

  const weeksCompletedCount = weekRows.filter(
    (w) => w.nctbDone && w.maDone
  ).length;
  const latestPreli =
    mockRows.find((m) => m.preliNetScore35 !== null)?.preliNetScore35 ?? null;

  return {
    todayLogical,
    campaign,
    sessionMode: mode,
    blocksDone,
    blocksTotal,
    dueVaultCount: dueRows.length,
    weeksCompletedCount,
    latestPreliNet35: latestPreli,
  };
}
