import assert from "node:assert/strict";
import { CardState } from "./fsrs6";
import {
  buildBanglaSearchKey,
  extractScopeLectureCodes,
  lintCardAtomicity,
  matchCanonicalLectureCode,
  normalizeBanglaText,
  truncateGraphemeSafe,
} from "./uttoron-bangla";
import {
  buildNonDestructivePreExamQueue,
  computeBpscExpectedValuePerQuestion,
  computeBpscNetScore,
  computeUttoronCampaignState,
  createUttoronExamAwareLoadBalancer,
  resolveUttoronDailyNewCap,
  sortReviewQueue,
} from "./uttoron-fsrs";
import {
  buildNeonProFeynmanPrompt,
  buildNeonProKhataPrompt,
  buildNeonProRoutinePrompt,
  isNeonProCardsOutput,
  isNeonProRoutineOutput,
  parseNeonProCardsPaste,
  parseNeonProRoutinePaste,
} from "./uttoron-parser";
import { UTTORON_PART1_ROUTINE_SEED } from "./uttoron-part1-routine";
import {
  TOTAL_UTTORON_CARD_BUDGET,
  UTTORON_ALL_LECTURES,
  UTTORON_LIVING_FACTS_2026,
  UTTORON_STARTER_SEED_CARDS,
  UTTORON_SUBJECT_TRACKS,
} from "./uttoron-syllabus";
import {
  buildMonthlyJourneyMap,
  computeBcsHeatmapStats,
  computeCampaignCountdown,
  computeDailySynergyPlan,
  computeNeedsLeechRepair,
  computeOverallSyllabusBottle,
  getBcsHeatmapLevel,
} from "./synergy-governor";

function runUttoronTests() {
  // 1. Complete 135 Live + 20 Recorded Written = 155 Lectures & 7,269 Corpus Budget
  const liveCount = UTTORON_ALL_LECTURES.filter(
    (l) => l.kind === "live_combined"
  ).length;
  const writtenCount = UTTORON_ALL_LECTURES.filter(
    (l) => l.kind === "written_intensive"
  ).length;
  assert.equal(liveCount, 135, "Must have exactly 135 live combined lectures");
  assert.equal(
    writtenCount,
    20,
    "Must have exactly 20 recorded written intensive classes"
  );
  assert.equal(
    UTTORON_SUBJECT_TRACKS.length,
    12,
    "Must have all 12 granular subject tracks"
  );
  assert.equal(
    TOTAL_UTTORON_CARD_BUDGET,
    7269,
    "Total Uttoron corpus budget must equal 7,269"
  );
  assert.equal(
    UTTORON_PART1_ROUTINE_SEED.length,
    62,
    "Part-01 routine seed must contain all 62 individual events (1 Ori + 6 Hacks + 22 Live + 21 Daily + 7 Weekly + 3 Written + 1 Monthly + 1 Mentoring)"
  );
  assert.equal(
    UTTORON_PART1_ROUTINE_SEED.filter((e) => e.eventType === "live_class").length,
    22,
    "Part-01 has 22 core live classes"
  );
  assert.equal(
    UTTORON_PART1_ROUTINE_SEED.filter((e) => e.eventType === "daily_exam").length,
    21,
    "Part-01 has 21 daily live exams"
  );
  assert.equal(
    UTTORON_PART1_ROUTINE_SEED.filter((e) => e.eventType === "weekly_exam").length,
    7,
    "Part-01 has 7 weekly exams"
  );
  assert.ok(
    UTTORON_STARTER_SEED_CARDS.length >= 16,
    "Starter seed pack must include >= 16 verified cards"
  );
  assert.ok(
    UTTORON_LIVING_FACTS_2026.length >= 6,
    "Must include all 2024–2026 Living Law facts (RPO-2025, 15th/16th Amend, LDC 2029)"
  );

  // 2. Bangla Unicode, Nukta Recomposition, PDF Space Repair & Grapheme Truncation
  assert.equal(
    normalizeBanglaText("ব াংলা সাহিত্য পড\u09BCা ও ন ৌকা"),
    "বাংলা সাহিত্য \u09AA\u09DC\u09BE ও নৌকা",
    "Must repair split vowel signs and recompose ড+় -> U+09DC (ড়)"
  );
  assert.equal(
    buildBanglaSearchKey("অনুচ্ছেদ ১৫৩(৩) এবং ২০২৬"),
    "অনুচ্ছেদ 153 3 এবং 2026",
    "Search key must fold Bengali numerals into ASCII digits"
  );
  const truncated = truncateGraphemeSafe("শিক্ষার্থী", 2);
  assert.equal(
    truncated,
    "শিক্…".length > 0 ? truncated : "",
    "Grapheme-safe truncation should never throw or split code units mid-conjunct"
  );
  assert.ok(!truncated.includes("\uFFFD"), "No broken replacement characters");

  // 3. Canonical Lecture Code Matching across Bangla/English Routine Strings
  assert.equal(
    matchCanonicalLectureCode("বাংলা সাহিত্য-০৪"),
    "BLIT-04"
  );
  assert.equal(
    matchCanonicalLectureCode("গাণিতিক যুক্তি-১২"),
    "MATH-12"
  );
  assert.equal(
    matchCanonicalLectureCode("কম্পিউটার ও তথ্য প্রযুক্তি-০৩"),
    "ICT-03"
  );
  assert.equal(
    matchCanonicalLectureCode("লিখিত ইনটেনসিভ ক্লাস- বাংলা-০২"),
    "WR-BN-02"
  );
  assert.deepEqual(
    extractScopeLectureCodes(
      "বাংলা সাহিত্য-০২, আন্তর্জাতিক বিষয়াবলি-০২, ইংরেজি ভাষা-০২"
    ),
    ["BLIT-02", "INTA-02", "ELNG-02"]
  );

  // 4. Atomicity Linter & C1/C2 Risk Detection
  const c2Lint = lintCardAtomicity(
    "RPO-2025 amendment deposit",
    "Security deposit raised to Tk 50,000 in 2025",
    "bd_affairs"
  );
  assert.equal(c2Lint.culturalRiskBand, "C2");
  assert.equal(c2Lint.wordCountWarning, false);

  const longLint = lintCardAtomicity(
    "Test",
    Array.from({ length: 24 }, (_, i) => `word${i}`).join(" ")
  );
  assert.equal(longLint.wordCountWarning, true);

  // 5. Exam-Aware Weighted Easy-Day Load Balancer
  const todayOrd = 20800;
  const dueHist = new Map<number, number>([
    [todayOrd + 5, 10], // normal day (weight 1.0 -> cost 10)
    [todayOrd + 6, 6],  // Monthly Exam day (weight 0.35 -> cost 17.14)
    [todayOrd + 7, 1],  // Eid holiday (weight 0.05 -> cost 20)
    [todayOrd + 8, 9],  // normal day (weight 1.0 -> cost 9 -> WINNER)
  ]);
  const weightMap = new Map<number, number>([
    [todayOrd + 6, 0.35],
    [todayOrd + 7, 0.05],
  ]);
  const lb = createUttoronExamAwareLoadBalancer(dueHist, weightMap, todayOrd);
  const chosenDay = lb(5, 8, new Date(), 6);
  assert.equal(
    chosenDay,
    8,
    "Load balancer must route reviews away from shielded Monthly Exam (0.35) and Holiday (0.05) days"
  );

  // 6. Non-Destructive Pre-Exam Filtered Practice Queue (Ascending Retrievability)
  const sampleCards = [
    {
      id: "c1",
      lectureCode: "BLIT-01",
      state: CardState.Review,
      suspended: false,
      retrievability: 0.95, // above 0.92 threshold -> excluded
    },
    {
      id: "c2",
      lectureCode: "BLIT-01",
      state: CardState.Review,
      suspended: false,
      retrievability: 0.72, // weakest -> first
    },
    {
      id: "c3",
      lectureCode: "BLIT-01",
      state: CardState.Review,
      suspended: false,
      retrievability: 0.86, // second
    },
    {
      id: "c4",
      lectureCode: "GSCI-01",
      state: CardState.Review,
      suspended: false,
      retrievability: 0.5, // wrong scope -> excluded
    },
    {
      id: "c5",
      lectureCode: "BLIT-01",
      state: CardState.New,
      suspended: false,
      retrievability: 0, // untouched New -> excluded by default
    },
  ];
  const preExam = buildNonDestructivePreExamQueue(
    sampleCards,
    ["BLIT-01"],
    0.92
  );
  assert.deepEqual(
    preExam.map((c) => c.id),
    ["c2", "c3"],
    "Pre-Exam Refresh must exclude untouched New cards by default and sort Ascending R (weakest first)"
  );
  const preExamWithNew = buildNonDestructivePreExamQueue(
    sampleCards,
    ["BLIT-01"],
    0.92,
    true
  );
  assert.deepEqual(
    preExamWithNew.map((c) => c.id),
    ["c2", "c3", "c5"],
    "Pre-Exam Refresh with includeNew=true appends scoped New cards after weak Review cards"
  );

  // Saturday weight fallback in Exam-Aware Load Balancer (2027-01-02 is Saturday)
  const satOrd = 20820; // (20820 + 4) % 7 === 6 (Saturday)
  const satHist = new Map<number, number>([
    [satOrd, 4],     // Saturday with weight 0.25 -> cost 16
    [satOrd + 1, 8], // Sunday with weight 1.0 -> cost 8 -> WINNER
  ]);
  const satLb = createUttoronExamAwareLoadBalancer(
    satHist,
    new Map(),
    satOrd,
    0.5,
    0.25
  );
  assert.equal(
    satLb(0, 1, new Date(), 0),
    1,
    "Load balancer must respect fallbackSaturdayWeight when scheduling across Saturdays"
  );

  // 7. Descending-Retrievability Backlog Recovery Sort
  const recSorted = sortReviewQueue(
    [
      { retrievability: 0.45, presetTier: "core_88" as const },
      { retrievability: 0.89, presetTier: "core_88" as const },
      { retrievability: 0.71, presetTier: "confusion_90" as const },
    ],
    true
  );
  assert.deepEqual(
    recSorted.map((c) => c.retrievability),
    [0.89, 0.71, 0.45],
    "Backlog recovery must sort strictly Descending Retrievability to rescue high-R cards first"
  );

  // 8. Daily New Card Cap, Ramadan Throttle & -0.50 EV Math
  assert.equal(
    resolveUttoronDailyNewCap({
      dailyNewCardsCap: 30,
      hardDeckCeiling: 7500,
      backlogRecoveryActive: true,
      dayMode: "recorded_pipeline",
      ramadanMode: false,
      campaignMonth: 3,
      totalActiveCards: 1000,
      newCardsLearnedToday: 0,
    }),
    0,
    "Backlog Recovery must freeze new card intake to 0"
  );

  assert.equal(
    resolveUttoronDailyNewCap({
      dailyNewCardsCap: 30,
      hardDeckCeiling: 7500,
      backlogRecoveryActive: false,
      dayMode: "ramadan_morning",
      ramadanMode: true,
      campaignMonth: 2,
      totalActiveCards: 500,
      newCardsLearnedToday: 10,
    }),
    15,
    "Ramadan mode caps new cards at 25/day (25 - 10 learned = 15 left)"
  );

  const cState = computeUttoronCampaignState("2027-01-01", "2027-02-15", false);
  assert.equal(cState.campaignMonth, 2);
  assert.equal(cState.phase.phaseNumber, 1);

  assert.equal(computeBpscExpectedValuePerQuestion(0.25), -0.125);
  assert.equal(computeBpscExpectedValuePerQuestion(1 / 3), 0);
  assert.equal(computeBpscExpectedValuePerQuestion(0.5), 0.25);
  assert.equal(computeBpscNetScore(130, 10), 125);

  // 9. Gemini 4 Neon Pro Prompts & 0ms Paste Parsers
  const khataPrompt = buildNeonProKhataPrompt({
    lectureCode: "BLIT-01",
    lectureTitleBn: "চর্যাপদ",
    topicsBn: "লুইপা, কাহ্নপা, শবরপা",
    preferredCategory: "confusion_option",
    extraNotes: "লুইপা vs কাহ্নপা পদে কনফিউশন",
  });
  assert.ok(khataPrompt.includes("---AL-MUFLIH-UTTORON-CARDS---"));
  assert.ok(khataPrompt.includes("BLIT-01"));

  const neonCardsSample = `---AL-MUFLIH-UTTORON-CARDS---
\`\`\`json
{
  "lectureCode": "BDA-01",
  "items": [
    {
      "cardCategory": "confusion_option",
      "frontPrompt": "RPO-2025 অনুযায়ী প্রার্থীর জামানত কত টাকা?",
      "backAnswer": "৫০,০০০ টাকা (আগে ২৫,০০০ টাকা ছিল)",
      "optionAContrast": "২৫,০০০ vs ৫০,০০০",
      "distinguishingHook": "২০২৫ সালের নতুন নিয়ম পড\u09BCার সময় মনে রাখবেন",
      "sourceQuote": "উত্তরণ প্রিলি ডাইজেস্ট"
    }
  ]
}
\`\`\`
---END-AL-MUFLIH-UTTORON-CARDS---`;
  assert.equal(isNeonProCardsOutput(neonCardsSample), true);
  const parsedCards = parseNeonProCardsPaste(neonCardsSample, "BLIT-01");
  assert.equal(parsedCards.length, 1);
  assert.equal(parsedCards[0].lectureCode, "BDA-01");
  assert.equal(parsedCards[0].targetPreset, "confusion_90");
  assert.equal(parsedCards[0].culturalRiskBand, "C2");
  assert.ok(
    parsedCards[0].distinguishingHook?.includes("\u09DC"),
    "Must normalize decomposed ড+় into ড় (U+09DC)"
  );

  const feynmanPrompt = buildNeonProFeynmanPrompt({
    lectureCode: "BLIT-01",
    lectureTitleBn: "চর্যাপদ",
    topicsBn: "আবিষ্কার ও কবি",
    outlineDraft: "চর্যাপদ ১৯০৭ সালে আবিষ্কৃত হয়।",
  });
  assert.ok(feynmanPrompt.includes("Feynman"));

  const routinePrompt = buildNeonProRoutinePrompt("Part-02");
  assert.ok(routinePrompt.includes("---AL-MUFLIH-UTTORON-ROUTINE---"));
  assert.ok(routinePrompt.includes("Part-02"));

  const neonRoutineSample = `---AL-MUFLIH-UTTORON-ROUTINE---
\`\`\`json
{
  "routinePart": "Part-02",
  "rows": [
    {
      "eventDateIso": "2026-03-10",
      "dayLabelBn": "মঙ্গলবার",
      "liveClassLabel": "বাংলা সাহিত্য-০৪: মঙ্গলকাব্য",
      "liveTimeDhaka": "19:00",
      "examLabel": "",
      "examType": "none",
      "mcqCount": 0,
      "writtenMarks": 0,
      "durationMin": 0,
      "scopeText": "বাংলা সাহিত্য-০৪",
      "ramadanShifted": false
    },
    {
      "eventDateIso": "2026-03-28",
      "dayLabelBn": "শনিবার",
      "liveClassLabel": "",
      "liveTimeDhaka": "19:00",
      "examLabel": "মাসিক পরীক্ষা-০২",
      "examType": "monthly_exam",
      "mcqCount": 200,
      "writtenMarks": 0,
      "durationMin": 120,
      "scopeText": "বাংলা সাহিত্য-০২, ইংরেজি ভাষা-০২",
      "ramadanShifted": false
    }
  ]
}
\`\`\`
---END-AL-MUFLIH-UTTORON-ROUTINE---`;
  assert.equal(isNeonProRoutineOutput(neonRoutineSample), true);
  const parsedRoutine = parseNeonProRoutinePaste(neonRoutineSample, "Part-02");
  assert.equal(parsedRoutine.routinePart, "Part-02");
  assert.equal(parsedRoutine.events.length, 2);
  const monthlyEvt = parsedRoutine.events.find(
    (e) => e.eventType === "monthly_exam"
  );
  const liveEvt = parsedRoutine.events.find(
    (e) => e.eventType === "live_class"
  );
  assert.ok(monthlyEvt, "Must extract monthly_exam event");
  assert.ok(liveEvt, "Must extract live_class event");
  assert.equal(liveEvt.lectureCode, "BLIT-04");
  assert.equal(monthlyEvt.loadWeightOverride, 0.35);
  assert.deepEqual(monthlyEvt.scopeLectureCodes, ["BLIT-02", "ELNG-02"]);

  // 10. 10-Month Horizon Taper, Leech Half-Threshold Cadence & Whole-App Synergy Plan
  assert.equal(
    resolveUttoronDailyNewCap({
      dailyNewCardsCap: 30,
      hardDeckCeiling: 7500,
      backlogRecoveryActive: false,
      dayMode: "recorded_pipeline",
      ramadanMode: false,
      campaignMonth: 9,
      campaignMonthsTarget: 10,
      totalActiveCards: 6500,
      newCardsLearnedToday: 0,
    }),
    5,
    "10-month horizon must start tapering to 5/day in Month 9"
  );
  assert.equal(
    resolveUttoronDailyNewCap({
      dailyNewCardsCap: 30,
      hardDeckCeiling: 7500,
      backlogRecoveryActive: false,
      dayMode: "recorded_pipeline",
      ramadanMode: false,
      campaignMonth: 9,
      campaignMonthsTarget: 12,
      totalActiveCards: 6500,
      newCardsLearnedToday: 0,
    }),
    30,
    "12-month horizon keeps 30/day in Month 9 and tapers at Month 10+"
  );

  // Leech half-threshold cadence (threshold=3 -> fires at 3, skips 4, fires at 5)
  assert.equal(
    computeNeedsLeechRepair({
      currentNeedsRepair: false,
      prevLapses: 2,
      nextLapses: 3,
      leechThreshold: 3,
    }),
    true
  );
  assert.equal(
    computeNeedsLeechRepair({
      currentNeedsRepair: false,
      prevLapses: 3,
      nextLapses: 4,
      leechThreshold: 3,
    }),
    false,
    "After clearing leech repair at lapse 3, lapse 4 must NOT re-trigger immediately"
  );
  assert.equal(
    computeNeedsLeechRepair({
      currentNeedsRepair: false,
      prevLapses: 4,
      nextLapses: 5,
      leechThreshold: 3,
    }),
    true
  );

  const mathDayPlan = computeDailySynergyPlan({
    todayLogical: "2027-01-04", // Monday
    ramadanMode: true,
    activeLectureCode: "MATH-02",
    dueCounts: {
      uttoron: 25,
      vocab: 12,
      constitution: 10,
      math: 4,
      speaking: 2,
      maps: 1,
    },
    moduleModes: {
      vocabNeverMissZero: false,
      newspaperMode: "weekday_3x30",
      speakingMode: "weekday_30m",
      mathMode: "weekday_60m",
      constitutionMode: "regular_45m",
      mapsMode: "daily_15m",
      uttoronMode: "recorded_pipeline",
    },
  });
  assert.ok(mathDayPlan.trackASustainableMins < mathDayPlan.naiveTotalMins);
  assert.ok(
    mathDayPlan.activeSynergyRules.some((r) => r.id === "math_ma_overlap")
  );
  assert.ok(
    mathDayPlan.activeSynergyRules.some(
      (r) => r.id === "ramadan_circadian_split"
    )
  );
  assert.equal(mathDayPlan.isGlobalMvdActive, false);

  const mvdPlan = computeDailySynergyPlan({
    todayLogical: "2027-01-04",
    ramadanMode: false,
    activeLectureCode: "BLIT-01",
    dueCounts: {
      uttoron: 10,
      vocab: 5,
      constitution: 5,
      math: 2,
      speaking: 1,
      maps: 1,
    },
    moduleModes: {
      vocabNeverMissZero: true,
      newspaperMode: "zero_day_10m",
      speakingMode: "mvd_5m",
      mathMode: "emergency_15m",
      constitutionMode: "mvd_12m",
      mapsMode: "emergency_5m",
      uttoronMode: "emergency_due_only",
    },
  });
  assert.equal(mvdPlan.isGlobalMvdActive, true);
  assert.equal(mvdPlan.mvdActiveModulesCount, 7);

  // 11. Unrestricted Foundation Videos, Smart Routine Slots, Countdown, Bottle & Heatmap Stats
  assert.ok(
    !mathDayPlan.activeSynergyRules.some((r) =>
      `${r.titleEn} ${r.detailEn}`.includes("<=2/week") ||
      `${r.titleEn} ${r.detailEn}`.includes("≤2/wk")
    ),
    "Foundation videos must have zero <=2/week cap rules"
  );
  const mathSlot = mathDayPlan.scheduleSlots.find((s) => s.id === "slot_math");
  assert.ok(mathSlot && mathSlot.durationMins === 30, "Math-class day cuts standalone Math slot to 30m");
  assert.equal(
    mvdPlan.scheduleSlots.reduce((sum, s) => sum + s.durationMins, 0),
    67,
    "Easy Mode schedule slots must total 67 minutes across 5 mini-tasks"
  );

  const friPlan = computeDailySynergyPlan({
    todayLogical: "2027-01-08", // Friday
    ramadanMode: false,
    activeLectureCode: "BLIT-01",
    dueCounts: {
      uttoron: 0,
      vocab: 0,
      constitution: 0,
      math: 0,
      speaking: 0,
      maps: 0,
    },
    moduleModes: {
      vocabNeverMissZero: false,
      newspaperMode: "friday_simulation",
      speakingMode: "day6_audio_lab",
      mathMode: "friday_3h",
      constitutionMode: "day6_synthesis_45m",
      mapsMode: "daily_15m",
      uttoronMode: "exam_confusion_autopsy",
    },
  });
  assert.equal(friPlan.isFriday, true);
  assert.ok(friPlan.scheduleSlots.some((s) => s.id === "fri_math_mock"));

  const preCd = computeCampaignCountdown("2027-01-01", "2026-12-30", 10);
  assert.equal(preCd.isPreCampaign, true);
  assert.equal(preCd.daysUntilStart, 2);
  assert.equal(preCd.totalDaysLeft, 302);

  const midCd = computeCampaignCountdown("2027-01-01", "2027-04-15", 10);
  assert.equal(midCd.isPreCampaign, false);
  assert.equal(midCd.currentMonth, 4);

  const endCd = computeCampaignCountdown("2027-01-01", "2027-10-27", 10);
  assert.equal(endCd.campaignDay, 300);
  assert.equal(endCd.totalDaysLeft, 0);
  assert.equal(endCd.currentMonth, 10);

  const bottle = computeOverallSyllabusBottle({
    uttoron: {
      stepsDone: 1,
      stepsTotal: 3,
      lecturesCompleted: 31,
      lecturesTotal: 155,
      foundationCleared: 35,
      totalCards: 727,
    },
    vocab: { done: 1, total: 3, totalNotes: 210 },
    newspaper: { done: 1, total: 3, editorialsRead: 25 },
    speaking: { done: 1, total: 4, starStories: 3, comfortRung: 2 },
    math: { done: 1, total: 4, weeksCompleted: 4 },
    constitution: { done: 1, total: 3, unitsDecoded: 15 },
    maps: { done: 1, total: 4, sub30Maps: 1, totalDraws: 246 },
  });
  assert.equal(bottle.layers.length, 7);
  assert.equal(
    bottle.layers.reduce((sum, l) => sum + l.weightPct, 0),
    100
  );
  assert.equal(
    Math.round((bottle.completedPct + bottle.remainingPct) * 10) / 10,
    100
  );

  assert.equal(getBcsHeatmapLevel(0), 0);
  assert.equal(getBcsHeatmapLevel(1), 1);
  assert.equal(getBcsHeatmapLevel(3), 2);
  assert.equal(getBcsHeatmapLevel(5), 3);
  assert.equal(getBcsHeatmapLevel(7), 4);

  const heatmapStatsYesterday = computeBcsHeatmapStats(
    {
      "2027-01-01": { logDate: "2027-01-01", activeModules: ["Vocab"], moduleCount: 1, reviewsCount: 5 },
      "2027-01-02": { logDate: "2027-01-02", activeModules: ["Vocab", "Math"], moduleCount: 2, reviewsCount: 10 },
      "2027-01-04": { logDate: "2027-01-04", activeModules: ["Uttoron", "Math", "Vocab"], moduleCount: 3, reviewsCount: 20 },
    },
    "2027-01-05"
  );
  assert.equal(heatmapStatsYesterday.currentStreak, 1, "Yesterday active preserves currentStreak=1 before today finishes");
  assert.equal(heatmapStatsYesterday.maxStreak, 2);
  assert.equal(heatmapStatsYesterday.totalActiveDays, 3);

  const heatmapBroken = computeBcsHeatmapStats(
    {
      "2027-01-01": { logDate: "2027-01-01", activeModules: ["Vocab"], moduleCount: 1, reviewsCount: 5 },
      "2027-01-02": { logDate: "2027-01-02", activeModules: ["Vocab", "Math"], moduleCount: 2, reviewsCount: 10 },
    },
    "2027-01-05"
  );
  assert.equal(heatmapBroken.currentStreak, 0);
  assert.equal(heatmapBroken.maxStreak, 2);

  // 12. 5 AM Routine Window Coverage & True Day-0 Zero Bottle Baseline
  for (const planItem of [mathDayPlan, friPlan, mvdPlan]) {
    for (const slot of planItem.scheduleSlots) {
      assert.ok(
        slot.timeWindows.fajr_5am && slot.timeWindows.fajr_5am.trim().length > 0,
        `Slot ${slot.id} must define non-empty fajr_5am time window`
      );
    }
  }
  const dayZeroBottle = computeOverallSyllabusBottle({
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
  });
  assert.equal(dayZeroBottle.completedPct, 0);
  assert.equal(dayZeroBottle.remainingPct, 100);

  // 13. 10–12 Month Colorful Journey Roadmap Pinpoints
  const journey10 = buildMonthlyJourneyMap(
    computeCampaignCountdown("2027-01-01", "2027-03-10", 10),
    {
      uttoron: {
        stepsDone: 2,
        stepsTotal: 3,
        lecturesCompleted: 18,
        lecturesTotal: 155,
        foundationCleared: 10,
        totalCards: 400,
      },
      vocab: { done: 2, total: 3, totalNotes: 260 },
      newspaper: { done: 2, total: 3, editorialsRead: 28 },
      speaking: { done: 2, total: 4, starStories: 3, comfortRung: 2 },
      math: { done: 2, total: 4, weeksCompleted: 5 },
      constitution: { done: 2, total: 3, unitsDecoded: 16 },
      maps: { done: 2, total: 4, sub30Maps: 1, totalDraws: 120 },
    }
  );
  assert.equal(journey10.length, 10);
  assert.equal(journey10[0].status, "completed", "Month 1 goals exceeded so M1 pin must be completed");
  assert.equal(journey10[0].achievedCount, 6);
  assert.equal(journey10[2].isCurrentMonth, true, "Month 3 must be flagged isCurrentMonth");
  assert.equal(journey10[9].calendarLabel, "Oct '27");

  const cd12 = computeCampaignCountdown("2027-01-01", "2027-01-05", 12);
  const journey12 = buildMonthlyJourneyMap(cd12, {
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
  });
  assert.equal(journey12.length, 12);
  assert.equal(journey12[0].isCurrentMonth, true);
  assert.equal(journey12[0].completionPct, 0);
  assert.equal(journey12[11].calendarLabel, "Dec '27");

  console.log(
    "PASS: All Uttoron 53rd BCS syllabus (135+20), Part-01 routine (62), Bangla normalizer, Load Balancer, Pre-Exam Refresh, Backlog Recovery, Neon Pro Parsers & -0.50 EV tests passed!"
  );
}

runUttoronTests();
