export type SubjectCode =
  | "bangla"
  | "english"
  | "gk"
  | "math"
  | "academic"
  | "other"
  | "departmental";

export type TargetUnit = "parts" | "sessions" | "hours" | "days";

export interface StudyScoringRules {
  taskDonePoints: number;
  taskMissPenalty: number;
  chunkDonePoints: number;
  htmlUploadBonus: number;
  dailyGoalTasks: number;
  zeroStudyPenalty: number;
  zeroStudyOptional: boolean;
}

export const DEFAULT_STUDY_SCORING_RULES: StudyScoringRules = {
  taskDonePoints: 20,
  taskMissPenalty: 15,
  chunkDonePoints: 15,
  htmlUploadBonus: 25,
  dailyGoalTasks: 3,
  zeroStudyPenalty: 10,
  zeroStudyOptional: true,
};

export function normalizeStudyScoringRules(
  raw: Partial<StudyScoringRules> | null | undefined
): StudyScoringRules {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_STUDY_SCORING_RULES };
  }
  const clamp = (val: unknown, fallback: number, min = 0, max = 200): number => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };
  return {
    taskDonePoints: clamp(raw.taskDonePoints, DEFAULT_STUDY_SCORING_RULES.taskDonePoints),
    taskMissPenalty: clamp(raw.taskMissPenalty, DEFAULT_STUDY_SCORING_RULES.taskMissPenalty),
    chunkDonePoints: clamp(raw.chunkDonePoints, DEFAULT_STUDY_SCORING_RULES.chunkDonePoints),
    htmlUploadBonus: clamp(raw.htmlUploadBonus, DEFAULT_STUDY_SCORING_RULES.htmlUploadBonus),
    dailyGoalTasks: clamp(raw.dailyGoalTasks, DEFAULT_STUDY_SCORING_RULES.dailyGoalTasks, 1, 20),
    zeroStudyPenalty: clamp(raw.zeroStudyPenalty, DEFAULT_STUDY_SCORING_RULES.zeroStudyPenalty),
    zeroStudyOptional:
      typeof raw.zeroStudyOptional === "boolean"
        ? raw.zeroStudyOptional
        : DEFAULT_STUDY_SCORING_RULES.zeroStudyOptional,
  };
}

export const SIX_ROOT_SUBJECTS: Array<{
  subjectCode: "bangla" | "english" | "gk" | "math" | "academic" | "other";
  title: string;
  bn: string;
  sortOrder: number;
}> = [
  { subjectCode: "bangla", title: "Bangla", bn: "বাংলা", sortOrder: 1 },
  { subjectCode: "english", title: "English", bn: "ইংরেজি", sortOrder: 2 },
  { subjectCode: "gk", title: "GK", bn: "সাধারণ জ্ঞান", sortOrder: 3 },
  { subjectCode: "math", title: "Math", bn: "গণিত", sortOrder: 4 },
  { subjectCode: "academic", title: "Academic", bn: "একাডেমিক", sortOrder: 5 },
  { subjectCode: "other", title: "Other Skill", bn: "অন্যান্য দক্ষতা", sortOrder: 6 },
];

export const TARGET_UNIT_LABELS: Record<
  TargetUnit,
  { singular: string; plural: string; bn: string }
> = {
  parts: { singular: "Part", plural: "Parts", bn: "অংশ" },
  sessions: { singular: "Session", plural: "Sessions", bn: "সেশন" },
  hours: { singular: "Hour", plural: "Hours", bn: "ঘণ্টা" },
  days: { singular: "Day", plural: "Days", bn: "দিন" },
};

export interface SyllabusChunkDTO {
  id: string;
  nodeId: string;
  chunkIndex: number;
  title: string;
  isCompleted: boolean;
  completedDate: string | null;
}

export interface SyllabusHtmlFileDTO {
  id: string;
  nodeId: string;
  fileName: string;
  fileSize: number;
  uploadedDate: string;
  createdAt: string;
}

export interface SyllabusYoutubeItemDTO {
  id: string;
  nodeId: string;
  sourceType: "video" | "playlist";
  youtubePlaylistId: string | null;
  playlistTitle: string | null;
  youtubeVideoId: string;
  title: string;
  channelTitle: string | null;
  durationText: string | null;
  position: number;
  isCompleted: boolean;
  completedDate: string | null;
  createdAt: string;
}

export interface SyllabusNodeDTO {
  id: string;
  parentId: string | null;
  path: string;
  depth: number;
  sortOrder: number;
  title: string;
  subjectCode: SubjectCode;
  nodeType: "subject" | "section" | "topic" | "subtopic";
  status: "not_started" | "in_progress" | "completed";
  leafProgress: number;
  targetCount: number;
  targetUnit: TargetUnit;
  priority: "low" | "medium" | "high" | "urgent";
  notesMd: string | null;
  chunks: SyllabusChunkDTO[];
  htmlFiles: SyllabusHtmlFileDTO[];
  youtubeItems: SyllabusYoutubeItemDTO[];
  // Dynamically computed fields (never hardcoded on parents in DB)
  computedProgress: number;
  totalBranchesCount: number;
  completedBranchesCount: number;
}

export interface DailyStudyTaskDTO {
  id: string;
  taskDate: string;
  rootNodeId: string | null;
  branchNodeId: string | null;
  title: string;
  isCompleted: boolean;
  completedAt: string | null;
  sortOrder: number;
}

export interface StudyDayBreakdownItem {
  key: string;
  label: string;
  kind: "task_done" | "task_missed" | "chunk_done" | "html_upload" | "zero_day";
  points: number;
}

export interface StudyRatingPoint {
  logDate: string;
  rating: number;
  delta: number;
  positivePoints: number;
  penaltyPoints: number;
  netPoints: number;
  completedTasks: number;
  missedTasks: number;
  completedChunks: number;
  htmlUploads: number;
  participated: boolean;
  items: StudyDayBreakdownItem[];
}

export interface StudyHeatmapDay {
  logDate: string;
  completedTasks: number;
  plannedTasks: number;
  completedChunks: number;
  htmlUploads: number;
  netPoints: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface SyllabusWorkspacePayload {
  todayLogical: string;
  tomorrowLogical: string;
  nodes: SyllabusNodeDTO[];
  tasks: DailyStudyTaskDTO[];
  scoringRules: StudyScoringRules;
}
