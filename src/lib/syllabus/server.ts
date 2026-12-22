import { randomUUID } from "crypto";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  constitutionReviewLogs,
  constitutionSliceProgress,
  constitutionWrittenDrills,
  dailyActivityScores,
  dailyStudyTasks,
  mcqExamAttempts,
  newspaperDailyLogs,
  newspaperTopics,
  syllabusChunks,
  syllabusHtmlFiles,
  syllabusYoutubeItems,
  syllabusNodes,
  userSettings,
  vivaDailySessions,
  vivaDossierEntries,
  vivaFluencySessions,
  vivaMockBoards,
  vocabOutputDrills,
  vocabReviewLogs,
  writingBackTranslations,
  writingCollocationCards,
  writingDailySessions,
  writingDrafts,
} from "@/db/schema";
import {
  computeDynamicTreeProgress,
  computeStudyDayScore,
  addDaysIso,
} from "./scoring";
import { loadUttoronProgressMap } from "@/lib/uttoron/server";
import {
  normalizeStudyScoringRules,
  SIX_ROOT_SUBJECTS,
  type DailyStudyTaskDTO,
  type StudyExamAttemptSummaryDTO,
  type SyllabusChunkDTO,
  type SyllabusHtmlFileDTO,
  type SyllabusYoutubeItemDTO,
  type SyllabusNodeDTO,
  type SyllabusWorkspacePayload,
  type TargetUnit,
} from "./types";

/**
 * Ensures the 6 core root syllabus nodes exist for the user:
 * Bangla, English, GK, Math, Academic, Other Skill.
 * Idempotent & non-destructive — preserves any existing user branches.
 */
export async function ensureSixRootSubjects(userId: string): Promise<void> {
  const existingRoots = await db
    .select()
    .from(syllabusNodes)
    .where(and(eq(syllabusNodes.userId, userId), eq(syllabusNodes.depth, 0)));

  const existingByCode = new Map(existingRoots.map((r) => [r.subjectCode, r]));
  const existingByTitle = new Map(
    existingRoots.map((r) => [r.title.toLowerCase(), r])
  );

  const toInsert: Array<typeof syllabusNodes.$inferInsert> = [];

  for (const root of SIX_ROOT_SUBJECTS) {
    const found =
      existingByCode.get(root.subjectCode) ??
      existingByTitle.get(root.title.toLowerCase());
    if (!found) {
      const id = randomUUID();
      toInsert.push({
        id,
        userId,
        parentId: null,
        path: id,
        depth: 0,
        sortOrder: root.sortOrder,
        title: root.title,
        subjectCode: root.subjectCode,
        nodeType: "subject",
        marksWeight: root.defaultMarks,
      });
    }
  }

  if (toInsert.length > 0) {
    await db.insert(syllabusNodes).values(toInsert);
  }

  // Ensure Departmental root always stays last (sortOrder = 7)
  const deptRoot = existingByCode.get("departmental");
  if (deptRoot && deptRoot.sortOrder !== 7) {
    await db
      .update(syllabusNodes)
      .set({ sortOrder: 7, updatedAt: new Date() })
      .where(eq(syllabusNodes.id, deptRoot.id));
  }
}

/**
 * Loads the complete Syllabus Workspace payload for SSR or GET /api/syllabus.
 */
export async function loadSyllabusWorkspace(
  userId: string,
  todayLogical: string
): Promise<SyllabusWorkspacePayload> {
  await ensureSixRootSubjects(userId);

  const historyStart = addDaysIso(todayLogical, -120);
  const tomorrowLogical = addDaysIso(todayLogical, 1);

  const [nodeRows, chunkRows, fileRows, youtubeRows, taskRows, attemptRows, settingsRows, uttoronProgress] =
    await Promise.all([
      db
        .select()
        .from(syllabusNodes)
        .where(
          and(
            eq(syllabusNodes.userId, userId),
            eq(syllabusNodes.isArchived, false)
          )
        )
        .orderBy(
          asc(syllabusNodes.depth),
          asc(syllabusNodes.sortOrder),
          asc(syllabusNodes.createdAt)
        ),
      db
        .select()
        .from(syllabusChunks)
        .where(eq(syllabusChunks.userId, userId))
        .orderBy(asc(syllabusChunks.chunkIndex)),
      db
        .select({
          id: syllabusHtmlFiles.id,
          nodeId: syllabusHtmlFiles.nodeId,
          fileName: syllabusHtmlFiles.fileName,
          fileSize: syllabusHtmlFiles.fileSize,
          uploadedDate: syllabusHtmlFiles.uploadedDate,
          createdAt: syllabusHtmlFiles.createdAt,
        })
        .from(syllabusHtmlFiles)
        .where(eq(syllabusHtmlFiles.userId, userId))
        .orderBy(asc(syllabusHtmlFiles.createdAt)),
      db
        .select()
        .from(syllabusYoutubeItems)
        .where(eq(syllabusYoutubeItems.userId, userId))
        .orderBy(
          asc(syllabusYoutubeItems.position),
          asc(syllabusYoutubeItems.createdAt)
        ),
      db
        .select()
        .from(dailyStudyTasks)
        .where(
          and(
            eq(dailyStudyTasks.userId, userId),
            gte(dailyStudyTasks.taskDate, historyStart)
          )
        )
        .orderBy(asc(dailyStudyTasks.sortOrder), asc(dailyStudyTasks.createdAt)),
      db
        .select({
          id: mcqExamAttempts.id,
          attemptDate: mcqExamAttempts.attemptDate,
          scopeLabel: mcqExamAttempts.scopeLabel,
          correctCount: mcqExamAttempts.correctCount,
          totalQuestions: mcqExamAttempts.totalQuestions,
          score: mcqExamAttempts.score,
          maxScore: mcqExamAttempts.maxScore,
        })
        .from(mcqExamAttempts)
        .where(
          and(
            eq(mcqExamAttempts.userId, userId),
            gte(mcqExamAttempts.attemptDate, historyStart)
          )
        )
        .orderBy(asc(mcqExamAttempts.createdAt)),
      db
        .select({ studyScoringRules: userSettings.studyScoringRules })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1),
      loadUttoronProgressMap(userId),
    ]);

  const chunksByNode = new Map<string, SyllabusChunkDTO[]>();
  for (const c of chunkRows) {
    const arr = chunksByNode.get(c.nodeId) ?? [];
    arr.push({
      id: c.id,
      nodeId: c.nodeId,
      chunkIndex: c.chunkIndex,
      title: c.title,
      isCompleted: c.isCompleted,
      completedDate: c.completedDate ?? null,
    });
    chunksByNode.set(c.nodeId, arr);
  }

  const filesByNode = new Map<string, SyllabusHtmlFileDTO[]>();
  for (const f of fileRows) {
    const arr = filesByNode.get(f.nodeId) ?? [];
    arr.push({
      id: f.id,
      nodeId: f.nodeId,
      fileName: f.fileName,
      fileSize: f.fileSize,
      uploadedDate: f.uploadedDate,
      createdAt: f.createdAt.toISOString(),
    });
    filesByNode.set(f.nodeId, arr);
  }

  const youtubeByNode = new Map<string, SyllabusYoutubeItemDTO[]>();
  for (const y of youtubeRows) {
    const arr = youtubeByNode.get(y.nodeId) ?? [];
    arr.push({
      id: y.id,
      nodeId: y.nodeId,
      sourceType: y.sourceType === "playlist" ? "playlist" : "video",
      youtubePlaylistId: y.youtubePlaylistId ?? null,
      playlistTitle: y.playlistTitle ?? null,
      youtubeVideoId: y.youtubeVideoId,
      title: y.title,
      channelTitle: y.channelTitle ?? null,
      durationText: y.durationText ?? null,
      position: y.position,
      isCompleted: y.isCompleted,
      completedDate: y.completedDate ?? null,
      createdAt: y.createdAt.toISOString(),
    });
    youtubeByNode.set(y.nodeId, arr);
  }

  const rawNodes = nodeRows.map((n) => ({
    id: n.id,
    parentId: n.parentId ?? null,
    path: n.path,
    depth: n.depth,
    sortOrder: n.sortOrder,
    title: n.title,
    subjectCode: n.subjectCode,
    nodeType: n.nodeType,
    status: n.status,
    leafProgress: n.leafProgress,
    targetCount: n.targetCount,
    targetUnit: (n.targetUnit as TargetUnit) || "parts",
    priority: n.priority,
    marksWeight: n.marksWeight ?? 0,
    bookPage: n.bookPage ?? null,
    examTags: Array.isArray(n.examTags) ? n.examTags : [],
    completedDate: n.completedDate ?? null,
    notesMd: n.notesMd ?? null,
    chunks: chunksByNode.get(n.id) ?? [],
    htmlFiles: filesByNode.get(n.id) ?? [],
    youtubeItems: youtubeByNode.get(n.id) ?? [],
  }));

  const nodes: SyllabusNodeDTO[] = computeDynamicTreeProgress(rawNodes);

  const tasks: DailyStudyTaskDTO[] = taskRows.map((t) => ({
    id: t.id,
    taskDate: t.taskDate,
    rootNodeId: t.rootNodeId ?? null,
    branchNodeId: t.branchNodeId ?? null,
    title: t.title,
    isCompleted: t.isCompleted,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    sortOrder: t.sortOrder,
  }));

  const examAttempts: StudyExamAttemptSummaryDTO[] = attemptRows.map((a) => ({
    id: a.id,
    attemptDate: a.attemptDate,
    scopeLabel: a.scopeLabel,
    correctCount: a.correctCount,
    totalQuestions: a.totalQuestions,
    score: a.score,
    maxScore: a.maxScore,
  }));

  const scoringRules = normalizeStudyScoringRules(
    settingsRows[0]?.studyScoringRules
  );

  return {
    todayLogical,
    tomorrowLogical,
    nodes,
    tasks,
    examAttempts,
    scoringRules,
    uttoronProgress,
  };
}

/**
 * Atomically recalculates and syncs daily_activity_scores.study_points for a given date.
 */
export async function syncDailyStudyScore(
  userId: string,
  logDate: string,
  todayLogical: string
): Promise<void> {
  const [dayTasks, dayChunks, dayTopics, dayFiles, dayExams, dayVocabLogs, dayVocabDrills, dayConstLogs, dayConstWritten, dayConstSlices, dayWritingSessions, dayWritingDrafts, dayWritingBt, dayWritingCols, dayVivaSessions, dayVivaFluency, dayVivaBoards, dayVivaDossier, dayNewsLogs, dayNewsTopics, settingsRows] =
    await Promise.all([
      db
        .select()
        .from(dailyStudyTasks)
        .where(
          and(
            eq(dailyStudyTasks.userId, userId),
            eq(dailyStudyTasks.taskDate, logDate)
          )
        ),
      db
        .select()
        .from(syllabusChunks)
        .where(
          and(
            eq(syllabusChunks.userId, userId),
            eq(syllabusChunks.completedDate, logDate),
            eq(syllabusChunks.isCompleted, true)
          )
        ),
      db
        .select({
          id: syllabusNodes.id,
          title: syllabusNodes.title,
          bookPage: syllabusNodes.bookPage,
        })
        .from(syllabusNodes)
        .where(
          and(
            eq(syllabusNodes.userId, userId),
            eq(syllabusNodes.completedDate, logDate),
            eq(syllabusNodes.status, "completed")
          )
        ),
      db
        .select({
          id: syllabusHtmlFiles.id,
          nodeId: syllabusHtmlFiles.nodeId,
          fileName: syllabusHtmlFiles.fileName,
          fileSize: syllabusHtmlFiles.fileSize,
          uploadedDate: syllabusHtmlFiles.uploadedDate,
          createdAt: syllabusHtmlFiles.createdAt,
        })
        .from(syllabusHtmlFiles)
        .where(
          and(
            eq(syllabusHtmlFiles.userId, userId),
            eq(syllabusHtmlFiles.uploadedDate, logDate)
          )
        ),
      db
        .select({
          id: mcqExamAttempts.id,
          attemptDate: mcqExamAttempts.attemptDate,
          scopeLabel: mcqExamAttempts.scopeLabel,
          correctCount: mcqExamAttempts.correctCount,
          totalQuestions: mcqExamAttempts.totalQuestions,
          score: mcqExamAttempts.score,
          maxScore: mcqExamAttempts.maxScore,
        })
        .from(mcqExamAttempts)
        .where(
          and(
            eq(mcqExamAttempts.userId, userId),
            eq(mcqExamAttempts.attemptDate, logDate)
          )
        ),
      db
        .select({ id: vocabReviewLogs.id })
        .from(vocabReviewLogs)
        .where(
          and(
            eq(vocabReviewLogs.userId, userId),
            eq(vocabReviewLogs.logDate, logDate)
          )
        ),
      db
        .select({ id: vocabOutputDrills.id })
        .from(vocabOutputDrills)
        .where(
          and(
            eq(vocabOutputDrills.userId, userId),
            eq(vocabOutputDrills.drillDate, logDate)
          )
        ),
      db
        .select({ id: constitutionReviewLogs.id })
        .from(constitutionReviewLogs)
        .where(
          and(
            eq(constitutionReviewLogs.userId, userId),
            eq(constitutionReviewLogs.logDate, logDate)
          )
        ),
      db
        .select({ id: constitutionWrittenDrills.id })
        .from(constitutionWrittenDrills)
        .where(
          and(
            eq(constitutionWrittenDrills.userId, userId),
            eq(constitutionWrittenDrills.drillDate, logDate)
          )
        ),
      db
        .select({ id: constitutionSliceProgress.id })
        .from(constitutionSliceProgress)
        .where(
          and(
            eq(constitutionSliceProgress.userId, userId),
            eq(constitutionSliceProgress.completedDate, logDate)
          )
        ),
      db
        .select({
          block1InputDone: writingDailySessions.block1InputDone,
          block2TranslationDone: writingDailySessions.block2TranslationDone,
          block3WritingDone: writingDailySessions.block3WritingDone,
          block4AuditDone: writingDailySessions.block4AuditDone,
          isFloorMode: writingDailySessions.isFloorMode,
        })
        .from(writingDailySessions)
        .where(
          and(
            eq(writingDailySessions.userId, userId),
            eq(writingDailySessions.logDate, logDate)
          )
        )
        .limit(1),
      db
        .select({ id: writingDrafts.id })
        .from(writingDrafts)
        .where(
          and(
            eq(writingDrafts.userId, userId),
            eq(writingDrafts.logDate, logDate)
          )
        ),
      db
        .select({ id: writingBackTranslations.id })
        .from(writingBackTranslations)
        .where(
          and(
            eq(writingBackTranslations.userId, userId),
            eq(writingBackTranslations.logDate, logDate)
          )
        ),
      db
        .select({ fsrsLastReview: writingCollocationCards.fsrsLastReview })
        .from(writingCollocationCards)
        .where(eq(writingCollocationCards.userId, userId)),
      db
        .select({
          phoneticsShadowingDone: vivaDailySessions.phoneticsShadowingDone,
          fluencyDrillDone: vivaDailySessions.fluencyDrillDone,
          boardSimDone: vivaDailySessions.boardSimDone,
          cyclicSighingDone: vivaDailySessions.cyclicSighingDone,
          videoAuditDone: vivaDailySessions.videoAuditDone,
          isFloorMode: vivaDailySessions.isFloorMode,
        })
        .from(vivaDailySessions)
        .where(
          and(
            eq(vivaDailySessions.userId, userId),
            eq(vivaDailySessions.logDate, logDate)
          )
        )
        .limit(1),
      db
        .select({ id: vivaFluencySessions.id })
        .from(vivaFluencySessions)
        .where(
          and(
            eq(vivaFluencySessions.userId, userId),
            eq(vivaFluencySessions.logDate, logDate)
          )
        ),
      db
        .select({ id: vivaMockBoards.id })
        .from(vivaMockBoards)
        .where(
          and(
            eq(vivaMockBoards.userId, userId),
            eq(vivaMockBoards.logDate, logDate)
          )
        ),
      db
        .select({ id: vivaDossierEntries.id })
        .from(vivaDossierEntries)
        .where(
          and(
            eq(vivaDossierEntries.userId, userId),
            eq(vivaDossierEntries.lastRehearsedDate, logDate)
          )
        ),
      db
        .select({
          step1ReadNotebookLm: newspaperDailyLogs.step1ReadNotebookLm,
          step2ListenPodcast: newspaperDailyLogs.step2ListenPodcast,
          step3GenerateQuiz: newspaperDailyLogs.step3GenerateQuiz,
          step4CaptureTopics: newspaperDailyLogs.step4CaptureTopics,
          step5AnimateResearch: newspaperDailyLogs.step5AnimateResearch,
        })
        .from(newspaperDailyLogs)
        .where(
          and(
            eq(newspaperDailyLogs.userId, userId),
            eq(newspaperDailyLogs.logDate, logDate)
          )
        )
        .limit(1),
      db
        .select({ status: newspaperTopics.status })
        .from(newspaperTopics)
        .where(
          and(
            eq(newspaperTopics.userId, userId),
            eq(newspaperTopics.logDate, logDate)
          )
        ),
      db
        .select({ studyScoringRules: userSettings.studyScoringRules })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1),
    ]);

  const rules = normalizeStudyScoringRules(settingsRows[0]?.studyScoringRules);

  const scored = computeStudyDayScore({
    logDate,
    isPastDay: logDate < todayLogical,
    tasks: dayTasks.map((t) => ({
      id: t.id,
      taskDate: t.taskDate,
      rootNodeId: t.rootNodeId ?? null,
      branchNodeId: t.branchNodeId ?? null,
      title: t.title,
      isCompleted: t.isCompleted,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      sortOrder: t.sortOrder,
    })),
    chunksCompletedToday: dayChunks.map((c) => ({
      id: c.id,
      nodeId: c.nodeId,
      chunkIndex: c.chunkIndex,
      title: c.title,
      isCompleted: c.isCompleted,
      completedDate: c.completedDate ?? null,
    })),
    topicsCompletedToday: dayTopics,
    htmlFilesUploadedToday: dayFiles.map((f) => ({
      id: f.id,
      nodeId: f.nodeId,
      fileName: f.fileName,
      fileSize: f.fileSize,
      uploadedDate: f.uploadedDate,
      createdAt: f.createdAt.toISOString(),
    })),
    examAttemptsToday: dayExams,
    vocabSummaryToday: {
      reviewCount: dayVocabLogs.length,
      drillCount: dayVocabDrills.length,
    },
    constitutionSummaryToday: {
      reviewCount: dayConstLogs.length,
      writtenCount: dayConstWritten.length,
      slicesCompletedCount: dayConstSlices.length,
    },
    writingSummaryToday: {
      blocksDone: dayWritingSessions[0]
        ? [
            dayWritingSessions[0].block1InputDone,
            dayWritingSessions[0].block2TranslationDone,
            dayWritingSessions[0].block3WritingDone,
            dayWritingSessions[0].block4AuditDone,
          ].filter(Boolean).length + (dayWritingSessions[0].isFloorMode ? 1 : 0)
        : 0,
      draftsCount: dayWritingDrafts.length,
      translationsCount: dayWritingBt.length,
      collocationsReviewed: dayWritingCols.filter(
        (c) =>
          c.fsrsLastReview &&
          c.fsrsLastReview.toISOString().slice(0, 10) === logDate
      ).length,
    },
    vivaSummaryToday: {
      drillsDone: dayVivaSessions[0]
        ? [
            dayVivaSessions[0].phoneticsShadowingDone,
            dayVivaSessions[0].fluencyDrillDone,
            dayVivaSessions[0].boardSimDone,
            dayVivaSessions[0].cyclicSighingDone,
            dayVivaSessions[0].videoAuditDone,
          ].filter(Boolean).length + (dayVivaSessions[0].isFloorMode ? 1 : 0)
        : 0,
      fluencyCount: dayVivaFluency.length,
      boardsCount: dayVivaBoards.length,
      dossierRehearsed: dayVivaDossier.length,
    },
    newspaperSummaryToday: {
      stepsDone: dayNewsLogs[0]
        ? [
            dayNewsLogs[0].step1ReadNotebookLm,
            dayNewsLogs[0].step2ListenPodcast,
            dayNewsLogs[0].step3GenerateQuiz,
            dayNewsLogs[0].step4CaptureTopics,
            dayNewsLogs[0].step5AnimateResearch,
          ].filter(Boolean).length
        : 0,
      topicsCaptured: dayNewsTopics.length,
      topicsAnimated: dayNewsTopics.filter(
        (t) => t.status === "animated_understood"
      ).length,
    },
    rules,
  });

  const studyPts = Math.max(0, scored.positivePoints);
  const now = new Date();

  await db
    .insert(dailyActivityScores)
    .values({
      userId,
      logDate,
      ibadahPoints: 0,
      studyPoints: studyPts,
      bonusPoints: 0,
      totalPoints: studyPts,
      tierAchieved: "none",
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [dailyActivityScores.userId, dailyActivityScores.logDate],
      set: {
        studyPoints: studyPts,
        totalPoints: sql`${dailyActivityScores.ibadahPoints} + ${studyPts} + ${dailyActivityScores.bonusPoints}`,
        updatedAt: now,
      },
    });
}
