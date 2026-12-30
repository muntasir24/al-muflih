import type { CardStateValue, RatingValue } from "./fsrs6";

export type LivingLawStatus =
  | "ACTIVE_INTACT"
  | "VOID_STRUCK_DOWN"
  | "RESTORED_LIVE"
  | "RESTORED_PROSPECTIVE_DORMANT"
  | "SUB_JUDICE_CONTESTED"
  | "HISTORICAL_OMITTED";

export type ConstCardTag =
  | "ART"
  | "NUM"
  | "OFF"
  | "LEX"
  | "AMD"
  | "TRP"
  | "CAS";

export type ConstCardDirection =
  | "art_to_rule"
  | "rule_to_art"
  | "bn_to_en_lex"
  | "en_to_bn_lex"
  | "cloze_precision"
  | "minimal_pair_trap";

export type ConstSessionMode =
  | "regular_45m"
  | "production_essay_45m"
  | "day6_synthesis_45m"
  | "day7_audit_45m"
  | "prelim_sprint_45m"
  | "mvd_12m";

export type ConstArticleTier = "A" | "B" | "C";

export interface ConstPhaseSpec {
  phaseNumber: 1 | 2 | 3 | 4;
  titleEn: string;
  titleBn: string;
  shortTitle: string;
  monthsLabel: string;
  dayStart: number;
  dayEnd: number;
  unitStart: number;
  unitEnd: number;
  dailyNewCap: number;
  focusEn: string;
  focusBn: string;
  exitGateEn: string;
}

export const CONSTITUTION_PHASES: readonly ConstPhaseSpec[] = [
  {
    phaseNumber: 1,
    titleEn: "Phase 1: Architectural & Bilingual Foundation",
    titleBn: "ধাপ ১: সাংবিধানিক ভিত্তি ও দ্বিভাষিক পাঠ",
    shortTitle: "Phase 1 • Core & Rights",
    monthsLabel: "Months 1–2 (D1–60)",
    dayStart: 1,
    dayEnd: 60,
    unitStart: 1,
    unitEnd: 40,
    dailyNewCap: 6,
    focusEn:
      "1971–72 framing history, Preamble, Part I (Arts. 1–7 minus voided 7A/7B), Art. 152–153(3), Part II FPSP (8–25), Part III Fundamental Rights (26–47A) & Art. 102 Writs.",
    focusBn:
      "১৯৭১–৭২ ইতিহাস, প্রস্তাবনা, প্রথম ভাগ (১–৭), ১৫২–১৫৩(৩), দ্বিতীয় ভাগ (৮–২৫), তৃতীয় ভাগ মৌলিক অধিকার (২৬–৪৭ক) ও ১০২ রিট।",
    exitGateEn: ">=80% on 40-MCQ Test + Closed-book sketch of Parts I–III.",
  },
  {
    phaseNumber: 2,
    titleEn: "Phase 2: Machinery of the State (Exec, Legislature, Judiciary)",
    titleBn: "ধাপ ২: রাষ্ট্রের তিন অঙ্গ (নির্বাহী, আইনসভা ও বিচার বিভাগ)",
    shortTitle: "Phase 2 • State Machinery",
    monthsLabel: "Months 3–5 (D61–150)",
    dayStart: 61,
    dayEnd: 150,
    unitStart: 41,
    unitEnd: 105,
    dailyNewCap: 6,
    focusEn:
      "Part IV Executive (48–64 + restored Caretaker 58B–58E), Part V Legislature (65–93, Art. 70, Money Bill 81–91, Ordinance 93), Part VI Judiciary (94–117, Art. 96 SJC, Art. 116 Sub-Judice).",
    focusBn:
      "নির্বাহী বিভাগ ও পুনরুজ্জীবিত তত্ত্বাবধায়ক সরকার (৪৮–৬৪), আইনসভা ও বাজেট (৬৫–৯৩), এবং বিচার বিভাগ, সুপ্রিম জুডিশিয়াল কাউন্সিল ও ১১৬ (৯৪–১১৭)।",
    exitGateEn: ">=82% on 50-MCQ + 3 timed 5-Part IRAC-BD answers.",
  },
  {
    phaseNumber: 3,
    titleEn: "Phase 3: Institutions, Schedules, Amendments & M8 Synthesis",
    titleBn: "ধাপ ৩: সাংবিধানিক প্রতিষ্ঠান, তফসিল, সংশোধনী ও লিখিত সংশ্লেষণ",
    shortTitle: "Phase 3 • Institutions & Synthesis",
    monthsLabel: "Months 6–8 (D151–240)",
    dayStart: 151,
    dayEnd: 240,
    unitStart: 106,
    unitEnd: 150,
    dailyNewCap: 6,
    focusEn:
      "M6–7: Parts VII–XI (EC, CAG, PSC, Emergency 141A–C, Art. 142(1A), Schedules 1–7, 17 Amendments, 18 Landmark Cases). M8: 0 new cards · 12 IRAC-BD Written essays & full comparison matrices.",
    focusBn:
      "মাস ৬–৭: নির্বাচন কমিশন, সিএজি, পিএসসি, জরুরি অবস্থা, ১৪২ গণভোট, ১ম–৭ম তফসিল, ১৭টি সংশোধনী ও ১৮টি মামলা। মাস ৮: নতুন কার্ড বন্ধ, লিখিত রচনা অনুশীলন।",
    exitGateEn: ">=85% on 60-MCQ + >=14/20 on timed 23-min IRAC-BD essays.",
  },
  {
    phaseNumber: 4,
    titleEn: "Phase 4: Living Updates, Exam-Speed & Viva Defense",
    titleBn: "ধাপ ৪: ২০২৭ জীবন্ত আইন, প্রিলি গতি ও ভাইভা প্রস্তুতি",
    shortTitle: "Phase 4 • Speed & Viva Peak",
    monthsLabel: "Months 9–10 (D241–300)",
    dayStart: 241,
    dayEnd: 300,
    unitStart: 150,
    unitEnd: 150,
    dailyNewCap: 0,
    focusEn:
      "M9: <=30 Living-Update delta cards (Jan 2027 Art. 116 / 18th Amendment Bill) + <20s/MCQ -0.50 triage. M10: 0 new cards, 4–7m FSRS maintenance (~94% recall), 69m 3x20m Written endurance & bilingual Viva defense.",
    focusBn:
      "মাস ৯: ২০২৭ হালনাগাদ ও <২০ সেকেন্ডে MCQ গতি। মাস ১০: দৈনিক মাত্র ৪–৭ মি FSRS রিভিশন, ৬৯ মিনিটের লিখিত মক ও দ্বিভাষিক ভাইভা।",
    exitGateEn: ">=88–90% Net MCQ + <=69m 60-mark Written endurance.",
  },
] as const;

export interface Art153DivergenceInfo {
  banglaNuance: string;
  englishNuance: string;
  examTrapExplanation: string;
}

export interface ThreeLayerWrittenBrief {
  layer1Statutory1972: string;
  layer2Judicial2024_2026: string;
  layer3Reform2026_2027: string;
}

export interface ArticleIndexItemDTO {
  articleKey: string;
  numberEn: string;
  numberBn: string;
  partNumber: number | null;
  partTitleEn: string;
  partTitleBn: string;
  chapterTitleEn?: string;
  chapterTitleBn?: string;
  marginalTitleEn: string;
  marginalTitleBn: string;
  tier: ConstArticleTier;
  livingLawStatus: LivingLawStatus;
  redPenBannerEn?: string;
  redPenBannerBn?: string;
  hasArt153Divergence: boolean;
  enPdfPage: number | null;
  bnPdfPage: number | null;
  plainCholitoSummaryBn: string;
  plainEnglishSummary: string;
  unitNumber: number | null;
  isSchedule?: boolean;
}

export interface ArticleFullDetailDTO extends ArticleIndexItemDTO {
  printedTextEn: string;
  printedTextBn: string;
  operativeTextEn?: string;
  operativeTextBn?: string;
  whyClauseExistsNote: string;
  threeLayerWrittenBrief?: ThreeLayerWrittenBrief;
  art153DivergenceNote?: Art153DivergenceInfo;
  shadhuTermsInArticle: ShadhuLexiconItem[];
  footnotesEn: Array<{ num: number; text: string }>;
  footnotesBn: Array<{ num: number; text: string }>;
  confusionPairIds: string[];
}

export interface ShadhuGrammarMarker {
  id: string;
  shadhuBn: string;
  cholitoBn: string;
  englishLegal: string;
  exampleBn: string;
}

export interface ShadhuLexiconItem {
  id: string;
  termBn: string;
  cholitoBn: string;
  termEn: string;
  articleAnchor: string;
  examTrap?: string;
}

export interface Art153DivergenceItem {
  id: string;
  articleKey: string;
  provisionLabel: string;
  banglaWording: string;
  englishWording: string;
  prevailingMeaning: string;
  examDeploymentTip: string;
}

export interface LandmarkCaseItem {
  id: string;
  rank: number;
  caseName: string;
  citation: string;
  articles: string;
  ratioDecidendiEn: string;
  ratioDecidendiBn: string;
  bcsDeploymentCue: string;
  isLivingLaw2024_2027?: boolean;
}

export interface AmendmentTimelineItem {
  number: number;
  titleEn: string;
  titleBn: string;
  year: string;
  keyProvisionsEn: string;
  keyProvisionsBn: string;
  judicialStatus: "ACTIVE" | "VOID_STRUCK_DOWN" | "PARTIALLY_VOIDED" | "RESTORED_2025" | "HISTORICAL_REPEALED";
  statusNoteEn: string;
}

export interface ComparisonMatrixSpec {
  id: string;
  titleEn: string;
  titleBn: string;
  articleScope: string;
  headers: string[];
  rows: Array<{
    id: string;
    cells: string[];
    trapNote?: string;
  }>;
}

export interface ConstitutionUnitSpec {
  unitNumber: number;
  phaseNumber: 1 | 2 | 3;
  weekNumber: number;
  titleEn: string;
  titleBn: string;
  articleKeys: string[];
  beginnerBriefBn: string;
  beginnerBriefEn: string;
  whyQuestionEn: string;
  whyQuestionBn: string;
  whyModelAnswer: string;
  confusionPairTitle: string;
  confusionPairContrast: string;
}

export interface ConstMcqQuestion {
  id: string;
  unitNumber: number;
  partNumber: number | null;
  articleKey: string;
  questionEn: string;
  questionBn: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationEn: string;
  explanationBn: string;
  trapWarning?: string;
}

export interface ConstSeedCardSpec {
  seedCode: string;
  unitNumber: number;
  articleKey: string;
  partNumber: number | null;
  tier: ConstArticleTier;
  cardTag: ConstCardTag;
  direction: ConstCardDirection;
  frontPromptBn: string;
  frontPromptEn: string;
  backAnswerBn: string;
  backAnswerEn: string;
  elaborationWhyHook?: string;
  trapContrastNote?: string;
  livingLawBadge?: string;
}

export interface ConstitutionCardDTO {
  id: string;
  seedCode: string | null;
  unitNumber: number;
  articleKey: string;
  partNumber: number | null;
  tier: string;
  cardTag: ConstCardTag;
  direction: ConstCardDirection;
  frontPromptBn: string;
  frontPromptEn: string;
  backAnswerBn: string;
  backAnswerEn: string;
  elaborationWhyHook: string | null;
  trapContrastNote: string | null;
  personalMemoryCue: string | null;
  unlocked: boolean;
  unlockedLogDate: string | null;
  isHistoricalPre2027: boolean;
  supersededByCardId: string | null;
  livingLawBadge: string | null;
  state: CardStateValue;
  step: number | null;
  stability: number | null;
  difficulty: number | null;
  dueStudyDay: number | null;
  scheduledDays: number;
  reps: number;
  lapses: number;
  leeched: boolean;
  needsLeechRepair: boolean;
  suspended: boolean;
  retrievability: number;
}

export interface ConstButtonPreviewDTO {
  rating: RatingValue;
  label: string;
  intervalText: string;
  scheduledDays: number;
  scheduledSecs: number;
}

export interface ConstitutionQueueItemDTO {
  card: ConstitutionCardDTO;
  previews: Record<RatingValue, ConstButtonPreviewDTO>;
  articleTitleEn: string;
  articleTitleBn: string;
  livingLawStatus: LivingLawStatus;
}

export interface ConstitutionDailyLogDTO {
  logDate: string;
  sessionMode: ConstSessionMode;
  activeUnitNumber: number;
  reviewsCompleted: number;
  newCardsLearned: number;
  srsDurationSecs: number;
  block1Done: boolean;
  decodedArticleKeys: string[];
  twoColumnFoldPassed: boolean;
  shadhuTermsChecked: number;
  redPenVerified: boolean;
  handwrittenMarginLineDone: boolean;
  block2Done: boolean;
  whyElaborationNote: string | null;
  mcqAttempted: number;
  mcqCorrect: number;
  mcqWrong: number;
  mcqNetScore: number | null;
  writtenMicroOutlineDone: boolean;
  block3Done: boolean;
  day6MatrixRebuiltFromMemory: boolean;
  day6Timed20mWrittenDone: boolean;
  day7LeechesRepairedCount: number;
  day7MiniTest15Net: number | null;
  mvd10mFsrsDone: boolean;
  mvd2mOralArticleReciteDone: boolean;
}

export interface ConstitutionUnitProgressDTO {
  unitNumber: number;
  readParallelDone: boolean;
  foldBnToEnDone: boolean;
  foldEnToBnDone: boolean;
  redPenLivingLawChecked: boolean;
  marginSummaryHandwritten: boolean;
  cardsUnlocked: boolean;
  masteryConfidence: number;
  personalKhataNote: string | null;
  completedLogDate: string | null;
}

export interface ConstitutionWrittenLogDTO {
  id: string;
  logDate: string;
  entryKind: string;
  languageUsed: string;
  promptTitle: string;
  clusterTheme: string;
  citedArticles: string[];
  citedCasesOrAmendments: string[];
  scorePromptAlignment4: number;
  scoreBlueInkCitations4: number;
  scoreCaseAndLivingLaw4: number;
  scoreTableDiagramNeutral4: number;
  scorePacing23Min4: number;
  totalScoreOutOf20: number | null;
  preliMcqTotal: number | null;
  preliMcqCorrect: number | null;
  preliMcqWrong: number | null;
  preliNetScore: number | null;
  durationMins: number | null;
  notesOrOutline: string | null;
}

export interface ConstitutionPresetDTO {
  id: string;
  name: string;
  desiredRetention: number;
  maximumInterval: number;
  learningStepsSecs: number[];
  relearningStepsSecs: number[];
  leechThreshold: number;
  dailyNewCardsCap: number;
  hardDeckCeiling: number;
  enableFuzz: boolean;
  campaignStartDate: string;
  backlogRecoveryMode: boolean;
  weights: number[];
  lastOptimizedAt: string | null;
  optimizedRevlogCount: number;
}

export interface ConstitutionCampaignInfo {
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  campaignMonth: number;
  phase: ConstPhaseSpec;
  recommendedMode: ConstSessionMode;
  recommendedWrittenLang: "bn" | "en";
}

export interface ConstitutionStatsDTO {
  totalSeededCards: number;
  unlockedCardsCount: number;
  matureCardsCount: number;
  averagePredictedRecall: number;
  trueRetentionPct: number | null;
  trueRetentionSampleSize: number;
  activeLeechesCount: number;
  historicalSupersededCount: number;
  unitsDecodedCount: number;
  totalUnits: number;
  tierAArticlesTotal: number;
  tierADecodedCount: number;
  totalReviewsAllTime: number;
  writtenEssaysCompleted: number;
  averageIracScore20: number | null;
  latestPreliNetPct: number | null;
  queueCounts: {
    learningDue: number;
    reviewDue: number;
    newAvailable: number;
    totalOverdueReviews: number;
    dailyNewCapEffective: number;
  };
  forecast14Days: Array<{ dayOffset: number; label: string; dueCount: number }>;
}

export interface ConstitutionWorkspacePayload {
  todayLogical: string;
  todayStudyDay: number;
  campaign: ConstitutionCampaignInfo;
  preset: ConstitutionPresetDTO;
  dailyLog: ConstitutionDailyLogDTO;
  recommendedUnitNumber: number;
  activeUnitSpec: ConstitutionUnitSpec;
  activeUnitArticles: ArticleFullDetailDTO[];
  dailyMcqs: ConstMcqQuestion[];
  queue: ConstitutionQueueItemDTO[];
  leechCards: ConstitutionCardDTO[];
  activeCardsSample: ConstitutionCardDTO[];
  unitProgressMap: Record<number, ConstitutionUnitProgressDTO>;
  writtenLogs: ConstitutionWrittenLogDTO[];
  articleIndex: ArticleIndexItemDTO[];
  stats: ConstitutionStatsDTO;
  canUndoToday: boolean;
}

export const CONSTITUTION_EXIT_GATES = [
  {
    id: "gate_m2",
    label: "Phase 1 Gate (End of Month 2)",
    target: ">= 80% on 40-MCQ Test (Parts I–III) + Closed-book sketch of Preamble & Rights",
  },
  {
    id: "gate_m5",
    label: "Phase 2 Gate (End of Month 5)",
    target: ">= 82% on 50-MCQ + 3 timed IRAC-BD answers (Exec, Art. 70, Money Bill, Art. 96/116)",
  },
  {
    id: "gate_m8",
    label: "Phase 3 Gate (End of Month 8)",
    target: ">= 85% on 60-MCQ + >= 14/20 on timed 23-min IRAC-BD essays (Odd BN / Even EN)",
  },
  {
    id: "gate_m10",
    label: "Phase 4 Exam Peak (Month 10)",
    target: ">= 88–90% Net MCQ (-0.50 rule) + 60-mark Written mock (3x20m) in <= 69 minutes",
  },
] as const;
