import type { UttoronItemProgressDTO } from "@/lib/uttoron/types";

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
  subjectCode: "bangla" | "english" | "gk" | "math" | "academic" | "other" | "departmental";
  title: string;
  bn: string;
  sortOrder: number;
  defaultMarks: number;
}> = [
  { subjectCode: "bangla", title: "Bangla", bn: "বাংলা", sortOrder: 1, defaultMarks: 30 },
  { subjectCode: "english", title: "English", bn: "ইংরেজি", sortOrder: 2, defaultMarks: 30 },
  { subjectCode: "gk", title: "GK", bn: "সাধারণ জ্ঞান", sortOrder: 3, defaultMarks: 75 },
  { subjectCode: "math", title: "Math", bn: "গণিত", sortOrder: 4, defaultMarks: 35 },
  { subjectCode: "academic", title: "Academic", bn: "একাডেমিক", sortOrder: 5, defaultMarks: 30 },
  { subjectCode: "other", title: "Other Skill", bn: "অন্যান্য দক্ষতা", sortOrder: 6, defaultMarks: 0 },
  { subjectCode: "departmental", title: "Departmental", bn: "ডিপার্টমেন্টাল", sortOrder: 7, defaultMarks: 0 },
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
  marksWeight: number;
  bookPage: string | null;
  examTags: string[];
  completedDate: string | null;
  notesMd: string | null;
  chunks: SyllabusChunkDTO[];
  htmlFiles: SyllabusHtmlFileDTO[];
  youtubeItems: SyllabusYoutubeItemDTO[];
  // Dynamically computed fields (never hardcoded on parents in DB)
  computedProgress: number;
  effectiveMarks: number;
  totalBranchesCount: number;
  completedBranchesCount: number;
  leafCount: number;
  completedLeafCount: number;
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

export interface StudyExamAttemptSummaryDTO {
  id: string;
  attemptDate: string;
  scopeLabel: string;
  correctCount: number;
  totalQuestions: number;
  score: number;
  maxScore: number;
}

export interface StudyDayBreakdownItem {
  key: string;
  label: string;
  kind:
    | "task_done"
    | "task_missed"
    | "chunk_done"
    | "topic_done"
    | "html_upload"
    | "exam_attempt"
    | "vocab_session"
    | "constitution_session"
    | "writing_session"
    | "viva_session"
    | "newspaper_session"
    | "zero_day";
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
  examAttempts: number;
  participated: boolean;
  items: StudyDayBreakdownItem[];
}

export interface StudyHeatmapDay {
  logDate: string;
  completedTasks: number;
  plannedTasks: number;
  completedChunks: number;
  htmlUploads: number;
  examAttempts: number;
  netPoints: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface SyllabusWorkspacePayload {
  todayLogical: string;
  tomorrowLogical: string;
  nodes: SyllabusNodeDTO[];
  tasks: DailyStudyTaskDTO[];
  examAttempts: StudyExamAttemptSummaryDTO[];
  scoringRules: StudyScoringRules;
  uttoronProgress: Record<string, UttoronItemProgressDTO>;
}

export interface BookPageRange {
  from: string;
  to: string;
  pageCount: number | null;
  label: string;
}

/**
 * Parses a stored bookPage string such as "03-04", "03–04", or "50"
 * into structured from/to bounds, page count, and a clean display label ("p.03–04").
 */
export function parseBookPageRange(raw: string | null | undefined): BookPageRange | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^p\.?\s*/i, "");
  if (!cleaned) return null;
  const parts = cleaned.split(/\s*[-–—]\s*/).filter(Boolean);
  const from = parts[0] ?? "";
  const to = parts.length > 1 ? parts[1] : "";
  if (!from) return null;

  const fromNum = Number.parseInt(from, 10);
  const toNum = to ? Number.parseInt(to, 10) : Number.NaN;

  let pageCount: number | null = null;
  if (Number.isFinite(fromNum) && Number.isFinite(toNum) && toNum >= fromNum) {
    pageCount = toNum - fromNum + 1;
  } else if (Number.isFinite(fromNum) && !to) {
    pageCount = 1;
  }

  const label = to && to !== from ? `p.${from}–${to}` : `p.${from}`;
  return { from, to: to === from ? "" : to, pageCount, label };
}
