/**
 * Whole-App 10-Month Smart Routine Governor (Module 08),
 * Countdown, Colorful Syllabus Bottle, Codeforces Activity Stats & Leech Cadence.
 *
 * Coordinates all 7 BCS modules (Vocab, Newspaper, Speaking, Math, Constitution,
 * Maps, Uttoron) with zero confusing jargon, unrestricted Foundation videos,
 * time-slotted daily checklists, and 1-click ~1-hour Easy Day mode.
 */

export interface LeechRepairParams {
  currentNeedsRepair: boolean;
  prevLapses: number;
  nextLapses: number;
  leechThreshold: number;
}

/**
 * Half-threshold leech recurrence cadence so repairing a leech gives the card
 * breathing room instead of re-flagging on every single subsequent lapse.
 * Uses ceil(threshold / 2):
 *   threshold=3 -> 3, 5, 7...; threshold=4 -> 4, 6, 8...; threshold=6 -> 6, 9, 12...
 */
export function computeNeedsLeechRepair({
  currentNeedsRepair,
  prevLapses,
  nextLapses,
  leechThreshold,
}: LeechRepairParams): boolean {
  if (currentNeedsRepair) return true;
  if (leechThreshold <= 0) return false;
  if (nextLapses <= prevLapses || nextLapses < leechThreshold) return false;
  const step = Math.max(1, Math.ceil(leechThreshold / 2));
  return (nextLapses - leechThreshold) % step === 0;
}

export type RoutineClockPreset =
  | "fajr_5am"
  | "early_bird"
  | "flexible_day"
  | "ramadan";

export interface ModuleProgressSnapshot {
  uttoron: {
    stepsDone: number;
    stepsTotal: number;
    lecturesCompleted: number;
    lecturesTotal: number;
    foundationCleared: number;
    totalCards: number;
  };
  vocab: {
    done: number;
    total: number;
    totalNotes: number;
  };
  newspaper: {
    done: number;
    total: number;
    editorialsRead: number;
  };
  speaking: {
    done: number;
    total: number;
    starStories: number;
    comfortRung: number;
  };
  math: {
    done: number;
    total: number;
    weeksCompleted: number;
  };
  constitution: {
    done: number;
    total: number;
    unitsDecoded: number;
  };
  maps: {
    done: number;
    total: number;
    sub30Maps: number;
    totalDraws: number;
  };
}

export interface SmartRoutineSlot {
  id: string;
  stepNumber: number;
  timeWindows: Record<RoutineClockPreset, string>;
  durationMins: number;
  moduleCode: string;
  colorHex: string;
  href: string;
  titleEn: string;
  titleBn: string;
  whenWhyEn: string;
  whenWhyBn: string;
  progressBadge: string;
  autoCompleted: boolean;
}

export interface CampaignCountdown {
  campaignStartDate: string;
  targetEndDateIso: string;
  campaignMonthsTarget: number;
  totalCampaignDays: number;
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  currentMonth: number;
  totalDaysLeft: number;
  monthsLeft: number;
  extraDaysLeft: number;
  weeksLeft: number;
  elapsedPct: number;
}

export interface SyllabusBottleLayer {
  id: string;
  labelEn: string;
  labelBn: string;
  colorHex: string;
  weightPct: number;
  modulePct: number;
  filledBottleContributionPct: number;
  metricText: string;
}

export interface OverallSyllabusBottle {
  completedPct: number;
  remainingPct: number;
  layers: SyllabusBottleLayer[];
}

export interface BcsDayActivityDTO {
  logDate: string;
  activeModules: string[];
  moduleCount: number;
  reviewsCount: number;
}

export interface BcsHeatmapStats {
  totalActiveDays: number;
  currentStreak: number;
  maxStreak: number;
  totalModuleSessions: number;
}

export interface BcsHeatmapPayload {
  todayLogical: string;
  gridStartDate: string;
  gridEndDate: string;
  daysMap: Record<string, BcsDayActivityDTO>;
  stats: BcsHeatmapStats;
}

export interface DailySynergyRule {
  id: string;
  badge: string;
  titleEn: string;
  titleBn: string;
  detailEn: string;
  detailBn: string;
  savedMins: number;
}

export interface DailySynergyInput {
  todayLogical: string;
  ramadanMode: boolean;
  activeLectureCode: string;
  dueCounts: {
    uttoron: number;
    vocab: number;
    constitution: number;
    math: number;
    speaking: number;
    maps: number;
  };
  moduleModes: {
    vocabNeverMissZero: boolean;
    newspaperMode: string;
    speakingMode: string;
    mathMode: string;
    constitutionMode: string;
    mapsMode: string;
    uttoronMode: string;
  };
  campaignStartDate?: string;
  campaignMonthsTarget?: number;
  moduleProgress?: ModuleProgressSnapshot;
}

export interface MonthJourneyGoalItem {
  id: string;
  labelEn: string;
  labelBn: string;
  colorHex: string;
  currentValue: number;
  targetValue: number;
  unitLabel: string;
  achieved: boolean;
}

export interface MonthJourneyMilestone {
  monthNumber: number;
  calendarLabel: string;
  status: "completed" | "current" | "upcoming";
  isCurrentMonth: boolean;
  pinColorHex: string;
  stageTitleEn: string;
  stageTitleBn: string;
  focusEn: string;
  focusBn: string;
  goals: MonthJourneyGoalItem[];
  achievedCount: number;
  totalGoalsCount: number;
  completionPct: number;
}

export interface DailySynergyPlan {
  todayLogical: string;
  isFriday: boolean;
  ramadanMode: boolean;
  activeLectureCode: string;
  naiveTotalMins: number;
  trackASustainableMins: number;
  trackBFullTimeMins: number;
  mvdTotalMins: number;
  minutesSavedBySynergy: number;
  isGlobalMvdActive: boolean;
  mvdActiveModulesCount: number;
  totalDueItemsCount: number;
  activeSynergyRules: DailySynergyRule[];
  circadianWindows: Array<{
    windowLabel: string;
    titleEn: string;
    titleBn: string;
    modules: string;
  }>;
  scheduleSlots: SmartRoutineSlot[];
  countdown: CampaignCountdown;
  overallBottle: OverallSyllabusBottle;
  journeyMilestones: MonthJourneyMilestone[];
}

const DEFAULT_MODULE_PROGRESS: ModuleProgressSnapshot = {
  uttoron: {
    stepsDone: 0,
    stepsTotal: 3,
    lecturesCompleted: 0,
    lecturesTotal: 155,
    foundationCleared: 0,
    totalCards: 0,
  },
  vocab: { done: 0, total: 3, totalNotes: 0 },
  newspaper: { done: 0, total: 3, editorialsRead: 0 },
  speaking: { done: 0, total: 4, starStories: 0, comfortRung: 1 },
  math: { done: 0, total: 4, weeksCompleted: 0 },
  constitution: { done: 0, total: 3, unitsDecoded: 0 },
  maps: { done: 0, total: 4, sub30Maps: 0, totalDraws: 0 },
};

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function addDaysIsoUtc(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function diffDaysIsoUtc(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

/**
 * Computes exact countdown runway (months left, days left, current month of 10)
 * against the user's BCS campaign start date.
 */
export function computeCampaignCountdown(
  campaignStartDate: string,
  todayLogical: string,
  campaignMonthsTarget = 10
): CampaignCountdown {
  const safeMonths = Math.max(1, Math.min(24, campaignMonthsTarget));
  const totalCampaignDays = safeMonths * 30;
  const targetEndDateIso = addDaysIsoUtc(
    campaignStartDate,
    totalCampaignDays - 1
  );
  const diff = diffDaysIsoUtc(campaignStartDate, todayLogical);

  if (diff < 0) {
    const daysUntilStart = Math.abs(diff);
    const totalDaysLeft = totalCampaignDays + daysUntilStart;
    return {
      campaignStartDate,
      targetEndDateIso,
      campaignMonthsTarget: safeMonths,
      totalCampaignDays,
      isPreCampaign: true,
      daysUntilStart,
      campaignDay: 0,
      currentMonth: 1,
      totalDaysLeft,
      monthsLeft: Math.floor(totalDaysLeft / 30),
      extraDaysLeft: totalDaysLeft % 30,
      weeksLeft: Math.ceil(totalDaysLeft / 7),
      elapsedPct: 0,
    };
  }

  const rawDay = diff + 1;
  const campaignDay = Math.min(totalCampaignDays, rawDay);
  const totalDaysLeft = Math.max(0, totalCampaignDays - rawDay);
  const currentMonth = Math.min(
    safeMonths,
    Math.floor((campaignDay - 1) / 30) + 1
  );

  return {
    campaignStartDate,
    targetEndDateIso,
    campaignMonthsTarget: safeMonths,
    totalCampaignDays,
    isPreCampaign: false,
    daysUntilStart: 0,
    campaignDay,
    currentMonth,
    totalDaysLeft,
    monthsLeft: Math.floor(totalDaysLeft / 30),
    extraDaysLeft: totalDaysLeft % 30,
    weeksLeft: Math.ceil(totalDaysLeft / 7),
    elapsedPct: Math.min(
      100,
      Math.max(0, Math.round((campaignDay / totalCampaignDays) * 100))
    ),
  };
}

/**
 * Computes colorful 7-module liquid fill percentages for the 10-Month Full BCS Bottle.
 */
export function computeOverallSyllabusBottle(
  progress: ModuleProgressSnapshot
): OverallSyllabusBottle {
  const uttLecRatio = clamp01(
    progress.uttoron.lecturesCompleted /
      Math.max(1, progress.uttoron.lecturesTotal || 155)
  );
  const uttCardRatio = clamp01(progress.uttoron.totalCards / 7269);
  const uttFoundRatio = clamp01(progress.uttoron.foundationCleared / 347);
  const uttoronRatio = clamp01(
    0.65 * uttLecRatio + 0.2 * uttCardRatio + 0.15 * uttFoundRatio
  );

  const mathRatio = clamp01(progress.math.weeksCompleted / 43);
  const constRatio = clamp01(progress.constitution.unitsDecoded / 150);
  const vocabRatio = clamp01(progress.vocab.totalNotes / 2100);
  const newsRatio = clamp01(progress.newspaper.editorialsRead / 257);
  const mapRatio = clamp01(
    0.5 * (progress.maps.sub30Maps / 7) +
      0.5 * (progress.maps.totalDraws / 2460)
  );
  const speakingRatio = clamp01(
    0.65 * (progress.speaking.starStories / 15) +
      0.35 * (Math.max(0, progress.speaking.comfortRung - 1) / 4)
  );

  const specs: Array<{
    id: string;
    labelEn: string;
    labelBn: string;
    colorHex: string;
    weightPct: number;
    ratio: number;
    metricText: string;
  }> = [
    {
      id: "uttoron",
      labelEn: "Uttoron Classes + Foundation",
      labelBn: "উত্তরণ ক্লাস + ফাউন্ডেশন",
      colorHex: "#10B981",
      weightPct: 30,
      ratio: uttoronRatio,
      metricText: `${progress.uttoron.lecturesCompleted}/${
        progress.uttoron.lecturesTotal || 155
      } cls · ${progress.uttoron.foundationCleared}/347 fnd`,
    },
    {
      id: "math",
      labelEn: "Math & Mental Ability",
      labelBn: "গণিত ও মানসিক দক্ষতা",
      colorHex: "#F59E0B",
      weightPct: 18,
      ratio: mathRatio,
      metricText: `${progress.math.weeksCompleted}/43 wks`,
    },
    {
      id: "constitution",
      labelEn: "BD Constitution",
      labelBn: "বাংলাদেশ সংবিধান",
      colorHex: "#8B5CF6",
      weightPct: 15,
      ratio: constRatio,
      metricText: `${progress.constitution.unitsDecoded}/150 units`,
    },
    {
      id: "vocab",
      labelEn: "Vocab Khata Bank",
      labelBn: "ভোকাবুলারি খাতা",
      colorHex: "#06B6D4",
      weightPct: 12,
      ratio: vocabRatio,
      metricText: `${progress.vocab.totalNotes}/2,100 words`,
    },
    {
      id: "newspaper",
      labelEn: "Newspaper & Writing",
      labelBn: "পত্রিকা ও অনুবাদ",
      colorHex: "#EC4899",
      weightPct: 12,
      ratio: newsRatio,
      metricText: `${progress.newspaper.editorialsRead}/257 ed.`,
    },
    {
      id: "maps",
      labelEn: "30s Rapid Maps",
      labelBn: "৩০-সেকেন্ড ম্যাপ",
      colorHex: "#3B82F6",
      weightPct: 7,
      ratio: mapRatio,
      metricText: `${progress.maps.sub30Maps}/7 sub-30s · ${progress.maps.totalDraws} draws`,
    },
    {
      id: "speaking",
      labelEn: "English Speaking & Viva",
      labelBn: "ইংরেজি বলা ও ভাইভা",
      colorHex: "#F97316",
      weightPct: 6,
      ratio: speakingRatio,
      metricText: `${progress.speaking.starStories}/15 STAR · R${progress.speaking.comfortRung}`,
    },
  ];

  const layers: SyllabusBottleLayer[] = specs.map((s) => {
    const modulePct = Math.round(s.ratio * 100);
    const contribution = Math.round(s.ratio * s.weightPct * 10) / 10;
    return {
      id: s.id,
      labelEn: s.labelEn,
      labelBn: s.labelBn,
      colorHex: s.colorHex,
      weightPct: s.weightPct,
      modulePct,
      filledBottleContributionPct: contribution,
      metricText: s.metricText,
    };
  });

  const rawTotal = layers.reduce(
    (sum, l) => sum + l.filledBottleContributionPct,
    0
  );
  const completedPct = Math.min(100, Math.round(rawTotal * 10) / 10);
  const remainingPct = Math.max(
    0,
    Math.round((100 - completedPct) * 10) / 10
  );

  return {
    completedPct,
    remainingPct,
    layers,
  };
}

/**
 * Maps a day's active module count (0..7) to Codeforces heatmap intensity levels 0..4.
 */
export function getBcsHeatmapLevel(moduleCount: number): 0 | 1 | 2 | 3 | 4 {
  if (moduleCount <= 0) return 0;
  if (moduleCount === 1) return 1;
  if (moduleCount <= 3) return 2;
  if (moduleCount <= 5) return 3;
  return 4;
}

/**
 * Computes Codeforces-style activity stats (Active Days, Current Streak, Max Streak).
 */
export function computeBcsHeatmapStats(
  daysMap: Record<string, BcsDayActivityDTO>,
  todayLogical: string
): BcsHeatmapStats {
  const activeDates = Object.keys(daysMap)
    .filter((d) => d <= todayLogical && (daysMap[d]?.moduleCount ?? 0) > 0)
    .sort();

  const totalActiveDays = activeDates.length;
  const totalModuleSessions = activeDates.reduce(
    (sum, d) => sum + (daysMap[d]?.moduleCount ?? 0),
    0
  );

  // Max consecutive active days
  let maxStreak = 0;
  let running = 0;
  let prevDate: string | null = null;
  for (const dt of activeDates) {
    if (prevDate && diffDaysIsoUtc(prevDate, dt) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > maxStreak) maxStreak = running;
    prevDate = dt;
  }

  // Current streak (keeps alive if studied today OR yesterday)
  let currentStreak = 0;
  const yesterday = addDaysIsoUtc(todayLogical, -1);
  let cursor =
    (daysMap[todayLogical]?.moduleCount ?? 0) > 0
      ? todayLogical
      : (daysMap[yesterday]?.moduleCount ?? 0) > 0
      ? yesterday
      : null;

  while (cursor && (daysMap[cursor]?.moduleCount ?? 0) > 0) {
    currentStreak += 1;
    cursor = addDaysIsoUtc(cursor, -1);
  }

  return {
    totalActiveDays,
    currentStreak,
    maxStreak,
    totalModuleSessions,
  };
}

/**
 * Computes today's realistic de-duplicated study budget across all 7 BCS modules,
 * time-slotted Smart Routine checklist, countdown, and 7-module progress bottle.
 */
export function computeDailySynergyPlan(
  input: DailySynergyInput
): DailySynergyPlan {
  const [y, m, d] = input.todayLogical.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const isFriday = dow === 5;
  const code = input.activeLectureCode.toUpperCase();
  const progress = input.moduleProgress ?? DEFAULT_MODULE_PROGRESS;

  const isMathUttoron = code.startsWith("MATH-") || code.startsWith("MA-");
  const isBdaUttoron = code.startsWith("BDA-");
  const isEngUttoron = code.startsWith("ELNG-") || code.startsWith("ELIT-");
  const isIntlGeoUttoron =
    code.startsWith("INTA-") ||
    code.startsWith("GEO-") ||
    code.startsWith("WR-IA");

  // Baseline uncoordinated daily sum
  const naiveTotalMins = isFriday ? 645 : 505;
  let savedMins = 0;
  const rules: DailySynergyRule[] = [];

  // 1. Subject overlap de-duplication keyed off Uttoron's active lecture
  if (isMathUttoron) {
    const mathTrim = isFriday ? 60 : 30;
    savedMins += mathTrim;
    rules.push({
      id: "math_ma_overlap",
      badge: `${code} ↔ MATH SHORTCUT`,
      titleEn: `Uttoron ${code} covers today's new Math concept — cut standalone Math in half`,
      titleBn: `আজ উত্তরণে ${code} ক্লাস আছে, তাই সকালে শুধু ৩০ মি. ফর্মুলা ও ভুল ঝালাই করুন`,
      detailEn: isFriday
        ? `Trim standalone Friday Math mock by ${mathTrim}m today — focus on 10m Fluency + 30m K/C/S/T Error Review + 1 timed set.`
        : `Do only 30m quick Math in the morning (10m Speed Drills + 20m Mistake Revision) and let tonight's ${code} be your main Math lesson.`,
      detailBn: isFriday
        ? `আজ শুক্রবারের গণিত থেকে ${mathTrim} মিনিট কমিয়ে শুধু ফর্মুলা ও ভুল প্রশ্ন রিভিশন করুন।`
        : `সকালে ৬০ মিনিটের বদলে মাত্র ৩০ মি. গণিত করুন; রাতের ${code} ক্লাসই আজকের মূল পড়া।`,
      savedMins: mathTrim,
    });
  } else if (isBdaUttoron) {
    savedMins += 25;
    rules.push({
      id: "bda_const_overlap",
      badge: `${code} ↔ CONSTITUTION SAVER`,
      titleEn: `Uttoron ${code} overlaps Bangladesh Affairs / Constitution`,
      titleBn: `উত্তরণের ${code} আজকের সংবিধান পড়ার সাথে মিলে গেছে (২৫ মি. সাশ্রয়)`,
      detailEn:
        "Save 25m today: just clear your quick Constitution flashcards + 5 cold MCQs instead of starting a heavy new chapter.",
      detailBn:
        "আজ সংবিধানে ভারী নতুন অধ্যায় না ধরে শুধু FSRS রিভিশন কার্ড ও ৫টি MCQ শেষ করুন — ২৫ মিনিট বাঁচবে।",
      savedMins: 25,
    });
  } else if (isEngUttoron) {
    savedMins += 40;
    rules.push({
      id: "eng_vocab_news_synergy",
      badge: `${code} ↔ ENGLISH MERGE`,
      titleEn: `Take today's 8 Vocab words straight from ${code} & read 1 editorial only`,
      titleBn: `আলাদা শব্দ না খুঁজে ${code}-এর হোমওয়ার্ক থেকেই ৮টি Vocab নিন`,
      detailEn:
        "Harvest today's Vocab words directly from your Uttoron English homework (+20m saved) and stick to 1 English editorial in Newspaper (+20m saved).",
      detailBn:
        "উত্তরণের ইংরেজি ক্লাস থেকেই আজকের Vocab শব্দ নিন এবং পত্রিকায় শুধু ১টি ইংরেজি এডিটোরিয়াল পড়ুন (৪০ মি. সাশ্রয়)।",
      savedMins: 40,
    });
  } else if (isIntlGeoUttoron) {
    savedMins += 20;
    rules.push({
      id: "intl_geo_maps_speaking",
      badge: `${code} ↔ MAPS & SPEAKING MERGE`,
      titleEn: `Use ${code}'s topic for both today's Map Sketch & English Speaking`,
      titleBn: `আজকের ${code} টপিকই ম্যাপ আঁকা ও ইংরেজি বলায় ব্যবহার করুন`,
      detailEn:
        "Sketch the region for today's International/Geography lecture and speak 2 minutes about it in Speaking — zero extra topic hunting (+20m saved).",
      detailBn:
        "আজকের আন্তর্জাতিক/ভূগোল লেকচারের অঞ্চলটাই ম্যাপে আঁকুন ও ইংরেজিতে বলুন — আলাদা টপিক খুঁজতে হবে না।",
      savedMins: 20,
    });
  }

  // 2. Newspaper <-> Speaking reuse (always active on weekdays)
  if (!isFriday) {
    savedMins += 35;
    rules.push({
      id: "news_speaking_clil",
      badge: "NEWSPAPER → SPEAKING SHORTCUT",
      titleEn: "Reuse today's Newspaper editorial directly for 25m English Speaking",
      titleBn: "পত্রিকায় যা পড়েছেন, সেটিই সরাসরি ২৫ মিনিটের স্পিকিংয়ে বলুন",
      detailEn:
        "Never waste time picking a second speaking topic: explain today's Newspaper editorial aloud right after reading it, keeping Newspaper inside 60m.",
      detailBn:
        "স্পিকিংয়ের জন্য আলাদা টপিক না খুঁজে পত্রিকার আজকের এডিটোরিয়ালটিই নিজের ভাষায় বলুন — সময় ও এনার্জি দুটোই বাঁচবে।",
      savedMins: 35,
    });
  }

  // 3. Morning Memory First + Unrestricted Foundation Videos (or Friday Exam Day)
  if (isFriday) {
    savedMins += 135;
    rules.push({
      id: "friday_consolidation_shield",
      badge: "FRIDAY MOCK & CLEANUP DAY",
      titleEn: "No New Newspaper · No New Flashcards · Focus on Mocks & Mistakes",
      titleBn: "শুক্রবার: নতুন পড়া/নতুন কার্ড বন্ধ — শুধু মক টেস্ট ও ভুল সংশোধন",
      detailEn:
        "Fridays drop heavy daily reading and cut flashcard review in half so you have a calm 3-hour window for Math mock & weekly mistake repair.",
      detailBn:
        "শুক্রবার নতুন পত্রিকা ও নতুন কার্ড স্থগিত থাকে; অর্ধেক রিভিশন করে ৩ ঘণ্টা গণিত মক ও সাপ্তাহিক ভুল ঠিক করুন।",
      savedMins: 135,
    });
  } else {
    savedMins += 45;
    rules.push({
      id: "morning_fsrs_and_free_foundation",
      badge: "MORNING MEMORY + FREE FOUNDATION",
      titleEn:
        "Finish due flashcards in the morning & watch Foundation videos anytime you need",
      titleBn:
        "সকালে রিভিশন কার্ড শেষ করুন — আর প্রয়োজনমতো যেকোনো ফাউন্ডেশন ভিডিও দেখুন",
      detailEn:
        "Clearing due flashcards first thing in the morning doubles recall speed. There is NO limit on Foundation videos — watch whenever you want clarity!",
      detailBn:
        "সকালে ফ্রেশ মাথায় রিভিশন কার্ড শেষ করলে মনে থাকে বেশি। ফাউন্ডেশন ভিডিওর কোনো সাপ্তাহিক সীমা নেই — দরকার হলেই দেখুন!",
      savedMins: 45,
    });
  }

  // 4. Ramadan Routine Guidance
  if (input.ramadanMode) {
    rules.push({
      id: "ramadan_circadian_split",
      badge: "RAMADAN ROUTINE ACTIVE",
      titleEn: "Fresh Morning Math/Revision · 2:30 PM Uttoron · Night Reading/Speaking",
      titleBn: "রমজান রুটিন: সকালে গণিত ও রিভিশন · ২:৩০ ক্লাস · ইফতারের পর পত্রিকা/বলা",
      detailEn:
        "Keep heavy Math & due flashcards in the cool morning window, rest briefly before 2:30 PM Uttoron class, and finish Newspaper + Speaking + Maps after Iftar.",
      detailBn:
        "সকালে গণিত ও FSRS রিভিশন সেরে দুপুর ২:৩০-এ উত্তরণ ক্লাস করুন; ইফতার/তারাবির পর পত্রিকা, স্পিকিং ও ম্যাপ শেষ করুন।",
      savedMins: 0,
    });
  }

  const mvdChecks = [
    input.moduleModes.vocabNeverMissZero,
    input.moduleModes.newspaperMode === "zero_day_10m" ||
      input.moduleModes.newspaperMode === "zero_day_15m",
    input.moduleModes.speakingMode === "mvd_5m",
    input.moduleModes.mathMode === "emergency_15m",
    input.moduleModes.constitutionMode === "mvd_12m",
    input.moduleModes.mapsMode === "emergency_5m",
    input.moduleModes.uttoronMode === "emergency_due_only",
  ];
  const mvdActiveModulesCount = mvdChecks.filter(Boolean).length;
  const isGlobalMvdActive =
    input.moduleModes.vocabNeverMissZero && mvdActiveModulesCount >= 5;

  const trackASustainableMins = Math.max(
    240,
    naiveTotalMins - savedMins - (input.ramadanMode ? 35 : 0)
  );
  const trackBFullTimeMins = Math.min(
    naiveTotalMins,
    trackASustainableMins + 115
  );
  const mvdTotalMins = 67;

  const totalDueItemsCount =
    input.dueCounts.uttoron +
    input.dueCounts.vocab +
    input.dueCounts.constitution +
    input.dueCounts.math +
    input.dueCounts.speaking +
    input.dueCounts.maps;

  const circadianWindows = input.ramadanMode
    ? [
        {
          windowLabel: "06:00–09:00 AM",
          titleEn: "Morning Peak (Flashcards + Math)",
          titleBn: "ফজর পর সতেজ সময় (কার্ড রিভিশন + গণিত)",
          modules: "Uttoron Due + Vocab + Constitution + Math",
        },
        {
          windowLabel: "02:30–05:00 PM",
          titleEn: "Afternoon Rest → Uttoron Class",
          titleBn: "বিশ্রাম → দুপুর ২:৩০ উত্তরণ ক্লাস",
          modules: `Uttoron Lecture (${code}) + Foundation Videos as needed`,
        },
        {
          windowLabel: "08:30–10:15 PM",
          titleEn: "After Iftar / Taraweeh Skill Practice",
          titleBn: "ইফতার/তারাবির পর পত্রিকা, স্পিকিং ও ম্যাপ",
          modules: "Newspaper + Viva Speaking + 15m Rapid Maps",
        },
      ]
    : [
        {
          windowLabel: "Morning (Start Strong)",
          titleEn: "Due Flashcards + Math + Vocab Notes",
          titleBn: "সকালে রিভিশন কার্ড + গণিত + ভোকাবুলারি",
          modules: "Uttoron/Vocab Due + Math & MA + 4 Sentences",
        },
        {
          windowLabel: "Midday / Afternoon",
          titleEn: "Newspaper, Speaking, Constitution & Maps",
          titleBn: "দুপুর ও বিকালে পত্রিকা, বলা, সংবিধান ও ম্যাপ",
          modules: "Top-2 Editorials + 25m Viva + Constitution + 15m Maps",
        },
        {
          windowLabel: "Evening / Night",
          titleEn: `Uttoron Class (${code}) + Any Foundation Video`,
          titleBn: `সন্ধ্যায় উত্তরণ ক্লাস (${code}) ও কনফিউশন খাতা`,
          modules: "Live/Recorded Class + Foundation Clarity + Daily Exam",
        },
      ];

  // Time-slotted interactive daily checklist
  let scheduleSlots: SmartRoutineSlot[];

  if (isGlobalMvdActive) {
    scheduleSlots = [
      {
        id: "mvd_uttoron",
        stepNumber: 1,
        timeWindows: {
          fajr_5am: "05:00 AM (20m)",
          early_bird: "Anytime (20m)",
          flexible_day: "Anytime (20m)",
          ramadan: "Morning (20m)",
        },
        durationMins: 20,
        moduleCode: "Uttoron Revision",
        colorHex: "#10B981",
        href: "/bcs/uttoron",
        titleEn: "Clear due Uttoron flashcards only (0 new cards today)",
        titleBn: "আজ শুধু উত্তরণের বাকি রিভিশন কার্ডগুলো শেষ করুন (নতুন কার্ড ০টি)",
        whenWhyEn: `${input.dueCounts.uttoron} due cards — protects yesterday's memory in 20 minutes.`,
        whenWhyBn: `${input.dueCounts.uttoron}টি বাকি কার্ড — মাত্র ২০ মিনিটে আগের পড়া ধরে রাখবে।`,
        progressBadge: `${progress.uttoron.stepsDone}/${progress.uttoron.stepsTotal} done • ${input.dueCounts.uttoron} due`,
        autoCompleted:
          input.dueCounts.uttoron === 0 && progress.uttoron.stepsDone >= 1,
      },
      {
        id: "mvd_vocab_const",
        stepNumber: 2,
        timeWindows: {
          fajr_5am: "05:25 AM (22m)",
          early_bird: "Next (22m)",
          flexible_day: "Next (22m)",
          ramadan: "Morning (22m)",
        },
        durationMins: 22,
        moduleCode: "Vocab + Constitution",
        colorHex: "#06B6D4",
        href: "/bcs/vocab",
        titleEn: "Quick Vocab (10m) & Constitution (12m) due flashcards",
        titleBn: "ভোকাবুলারি (১০ মি.) ও সংবিধান (১২ মি.) শুধু ডিউ রিভিশন",
        whenWhyEn: `${input.dueCounts.vocab} Vocab + ${input.dueCounts.constitution} Const due — zero new lessons.`,
        whenWhyBn: `${input.dueCounts.vocab}টি Vocab + ${input.dueCounts.constitution}টি সংবিধান কার্ড।`,
        progressBadge: `Vocab ${progress.vocab.done}/${progress.vocab.total} · Const ${progress.constitution.done}/${progress.constitution.total}`,
        autoCompleted:
          input.dueCounts.vocab === 0 &&
          input.dueCounts.constitution === 0 &&
          (progress.vocab.done >= 1 || progress.constitution.done >= 1),
      },
      {
        id: "mvd_math",
        stepNumber: 3,
        timeWindows: {
          fajr_5am: "Midday (15m)",
          early_bird: "Midday (15m)",
          flexible_day: "Midday (15m)",
          ramadan: "Afternoon (15m)",
        },
        durationMins: 15,
        moduleCode: "Math Quick Floor",
        colorHex: "#F59E0B",
        href: "/bcs/math",
        titleEn: "10m formula glance + 5 easy quick Math MCQs",
        titleBn: "১০ মিনিট সূত্র দেখা + মাত্র ৫টি সহজ গণিত MCQ",
        whenWhyEn: "Keeps your Math streak alive without heavy brain strain.",
        whenWhyBn: "বেশি চাপ ছাড়াই গণিতের ধারাবাহিকতা বজায় রাখবে।",
        progressBadge: `${progress.math.done}/${progress.math.total} blocks`,
        autoCompleted:
          progress.math.total > 0 &&
          progress.math.done >= progress.math.total,
      },
      {
        id: "mvd_maps",
        stepNumber: 4,
        timeWindows: {
          fajr_5am: "Afternoon (5m)",
          early_bird: "Afternoon (5m)",
          flexible_day: "Afternoon (5m)",
          ramadan: "Evening (5m)",
        },
        durationMins: 5,
        moduleCode: "1 Quick Map",
        colorHex: "#3B82F6",
        href: "/bcs/maps",
        titleEn: "Draw just 1 rapid 30-second Bangladesh/World map",
        titleBn: "মাত্র ১টি ম্যাপ দ্রুত ৩০ সেকেন্ডে এঁকে নিন",
        whenWhyEn: "5 minutes keeps hand muscle memory fresh.",
        whenWhyBn: "মাত্র ৫ মিনিটেই হাতের ম্যাপ আঁকার অভ্যাস টিকে থাকবে।",
        progressBadge: `${progress.maps.done}/${progress.maps.total} blocks`,
        autoCompleted: progress.maps.done >= 1,
      },
      {
        id: "mvd_speaking_news",
        stepNumber: 5,
        timeWindows: {
          fajr_5am: "Night (5m)",
          early_bird: "Night (5m)",
          flexible_day: "Night (5m)",
          ramadan: "After Iftar (5m)",
        },
        durationMins: 5,
        moduleCode: "News + Speaking 5m",
        colorHex: "#EC4899",
        href: "/bcs/speaking",
        titleEn: "Read 1 headline aloud & fix 1 past speaking slip",
        titleBn: "মাত্র ১টি হেডলাইন জোরে পড়ুন ও ১টি পুরোনো স্পিকিং ভুল শুধরে নিন",
        whenWhyEn: "Done for today! Zero guilt, streak 100% protected.",
        whenWhyBn: "আজকের সহজ মোড শেষ! কোনো গিল্ট ছাড়াই স্ট্রিক সুরক্ষিত।",
        progressBadge: `News ${progress.newspaper.done} · Viva ${progress.speaking.done}`,
        autoCompleted:
          progress.speaking.done >= 1 || progress.newspaper.done >= 1,
      },
    ];
  } else if (isFriday) {
    const friMathMins = isMathUttoron ? 120 : 180;
    scheduleSlots = [
      {
        id: "fri_morning_srs",
        stepNumber: 1,
        timeWindows: {
          fajr_5am: "05:00–05:45 AM",
          early_bird: "06:30–07:15 AM",
          flexible_day: "08:00–08:45 AM",
          ramadan: "06:00–06:45 AM",
        },
        durationMins: 45,
        moduleCode: "Light Half-Revision",
        colorHex: "#10B981",
        href: "/bcs/uttoron",
        titleEn: "Clear due flashcards only (0 new cards — light Friday load)",
        titleBn: "সকালে শুধু পুরোনো কার্ড রিভিশন (শুক্রবার নতুন কার্ড নেবেন না)",
        whenWhyEn:
          "Fridays give you a lighter half-weight review day so you stay energized for the Math mock.",
        whenWhyBn:
          "শুক্রবার হালকা রিভিশন রেখে ৩ ঘণ্টার গণিত মক পরীক্ষার জন্য এনার্জি বাঁচান।",
        progressBadge: `${input.dueCounts.uttoron} Utt · ${input.dueCounts.vocab} Voc due`,
        autoCompleted:
          input.dueCounts.uttoron === 0 && input.dueCounts.vocab === 0,
      },
      {
        id: "fri_math_mock",
        stepNumber: 2,
        timeWindows: {
          fajr_5am: "06:00–09:00 AM",
          early_bird: "07:30–10:30 AM",
          flexible_day: "09:00–12:00 PM",
          ramadan: "07:00–10:00 AM",
        },
        durationMins: friMathMins,
        moduleCode: "Friday Math Mock",
        colorHex: "#F59E0B",
        href: "/bcs/math",
        titleEn: isMathUttoron
          ? `Friday 2h Math Mock + Mistake Purge (shortened for ${code})`
          : "Friday 3-Hour Timed Math & Mental Ability Mock + Error Autopsy",
        titleBn: isMathUttoron
          ? `শুক্রবার ২ ঘণ্টা গণিত মক + ভুল বিশ্লেষণ (${code}-এর জন্য ১ ঘ. কম)`
          : "শুক্রবার ৩ ঘণ্টার টাইমড গণিত ও মানসিক দক্ষতা মক + ভুল সংশোধন",
        whenWhyEn:
          "Friday is your big weekly Math speed test (strictly no calculator).",
        whenWhyBn:
          "সপ্তাহের আসল স্পিড ও একুরেসি যাচাইয়ের দিন (ক্যালকুলেটর ছাড়া)।",
        progressBadge: `${progress.math.done}/${progress.math.total} blocks`,
        autoCompleted:
          progress.math.total > 0 &&
          progress.math.done >= progress.math.total,
      },
      {
        id: "fri_writing_sim",
        stepNumber: 3,
        timeWindows: {
          fajr_5am: "09:30–10:30 AM",
          early_bird: "11:00–12:00 PM",
          flexible_day: "02:30–03:30 PM",
          ramadan: "10:15–11:15 AM",
        },
        durationMins: 60,
        moduleCode: "Zero-AI Writing",
        colorHex: "#EC4899",
        href: "/bcs/newspaper",
        titleEn: "Timed handwritten writing & 10-Tab Khata check (No new PDF!)",
        titleBn: "নতুন পত্রিকা না পড়ে হাতে লিখে টাইমড প্র্যাকটিস ও খাতা রিভিশন",
        whenWhyEn:
          "Build real exam stamina without AI assistance on Fridays.",
        whenWhyBn: "AI ছাড়া পরীক্ষার হলের মতো ফ্রি-হ্যান্ড লেখার দক্ষতা তৈরি করুন।",
        progressBadge: `${progress.newspaper.done}/${progress.newspaper.total} blocks`,
        autoCompleted:
          progress.newspaper.total > 0 &&
          progress.newspaper.done >= progress.newspaper.total,
      },
      {
        id: "fri_const_matrix",
        stepNumber: 4,
        timeWindows: {
          fajr_5am: "03:30–04:15 PM",
          early_bird: "04:00–04:45 PM",
          flexible_day: "04:30–05:15 PM",
          ramadan: "04:00–04:45 PM",
        },
        durationMins: 45,
        moduleCode: "Constitution Synthesis",
        colorHex: "#8B5CF6",
        href: "/bcs/constitution",
        titleEn: "Rebuild weekly Constitution comparison table from memory",
        titleBn: "মুখস্থ থেকে সাপ্তাহিক সংবিধান তুলনা ছক লিখুন ও রিভিউ করুন",
        whenWhyEn: `${input.dueCounts.constitution} due Constitution cards today.`,
        whenWhyBn: `আজ ${input.dueCounts.constitution}টি সংবিধান কার্ড বাকি আছে।`,
        progressBadge: `${progress.constitution.done}/${progress.constitution.total} blocks`,
        autoCompleted:
          progress.constitution.total > 0 &&
          progress.constitution.done >= progress.constitution.total,
      },
      {
        id: "fri_viva_maps",
        stepNumber: 5,
        timeWindows: {
          fajr_5am: "04:20–05:00 PM",
          early_bird: "04:50–05:30 PM",
          flexible_day: "05:20–06:00 PM",
          ramadan: "08:30–09:10 PM",
        },
        durationMins: 40,
        moduleCode: "Audio Lab + Map Test",
        colorHex: "#3B82F6",
        href: "/bcs/speaking",
        titleEn: "25m Voice recording check + 15m multi-map speed test",
        titleBn: "২৫ মি. নিজের ভয়েস রেকর্ডিং শোনা + ১৫ মি. একাধিক ম্যাপ টেস্ট",
        whenWhyEn: "Spot pronunciation slips and sharpen ≤30s map speed.",
        whenWhyBn: "কথার জড়তা ও ম্যাপ আঁকার গতি একসাথে যাচাই করুন।",
        progressBadge: `Viva ${progress.speaking.done}/${progress.speaking.total} · Map ${progress.maps.done}/${progress.maps.total}`,
        autoCompleted:
          progress.speaking.done >= 2 && progress.maps.done >= 2,
      },
      {
        id: "fri_uttoron_autopsy",
        stepNumber: 6,
        timeWindows: {
          fajr_5am: "07:30–09:00 PM",
          early_bird: "07:30–09:00 PM",
          flexible_day: "07:30–09:00 PM",
          ramadan: "09:15–10:45 PM",
        },
        durationMins: 90,
        moduleCode: "Uttoron Exam Review",
        colorHex: "#10B981",
        href: "/bcs/uttoron",
        titleEn: "Weekly Exam mistake cleanup + Confusion Khata + Foundation videos",
        titleBn: "সাপ্তাহিক পরীক্ষার ভুল সংশোধন + কনফিউশন খাতা + প্রয়োজনীয় ফাউন্ডেশন",
        whenWhyEn:
          "Fix the weak concepts you noticed this week using Foundation classes as needed.",
        whenWhyBn:
          "সপ্তাহের দুর্বল টপিকগুলোতে প্রয়োজনমতো ফাউন্ডেশন ক্লাস দেখে ঝালাই করে নিন।",
        progressBadge: `${progress.uttoron.stepsDone}/${progress.uttoron.stepsTotal} steps`,
        autoCompleted: progress.uttoron.stepsDone >= 2,
      },
    ];
  } else {
    // Standard Weekday (Sat-Thu): 8 logical Morning -> Night slots
    const mathMins = isMathUttoron ? 30 : 60;
    const newsMins = isEngUttoron ? 45 : 60;
    const constMins = isBdaUttoron ? 20 : 45;

    scheduleSlots = [
      {
        id: "slot_morning_srs",
        stepNumber: 1,
        timeWindows: {
          fajr_5am: "05:00–05:55 AM",
          early_bird: "06:00–06:55 AM",
          flexible_day: "08:00–08:55 AM",
          ramadan: "05:50–06:45 AM",
        },
        durationMins: 55,
        moduleCode: "Morning Flashcards",
        colorHex: "#10B981",
        href: "/bcs/uttoron",
        titleEn: `Clear due flashcards first (${input.dueCounts.uttoron} Uttoron + ${input.dueCounts.vocab} Vocab)`,
        titleBn: `সকালে সবার আগে ডিউ কার্ড রিভিশন (${input.dueCounts.uttoron} উত্তরণ + ${input.dueCounts.vocab} Vocab)`,
        whenWhyEn:
          "Do flashcards before heavy reading when your brain is fresh — takes ~55m.",
        whenWhyBn:
          "নতুন পড়ার আগে ফ্রেশ মাথায় রিভিশন শেষ করলে মনে থাকে সবচেয়ে বেশি।",
        progressBadge: `${input.dueCounts.uttoron + input.dueCounts.vocab} due now`,
        autoCompleted:
          input.dueCounts.uttoron === 0 &&
          progress.uttoron.stepsDone >= 1 &&
          progress.vocab.done >= 1,
      },
      {
        id: "slot_math",
        stepNumber: 2,
        timeWindows: {
          fajr_5am: isMathUttoron ? "06:05–06:35 AM" : "06:05–07:05 AM",
          early_bird: isMathUttoron ? "07:05–07:35 AM" : "07:05–08:05 AM",
          flexible_day: isMathUttoron ? "09:05–09:35 AM" : "09:05–10:05 AM",
          ramadan: isMathUttoron ? "06:55–07:25 AM" : "06:55–07:55 AM",
        },
        durationMins: mathMins,
        moduleCode: isMathUttoron ? `Math (${code} Lite)` : "Math & MA",
        colorHex: "#F59E0B",
        href: "/bcs/math",
        titleEn: isMathUttoron
          ? `30m Quick Math Drills + Mistake Review (Shortened — ${code} tonight!)`
          : "60m Math & Mental Ability: Speed Drills + Worked Example + Timed Set",
        titleBn: isMathUttoron
          ? `৩০ মি. দ্রুত গণিত প্র্যাকটিস ও ভুল রিভিশন (আজ ${code} ক্লাস আছে, তাই সময় অর্ধেক!)`
          : "৬০ মি. গণিত ও মানসিক দক্ষতা: স্পিড ড্রিল + NCTB + টাইমড প্র্যাকটিস",
        whenWhyEn:
          "Best done in the morning with zero calculator before mental fatigue sets in.",
        whenWhyBn:
          "সকালে ক্যালকুলেটর ছাড়া গণিত করলে পরীক্ষা হলের গতি তৈরি হয়।",
        progressBadge: `${progress.math.done}/${progress.math.total} blocks`,
        autoCompleted:
          progress.math.total > 0 &&
          progress.math.done >= progress.math.total,
      },
      {
        id: "slot_vocab_sentences",
        stepNumber: 3,
        timeWindows: {
          fajr_5am: "07:30–08:00 AM",
          early_bird: "08:30–09:00 AM",
          flexible_day: "10:15–10:45 AM",
          ramadan: "08:05–08:35 AM",
        },
        durationMins: 30,
        moduleCode: "Vocab & Sentences",
        colorHex: "#06B6D4",
        href: "/bcs/vocab",
        titleEn: isEngUttoron
          ? `Add 8 words from ${code} homework + write 4 Bangladesh sentences`
          : "Add today's 8 Khata words + write 4 original Bangladesh sentences",
        titleBn: isEngUttoron
          ? `${code}-এর হোমওয়ার্ক থেকে ৮টি শব্দ যোগ করুন ও ৪টি বাক্য লিখুন`
          : "আজকের ৮টি নতুন শব্দ খাতায় তুলুন ও ৪টি বাংলাদেশ-প্রাসঙ্গিক বাক্য লিখুন",
        whenWhyEn:
          "Active sentence writing turns passive vocabulary into BCS Written marks.",
        whenWhyBn:
          "নিজে বাক্য লিখলে তবেই প্রিলি ও লিখিত পরীক্ষায় শব্দগুলো কাজে লাগবে।",
        progressBadge: `${progress.vocab.done}/${progress.vocab.total} strands`,
        autoCompleted:
          progress.vocab.total > 0 &&
          progress.vocab.done >= progress.vocab.total,
      },
      {
        id: "slot_newspaper",
        stepNumber: 4,
        timeWindows: {
          fajr_5am: isEngUttoron ? "08:15–09:00 AM" : "08:15–09:15 AM",
          early_bird: "09:15–10:15 AM",
          flexible_day: "02:00–03:00 PM",
          ramadan: "08:30–09:30 PM",
        },
        durationMins: newsMins,
        moduleCode: "Newspaper & Transl.",
        colorHex: "#EC4899",
        href: "/bcs/newspaper",
        titleEn: isEngUttoron
          ? "Read 1 English Editorial + Short B↔E Translation (45m English-class trim)"
          : "Read Top-2 Editorials + Handwritten B↔E Translation & 15m Freehand Draft",
        titleBn: isEngUttoron
          ? `আজ ইংরেজি ক্লাস (${code}) থাকায় শুধু ১টি এডিটোরিয়াল ও অনুবাদ করুন (৪৫ মি.)`
          : "গুরুত্বপূর্ণ ২টি এডিটোরিয়াল পড়া + হাতে অনুবাদ ও ১৫ মি. ফ্রি-হ্যান্ড লেখা",
        whenWhyEn:
          "Pick just 1 topic carefully — you will speak about this exact same article next!",
        whenWhyBn:
          "মনোযোগ দিয়ে পড়ুন — এর পরের ধাপেই ঠিক এই টপিকে ইংরেজিতে কথা বলবেন!",
        progressBadge: `${progress.newspaper.done}/${progress.newspaper.total} blocks`,
        autoCompleted:
          progress.newspaper.total > 0 &&
          progress.newspaper.done >= progress.newspaper.total,
      },
      {
        id: "slot_speaking",
        stepNumber: 5,
        timeWindows: {
          fajr_5am: "09:20–09:45 AM",
          early_bird: "10:20–10:45 AM",
          flexible_day: "03:05–03:30 PM",
          ramadan: "09:35–10:00 PM",
        },
        durationMins: 25,
        moduleCode: "English Viva (25m)",
        colorHex: "#F97316",
        href: "/bcs/speaking",
        titleEn: isIntlGeoUttoron
          ? `Speak 25m on Newspaper / ${code} topic (Gemini Live + 3x Repair)`
          : "25m English Speaking using today's Newspaper editorial (0 extra prep!)",
        titleBn: isIntlGeoUttoron
          ? `পত্রিকা বা আজকের ${code} টপিকেই ২৫ মি. ইংরেজি বলা প্র্যাকটিস`
          : "পত্রিকায় পড়া টপিক নিয়েই ২৫ মিনিট ইংরেজি বলা ও নিজের ভুল সংশোধন",
        whenWhyEn:
          "Doing Speaking right after Newspaper eliminates prep time completely.",
        whenWhyBn:
          "পত্রিকা পড়ার সাথে সাথেই বললে আলাদা প্রস্তুতির কোনো সময় নষ্ট হয় না।",
        progressBadge: `${progress.speaking.done}/${progress.speaking.total} blocks`,
        autoCompleted:
          progress.speaking.total > 0 &&
          progress.speaking.done >= progress.speaking.total,
      },
      {
        id: "slot_constitution",
        stepNumber: 6,
        timeWindows: {
          fajr_5am: isBdaUttoron ? "03:45–04:05 PM" : "03:45–04:30 PM",
          early_bird: "04:15–05:00 PM",
          flexible_day: "04:45–05:30 PM",
          ramadan: "10:15–11:00 AM",
        },
        durationMins: constMins,
        moduleCode: "Constitution",
        colorHex: "#8B5CF6",
        href: "/bcs/constitution",
        titleEn: isBdaUttoron
          ? `20m Constitution Flashcards + 5 MCQs (Paired with ${code})`
          : "45m Constitution: Due Cards + Bilingual Bare-Act Unit + 5 MCQs",
        titleBn: isBdaUttoron
          ? `আজ ${code} ক্লাস থাকায় শুধু ২০ মি. সংবিধান কার্ড ও ৫টি MCQ করুন`
          : "৪৫ মি. সংবিধান: ডিউ কার্ড + বাংলা-ইংরেজি অনুচ্ছেদ বিশ্লেষণ + ৫টি MCQ",
        whenWhyEn: `${input.dueCounts.constitution} due cards — afternoon slot fits focused reading.`,
        whenWhyBn: `আজ ${input.dueCounts.constitution}টি সংবিধান কার্ড বাকি আছে।`,
        progressBadge: `${progress.constitution.done}/${progress.constitution.total} blocks`,
        autoCompleted:
          progress.constitution.total > 0 &&
          progress.constitution.done >= progress.constitution.total,
      },
      {
        id: "slot_maps",
        stepNumber: 7,
        timeWindows: {
          fajr_5am: "04:35–04:50 PM",
          early_bird: "05:05–05:20 PM",
          flexible_day: "05:35–05:50 PM",
          ramadan: "11:05–11:20 AM",
        },
        durationMins: 15,
        moduleCode: "15m Rapid Maps",
        colorHex: "#3B82F6",
        href: "/bcs/maps",
        titleEn: isIntlGeoUttoron
          ? `15m Timed Map Drills focusing on ${code}'s region`
          : "15m Timed Freehand Map Drills (Cold due maps + 30s sprint)",
        titleBn: isIntlGeoUttoron
          ? `১৫ মি. দ্রুত ম্যাপ আঁকা (${code}-এর অঞ্চলসহ)`
          : "১৫ মি. ফ্রি-হ্যান্ড ম্যাপ আঁকা (রিভিশন ম্যাপ + ৩০ সেকেন্ড প্র্যাকটিস)",
        whenWhyEn:
          "Short visual drawing breaks up reading fatigue before evening class.",
        whenWhyBn:
          "সন্ধ্যার ক্লাসের আগে ১৫ মিনিটের ম্যাপ ড্রয়িং চোখের ক্লান্তি দূর করে।",
        progressBadge: `${progress.maps.done}/${progress.maps.total} blocks`,
        autoCompleted:
          progress.maps.total > 0 &&
          progress.maps.done >= progress.maps.total,
      },
      {
        id: "slot_uttoron_class",
        stepNumber: 8,
        timeWindows: {
          fajr_5am: "07:00–09:30 PM",
          early_bird: "07:00–09:30 PM",
          flexible_day: "07:00–09:30 PM",
          ramadan: "02:30–05:00 PM",
        },
        durationMins: 150,
        moduleCode: `Uttoron (${code})`,
        colorHex: "#16A34A",
        href: "/bcs/uttoron",
        titleEn: `Evening Uttoron Class (${code}) + Foundation Videos (Anytime) + Confusion Khata`,
        titleBn: `উত্তরণ ক্লাস (${code}) + প্রয়োজনমতো ফাউন্ডেশন ভিডিও + কনফিউশন খাতা`,
        whenWhyEn:
          "Watch Foundation videos freely whenever a topic feels weak, then log 3–5 tricky traps in Confusion Khata before sleep.",
        whenWhyBn:
          "কোনো বেসিক দুর্বল লাগলে বিনা বাধায় ফাউন্ডেশন ভিডিও দেখুন, তারপর ৩–৫টি ট্রিক কনফিউশন খাতায় তুলে ঘুমান।",
        progressBadge: `${progress.uttoron.stepsDone}/${progress.uttoron.stepsTotal} steps`,
        autoCompleted: progress.uttoron.stepsDone >= 2,
      },
    ];
  }

  const countdown = computeCampaignCountdown(
    input.campaignStartDate ?? "2027-01-01",
    input.todayLogical,
    input.campaignMonthsTarget ?? 10
  );
  const overallBottle = computeOverallSyllabusBottle(progress);
  const journeyMilestones = buildMonthlyJourneyMap(countdown, progress);

  return {
    todayLogical: input.todayLogical,
    isFriday,
    ramadanMode: input.ramadanMode,
    activeLectureCode: code,
    naiveTotalMins,
    trackASustainableMins,
    trackBFullTimeMins,
    mvdTotalMins,
    minutesSavedBySynergy: savedMins,
    isGlobalMvdActive,
    mvdActiveModulesCount,
    totalDueItemsCount,
    activeSynergyRules: rules,
    circadianWindows,
    scheduleSlots,
    countdown,
    overallBottle,
    journeyMilestones,
  };
}

const JOURNEY_PIN_COLORS = [
  "#10B981",
  "#14B8A6",
  "#06B6D4",
  "#0EA5E9",
  "#3B82F6",
  "#6366F1",
  "#8B5CF6",
  "#A855F7",
  "#D946EF",
  "#EC4899",
  "#F97316",
  "#EAB308",
] as const;

const JOURNEY_MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatCalendarMonthOffset(startIso: string, offsetMonths: number): string {
  const parts = startIso.split("-").map(Number);
  const baseYear = parts[0] || 2027;
  const baseMonthIdx = (parts[1] || 1) - 1;
  const totalIdx = baseMonthIdx + offsetMonths;
  const year = baseYear + Math.floor(totalIdx / 12);
  const monthIdx = ((totalIdx % 12) + 12) % 12;
  return `${JOURNEY_MONTH_ABBR[monthIdx]} '${String(year).slice(-2)}`;
}

function getJourneyStageCopy(
  monthNum: number,
  totalMonths: number
): {
  titleEn: string;
  titleBn: string;
  focusEn: string;
  focusBn: string;
} {
  if (monthNum === 1) {
    return {
      titleEn: "Base Launch & Habits",
      titleBn: "ভিত্তি শুরু ও রুটিন গড়া",
      focusEn:
        "Lock in morning flashcards, start Part-01 classes + Foundation clarity, and build zero-calculator Math comfort.",
      focusBn:
        "সকালের রিভিশন রুটিন সেট করুন, Part-01 ও প্রয়োজনীয় ফাউন্ডেশন শুরু করুন এবং ক্যালকুলেটর ছাড়া গণিতের ভয় কাটান।",
    };
  }
  if (monthNum === totalMonths) {
    return {
      titleEn: "53rd BCS Final Peak",
      titleBn: "৫৩তম বিসিএস চূড়ান্ত প্রস্তুতি",
      focusEn:
        "Zero overwhelm finish: calm full mocks, repair remaining mistakes, trust your ~94% FSRS memory & sub-30s maps!",
      focusBn:
        "শেষ মাসের শান্ত ফিনিশ: ফুল মক টেস্ট, ভুল ঝালাই, ৯৪%+ মেমোরি ও ৩০ সেকেন্ডের ম্যাপ দিয়ে পরীক্ষার হলে যান!",
    };
  }
  if (monthNum === totalMonths - 1) {
    return {
      titleEn: "Taper & Mock Polish",
      titleBn: "নতুন চাপ কমিয়ে মক ঝালাই",
      focusEn:
        "Slow down new cards, turn every Red topic Green, practice negative-marking discipline, and polish Written outlines.",
      focusBn:
        "নতুন কার্ড কমিয়ে লাল টপিক সবুজ করুন, নেগেটিভ মার্কিং কমান এবং লিখিত উত্তর ফরম্যাট ঝালাই করুন।",
    };
  }

  const ratio = monthNum / totalMonths;
  if (ratio <= 0.35) {
    return {
      titleEn: "Foundation Momentum",
      titleBn: "শক্ত বেসিক ও গতি তৈরি",
      focusEn:
        "Build steady streaks across all 7 pillars — finish core NCTB Math weeks, early Constitution parts & first 3 rapid maps.",
      focusBn:
        "প্রতিদিনের স্ট্রিক ধরে রাখুন — NCTB গণিত, সংবিধানের প্রথম ভাগ ও প্রথম ৩টি ম্যাপ পাকাপোক্ত করুন।",
    };
  }
  if (ratio <= 0.65) {
    return {
      titleEn: "Full Syllabus Climb",
      titleBn: "সিলেবাসের মূল অর্ধেক জয়",
      focusEn:
        "Cross the halfway mark! Keep Confusion Khata sharp, push AWL/PYQ vocabulary, and write faster Bangladesh essays.",
      focusBn:
        "অর্ধেক পথ পেরিয়ে যান! কনফিউশন খাতা, AWL/PYQ ভোকাবুলারি এবং দ্রুত বাংলা-ইংরেজি লেখায় গতি বাড়ান।",
    };
  }
  return {
    titleEn: "Power Consolidation",
    titleBn: "গভীর রিভিশন ও স্পিড আপগ্রেড",
    focusEn:
      "Lock all 155 Uttoron classes & 150 Constitution units, push all 7 maps under 30s, and sharpen Viva voice fluency.",
    focusBn:
      "১৫৫ ক্লাস ও ১৫০ সংবিধান ইউনিট সমাপ্তির পথে নিন, সব ৭টি ম্যাপ ৩০ সেকেন্ডের নিচে আনুন ও ভাইভা আত্মবিশ্বাস বাড়ান।",
  };
}

/**
 * Generates a colorful 10–12 month pinpoint roadmap with concrete cumulative
 * milestones across all BCS modules so the candidate sees clear monthly goals.
 */
export function buildMonthlyJourneyMap(
  countdown: CampaignCountdown,
  progress: ModuleProgressSnapshot
): MonthJourneyMilestone[] {
  const totalMonths = Math.max(10, Math.min(12, countdown.campaignMonthsTarget));
  const activeMonth = Math.max(1, Math.min(totalMonths, countdown.currentMonth));
  const vocabMonths = Math.max(1, totalMonths - 1);
  const uttoronTotal = Math.max(1, progress.uttoron.lecturesTotal || 155);

  const milestones: MonthJourneyMilestone[] = [];

  for (let m = 1; m <= totalMonths; m++) {
    const stage = getJourneyStageCopy(m, totalMonths);
    const pinColorHex = JOURNEY_PIN_COLORS[(m - 1) % JOURNEY_PIN_COLORS.length];

    const targetUttoron = Math.min(
      uttoronTotal,
      Math.max(1, Math.round((m / totalMonths) * uttoronTotal))
    );
    const targetMath = Math.min(43, Math.max(1, Math.round((m / totalMonths) * 43)));
    const targetConst = Math.min(150, Math.max(1, Math.round((m / totalMonths) * 150)));
    const targetVocab = Math.min(
      2100,
      Math.max(50, Math.round((Math.min(m, vocabMonths) / vocabMonths) * 2100))
    );
    const targetNews = Math.min(257, Math.max(1, Math.round((m / totalMonths) * 257)));
    const targetMaps = Math.min(7, Math.max(1, Math.ceil((m / totalMonths) * 7)));

    const rawGoals: Array<Omit<MonthJourneyGoalItem, "achieved">> = [
      {
        id: "uttoron",
        labelEn: "Uttoron Classes",
        labelBn: "উত্তরণ ক্লাস",
        colorHex: "#10B981",
        currentValue: progress.uttoron.lecturesCompleted,
        targetValue: targetUttoron,
        unitLabel: "cls",
      },
      {
        id: "math",
        labelEn: "Math & MA Ladder",
        labelBn: "গণিত ও মানসিক দক্ষতা",
        colorHex: "#F59E0B",
        currentValue: progress.math.weeksCompleted,
        targetValue: targetMath,
        unitLabel: "wks",
      },
      {
        id: "constitution",
        labelEn: "Constitution Units",
        labelBn: "সংবিধান ইউনিট",
        colorHex: "#8B5CF6",
        currentValue: progress.constitution.unitsDecoded,
        targetValue: targetConst,
        unitLabel: "units",
      },
      {
        id: "vocab",
        labelEn: "Vocab Khata Words",
        labelBn: "ভোকাবুলারি খাতা",
        colorHex: "#06B6D4",
        currentValue: progress.vocab.totalNotes,
        targetValue: targetVocab,
        unitLabel: "words",
      },
      {
        id: "newspaper",
        labelEn: "Editorials & Writing",
        labelBn: "পত্রিকা এডিটোরিয়াল",
        colorHex: "#EC4899",
        currentValue: progress.newspaper.editorialsRead,
        targetValue: targetNews,
        unitLabel: "ed.",
      },
      {
        id: "maps",
        labelEn: "Sub-30s Rapid Maps",
        labelBn: "৩০সে. র‍্যাপিড ম্যাপ",
        colorHex: "#3B82F6",
        currentValue: progress.maps.sub30Maps,
        targetValue: targetMaps,
        unitLabel: "maps",
      },
    ];

    const goals: MonthJourneyGoalItem[] = rawGoals.map((g) => ({
      ...g,
      achieved: g.currentValue >= g.targetValue,
    }));

    const achievedCount = goals.filter((g) => g.achieved).length;
    const avgRatio =
      goals.reduce(
        (sum, g) => sum + clamp01(g.currentValue / Math.max(1, g.targetValue)),
        0
      ) / goals.length;
    const completionPct = Math.min(100, Math.round(avgRatio * 100));
    const isCurrentMonth = m === activeMonth;
    const status: MonthJourneyMilestone["status"] =
      achievedCount === goals.length
        ? "completed"
        : isCurrentMonth
        ? "current"
        : "upcoming";

    milestones.push({
      monthNumber: m,
      calendarLabel: formatCalendarMonthOffset(countdown.campaignStartDate, m - 1),
      status,
      isCurrentMonth,
      pinColorHex,
      stageTitleEn: stage.titleEn,
      stageTitleBn: stage.titleBn,
      focusEn: stage.focusEn,
      focusBn: stage.focusBn,
      goals,
      achievedCount,
      totalGoalsCount: goals.length,
      completionPct,
    });
  }

  return milestones;
}
