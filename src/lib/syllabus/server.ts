import { randomUUID } from "crypto";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyStudyTasks,
  syllabusChunks,
  syllabusHtmlFiles,
  syllabusYoutubeItems,
  syllabusNodes,
  userSettings,
} from "@/db/schema";
import {
  computeDynamicTreeProgress,
  computeStudyDayScore,
  addDaysIso,
} from "./scoring";
import {
  normalizeStudyScoringRules,
  SIX_ROOT_SUBJECTS,
  type DailyStudyTaskDTO,
  type SyllabusChunkDTO,
  type SyllabusHtmlFileDTO,
  type SyllabusYoutubeItemDTO,
  type SyllabusNodeDTO,
  type SyllabusWorkspacePayload,
  type TargetUnit,
} from "./types";

/**
 * Ensures the 6 core root syllabus nodes exist for the user:
 * Bangla (with Karok & Sondhi starter branches), English, GK, Math, Academic, Other Skill.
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

  let banglaRootId: string | null =
    existingByCode.get("bangla")?.id ??
    existingByTitle.get("bangla")?.id ??
    null;

  const toInsert: Array<typeof syllabusNodes.$inferInsert> = [];

  for (const root of SIX_ROOT_SUBJECTS) {
    const found =
      existingByCode.get(root.subjectCode) ??
      existingByTitle.get(root.title.toLowerCase());
    if (!found) {
      const id = randomUUID();
      if (root.subjectCode === "bangla") {
        banglaRootId = id;
      }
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
      });
    }
  }

  if (toInsert.length > 0) {
    await db.insert(syllabusNodes).values(toInsert);
  }

  // Ensure Bangla has starter Karok & Sondhi ONLY when Bangla has 0 children
  if (banglaRootId) {
    const banglaChildren = await db
      .select({ id: syllabusNodes.id })
      .from(syllabusNodes)
      .where(
        and(
          eq(syllabusNodes.userId, userId),
          eq(syllabusNodes.parentId, banglaRootId)
        )
      )
      .limit(1);

    if (banglaChildren.length === 0) {
      const karokId = randomUUID();
      const sondhiId = randomUUID();
      await db.insert(syllabusNodes).values([
        {
          id: karokId,
          userId,
          parentId: banglaRootId,
          path: `${banglaRootId}.${karokId}`,
          depth: 1,
          sortOrder: 1,
          title: "Karok",
          subjectCode: "bangla",
          nodeType: "topic",
          priority: "high",
        },
        {
          id: sondhiId,
          userId,
          parentId: banglaRootId,
          path: `${banglaRootId}.${sondhiId}`,
          depth: 1,
          sortOrder: 2,
          title: "Sondhi",
          subjectCode: "bangla",
          nodeType: "topic",
          priority: "medium",
        },
      ]);
    }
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

  const [nodeRows, chunkRows, fileRows, youtubeRows, taskRows, settingsRows] =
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
        .orderBy(asc(syllabusNodes.depth), asc(syllabusNodes.sortOrder), asc(syllabusNodes.createdAt)),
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
        .orderBy(asc(syllabusYoutubeItems.position), asc(syllabusYoutubeItems.createdAt)),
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
        .select({ studyScoringRules: userSettings.studyScoringRules })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1),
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

  const scoringRules = normalizeStudyScoringRules(
    settingsRows[0]?.studyScoringRules
  );

  return {
    todayLogical,
    tomorrowLogical,
    nodes,
    tasks,
    scoringRules,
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
  const [dayTasks, dayChunks, dayFiles, settingsRows] = await Promise.all([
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
    htmlFilesUploadedToday: dayFiles.map((f) => ({
      id: f.id,
      nodeId: f.nodeId,
      fileName: f.fileName,
      fileSize: f.fileSize,
      uploadedDate: f.uploadedDate,
      createdAt: f.createdAt.toISOString(),
    })),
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
