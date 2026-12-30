import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BANGLADESH_12_ANCHORS,
  BASE_MAPS_7,
  CADRE_6_MAP_AUDIT,
  MAP_GEO_GUIDES,
  MAP_PHASES,
  MERIDIAN_92E_X_PCT,
  MODULAR_OVERLAYS_6,
  computeMapCampaignState,
  computeNextCepedaState,
  computeScheduledDailyTarget,
  pickInterleavedGauntlet,
  resolveMapCardAttemptTransition,
  shouldCheckKrOverlay,
} from "./maps-catalog";
import type { MapCardDTO, MapTemplateCode } from "./maps-types";
import { normalizeBaseMapCode, parseNeonMapAuditPaste } from "./maps-parser";
import { MAP_NEON_SKILLS } from "./maps-prompts";

function runMapsTests() {
  // 1. Strictly 7 Core Maps from map/ folder + 6 Overlays
  assert.equal(BASE_MAPS_7.length, 7, "Must define ONLY the 7 maps from map/");
  assert.equal(
    MODULAR_OVERLAYS_6.length,
    6,
    "Must define 6 Modular Overlays (O1–O6)"
  );
  assert.equal(
    CADRE_6_MAP_AUDIT.length,
    6,
    "Must audit all 6 cadre reference maps"
  );
  assert.equal(
    MAP_NEON_SKILLS.length,
    4,
    "Must define 4 Gemini 4 Neon Pro skills"
  );

  // Verify every reference image in public/maps/ exists on disk
  const publicDir = path.resolve(process.cwd(), "public");
  for (const m of BASE_MAPS_7) {
    const primaryPath = path.join(
      publicDir,
      m.referenceImageUrl.replace(/^\//, "")
    );
    assert.ok(
      fs.existsSync(primaryPath),
      `Reference image missing for ${m.code}: ${primaryPath}`
    );
    assert.ok(fs.statSync(primaryPath).size > 0);
    if (m.secondaryImageUrl) {
      const secPath = path.join(
        publicDir,
        m.secondaryImageUrl.replace(/^\//, "")
      );
      assert.ok(
        fs.existsSync(secPath),
        `Secondary image missing for ${m.code}: ${secPath}`
      );
      assert.ok(fs.statSync(secPath).size > 0);
    }
  }

  for (let i = 1; i < BASE_MAPS_7.length; i++) {
    assert.ok(
      BASE_MAPS_7[i].introDay > BASE_MAPS_7[i - 1].introDay,
      `Intro day for ${BASE_MAPS_7[i].code} must strictly exceed previous`
    );
  }

  // 2. 5-phase 300-day / 2,460-draw / 120->75->45->35->28 speed curve
  assert.equal(MAP_PHASES.length, 5);
  const totalPhaseDraws = MAP_PHASES.reduce(
    (sum, p) => sum + p.phaseTotalDraws,
    0
  );
  assert.equal(totalPhaseDraws, 2460, "5 phases must sum to 2,460 draws");
  assert.deepEqual(
    MAP_PHASES.map((p) => p.targetSpeedSecs),
    [120, 75, 45, 35, 28],
    "Speed targets must compress 120 -> 75 -> 45 -> 35 -> 28"
  );

  // 3. Bangladesh 12 geodetic anchors & fixed 92°E meridian (X=85.4%)
  assert.equal(BANGLADESH_12_ANCHORS.length, 12);
  assert.equal(MERIDIAN_92E_X_PCT, 85.4);
  const eastAnchors = BANGLADESH_12_ANCHORS.filter((a) => a.eastOf92E);
  assert.equal(
    eastAnchors.length,
    5,
    "Zakiganj, Khagrachhari, Akhainthong, Teknaf & St. Martin's must be east of 92E"
  );
  for (const anchor of eastAnchors) {
    assert.ok(
      anchor.xPct > MERIDIAN_92E_X_PCT,
      `${anchor.nameEn} (${anchor.xPct}%) must sit east of 92E (${MERIDIAN_92E_X_PCT}%)`
    );
  }
  assert.equal(
    BANGLADESH_12_ANCHORS.filter((a) => a.isConcavity).length,
    3,
    "Must mark 3 Attneave inward concavities"
  );

  // 4. Campaign phase resolution
  const preState = computeMapCampaignState("2027-01-01", "2026-12-29");
  assert.equal(preState.isPreCampaign, true);
  assert.equal(preState.daysUntilStart, 3);
  assert.equal(preState.phase.phaseNumber, 1);

  const day250 = computeMapCampaignState("2027-01-01", "2027-09-07");
  assert.equal(day250.isPreCampaign, false);
  assert.equal(day250.phase.phaseNumber, 5);

  // 5. Cepeda 5-slot Leitner (+2, +4, +7, +14, +21)
  const s1Pass = computeNextCepedaState({
    currentSlot: 1,
    passed: true,
    todayLogical: "2027-01-01",
  });
  assert.equal(s1Pass.nextSlot, 2);
  assert.equal(s1Pass.lagDays, 4);

  const s4Fail = computeNextCepedaState({
    currentSlot: 4,
    passed: false,
    todayLogical: "2027-01-01",
  });
  assert.equal(s4Fail.nextSlot, 1);
  assert.equal(s4Fail.lagDays, 2);

  // 6. Winstein-Schmidt Faded KR schedule
  assert.equal(shouldCheckKrOverlay(1, 1).checkRecommended, true);
  assert.equal(shouldCheckKrOverlay(2, 1).checkRecommended, false);
  assert.equal(shouldCheckKrOverlay(2, 2).checkRecommended, true);
  assert.equal(shouldCheckKrOverlay(4, 4).checkRecommended, true);
  assert.equal(shouldCheckKrOverlay(5, 4).checkRecommended, false);

  // 7. Interleaved gauntlet picks 3 distinct maps when >=3 unlocked, and never leaks locked maps
  const gauntlet = pickInterleavedGauntlet(["M1", "M2", "M3", "M4", "M5"], "M1");
  assert.equal(gauntlet.length, 3);
  assert.equal(new Set(gauntlet).size, 3);
  assert.ok(!gauntlet.includes("M1"));

  const gauntletSingle = pickInterleavedGauntlet(["M1"], "M1");
  assert.deepEqual(gauntletSingle, ["M1", "M1", "M1"]);

  const gauntletTwo = pickInterleavedGauntlet(["M1", "M2"], "M1");
  assert.equal(gauntletTwo.length, 3);
  assert.ok(gauntletTwo.every((c) => c === "M1" || c === "M2"));

  // 8. Code normalization for 7-map set
  assert.equal(normalizeBaseMapCode("Israel Gaza"), "M4");
  assert.equal(normalizeBaseMapCode("World"), "M5");
  assert.equal(normalizeBaseMapCode("Hormuz Gulf"), "M6");
  assert.equal(normalizeBaseMapCode("Malacca Pearl"), "M7");
  assert.equal(normalizeBaseMapCode("M9"), "M1"); // removed code falls back cleanly

  // 9. Deterministic Neon /bcs-map-photo-auditor parser
  const markerSample = `
---AL-MUFLIH-MAP-AUDIT---
{
  "mapCode": "M6",
  "overlayCode": null,
  "durationSecs": 24,
  "proportionScore4": 4,
  "factualScore4": 4,
  "presentationScore4": 3,
  "passedSpeed": true,
  "passedAccuracy": true,
  "recommendedAction": "advance",
  "tverskyWarnings": ["Persian Gulf NW-SE slant clean"],
  "factualFixes": ["Strait of Hormuz & Gulf of Oman labeled"],
  "praiseBn": "হরমুজ প্রণালী ও পারস্য উপসাগরের বাঁক দারুণ হয়েছে!",
  "oneLineErrorLog": "M6: 24s — Qatar peninsula slightly small",
  "tomorrowBendDrill": "Repeat Qatar thumb curve 5x"
}
---END-AL-MUFLIH-MAP-AUDIT---
`;
  const parsedMarker = parseNeonMapAuditPaste(markerSample, { phaseNumber: 5 });
  assert.equal(parsedMarker.ok, true);
  if (parsedMarker.ok) {
    assert.equal(parsedMarker.data.mapCode, "M6");
    assert.equal(parsedMarker.data.totalScore12, 11);
    assert.equal(parsedMarker.data.recommendedAction, "advance");
  }

  // 10. Geographic Latitude/Longitude & Tropic of Cancer guides for all 7 maps
  for (const m of BASE_MAPS_7) {
    const geo = MAP_GEO_GUIDES[m.code];
    assert.ok(geo.extentLatEn.length > 0, `Missing lat extent for ${m.code}`);
    assert.ok(geo.extentLonEn.length > 0, `Missing lon extent for ${m.code}`);
    assert.ok(geo.lines.length >= 2, `Missing geo lines for ${m.code}`);
    for (const ln of geo.lines) {
      assert.ok(
        ln.posPct >= 0 && ln.posPct <= 100,
        `Out-of-bounds line posPct for ${m.code}:${ln.id}`
      );
    }
  }
  assert.ok(
    MAP_GEO_GUIDES.M1.lines.some((l) => l.kind === "tropic"),
    "M1 must mark Tropic of Cancer (23.5°N)"
  );
  assert.ok(
    MAP_GEO_GUIDES.M5.lines.some((l) => l.kind === "equator") &&
      MAP_GEO_GUIDES.M5.lines.some((l) => l.kind === "tropic"),
    "M5 World Map must include Equator and Tropics"
  );

  // 11. Dynamic Daily Target Auto-Scheduler
  const makeCard = (
    templateCode: MapTemplateCode,
    opts?: Partial<MapCardDTO>
  ): MapCardDTO => ({
    id: `c-${templateCode}`,
    templateCode,
    templateKind: templateCode.startsWith("O") ? "overlay" : "base",
    unlocked: true,
    unlockedLogDate: "2027-01-01",
    acquisitionDaysDone: 0,
    leitnerSlot: 2,
    nextDueLogDate: "2027-12-31",
    totalDraws: 4,
    passedDraws: 4,
    bestTimeSecs: 26,
    lastTimeSecs: 26,
    lastPracticedDate: "2027-01-01",
    overlayReady: false,
    lastDriftNote: null,
    ...opts,
  });

  const sampleBases = BASE_MAPS_7.map((m) => makeCard(m.code));
  const sampleOverlays = MODULAR_OVERLAYS_6.map((o) => makeCard(o.code));

  // Pre-campaign -> M1 headstart
  assert.equal(
    computeScheduledDailyTarget({
      campaign: preState,
      baseCards: sampleBases,
      overlayCards: sampleOverlays,
      todayLogical: "2026-12-29",
    }).mapCode,
    "M1"
  );

  // Phase 1 progression: Day 1=M1, Day 10=M2, Day 19=M3, Day 37=M5, Day 55=M7
  const phase1Checks: Array<[number, string]> = [
    [1, "M1"],
    [10, "M2"],
    [19, "M3"],
    [37, "M5"],
    [55, "M7"],
  ];
  for (const [d, expected] of phase1Checks) {
    const res = computeScheduledDailyTarget({
      campaign: {
        isPreCampaign: false,
        daysUntilStart: 0,
        campaignDay: d,
        phase: MAP_PHASES[0],
      },
      baseCards: sampleBases,
      overlayCards: sampleOverlays,
      todayLogical: "2027-01-10",
    });
    assert.equal(res.mapCode, expected, `Phase 1 Day ${d} expected ${expected}`);
    assert.equal(res.overlayCode, null);
  }

  // Phase 2 prioritizes due Box 1 card (M3)
  const phase2Bases = sampleBases.map((c) =>
    c.templateCode === "M3"
      ? { ...c, leitnerSlot: 1, nextDueLogDate: "2027-03-01" }
      : c
  );
  const phase2Target = computeScheduledDailyTarget({
    campaign: {
      isPreCampaign: false,
      daysUntilStart: 0,
      campaignDay: 65,
      phase: MAP_PHASES[1],
    },
    baseCards: phase2Bases,
    overlayCards: sampleOverlays,
    todayLogical: "2027-03-06",
  });
  assert.equal(phase2Target.mapCode, "M3");

  // Phase 4 Day 181 -> M1+O1, Day 193 -> M5+O5 (compatibleBases[0])
  const day181 = computeScheduledDailyTarget({
    campaign: {
      isPreCampaign: false,
      daysUntilStart: 0,
      campaignDay: 181,
      phase: MAP_PHASES[3],
    },
    baseCards: sampleBases,
    overlayCards: sampleOverlays,
    todayLogical: "2027-06-30",
  });
  assert.equal(day181.mapCode, "M1");
  assert.equal(day181.overlayCode, "O1");

  const day193 = computeScheduledDailyTarget({
    campaign: {
      isPreCampaign: false,
      daysUntilStart: 0,
      campaignDay: 193,
      phase: MAP_PHASES[3],
    },
    baseCards: sampleBases,
    overlayCards: sampleOverlays,
    todayLogical: "2027-07-12",
  });
  assert.equal(day193.mapCode, "M5");
  assert.equal(day193.overlayCode, "O5");

  // Phase 5 targets slowest map (>28s)
  const phase5Bases = sampleBases.map((c) =>
    c.templateCode === "M4" ? { ...c, bestTimeSecs: 45 } : c
  );
  assert.equal(
    computeScheduledDailyTarget({
      campaign: day250,
      baseCards: phase5Bases,
      overlayCards: sampleOverlays,
      todayLogical: "2027-09-07",
    }).mapCode,
    "M4"
  );

  // 8. 4-Day Acquisition Window & Same-Day Multi-Draw Slot-Jump Guard
  // Day 1: multiple passes (target_drill + cold + 3 gauntlets + neon) must hold Slot 1 (+1d) and acquisitionDaysDone === 1
  const acqDay1 = resolveMapCardAttemptTransition({
    currentSlot: 1,
    acquisitionDaysDone: 0,
    lastPracticedDate: null,
    currentNextDueLogDate: "2027-01-01",
    logDate: "2027-01-01",
    passed: true,
    updateCardSlot: false,
  });
  assert.equal(acqDay1.nextSlot, 1);
  assert.equal(acqDay1.nextAcquisitionDaysDone, 1);
  assert.equal(acqDay1.nextDueLogDate, "2027-01-02");

  const acqDay1SecondDraw = resolveMapCardAttemptTransition({
    currentSlot: acqDay1.nextSlot,
    acquisitionDaysDone: acqDay1.nextAcquisitionDaysDone,
    lastPracticedDate: "2027-01-01",
    currentNextDueLogDate: acqDay1.nextDueLogDate,
    logDate: "2027-01-01",
    passed: true,
    updateCardSlot: true,
  });
  assert.equal(acqDay1SecondDraw.nextSlot, 1, "Day 1 acquisition must stay at Slot 1");
  assert.equal(acqDay1SecondDraw.nextAcquisitionDaysDone, 1, "Cannot count multiple acquisition days on same date");

  // Completing Day 4 of acquisition graduates into Cepeda Slot 1 (+2d)
  const acqDay4Grad = resolveMapCardAttemptTransition({
    currentSlot: 1,
    acquisitionDaysDone: 3,
    lastPracticedDate: "2027-01-03",
    currentNextDueLogDate: "2027-01-04",
    logDate: "2027-01-04",
    passed: true,
    updateCardSlot: true,
  });
  assert.equal(acqDay4Grad.nextAcquisitionDaysDone, 4);
  assert.equal(acqDay4Grad.nextSlot, 1);
  assert.equal(acqDay4Grad.nextDueLogDate, "2027-01-06");

  // Post-acquisition same-day second pass cannot jump another Cepeda slot on same date
  const cepedaPass1 = resolveMapCardAttemptTransition({
    currentSlot: 1,
    acquisitionDaysDone: 4,
    lastPracticedDate: "2027-01-04",
    currentNextDueLogDate: "2027-01-06",
    logDate: "2027-01-06",
    passed: true,
    updateCardSlot: true,
  });
  assert.equal(cepedaPass1.nextSlot, 2);
  assert.equal(cepedaPass1.nextDueLogDate, "2027-01-10");

  const cepedaSameDayPass2 = resolveMapCardAttemptTransition({
    currentSlot: cepedaPass1.nextSlot,
    acquisitionDaysDone: 4,
    lastPracticedDate: "2027-01-06",
    currentNextDueLogDate: cepedaPass1.nextDueLogDate,
    logDate: "2027-01-06",
    passed: true,
    updateCardSlot: true,
  });
  assert.equal(cepedaSameDayPass2.nextSlot, 2, "Must guard against same-day slot catapult");

  const cepedaFailReset = resolveMapCardAttemptTransition({
    currentSlot: 3,
    acquisitionDaysDone: 4,
    lastPracticedDate: "2027-01-06",
    currentNextDueLogDate: "2027-01-13",
    logDate: "2027-01-13",
    passed: false,
    updateCardSlot: true,
  });
  assert.equal(cepedaFailReset.nextSlot, 1);
  assert.equal(cepedaFailReset.nextDueLogDate, "2027-01-15");

  console.log("✓ All 53rd BCS Rapid Map Mastery unit tests passed!");
}

runMapsTests();
