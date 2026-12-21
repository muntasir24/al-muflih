export type VocabCategory =
  | "word"
  | "preposition"
  | "idiom"
  | "spelling"
  | "one_word"
  | "group_verb"
  | "analogy";

export type VocabSourceType =
  | "user_single"
  | "user_bulk"
  | "digest_scan"
  | "editorial"
  | "bcs_starter";

export interface VocabSettingsDTO {
  dailyNewLimit: number;
  desiredRetention: 0.8 | 0.85 | 0.9;
  autoGovernor: boolean;
  preExamFreeze: boolean;
  autoPronounce: boolean;
}

export const DEFAULT_VOCAB_SETTINGS: VocabSettingsDTO = {
  dailyNewLimit: 15,
  desiredRetention: 0.9,
  autoGovernor: true,
  preExamFreeze: false,
  autoPronounce: true,
};

export function normalizeVocabSettings(
  raw: Partial<VocabSettingsDTO> | null | undefined
): VocabSettingsDTO {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_VOCAB_SETTINGS };
  }
  const limitRaw = Number(raw.dailyNewLimit);
  const dailyNewLimit =
    Number.isFinite(limitRaw) && limitRaw >= 5 && limitRaw <= 30
      ? Math.round(limitRaw)
      : DEFAULT_VOCAB_SETTINGS.dailyNewLimit;
  const dr =
    raw.desiredRetention === 0.8 ||
    raw.desiredRetention === 0.85 ||
    raw.desiredRetention === 0.9
      ? raw.desiredRetention
      : DEFAULT_VOCAB_SETTINGS.desiredRetention;

  return {
    dailyNewLimit,
    desiredRetention: dr,
    autoGovernor:
      typeof raw.autoGovernor === "boolean"
        ? raw.autoGovernor
        : DEFAULT_VOCAB_SETTINGS.autoGovernor,
    preExamFreeze:
      typeof raw.preExamFreeze === "boolean"
        ? raw.preExamFreeze
        : DEFAULT_VOCAB_SETTINGS.preExamFreeze,
    autoPronounce:
      typeof raw.autoPronounce === "boolean"
        ? raw.autoPronounce
        : DEFAULT_VOCAB_SETTINGS.autoPronounce,
  };
}

export interface VocabContrastDTO {
  synonyms: string[];
  antonyms: string[];
  synformWarning?: string;
}

export interface VocabCardDTO {
  id: string;
  term: string;
  termNormalized: string;
  sourceType: VocabSourceType;
  sourcePriority: number;
  queueOrder: number;
  enrichmentStatus: "ready" | "pending_ai";
  category: VocabCategory;
  partOfSpeech: string;
  tier: number;
  themeCluster: string;
  examTag: string | null;
  contextSentence: string;
  clozeSentence: string;
  meaningBn: string;
  nuanceEn: string;
  collocations: string[];
  morphologyNote: string | null;
  rootKey: string | null;
  synonymGroupKey: string | null;
  contrast: VocabContrastDTO | null;
  leechHookMd: string | null;
  fsrsState: number;
  fsrsStability: number;
  fsrsDifficulty: number;
  fsrsReps: number;
  fsrsLapses: number;
  srIntervalDays: number;
  fsrsLastReview: string | null;
  nextReviewAt: string | null;
  firstLearnedDate: string | null;
  lastPreSleepDate: string | null;
  productiveUsesCount: number;
  lastProducedDate: string | null;
  createdAt: string;
}

export interface VocabRootDTO {
  id: string;
  rootKey: string;
  origin: string;
  meaning: string;
  affixNote: string | null;
  derivatives: Array<{
    word: string;
    pos: string;
    breakdown: string;
    meaningBn: string;
  }>;
  isMastered: boolean;
  masteredDate: string | null;
  sortOrder: number;
}

export interface VocabOutputDrillDTO {
  id: string;
  drillDate: string;
  drillType: string;
  promptText: string;
  targetCardIds: string[];
  usedCardIds: string[];
  userText: string;
  aiFeedback: {
    score: number;
    tips: string[];
    modelRewrite: string;
  } | null;
  createdAt: string;
}

export interface VocabWorkspacePayload {
  todayLogical: string;
  settings: VocabSettingsDTO;
  cards: VocabCardDTO[];
  roots: VocabRootDTO[];
  outputDrills: VocabOutputDrillDTO[];
  dueCardIds: string[];
  dailyDripCardIds: string[];
  preSleepCardIds: string[];
  effectiveDailyCap: number;
  governorThrottled: boolean;
  learnedNewTodayCount: number;
  reviewedTodayCount: number;
  queuedUploadsCount: number;
  pendingAiCount: number;
  matureCardsCount: number;
  activeWeaponsCount: number;
  leechCount: number;
  freeAiConfigured: boolean;
}

export function normalizeVocabTerm(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Barcroft TOPRA Two-Stage Progression:
 * - Days 1–3 (stability < 3.5d, non-spelling): Receptive Context (EN -> BN + audio)
 *   to protect orthographic form from premature output overload.
 * - Day 4+ (stability >= 3.5d) or Spelling Traps: Productive Cloze (BN cue + Blank -> Exact English Word).
 */
export function detectCardStage(
  card: Pick<VocabCardDTO, "category" | "fsrsStability">
): "receptive" | "productive_cloze" {
  if (card.category === "spelling" || card.fsrsStability >= 3.5) {
    return "productive_cloze";
  }
  return "receptive";
}

/**
 * 7-Day Synonym & Synform Lock:
 * Prevents early semantic/orthographic interference until stability reaches >= 7 days.
 */
export function isContrastUnlocked(
  card: Pick<VocabCardDTO, "fsrsStability">
): boolean {
  return card.fsrsStability >= 7;
}

/**
 * Inflection-aware matcher for Stage-2 Written Output Lab (0 API):
 * Matches base words and common verb/noun/adjective inflections (e.g., mitigate -> mitigated, mitigation).
 */
export function detectInflectedUsage(text: string, term: string): boolean {
  const cleanText = text.toLowerCase();
  const cleanTerm = normalizeVocabTerm(term);
  if (!cleanText || !cleanTerm) return false;

  // Multi-word idioms / prepositions / group verbs: match first word inflection + tail tokens
  const tokens = cleanTerm.split(" ");
  if (tokens.length > 1) {
    const head = tokens[0];
    const tail = tokens.slice(1).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
    const headStem = head.length >= 5 && head.endsWith("e") ? head.slice(0, -1) : head;
    const escapedStem = headStem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escapedStem}[a-z]{0,4}\\s+${tail}\\b`, "i");
    return re.test(cleanText);
  }

  // Single word: stem-aware regex
  let stem = cleanTerm;
  if (stem.length >= 6 && stem.endsWith("ate")) {
    stem = stem.slice(0, -1); // mitigate -> mitigat(e/ed/es/ing/ion)
  } else if (stem.length >= 5 && stem.endsWith("e")) {
    stem = stem.slice(0, -1); // alleviate -> alleviat(e/ed/es/ing/ion)
  } else if (stem.length >= 5 && stem.endsWith("y")) {
    stem = `${stem.slice(0, -1)}(?:y|ies|ied|ying)`;
    return new RegExp(`\\b${stem}\\b`, "i").test(cleanText);
  }

  const escaped = stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escaped}[a-z]{0,6}\\b`, "i");
  return pattern.test(cleanText);
}
