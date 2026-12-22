export type WritingTier = "tier_a_60" | "tier_b_90" | "tier_c_120";

export type WritingGenre =
  | "essay_500"
  | "focus_250"
  | "dwcf_5m"
  | "summary_comment"
  | "post_editorial"
  | "bangla_freehand"
  | "affairs_analytical";

export type WritingSubjectCode = "003" | "002" | "005" | "007";

export type DwcfErrorCode =
  | "SVA"
  | "TNS"
  | "FRAG"
  | "WO"
  | "ART"
  | "SP_PUNC"
  | "PREP"
  | "COL"
  | "LIT"
  | "PROMITO";

export type DayTemplateKey =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type BackTranslationStatus =
  | "stage1_read"
  | "stage2_bn"
  | "stage3_waiting"
  | "stage4_audited";

export type BackTranslationMode = "back_translation" | "b_to_e" | "e_to_b";

export interface WritingSettingsDTO {
  tier: WritingTier;
  desiredRetention: 0.8 | 0.85 | 0.9;
  ifThenCue: string;
  floorCue: string;
  recoveryCue: string;
  wordsPerPage: number;
  currentWeek: number;
  gkMedium: "en" | "bn";
}

export const DEFAULT_WRITING_SETTINGS: WritingSettingsDTO = {
  tier: "tier_a_60",
  desiredRetention: 0.85,
  ifThenCue:
    "If I finish Fajr/morning tea and sit at my desk, then I will immediately open my translation notebook and start editorial mining before touching my phone.",
  floorCue:
    "If work, exams, or fatigue block my full session, then I will complete a 15-minute Floor Session (translate 4 sentences + write one 5-minute DWCF paragraph).",
  recoveryCue:
    "If I miss a day completely, then I will not double up for 3 hours tomorrow; I will simply resume my normal session at the next morning's cue.",
  wordsPerPage: 160,
  currentWeek: 1,
  gkMedium: "en",
};

export function normalizeWritingSettings(
  raw: Partial<WritingSettingsDTO> | null | undefined
): WritingSettingsDTO {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_WRITING_SETTINGS };
  }
  const tier: WritingTier =
    raw.tier === "tier_b_90" || raw.tier === "tier_c_120"
      ? raw.tier
      : "tier_a_60";
  const desiredRetention: 0.8 | 0.85 | 0.9 =
    raw.desiredRetention === 0.8 ||
    raw.desiredRetention === 0.85 ||
    raw.desiredRetention === 0.9
      ? raw.desiredRetention
      : 0.85;
  const wppRaw = Number(raw.wordsPerPage);
  const wordsPerPage =
    Number.isFinite(wppRaw) && wppRaw >= 80 && wppRaw <= 350
      ? Math.round(wppRaw)
      : DEFAULT_WRITING_SETTINGS.wordsPerPage;
  const weekRaw = Number(raw.currentWeek);
  const currentWeek =
    Number.isFinite(weekRaw) && weekRaw >= 1 && weekRaw <= 26
      ? Math.round(weekRaw)
      : 1;
  const gkMedium: "en" | "bn" = raw.gkMedium === "bn" ? "bn" : "en";

  return {
    tier,
    desiredRetention,
    ifThenCue:
      typeof raw.ifThenCue === "string" && raw.ifThenCue.trim()
        ? raw.ifThenCue.trim()
        : DEFAULT_WRITING_SETTINGS.ifThenCue,
    floorCue:
      typeof raw.floorCue === "string" && raw.floorCue.trim()
        ? raw.floorCue.trim()
        : DEFAULT_WRITING_SETTINGS.floorCue,
    recoveryCue:
      typeof raw.recoveryCue === "string" && raw.recoveryCue.trim()
        ? raw.recoveryCue.trim()
        : DEFAULT_WRITING_SETTINGS.recoveryCue,
    wordsPerPage,
    currentWeek,
    gkMedium,
  };
}

export const DWCF_ERROR_CODES: Array<{
  code: DwcfErrorCode;
  label: string;
  isTreatable: boolean;
  hint: string;
}> = [
  {
    code: "SVA",
    label: "[SVA] Subject-Verb Agreement",
    isTreatable: true,
    hint: "Check singular/plural subject & 3rd-person -s/-es verb inflection.",
  },
  {
    code: "TNS",
    label: "[TNS] Tense & Aspect",
    isTreatable: true,
    hint: "Verify consistent past/present/perfect timeline across clauses.",
  },
  {
    code: "FRAG",
    label: "[FRAG] Fragment / Run-on",
    isTreatable: true,
    hint: "Ensure every sentence has a finite main verb and proper subordination.",
  },
  {
    code: "WO",
    label: "[WO] Clause / Word Order",
    isTreatable: true,
    hint: "Avoid Bangla SOV order; lock English Subject + Verb + Object spine first.",
  },
  {
    code: "ART",
    label: "[ART] Articles & Determiners",
    isTreatable: true,
    hint: "Check a/an/the before singular countable nouns and generic plurals.",
  },
  {
    code: "SP_PUNC",
    label: "[SP/PUNC] Spelling & Capitalization",
    isTreatable: true,
    hint: "Watch capitalization, commas, and high-frequency spelling traps.",
  },
  {
    code: "PREP",
    label: "[PREP] Preposition / Transitive",
    isTreatable: false,
    hint: "Direct fix: remove redundant prepositions (discuss, enter, emphasize).",
  },
  {
    code: "COL",
    label: "[COL] Academic Collocation",
    isTreatable: false,
    hint: "Direct fix: upgrade vague verb/noun pair to natural academic collocation.",
  },
  {
    code: "LIT",
    label: "[LIT] Literal Bangla Calque",
    isTreatable: false,
    hint: "Direct fix: replace word-for-word Banglish with oblique modulation.",
  },
  {
    code: "PROMITO",
    label: "[PROMITO] Bangla Spelling / Sadhu-Cholito",
    isTreatable: false,
    hint: "Enforce Bangla Academy Promito rules and pure Cholito verb forms.",
  },
];

export interface WritingDailySessionDTO {
  id: string;
  logDate: string;
  tier: WritingTier;
  isFloorMode: boolean;
  dayTemplate: DayTemplateKey;
  block1InputDone: boolean;
  block2TranslationDone: boolean;
  block3WritingDone: boolean;
  block4AuditDone: boolean;
  editorialSource: string | null;
  sentenceFrame: string | null;
  wordsTranslated: number;
  wordsDrafted: number;
  notes: string | null;
  updatedAt: string;
}

export interface WritingBackTranslationDTO {
  id: string;
  logDate: string;
  mode: BackTranslationMode;
  register: string;
  title: string;
  sourceEnglish: string;
  banglaDraft: string;
  backTranslatedEnglish: string;
  status: BackTranslationStatus;
  auditNotes: string | null;
  wordCount: number;
  promitoWarnings: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WritingSelfAuditDTO {
  taskResponse: number;
  coherence: number;
  lexis: number;
  grammar: number;
  checklistDone: boolean;
  notes?: string;
}

export interface WritingAiDwcfDTO {
  indirectFlags: Array<{ sentence: string; codes: string[]; hint: string }>;
  directFixes: Array<{
    original: string;
    code: "PREP" | "COL" | "LIT";
    fix: string;
    contrastiveNote: string;
  }>;
  scores: {
    taskResponse: number;
    coherence: number;
    lexis: number;
    grammar: number;
  };
  summaryNote: string;
}

export interface WritingDraftDTO {
  id: string;
  logDate: string;
  genre: WritingGenre;
  subjectCode: WritingSubjectCode;
  promptTitle: string;
  outlineText: string | null;
  pestelJson: Record<string, string> | null;
  draftText: string;
  revisedText: string | null;
  wordCount: number;
  durationSeconds: number;
  wpm: number;
  isBaseline: boolean;
  selfAudit: WritingSelfAuditDTO | null;
  aiDwcf: WritingAiDwcfDTO | null;
  modelReformulation: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WritingErrorLogDTO {
  id: string;
  draftId: string | null;
  logDate: string;
  errorCode: DwcfErrorCode;
  isTreatable: boolean;
  faultySentence: string;
  correctedSentence: string;
  ruleNote: string | null;
  reviewedDay7: boolean;
  reviewedDay21: boolean;
  createdAt: string;
}

export interface WritingCollocationCardDTO {
  id: string;
  cardKey: string;
  sourceType: string;
  domain: string;
  divergenceTrap: string | null;
  banglaCue: string;
  englishTarget: string;
  literalTrap: string | null;
  contextSentence: string;
  examTag: string | null;
  fsrsState: number;
  fsrsStability: number;
  fsrsDifficulty: number;
  fsrsReps: number;
  fsrsLapses: number;
  srIntervalDays: number;
  fsrsLastReview: string | null;
  nextReviewAt: string | null;
  createdAt: string;
}

export interface WritingDataBankItemDTO {
  id: string;
  itemKey: string;
  domain: string;
  headline: string;
  verifiedFacts: string;
  sourceCitation: string;
  bcsApplication: string;
  vintageLabel: string;
  lastRecalledDate: string | null;
  recallCount: number;
  createdAt: string;
}

export interface WritingWorkspacePayload {
  todayLogical: string;
  settings: WritingSettingsDTO;
  todaySession: WritingDailySessionDTO | null;
  recentSessions: WritingDailySessionDTO[];
  habitDaysCompleted: number;
  forgivingStreak: number;
  backTranslations: WritingBackTranslationDTO[];
  pendingBlindCount: number;
  drafts: WritingDraftDTO[];
  errorLogs: WritingErrorLogDTO[];
  errorTallyByCode: Record<string, number>;
  dueSpacedErrorsCount: number;
  collocations: WritingCollocationCardDTO[];
  dueCollocationIds: string[];
  dataBank: WritingDataBankItemDTO[];
  freeAiConfigured: boolean;
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

const SADHU_FORMS = [
  "করিয়াছে",
  "করিয়াছিল",
  "করিতেছে",
  "করিবেন",
  "হইয়াছে",
  "হইয়াছিল",
  "হইতেছে",
  "যাইয়াছে",
  "যাইতেছে",
  "থাকিয়া",
  "বলিয়া",
  "তাহা",
  "যাহা",
  "ইহা",
  "উহা",
  "তাহার",
  "যাহার",
];

const DOUBLE_REPH_WORDS = [
  "ধর্ম্ম",
  "কর্ম্ম",
  "কার্য্য",
  "সূর্য্য",
  "শর্ত্ত",
  "পর্ব্ব",
  "অর্থ্থ",
  "বর্ণ্ণ",
  "সর্ব্ব",
];

const TRAILING_VISARGA_ADVERBS = [
  "মূলতঃ",
  "প্রধানতঃ",
  "সাধারণতঃ",
  "কার্যতঃ",
  "প্রায়শঃ",
  "বস্তুতঃ",
  "অন্ততঃ",
];

const LONG_I_WORDS: Array<[string, string]> = [
  ["সরকারী", "সরকারি"],
  ["বাঙ্গালী", "বাঙালি"],
  ["একাডেমী", "একাডেমি"],
  ["ইংরেজী", "ইংরেজি"],
  ["বাড়ী", "বাড়ি"],
  ["সোনালী", "সোনালি"],
  ["আরবী", "আরবি"],
  ["ফারসী", "ফারসি"],
  ["হিন্দী", "হিন্দি"],
  ["জাপানী", "জাপানি"],
  ["পাঞ্জাবী", "পাঞ্জাবি"],
];

export function checkBanglaPromito(text: string): string[] {
  if (!text.trim()) return [];
  const warnings: string[] = [];

  for (const w of SADHU_FORMS) {
    if (text.includes(w)) {
      warnings.push(
        `গুরুচণ্ডালী/সাধু রূপ "${w}" পাওয়া গেছে — প্রমিত চলিত রূপ ব্যবহার করুন।`
      );
    }
  }
  for (const w of DOUBLE_REPH_WORDS) {
    if (text.includes(w)) {
      warnings.push(
        `রেফ (র্)-এর পর দ্বিত্ব "${w}" বর্জন করুন (একক ব্যঞ্জন লিখুন)।`
      );
    }
  }
  for (const w of TRAILING_VISARGA_ADVERBS) {
    if (text.includes(w)) {
      warnings.push(
        `অব্যয়ের শেষে বিসর্গ "${w}" বর্জন করুন (${w.replace("ঃ", "")} লিখুন)।`
      );
    }
  }
  for (const [wrong, right] of LONG_I_WORDS) {
    if (text.includes(wrong)) {
      warnings.push(`অ-তৎসম শব্দে ঈ-কার "${wrong}" নয়, ই-কার "${right}" লিখুন।`);
    }
  }

  return warnings.slice(0, 8);
}

export interface WordDiffToken {
  type: "same" | "missing" | "extra";
  word: string;
}

export function computeWordDiff(
  original: string,
  attempt: string
): WordDiffToken[] {
  const a = original.trim().split(/\s+/).filter(Boolean);
  const b = attempt.trim().split(/\s+/).filter(Boolean);

  if (a.length === 0 && b.length === 0) return [];
  const norm = (w: string) => w.toLowerCase().replace(/[.,!?;:'"()[\]]/g, "");

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (norm(a[i - 1]) === norm(b[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const tokens: WordDiffToken[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && norm(a[i - 1]) === norm(b[j - 1])) {
      tokens.push({ type: "same", word: b[j - 1] });
      i -= 1;
      j -= 1;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      tokens.push({ type: "extra", word: b[j - 1] });
      j -= 1;
    } else {
      tokens.push({ type: "missing", word: a[i - 1] });
      i -= 1;
    }
  }

  return tokens.reverse();
}
