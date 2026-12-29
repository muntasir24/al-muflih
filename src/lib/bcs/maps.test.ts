import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BANGLADESH_12_ANCHORS,
  BASE_MAPS_7,
  CADRE_6_MAP_AUDIT,
  MAP_PHASES,
  MERIDIAN_92E_X_PCT,
  MODULAR_OVERLAYS_6,
  computeMapCampaignState,
  computeNextCepedaState,
  pickInterleavedGauntlet,
  shouldCheckKrOverlay,
} from "./maps-catalog";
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

  console.log("✓ All 53rd BCS Rapid Map Mastery unit tests passed!");
}

runMapsTests();
