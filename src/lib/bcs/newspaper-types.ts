export type NewspaperSessionMode =
  | "weekday_4x30"
  | "friday_simulation"
  | "zero_day_15m";

export interface ThematicTabSpec {
  id: number;
  slug: string;
  shortEn: string;
  labelEn: string;
  labelBn: string;
  weeklyFocusDay: string;
}

export const THEMATIC_TABS: readonly ThematicTabSpec[] = [
  {
    id: 1,
    slug: "banking_macro",
    shortEn: "01 Banking & Macro",
    labelEn: "Banking, Inflation & Macroeconomy",
    labelBn: "ব্যাংকিং, মূল্যস্ফীতি ও সামষ্টিক অর্থনীতি",
    weeklyFocusDay: "Saturday",
  },
  {
    id: 2,
    slug: "constitution_governance",
    shortEn: "02 Constitution & Gov",
    labelEn: "Constitution, Parliament & Governance",
    labelBn: "সংবিধান, সংসদ ও সুশাসন",
    weeklyFocusDay: "Sunday",
  },
  {
    id: 3,
    slug: "climate_energy",
    shortEn: "03 Climate & Energy",
    labelEn: "Climate, Forests & Energy",
    labelBn: "জলবায়ু, বন ও জ্বালানি",
    weeklyFocusDay: "Monday",
  },
  {
    id: 4,
    slug: "foreign_policy_sa",
    shortEn: "04 Foreign Policy",
    labelEn: "Foreign Policy & South Asia",
    labelBn: "পররাষ্ট্রনীতি ও দক্ষিণ এশিয়া",
    weeklyFocusDay: "Tuesday",
  },
  {
    id: 5,
    slug: "global_geopolitics",
    shortEn: "05 Global Geopolitics",
    labelEn: "Global Geopolitics & Conflicts",
    labelBn: "বৈশ্বিক ভূরাজনীতি ও সংঘাত",
    weeklyFocusDay: "Wednesday",
  },
  {
    id: 6,
    slug: "ai_ict_work",
    shortEn: "06 AI, ICT & Jobs",
    labelEn: "AI, ICT & Future of Work",
    labelBn: "কৃত্রিম বুদ্ধিমত্তা, আইসিটি ও কর্মসংস্থান",
    weeklyFocusDay: "Wednesday",
  },
  {
    id: 7,
    slug: "agri_trade_ldc",
    shortEn: "07 Agri, Trade & LDC",
    labelEn: "Agriculture, Trade & LDC 2029",
    labelBn: "কৃষি, বাণিজ্য ও এলডিসি উত্তরণ ২০২৯",
    weeklyFocusDay: "Thursday",
  },
  {
    id: 8,
    slug: "edu_health_sdgs",
    shortEn: "08 Edu, Health & SDGs",
    labelEn: "Education, Health & SDGs",
    labelBn: "শিক্ষা, স্বাস্থ্য ও এসডিজি",
    weeklyFocusDay: "Thursday",
  },
  {
    id: 9,
    slug: "defense_maritime",
    shortEn: "09 Defense & Maritime",
    labelEn: "Defense, Maritime & Internal Security",
    labelBn: "প্রতিরক্ষা, সমুদ্রসীমা ও অভ্যন্তরীণ নিরাপত্তা",
    weeklyFocusDay: "Tuesday",
  },
  {
    id: 10,
    slug: "quotes_articles_collocations",
    shortEn: "10 Quotes & Articles",
    labelEn: "Top Quotations, Constitutional Articles & Collocations",
    labelBn: "উদ্ধৃতি, সাংবিধানিক অনুচ্ছেদ ও কলোকেশন",
    weeklyFocusDay: "Friday",
  },
] as const;

export function getThematicTabById(id: number): ThematicTabSpec {
  return THEMATIC_TABS.find((t) => t.id === id) ?? THEMATIC_TABS[0];
}

export interface NewspaperPhaseSpec {
  phaseNumber: 1 | 2 | 3 | 4;
  title: string;
  shortTitle: string;
  monthsLabel: string;
  dayStart: number;
  dayEnd: number;
  gkRuleEn: string;
  gkRuleBn: string;
  dailyWritingTask: string;
  dailyWritingTaskBn: string;
  dailyTranslationTask: string;
  fridayTestTask: string;
  checkpointEn: string;
}

export const NEWSPAPER_PHASES: readonly NewspaperPhaseSpec[] = [
  {
    phaseNumber: 1,
    title: "Phase 1: Mechanics Detox (Basics-First)",
    shortTitle: "Phase 1 • Mechanics Detox",
    monthsLabel: "Months 1–2",
    dayStart: 1,
    dayEnd: 60,
    gkRuleEn:
      "Jot ONLY 1–2 evergreen laws/articles in physical Khata; save extra hour for Math & static basics.",
    gkRuleBn:
      "খাতায় কেবল ১–২টি স্থায়ী আইন/অনুচ্ছেদ লিখুন; বাঁচানো ১ ঘণ্টা গণিত ও বেসিক বিষয়ে দিন।",
    dailyWritingTask:
      "15m Phone-Down: 100-word Summary OR 130-word Analytical Paragraph (reuse 3 of today's 5 collocations).",
    dailyWritingTaskBn:
      "১৫ মি ফোন উল্টে রেখে: ১০০ শব্দের সামারি অথবা ১৩০ শব্দের প্যারাগ্রাফ (আজকের ৫টি কলোকেশনের ৩টি ব্যবহার করে)।",
    dailyTranslationTask:
      "3–4 Bangla lines -> English + 2–3 English lines -> fluent Bangla (12 min).",
    fridayTestTask:
      "50m Zero-AI Handwritten Test: 100w Summary + 140w Paragraph + 4-line B<->E Translation.",
    checkpointEn:
      "Handwrite a 150-word paragraph in 15–18 min with <8 errors/100w; complete a 60s spoken summary without stalling.",
  },
  {
    phaseNumber: 2,
    title: "Phase 2: Syntactic & Bilingual Fluency",
    shortTitle: "Phase 2 • Bilingual Fluency",
    monthsLabel: "Months 3–5",
    dayStart: 61,
    dayEnd: 150,
    gkRuleEn:
      "Jot 1–2 structural policy mechanisms + 'Why?' causal lines in physical 10-Tab Khata.",
    gkRuleBn:
      "১০-ট্যাব খাতায় ১–২টি নীতিনির্ধারণী পয়েন্ট ও 'কেন/প্রভাব' লাইন নিজের ভাষায় লিখুন।",
    dailyWritingTask:
      "18m Phone-Down: Alternate 180–220-word Letter to the Editor (20-mark Part-A) and Policy Note.",
    dailyWritingTaskBn:
      "১৮ মি ফোন উল্টে রেখে: একদিন ১৮০–২২০ শব্দের Letter to the Editor এবং পরদিন Policy Note লেখা।",
    dailyTranslationTask:
      "80–100-word B->E and E->B editorial excerpt translations (12 min).",
    fridayTestTask:
      "50m Zero-AI Handwritten Test: 100w Passage Translation + 200w Letter to the Editor.",
    checkpointEn:
      "Translate an unseen 100w Bangla editorial in 15m; read Daily Star at 120–140 wpm.",
  },
  {
    phaseNumber: 3,
    title: "Phase 3: BCS Written, Essay & Peak GK Ammo",
    shortTitle: "Phase 3 • Essay & Written Ammo",
    monthsLabel: "Months 6–8",
    dayStart: 151,
    dayEnd: 240,
    gkRuleEn:
      "Months 7–8 Peak GK Window: Record fresh Budget, Economic Survey & treaty stats in physical 10-Tab Khata!",
    gkRuleBn:
      "মাস ৭–৮ মূল GK সংগ্রহের সময়: বাজেট, অর্থনৈতিক সমীক্ষা ও সাম্প্রতিক চুক্তির তাজা তথ্য ১০-ট্যাব খাতায় তুলুন!",
    dailyWritingTask:
      "18m Phone-Down: 250–320-word Essay Body Section or IA Problem-Solving Memo (with data & rebuttal).",
    dailyWritingTaskBn:
      "১৮ মি ফোন উল্টে রেখে: ২৫০–৩২০ শব্দের রচনার মূল অংশ অথবা আন্তর্জাতিক বিষয়াবলির মেমো (তথ্য ও পাল্টা যুক্তিসহ)।",
    dailyTranslationTask:
      "100–120-word formal B<->E policy/diplomatic translation (12 min).",
    fridayTestTask:
      "55m Zero-AI Handwritten Test: Full 800–1,000-word BCS Essay with verified Khata data.",
    checkpointEn:
      "Complete a full 200-mark BCS Written English mock (4h, zero AI) targeting >=65% equivalent; read at 150+ wpm.",
  },
  {
    phaseNumber: 4,
    title: "Phase 4: Exam-Speed Peak & Zero-AI Transfer",
    shortTitle: "Phase 4 • Exam Peak",
    monthsLabel: "Months 9–10",
    dayStart: 241,
    dayEnd: 300,
    gkRuleEn:
      "Active Khata Recall: Cite 2–3 verified statistics from your 10-Tab Binder from memory inside every essay & Viva!",
    gkRuleBn:
      "১০-ট্যাব খাতা থেকে না দেখে ২–৩টি তথ্য প্রতিটি রচনা ও ভাইভা উত্তরে ব্যবহার করুন!",
    dailyWritingTask:
      "18m Timed Zero-AI Sprint (1m 12s/mark pacing) + targeted error repair from 10-Tab Khata.",
    dailyWritingTaskBn:
      "১৮ মি ঘড়ি ধরে Zero-AI লিখিত অনুশীলন (প্রতি নম্বরে ১মি ১২সে গতি) + ১০-ট্যাব খাতা থেকে ভুল সংশোধন।",
    dailyTranslationTask:
      "Timed 12-min BCS Written B<->E unseen translation sprint (zero hints).",
    fridayTestTask:
      "50m Zero-AI Handwritten Test: Timed 45-mark BCS Written English sprint.",
    checkpointEn:
      "<3 errors/100w unaided; 900w essay in 55 min; poised 15-min English Viva citing verified data.",
  },
] as const;

export interface NewspaperCampaignInfo {
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  phase: NewspaperPhaseSpec;
  use432Timer: boolean;
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

export function computeNewspaperCampaignPhase(
  campaignStartDate: string,
  todayLogical: string
): NewspaperCampaignInfo {
  const diff = diffDaysIso(campaignStartDate, todayLogical);

  if (diff < 0) {
    return {
      isPreCampaign: true,
      daysUntilStart: Math.abs(diff),
      campaignDay: 0,
      phase: NEWSPAPER_PHASES[0],
      use432Timer: false,
    };
  }

  const campaignDay = diff + 1;
  const phase =
    NEWSPAPER_PHASES.find(
      (p) => campaignDay >= p.dayStart && campaignDay <= p.dayEnd
    ) ?? NEWSPAPER_PHASES[NEWSPAPER_PHASES.length - 1];

  return {
    isPreCampaign: false,
    daysUntilStart: 0,
    campaignDay,
    phase,
    use432Timer: campaignDay >= 121,
  };
}

export const WEEKLY_ERROR_CYCLES: readonly [string, string][] = [
  ["Tense Shifts", "Subject-Verb Agreement (-s / am-is-are)"],
  ["Spelling Traps", "Punctuation & Comma Splices"],
  ["Bangla-Transfer Prepositions", "Articles & [U] Uncountable Nouns"],
  ["Natural Collocations", "Run-On & Fragmented Clauses"],
] as const;

export const WEEKLY_ERROR_OPTIONS: readonly string[] = [
  "Tense Shifts",
  "Subject-Verb Agreement (-s / am-is-are)",
  "Spelling Traps",
  "Punctuation & Comma Splices",
  "Bangla-Transfer Prepositions",
  "Articles & [U] Uncountable Nouns",
  "Natural Collocations",
  "Run-On & Fragmented Clauses",
] as const;

export function getRecommendedWeeklyErrors(campaignDay: number): [string, string] {
  const weekIdx = Math.max(0, Math.floor(Math.max(0, campaignDay - 1) / 7)) % 4;
  return [...WEEKLY_ERROR_CYCLES[weekIdx]] as [string, string];
}

export const MONTHLY_ZERO_AI_TARGETS = [
  {
    key: "wpm",
    label: "1. Unseen Editorial Reading Speed (70%+ gist)",
    m0: "60–80 wpm",
    m3: "105–120 wpm",
    m6: "135–155 wpm",
    m10: "165–190+ wpm",
  },
  {
    key: "errors",
    label: "2. Handwritten Error Density (Errors / 100w)",
    m0: "14–20+ / 100w",
    m3: "<= 9 / 100w",
    m6: "<= 5 / 100w",
    m10: "<= 2–3 / 100w",
  },
  {
    key: "essay",
    label: "3. Timed Freehand Essay Output (55 min)",
    m0: "< 300w",
    m3: "450w structured",
    m6: "750w analytical",
    m10: "900–1,000w cohesive",
  },
  {
    key: "speaking",
    label: "4. 60-Sec Unseen Spoken Briefing (Recorded)",
    m0: "Stalls / Bangla fillers",
    m3: "Full 60s, 5–6 slips",
    m6: "Smooth 60s + stat, 2–3 slips",
    m10: "Poised Viva, <2 minor slips",
  },
  {
    key: "khataAmmo",
    label: "5. Physical 10-Tab Khata Data Recall (Unaided in Essay)",
    m0: "0 exact citations",
    m3: "2+ verified laws/stats",
    m6: "4+ stats + causal links",
    m10: "5+ stats/articles effortlessly",
  },
] as const;

export interface NewspaperCollocationItem {
  chunkEn: string;
  meaningBn: string;
  sourceSentence?: string;
  vocabNoteId?: string;
}

export interface NewspaperDailyLogDTO {
  logDate: string;
  sessionMode: NewspaperSessionMode;
  pdfName: string | null;
  englishTitle: string | null;
  englishSource: string | null;
  englishPage: string | null;
  englishThemeTab: number | null;
  englishWordCount: number | null;
  pass1ReadSecs: number | null;
  readingWpm: number | null;
  pass1Done: boolean;
  pass2Done: boolean;
  pass3Done: boolean;
  banglaTitle: string | null;
  banglaSource: string | null;
  banglaPage: string | null;
  banglaThemeTab: number | null;
  banglaReadDone: boolean;
  skipSummary: string | null;
  block1Done: boolean;
  collocations: NewspaperCollocationItem[];
  mentorSentences: string[];
  sentenceCombiningDone: boolean;
  translationDone: boolean;
  translationScore25: number | null;
  translationTrapsNote: string | null;
  block2Done: boolean;
  focusErrors: string[];
  outlineDone: boolean;
  writingTaskType: string | null;
  handwrittenDone: boolean;
  handwrittenWordsEst: number | null;
  writingScore10: number | null;
  weakestSentencesNote: string | null;
  khataNoteSummary: string | null;
  khataLoggedDone: boolean;
  block3Done: boolean;
  shadowingDone: boolean;
  shadowingPasses: number;
  speakingDrillDone: boolean;
  speakingTop3Slips: string | null;
  vivaQaDone: boolean;
  block4Done: boolean;
  fridayTimedWriteDone: boolean;
  fridayKhataAuditDone: boolean;
  fridayCollocationRepairDone: boolean;
  fridayVivaMockDone: boolean;
}

export interface MonthlyAuditDTO {
  id: string;
  auditMonth: string;
  auditDate: string;
  unseenReadingWpm: number | null;
  errorsPer100Words: number | null;
  timedEssayWords55m: number | null;
  speaking60sSlips: number | null;
  khataCitationsCount: number | null;
  notes: string | null;
}

export interface RecentSessionPointDTO {
  logDate: string;
  englishTitle: string | null;
  readingWpm: number | null;
  translationScore25: number | null;
  writingScore10: number | null;
  blocksDone: number;
}

export interface NewspaperStatsDTO {
  totalDailySessions: number;
  totalEditorialsRead: number;
  totalCollocationsLogged: number;
  totalHandwrittenDrafts: number;
  totalSpeakingSessions: number;
  fridayMocksCompleted: number;
  khataDaysLogged: number;
  latestWpm: number | null;
  avgWpm: number | null;
  avgTranslation25: number | null;
  avgWriting10: number | null;
  recentSessions: RecentSessionPointDTO[];
}

export interface NewspaperWorkspacePayload {
  todayLogical: string;
  campaign: NewspaperCampaignInfo;
  dailyLog: NewspaperDailyLogDTO;
  monthlyAudits: MonthlyAuditDTO[];
  stats: NewspaperStatsDTO;
}

export interface ParsedTriageImport {
  englishTitle: string;
  englishSource: string;
  englishPage: string;
  englishThemeTab: number;
  englishWordCount: number;
  banglaTitle: string;
  banglaSource: string;
  banglaPage: string;
  banglaThemeTab: number;
  skipSummary: string;
  collocations: NewspaperCollocationItem[];
  mentorSentences: string[];
  evergreenKhataPointer: string;
}
