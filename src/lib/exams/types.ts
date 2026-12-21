import type { SubjectCode } from "@/lib/syllabus/types";

export type OptionKey = "a" | "b" | "c" | "d";
export type McqLanguage = "en" | "bn";
export type BookSourceMode = "bcs_digest" | "other_book";
export type McqSourceType = "extracted" | "ai_generated";
export type McqYieldTier = "must_know" | "high_yield" | "bonus";
export type DetectedPageType = "mcq_page" | "info_page" | "mixed_page";
export type VerificationMode = "google_search" | "wikipedia_ai" | "book_ai";
export type PageCaptureMode = "auto" | "mcq_only" | "info_generate";
export type InfoGenStyle = "standard" | "bcs_mix";
export type GeminiModelId = "gemini-3.5-flash-lite" | "gemini-3.8-flash";
export type ExamMode = "all" | "mistakes" | "smart_mix";
export type MistakeReason =
  | "forgot_fact"
  | "confused_options"
  | "silly_misread"
  | "book_typo";

export const OPTION_KEYS: OptionKey[] = ["a", "b", "c", "d"];

export const MISTAKE_REASON_OPTIONS: Array<{
  value: MistakeReason;
  label: string;
}> = [
  { value: "forgot_fact", label: "Forgot Fact" },
  { value: "confused_options", label: "Confused 2 Options" },
  { value: "silly_misread", label: "Silly Misread" },
  { value: "book_typo", label: "Book Typo" },
];

const BANGLA_DIGIT_MAP = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGIT_MAP[Number(d)] ?? d);
}

const BANGLA_OPTION_MAP: Record<OptionKey, string> = {
  a: "ক",
  b: "খ",
  c: "গ",
  d: "ঘ",
};

export function formatOptionLabel(key: OptionKey, language: McqLanguage): string {
  if (language === "bn") return BANGLA_OPTION_MAP[key];
  return key.toUpperCase();
}

export function normalizeOptionKey(raw: string | null | undefined): OptionKey {
  const s = (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/^ans(?:wer)?[.:\s-]*/i, "")
    .replace(/[()[\]{}.:\s]/g, "");
  if (s === "a" || s === "ক" || s === "1") return "a";
  if (s === "b" || s === "খ" || s === "2") return "b";
  if (s === "c" || s === "গ" || s === "3") return "c";
  if (s === "d" || s === "ঘ" || s === "4") return "d";
  return "a";
}

export function detectLanguage(text: string): McqLanguage {
  return /[\u0980-\u09FF]/.test(text) ? "bn" : "en";
}

export function normalizeForSimilarity(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/['"`“”‘’.,?!:;()[\]{}–—-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildTrigrams(s: string): Set<string> {
  const padded = ` ${s} `;
  const set = new Set<string>();
  if (padded.length < 3) {
    set.add(padded);
    return set;
  }
  for (let i = 0; i <= padded.length - 3; i++) {
    set.add(padded.slice(i, i + 3));
  }
  return set;
}

/**
 * Fast client+server fuzzy duplicate similarity (0..1) using trigram Jaccard.
 * Catches near-duplicate re-scans with 1-2 OCR char or punctuation differences.
 */
export function computeTextSimilarity(a: string, b: string): number {
  const na = normalizeForSimilarity(a);
  const nb = normalizeForSimilarity(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const ta = buildTrigrams(na);
  const tb = buildTrigrams(nb);
  let intersection = 0;
  for (const gram of ta) {
    if (tb.has(gram)) intersection++;
  }
  const union = ta.size + tb.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export type DuplicateReason =
  | "exact"
  | "similar_stem"
  | "same_answer_paraphrase"
  | "same_source_fact";

export interface DuplicateCompareTarget {
  questionText: string;
  correctAnswerText?: string | null;
  bookSolutionMd?: string | null;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  score: number;
  reason: DuplicateReason | null;
  matchedQuestion: string | null;
}

/**
 * 4-Layer Paraphrase & Fact-Aware Duplicate Matcher:
 * Catches exact repeats, near-OCR stems (>= 0.82), same-answer paraphrases,
 * and AI questions generated from the same Book Source Fact.
 */
export function evaluateMcqDuplicate(
  candidate: DuplicateCompareTarget,
  pool: DuplicateCompareTarget[]
): DuplicateCheckResult {
  const candNorm = normalizeForSimilarity(candidate.questionText);
  if (!candNorm) {
    return { isDuplicate: false, score: 0, reason: null, matchedQuestion: null };
  }

  const candAnsNorm = normalizeForSimilarity(candidate.correctAnswerText ?? "");
  const candSolNorm = normalizeForSimilarity(candidate.bookSolutionMd ?? "");

  let bestScore = 0;
  let bestReason: DuplicateReason | null = null;
  let bestMatched: string | null = null;

  for (const target of pool) {
    const targetNorm = normalizeForSimilarity(target.questionText);
    if (!targetNorm) continue;

    if (candNorm === targetNorm) {
      return {
        isDuplicate: true,
        score: 1,
        reason: "exact",
        matchedQuestion: target.questionText,
      };
    }

    const stemSim = computeTextSimilarity(candNorm, targetNorm);
    let candidateScore = 0;
    let candidateReason: DuplicateReason | null = null;

    if (stemSim >= 0.82) {
      candidateScore = stemSim;
      candidateReason = "similar_stem";
    } else {
      const targetAnsNorm = normalizeForSimilarity(target.correctAnswerText ?? "");
      const sameAnswer =
        candAnsNorm.length >= 2 &&
        targetAnsNorm.length >= 2 &&
        (candAnsNorm === targetAnsNorm ||
          computeTextSimilarity(candAnsNorm, targetAnsNorm) >= 0.85);

      if (sameAnswer && stemSim >= 0.52) {
        candidateScore = Math.max(stemSim, 0.86);
        candidateReason = "same_answer_paraphrase";
      } else {
        const targetSolNorm = normalizeForSimilarity(target.bookSolutionMd ?? "");
        if (candSolNorm.length >= 25 && targetSolNorm.length >= 25) {
          const solSim = computeTextSimilarity(candSolNorm, targetSolNorm);
          if (solSim >= 0.72 && (stemSim >= 0.42 || sameAnswer)) {
            candidateScore = Math.max(stemSim, 0.85);
            candidateReason = "same_source_fact";
          }
        }
      }
    }

    if (candidateReason && candidateScore > bestScore) {
      bestScore = candidateScore;
      bestReason = candidateReason;
      bestMatched = target.questionText;
    }
  }

  return {
    isDuplicate: bestReason !== null,
    score: bestScore,
    reason: bestReason,
    matchedQuestion: bestMatched,
  };
}

/**
 * Spaced-repetition interval ladder (days): 1d -> 3d -> 7d -> 21d.
 */
export function computeNextSrInterval(currentDays: number): number {
  if (currentDays <= 0) return 1;
  if (currentDays < 3) return 3;
  if (currentDays < 7) return 7;
  return 21;
}

export function isDueForReview(
  nextReviewAt: string | null | undefined,
  mistakeWeight: number,
  nowMs: number = Date.now(),
  fsrsState: number = 0
): boolean {
  if (mistakeWeight <= 0 && fsrsState <= 0) return false;
  if (!nextReviewAt) return true;
  const dueMs = Date.parse(nextReviewAt);
  if (Number.isNaN(dueMs)) return true;
  return dueMs <= nowMs;
}

export type McqVisualType = "map" | "timeline" | "flow" | "compare" | "none";

export type MapRegionId =
  | "world"
  | "bangladesh"
  | "south_asia"
  | "middle_east"
  | "europe";

export interface McqVisualMapPin {
  label: string;
  lat: number;
  lng: number;
  role: "primary" | "related" | "chokepoint";
  note: string;
}

export interface McqVisualMapRoute {
  fromIndex: number;
  toIndex: number;
  label: string;
}

export interface McqVisualTimelineEvent {
  year: string;
  title: string;
  detail: string;
  highlight?: boolean;
}

export interface McqVisualFlowStep {
  label: string;
  detail: string;
  highlight?: boolean;
}

export interface McqVisualCompareRow {
  label: string;
  values: string[];
  highlight?: boolean;
}

export interface McqVisualDTO {
  type: McqVisualType;
  title: string;
  caption?: string;
  region?: MapRegionId;
  pins?: McqVisualMapPin[];
  routes?: McqVisualMapRoute[];
  events?: McqVisualTimelineEvent[];
  steps?: McqVisualFlowStep[];
  columns?: string[];
  rows?: McqVisualCompareRow[];
}

export interface McqExplanationDTO {
  concept: string;
  whyCorrect: string;
  whyOthersWrong: Partial<Record<OptionKey, string>>;
  deepHistoryBullets?: string[];
  bcsAngles?: string[];
  visual?: McqVisualDTO | null;
  memoryHook: string;
  sources: Array<{ title: string; url: string }>;
  verificationMode?: VerificationMode;
  updatedAt: string;
}

export interface SyllabusMcqDTO {
  id: string;
  nodeId: string;
  parentMcqId: string | null;
  bookSource: BookSourceMode;
  sourceType: McqSourceType;
  yieldTier: McqYieldTier;
  language: McqLanguage;
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  examTag: string | null;
  referenceSource: string | null;
  bookSolutionMd: string | null;
  explanation: McqExplanationDTO | null;
  timesAttempted: number;
  timesWrong: number;
  consecutiveCorrect: number;
  mistakeWeight: number;
  lastMissedAt: string | null;
  srIntervalDays: number;
  nextReviewAt: string | null;
  mistakeReason: MistakeReason | null;
  fsrsState: number;
  fsrsStability: number;
  fsrsDifficulty: number;
  fsrsReps: number;
  fsrsLapses: number;
  fsrsLastReview: string | null;
  createdAt: string;
}

export interface ExtractedMcqDraft {
  tempId: string;
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  language: McqLanguage;
  examTag: string | null;
  referenceSource: string | null;
  bookSolutionMd: string | null;
  explanation?: McqExplanationDTO | null;
  suggestedNodeId: string;
  suggestedReason: string | null;
  sourceType: McqSourceType;
  yieldTier: McqYieldTier;
  sectionHeading?: string | null;
  matchedBy?: "page_number" | "ai_topic" | "fallback";
  duplicateScore?: number;
  duplicateReason?: DuplicateReason | null;
  duplicateOfQuestion?: string | null;
  sourceImageHash?: string | null;
  sourcePageNumber?: number | null;
  visualHint?: McqVisualType;
}

export interface ScannedBookPageDTO {
  id: string;
  bookSource: BookSourceMode;
  pageNumber: number | null;
  imageHash: string;
  fileName: string | null;
  nodeId: string | null;
  mcqCount: number;
  scannedDate: string;
  createdAt: string;
}

export interface ExamTreeNodeDTO {
  id: string;
  parentId: string | null;
  depth: number;
  subjectCode: SubjectCode;
  title: string;
  bookPage: string | null;
  sortOrder: number;
  mcqCount: number;
  mistakeCount: number;
  mistakeWeightSum: number;
}

export interface WeakTopicSummaryDTO {
  nodeId: string;
  title: string;
  subjectCode: SubjectCode;
  breadcrumb: string;
  totalMcqs: number;
  mistakeMcqs: number;
  totalMistakeWeight: number;
  accuracyPercent: number;
}

export interface ExamAttemptDTO {
  id: string;
  nodeId: string | null;
  scopeLabel: string;
  mode: ExamMode;
  totalQuestions: number;
  marksPerQuestion: number;
  negativeMark: number;
  score: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  durationSeconds: number;
  attemptDate: string;
  createdAt: string;
}

export interface MonthlyApiUsageDTO {
  monthKey: string;
  todayFreeCalls: number;
  freeDailyLimit: number;
  freeCalls: number;
  searchGroundedCalls: number;
  searchMonthlyLimit: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

export interface ExamsWorkspacePayload {
  todayLogical: string;
  nodes: ExamTreeNodeDTO[];
  mcqs: SyllabusMcqDTO[];
  attempts: ExamAttemptDTO[];
  weakTopics: WeakTopicSummaryDTO[];
  apiUsage: MonthlyApiUsageDTO;
  scannedPages: ScannedBookPageDTO[];
  dueTodayCount: number;
  fsrsDesiredRetention: 0.8 | 0.85 | 0.9;
  todayNewFsrsCount: number;
  keyStatus: {
    freeConfigured: boolean;
    defaultExtractModel: GeminiModelId;
    defaultExplainModel: GeminiModelId;
  };
}
