export type ConstitutionTemplateType = "bidirectional" | "cloze" | "scenario";

export type ConstitutionSourceType =
  | "bcs_starter"
  | "user_custom"
  | "digest_scan";

export interface ConstitutionSettingsDTO {
  dailyNewLimit: number;
  desiredRetention: 0.8 | 0.85 | 0.9;
  autoGovernor: boolean;
  preExamFreeze: boolean;
}

export const DEFAULT_CONSTITUTION_SETTINGS: ConstitutionSettingsDTO = {
  dailyNewLimit: 15,
  desiredRetention: 0.85,
  autoGovernor: true,
  preExamFreeze: false,
};

export function normalizeConstitutionSettings(
  raw: Partial<ConstitutionSettingsDTO> | null | undefined
): ConstitutionSettingsDTO {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_CONSTITUTION_SETTINGS };
  }
  const limitRaw = Number(raw.dailyNewLimit);
  const dailyNewLimit =
    Number.isFinite(limitRaw) && limitRaw >= 5 && limitRaw <= 30
      ? Math.round(limitRaw)
      : DEFAULT_CONSTITUTION_SETTINGS.dailyNewLimit;

  const dr =
    raw.desiredRetention === 0.8 ||
    raw.desiredRetention === 0.85 ||
    raw.desiredRetention === 0.9
      ? raw.desiredRetention
      : DEFAULT_CONSTITUTION_SETTINGS.desiredRetention;

  return {
    dailyNewLimit,
    desiredRetention: dr,
    autoGovernor:
      typeof raw.autoGovernor === "boolean"
        ? raw.autoGovernor
        : DEFAULT_CONSTITUTION_SETTINGS.autoGovernor,
    preExamFreeze:
      typeof raw.preExamFreeze === "boolean"
        ? raw.preExamFreeze
        : DEFAULT_CONSTITUTION_SETTINGS.preExamFreeze,
  };
}

export interface ConstitutionJudicialStatusDTO {
  badge: string;
  printedTextRule: string;
  operativeRule2026: string;
  examTip: string;
}

export interface ConstitutionCardDTO {
  id: string;
  cardKey: string;
  sourceType: ConstitutionSourceType;
  sourcePriority: number;
  queueOrder: number;
  templateType: ConstitutionTemplateType;
  blockNumber: 1 | 2 | 3 | 4;
  partLabel: string;
  sliceKey: string;
  tier: 1 | 2 | 3;
  articleRef: string;
  trapClusterKey: string | null;
  examTag: string | null;
  frontPrompt: string;
  targetExact: string;
  backAnswer: string;
  memoryHook: string | null;
  judicialStatus2026: ConstitutionJudicialStatusDTO | null;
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
  writtenUsesCount: number;
  lastWrittenDate: string | null;
  createdAt: string;
}

export interface ConstitutionSliceProgressDTO {
  sliceKey: string;
  bareTextRead: boolean;
  cardsEncoded: boolean;
  mcqVerified: boolean;
  writtenBridgeDone: boolean;
  completedDate: string | null;
  notes: string | null;
  updatedAt: string | null;
}

export interface ConstitutionWrittenDrillDTO {
  id: string;
  drillDate: string;
  themeKey: string;
  promptText: string;
  targetArticles: string[];
  detectedCitations: string[];
  userText: string;
  aiFeedback: {
    score: number;
    tips: string[];
    modelParagraph: string;
  } | null;
  createdAt: string;
}

export interface ConstitutionWorkspacePayload {
  todayLogical: string;
  settings: ConstitutionSettingsDTO;
  cards: ConstitutionCardDTO[];
  sliceProgress: Record<string, ConstitutionSliceProgressDTO>;
  writtenDrills: ConstitutionWrittenDrillDTO[];
  dueCardIds: string[];
  dailyDripCardIds: string[];
  effectiveDailyCap: number;
  governorThrottled: boolean;
  learnedNewTodayCount: number;
  reviewedTodayCount: number;
  slicesCompletedCount: number;
  matureCardsCount: number;
  blueInkCitationsCount: number;
  leechCount: number;
  freeAiConfigured: boolean;
}

const BN_TO_EN_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

export function normalizeBnDigitsToAscii(raw: string): string {
  return raw.replace(/[০-৯]/g, (ch) => BN_TO_EN_DIGITS[ch] ?? ch);
}

function cleanTargetToken(raw: string): string {
  return normalizeBnDigitsToAscii(raw)
    .toLowerCase()
    .replace(/\b(art\.?|article|sec\.?|section|schedule|sch\.?|part)\b/gi, "")
    .replace(/অনুচ্ছেদ|ধারা|তফসিল|নং|ভাগ/g, "")
    .replace(/[()[\].,:;'"`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Validates exact recall for Article numbers, Schedules, Years, or Ages
 * across both Bangla and English digits (e.g., "২৯", "29", "Art. 29", "অনুচ্ছেদ ২৯").
 */
export function matchesConstitutionTarget(
  userInput: string,
  targetExact: string
): boolean {
  const cleanUser = cleanTargetToken(userInput);
  const cleanTarget = cleanTargetToken(targetExact);
  if (!cleanUser || !cleanTarget) return false;
  if (cleanUser === cleanTarget) return true;

  // Allow comma/slash separated multi-part targets if all parts match
  const compactUser = cleanUser.replace(/\s+/g, "");
  const compactTarget = cleanTarget.replace(/\s+/g, "");
  return compactUser === compactTarget;
}

const CITATION_ALIASES: Record<string, string[]> = {
  Masdar: ["masdar", "মাসদার"],
  Anwar: ["anwar", "আনোয়ার", "8th amendment", "অষ্টম সংশোধনী"],
  "16th": ["16th", "ষোড়শ", "sjc", "সুপ্রিম জুডিশিয়াল কাউন্সিল"],
  "15th": ["15th", "পঞ্চদশ"],
  "13th": ["13th", "ত্রয়োদশ", "caretaker", "তত্ত্বাবধায়ক"],
  "July Charter": ["july charter", "জুলাই সনদ", "july national charter"],
};

/**
 * 0-API bilingual citation detector for the "Why?" & 200m Written Lab:
 * Detects article numbers (Bangla or English digits) & landmark case/amendment tokens.
 */
export function detectConstitutionCitations(
  userText: string,
  targetArticles: string[]
): string[] {
  const normalized = normalizeBnDigitsToAscii(userText).toLowerCase();
  if (!normalized.trim()) return [];

  const detected: string[] = [];

  for (const token of targetArticles) {
    const clean = token.trim();
    if (!clean) continue;

    const aliases = CITATION_ALIASES[clean];
    if (aliases) {
      if (aliases.some((a) => normalized.includes(a))) {
        detected.push(clean);
      }
      continue;
    }

    const escaped = clean.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(
      `(?:\\b(?:art\\.?|article)?\\s*${escaped}\\b|(?:অনুচ্ছেদ|ধারা)\\s*${escaped}\\b)`,
      "i"
    );
    if (re.test(normalized)) {
      detected.push(clean);
    }
  }

  return detected;
}
