import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  geminiApiUsageLogs,
  mcqExamAttempts,
  scannedBookPages,
  syllabusMcqs,
  syllabusNodes,
  userSettings,
} from "@/db/schema";
import { ensureSixRootSubjects, syncDailyStudyScore } from "@/lib/syllabus/server";
import { normalizeDesiredRetention } from "./fsrs";
import { getGeminiKeyStatus } from "./gemini";
import {
  isDueForReview,
  type ExamAttemptDTO,
  type ExamMode,
  type ExamsWorkspacePayload,
  type ExamTreeNodeDTO,
  type McqLanguage,
  type McqYieldTier,
  type MistakeReason,
  type MonthlyApiUsageDTO,
  type OptionKey,
  type ScannedBookPageDTO,
  type SyllabusMcqDTO,
  type WeakTopicSummaryDTO,
} from "./types";

function getCurrentMonthKey(todayLogical: string): string {
  return todayLogical.slice(0, 7);
}

export async function loadExamsWorkspace(
  userId: string,
  todayLogical: string
): Promise<ExamsWorkspacePayload> {
  await ensureSixRootSubjects(userId);
  const monthKey = getCurrentMonthKey(todayLogical);

  const [nodeRows, mcqRows, attemptRows, usageRows, scannedPageRows, settingsRows] = await Promise.all([
    db
      .select({
        id: syllabusNodes.id,
        parentId: syllabusNodes.parentId,
        depth: syllabusNodes.depth,
        sortOrder: syllabusNodes.sortOrder,
        title: syllabusNodes.title,
        subjectCode: syllabusNodes.subjectCode,
        bookPage: syllabusNodes.bookPage,
      })
      .from(syllabusNodes)
      .where(
        and(eq(syllabusNodes.userId, userId), eq(syllabusNodes.isArchived, false))
      )
      .orderBy(asc(syllabusNodes.depth), asc(syllabusNodes.sortOrder)),
    db
      .select()
      .from(syllabusMcqs)
      .where(eq(syllabusMcqs.userId, userId))
      .orderBy(desc(syllabusMcqs.mistakeWeight), desc(syllabusMcqs.createdAt)),
    db
      .select()
      .from(mcqExamAttempts)
      .where(eq(mcqExamAttempts.userId, userId))
      .orderBy(desc(mcqExamAttempts.createdAt))
      .limit(30),
    db
      .select()
      .from(geminiApiUsageLogs)
      .where(
        and(
          eq(geminiApiUsageLogs.userId, userId),
          eq(geminiApiUsageLogs.monthKey, monthKey)
        )
      ),
    db
      .select()
      .from(scannedBookPages)
      .where(eq(scannedBookPages.userId, userId))
      .orderBy(desc(scannedBookPages.createdAt)),
    db
      .select({ fsrsDesiredRetention: userSettings.fsrsDesiredRetention })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
  ]);

  const mcqCountByNode = new Map<string, number>();
  const weightSumByNode = new Map<string, number>();
  const mistakeCountByNode = new Map<string, number>();
  const attemptsByNode = new Map<string, { attempted: number; wrong: number }>();

  for (const m of mcqRows) {
    mcqCountByNode.set(m.nodeId, (mcqCountByNode.get(m.nodeId) ?? 0) + 1);
    weightSumByNode.set(
      m.nodeId,
      (weightSumByNode.get(m.nodeId) ?? 0) + m.mistakeWeight
    );
    if (m.mistakeWeight > 0) {
      mistakeCountByNode.set(
        m.nodeId,
        (mistakeCountByNode.get(m.nodeId) ?? 0) + 1
      );
    }
    const prev = attemptsByNode.get(m.nodeId) ?? { attempted: 0, wrong: 0 };
    prev.attempted += m.timesAttempted;
    prev.wrong += m.timesWrong;
    attemptsByNode.set(m.nodeId, prev);
  }

  const nodeMap = new Map(nodeRows.map((n) => [n.id, n]));
  const buildBreadcrumb = (nodeId: string): string => {
    const parts: string[] = [];
    let cur = nodeMap.get(nodeId);
    let guard = 0;
    while (cur && guard < 8) {
      parts.unshift(cur.title);
      cur = cur.parentId ? nodeMap.get(cur.parentId) : undefined;
      guard += 1;
    }
    return parts.join(" › ");
  };

  // Sort roots with Departmental pinned last
  const sortedNodeRows = [...nodeRows].sort((a, b) => {
    if (a.depth === 0 && b.depth === 0) {
      if (a.subjectCode === "departmental" && b.subjectCode !== "departmental") return 1;
      if (b.subjectCode === "departmental" && a.subjectCode !== "departmental") return -1;
    }
    if (a.depth !== b.depth) return a.depth - b.depth;
    return a.sortOrder - b.sortOrder;
  });

  const nodes: ExamTreeNodeDTO[] = sortedNodeRows.map((n) => ({
    id: n.id,
    parentId: n.parentId ?? null,
    depth: n.depth,
    sortOrder: n.sortOrder,
    title: n.title,
    subjectCode: n.subjectCode,
    bookPage: n.bookPage ?? null,
    mcqCount: mcqCountByNode.get(n.id) ?? 0,
    mistakeCount: mistakeCountByNode.get(n.id) ?? 0,
    mistakeWeightSum: weightSumByNode.get(n.id) ?? 0,
  }));

  const mcqs: SyllabusMcqDTO[] = mcqRows.map((m) => ({
    id: m.id,
    nodeId: m.nodeId,
    parentMcqId: m.parentMcqId ?? null,
    bookSource: m.bookSource === "other_book" ? "other_book" : "bcs_digest",
    sourceType: m.sourceType === "ai_generated" ? "ai_generated" : "extracted",
    yieldTier: (m.yieldTier === "high_yield" || m.yieldTier === "bonus"
      ? m.yieldTier
      : "must_know") as McqYieldTier,
    language: (m.language === "bn" ? "bn" : "en") as McqLanguage,
    questionText: m.questionText,
    options: m.optionsJson,
    correctOption: m.correctOption as OptionKey,
    examTag: m.examTag ?? null,
    referenceSource: m.referenceSource ?? null,
    bookSolutionMd: m.bookSolutionMd ?? null,
    explanation: m.explanationJson ?? null,
    timesAttempted: m.timesAttempted,
    timesWrong: m.timesWrong,
    consecutiveCorrect: m.consecutiveCorrect,
    mistakeWeight: m.mistakeWeight,
    lastMissedAt: m.lastMissedAt ? m.lastMissedAt.toISOString() : null,
    srIntervalDays: m.srIntervalDays ?? 0,
    nextReviewAt: m.nextReviewAt ? m.nextReviewAt.toISOString() : null,
    mistakeReason: (m.mistakeReason as MistakeReason | null) ?? null,
    fsrsState: m.fsrsState ?? 0,
    fsrsStability: m.fsrsStability ?? 0,
    fsrsDifficulty: m.fsrsDifficulty ?? 0,
    fsrsReps: m.fsrsReps ?? 0,
    fsrsLapses: m.fsrsLapses ?? 0,
    fsrsLastReview: m.fsrsLastReview ? m.fsrsLastReview.toISOString() : null,
    createdAt: m.createdAt.toISOString(),
  }));

  const attempts: ExamAttemptDTO[] = attemptRows.map((a) => ({
    id: a.id,
    nodeId: a.nodeId ?? null,
    scopeLabel: a.scopeLabel,
    mode: (a.mode === "mistakes" || a.mode === "smart_mix"
      ? a.mode
      : "all") as ExamMode,
    totalQuestions: a.totalQuestions,
    marksPerQuestion: a.marksPerQuestion,
    negativeMark: a.negativeMark,
    score: a.score,
    maxScore: a.maxScore,
    correctCount: a.correctCount,
    wrongCount: a.wrongCount,
    skippedCount: a.skippedCount,
    durationSeconds: a.durationSeconds,
    attemptDate: a.attemptDate,
    createdAt: a.createdAt.toISOString(),
  }));

  const weakTopics: WeakTopicSummaryDTO[] = [];
  for (const [nodeId, weightSum] of weightSumByNode.entries()) {
    if (weightSum <= 0) continue;
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const stats = attemptsByNode.get(nodeId) ?? { attempted: 0, wrong: 0 };
    const accuracy =
      stats.attempted > 0
        ? Math.max(0, Math.round(((stats.attempted - stats.wrong) / stats.attempted) * 100))
        : 0;
    weakTopics.push({
      nodeId,
      title: node.title,
      subjectCode: node.subjectCode,
      breadcrumb: buildBreadcrumb(nodeId),
      totalMcqs: mcqCountByNode.get(nodeId) ?? 0,
      mistakeMcqs: mistakeCountByNode.get(nodeId) ?? 0,
      totalMistakeWeight: weightSum,
      accuracyPercent: accuracy,
    });
  }
  weakTopics.sort(
    (a, b) =>
      b.totalMistakeWeight - a.totalMistakeWeight ||
      a.accuracyPercent - b.accuracyPercent
  );

  let todayFreeCalls = 0;
  let freeCalls = 0;
  let searchGroundedCalls = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  const dhakaDateFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
  });

  for (const u of usageRows) {
    freeCalls += 1;
    if (dhakaDateFmt.format(u.createdAt) === todayLogical) {
      todayFreeCalls += 1;
    }
    if (u.searchGrounded) searchGroundedCalls += 1;
    totalInputTokens += u.inputTokens;
    totalOutputTokens += u.outputTokens;
  }

  const apiUsage: MonthlyApiUsageDTO = {
    monthKey,
    todayFreeCalls,
    freeDailyLimit: 500,
    freeCalls,
    searchGroundedCalls,
    searchMonthlyLimit: 5000,
    totalInputTokens,
    totalOutputTokens,
  };

  const scannedPages: ScannedBookPageDTO[] = scannedPageRows.map((p) => ({
    id: p.id,
    bookSource: p.bookSource === "other_book" ? "other_book" : "bcs_digest",
    pageNumber: p.pageNumber ?? null,
    imageHash: p.imageHash,
    fileName: p.fileName ?? null,
    nodeId: p.nodeId ?? null,
    mcqCount: p.mcqCount,
    scannedDate: p.scannedDate,
    createdAt: p.createdAt.toISOString(),
  }));

  const nowMs = Date.now();
  const dueTodayCount = mcqs.filter((m) =>
    isDueForReview(m.nextReviewAt, m.mistakeWeight, nowMs, m.fsrsState)
  ).length;
  const fsrsDesiredRetention = normalizeDesiredRetention(
    settingsRows[0]?.fsrsDesiredRetention
  );
  const todayNewFsrsCount = mcqs.filter((m) => {
    if (m.fsrsState <= 0) return false;
    const refDate = m.fsrsLastReview ?? m.createdAt;
    return dhakaDateFmt.format(new Date(refDate)) === todayLogical && m.fsrsReps <= 1;
  }).length;

  return {
    todayLogical,
    nodes,
    mcqs,
    attempts,
    weakTopics,
    apiUsage,
    scannedPages,
    dueTodayCount,
    fsrsDesiredRetention,
    todayNewFsrsCount,
    keyStatus: getGeminiKeyStatus(),
  };
}

/**
 * Feeds completed MCQ exam activity into daily_activity_scores.study_points
 * so exam sessions automatically light up the Study Heatmap & Rating Chart.
 */
export async function syncExamActivityToDailyScore(
  userId: string,
  logDate: string,
  todayLogical: string
): Promise<void> {
  await syncDailyStudyScore(userId, logDate, todayLogical);
}
