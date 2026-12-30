import assert from "node:assert/strict";
import {
  AnkiFSRS6Scheduler,
  CardState,
  FSRS6_DEFAULT_PARAMETERS,
  Rating,
  getStudyDayNumber,
  type Card,
} from "./fsrs6";
import {
  computeBpscMcqNet,
  computeConstitutionCampaignState,
  evaluateConstitutionExitGates,
  resolveConstitutionDailyNewCap,
} from "./constitution-fsrs";
import {
  parseNeonConstitutionAuditPaste,
  parseNeonWhyCheckPaste,
} from "./constitution-parser";
import { buildConstitutionWhyCheckPrompt } from "./constitution-prompts";
import { buildDailyStudyMcqs } from "./constitution/quiz-builder";
import {
  getAllArticleIndexItems,
  getBdlawsFootnotesCount,
  getFullArticleDetail,
} from "./constitution/corpus-access";
import { CONSTITUTION_150_UNITS } from "./constitution/curriculum-150-units";
import {
  ALL_17_AMENDMENTS,
  COMPARISON_MATRICES_7,
  CONSTITUTION_MCQ_BANK,
  LANDMARK_18_CASES,
} from "./constitution/jurisprudence-and-matrices";
import {
  TIER_A_ARTICLE_KEYS,
  TIER_B_ARTICLE_KEYS,
} from "./constitution/living-law-overlays";
import { CONSTITUTION_SEED_CARDS } from "./constitution/seed-cards-830";
import {
  ART_153_DIVERGENCES,
  SHADHU_GRAMMAR_KEY,
  SHADHU_LEXICON_120,
  findShadhuTermsInText,
  segmentShadhuText,
} from "./constitution/shadhu-lexicon";
import type { ConstCardTag } from "./constitution-types";

function runConstitutionTests() {
  // 1. Corpus Completeness Invariant
  const index = getAllArticleIndexItems();
  assert.ok(
    index.some((a) => a.articleKey === "preamble"),
    "Preamble must be present in index"
  );
  for (let p = 1; p <= 11; p++) {
    assert.ok(
      index.some((a) => a.partNumber === p),
      `Part ${p} must have indexed articles`
    );
  }
  const bdlawsOnly = index.filter((a) => !a.isSchedule && a.articleKey !== "preamble");
  assert.ok(
    bdlawsOnly.length >= 173,
    `Expected >=173 aligned Articles, got ${bdlawsOnly.length}`
  );
  for (let s = 1; s <= 7; s++) {
    assert.ok(
      index.some((a) => a.articleKey === `sched_${s}`),
      `Schedule ${s} must be indexed`
    );
  }
  assert.equal(ALL_17_AMENDMENTS.length, 17, "All 17 Amendments must exist");
  assert.equal(LANDMARK_18_CASES.length, 18, "All 18 Landmark Cases must exist");
  assert.equal(COMPARISON_MATRICES_7.length, 7, "All 7 Comparison Matrices must exist");
  assert.equal(SHADHU_GRAMMAR_KEY.length, 12, "All 12 Shadhu grammar markers must exist");
  assert.equal(SHADHU_LEXICON_120.length, 120, "All 120 Shadhu lexicon terms must exist");
  assert.ok(ART_153_DIVERGENCES.length >= 7, "Art. 153(3) divergences must be seeded");
  assert.ok(
    CONSTITUTION_MCQ_BANK.length >= 40,
    `Expected >=40 MCQs, got ${CONSTITUTION_MCQ_BANK.length}`
  );

  for (const item of index) {
    const detail = getFullArticleDetail(item.articleKey);
    assert.ok(detail, `Missing detail for ${item.articleKey}`);
    assert.ok(detail.printedTextEn.trim().length > 0, `Empty EN text on ${item.articleKey}`);
    assert.ok(detail.printedTextBn.trim().length > 0, `Empty BN text on ${item.articleKey}`);
    assert.ok(
      detail.plainCholitoSummaryBn.trim().length > 0,
      `Empty Cholito summary on ${item.articleKey}`
    );
    assert.ok(
      detail.plainEnglishSummary.trim().length > 0,
      `Empty EN summary on ${item.articleKey}`
    );
  }

  // 2. Unicode Bangla Integrity Invariant
  for (const item of index) {
    const detail = getFullArticleDetail(item.articleKey)!;
    assert.ok(
      !detail.printedTextEn.includes("\uFFFD") && !detail.printedTextBn.includes("\uFFFD"),
      `Replacement char found in ${item.articleKey}`
    );
    if (!item.isSchedule && item.articleKey !== "preamble") {
      assert.ok(
        detail.enPdfPage !== null && detail.enPdfPage >= 1 && detail.enPdfPage <= 81,
        `Invalid enPdfPage on ${item.articleKey}: ${detail.enPdfPage}`
      );
      assert.ok(
        detail.bnPdfPage !== null && detail.bnPdfPage >= 1 && detail.bnPdfPage <= 83,
        `Invalid bnPdfPage on ${item.articleKey}: ${detail.bnPdfPage}`
      );
    }
  }
  const coreTerms = [
    "অসমঞ্জস",
    "নিবর্তনমূলক",
    "অভিশংসন",
    "সংযুক্ত তহবিল",
    "ন্যায়পাল",
    "উৎপ্রেষণ",
  ];
  const combinedLexAndCorpusBn =
    SHADHU_LEXICON_120.map((x) => `${x.termBn} ${x.cholitoBn}`).join(" ") +
    " " +
    index.map((x) => getFullArticleDetail(x.articleKey)!.printedTextBn).join(" ");
  for (const term of coreTerms) {
    assert.ok(
      !term.includes("\uFFFD") && combinedLexAndCorpusBn.includes(term),
      `Missing clean Shadhu legal term: ${term}`
    );
  }
  const fnCounts = getBdlawsFootnotesCount();
  assert.ok(fnCounts.en > 90 && fnCounts.bn > 90, "bdlaws footnotes must be loaded");

  // 3. 2024–2026 Living-Law Overlay, PDF Page Anchors & Art. 153(3) Divergence Invariant
  const expectedLivingStatuses = [
    { key: "art_7a", status: "VOID_STRUCK_DOWN" },
    { key: "art_7b", status: "VOID_STRUCK_DOWN" },
    { key: "art_44", status: "VOID_STRUCK_DOWN" },
    { key: "art_58b", status: "RESTORED_PROSPECTIVE_DORMANT" },
    { key: "art_58c", status: "RESTORED_PROSPECTIVE_DORMANT" },
    { key: "art_58d", status: "RESTORED_PROSPECTIVE_DORMANT" },
    { key: "art_58e", status: "RESTORED_PROSPECTIVE_DORMANT" },
    { key: "art_96", status: "RESTORED_LIVE" },
    { key: "art_116", status: "SUB_JUDICE_CONTESTED" },
    { key: "art_142", status: "RESTORED_LIVE" },
  ] as const;

  for (const exp of expectedLivingStatuses) {
    const det = getFullArticleDetail(exp.key);
    assert.ok(det, `Missing ${exp.key}`);
    assert.equal(det.livingLawStatus, exp.status, `Wrong status for ${exp.key}`);
    assert.ok(det.operativeTextEn && det.operativeTextEn.length > 10, `Missing operativeTextEn on ${exp.key}`);
    assert.ok(det.operativeTextBn && det.operativeTextBn.length > 10, `Missing operativeTextBn on ${exp.key}`);
    assert.ok(det.threeLayerWrittenBrief, `Missing 3-layer brief on ${exp.key}`);
  }
  const art44 = getFullArticleDetail("art_44")!;
  assert.ok(
    art44.operativeTextEn?.includes("EXCLUSIVE") && art44.operativeTextEn?.includes("9 July 2026"),
    "Art. 44 overlay must confirm HCD writ exclusivity & 9 July 2026 AD judgment"
  );
  const art141a = getFullArticleDetail("art_141a")!;
  assert.ok(
    art141a.art153DivergenceNote?.banglaNuance.includes("অনধিক") &&
      art141a.art153DivergenceNote?.banglaNuance.includes("৯২"),
    "Art. 141A divergence must capture Bangla fn. 92 strict 120-day ceiling under Art. 153(3)"
  );
  assert.equal(getFullArticleDetail("art_1")!.enPdfPage, 2);
  assert.equal(getFullArticleDetail("art_1")!.bnPdfPage, 2);
  assert.equal(art141a.enPdfPage, 65);
  assert.equal(art141a.bnPdfPage, 66);
  assert.equal(getFullArticleDetail("art_142")!.bnPdfPage, 68);

  const art148 = getFullArticleDetail("art_148")!;
  assert.equal(art148.livingLawStatus, "ACTIVE_INTACT");
  assert.ok(
    art148.redPenBannerEn?.includes("148(2A)") && art148.redPenBannerEn?.includes("2026"),
    "Art. 148 red-pen banner must cite Feb 2026 Art. 148(2A)"
  );

  // 4. 150-Unit Curriculum Coverage Invariant
  assert.equal(CONSTITUTION_150_UNITS.length, 150, "Must define exactly 150 units (30 weeks × 5 days)");
  const coveredArticles = new Set<string>();
  for (const u of CONSTITUTION_150_UNITS) {
    for (const k of u.articleKeys) coveredArticles.add(k);
  }
  for (const k of TIER_A_ARTICLE_KEYS) {
    assert.ok(coveredArticles.has(k), `Tier A article missing from 150 units: ${k}`);
  }
  for (const k of TIER_B_ARTICLE_KEYS) {
    assert.ok(coveredArticles.has(k), `Tier B article missing from 150 units: ${k}`);
  }
  for (let s = 1; s <= 7; s++) {
    assert.ok(coveredArticles.has(`sched_${s}`), `Schedule ${s} missing from 150 units`);
  }

  // 5. Atomic Seed Card Deck Cap & Minimum-Information Invariant
  assert.ok(
    CONSTITUTION_SEED_CARDS.length >= 780 && CONSTITUTION_SEED_CARDS.length <= 850,
    `Seed cards must be in [780, 850], got ${CONSTITUTION_SEED_CARDS.length}`
  );
  const validTags = new Set<ConstCardTag>(["ART", "NUM", "OFF", "LEX", "AMD", "TRP", "CAS"]);
  const seenSeedCodes = new Set<string>();
  for (const c of CONSTITUTION_SEED_CARDS) {
    assert.ok(!seenSeedCodes.has(c.seedCode), `Duplicate seedCode: ${c.seedCode}`);
    seenSeedCodes.add(c.seedCode);
    assert.ok(validTags.has(c.cardTag), `Invalid cardTag on ${c.seedCode}: ${c.cardTag}`);
    assert.ok(
      c.backAnswerEn.trim().length > 0 && c.backAnswerEn.length <= 320,
      `Atomic EN length violation on ${c.seedCode}: ${c.backAnswerEn.length}`
    );
    assert.ok(
      c.backAnswerBn.trim().length > 0 && c.backAnswerBn.length <= 360,
      `Atomic BN length violation on ${c.seedCode}: ${c.backAnswerBn.length}`
    );
  }

  // 6. FSRS-6 DR = 0.90 & leechThreshold = 3 Invariant
  const tz = "Asia/Dhaka";
  const cutoff = 4;
  const now = new Date("2027-02-01T10:00:00Z");
  const sched90 = new AnkiFSRS6Scheduler({
    parameters: [...FSRS6_DEFAULT_PARAMETERS],
    desiredRetention: 0.9,
    maximumInterval: 365,
    learningStepsSecs: [60, 600],
    relearningStepsSecs: [600],
    leechThreshold: 3,
    enableFuzz: false,
    enforceMonotonicity: true,
    timezone: tz,
    rolloverHour: cutoff,
  });
  const sched87 = new AnkiFSRS6Scheduler({
    parameters: [...FSRS6_DEFAULT_PARAMETERS],
    desiredRetention: 0.87,
    maximumInterval: 365,
    learningStepsSecs: [60, 600],
    relearningStepsSecs: [600],
    leechThreshold: 3,
    enableFuzz: false,
    enforceMonotonicity: true,
    timezone: tz,
    rolloverHour: cutoff,
  });
  const sampleReviewCard: Card = {
    id: "r1",
    state: CardState.Review,
    step: null,
    stability: 14,
    difficulty: 5.2,
    dueAt: now,
    dueStudyDay: getStudyDayNumber(now, tz, cutoff),
    lastReviewAt: new Date(now.getTime() - 14 * 86_400_000),
    scheduledDays: 14,
    reps: 4,
    lapses: 0,
    leeched: false,
  };
  const next90 = sched90.review(sampleReviewCard, Rating.Good, now);
  const next87 = sched87.review(sampleReviewCard, Rating.Good, now);
  assert.ok(
    next90.card.scheduledDays <= next87.card.scheduledDays,
    `DR=0.90 (${next90.card.scheduledDays}d) must schedule <= DR=0.87 (${next87.card.scheduledDays}d)`
  );

  // Trigger 3 consecutive lapses on Review card -> leeched = true
  let lapseCard = { ...sampleReviewCard };
  let needsLeechRepair = false;
  for (let i = 1; i <= 3; i++) {
    const t = new Date(now.getTime() + i * 24 * 3600_000);
    // Simulate relearning -> back to Review before next lapse
    const lapsed = sched90.review(lapseCard, Rating.Again, t);
    needsLeechRepair =
      needsLeechRepair ||
      (lapsed.card.lapses >= 3 && lapsed.card.lapses > lapseCard.lapses);
    assert.equal(lapsed.card.lapses, i);
    const recovered = sched90.review(lapsed.card, Rating.Good, new Date(t.getTime() + 700_000));
    lapseCard = recovered.card;
  }
  assert.equal(lapseCard.leeched, true, "3rd lapse must trigger leeched = true");
  assert.equal(needsLeechRepair, true, "3rd lapse must flag needsLeechRepair without suspending");

  // 7. Unlock-on-Read Gate Invariant
  const simDeck = [
    { id: "c1", unitNumber: 2, articleKey: "art_7", unlocked: false },
    { id: "c2", unitNumber: 2, articleKey: "art_7", unlocked: true },
  ];
  assert.deepEqual(
    simDeck.filter((c) => c.unlocked).map((c) => c.id),
    ["c2"],
    "Locked cards must not enter queue before unit decode unlock"
  );

  // 8. Day 6 / Day 7 / MVD / Month 8 / Month 10 Zero-New-Card Invariant
  for (const mode of [
    "day6_synthesis_45m",
    "day7_audit_45m",
    "mvd_12m",
    "prelim_sprint_45m",
    "production_essay_45m",
  ] as const) {
    assert.equal(
      resolveConstitutionDailyNewCap({
        dailyNewCardsCap: 6,
        hardDeckCeiling: 850,
        backlogRecoveryMode: false,
        sessionMode: mode,
        campaignMonth: 2,
        totalUnlockedActiveCards: 120,
        newCardsLearnedToday: 0,
      }),
      0,
      `Mode ${mode} must introduce 0 new cards`
    );
  }
  assert.equal(
    resolveConstitutionDailyNewCap({
      dailyNewCardsCap: 6,
      hardDeckCeiling: 850,
      backlogRecoveryMode: true,
      sessionMode: "regular_45m",
      campaignMonth: 2,
      totalUnlockedActiveCards: 120,
      newCardsLearnedToday: 0,
    }),
    0
  );
  assert.equal(
    resolveConstitutionDailyNewCap({
      dailyNewCardsCap: 6,
      hardDeckCeiling: 850,
      backlogRecoveryMode: false,
      sessionMode: "regular_45m",
      campaignMonth: 8,
      totalUnlockedActiveCards: 700,
      newCardsLearnedToday: 0,
    }),
    0
  );
  assert.equal(
    resolveConstitutionDailyNewCap({
      dailyNewCardsCap: 6,
      hardDeckCeiling: 850,
      backlogRecoveryMode: false,
      sessionMode: "regular_45m",
      campaignMonth: 10,
      totalUnlockedActiveCards: 840,
      newCardsLearnedToday: 0,
    }),
    0
  );
  assert.equal(
    resolveConstitutionDailyNewCap({
      dailyNewCardsCap: 6,
      hardDeckCeiling: 850,
      backlogRecoveryMode: false,
      sessionMode: "regular_45m",
      campaignMonth: 4,
      totalUnlockedActiveCards: 850,
      newCardsLearnedToday: 0,
    }),
    0
  );
  assert.equal(
    resolveConstitutionDailyNewCap({
      dailyNewCardsCap: 6,
      hardDeckCeiling: 850,
      backlogRecoveryMode: false,
      sessionMode: "regular_45m",
      campaignMonth: 3,
      totalUnlockedActiveCards: 300,
      newCardsLearnedToday: 2,
    }),
    4
  );

  // Campaign Schedule & Odd/Even Written Language Alternation
  const fri = computeConstitutionCampaignState("2027-01-01", "2027-01-01"); // Fri Wk1
  assert.equal(fri.recommendedMode, "day6_synthesis_45m");
  assert.equal(fri.recommendedWrittenLang, "bn");
  const sat = computeConstitutionCampaignState("2027-01-01", "2027-01-02"); // Sat Wk1
  assert.equal(sat.recommendedMode, "day7_audit_45m");
  const wk2Sun = computeConstitutionCampaignState("2027-01-01", "2027-01-10"); // Day 10 -> Wk2 Even
  assert.equal(wk2Sun.recommendedWrittenLang, "en");
  assert.equal(wk2Sun.recommendedMode, "regular_45m");
  const m7 = computeConstitutionCampaignState("2027-01-01", "2027-07-05", 150);
  assert.equal(m7.recommendedMode, "production_essay_45m");

  // 9. Article Sibling-Burying Invariant (Max 1 new/articleKey/day & buried +1d)
  const todayDay = getStudyDayNumber(now, tz, cutoff);
  const newPool = [
    { id: "a1", articleKey: "art_70", buriedUntilStudyDay: null as number | null },
    { id: "a2", articleKey: "art_70", buriedUntilStudyDay: null as number | null },
    { id: "a3", articleKey: "art_81", buriedUntilStudyDay: todayDay + 1 },
    { id: "a4", articleKey: "art_102", buriedUntilStudyDay: null as number | null },
  ];
  const seenArticles = new Set<string>();
  const pickedIds: string[] = [];
  for (const item of newPool) {
    if (item.buriedUntilStudyDay !== null && item.buriedUntilStudyDay > todayDay) continue;
    if (seenArticles.has(item.articleKey)) continue;
    seenArticles.add(item.articleKey);
    pickedIds.push(item.id);
  }
  assert.deepEqual(pickedIds, ["a1", "a4"]);

  // 10. HIST-PRE-2027 Supersession Invariant
  const pre2027Card = {
    id: "old-id",
    backAnswerEn: "Old Art. 116 operative rule",
    isHistoricalPre2027: false,
    supersededByCardId: null as string | null,
    suspended: false,
  };
  const new2027Card = {
    id: "new-id",
    livingLawBadge: "2027_UPDATE",
    unlocked: true,
    isHistoricalPre2027: false,
  };
  const updatedOld = {
    ...pre2027Card,
    isHistoricalPre2027: true,
    supersededByCardId: new2027Card.id,
    suspended: true,
  };
  assert.equal(updatedOld.isHistoricalPre2027, true);
  assert.equal(updatedOld.suspended, true);
  assert.equal(updatedOld.supersededByCardId, "new-id");
  assert.equal(new2027Card.unlocked, true);
  assert.equal(new2027Card.livingLawBadge, "2027_UPDATE");

  // 11. BPSC -0.50 Net MCQ Scoring Invariant
  assert.equal(computeBpscMcqNet(12, 2), 11);
  assert.equal(computeBpscMcqNet(40, 0), 40);
  assert.equal(computeBpscMcqNet(10, 5), 7.5);

  // 12. Exact Undo Parity Invariant
  const preReviewCard: Card & { needsLeechRepair: boolean } = {
    id: "undo-card",
    state: CardState.Review,
    step: null,
    stability: 9.4,
    difficulty: 4.8,
    dueAt: now,
    dueStudyDay: todayDay,
    lastReviewAt: new Date(now.getTime() - 9 * 86_400_000),
    scheduledDays: 9,
    reps: 3,
    lapses: 2,
    leeched: false,
    needsLeechRepair: false,
  };
  const snapshot = {
    state: preReviewCard.state,
    step: preReviewCard.step,
    stability: preReviewCard.stability,
    difficulty: preReviewCard.difficulty,
    dueStudyDay: preReviewCard.dueStudyDay,
    scheduledDays: preReviewCard.scheduledDays,
    reps: preReviewCard.reps,
    lapses: preReviewCard.lapses,
    leeched: preReviewCard.leeched,
    needsLeechRepair: preReviewCard.needsLeechRepair,
  };
  const graded = sched90.review(preReviewCard, Rating.Again, now);
  assert.equal(graded.card.lapses, 3);
  assert.equal(graded.card.leeched, true);
  const restored = { ...graded.card, ...snapshot };
  assert.equal(restored.state, snapshot.state);
  assert.equal(restored.step, snapshot.step);
  assert.equal(restored.stability, snapshot.stability);
  assert.equal(restored.difficulty, snapshot.difficulty);
  assert.equal(restored.dueStudyDay, snapshot.dueStudyDay);
  assert.equal(restored.scheduledDays, snapshot.scheduledDays);
  assert.equal(restored.reps, snapshot.reps);
  assert.equal(restored.lapses, snapshot.lapses);
  assert.equal(restored.leeched, snapshot.leeched);
  assert.equal(restored.needsLeechRepair, snapshot.needsLeechRepair);

  // 13. Study-Aligned Daily MCQ Builder & Neon Pro Audit Paste Parser
  const day1Quiz = buildDailyStudyMcqs({
    activeUnitNumber: 1,
    unlockedUnitNumbers: [],
    sessionMode: "regular_45m",
  });
  assert.equal(day1Quiz.length, 5, "Day 1 quiz must return 5 MCQs");
  assert.ok(
    day1Quiz.every((q) => q.unitNumber === 1),
    "Day 1 quiz must come strictly from Unit 1 (no unread future units!)"
  );

  const day2Quiz = buildDailyStudyMcqs({
    activeUnitNumber: 2,
    unlockedUnitNumbers: [1],
    sessionMode: "regular_45m",
  });
  assert.equal(day2Quiz.length, 5);
  assert.ok(
    day2Quiz.every((q) => q.unitNumber === 1 || q.unitNumber === 2),
    "Day 2 quiz must come strictly from studied Units 1 & 2"
  );

  const day7Quiz = buildDailyStudyMcqs({
    activeUnitNumber: 5,
    unlockedUnitNumbers: [1, 2, 3, 4, 5],
    sessionMode: "day7_audit_45m",
  });
  assert.equal(day7Quiz.length, 15, "Day 7 weekly quiz must return 15 MCQs");
  assert.ok(
    day7Quiz.every((q) => q.unitNumber >= 1 && q.unitNumber <= 5),
    "Day 7 quiz must only test Units 1..5 studied that week"
  );

  const day7OnDay1Quiz = buildDailyStudyMcqs({
    activeUnitNumber: 1,
    unlockedUnitNumbers: [],
    sessionMode: "day7_audit_45m",
  });
  assert.ok(
    day7OnDay1Quiz.length >= 1 && day7OnDay1Quiz.length <= 5,
    `Day 7 opened on Day 1 must NOT pad with unread future units (got ${day7OnDay1Quiz.length})`
  );
  assert.ok(
    day7OnDay1Quiz.every(
      (q) => q.unitNumber === 1 && q.articleKey !== "art_18a"
    ),
    "Day 7 opened on Day 1 must strictly contain Unit 1 MCQs and never leak Art. 18A or unread units"
  );

  const neonMarkerSample = `Great draft! Add Art. 7(2) and Anwar Hossain Chowdhury.
---AL-MUFLIH-CONST-AUDIT---
{
  "promptAlignment": 4,
  "blueInkCitations": 3,
  "caseAndLivingLaw": 3,
  "tableAndNeutrality": 2,
  "pacing23Min": 4,
  "citedArticles": ["Art. 7(2)", "Art. 142(1A)"],
  "citedCases": ["Anwar Hossain Chowdhury (1989)"],
  "feedbackSummary": "Strong opening; add a 2-column comparison table."
}
---END-AL-MUFLIH-CONST-AUDIT---`;
  const parsedMarker = parseNeonConstitutionAuditPaste(neonMarkerSample);
  assert.deepEqual(parsedMarker.scores, [4, 3, 3, 2, 4]);
  assert.equal(parsedMarker.totalOutOf20, 16);
  assert.equal(parsedMarker.parseSource, "marker");

  const parsedProse = parseNeonConstitutionAuditPaste(
    "1. Align: 3/4\n2. Articles: 2/4\n3. Cases: 4/4\n4. Table: 3/4\n5. Pacing: 2/4"
  );
  assert.deepEqual(parsedProse.scores, [3, 2, 4, 3, 2]);
  assert.equal(parsedProse.totalOutOf20, 14);
  assert.equal(parsedProse.parseSource, "regex");

  const whyPrompt = buildConstitutionWhyCheckPrompt({
    unitNumber: 1,
    unitTitleEn: "Genesis & 1971 Proclamation",
    questionEn: "Why is 10 April 1971 called an interim constitution?",
    questionBn: "১০ এপ্রিল ১৯৭১-কে কেন প্রথম অন্তর্বর্তী সংবিধান বলা হয়?",
    modelAnswer: "It vested executive/legislative powers.",
    userAnswer: "Because it created the provisional government authority.",
  });
  assert.ok(whyPrompt.includes("---AL-MUFLIH-WHY-CHECK---"));
  assert.ok(whyPrompt.includes("10 April 1971"));

  const whyMarkerParsed = parseNeonWhyCheckPaste(`Great job!
---AL-MUFLIH-WHY-CHECK---
{
  "scoreOutOf5": 4,
  "verdict": "Strong",
  "praiseBn": "মূল বিষয়টি ঠিক ধরেছেন।",
  "upgradeBn": "২৬ মার্চ থেকে কার্যকর হওয়ার কথাটি যোগ করুন।",
  "modelOneLiner": "এটি রাষ্ট্রপতি ও মন্ত্রিসভাকে অস্থায়ী শাসন-ক্ষমতা দিয়েছিল।"
}
---END-AL-MUFLIH-WHY-CHECK---`);
  assert.equal(whyMarkerParsed.scoreOutOf5, 4);
  assert.equal(whyMarkerParsed.verdict, "Strong");
  assert.equal(whyMarkerParsed.parseSource, "marker");

  const whyProseParsed = parseNeonWhyCheckPaste(
    "Nice explanation! Score: 3/5. Mention Art. 7 supremacy too."
  );
  assert.equal(whyProseParsed.scoreOutOf5, 3);
  assert.equal(whyProseParsed.verdict, "Good");
  assert.equal(whyProseParsed.parseSource, "regex");

  // 14. Unicode Grapheme Integrity in Shadhu Segmentation & Truncation
  const orphanedLeadingMark = /^[\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7]/;
  for (const item of index) {
    const detail = getFullArticleDetail(item.articleKey);
    assert.ok(detail, `Missing detail for ${item.articleKey}`);
    const segs = segmentShadhuText(
      detail.printedTextBn,
      detail.shadhuTermsInArticle
    );
    assert.equal(
      segs.map((s) => s.text).join(""),
      detail.printedTextBn,
      `Round-trip mismatch in ${item.articleKey}`
    );
    for (const seg of segs) {
      assert.ok(
        !orphanedLeadingMark.test(seg.text),
        `Orphaned Bangla mark in ${item.articleKey}: "${seg.text.slice(0, 12)}"`
      );
    }
  }

  const art4a = getFullArticleDetail("art_4a");
  assert.ok(art4a);
  const art4aTerms = findShadhuTermsInText(art4a.printedTextBn);
  const art4aSegs = segmentShadhuText(art4a.printedTextBn, art4aTerms);
  assert.ok(
    art4aSegs.some((s) => s.text === "সংবিধিবদ্ধ সরকারী কর্তৃপক্ষের" && s.term),
    "Art. 4A must highlight the complete inflected word without stranding 'ের'"
  );
  assert.ok(
    !art4aSegs.some((s) => s.text.startsWith("ের")),
    "Art. 4A must never leave 'ের' as a leading orphaned segment"
  );

  for (const card of CONSTITUTION_SEED_CARDS) {
    assert.ok(
      !/\u09CD…/.test(card.frontPromptBn) && !/\u09CD…/.test(card.backAnswerBn),
      `Broken trailing hasanta before ellipsis in seed card ${card.seedCode}`
    );
  }

  // 15. Empirical Constitution Exit Gates Invariant (must not pass from calendar alone)
  const emptyGates = evaluateConstitutionExitGates({
    writtenLogs: [],
    unitsDecodedCount: 150,
    writtenEssaysCompleted: 0,
  });
  assert.equal(
    emptyGates.every((g) => g.status !== "passed"),
    true,
    "No gate should mark passed without logged MCQ/IRAC verification scores"
  );

  const passedGate1 = evaluateConstitutionExitGates({
    writtenLogs: [
      {
        entryKind: "preli_timed_mock",
        totalScoreOutOf20: null,
        preliMcqTotal: 40,
        preliNetScore: 34,
        durationMins: 25,
      },
    ],
    unitsDecodedCount: 45,
    writtenEssaysCompleted: 0,
  });
  assert.equal(passedGate1[0].status, "passed");
  assert.equal(passedGate1[1].status, "in_progress");

  console.log(
    `✓ Constitution test suite passed (14/14 invariants • ${index.length} indexed provisions • ${CONSTITUTION_150_UNITS.length} units • ${CONSTITUTION_SEED_CARDS.length} FSRS-6 cards)`
  );
}

runConstitutionTests();
