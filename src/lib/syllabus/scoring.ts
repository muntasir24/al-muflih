import { getCodeforcesRank } from "@/lib/ibadah/scoring";
import type {
  DailyStudyTaskDTO,
  StudyDayBreakdownItem,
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

/**
 * Dynamically computes progress (%) and descendant branch counts for every node.
 * Never trusts or hardcodes parent percentages — always computed from leaf chunks/status.
 */
export function computeDynamicTreeProgress(
  nodes: Array<
    Omit<
      SyllabusNodeDTO,
      "computedProgress" | "totalBranchesCount" | "completedBranchesCount"
    >
  >
): SyllabusNodeDTO[] {
  const childrenByParent = new Map<string, string[]>();
  const nodeMap = new Map<
    string,
    Omit<
      SyllabusNodeDTO,
      "computedProgress" | "totalBranchesCount" | "completedBranchesCount"
    >
  >();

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
    { progress: number; totalBranches: number; completedBranches: number }
  >();

  function evaluate(id: string): {
    progress: number;
    totalBranches: number;
    completedBranches: number;
  } {
    const cached = memo.get(id);
    if (cached) return cached;

    const node = nodeMap.get(id);
    if (!node) {
      return { progress: 0, totalBranches: 0, completedBranches: 0 };
    }

    const childIds = childrenByParent.get(id) ?? [];

    // Compute own progress dynamically (chunks -> youtubeItems -> status/leafProgress -> htmlFiles)
    const ownProgress =
      node.chunks.length > 0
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
        : node.status === "completed"
        ? 100
        : node.leafProgress > 0
        ? Math.min(100, node.leafProgress)
        : node.htmlFiles.length > 0
        ? 50
        : 0;

    if (childIds.length === 0) {
      const res = {
        progress: ownProgress,
        totalBranches: 0,
        completedBranches: 0,
      };
      memo.set(id, res);
      return res;
    }

    let sumProgress = 0;
    let totalBranches = 0;
    let completedBranches = 0;

    for (const cid of childIds) {
      const childRes = evaluate(cid);
      sumProgress += childRes.progress;
      totalBranches += 1 + childRes.totalBranches;
      completedBranches +=
        (childRes.progress >= 100 ? 1 : 0) + childRes.completedBranches;
    }

    const avgProgress = Math.round(sumProgress / childIds.length);
    const res = {
      progress: avgProgress,
      totalBranches,
      completedBranches,
    };
    memo.set(id, res);
    return res;
  }

  return nodes.map((n) => {
    const stats = evaluate(n.id);
    return {
      ...n,
      computedProgress: stats.progress,
      totalBranchesCount: stats.totalBranches,
      completedBranchesCount: stats.completedBranches,
    };
  });
}

/**
 * Computes study points & breakdown for a single day.
 */
export function computeStudyDayScore(params: {
  logDate: string;
  isPastDay: boolean;
  tasks: DailyStudyTaskDTO[];
  chunksCompletedToday: Array<SyllabusChunkDTO & { nodeTitle?: string }>;
  htmlFilesUploadedToday: Array<SyllabusHtmlFileDTO & { nodeTitle?: string }>;
  rules: StudyScoringRules;
}): {
  positivePoints: number;
  penaltyPoints: number;
  netPoints: number;
  completedTasks: number;
  missedTasks: number;
  completedChunks: number;
  htmlUploads: number;
  participated: boolean;
  items: StudyDayBreakdownItem[];
} {
  const {
    logDate,
    isPastDay,
    tasks,
    chunksCompletedToday,
    htmlFilesUploadedToday,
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

  for (const f of htmlFilesUploadedToday) {
    positivePoints += rules.htmlUploadBonus;
    items.push({
      key: `html-${f.id}`,
      label: f.nodeTitle ? `${f.nodeTitle} · ${f.fileName}` : f.fileName,
      kind: "html_upload",
      points: rules.htmlUploadBonus,
    });
  }

  const completedChunks = chunksCompletedToday.length;
  const htmlUploads = htmlFilesUploadedToday.length;
  const participated =
    completedTasks > 0 || completedChunks > 0 || htmlUploads > 0 || missedTasks > 0;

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
  rules: StudyScoringRules;
  todayLogical: string;
  days?: number;
}): StudyRatingPoint[] {
  const { nodes, tasks, rules, todayLogical, days = 30 } = params;

  const nodeTitleMap = new Map<string, string>();
  const chunksByDate = new Map<
    string,
    Array<SyllabusChunkDTO & { nodeTitle?: string }>
  >();
  const filesByDate = new Map<
    string,
    Array<SyllabusHtmlFileDTO & { nodeTitle?: string }>
  >();
  const tasksByDate = new Map<string, DailyStudyTaskDTO[]>();

  for (const n of nodes) {
    nodeTitleMap.set(n.id, n.title);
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

  const startDate = addDaysIso(todayLogical, -(days - 1));
  const points: StudyRatingPoint[] = [];
  let rating = 600;
  let hasStarted = false;

  for (let i = 0; i < days; i++) {
    const logDate = addDaysIso(startDate, i);
    const isPastDay = logDate < todayLogical;
    const dayTasks = tasksByDate.get(logDate) ?? [];
    const dayChunks = chunksByDate.get(logDate) ?? [];
    const dayFiles = filesByDate.get(logDate) ?? [];

    const hasAnyActivity =
      dayTasks.length > 0 || dayChunks.length > 0 || dayFiles.length > 0;
    if (hasAnyActivity) hasStarted = true;

    const scored = computeStudyDayScore({
      logDate,
      isPastDay: isPastDay && hasStarted,
      tasks: dayTasks,
      chunksCompletedToday: dayChunks,
      htmlFilesUploadedToday: dayFiles,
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
  rules: StudyScoringRules;
  todayLogical: string;
}): {
  daysMap: Record<string, StudyHeatmapDay>;
  currentStreak: number;
  bestStreak: number;
  graceUsedRecently: boolean;
  totalActiveDays: number;
} {
  const { nodes, tasks, rules, todayLogical } = params;

  const chunksByDate = new Map<string, number>();
  const filesByDate = new Map<string, number>();
  const tasksByDate = new Map<string, { done: number; total: number }>();

  for (const n of nodes) {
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
    const actions = tStats.done + chunks + uploads;
    const netPoints =
      tStats.done * rules.taskDonePoints +
      chunks * rules.chunkDonePoints +
      uploads * rules.htmlUploadBonus;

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
        // Today hasn't ended yet, don't penalize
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
