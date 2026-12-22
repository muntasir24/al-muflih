import { getCodeforcesRank } from "@/lib/ibadah/scoring";
import type {
  DailyStudyTaskDTO,
  StudyDayBreakdownItem,
  StudyExamAttemptSummaryDTO,
  StudyHeatmapDay,
  StudyRatingPoint,
  StudyScoringRules,
  SyllabusChunkDTO,
  SyllabusHtmlFileDTO,
  SyllabusNodeDTO,
} from "./types";

export { getCodeforcesRank };

export function addDaysIso(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

type RawSyllabusNode = Omit<
  SyllabusNodeDTO,
  | "computedProgress"
  | "effectiveMarks"
  | "totalBranchesCount"
  | "completedBranchesCount"
  | "leafCount"
  | "completedLeafCount"
>;

/**
 * Dynamically computes progress (%), effective marks, and descendant leaf/branch counts for every node.
 * Never trusts or hardcodes parent percentages — always computed from leaves.
 */
export function computeDynamicTreeProgress(
  nodes: RawSyllabusNode[]
): SyllabusNodeDTO[] {
  const childrenByParent = new Map<string, string[]>();
  const nodeMap = new Map<string, RawSyllabusNode>();

  for (const n of nodes) {
    nodeMap.set(n.id, n);
    if (n.parentId) {
      const list = childrenByParent.get(n.parentId) ?? [];
      list.push(n.id);
      childrenByParent.set(n.parentId, list);
    }
  }

  const memo = new Map<
    string,
    {
      progress: number;
      effectiveMarks: number;
      totalBranches: number;
      completedBranches: number;
      leafCount: number;
      completedLeafCount: number;
    }
  >();

  function evaluate(id: string): {
    progress: number;
    effectiveMarks: number;
    totalBranches: number;
    completedBranches: number;
    leafCount: number;
    completedLeafCount: number;
  } {
    const cached = memo.get(id);
    if (cached) return cached;

    const node = nodeMap.get(id);
    if (!node) {
      return {
        progress: 0,
        effectiveMarks: 0,
        totalBranches: 0,
        completedBranches: 0,
        leafCount: 0,
        completedLeafCount: 0,
      };
    }

    const childIds = childrenByParent.get(id) ?? [];

    // Compute own progress dynamically (explicit completed -> chunks -> youtubeItems -> leafProgress -> htmlFiles)
    const ownProgress =
      node.status === "completed"
        ? 100
        : node.chunks.length > 0
        ? Math.round(
            (node.chunks.filter((c) => c.isCompleted).length / node.chunks.length) *
              100
          )
        : node.youtubeItems.length > 0
        ? Math.round(
            (node.youtubeItems.filter((v) => v.isCompleted).length /
              node.youtubeItems.length) *
              100
          )
        : node.leafProgress > 0
        ? Math.min(100, node.leafProgress)
        : node.htmlFiles.length > 0
        ? 50
        : 0;

    if (childIds.length === 0) {
      const isLeafDone = ownProgress >= 100;
      const res = {
        progress: ownProgress,
        effectiveMarks: node.marksWeight,
        totalBranches: 0,
        completedBranches: 0,
        leafCount: node.depth > 0 ? 1 : 0,
        completedLeafCount: node.depth > 0 && isLeafDone ? 1 : 0,
      };
      memo.set(id, res);
      return res;
    }

    let sumProgress = 0;
    let sumMarks = 0;
    let totalBranches = 0;
    let completedBranches = 0;
    let leafCount = 0;
    let completedLeafCount = 0;

    for (const cid of childIds) {
      const childRes = evaluate(cid);
      sumProgress += childRes.progress;
      sumMarks += childRes.effectiveMarks;
      totalBranches += 1 + childRes.totalBranches;
      completedBranches +=
        (childRes.progress >= 100 ? 1 : 0) + childRes.completedBranches;
      leafCount += childRes.leafCount;
      completedLeafCount += childRes.completedLeafCount;
    }

    const avgProgress = Math.round(sumProgress / childIds.length);
    const effectiveMarks = node.marksWeight > 0 ? node.marksWeight : sumMarks;
    const res = {
      progress: avgProgress,
      effectiveMarks,
      totalBranches,
      completedBranches,
      leafCount,
      completedLeafCount,
    };
    memo.set(id, res);
    return res;
  }

  return nodes.map((n) => {
    const stats = evaluate(n.id);
    return {
      ...n,
      computedProgress: stats.progress,
      effectiveMarks: stats.effectiveMarks,
      totalBranchesCount: stats.totalBranches,
      completedBranchesCount: stats.completedBranches,
      leafCount: stats.leafCount,
      completedLeafCount: stats.completedLeafCount,
    };
  });
}

export function computeExamDayBonusPoints(
  attempts: Array<{ correctCount: number }>
): number {
  const raw = attempts.reduce((sum, a) => sum + 15 + a.correctCount * 2, 0);
  return Math.min(120, raw);
}

/**
 * Computes study points & breakdown for a single day.
 * Includes completed todos, missed todos, completed chunks, ticked chapters, HTML uploads, and MCQ exams.
 */
export function computeStudyDayScore(params: {
  logDate: string;
  isPastDay: boolean;
  tasks: DailyStudyTaskDTO[];
  chunksCompletedToday: Array<SyllabusChunkDTO & { nodeTitle?: string }>;
  topicsCompletedToday?: Array<{ id: string; title: string; bookPage?: string | null }>;
  htmlFilesUploadedToday: Array<SyllabusHtmlFileDTO & { nodeTitle?: string }>;
  examAttemptsToday?: StudyExamAttemptSummaryDTO[];
  vocabSummaryToday?: { reviewCount: number; drillCount: number };
  constitutionSummaryToday?: {
    reviewCount: number;
    writtenCount: number;
    slicesCompletedCount: number;
  };
  writingSummaryToday?: {
    blocksDone: number;
    draftsCount: number;
    translationsCount: number;
    collocationsReviewed: number;
  };
  vivaSummaryToday?: {
    drillsDone: number;
    fluencyCount: number;
    boardsCount: number;
    dossierRehearsed: number;
  };
  newspaperSummaryToday?: {
    stepsDone: number;
    topicsCaptured: number;
    topicsAnimated: number;
  };
  rules: StudyScoringRules;
}): {
  positivePoints: number;
  penaltyPoints: number;
  netPoints: number;
  completedTasks: number;
  missedTasks: number;
  completedChunks: number;
  htmlUploads: number;
  examAttempts: number;
  participated: boolean;
  items: StudyDayBreakdownItem[];
} {
  const {
    logDate,
    isPastDay,
    tasks,
    chunksCompletedToday,
    topicsCompletedToday = [],
    htmlFilesUploadedToday,
    examAttemptsToday = [],
    vocabSummaryToday,
    constitutionSummaryToday,
    writingSummaryToday,
    vivaSummaryToday,
    newspaperSummaryToday,
    rules,
  } = params;

  const items: StudyDayBreakdownItem[] = [];
  let positivePoints = 0;
  let penaltyPoints = 0;
  let completedTasks = 0;
  let missedTasks = 0;

  for (const t of tasks) {
    if (t.isCompleted) {
      completedTasks += 1;
      positivePoints += rules.taskDonePoints;
      items.push({
        key: `task-done-${t.id}`,
        label: `Todo: ${t.title}`,
        kind: "task_done",
        points: rules.taskDonePoints,
      });
    } else if (isPastDay) {
      missedTasks += 1;
      penaltyPoints += rules.taskMissPenalty;
      items.push({
        key: `task-miss-${t.id}`,
        label: `Missed Todo: ${t.title}`,
        kind: "task_missed",
        points: -rules.taskMissPenalty,
      });
    }
  }

  for (const ch of chunksCompletedToday) {
    positivePoints += rules.chunkDonePoints;
    items.push({
      key: `chunk-${ch.id}`,
      label: ch.nodeTitle ? `${ch.nodeTitle} · ${ch.title}` : ch.title,
      kind: "chunk_done",
      points: rules.chunkDonePoints,
    });
  }

  for (const topic of topicsCompletedToday) {
    positivePoints += rules.chunkDonePoints;
    items.push({
      key: `topic-${topic.id}`,
      label: topic.bookPage ? `Chapter: ${topic.title} (p.${topic.bookPage})` : `Chapter: ${topic.title}`,
      kind: "topic_done",
      points: rules.chunkDonePoints,
    });
  }

  for (const f of htmlFilesUploadedToday) {
    positivePoints += rules.htmlUploadBonus;
    items.push({
      key: `html-${f.id}`,
      label: f.nodeTitle ? `${f.nodeTitle} · ${f.fileName}` : f.fileName,
      kind: "html_upload",
      points: rules.htmlUploadBonus,
    });
  }

  let examCapRemaining = 120;
  for (const ex of examAttemptsToday) {
    const rawPts = 15 + ex.correctCount * 2;
    const pts = Math.min(examCapRemaining, rawPts);
    examCapRemaining = Math.max(0, examCapRemaining - pts);
    positivePoints += pts;
    items.push({
      key: `exam-${ex.id}`,
      label: `Exam: ${ex.scopeLabel} (${ex.correctCount}/${ex.totalQuestions})`,
      kind: "exam_attempt",
      points: pts,
    });
  }

  let vocabPts = 0;
  if (vocabSummaryToday) {
    if (vocabSummaryToday.reviewCount >= 15) vocabPts += 25;
    else if (vocabSummaryToday.reviewCount >= 5) vocabPts += 15;
    vocabPts += vocabSummaryToday.drillCount * 20;
    vocabPts = Math.min(45, vocabPts);
    if (vocabPts > 0) {
      positivePoints += vocabPts;
      items.push({
        key: `vocab-${logDate}`,
        label: `Vocab FSRS (${vocabSummaryToday.reviewCount} reviews, ${vocabSummaryToday.drillCount} written)`,
        kind: "vocab_session",
        points: vocabPts,
      });
    }
  }

  let constitutionPts = 0;
  if (constitutionSummaryToday) {
    if (constitutionSummaryToday.reviewCount >= 15) constitutionPts += 25;
    else if (constitutionSummaryToday.reviewCount >= 5) constitutionPts += 15;
    constitutionPts += constitutionSummaryToday.writtenCount * 20;
    constitutionPts += constitutionSummaryToday.slicesCompletedCount * 15;
    constitutionPts = Math.min(50, constitutionPts);
    if (constitutionPts > 0) {
      positivePoints += constitutionPts;
      items.push({
        key: `constitution-${logDate}`,
        label: `Constitution FSRS (${constitutionSummaryToday.reviewCount} reviews, ${constitutionSummaryToday.writtenCount} written, ${constitutionSummaryToday.slicesCompletedCount} slice)`,
        kind: "constitution_session",
        points: constitutionPts,
      });
    }
  }

  let writingPts = 0;
  if (writingSummaryToday) {
    writingPts += writingSummaryToday.blocksDone * 6;
    writingPts += writingSummaryToday.draftsCount * 15;
    writingPts += writingSummaryToday.translationsCount * 15;
    writingPts += Math.min(10, writingSummaryToday.collocationsReviewed * 2);
    writingPts = Math.min(45, writingPts);
    if (writingPts > 0) {
      positivePoints += writingPts;
      items.push({
        key: `writing-${logDate}`,
        label: `Translation & Writing (${writingSummaryToday.blocksDone} blocks, ${writingSummaryToday.draftsCount} drafts, ${writingSummaryToday.translationsCount} trans)`,
        kind: "writing_session",
        points: writingPts,
      });
    }
  }

  let vivaPts = 0;
  if (vivaSummaryToday) {
    vivaPts += vivaSummaryToday.drillsDone * 6;
    vivaPts += vivaSummaryToday.fluencyCount * 12;
    vivaPts += vivaSummaryToday.boardsCount * 15;
    vivaPts += Math.min(10, vivaSummaryToday.dossierRehearsed * 3);
    vivaPts = Math.min(40, vivaPts);
    if (vivaPts > 0) {
      positivePoints += vivaPts;
      items.push({
        key: `viva-${logDate}`,
        label: `Viva & Speaking (${vivaSummaryToday.drillsDone} drills, ${vivaSummaryToday.fluencyCount} fluency, ${vivaSummaryToday.boardsCount} boards)`,
        kind: "viva_session",
        points: vivaPts,
      });
    }
  }

  let newspaperPts = 0;
  if (newspaperSummaryToday) {
    newspaperPts += newspaperSummaryToday.stepsDone * 4;
    newspaperPts += newspaperSummaryToday.topicsCaptured * 5;
    newspaperPts += newspaperSummaryToday.topicsAnimated * 8;
    newspaperPts = Math.min(35, newspaperPts);
    if (newspaperPts > 0) {
      positivePoints += newspaperPts;
      items.push({
        key: `newspaper-${logDate}`,
        label: `Newspaper & Animations (${newspaperSummaryToday.stepsDone}/5 steps, ${newspaperSummaryToday.topicsCaptured} topics, ${newspaperSummaryToday.topicsAnimated} animated)`,
        kind: "newspaper_session",
        points: newspaperPts,
      });
    }
  }

  const completedChunks = chunksCompletedToday.length + topicsCompletedToday.length;
  const htmlUploads = htmlFilesUploadedToday.length;
  const examAttempts = examAttemptsToday.length;
  const participated =
    completedTasks > 0 ||
    completedChunks > 0 ||
    htmlUploads > 0 ||
    examAttempts > 0 ||
    vocabPts > 0 ||
    constitutionPts > 0 ||
    writingPts > 0 ||
    vivaPts > 0 ||
    newspaperPts > 0 ||
    missedTasks > 0;

  if (
    isPastDay &&
    !participated &&
    !rules.zeroStudyOptional &&
    rules.zeroStudyPenalty > 0
  ) {
    penaltyPoints += rules.zeroStudyPenalty;
    items.push({
      key: `zero-${logDate}`,
      label: "No study activity logged",
      kind: "zero_day",
      points: -rules.zeroStudyPenalty,
    });
  }

  return {
    positivePoints,
    penaltyPoints,
    netPoints: positivePoints - penaltyPoints,
    completedTasks,
    missedTasks,
    completedChunks,
    htmlUploads,
    examAttempts,
    participated,
    items,
  };
}

/**
 * Computes 30-day Codeforces-style Study Rating history starting at 600.
 */
export function computeStudyRatingHistory(params: {
  nodes: SyllabusNodeDTO[];
  tasks: DailyStudyTaskDTO[];
  examAttempts?: StudyExamAttemptSummaryDTO[];
  rules: StudyScoringRules;
  todayLogical: string;
  days?: number;
}): StudyRatingPoint[] {
  const { nodes, tasks, examAttempts = [], rules, todayLogical, days = 30 } = params;

  const chunksByDate = new Map<
    string,
    Array<SyllabusChunkDTO & { nodeTitle?: string }>
  >();
  const topicsByDate = new Map<
    string,
    Array<{ id: string; title: string; bookPage?: string | null }>
  >();
  const filesByDate = new Map<
    string,
    Array<SyllabusHtmlFileDTO & { nodeTitle?: string }>
  >();
  const tasksByDate = new Map<string, DailyStudyTaskDTO[]>();
  const examsByDate = new Map<string, StudyExamAttemptSummaryDTO[]>();

  for (const n of nodes) {
    if (n.status === "completed" && n.completedDate && n.chunks.length === 0) {
      const arr = topicsByDate.get(n.completedDate) ?? [];
      arr.push({ id: n.id, title: n.title, bookPage: n.bookPage });
      topicsByDate.set(n.completedDate, arr);
    }
    for (const c of n.chunks) {
      if (c.isCompleted && c.completedDate) {
        const arr = chunksByDate.get(c.completedDate) ?? [];
        arr.push({ ...c, nodeTitle: n.title });
        chunksByDate.set(c.completedDate, arr);
      }
    }
    for (const f of n.htmlFiles) {
      if (f.uploadedDate) {
        const arr = filesByDate.get(f.uploadedDate) ?? [];
        arr.push({ ...f, nodeTitle: n.title });
        filesByDate.set(f.uploadedDate, arr);
      }
    }
  }

  for (const t of tasks) {
    const arr = tasksByDate.get(t.taskDate) ?? [];
    arr.push(t);
    tasksByDate.set(t.taskDate, arr);
  }

  for (const ex of examAttempts) {
    const arr = examsByDate.get(ex.attemptDate) ?? [];
    arr.push(ex);
    examsByDate.set(ex.attemptDate, arr);
  }

  const startDate = addDaysIso(todayLogical, -(days - 1));
  const points: StudyRatingPoint[] = [];
  let rating = 600;
  let hasStarted = false;

  for (let i = 0; i < days; i++) {
    const logDate = addDaysIso(startDate, i);
    const isPastDay = logDate < todayLogical;
    const dayTasks = tasksByDate.get(logDate) ?? [];
    const dayChunks = chunksByDate.get(logDate) ?? [];
    const dayTopics = topicsByDate.get(logDate) ?? [];
    const dayFiles = filesByDate.get(logDate) ?? [];
    const dayExams = examsByDate.get(logDate) ?? [];

    const hasAnyActivity =
      dayTasks.length > 0 ||
      dayChunks.length > 0 ||
      dayTopics.length > 0 ||
      dayFiles.length > 0 ||
      dayExams.length > 0;
    if (hasAnyActivity) hasStarted = true;

    const scored = computeStudyDayScore({
      logDate,
      isPastDay: isPastDay && hasStarted,
      tasks: dayTasks,
      chunksCompletedToday: dayChunks,
      topicsCompletedToday: dayTopics,
      htmlFilesUploadedToday: dayFiles,
      examAttemptsToday: dayExams,
      rules,
    });

    const delta = hasStarted ? Math.max(-120, Math.min(180, scored.netPoints)) : 0;
    rating = Math.max(300, Math.min(2800, rating + delta));

    points.push({
      logDate,
      rating,
      delta,
      positivePoints: scored.positivePoints,
      penaltyPoints: scored.penaltyPoints,
      netPoints: scored.netPoints,
      completedTasks: scored.completedTasks,
      missedTasks: scored.missedTasks,
      completedChunks: scored.completedChunks,
      htmlUploads: scored.htmlUploads,
      examAttempts: scored.examAttempts,
      participated: scored.participated,
      items: scored.items,
    });
  }

  return points;
}

/**
 * Computes 16-week (112-day) Study Heatmap data & Forgiving Streak ("Never Miss Twice").
 */
export function computeStudyHeatmapAndStreak(params: {
  nodes: SyllabusNodeDTO[];
  tasks: DailyStudyTaskDTO[];
  examAttempts?: StudyExamAttemptSummaryDTO[];
  rules: StudyScoringRules;
  todayLogical: string;
}): {
  daysMap: Record<string, StudyHeatmapDay>;
  currentStreak: number;
  bestStreak: number;
  graceUsedRecently: boolean;
  totalActiveDays: number;
} {
  const { nodes, tasks, examAttempts = [], rules, todayLogical } = params;

  const chunksByDate = new Map<string, number>();
  const filesByDate = new Map<string, number>();
  const tasksByDate = new Map<string, { done: number; total: number }>();
  const examsByDate = new Map<string, StudyExamAttemptSummaryDTO[]>();

  for (const n of nodes) {
    if (n.status === "completed" && n.completedDate && n.chunks.length === 0) {
      chunksByDate.set(
        n.completedDate,
        (chunksByDate.get(n.completedDate) ?? 0) + 1
      );
    }
    for (const c of n.chunks) {
      if (c.isCompleted && c.completedDate) {
        chunksByDate.set(
          c.completedDate,
          (chunksByDate.get(c.completedDate) ?? 0) + 1
        );
      }
    }
    for (const f of n.htmlFiles) {
      if (f.uploadedDate) {
        filesByDate.set(
          f.uploadedDate,
          (filesByDate.get(f.uploadedDate) ?? 0) + 1
        );
      }
    }
  }

  for (const t of tasks) {
    const prev = tasksByDate.get(t.taskDate) ?? { done: 0, total: 0 };
    tasksByDate.set(t.taskDate, {
      done: prev.done + (t.isCompleted ? 1 : 0),
      total: prev.total + 1,
    });
  }

  for (const ex of examAttempts) {
    const arr = examsByDate.get(ex.attemptDate) ?? [];
    arr.push(ex);
    examsByDate.set(ex.attemptDate, arr);
  }

  const daysMap: Record<string, StudyHeatmapDay> = {};
  const totalDays = 112;
  const startDate = addDaysIso(todayLogical, -(totalDays - 1));
  const goal = Math.max(1, rules.dailyGoalTasks);

  let totalActiveDays = 0;
  let bestStreak = 0;
  let running = 0;
  let consecutiveMisses = 0;

  const dateList: string[] = [];
  for (let i = 0; i < totalDays; i++) {
    const d = addDaysIso(startDate, i);
    dateList.push(d);

    const tStats = tasksByDate.get(d) ?? { done: 0, total: 0 };
    const chunks = chunksByDate.get(d) ?? 0;
    const uploads = filesByDate.get(d) ?? 0;
    const dayExams = examsByDate.get(d) ?? [];
    const examCount = dayExams.length;
    const actions = tStats.done + chunks + uploads + examCount;
    const netPoints =
      tStats.done * rules.taskDonePoints +
      chunks * rules.chunkDonePoints +
      uploads * rules.htmlUploadBonus +
      computeExamDayBonusPoints(dayExams);

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (actions > 0) {
      totalActiveDays += 1;
      const ratio = actions / goal;
      if (ratio >= 1.5) level = 4;
      else if (ratio >= 1.0) level = 3;
      else if (ratio >= 0.5) level = 2;
      else level = 1;
    }

    daysMap[d] = {
      logDate: d,
      completedTasks: tStats.done,
      plannedTasks: tStats.total,
      completedChunks: chunks,
      htmlUploads: uploads,
      examAttempts: examCount,
      netPoints,
      level,
    };

    if (actions > 0) {
      running += 1;
      consecutiveMisses = 0;
      if (running > bestStreak) bestStreak = running;
    } else if (d < todayLogical) {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) {
        running = 0;
      }
    }
  }

  // Compute current streak walking backwards from today with Never Miss Twice grace
  let currentStreak = 0;
  let graceUsedRecently = false;
  let misses = 0;

  for (let i = dateList.length - 1; i >= 0; i--) {
    const d = dateList[i];
    const entry = daysMap[d];
    const active = entry && entry.level > 0;
    if (active) {
      currentStreak += 1;
      misses = 0;
    } else {
      if (d === todayLogical) {
        continue;
      }
      misses += 1;
      if (misses === 1) {
        graceUsedRecently = true;
      } else {
        break;
      }
    }
  }

  return {
    daysMap,
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    graceUsedRecently: currentStreak > 0 && graceUsedRecently,
    totalActiveDays,
  };
}
