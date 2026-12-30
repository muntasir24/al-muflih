import type { CardStateValue, RatingValue } from "./fsrs6";

export type UttoronSubjectSlug =
  | "bangla_lang"
  | "bangla_lit"
  | "english_lang"
  | "english_lit"
  | "bd_affairs"
  | "intl_affairs"
  | "geography"
  | "science"
  | "ict"
  | "math"
  | "mental_ability"
  | "ethics";

export type UttoronCardCategory =
  | "confusion_option"
  | "unseen_question"
  | "lecture_fact"
  | "homework_item"
  | "written_ammo"
  | "cloze_fact";

export type UttoronPresetTier = "core_88" | "confusion_90";
export type UttoronCulturalRiskBand = "C0" | "C1" | "C2";
export type UttoronTrafficLight = "unstarted" | "red" | "yellow" | "green";
export type UttoronDayMode =
  | "recorded_pipeline"
  | "exam_confusion_autopsy"
  | "ramadan_morning"
  | "emergency_due_only";

export type UttoronRoutineEventType =
  | "orientation"
  | "subject_hack"
  | "live_class"
  | "daily_exam"
  | "weekly_exam"
  | "fortnightly_written"
  | "monthly_exam"
  | "mentoring";

export interface UttoronSubjectTrackSpec {
  slug: UttoronSubjectSlug;
  codePrefix: string;
  nameEn: string;
  nameBn: string;
  preliMarks50th: number;
  writtenMarks900: number;
  liveLectureCount: number;
  writtenIntensiveCount: number;
  capPerLecture: number;
  lectureCardsBudget: number;
  homeworkCardsBudget: number;
  errorVaultBudget: number;
  writtenAmmoBudget: number;
  totalCorpusBudget: number;
  isSkillHeavy: boolean;
  gapAuditVerdict: "severe_deficit" | "high_roi_deficit" | "balanced" | "rich";
  gapAuditNoteEn: string;
  gapAuditNoteBn: string;
  synergyRoute?: string;
  synergyLabelEn?: string;
  synergyLabelBn?: string;
}

export interface UttoronLectureSpec {
  code: string;
  subjectTrack: UttoronSubjectSlug;
  kind: "live_combined" | "written_intensive" | "subject_hack" | "orientation";
  seqNo: number;
  titleBn: string;
  titleEn: string;
  topicsBn: string;
  topicsEn: string;
  homeworkTrackBn?: string;
  homeworkTrackEn?: string;
  maxCardQuota: number;
}

export interface UttoronPhaseSpec {
  phaseNumber: 1 | 2 | 3 | 4;
  monthsLabel: string;
  dayStart: number;
  dayEnd: number;
  titleEn: string;
  titleBn: string;
  newCapPerDay: number;
  focusEn: string;
  focusBn: string;
}

export const UTTORON_PHASES: readonly UttoronPhaseSpec[] = [
  {
    phaseNumber: 1,
    monthsLabel: "Months 1–2 (Foundation & Part-01)",
    dayStart: 1,
    dayEnd: 60,
    titleEn: "Schema First, Recorded Pipeline & Part-01 Sync",
    titleBn: "ভিত্তি গড়া, রেকর্ডেড ৭-ধাপ ও পার্ট-০১ সিঙ্ক",
    newCapPerDay: 20,
    focusEn:
      "Ramp calmly at 15–20 new cards/day, build Confusion Khata habits, patch Ethics/Geo early, and protect morning Ramadan focus.",
    focusBn:
      "দিনে ১৫–২০টি নতুন কার্ডে শুরু, কনফিউশন খাতা তৈরি, নৈতিকতা-ভূগোল ব্যাকআপ ও রমজান সকাল-সেশন রক্ষা।",
  },
  {
    phaseNumber: 2,
    monthsLabel: "Months 3–6 (Part-02+ & Full Syllabus)",
    dayStart: 61,
    dayEnd: 185,
    titleEn: "Full Syllabus Pass, Homework Tracks & Written Bridge",
    titleBn: "সম্পূর্ণ সিলেবাস, বাড়ির কাজ ও লিখিত সেতুবন্ধন",
    newCapPerDay: 30,
    focusEn:
      "Upload Part-02/03 routines via Auto-Adjuster, clear Foundation + Combined classes steadily, and sustain ~30 new cards/day.",
    focusBn:
      "পার্ট-০২/০৩ রুটিন আপলোড করে অটো-অ্যাডজাস্ট, ফাউন্ডেশন ও কম্বাইন্ড ক্লাস নিয়মিত শেষ করা, দিনে ~৩০ কার্ড।",
  },
  {
    phaseNumber: 3,
    monthsLabel: "Months 7–9 (Peak Consolidation & All 135)",
    dayStart: 186,
    dayEnd: 270,
    titleEn: "135+20 Completion, Red-Topic Elimination & Peak SRS",
    titleBn: "১৩৫+২০ সমাপ্তি, লাল টপিক সাফ ও কনফিউশন রিভিশন",
    newCapPerDay: 30,
    focusEn:
      "Eliminate Red/Yellow chapters on the Traffic-Light board, lock Written Ammo, and cap total corpus near 7,269–7,500 cards.",
    focusBn:
      "সব লাল-হলুদ অধ্যায় সবুজ করা, লিখিত অ্যামো লক এবং মোট কার্ড ৭,৫০০ সীমার ভেতর রাখা।",
  },
  {
    phaseNumber: 4,
    monthsLabel: "Months 10–12 (Taper, -0.50 Calibration & Mocks)",
    dayStart: 271,
    dayEnd: 365,
    titleEn: "Intake Freeze (5/day), -0.50 Accuracy & Pre-Exam Refresh",
    titleBn: "নতুন কার্ড বন্ধ (৫/দিন), -০.৫০ ক্যালিব্রেশন ও ফাইনাল মক",
    newCapPerDay: 5,
    focusEn:
      "Drop new cards to <=5/day (Confusion Khata only), maintain ~94% recall in ~25m/day, and verify 50/50 hit rate >=45%.",
    focusBn:
      "নতুন কার্ড ৫/দিনে নামিয়ে দিনে ~২৫ মিনিটে ৯৪%+ স্মৃতি ধরে রাখা ও ৫০/৫০ একুরেসি ৪৫%+ নিশ্চিত করা।",
  },
] as const;

export interface UttoronCampaignInfo {
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  campaignMonth: number;
  phase: UttoronPhaseSpec;
  recommendedMode: UttoronDayMode;
}

export interface UttoronPresetDTO {
  id: string;
  name: string;
  desiredRetentionCore: number;
  desiredRetentionConfusion: number;
  maximumInterval: number;
  leechThresholdCore: number;
  leechThresholdConfusion: number;
  dailyNewCardsCap: number;
  hardDeckCeiling: number;
  enableFuzz: boolean;
  campaignStartDate: string;
  campaignMonthsTarget: number;
  ramadanMode: boolean;
  backlogRecoveryMode: boolean;
  easyDayWeights: {
    fri: number;
    sat: number;
    weeklyExam: number;
    monthlyExam: number;
    holiday: number;
  };
  holidayDates: string[];
  weights: number[];
  lastOptimizedAt: string | null;
  optimizedRevlogCount: number;
}

export interface UttoronLectureProgressDTO {
  lectureCode: string;
  subjectTrack: UttoronSubjectSlug;
  step1VideoWatched: boolean;
  step2ResearchDone: boolean;
  step3BookPracticeDone: boolean;
  step4NotesAndHwDone: boolean;
  step5UttoronExamDone: boolean;
  step6ConfusionKhataDone: boolean;
  step7FsrsApproved: boolean;
  trafficLight: UttoronTrafficLight;
  foundationVideosUsed: number;
  practiceMcqSolved: number;
  researchLinksNote: string | null;
  feynmanOutlineMd: string | null;
  lastStudiedLogDate: string | null;
  completedLogDate: string | null;
}

export interface UttoronRoutineEventDTO {
  id: string;
  seedKey: string;
  routinePart: string;
  eventDate: string;
  dayLabelBn: string | null;
  eventType: UttoronRoutineEventType;
  titleBn: string;
  titleEn: string;
  lectureCode: string | null;
  scopeLectureCodes: string[];
  startTimeDhaka: string;
  windowHours: number | null;
  ramadanShifted: boolean;
  mcqCount: number | null;
  writtenMarks: number | null;
  durationMin: number | null;
  loadWeightOverride: number | null;
  isCompleted: boolean;
  completedLogDate: string | null;
  personalNote: string | null;
}

export interface UttoronStagingCardDTO {
  id: string;
  subjectTrack: UttoronSubjectSlug;
  lectureCode: string;
  cardCategory: UttoronCardCategory;
  targetPreset: UttoronPresetTier;
  frontPrompt: string;
  backAnswer: string;
  optionAContrast: string | null;
  distinguishingHook: string | null;
  sourceQuote: string | null;
  culturalRiskBand: UttoronCulturalRiskBand;
  humanVerified: boolean;
  status: "pending" | "approved" | "rejected";
  wordCountWarning: boolean;
  listWarning: boolean;
  createdAt: string;
}

export interface UttoronButtonPreviewDTO {
  rating: RatingValue;
  label: string;
  intervalText: string;
  scheduledDays: number;
  scheduledSecs: number;
}

export interface UttoronCardDTO {
  id: string;
  seedCode: string | null;
  presetTier: UttoronPresetTier;
  cardCategory: UttoronCardCategory;
  subjectTrack: UttoronSubjectSlug;
  lectureCode: string;
  frontPrompt: string;
  backAnswer: string;
  optionAContrast: string | null;
  distinguishingHook: string | null;
  sourceRef: string | null;
  culturalRiskBand: UttoronCulturalRiskBand;
  tags: string[];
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
  createdLogDate: string;
}

export interface UttoronQueueItemDTO extends UttoronCardDTO {
  previews: Record<RatingValue, UttoronButtonPreviewDTO>;
}

export interface UttoronExamLogDTO {
  id: string;
  routineEventId: string | null;
  examDate: string;
  examTitle: string;
  examKind: string;
  totalQuestions: number;
  sureAttempted: number;
  sureCorrect: number;
  fiftyFiftyAttempted: number;
  fiftyFiftyCorrect: number;
  oneElimAttempted: number;
  oneElimCorrect: number;
  blindGuessAttempted: number;
  blindGuessCorrect: number;
  optionConfusionCount: number;
  unseenQuestionCount: number;
  sillyMisreadCount: number;
  confusionCardsCreated: number;
  netScore: number;
  reflectionNote: string | null;
}

export interface UttoronDailyLogDTO {
  logDate: string;
  dayMode: UttoronDayMode;
  activeLectureCode: string;
  reviewsCompleted: number;
  newCardsLearned: number;
  srsDurationSecs: number;
  preExamPracticeCount: number;
  confusionKhataAddedCount: number;
  stagingApprovedCount: number;
  stepFsrsDone: boolean;
  stepLecturePipelineDone: boolean;
  stepConfusionHarvestDone: boolean;
  dailyNote: string | null;
}

export interface UttoronStatsDTO {
  totalActiveCards: number;
  confusionCardsCount: number;
  coreCardsCount: number;
  matureCardsCount: number;
  leechCount: number;
  pendingStagingCount: number;
  averagePredictedRecall: number;
  trueRetentionPct: number | null;
  trueRetentionSampleSize: number;
  totalReviewsAllTime: number;
  lecturesCompletedCount: number;
  lecturesTotalCount: number;
  redTopicsCount: number;
  yellowTopicsCount: number;
  greenTopicsCount: number;
  foundationVideosThisWeek: number;
  totalFoundationVideosCleared: number;
  queueCounts: {
    learningDue: number;
    reviewDue: number;
    newAvailable: number;
    totalOverdueReviews: number;
    confusionDue: number;
  };
  subjectCounts: Record<
    string,
    {
      activeCards: number;
      confusionCards: number;
      budget: number;
      lecturesCompleted: number;
      lecturesTotal: number;
    }
  >;
  forecast14Days: Array<{
    dayOffset: number;
    dateIso: string;
    label: string;
    dueCount: number;
    dayWeight: number;
    examLabel: string | null;
  }>;
  evCalibration: {
    examsLogged: number;
    avgNetScore: number;
    sureAccuracyPct: number | null;
    fiftyFiftyAccuracyPct: number | null;
    fiftyFiftyEvPerQ: number | null;
    oneElimAccuracyPct: number | null;
    blindGuessAccuracyPct: number | null;
    totalOptionConfusions: number;
    totalUnseenQuestions: number;
    totalMisreads: number;
    overconfidenceAlert: boolean;
  };
}

export interface UttoronParsedRoutineRowDraft {
  seedKey: string;
  routinePart: string;
  eventDate: string;
  dayLabelBn: string;
  eventType: UttoronRoutineEventType;
  titleBn: string;
  titleEn: string;
  lectureCode: string | null;
  scopeLectureCodes: string[];
  startTimeDhaka: string;
  windowHours: number | null;
  ramadanShifted: boolean;
  mcqCount: number | null;
  writtenMarks: number | null;
  durationMin: number | null;
  loadWeightOverride: number | null;
}

export interface UttoronWorkspacePayload {
  todayLogical: string;
  todayStudyDay: number;
  campaign: UttoronCampaignInfo;
  preset: UttoronPresetDTO;
  dailyLog: UttoronDailyLogDTO;
  queue: UttoronQueueItemDTO[];
  activeCards: UttoronCardDTO[];
  stagingCards: UttoronStagingCardDTO[];
  leechCards: UttoronCardDTO[];
  lectureProgressMap: Record<string, UttoronLectureProgressDTO>;
  routineEvents: UttoronRoutineEventDTO[];
  examLogs: UttoronExamLogDTO[];
  stats: UttoronStatsDTO;
  canUndoToday: boolean;
}

export interface UttoronHubSummaryDTO {
  campaign: UttoronCampaignInfo;
  campaignStartDate: string;
  campaignMonthsTarget: number;
  dayMode: UttoronDayMode;
  effectiveRamadanMode: boolean;
  stepsDone: number;
  stepsTotal: number;
  dueCardsCount: number;
  confusionDueCount: number;
  totalCards: number;
  confusionCardsCount: number;
  pendingStagingCount: number;
  lecturesCompletedCount: number;
  lecturesTotalCount: number;
  totalFoundationVideosCleared: number;
  activeLectureCode: string;
  averagePredictedRecall: number;
  backlogRecoveryActive: boolean;
}
