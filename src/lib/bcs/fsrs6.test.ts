import assert from "node:assert/strict";
import {
  AnkiFSRS6Scheduler,
  CardState,
  clampClientReviewTimestamp,
  computeTrueRetentionFromRevlogs,
  elapsedStudyDays,
  FSRS6_DEFAULT_PARAMETERS,
  FSRS6Model,
  prepareFSRS6Parameters,
  Rating,
  validateIntradayStepsSecs,
  type RatingValue,
} from "./fsrs6";
import { optimizeFsrs6ParametersFromRevlogs } from "./fsrs6-optimizer";

function approxEqual(actual: number, expected: number, tol = 1e-5, label = "") {
  const diff = Math.abs(actual - expected);
  assert.ok(
    diff <= tol,
    `${label}: expected ${expected}, got ${actual} (diff=${diff})`
  );
}

const model = new FSRS6Model();
const DR = 0.9;

// 1. New card (state = null, t = 0)
{
  const ns = model.nextStates(null, DR, 0);
  approxEqual(ns.again.memory.stability, 0.212, 1e-5, "V1 Again S");
  approxEqual(ns.again.memory.difficulty, 6.4133, 1e-5, "V1 Again D");
  approxEqual(ns.again.intervalDays, 0.212, 1e-5, "V1 Again I");

  approxEqual(ns.hard.memory.stability, 1.2931, 1e-5, "V1 Hard S");
  approxEqual(ns.hard.memory.difficulty, 5.112171, 1e-5, "V1 Hard D");
  approxEqual(ns.hard.intervalDays, 1.2931, 1e-5, "V1 Hard I");

  approxEqual(ns.good.memory.stability, 2.3065, 1e-5, "V1 Good S");
  approxEqual(ns.good.memory.difficulty, 2.118104, 1e-5, "V1 Good D");
  approxEqual(ns.good.intervalDays, 2.3065, 1e-5, "V1 Good I");

  approxEqual(ns.easy.memory.stability, 8.2956, 1e-5, "V1 Easy S");
  approxEqual(ns.easy.memory.difficulty, 1.0, 1e-5, "V1 Easy D");
  approxEqual(ns.easy.intervalDays, 8.2956, 1e-5, "V1 Easy I");
}

// 2. Same-day (t = 0) from S = 2.3065, D = 2.118104
{
  const ns = model.nextStates(
    { stability: 2.3065, difficulty: 2.118104 },
    DR,
    0
  );
  approxEqual(ns.again.memory.stability, 0.775084, 1e-5, "V2 Again S");
  approxEqual(ns.again.memory.difficulty, 7.394503, 1e-5, "V2 Again D");

  approxEqual(ns.hard.memory.stability, 2.3065, 1e-5, "V2 Hard S (G>=2 floor)");
  approxEqual(ns.hard.memory.difficulty, 4.752858, 1e-5, "V2 Hard D");

  approxEqual(ns.good.memory.stability, 2.3065, 1e-5, "V2 Good S");
  approxEqual(ns.good.memory.difficulty, 2.111214, 1e-5, "V2 Good D");

  approxEqual(ns.easy.memory.stability, 3.946054, 1e-5, "V2 Easy S");
  approxEqual(ns.easy.memory.difficulty, 1.0, 1e-5, "V2 Easy D");
}

// 3. Early review S = 10.0, D = 5.0, t = 5
{
  const r = model.retrievability(5, 10.0);
  approxEqual(r, 0.940344, 1e-5, "V3 R");
  const ns = model.nextStates({ stability: 10.0, difficulty: 5.0 }, DR, 5);
  approxEqual(ns.good.memory.stability, 22.928696, 1e-5, "V3 Good S");
  approxEqual(ns.good.memory.difficulty, 4.990228, 1e-5, "V3 Good D");
}

// 4. On-time review S = 10.0, D = 5.0, t = 10 (R = 0.9)
{
  const r = model.retrievability(10, 10.0);
  approxEqual(r, 0.9, 1e-6, "V4 R");
  const ns = model.nextStates({ stability: 10.0, difficulty: 5.0 }, DR, 10);
  approxEqual(ns.again.memory.stability, 1.391987, 1e-5, "V4 Again S");
  approxEqual(ns.again.memory.difficulty, 8.341762, 1e-5, "V4 Again D");

  approxEqual(ns.hard.memory.stability, 23.246875, 1e-5, "V4 Hard S");
  approxEqual(ns.hard.memory.difficulty, 6.665995, 1e-5, "V4 Hard D");

  approxEqual(ns.good.memory.stability, 32.026729, 1e-5, "V4 Good S");
  approxEqual(ns.good.memory.difficulty, 4.990228, 1e-5, "V4 Good D");

  approxEqual(ns.easy.memory.stability, 51.253862, 1e-5, "V4 Easy S");
  approxEqual(ns.easy.memory.difficulty, 3.314461, 1e-5, "V4 Easy D");
}

// 5. Overdue review S = 10.0, D = 5.0, t = 20
{
  const r = model.retrievability(20, 10.0);
  approxEqual(r, 0.845885, 1e-5, "V5 R");
  const ns = model.nextStates({ stability: 10.0, difficulty: 5.0 }, DR, 20);
  approxEqual(ns.good.memory.stability, 44.698234, 1e-5, "V5 Good S");
  approxEqual(ns.good.memory.difficulty, 4.990228, 1e-5, "V5 Good D");
}

// 6. Lapse cap trigger S = 0.5, D = 1.0, t = 365
{
  const r = model.retrievability(365, 0.5);
  approxEqual(r, 0.362837, 1e-5, "V6 R");
  const ns = model.nextStates({ stability: 0.5, difficulty: 1.0 }, DR, 365);
  approxEqual(ns.again.memory.stability, 0.475864, 1e-5, "V6 Again S (s_short cap)");
  approxEqual(ns.again.memory.difficulty, 7.02699, 1e-5, "V6 Again D");
}

// 7. Monotonicity collision S = 1.0, D = 9.8, t = 1
{
  const scheduler = new AnkiFSRS6Scheduler({
    desiredRetention: 0.9,
    enableFuzz: false,
    learningStepsSecs: [60, 600],
    relearningStepsSecs: [600],
  });
  const now = new Date("2027-01-10T10:00:00+06:00");
  const last = new Date("2027-01-09T10:00:00+06:00");
  const card = {
    id: "mono-test",
    state: 2 as const,
    step: null,
    stability: 1.0,
    difficulty: 9.8,
    dueAt: now,
    dueStudyDay: 20828,
    lastReviewAt: last,
    scheduledDays: 1,
    reps: 3,
    lapses: 0,
    leeched: false,
  };
  const prev = scheduler.preview(card, now);
  assert.equal(prev[Rating.Hard].scheduledDays, 1, "V7 Hard bumped to 1d");
  assert.equal(prev[Rating.Good].scheduledDays, 2, "V7 Good bumped to 2d");
  assert.equal(prev[Rating.Easy].scheduledDays, 3, "V7 Easy bumped to 3d");
}

// 8. SM-2 Cold Start
{
  const mem = model.memoryStateFromSM2(2.5, 10, 0.9);
  approxEqual(mem.stability, 10.0, 1e-5, "V8 SM2 S");
  approxEqual(mem.difficulty, 6.914055, 1e-5, "V8 SM2 D");
}

// 9. End-to-End 13-rating sequences
{
  const seq: RatingValue[] = [3, 3, 3, 3, 3, 3, 1, 1, 3, 3, 3, 3, 3];

  const schedSteps = new AnkiFSRS6Scheduler({
    desiredRetention: 0.9,
    enableFuzz: false,
    learningStepsSecs: [60, 600],
    relearningStepsSecs: [600],
    timezone: "UTC",
    rolloverHour: 4,
  });
  let now1 = new Date("2027-01-01T10:00:00Z");
  let c1 = schedSteps.createNewCard("seq1", now1);
  const days1: number[] = [];
  for (const r of seq) {
    const out = schedSteps.review(c1, r, now1);
    days1.push(out.scheduledDays);
    c1 = out.card;
    now1 = c1.dueAt;
  }
  assert.deepEqual(
    days1,
    [0, 2, 11, 46, 163, 498, 0, 0, 2, 4, 7, 12, 21],
    "13-rating sequence with default steps"
  );

  const schedNoSteps = new AnkiFSRS6Scheduler({
    desiredRetention: 0.9,
    enableFuzz: false,
    enforceMonotonicity: false,
    learningStepsSecs: [],
    relearningStepsSecs: [],
    timezone: "UTC",
    rolloverHour: 4,
  });
  let now2 = new Date("2027-01-01T10:00:00Z");
  let c2 = schedNoSteps.createNewCard("seq2", now2);
  const days2: number[] = [];
  for (const r of seq) {
    const out = schedNoSteps.review(c2, r, now2);
    days2.push(out.scheduledDays);
    c2 = out.card;
    now2 = c2.dueAt;
  }
  assert.deepEqual(
    days2,
    [2, 11, 46, 163, 497, 1346, 9, 1, 2, 4, 7, 13, 22],
    "13-rating sequence with empty steps"
  );
}

// 10. Parameter Clipper & FSRS-7 rejection
{
  assert.throws(
    () => prepareFSRS6Parameters(new Array(34).fill(0.5)),
    /FSRS-7/
  );
  const w3 = prepareFSRS6Parameters(FSRS6_DEFAULT_PARAMETERS, {
    numRelearningSteps: 3,
    clip: true,
  });
  approxEqual(w3[17], 0.4903, 1e-3, "Clipped w17 for 3 relearning steps");
}

// 11. Asia/Dhaka 4:00 AM Rollover Clock
{
  const night = new Date("2027-01-01T23:30:00+06:00");
  const preRollover = new Date("2027-01-02T02:30:00+06:00");
  const postRollover = new Date("2027-01-02T08:30:00+06:00");
  assert.equal(
    elapsedStudyDays(night, preRollover, "Asia/Dhaka", 4),
    0,
    "Same study day before 4 AM rollover"
  );
  assert.equal(
    elapsedStudyDays(night, postRollover, "Asia/Dhaka", 4),
    1,
    "Next study day after 4 AM rollover"
  );
}

// 12. Deterministic Load Balancer Preview === Review Parity & Spike Avoidance
{
  const now = new Date("2027-02-15T09:00:00+06:00");
  const last = new Date("2027-02-05T09:00:00+06:00");
  const histogram = new Map<number, number>();
  // Populate synthetic spike on study day + 28
  const baseScheduler = new AnkiFSRS6Scheduler({
    desiredRetention: 0.87,
    enableFuzz: true,
    timezone: "Asia/Dhaka",
    rolloverHour: 4,
  });
  const card = {
    id: "lb-parity-card-001",
    state: 2 as const,
    step: null,
    stability: 10.0,
    difficulty: 5.0,
    dueAt: now,
    dueStudyDay: 20864,
    lastReviewAt: last,
    scheduledDays: 10,
    reps: 4,
    lapses: 0,
    leeched: false,
  };
  const baseGoodDays = baseScheduler.preview(card, now)[Rating.Good].scheduledDays;
  histogram.set(20864 + baseGoodDays, 42); // spike on preferred fuzzed day

  const lbScheduler = new AnkiFSRS6Scheduler({
    desiredRetention: 0.87,
    enableFuzz: true,
    timezone: "Asia/Dhaka",
    rolloverHour: 4,
    loadBalancer: (minDays, maxDays, _revDate, preferredDay) => {
      const target = preferredDay ?? minDays;
      let bestDay = target;
      let bestCount = histogram.get(20864 + target) ?? 0;
      for (let d = minDays; d <= maxDays; d++) {
        const cnt = histogram.get(20864 + d) ?? 0;
        if (
          cnt < bestCount ||
          (cnt === bestCount && Math.abs(d - target) < Math.abs(bestDay - target))
        ) {
          bestCount = cnt;
          bestDay = d;
        }
      }
      return bestDay;
    },
  });

  const previews = lbScheduler.preview(card, now);
  for (const r of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as const) {
    const committed = lbScheduler.review(card, r, now);
    assert.equal(
      previews[r].scheduledDays,
      committed.scheduledDays,
      `Load-balanced preview must match committed review for rating ${r}`
    );
  }
  assert.notEqual(
    previews[Rating.Good].scheduledDays,
    baseGoodDays,
    "Load balancer should shift away from 42-card spike day"
  );
}

console.log(
  "PASS: All 8 FSRS-6 golden vectors, both 13-rating sequences, parameter clipper, Asia/Dhaka 4 AM rollover, and load-balancer parity checks passed!"
);

// 13. Canonical Default DR = 0.90 & enableShortTerm = false
{
  const defaultSched = new AnkiFSRS6Scheduler();
  assert.equal(
    defaultSched.desiredRetention,
    0.9,
    "AnkiFSRS6Scheduler fallback desiredRetention must be 0.90"
  );

  const longOnly = new FSRS6Model(FSRS6_DEFAULT_PARAMETERS, {
    enableShortTerm: false,
  });
  // When enableShortTerm=false, t=0 Good on S=2.3065 runs multi-day recall with R=1.0 -> S unchanged (no short-term multiplier)
  const stOff = longOnly.step({ stability: 2.3065, difficulty: 2.118104 }, 0, Rating.Again);
  assert.ok(
    stOff.stability < 0.775084,
    "enableShortTerm=false must run nextForgetStability instead of shortTermStability on t=0 Again"
  );
}

// 14. Empty-steps graduation monotonicity (enforceMonotonicity true vs false)
{
  const now = new Date("2027-02-10T10:00:00+06:00");
  const baseCard = {
    id: "empty-step-mono",
    state: CardState.New,
    step: null,
    stability: 1.0,
    difficulty: 9.8,
    dueAt: now,
    dueStudyDay: null,
    lastReviewAt: new Date("2027-02-09T10:00:00+06:00"),
    scheduledDays: 0,
    reps: 1,
    lapses: 0,
    leeched: false,
  };
  const monoOn = new AnkiFSRS6Scheduler({
    desiredRetention: 0.9,
    enableFuzz: false,
    enforceMonotonicity: true,
    learningStepsSecs: [],
    relearningStepsSecs: [],
  });
  const pv = monoOn.preview(baseCard, now);
  assert.ok(
    pv[Rating.Good].scheduledDays >= pv[Rating.Hard].scheduledDays + 1,
    "Empty-steps graduation with enforceMonotonicity=true must enforce Good >= Hard + 1"
  );
  assert.ok(
    pv[Rating.Easy].scheduledDays >= pv[Rating.Good].scheduledDays + 1,
    "Empty-steps graduation with enforceMonotonicity=true must enforce Easy >= Good + 1"
  );
}

// 15. Intraday step validator
{
  assert.deepEqual(validateIntradayStepsSecs([]), []);
  assert.deepEqual(validateIntradayStepsSecs([600]), [600]);
  assert.deepEqual(validateIntradayStepsSecs([60, 600]), [60, 600]);
  assert.throws(() => validateIntradayStepsSecs([86400]), /86400/);
  assert.throws(() => validateIntradayStepsSecs([600, 600]), /strictly increasing/);
  assert.throws(() => validateIntradayStepsSecs([1800, 900]), /strictly increasing/);
}

// 16. True Retention deduplication & client timestamp bounds
{
  const tr = computeTrueRetentionFromRevlogs([
    { cardId: "c1", logDate: "2027-01-01", rating: Rating.Again, elapsedDays: 0 }, // ignored (same-day)
    { cardId: "c1", logDate: "2027-01-03", rating: Rating.Again, elapsedDays: 2 }, // 1st cross-day = Fail
    { cardId: "c1", logDate: "2027-01-03", rating: Rating.Good, elapsedDays: 2 }, // duplicate same-day ignored
    { cardId: "c2", logDate: "2027-01-03", rating: Rating.Hard, elapsedDays: 3 }, // Pass
    { cardId: "c3", logDate: "2027-01-04", rating: Rating.Good, elapsedDays: 5 }, // Pass
  ]);
  assert.equal(tr.totalCount, 3);
  assert.equal(tr.passedCount, 2);
  assert.equal(tr.trueRetentionPct, 66.7);

  const serverNow = new Date("2027-02-01T12:00:00Z");
  const lastRev = new Date("2027-02-01T11:59:50Z");
  assert.equal(
    clampClientReviewTimestamp("2027-02-01T00:00:00Z", serverNow, lastRev).getTime(),
    serverNow.getTime(),
    "Clock skew > 5m must fall back to serverNow"
  );
  assert.ok(
    clampClientReviewTimestamp("2027-02-01T11:59:40Z", serverNow, lastRev).getTime() >
      lastRev.getTime(),
    "Clamped review timestamp must stay strictly after lastReviewAt"
  );
}

// 17. Official @open-spaced-repetition/binding FSRS-6 Optimizer (sparse + 200+ revlogs)
async function runOptimizerTests() {
  const sparse = await optimizeFsrs6ParametersFromRevlogs({
    revlogs: [],
    currentWeights: FSRS6_DEFAULT_PARAMETERS,
    timezone: "Asia/Dhaka",
    rolloverHour: 4,
    numRelearningSteps: 1,
  });
  assert.equal(sparse.adopted, false);
  assert.equal(sparse.weights.length, 21);

  const syntheticRevlogs: Array<{
    cardId: string;
    reviewedAt: Date;
    rating: number;
    stateBefore: number;
    elapsedDays: number;
    reviewDurationMs: number | null;
  }> = [];

  const baseMs = Date.UTC(2027, 0, 1, 6, 0, 0);
  for (let c = 0; c < 45; c++) {
    const cid = `opt-card-${c}`;
    let t = baseMs + (c % 5) * 86_400_000;
    const steps = [
      { rating: 3, dt: 0, stateBefore: 0 },
      { rating: 3, dt: 2, stateBefore: 2 },
      { rating: c % 3 === 0 ? 1 : 3, dt: 7, stateBefore: 2 },
      { rating: 3, dt: 1, stateBefore: c % 3 === 0 ? 3 : 2 },
      { rating: 4, dt: 14, stateBefore: 2 },
    ];
    for (const s of steps) {
      t += s.dt * 86_400_000;
      syntheticRevlogs.push({
        cardId: cid,
        reviewedAt: new Date(t),
        rating: s.rating,
        stateBefore: s.stateBefore,
        elapsedDays: s.dt,
        reviewDurationMs: 4500,
      });
    }
  }

  const opt = await optimizeFsrs6ParametersFromRevlogs({
    revlogs: syntheticRevlogs,
    currentWeights: FSRS6_DEFAULT_PARAMETERS,
    timezone: "Asia/Dhaka",
    rolloverHour: 4,
    numRelearningSteps: 1,
  });
  assert.equal(opt.weights.length, 21, "Optimizer must always return 21 FSRS-6 weights (never 34 FSRS-7 weights)");
  assert.ok(opt.itemCount >= 100, `Expected >=100 converted FSRS items, got ${opt.itemCount}`);
  assert.ok(opt.candidateLogLoss !== null && Number.isFinite(opt.candidateLogLoss));
  console.log(
    `PASS: FSRS-6 binding optimizer & extended core checks passed (${opt.itemCount} items, adopted=${opt.adopted})!`
  );
}

void runOptimizerTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
