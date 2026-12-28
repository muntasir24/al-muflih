export type MathSessionMode = "weekday_60m" | "friday_3h" | "emergency_15m";

export type MathDailyRole =
  | "math_core"
  | "math_written"
  | "ma_focus"
  | "math_ma_mix"
  | "friday_engine";

export type MathErrorCode = "K" | "C" | "S" | "T";

export type MathVaultItemKind = "error_problem" | "formula_sheet";

export type MathSyllabusClusterKey =
  | "c1_arithmetic"
  | "c2_algebra"
  | "c3_exp_log_series"
  | "c4_geometry_trig_coord"
  | "c5_sets_comb_prob_stats"
  | "ma1_verbal"
  | "ma2_numerical"
  | "ma3_problem_solving"
  | "ma4_spatial_abstract"
  | "ma5_mechanical"
  | "ma6_spelling_lang";

export type MathMockKind =
  | "day1_diagnostic"
  | "phase1_gate"
  | "month3_checkpoint"
  | "phase2_gate"
  | "phase3_gate"
  | "friday_preli_35"
  | "friday_written_half"
  | "friday_written_full_3h"
  | "written_ma_50";

/**
 * 300-Day Spaced Retrieval Spiral (Cepeda et al. 2008; Latimier et al. 2021):
 * Day +1 -> Day +4 -> Day +12 -> Day +28 -> Monthly ~30-day refresh.
 */
export const MATH_SPIRAL_DAYS = [1, 4, 12, 28, 30] as const;

export interface KcstCodeSpec {
  code: MathErrorCode;
  badgeColor: string;
  titleEn: string;
  titleBn: string;
  repairRuleEn: string;
  repairRuleBn: string;
}

export const KCST_CODE_SPECS: Record<MathErrorCode, KcstCodeSpec> = {
  K: {
    code: "K",
    badgeColor: "bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]",
    titleEn: "K • Knowledge / Formula Gap",
    titleBn: "K • সূত্র বা উপপাদ্য মনে না পড়া",
    repairRuleEn:
      "You forgot an identity, theorem, or definition. Add it immediately to your physical 1-Page-Per-Topic Formula & Trap Notebook.",
    repairRuleBn:
      "কোনো সূত্র, অভেদ বা সংজ্ঞা ভুলে গেছেন। সাথে সাথে আপনার ১-পৃষ্ঠার ফর্মুলা খাতায় লিখে রাখুন।",
  },
  C: {
    code: "C",
    badgeColor: "bg-[#FAF5FF] border-[#9333EA] text-[#7E22CE]",
    titleEn: "C • Concept / Strategy Misselection",
    titleBn: "C • ভুল পদ্ধতি বা কৌশল বাছাই",
    repairRuleEn:
      "You picked the wrong method. Write 1 plain sentence explaining WHY your first approach failed and which clue signals the right strategy.",
    repairRuleBn:
      "ভুল পদ্ধতি বেছে নিয়েছেন। ১ লাইনে লিখুন কেন প্রথম পদ্ধতি কাজ করেনি এবং প্রশ্নের কোন শব্দ দেখে সঠিক কৌশল চিনবেন।",
  },
  S: {
    code: "S",
    badgeColor: "bg-[#FFF7ED] border-[#EA580C] text-[#C2410C]",
    titleEn: "S • Speed / Sign / Calculation Slip",
    titleBn: "S • চিহ্ন (+/−) বা হিসাবের স্লিপ",
    repairRuleEn:
      "Sign error (+ vs −), fraction slip, or arithmetic mistake. Re-solve line-by-line on paper without skipping intermediate algebra.",
    repairRuleBn:
      "যোগ-বিয়োগ চিহ্ন বা ভগ্নাংশের ভুল। কোনো ধাপ বাদ না দিয়ে খাতায় লাইন-বাই-লাইন পরিষ্কারভাবে আবার সমাধান করুন।",
  },
  T: {
    code: "T",
    badgeColor: "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]",
    titleEn: "T • Trap / Question Misread",
    titleBn: "T • প্রশ্নের ফাঁদ বা শব্দ মিস করা",
    repairRuleEn:
      "Missed qualifying words like 'not', 'excluding', 'reflex angle (প্রবৃদ্ধ কোণ)', or 'both sides'. Underline the trigger phrase in red.",
    repairRuleBn:
      "'নয়', 'ব্যতীত', 'প্রবৃদ্ধ কোণ (reflex angle)' বা 'উভয় পাশে' জাতীয় ফাঁদ মিস করেছেন। ওই শব্দটি লাল কলমে দাগ দিয়ে রাখুন।",
  },
};

export interface SyllabusClusterSpec {
  key: MathSyllabusClusterKey;
  group: "math" | "ma";
  shortCode: string;
  labelEn: string;
  labelBn: string;
  preliWeight: string;
  writtenWeight: string;
  nctbAnchor: string;
  keyTechniqueEn: string;
}

export const MATH_SYLLABUS_CLUSTERS: Record<
  MathSyllabusClusterKey,
  SyllabusClusterSpec
> = {
  c1_arithmetic: {
    key: "c1_arithmetic",
    group: "math",
    shortCode: "Cluster 1",
    labelEn: "Arithmetic & Real Numbers",
    labelBn: "পাটিগণিত ও বাস্তব সংখ্যা",
    preliWeight: "4 Marks",
    writtenWeight: "~23% (10–15m)",
    nctbAnchor: "Classes 6–8; Gen Math Ch 1, 11",
    keyTechniqueEn:
      "Real numbers, LCM/GCD of fractions, ratio, %, profit-loss, SI vs CI difference, time-work-pipes-trains.",
  },
  c2_algebra: {
    key: "c2_algebra",
    group: "math",
    shortCode: "Cluster 2",
    labelEn: "Core Algebra, Equations & Inequalities",
    labelBn: "বীজগণিত, সমীকরণ ও অসমতা",
    preliWeight: "4 Marks",
    writtenWeight: "~33% (w/ C3)",
    nctbAnchor: "Class 8 Ch 4–6; Gen Math Ch 3, 5, 12; HM Ch 2, 5, 6",
    keyTechniqueEn:
      "Identities, Remainder/Factor theorem, quadratic min/max, radical & indicial systems, sign-chart & |x| inequalities.",
  },
  c3_exp_log_series: {
    key: "c3_exp_log_series",
    group: "math",
    shortCode: "Cluster 3",
    labelEn: "Exponents, Logs, Series & Binomial",
    labelBn: "সূচক, লগারিদম, ধারা ও দ্বিপদী বিস্তৃতি",
    preliWeight: "4 Marks",
    writtenWeight: "In ~33% Pool",
    nctbAnchor: "Gen Math Ch 4, 13; Higher Math Ch 7, 9, 10",
    keyTechniqueEn:
      "Exponent/log equations without scientific calculator, finite AP/GP, infinite GP (|r|<1), Binomial middle/constant term.",
  },
  c4_geometry_trig_coord: {
    key: "c4_geometry_trig_coord",
    group: "math",
    shortCode: "Cluster 4",
    labelEn: "Geometry, Mensuration, Coord. & Trig",
    labelBn: "জ্যামিতি, পরিমিতি, স্থানাঙ্ক ও ত্রিকোণমিতি",
    preliWeight: "4 Marks",
    writtenWeight: "~30% (~15m)",
    nctbAnchor: "Gen Math Ch 6, 8–10, 14–16; Higher Math Ch 8, 11, 13",
    keyTechniqueEn:
      "20 Core Theorems, plane/solid mensuration, Coordinate straight lines & slopes, Trig ratios & Height-Distance.",
  },
  c5_sets_comb_prob_stats: {
    key: "c5_sets_comb_prob_stats",
    group: "math",
    shortCode: "Cluster 5",
    labelEn: "Sets, Functions, Combinatorics, Prob. & Stats",
    labelBn: "সেট, ফাংশন, বিন্যাস-সমাবেশ, সম্ভাব্যতা ও পরিসংখ্যান",
    preliWeight: "4 Marks",
    writtenWeight: "~13% (5–10m)",
    nctbAnchor: "Gen Math Ch 2, 17; HM Ch 1, 14; HSC Math 1st Ch 5",
    keyTechniqueEn:
      "2/3-Set Venn inclusion-exclusion, Domain/Range, nPr/nCr (repeated letters), Sample Space (নমুনা ক্ষেত্র) & Mean Deviation.",
  },
  ma1_verbal: {
    key: "ma1_verbal",
    group: "ma",
    shortCode: "MA 1",
    labelEn: "Verbal Reasoning & Syllogisms",
    labelBn: "ভাষাগত যৌক্তিক বিচার ও ন্যায়ানুমান",
    preliWeight: "In 15m MA",
    writtenWeight: "In 50m MA",
    nctbAnchor: "35th–51st BCS MA + IndiaBIX Logical",
    keyTechniqueEn:
      "State exact bridge sentence BEFORE checking options; draw 2/3-circle Venn diagrams for All/Some/None syllogisms.",
  },
  ma2_numerical: {
    key: "ma2_numerical",
    group: "ma",
    shortCode: "MA 2",
    labelEn: "Numerical Ability & Series",
    labelBn: "সংখ্যাগত দক্ষতা ও ধারা",
    preliWeight: "In 15m MA",
    writtenWeight: "In 50m MA",
    nctbAnchor: "Class 8 Ch 1 + Past BCS MA",
    keyTechniqueEn:
      "Test 1st diff -> Double diff -> Interleaved Odd/Even rows -> Squares/Cubes ±1; Option Substitution on heads/legs puzzles.",
  },
  ma3_problem_solving: {
    key: "ma3_problem_solving",
    group: "ma",
    shortCode: "MA 3",
    labelEn: "Clocks, Calendars, Blood, Directions & Ranking",
    labelBn: "ঘড়ি, পঞ্জিকা, রক্তের সম্পর্ক, দিক ও অবস্থান",
    preliWeight: "In 15m MA",
    writtenWeight: "In 50m MA",
    nctbAnchor: "35th–50th BCS MA Bank",
    keyTechniqueEn:
      "Clock θ = |11M − 60H|/2 (watch reflex 360−θ!); mod-7 leap 4/400 calendar; generation tree; N-S-E-W + 3-4-5/5-12-13 triples; Total = Top+Bottom−1.",
  },
  ma4_spatial_abstract: {
    key: "ma4_spatial_abstract",
    group: "ma",
    shortCode: "MA 4",
    labelEn: "Space Relations & Abstract Figure Matrices",
    labelBn: "স্থানাঙ্ক সম্পর্ক, আয়না/পানি প্রতিবিম্ব ও চিত্র ম্যাট্রিক্স",
    preliWeight: "In 15m MA",
    writtenWeight: "In 50m MA",
    nctbAnchor: "Past BCS + IndiaBIX Non-Verbal",
    keyTechniqueEn:
      "Mirror symmetric: AHIMOTUVWXY; Water: BCDEHIKO; Painted n³ cube: 3-face=8, 2-face=12(n−2), 1-face=6(n−2)², 0-face=(n−2)³; isolate 1 matrix rule at a time.",
  },
  ma5_mechanical: {
    key: "ma5_mechanical",
    group: "ma",
    shortCode: "MA 5",
    labelEn: "Mechanical Reasoning (Gears, Levers, Pulleys)",
    labelBn: "যান্ত্রিক দক্ষতা (লিভার, গিয়ার, কপিকল ও ভাসমান বস্তু)",
    preliWeight: "In 15m MA",
    writtenWeight: "In 50m MA",
    nctbAnchor: "35th–50th BCS MA + Class 9–10 Physics + IndiaBIX",
    keyTechniqueEn:
      "Lever torque W₁d₁ = W₂d₂; adjacent meshed gears reverse spin (odd=same, even=reverse, N₁T₁ = N₂T₂); movable pulley halves effort; mirror shift = 2d.",
  },
  ma6_spelling_lang: {
    key: "ma6_spelling_lang",
    group: "ma",
    shortCode: "MA 6",
    labelEn: "Spelling & Language (Bangla + English)",
    labelBn: "বানান ও ভাষা (প্রমিত বাংলা ও ইংরেজি বানান)",
    preliWeight: "In 15m MA",
    writtenWeight: "In 50m MA",
    nctbAnchor: "Bangla Academy Pramit Banan + BCS Vocab Module 01",
    keyTechniqueEn:
      "Harvest tricky Bangla (প্রতীতি, বিভীষিকা, ড্যাশ vs কোলন), scrambled Bangla words, and English traps (Rendezvous, Dilettante) onto one 3-page sheet.",
  },
};

export interface WeeklyRoleScheduleItem {
  dow: number; // 0=Sun..6=Sat
  dayNameEn: string;
  dayNameBn: string;
  durationMins: number;
  sessionMode: MathSessionMode;
  dailyRole: MathDailyRole;
  badgeEn: string;
  badgeBn: string;
  focusEn: string;
  focusBn: string;
  requiresWrittenFiveMark: boolean;
}

/**
 * User's Exact 9.0 Hours/Week Schedule (387 Hours across 43 Weeks = +29h surplus over 358h):
 * Sat–Thu: 60 min/day (6.0h) + Friday: 180 min / 3.0h consolidation & full simulation!
 */
export const WEEKLY_ROLE_SCHEDULE: readonly WeeklyRoleScheduleItem[] = [
  {
    dow: 6,
    dayNameEn: "Saturday",
    dayNameBn: "শনিবার",
    durationMins: 60,
    sessionMode: "weekday_60m",
    dailyRole: "math_core",
    badgeEn: "60M • MATH CORE (100%)",
    badgeBn: "৬০ মি • মূল গণিত (১০০%)",
    focusEn:
      "4-stage 60m loop on this week's NCTB Math chapter (10m warm-up + 20m backward fading + 20m interleaved no-calc + 10m K/C/S/T log).",
    focusBn:
      "এই সপ্তাহের NCTB গণিত অধ্যায়ে ৪-ধাপের ৬০ মিনিট লুপ (১০ মি ওয়ার্ম-আপ + ২০ মি ব্যাকওয়ার্ড ফেডিং + ২০ মি মিক্সড প্র্যাকটিস + ১০ মি K/C/S/T লগ)।",
    requiresWrittenFiveMark: false,
  },
  {
    dow: 0,
    dayNameEn: "Sunday",
    dayNameBn: "রবিবার",
    durationMins: 60,
    sessionMode: "weekday_60m",
    dailyRole: "math_written",
    badgeEn: "60M • MATH + 5-MARK WRITTEN",
    badgeBn: "৬০ মি • গণিত + ৫ নম্বরের লিখিত অঙ্ক",
    focusEn:
      "4-stage 60m loop + write 1 full BPSC Written-format 5-mark solution (blue heading, black ink, দেওয়া আছে / প্রশ্নমতে, ≤12 min).",
    focusBn:
      "৪-ধাপের লুপ + ১টি পূর্ণাঙ্গ ৫ নম্বরের বিসিএস লিখিত সমাধান ('দেওয়া আছে / প্রশ্নমতে', নীল শিরোনাম ও কালো বলপয়েন্টে ≤১২ মিনিটে)।",
    requiresWrittenFiveMark: true,
  },
  {
    dow: 1,
    dayNameEn: "Monday",
    dayNameBn: "সোমবার",
    durationMins: 60,
    sessionMode: "weekday_60m",
    dailyRole: "ma_focus",
    badgeEn: "60M • MENTAL ABILITY (100%)",
    badgeBn: "৬০ মি • মানসিক দক্ষতা (১০০%)",
    focusEn:
      "10m A=1..Z=26 / symmetry / cube rules + 20m 1 MA domain rule & pencil schematics + 20m timed 20 past BCS / IndiaBIX MCQs (no calc) + 10m K/C/S/T log.",
    focusBn:
      "১০ মি বর্ণমালা/প্রতিবিম্ব সূত্র + ২০ মি মানসিক দক্ষতার নিয়ম ও পেন্সিল ডায়াগ্রাম + ২০ মি ঘড়ি ধরে ২০টি বিগত বিসিএস/IndiaBIX MCQ + ১০ মি ভুল লগ।",
    requiresWrittenFiveMark: false,
  },
  {
    dow: 2,
    dayNameEn: "Tuesday",
    dayNameBn: "মঙ্গলবার",
    durationMins: 60,
    sessionMode: "weekday_60m",
    dailyRole: "math_core",
    badgeEn: "60M • MATH CORE (100%)",
    badgeBn: "৬০ মি • মূল গণিত (১০০%)",
    focusEn:
      "Continue this week's NCTB chapter via backward-faded examples + 20m zero-calculator interleaved set across 3–4 prior chapters.",
    focusBn:
      "এই সপ্তাহের NCTB অধ্যায়ের পরবর্তী টাইপ + ক্যালকুলেটর ছাড়া আগের ৩–৪টি অধ্যায়ের ২০ মিনিট শাফলড প্র্যাকটিস।",
    requiresWrittenFiveMark: false,
  },
  {
    dow: 3,
    dayNameEn: "Wednesday",
    dayNameBn: "বুধবার",
    durationMins: 60,
    sessionMode: "weekday_60m",
    dailyRole: "math_written",
    badgeEn: "60M • MATH + 5-MARK WRITTEN",
    badgeBn: "৬০ মি • গণিত + ৫ নম্বরের লিখিত অঙ্ক",
    focusEn:
      "4-stage 60m loop + write your 2nd weekly full 5-mark BPSC Written solution (with pencil schematic/Venn/Sample Space if applicable).",
    focusBn:
      "৪-ধাপের লুপ + সপ্তাহের ২য় পূর্ণাঙ্গ ৫ নম্বরের লিখিত অঙ্ক সমাধান (প্রয়োজনে পেন্সিল চিত্র বা নমুনা ক্ষেত্রসহ)।",
    requiresWrittenFiveMark: true,
  },
  {
    dow: 4,
    dayNameEn: "Thursday",
    dayNameBn: "বৃহস্পতিবার",
    durationMins: 60,
    sessionMode: "weekday_60m",
    dailyRole: "math_ma_mix",
    badgeEn: "60M • MATH (35M) + MA SPRINT (25M)",
    badgeBn: "৬০ মি • গণিত (৩৫ মি) + মানসিক দক্ষতা স্প্রিন্ট (২৫ মি)",
    focusEn:
      "10m due formulas/errors + 25m interleaved Math set + 15m Mental Ability speed sprint (15 MCQs in 12 min, strict −0.50 rule) + 10m K/C/S/T log.",
    focusBn:
      "১০ মি সূত্র রিভিশন + ২৫ মি মিক্সড গণিত + ১২ মিনিটে ১৫টি মানসিক দক্ষতা স্পিড MCQ (−০.৫০ নেগেটিভ মার্কিং মেনে) + ১০ মি ভুল লগ।",
    requiresWrittenFiveMark: false,
  },
  {
    dow: 5,
    dayNameEn: "Friday",
    dayNameBn: "শুক্রবার",
    durationMins: 180,
    sessionMode: "friday_3h",
    dailyRole: "friday_engine",
    badgeEn: "3 HOURS (180M) • CONSOLIDATION & FULL MOCK ENGINE",
    badgeBn: "৩ ঘণ্টা (১৮০ মি) • সাপ্তাহিক রিভিশন ও পূর্ণাঙ্গ মক ইঞ্জিন",
    focusEn:
      "40m: Zero out due D+1/4/12/28 Error-Log items cold. 90–120m: Timed mixed Preli set (M1–6) or full 3h BPSC Written Math+MA simulation (M7–10). 40–50m: Deep K/C/S/T post-mortem & next week's NCTB setup.",
    focusBn:
      "৪০ মি: বকেয়া D+1/4/12/28 ভুল অঙ্ক না দেখে সমাধান। ৯০–১২০ মি: ঘড়ি ধরে প্রিলি সেট (মাস ১–৬) বা পূর্ণ ৩ ঘণ্টার লিখিত সিমুলেশন (মাস ৭–১০)। ৪০–৫০ মি: গভীর K/C/S/T বিশ্লেষণ ও পরের সপ্তাহের প্রস্তুতি।",
    requiresWrittenFiveMark: false,
  },
] as const;

export interface MathPhaseSpec {
  phaseNumber: 1 | 2 | 3 | 4;
  titleEn: string;
  titleBn: string;
  shortTitle: string;
  monthsLabel: string;
  weekStart: number;
  weekEnd: number;
  plannedHours: number;
  warmupMode: "fluency_bootcamp" | "blank_sheet_formulas";
  objectiveEn: string;
  objectiveBn: string;
  exitGateEn: string;
  exitGateBn: string;
}

export const MATH_PHASES: readonly MathPhaseSpec[] = [
  {
    phaseNumber: 1,
    titleEn: "Phase 1: Foundational Remediation & Anxiety Reset",
    titleBn: "ধাপ ১: বেসিক গণিত মেরামত ও ভীতি দূর (NCTB ৬ষ্ঠ–৮ম)",
    shortTitle: "Phase 1 • NCTB 6–8 Base",
    monthsLabel: "Months 1–2 (Wks 1–8)",
    weekStart: 1,
    weekEnd: 8,
    plannedHours: 72,
    warmupMode: "fluency_bootcamp",
    objectiveEn:
      "Eliminate middle-school calculation gaps on 2026 NCTB Classes 6–8, automate no-calculator arithmetic facts, and lock in Mental Ability pencil schematics.",
    objectiveBn:
      "২০২৬ NCTB ৬ষ্ঠ–৮ম শ্রেণির বই থেকে বেসিক হিসাবের দুর্বলতা দূর করা, ক্যালকুলেটর ছাড়া মৌখিক হিসাব অটোমেট করা এবং মানসিক দক্ষতার পেন্সিল ডায়াগ্রাম শেখা।",
    exitGateEn:
      "≥85% (17/20) on mixed Class 6–8 Math items + ≥11/15 on Mental Ability drill without calculator.",
    exitGateBn:
      "ক্যালকুলেটর ছাড়া ৬ষ্ঠ–৮ম মিক্সড গণিতে ≥৮৫% (১৭/২০) এবং মানসিক দক্ষতায় ≥১১/১৫।",
  },
  {
    phaseNumber: 2,
    titleEn: "Phase 2: Core Preli + Written Engine (Class 9–10 Gen Math)",
    titleBn: "ধাপ ২: মূল প্রিলি ও লিখিত ইঞ্জিন (নবম–দশম সাধারণ গণিত)",
    shortTitle: "Phase 2 • Gen Math 9–10",
    monthsLabel: "Months 3–6 (Wks 9–26)",
    weekStart: 9,
    weekEnd: 26,
    plannedHours: 162,
    warmupMode: "blank_sheet_formulas",
    objectiveEn:
      "Master NCTB Class 9–10 General Math + 20 Core Geometry Theorems, integrate 10th–50th Preli & 35th–50th Written questions, and write 2 full 5-mark Written solutions every week.",
    objectiveBn:
      "নবম–দশম সাধারণ গণিত ও ২০টি মূল জ্যামিতি উপপাদ্য আয়ত্ত করা, ৩৫তম–৫০তম লিখিত ও প্রিলি প্রশ্ন সমাধান এবং প্রতি সপ্তাহে ২টি পূর্ণ ৫ নম্বরের লিখিত সমাধান লেখা।",
    exitGateEn:
      "≥13/20 Preli Math, ≥11/15 Preli MA, and ≥32/50 on a timed 60-min half-length Written Math test (5 questions).",
    exitGateBn:
      "প্রিলি গণিতে ≥১৩/২০, মানসিক দক্ষতায় ≥১১/১৫ এবং ৬০ মিনিটের অর্ধ-লিখিত পরীক্ষায় ≥৩২/৫০।",
  },
  {
    phaseNumber: 3,
    titleEn: "Phase 3: Higher Math, Trig, Combinatorics & Mechanical MA",
    titleBn: "ধাপ ৩: উচ্চতর গণিত, ত্রিকোণমিতি, বিন্যাস-সমাবেশ ও যান্ত্রিক দক্ষতা",
    shortTitle: "Phase 3 • Higher Math & HSC",
    monthsLabel: "Months 7–8 (Wks 27–34)",
    weekStart: 27,
    weekEnd: 34,
    plannedHours: 72,
    warmupMode: "blank_sheet_formulas",
    objectiveEn:
      "Conquer the 47th–50th BCS 'Pro Separator' chapters: Class 9–10 Higher Math (functions, radicals, indicials, inequalities, infinite GP, binomial, coordinate lines), Trig Height-Distance, HSC Ch 5 Permutations/Combinations, and Mechanical Reasoning.",
    objectiveBn:
      "৪৭তম–৫০তম বিসিএসে পার্থক্য গড়ে দেওয়া উচ্চতর গণিত (ফাংশন, মূলদ/সূচকীয় সমীকরণ, অসমতা, অসীম ধারা, দ্বিপদী, স্থানাঙ্ক), ত্রিকোণমিতি, HSC বিন্যাস-সমাবেশ ও যান্ত্রিক দক্ষতা আয়ত্ত করা।",
    exitGateEn:
      "Complete a full 2-hour Written Math paper scoring ≥40/50 + 1-hour Written MA scoring ≥40/50.",
    exitGateBn:
      "পূর্ণ ২ ঘণ্টার লিখিত গণিতে ≥৪০/৫০ এবং ১ ঘণ্টার লিখিত মানসিক দক্ষতায় ≥৪০/৫০।",
  },
  {
    phaseNumber: 4,
    titleEn: "Phase 4: Interleaved Consolidation, Speed Triage & Full 3h Mocks",
    titleBn: "ধাপ ৪: মিক্সড স্পিড ট্রায়াজ, ভুল শূন্যকরণ ও পূর্ণ ৩ ঘণ্টার মক",
    shortTitle: "Phase 4 • Exam Peak Mocks",
    monthsLabel: "Months 9–10 (Wks 35–43)",
    weekStart: 35,
    weekEnd: 43,
    plannedHours: 81,
    warmupMode: "blank_sheet_formulas",
    objectiveEn:
      "Zero new books. Purge every Error-Log item via 3 separate cold solves, drill Preli 3-Tier Triage (<45s / 60–120s / Skip-20s), and run weekly full 3-hour Written + 200-mark Preli simulations.",
    objectiveBn:
      "নতুন কোনো বই নয়। প্রতিটি ভুল ৩ দিন না দেখে সমাধান করে Error Log পরিষ্কার করা, প্রিলি ৩-স্তর ট্রায়াজ এবং প্রতি শুক্রবার পূর্ণ ৩ ঘণ্টার লিখিত ও প্রিলি মক।",
    exitGateEn:
      "Consistent Preli Math 15–17/20 + MA 12–14/15 (27–31/35); Written Math 42–46/50 + MA 43–46/50 (85–92/100).",
    exitGateBn:
      "প্রিলি গণিত ১৫–১৭/২০ + মানসিক দক্ষতা ১২–১৪/১৫ (মোট ২৭–৩১/৩৫); লিখিত গণিত ৪২–৪৬/৫০ + মানসিক দক্ষতা ৪৩–৪৬/৫০ (মোট ৮৫–৯২/১০০)।",
  },
] as const;

export interface MathWeekSpec {
  weekNumber: number;
  weeksBadge: string;
  phaseNumber: 1 | 2 | 3 | 4;
  mathFocusEn: string;
  mathFocusBn: string;
  maFocusEn: string;
  maFocusBn: string;
  deliverableEn: string;
  nctbRef: string;
  primaryClusters: MathSyllabusClusterKey[];
}

export interface CoreTheoremItem {
  id: string;
  category: string;
  titleEn: string;
  titleBn: string;
  nctbRef: string;
}

export const CORE_20_GEOMETRY_THEOREMS: readonly CoreTheoremItem[] = [
  {
    id: "th_01",
    category: "Lines & Triangles",
    titleEn: "01. Vertically opposite angles & parallel transversal angles",
    titleBn: "০১. বিপ্রতীপ কোণ ও সমান্তরাল সরলরেখার ছেদক কোণসমূহ",
    nctbRef: "Gen Math Ch 6",
  },
  {
    id: "th_02",
    category: "Lines & Triangles",
    titleEn: "02. Exterior angle of a triangle equals sum of two interior opposite angles",
    titleBn: "০২. ত্রিভুজের বহিঃস্থ কোণ বিপরীত অন্তঃস্থ কোণদ্বয়ের সমষ্টির সমান",
    nctbRef: "Gen Math Ch 6",
  },
  {
    id: "th_03",
    category: "Lines & Triangles",
    titleEn: "03. Midpoint segment of two triangle sides is parallel & half the 3rd side",
    titleBn: "০৩. ত্রিভুজের দুই বাহুর মধ্যবিন্দুর সংযোজক রেখাংশ তৃতীয় বাহুর সমান্তরাল ও অর্ধেক",
    nctbRef: "Gen Math Ch 6 (Th 15)",
  },
  {
    id: "th_04",
    category: "Lines & Triangles",
    titleEn: "04. Sum of any two sides of a triangle > third side (& angle-side inequality)",
    titleBn: "০৪. ত্রিভুজের যেকোনো দুই বাহুর সমষ্টি তৃতীয় বাহু অপেক্ষা বৃহত্তর",
    nctbRef: "Gen Math Ch 6",
  },
  {
    id: "th_05",
    category: "Pythagoras & Area",
    titleEn: "05. Pythagoras Theorem & converse (right-triangle proof + applications)",
    titleBn: "০৫. পিথাগোরাসের উপপাদ্য ও বিপরীত উপপাদ্য",
    nctbRef: "Class 8 Ch 9 / Gen Ch 15",
  },
  {
    id: "th_06",
    category: "Pythagoras & Area",
    titleEn: "06. Apollonius Theorem & obtuse/acute projection extensions (HM Ch 13)",
    titleBn: "০৬. অ্যাপোলোনিয়াসের উপপাদ্য ও স্থূলকোণী/সূক্ষ্মকোণী লম্ব অভিক্ষেপ",
    nctbRef: "Higher Math Ch 3",
  },
  {
    id: "th_07",
    category: "Pythagoras & Area",
    titleEn: "07. Parallelograms & triangles on same base and between same parallels",
    titleBn: "০৭. একই ভূমি ও একই সমান্তরাল যুগলের মধ্যে অবস্থিত সামান্তরিক ও ত্রিভুজের ক্ষেত্রফল",
    nctbRef: "Gen Math Ch 15",
  },
  {
    id: "th_08",
    category: "Circles",
    titleEn: "08. Perpendicular from circle center to chord bisects the chord",
    titleBn: "০৮. বৃত্তের কেন্দ্র থেকে ব্যাস ভিন্ন জ্যা-এর ওপর অঙ্কিত লম্ব জ্যাকে সমদ্বিখণ্ডিত করে",
    nctbRef: "Gen Math Ch 8 (Th 17)",
  },
  {
    id: "th_09",
    category: "Circles",
    titleEn: "09. Equal chords are equidistant from the center of a circle (& converse)",
    titleBn: "০৯. বৃত্তের সমান সমান জ্যা কেন্দ্র থেকে সমদূরবর্তী",
    nctbRef: "Gen Math Ch 8 (Th 18–19)",
  },
  {
    id: "th_10",
    category: "Circles",
    titleEn: "10. Central angle is twice the inscribed angle standing on the same arc",
    titleBn: "১০. বৃত্তের একই চাপের ওপর দণ্ডায়মান কেন্দ্রস্থ কোণ বৃত্তস্থ কোণের দ্বিগুণ",
    nctbRef: "Gen Math Ch 8 (Th 20)",
  },
  {
    id: "th_11",
    category: "Circles",
    titleEn: "11. Inscribed angles standing on the same arc are equal",
    titleBn: "১১. একই চাপের ওপর দণ্ডায়মান বৃত্তস্থ কোণগুলো পরস্পর সমান",
    nctbRef: "Gen Math Ch 8 (Th 21)",
  },
  {
    id: "th_12",
    category: "Circles",
    titleEn: "12. Angle in a semicircle is one right angle (90°)",
    titleBn: "১২. অর্ধবৃত্তস্থ কোণ এক সমকোণ (৯০°)",
    nctbRef: "Gen Math Ch 8 (Th 22)",
  },
  {
    id: "th_13",
    category: "Circles",
    titleEn: "13. Opposite angles of a cyclic quadrilateral sum to 180° (+ exterior angle)",
    titleBn: "১৩. বৃত্তে অন্তর্লিখিত চতুর্ভুজের বিপরীত কোণদ্বয়ের সমষ্টি দুই সমকোণ (১৮০°)",
    nctbRef: "Gen Math Ch 8 (Th 23–24)",
  },
  {
    id: "th_14",
    category: "Circles",
    titleEn: "14. Tangent at any point of a circle is perpendicular to the radius at contact",
    titleBn: "১৪. বৃত্তের যেকোনো বিন্দুতে অঙ্কিত স্পর্শক স্পর্শবিন্দুগামী ব্যাসার্ধের ওপর লম্ব",
    nctbRef: "Gen Math Ch 8 (Th 25)",
  },
  {
    id: "th_15",
    category: "Circles",
    titleEn: "15. Two tangents drawn from an external point to a circle have equal length",
    titleBn: "১৫. বৃত্তের বহিঃস্থ কোনো বিন্দু থেকে বৃত্তে দুইটি স্পর্শক টানলে তাদের দৈর্ঘ্য সমান",
    nctbRef: "Gen Math Ch 8 (Th 26)",
  },
  {
    id: "th_16",
    category: "Circles",
    titleEn: "16. Touching circles: centers and point of contact are collinear (d = r₁ ± r₂)",
    titleBn: "১৬. দুইটি বৃত্ত পরস্পরকে স্পর্শ করলে কেন্দ্রদ্বয় ও স্পর্শবিন্দু সমরেখ (d = r₁ ± r₂)",
    nctbRef: "Gen Math Ch 8 (Th 27)",
  },
  {
    id: "th_17",
    category: "Similarity",
    titleEn: "17. Thales Basic Proportionality Theorem (parallel line divides sides proportionally)",
    titleBn: "১৭. থ্যালিসের উপপাদ্য (ত্রিভুজের এক বাহুর সমান্তরাল রেখা অপর দুই বাহুকে সমান অনুপাতে বিভক্ত করে)",
    nctbRef: "Gen Math Ch 14 (Th 28)",
  },
  {
    id: "th_18",
    category: "Similarity",
    titleEn: "18. Internal angle bisector divides opposite side in the ratio of adjacent sides",
    titleBn: "১৮. ত্রিভুজের যেকোনো কোণের অন্তর্দ্বিখণ্ডক বিপরীত বাহুকে সংলগ্ন বাহুদ্বয়ের অনুপাতে অন্তর্বিভক্ত করে",
    nctbRef: "Gen Math Ch 14 (Th 30)",
  },
  {
    id: "th_19",
    category: "Similarity",
    titleEn: "19. Equiangular (AAA/SAS) triangles have proportional corresponding sides",
    titleBn: "১৯. সদৃশকোণী ত্রিভুজদ্বয়ের অনুরূপ বাহুগুলো সমানুপাতিক",
    nctbRef: "Gen Math Ch 14 (Th 32)",
  },
  {
    id: "th_20",
    category: "Similarity",
    titleEn: "20. Ratio of areas of two similar triangles equals ratio of squares of corresponding sides",
    titleBn: "২০. দুইটি সদৃশ ত্রিভুজের ক্ষেত্রফলের অনুপাত অনুরূপ বাহুর বর্গের অনুপাতের সমান",
    nctbRef: "Gen Math Ch 14 (Th 35)",
  },
] as const;

export type FluencyDeckKey =
  | "tables_12_20"
  | "squares_cubes"
  | "fractions_pct"
  | "alphabet_symmetry"
  | "trig_roots_ma";

export interface FluencyFlashPrompt {
  id: string;
  deck: FluencyDeckKey;
  prompt: string;
  answer: string;
  tip?: string;
}

export const FLUENCY_DECK_LABELS: Record<
  FluencyDeckKey,
  { labelEn: string; labelBn: string }
> = {
  tables_12_20: {
    labelEn: "Tables 12–20",
    labelBn: "১২–২০ ঘরের নামতা",
  },
  squares_cubes: {
    labelEn: "Squares (1–30²) & Cubes (1–15³)",
    labelBn: "বর্গ (১–৩০²) ও ঘন (১–১৫³)",
  },
  fractions_pct: {
    labelEn: "Fractions ↔ % & Primes",
    labelBn: "ভগ্নাংশ ↔ শতকরা ও মৌলিক সংখ্যা",
  },
  alphabet_symmetry: {
    labelEn: "A=1..Z=26 & Mirror/Water",
    labelBn: "A=1..Z=26 ও আয়না/পানি প্রতিবিম্ব",
  },
  trig_roots_ma: {
    labelEn: "Exact Trig, √2/√3 & MA Formulas",
    labelBn: "ত্রিকোণমিতিক মান, √2/√3 ও ঘড়ি/ঘনক সূত্র",
  },
};

export interface MathExitGateSpec {
  id: MathMockKind;
  stageLabel: string;
  weekTarget: number;
  titleEn: string;
  titleBn: string;
  targetSummaryEn: string;
  targetSummaryBn: string;
}

export const MATH_EXIT_GATES: readonly MathExitGateSpec[] = [
  {
    id: "day1_diagnostic",
    stageLabel: "Day 1 Anchor",
    weekTarget: 1,
    titleEn: "Ungraded 50th BCS Preli Math (20) + MA (15) Cold Baseline",
    titleBn: "দিন ১: ৫০তম বিসিএস প্রিলি গণিত (২০) + মানসিক দক্ষতা (১৫) বেসলাইন টেস্ট",
    targetSummaryEn: "45 min · Zero calculator · Record raw baseline calmly (zero self-judgment)",
    targetSummaryBn: "৪৫ মিনিট · ক্যালকুলেটর ছাড়া · কোনো হতাশা ছাড়াই শুধু শুরুর স্কোর লিখে রাখুন",
  },
  {
    id: "phase1_gate",
    stageLabel: "Week 8 Gate",
    weekTarget: 8,
    titleEn: "Phase 1 Exit Gate (NCTB Classes 6–8 + Core MA)",
    titleBn: "সপ্তাহ ৮: ধাপ ১ উত্তীর্ণ পরীক্ষা (৬ষ্ঠ–৮ম গণিত + বেসিক মানসিক দক্ষতা)",
    targetSummaryEn: "≥ 17/20 (85%) mixed Class 6–8 Math + ≥ 11/15 MA without calculator",
    targetSummaryBn: "ক্যালকুলেটর ছাড়া ৬ষ্ঠ–৮ম গণিতে ≥ ১৭/২০ (৮৫%) এবং মানসিক দক্ষতায় ≥ ১১/১৫",
  },
  {
    id: "month3_checkpoint",
    stageLabel: "Week 15 Check",
    weekTarget: 15,
    titleEn: "Month 3 Timed 35-Mark Preli Math + MA Checkpoint",
    titleBn: "সপ্তাহ ১৫: মাস ৩-এর ৩৫ নম্বরের প্রিলি গণিত + মানসিক দক্ষতা চেকপয়েন্ট",
    targetSummaryEn: "≥ 20.0 / 35 net score (after −0.50 penalty, zero blind guesses)",
    targetSummaryBn: "নেগেটিভ মার্কিং (−০.৫০) বাদ দিয়ে নেট ≥ ২০.০ / ৩৫ (অন্ধ অনুমান শূন্য)",
  },
  {
    id: "phase2_gate",
    stageLabel: "Week 26 Gate",
    weekTarget: 26,
    titleEn: "Phase 2 Exit Gate (End of Month 6 — Preli + Half Written)",
    titleBn: "সপ্তাহ ২৬: ধাপ ২ উত্তীর্ণ পরীক্ষা (প্রিলি + ৬০ মি অর্ধ-লিখিত)",
    targetSummaryEn: "Preli Math ≥ 13/20, Preli MA ≥ 11/15, and 60m Half Written Math ≥ 32/50",
    targetSummaryBn: "প্রিলি গণিত ≥ ১৩/২০, মানসিক দক্ষতা ≥ ১১/১৫ এবং ৬০ মি অর্ধ-লিখিত গণিতে ≥ ৩২/৫০",
  },
  {
    id: "phase3_gate",
    stageLabel: "Week 34 Gate",
    weekTarget: 34,
    titleEn: "Phase 3 Exit Gate (End of Month 8 — Full 3-Hour Written Block)",
    titleBn: "সপ্তাহ ৩৪: ধাপ ৩ উত্তীর্ণ পরীক্ষা (পূর্ণ ৩ ঘণ্টার লিখিত গণিত + মানসিক দক্ষতা)",
    targetSummaryEn: "2h Written Math ≥ 40/50 (basic calc) + 1h Written MA ≥ 40/50 (no calc)",
    targetSummaryBn: "২ ঘণ্টা লিখিত গণিতে ≥ ৪০/৫০ (সাধারণ ক্যালকুলেটর) + ১ ঘণ্টা লিখিত MA ≥ ৪০/৫০",
  },
];

// ============================================================================
// DTOs FOR WORKSPACE, VAULT & SCORECARD
// ============================================================================

export interface MathDailyLogDTO {
  logDate: string;
  sessionMode: MathSessionMode;
  dailyRole: MathDailyRole;
  weekNumber: number;
  activeTopicTitle: string | null;
  warmupKind: "fluency_bootcamp" | "blank_sheet_formulas";
  warmupDrillsAnswered: number;
  warmupDrillsCorrect: number;
  formulasReviewedCount: number;
  warmupNote: string | null;
  block1Done: boolean;
  fadingStep1WorkedDone: boolean;
  fadingStep2Last1Done: boolean;
  fadingStep3Last2Done: boolean;
  fadingStep4ColdWrittenDone: boolean;
  videoCapRespected: boolean;
  block2Done: boolean;
  interleavedTargetCount: number;
  interleavedSolvedCount: number;
  interleavedDurationSecs: number;
  noCalculatorHonored: boolean;
  writtenFiveMarkDone: boolean;
  block3Done: boolean;
  dueErrorsResolvedCount: number;
  newErrorsLoggedCount: number;
  formulaNotebookUpdated: boolean;
  block4Done: boolean;
  fridayErrorPurgeDone: boolean;
  fridayMockDone: boolean;
  fridayPostMortemDone: boolean;
  emergencyFormula10mDone: boolean;
  emergencyFiveMcq5mDone: boolean;
  reflectionNote: string | null;
}

export interface MathErrorItemDTO {
  id: string;
  itemKind: MathVaultItemKind;
  createdLogDate: string;
  syllabusCluster: MathSyllabusClusterKey;
  errorCode: MathErrorCode;
  sourceRef: string | null;
  problemCue: string;
  selfExplanation: string;
  correctStrategy: string;
  shortcutBreakNote: string | null;
  timeTakenSecs: number | null;
  intervalStage: number;
  nextDueLogDate: string;
  cleanSolveCount: number;
  isRedStarred: boolean;
  isMastered: boolean;
  lastPracticedDate: string | null;
}

export interface MathWeekProgressDTO {
  weekNumber: number;
  nctbDone: boolean;
  maDone: boolean;
  formulaSheetDone: boolean;
  deliverableDone: boolean;
  notes: string | null;
}

export interface MathMockLogDTO {
  id: string;
  mockDate: string;
  mockKind: MathMockKind;
  title: string;
  preliMathCorrect: number | null;
  preliMathWrong: number | null;
  preliMathBlank: number | null;
  preliMaCorrect: number | null;
  preliMaWrong: number | null;
  preliMaBlank: number | null;
  preliNetScore35: number | null;
  writtenMathScore50: number | null;
  writtenMaCorrect: number | null;
  writtenMaWrong: number | null;
  writtenMaNet50: number | null;
  durationMins: number | null;
  calculatorRuleHonored: boolean;
  blindGuessesCount: number;
  kcstReflection: string | null;
}

export interface MathCampaignInfo {
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  currentWeekNumber: number;
  phase: MathPhaseSpec;
  todaySchedule: WeeklyRoleScheduleItem;
}

export interface MathStatsDTO {
  totalSessionsCompleted: number;
  fridaySessionsCompleted: number;
  estimatedStudyHours: number;
  targetTotalHours: number;
  weeksCompletedCount: number;
  formulaSheetsCreatedCount: number;
  theoremsMasteredCount: number;
  dueErrorsCount: number;
  dueFormulasCount: number;
  activeErrorsCount: number;
  masteredErrorsCount: number;
  redStarredCount: number;
  kcstCounts: Record<MathErrorCode, number>;
  latestPreliNet35: number | null;
  latestWrittenCombined100: number | null;
  writtenFiveMarkTotal: number;
}

export interface MathWorkspacePayload {
  todayLogical: string;
  campaignStartDate: string;
  campaign: MathCampaignInfo;
  dailyLog: MathDailyLogDTO;
  dueErrors: MathErrorItemDTO[];
  dueFormulas: MathErrorItemDTO[];
  allVaultItems: MathErrorItemDTO[];
  weekProgressMap: Record<number, MathWeekProgressDTO>;
  theoremsDoneMap: Record<string, boolean>;
  mocks: MathMockLogDTO[];
  recommendedInterleavedClusters: MathSyllabusClusterKey[];
  stats: MathStatsDTO;
}

export interface ParsedMathAuditImportItem {
  itemKind: MathVaultItemKind;
  syllabusCluster: MathSyllabusClusterKey;
  errorCode: MathErrorCode;
  sourceRef: string;
  problemCue: string;
  selfExplanation: string;
  correctStrategy: string;
  shortcutBreakNote: string;
}

export interface ParsedMathAuditImport {
  writtenPresentationNote: string;
  items: ParsedMathAuditImportItem[];
}
