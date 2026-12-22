import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { newspaperDailyLogs, newspaperTopics } from "@/db/schema";
import { addDaysIso } from "@/lib/syllabus/scoring";
import type {
  NewspaperCategory,
  NewspaperDailyLogDTO,
  NewspaperTopicDTO,
  NewspaperTopicStatus,
  NewspaperWorkspacePayload,
} from "./types";

function isLogActive(l: NewspaperDailyLogDTO): boolean {
  return (
    l.step1ReadNotebookLm ||
    l.step2ListenPodcast ||
    l.step3GenerateQuiz ||
    l.step4CaptureTopics ||
    l.step5AnimateResearch
  );
}

function computeNewspaperForgivingStreak(
  logs: NewspaperDailyLogDTO[],
  todayLogical: string
): number {
  const activeDates = new Set(logs.filter(isLogActive).map((l) => l.logDate));
  if (activeDates.size === 0) return 0;

  let streak = 0;
  let consecutiveMisses = 0;
  let cursor = todayLogical;

  for (let i = 0; i < 120; i++) {
    if (activeDates.has(cursor)) {
      streak += 1;
      consecutiveMisses = 0;
    } else if (i === 0) {
      consecutiveMisses = 0;
    } else {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) break;
    }
    cursor = addDaysIso(cursor, -1);
  }
  return streak;
}

export async function loadNewspaperWorkspace(
  userId: string,
  todayLogical: string
): Promise<NewspaperWorkspacePayload> {
  const ninetyDaysAgo = addDaysIso(todayLogical, -90);

  const [logRows, topicRows] = await Promise.all([
    db
      .select()
      .from(newspaperDailyLogs)
      .where(
        and(
          eq(newspaperDailyLogs.userId, userId),
          gte(newspaperDailyLogs.logDate, ninetyDaysAgo)
        )
      )
      .orderBy(desc(newspaperDailyLogs.logDate)),
    db
      .select({
        id: newspaperTopics.id,
        logDate: newspaperTopics.logDate,
        title: newspaperTopics.title,
        category: newspaperTopics.category,
        sourcePaper: newspaperTopics.sourcePaper,
        keyTakeaway: newspaperTopics.keyTakeaway,
        status: newspaperTopics.status,
        geminiLink: newspaperTopics.geminiLink,
        animationHtml: newspaperTopics.animationHtml,
        animationFileName: newspaperTopics.animationFileName,
        createdAt: newspaperTopics.createdAt,
        updatedAt: newspaperTopics.updatedAt,
      })
      .from(newspaperTopics)
      .where(eq(newspaperTopics.userId, userId))
      .orderBy(desc(newspaperTopics.createdAt))
      .limit(100),
  ]);

  const recentLogs: NewspaperDailyLogDTO[] = logRows.map((l) => ({
    id: l.id,
    logDate: l.logDate,
    step1ReadNotebookLm: l.step1ReadNotebookLm,
    step2ListenPodcast: l.step2ListenPodcast,
    step3GenerateQuiz: l.step3GenerateQuiz,
    step4CaptureTopics: l.step4CaptureTopics,
    step5AnimateResearch: l.step5AnimateResearch,
    sourcesRead: l.sourcesRead ?? null,
    quizScore: l.quizScore ?? null,
    notes: l.notes ?? null,
    updatedAt: l.updatedAt.toISOString(),
  }));

  const todayLog = recentLogs.find((l) => l.logDate === todayLogical) ?? null;
  const activeDaysCount = recentLogs.filter(isLogActive).length;
  const forgivingStreak = computeNewspaperForgivingStreak(
    recentLogs,
    todayLogical
  );

  const topics: NewspaperTopicDTO[] = topicRows.map((t) => ({
    id: t.id,
    logDate: t.logDate,
    title: t.title,
    category: (t.category || "Bangladesh") as NewspaperCategory,
    sourcePaper: t.sourcePaper ?? null,
    keyTakeaway: t.keyTakeaway ?? null,
    status: (t.status === "animated_understood"
      ? "animated_understood"
      : "to_research") as NewspaperTopicStatus,
    geminiLink: t.geminiLink ?? null,
    hasAnimationHtml: Boolean(t.animationHtml && t.animationHtml.length > 0),
    animationFileName: t.animationFileName ?? null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  const topicsAnimatedCount = topics.filter(
    (t) => t.status === "animated_understood"
  ).length;

  return {
    todayLogical,
    todayLog,
    recentLogs,
    activeDaysCount,
    forgivingStreak,
    topics,
    topicsTotalCount: topics.length,
    topicsAnimatedCount,
    topicsPendingCount: topics.length - topicsAnimatedCount,
  };
}
