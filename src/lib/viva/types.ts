export type VivaPhaseNumber = 1 | 2 | 3 | 4;

export type VivaDrillType =
  | "4_3_2"
  | "viva_2_90_45"
  | "shadowing"
  | "single_answer";

export type VivaBoardType =
  | "ai_3member"
  | "cadre_stress"
  | "peer_panel"
  | "human_mock"
  | "yoodli_audit";

export type VivaSpokenErrorCategory =
  | "phonetics"
  | "preposition"
  | "article"
  | "auxiliary_tense"
  | "sva"
  | "banglish"
  | "filler";

export type VivaDayKey =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type VivaDressProfile =
  | "male_formal"
  | "male_panjabi"
  | "female_saree";

export interface VivaSettingsDTO {
  phase: VivaPhaseNumber;
  currentWeek: number;
  targetWpmMin: number;
  targetWpmMax: number;
  cadre1: string;
  cadre2: string;
  cadre3: string;
  majorSubject: string;
  homeDistrict: string;
  homeUpazila: string;
  dressProfile: VivaDressProfile;
  yoodliUsedSlots: number[];
  toastmastersVisits: number;
  peerPanelsDone: number;
  humanMocksDone: number;
  countdownChecklist: Record<string, boolean>;
}

export const DEFAULT_VIVA_SETTINGS: VivaSettingsDTO = {
  phase: 1,
  currentWeek: 1,
  targetWpmMin: 125,
  targetWpmMax: 150,
  cadre1: "BCS Foreign Affairs",
  cadre2: "BCS Administration",
  cadre3: "BCS Police",
  majorSubject: "Computer Science & Engineering",
  homeDistrict: "Dhaka",
  homeUpazila: "Savar",
  dressProfile: "male_formal",
  yoodliUsedSlots: [],
  toastmastersVisits: 0,
  peerPanelsDone: 0,
  humanMocksDone: 0,
  countdownChecklist: {},
};

export function normalizeVivaSettings(
  raw: Partial<VivaSettingsDTO> | null | undefined
): VivaSettingsDTO {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_VIVA_SETTINGS };
  }
  const phase: VivaPhaseNumber =
    raw.phase === 2 || raw.phase === 3 || raw.phase === 4 ? raw.phase : 1;
  const weekRaw = Number(raw.currentWeek);
  const currentWeek =
    Number.isFinite(weekRaw) && weekRaw >= 1 && weekRaw <= 32
      ? Math.round(weekRaw)
      : 1;
  const dressProfile: VivaDressProfile =
    raw.dressProfile === "male_panjabi" || raw.dressProfile === "female_saree"
      ? raw.dressProfile
      : "male_formal";

  return {
    phase,
    currentWeek,
    targetWpmMin: Number(raw.targetWpmMin) || 125,
    targetWpmMax: Number(raw.targetWpmMax) || 150,
    cadre1: raw.cadre1?.trim() || DEFAULT_VIVA_SETTINGS.cadre1,
    cadre2: raw.cadre2?.trim() || DEFAULT_VIVA_SETTINGS.cadre2,
    cadre3: raw.cadre3?.trim() || DEFAULT_VIVA_SETTINGS.cadre3,
    majorSubject: raw.majorSubject?.trim() || DEFAULT_VIVA_SETTINGS.majorSubject,
    homeDistrict: raw.homeDistrict?.trim() || DEFAULT_VIVA_SETTINGS.homeDistrict,
    homeUpazila: raw.homeUpazila?.trim() || DEFAULT_VIVA_SETTINGS.homeUpazila,
    dressProfile,
    yoodliUsedSlots: Array.isArray(raw.yoodliUsedSlots)
      ? raw.yoodliUsedSlots.filter((n) => typeof n === "number" && n >= 1 && n <= 5)
      : [],
    toastmastersVisits: Math.max(0, Number(raw.toastmastersVisits) || 0),
    peerPanelsDone: Math.max(0, Number(raw.peerPanelsDone) || 0),
    humanMocksDone: Math.max(0, Number(raw.humanMocksDone) || 0),
    countdownChecklist:
      raw.countdownChecklist && typeof raw.countdownChecklist === "object"
        ? raw.countdownChecklist
        : {},
  };
}

export const SPOKEN_ERROR_CATEGORIES: Array<{
  id: VivaSpokenErrorCategory;
  label: string;
  hint: string;
}> = [
  {
    id: "phonetics",
    label: "Phonetics (/f, v, θ, ð, z, ʒ/)",
    hint: "Avoid Bengali stop swaps (p/bʰ/dʒ/t̪/d) and vowel flattening.",
  },
  {
    id: "preposition",
    label: "Preposition / Transitive",
    hint: "listen to, focus on, cope with; NO 'discuss about' or 'emphasize on'.",
  },
  {
    id: "article",
    label: "Articles (a / an / the)",
    hint: "Select by initial sound ('a university'), never 'an information'.",
  },
  {
    id: "auxiliary_tense",
    label: "Auxiliary & Tense",
    hint: "Say 'I completed' (NOT 'I am completed'), include am/is/are before -ing.",
  },
  {
    id: "sva",
    label: "Subject-Verb Agreement",
    hint: "Keep 3rd-person singular -s/-es ('The policy helps').",
  },
  {
    id: "banglish",
    label: "Literal Banglish Phrasing",
    hint: "Use plain officer-grade English instead of L1 word-for-word calques.",
  },
  {
    id: "filler",
    label: "Fillers (um, uh, basically)",
    hint: "Replace fillers with a calm 1-second silent pause.",
  },
];

export interface VivaDailySessionDTO {
  id: string;
  logDate: string;
  phase: VivaPhaseNumber;
  isFloorMode: boolean;
  dayTemplate: VivaDayKey;
  phoneticsShadowingDone: boolean;
  fluencyDrillDone: boolean;
  boardSimDone: boolean;
  cyclicSighingDone: boolean;
  videoAuditDone: boolean;
  minutesLogged: number;
  notes: string | null;
  updatedAt: string;
}

export interface VivaDossierEntryDTO {
  id: string;
  entryKey: string;
  pillar: 1 | 2 | 3 | 4;
  title: string;
  bulletsEn: string;
  bulletsBn: string;
  rehearsedCount: number;
  lastRehearsedDate: string | null;
  createdAt: string;
}

export interface VivaFluencyAiFeedbackDTO {
  topGrammarSlips: string[];
  fillerHabits: string[];
  structuralCut: string;
  crisp45sVersion: string;
  toughFollowUps: string[];
}

export interface VivaFluencySessionDTO {
  id: string;
  logDate: string;
  drillType: VivaDrillType;
  topic: string;
  round1Transcript: string;
  round2Transcript: string;
  round3Transcript: string;
  wpm: number;
  fillerCount: number;
  fillersPerMin: number;
  durationSeconds: number;
  aiFeedback: VivaFluencyAiFeedbackDTO | null;
  createdAt: string;
}

export interface VivaBoardTurnDTO {
  role: "Chairman" | "Joint Secretary" | "Subject Expert";
  question: string;
  answer: string;
  critique?: string;
}

export interface VivaBoardScoresDTO {
  composure: number;
  conciseness: number;
  grammar: number;
  logic: number;
  total100: number;
  gapsToStudy: string[];
}

export interface VivaMockBoardDTO {
  id: string;
  logDate: string;
  boardType: VivaBoardType;
  cadreFocus: string;
  questionsLog: VivaBoardTurnDTO[];
  scores: VivaBoardScoresDTO | null;
  wpm: number;
  fillersPerMin: number;
  videoMutedAuditDone: boolean;
  videoAudioAuditDone: boolean;
  notes: string | null;
  createdAt: string;
}

export interface VivaSpokenErrorDTO {
  id: string;
  logDate: string;
  category: VivaSpokenErrorCategory;
  slipText: string;
  targetFix: string;
  drillPhrase: string;
  mastered: boolean;
  createdAt: string;
}

export interface VivaWorkspacePayload {
  todayLogical: string;
  settings: VivaSettingsDTO;
  todaySession: VivaDailySessionDTO | null;
  recentSessions: VivaDailySessionDTO[];
  totalDeliberateMinutes: number;
  activeDaysCount: number;
  forgivingStreak: number;
  dossier: VivaDossierEntryDTO[];
  fluencySessions: VivaFluencySessionDTO[];
  mockBoards: VivaMockBoardDTO[];
  spokenErrors: VivaSpokenErrorDTO[];
  errorTallyByCategory: Record<string, number>;
  freeAiConfigured: boolean;
}

const FILLER_REGEX =
  /\b(um+|uh+|er+|ah+|actually|basically|literally|you know|i mean|like)\b/gi;

const L1_SLIP_PATTERNS: Array<[RegExp, string]> = [
  [/\bi am completed\b/i, "Say 'I completed' (not 'I am completed')"],
  [/\ban university\b/i, "Say 'a university' (/juː/ consonant glide)"],
  [/\ban unique\b/i, "Say 'a unique' (/juː/ consonant glide)"],
  [/\ban information\b|\binformations\b/i, "'information' is uncountable (no 'an' or '-s')"],
  [/\bdiscuss about\b/i, "'discuss' takes a direct object (drop 'about')"],
  [/\bemphasize on\b/i, "'emphasize' takes a direct object (drop 'on')"],
  [/\blisten my\b/i, "Say 'listen to my'"],
  [/\bcoping up with\b/i, "Say 'coping with' (drop 'up')"],
];

export function analyzeSpokenTranscript(
  transcript: string,
  durationSeconds: number
): {
  wordCount: number;
  wpm: number;
  fillerCount: number;
  fillersPerMin: number;
  detectedFillers: string[];
  l1SlipsDetected: string[];
} {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const mins = Math.max(0.1, durationSeconds / 60);
  const wpm =
    durationSeconds >= 5 ? Number((wordCount / mins).toFixed(1)) : 0;

  const matches = transcript.match(FILLER_REGEX) ?? [];
  const fillerCount = matches.length;
  const fillersPerMin =
    durationSeconds >= 5 ? Number((fillerCount / mins).toFixed(1)) : 0;

  const l1SlipsDetected: string[] = [];
  for (const [regex, msg] of L1_SLIP_PATTERNS) {
    if (regex.test(transcript)) l1SlipsDetected.push(msg);
  }

  return {
    wordCount,
    wpm,
    fillerCount,
    fillersPerMin,
    detectedFillers: Array.from(new Set(matches.map((m) => m.toLowerCase()))),
    l1SlipsDetected,
  };
}
