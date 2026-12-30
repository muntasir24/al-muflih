import assert from "node:assert/strict";
import {
  addDaysToIso,
  buildFluencyFlashDeck,
  computeBpscNetMcqScore,
  computeMathCampaignState,
  evaluateMathExitGate,
  getMathWeekSpec,
  getRecommendedInterleavedClusters,
  MATH_43_WEEK_LADDER,
  resolveMathErrorColdSolve,
} from "./math-curriculum";
import {
  normalizeMathCluster,
  normalizeMathErrorCode,
  parseNeonMathAuditPaste,
} from "./math-parser";
import {
  CORE_20_GEOMETRY_THEOREMS,
  MATH_PHASES,
  WEEKLY_ROLE_SCHEDULE,
} from "./math-types";
import { MATH_NEON_SKILLS } from "./math-prompts";
import {
  OFFICIAL_SYLLABUS_LECTURES,
  OFFICIAL_SYLLABUS_TOPICS,
} from "./math-syllabus";

function runMathTests() {
  // 1. 43-week curriculum & 387-hour budget integrity
  assert.equal(MATH_43_WEEK_LADDER.length, 43, "Must define all 43 weeks");
  assert.equal(
    CORE_20_GEOMETRY_THEOREMS.length,
    20,
    "Must define all 20 Core BCS Geometry Theorems"
  );
  assert.equal(
    MATH_NEON_SKILLS.length,
    4,
    "Must define all 4 Gemini 4 Neon Pro skills"
  );

  const weeklyMins = WEEKLY_ROLE_SCHEDULE.reduce(
    (sum, d) => sum + d.durationMins,
    0
  );
  assert.equal(
    weeklyMins,
    540,
    "Weekly time budget must be 540 mins (6×60m Sat-Thu + 180m Friday = 9.0h/wk)"
  );

  const totalPhaseHours = MATH_PHASES.reduce(
    (sum, p) => sum + p.plannedHours,
    0
  );
  assert.equal(
    totalPhaseHours,
    387,
    "43 weeks × 9h/wk must sum to 387 total planned hours"
  );

  // 2. Campaign state & Friday role detection
  const preState = computeMathCampaignState("2027-01-01", "2026-12-28");
  assert.equal(preState.isPreCampaign, true);
  assert.equal(preState.daysUntilStart, 4);
  assert.equal(preState.currentWeekNumber, 1);

  // 2027-01-01 is a Friday (dow = 5 -> friday_3h)
  const day1Friday = computeMathCampaignState("2027-01-01", "2027-01-01");
  assert.equal(day1Friday.isPreCampaign, false);
  assert.equal(day1Friday.campaignDay, 1);
  assert.equal(day1Friday.currentWeekNumber, 1);
  assert.equal(day1Friday.todaySchedule.sessionMode, "friday_3h");

  // Day 200 -> Week 29 -> Phase 3 (Higher Math)
  const day200Date = addDaysToIso("2027-01-01", 199);
  const phase3State = computeMathCampaignState("2027-01-01", day200Date);
  assert.equal(phase3State.campaignDay, 200);
  assert.equal(phase3State.currentWeekNumber, 29);
  assert.equal(phase3State.phase.phaseNumber, 3);
  assert.equal(getMathWeekSpec(999).weekNumber, 43);

  // 3. BPSC -0.50 Negative Marking Net Score Calculator
  assert.equal(computeBpscNetMcqScore(null, null), null);
  assert.equal(computeBpscNetMcqScore(26, 3), 24.5); // 26 - 1.5 = 24.5
  assert.equal(computeBpscNetMcqScore(44, 4), 42); // 44 - 2.0 = 42.0

  // 4. Interleaved cluster recommender & fluency flasher decks
  const wk28Clusters = getRecommendedInterleavedClusters(28);
  assert.ok(
    wk28Clusters.length >= 3 && wk28Clusters.length <= 4,
    "Should pick 3-4 distinct interleaved clusters"
  );
  assert.ok(buildFluencyFlashDeck("tables_12_20").length >= 40);
  assert.ok(buildFluencyFlashDeck("squares_cubes").length >= 30);
  assert.ok(buildFluencyFlashDeck("trig_roots_ma").length >= 4);

  // 5. Deterministic Local Neon /bcs-math-auditor Parser (Zero API)
  const markerSample = `
Great work on your setup. Here is your audit:
---AL-MUFLIH-MATH-IMPORT---
{
  "writtenPresentationNote": "Good 'দেওয়া আছে' block; add Sample Space (নমুনা ক্ষেত্র).",
  "items": [
    {
      "itemKind": "error_problem",
      "syllabusCluster": "c2_algebra",
      "errorCode": "T",
      "sourceRef": "50th BCS Preli",
      "problemCue": "Solve |2x - 5| < 3 excluding primes.",
      "selfExplanation": "Missed 'excluding primes' after finding 1 < x < 4.",
      "correctStrategy": "Underline 'excluding primes' -> {2,3} excluded -> 0 integers.",
      "shortcutBreakNote": "Split |expr| > k into two cases."
    }
  ]
}
---END-AL-MUFLIH-MATH-IMPORT---
`;
  const parsedMarker = parseNeonMathAuditPaste(markerSample);
  assert.equal(parsedMarker.ok, true);
  if (parsedMarker.ok) {
    assert.equal(parsedMarker.data.items.length, 1);
    assert.equal(parsedMarker.data.items[0].errorCode, "T");
    assert.equal(parsedMarker.data.items[0].syllabusCluster, "c2_algebra");
    assert.ok(
      parsedMarker.data.writtenPresentationNote.includes("দেওয়া আছে")
    );
  }

  // 6. Pipe-delimited notebook line fallback parser
  const pipeSample = `
K | trig | Exact value of tan 60° and √3 decimal | Forgot √3 ≈ 1.732 during Height-Distance check | tan 60° = √3 ≈ 1.732, tan 30° = 1/√3 ≈ 0.577 | Gen Math Ch 10
S | clock | Angle between clock hands at 3:40 | Sign slip subtracting 180 from 440 | θ = |11(40) - 60(3)|/2 = 130° (Reflex = 230°)
`;
  const parsedPipe = parseNeonMathAuditPaste(pipeSample);
  assert.equal(parsedPipe.ok, true);
  if (parsedPipe.ok) {
    assert.equal(parsedPipe.data.items.length, 2);
    assert.equal(parsedPipe.data.items[0].errorCode, "K");
    assert.equal(
      parsedPipe.data.items[0].syllabusCluster,
      "c4_geometry_trig_coord"
    );
    assert.equal(parsedPipe.data.items[1].errorCode, "S");
    assert.equal(
      parsedPipe.data.items[1].syllabusCluster,
      "ma3_problem_solving"
    );
  }

  // 7. Normalization helpers & invalid paste error handling
  assert.equal(normalizeMathErrorCode("trap"), "T");
  assert.equal(normalizeMathCluster("gear"), "ma5_mechanical");
  const invalidRes = parseNeonMathAuditPaste("random plain text with no structure");
  assert.equal(invalidRes.ok, false);

  // 8. Official 53rd BCS Pioneer Syllabus coverage (গাণিতিক যুক্তি 17 + মানসিক দক্ষতা 5 lectures)
  const ids = new Set<string>();
  for (const t of OFFICIAL_SYLLABUS_TOPICS) {
    assert.ok(!ids.has(t.id), `Duplicate syllabus id ${t.id}`);
    assert.ok(t.id.length <= 30, `Syllabus id too long: ${t.id}`);
    ids.add(t.id);
    const hay = t.weeks
      .map((w) => {
        const s = getMathWeekSpec(w);
        return `${s.mathFocusEn} ${s.maFocusEn} ${s.deliverableEn} ${s.nctbRef}`;
      })
      .join(" ")
      .toLowerCase();
    assert.ok(
      hay.includes(t.keyword.toLowerCase()),
      `Syllabus topic "${t.topicEn}" (${t.id}) missing keyword "${t.keyword}" in weeks ${t.weeks.join(",")}`
    );
  }
  for (const lec of OFFICIAL_SYLLABUS_LECTURES) {
    assert.ok(
      OFFICIAL_SYLLABUS_TOPICS.some(
        (t) => t.group === lec.group && t.lecture === lec.lecture
      ),
      `Official lecture ${lec.group} ${lec.lecture} has no mapped topics`
    );
  }
  assert.equal(
    OFFICIAL_SYLLABUS_LECTURES.filter((l) => l.group === "math").length,
    17
  );
  assert.equal(
    OFFICIAL_SYLLABUS_LECTURES.filter((l) => l.group === "ma").length,
    5
  );

  // 9. Math Error Cold-Solve Same-Day Stage Guard
  const firstColdSolve = resolveMathErrorColdSolve({
    intervalStage: 0,
    cleanSolveCount: 0,
    lastPracticedDate: null,
    todayLogical: "2027-02-01",
  });
  assert.equal(firstColdSolve.nextStage, 1);
  assert.equal(firstColdSolve.nextCleanCount, 1);
  assert.equal(firstColdSolve.nextDueLogDate, "2027-02-05"); // +4d

  const duplicateSameDaySolve = resolveMathErrorColdSolve({
    intervalStage: firstColdSolve.nextStage,
    cleanSolveCount: firstColdSolve.nextCleanCount,
    lastPracticedDate: "2027-02-01",
    todayLogical: "2027-02-01",
  });
  assert.equal(duplicateSameDaySolve.nextStage, 1, "Same-day click must NOT jump Stage 1 -> Stage 2");
  assert.equal(duplicateSameDaySolve.nextCleanCount, 1);

  // 10. Empirical Math Exit Gate Verification
  const failPhase1Mock = {
    id: "m1",
    mockDate: "2027-02-26",
    mockKind: "phase1_gate" as const,
    title: "Phase 1 Attempt",
    preliMathCorrect: 12,
    preliMathWrong: 4,
    preliMathBlank: 4,
    preliMaCorrect: 10,
    preliMaWrong: 2,
    preliMaBlank: 3,
    preliNetScore35: 19,
    writtenMathScore50: null,
    writtenMaCorrect: null,
    writtenMaWrong: null,
    writtenMaNet50: null,
    durationMins: 45,
    calculatorRuleHonored: true,
    blindGuessesCount: 0,
    kcstReflection: null,
  };
  assert.equal(
    evaluateMathExitGate("phase1_gate", [failPhase1Mock]).status,
    "attempted_below_target"
  );
  assert.equal(
    evaluateMathExitGate("phase1_gate", [
      { ...failPhase1Mock, preliMathCorrect: 18, preliMaCorrect: 12, preliNetScore35: 27 },
    ]).status,
    "passed"
  );
  assert.equal(evaluateMathExitGate("phase3_gate", []).status, "pending");

  console.log("✓ All 53rd BCS Math & Mental Ability unit tests passed!");
}

runMathTests();
