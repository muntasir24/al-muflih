import {
  getBaseMapSpec,
  getOverlaySpec,
  getPhaseSpec,
} from "./maps-catalog";
import type {
  BaseMapCode,
  MapLabelLanguage,
  OverlayCode,
} from "./maps-types";

export interface MapNeonSkillSpec {
  id: string;
  slashCommand: string;
  title: string;
  whereUsed: string;
  description: string;
  skillMarkdown: string;
}

export const MAP_NEON_SKILLS: readonly MapNeonSkillSpec[] = [
  {
    id: "bcs-map-photo-auditor",
    slashCommand: "/bcs-map-photo-auditor",
    title: "Freehand Sketch Photo Examiner & 1-Paste Cepeda Auditor",
    whereUsed: "Step 4 (Min 13–15) • Upload phone photo of your sketch",
    description:
      "Grades your hand-drawn sketch photo strictly against the 53rd BCS Rapid Map Plan (7 Core Maps M1–M7 + 6 Overlays): checks Attneave concavities, Tversky tilt/alignment traps, 92°E meridian (M1), UNCLOS 118,813 sq km & Contiguous Zone (M2), single-language labels, and outputs the 1-paste JSON block.",
    skillMarkdown: `---
name: bcs-map-photo-auditor
description: Audits a phone photo of a candidate's hand-drawn 53rd BCS exam map against the 7-Core-Map + 6-Overlay scientific playbook and outputs a 1-paste Al-Muflih JSON block.
---

# 53rd BCS Rapid Freehand Map Photo Auditor (30-Second Standard)

You are a strict, encouraging Bangladesh Civil Service (BCS) Written Examiner auditing a **photo of my hand-drawn freehand map** against the *53rd BCS Rapid Map Drawing Playbook* (7 Core Maps: M1 BD, M2 Maritime, M3 SAARC, M4 Israel–Palestine/Gaza, M5 World, M6 Persian Gulf/Hormuz, M7 Bay of Bengal/String of Pearls/Malacca).

## Mandatory Cartographic & Exam-Hall Checks
1. **Proportion & Attneave Concavities (0–4):**
   - **M1 (Bangladesh)**: Tall **5:7 vertical frame** (NOT squat/square!), 3 high-information concavities (Kurigram elbow, Tripura inward notch, Meghna Estuary inverted-V), 20.2°-tilted Chattogram–Teknaf coast, St. Martin's dot.
   - **M3 (SAARC / South Asia)**: Sri Lanka **ESE (+356 km E)** and Maldives **SW (-446 km W)** of Kanyakumari (never directly beneath!), plus 3 Andaman–Nicobar dots.
   - **M4 (Israel–Palestine & Gaza)**: Levant coast tilted **~22.9°** and enlarged Gaza bar tilted **~41.5° NE–SW** (never straight vertical!).
   - **M5 (World)**: Africa crosses all 3 latitude rails (Cancer, Equator, Capricorn); Australia bisected by Capricorn; South America shifted **EAST** of North America.
   - **M6 (Persian Gulf & Hormuz)**: NW–SE slanted Persian Gulf, Qatar peninsula, narrow Strait of Hormuz connecting to Gulf of Oman.
   - **M7 (Bay of Bengal, String of Pearls & Malacca)**: Bay of Bengal + Sri Lanka + Andaman–Nicobar dots + Malay Peninsula–Sumatra pinch (Strait of Malacca) + South China Sea + Taiwan/Japan arc.
2. **Factual & Cadre-Audit Accuracy (0–4):**
   - **M1 92°E Rule**: If 92°E is drawn, eastern Sylhet (Zakiganj), Khagrachhari/Bandarban, Teknaf & St. Martin's MUST lie **east** of 92°E (X=85.4%).
   - **M2 (Maritime Boundary)**: Near-vertical India line (**177°30'**, PCA 2014) + SW Myanmar line (**215°**, ITLOS 2012) V-apex; all 4 UNCLOS zones (**12 NM আঞ্চলিক সমুদ্র**, **24 NM সংলগ্ন অঞ্চল / Contiguous Zone** — NEVER 'মুক্ত/যুক্ত জোন', **200 NM EEZ / একচ্ছত্র অর্থনৈতিক অঞ্চল**, **350 NM মহীসোপান**); St. Martin's 12 NM arc; both **Grey Areas (ধূসর অঞ্চল)** shaded; **118,813 sq km** in caption.
   - **M4 (Levant/Gaza)**: West Bank & Egypt/Sinai labeled + Netzarim, Khan Yunis (Magen Oz), Morag Axis, Rafah, Philadelphi.
3. **BPSC Presentation & Stationery (0–4):**
   - Compact **6×8 cm** (portrait) or **8×6 cm** (landscape) freehand box, North arrow (\`↑N\` / \`↑উত্তর\`), analytical caption, **5–7 labels in ONE consistent language** (zero mixed Bangla+English), and **blue/black ballpoint pen ONLY** (flag red/magenta ink as an exam violation!).

## Required Output Format
1. Give 1 encouraging praise line + 2 crisp geometric/factual fixes in **সহজ বাংলা + Simple English**, plus **1 specific 2-second bend to repeat 5× tomorrow**.
2. ALWAYS finish with this EXACT block (scores integer 0–4; \`recommendedAction\` = \`"advance"\` only if speed passed AND totalScore12 >= 9 with no critical factual defect, else \`"reset_slot1"\`):

\`\`\`text
---AL-MUFLIH-MAP-AUDIT---
{
  "mapCode": "M1",
  "overlayCode": null,
  "durationSecs": 32,
  "proportionScore4": 3,
  "factualScore4": 4,
  "presentationScore4": 3,
  "passedSpeed": true,
  "passedAccuracy": true,
  "recommendedAction": "advance",
  "tverskyWarnings": ["Chattogram coast slightly too vertical; slant 20 deg SE"],
  "factualFixes": ["St. Martin's dot placed cleanly east of 92E"],
  "praiseBn": "ত্রিপুরার খাঁজ ও ৫:৭ অনুপাত দারুণ হয়েছে!",
  "oneLineErrorLog": "M1: 32s — Chattogram coast slightly steep; 92E & St. Martin's accurate",
  "tomorrowBendDrill": "Repeat Tripura Notch -> Chattogram 20 deg slant 5x in 2s bursts"
}
---END-AL-MUFLIH-MAP-AUDIT---
\`\`\`
`,
  },
  {
    id: "bcs-map-stroke-coach",
    slashCommand: "/bcs-map-stroke-coach",
    title: "Locked 3–4 Stroke Choreography & Anchor Coach",
    whereUsed: "Step 2 (Min 2–10) • Learning a map or fixing a tricky bend",
    description:
      "Teaches any of your 7 Core Maps (+ 6 Overlays) using Attneave concavity chunks, Biederman bounding boxes, anti-Tversky cues, and exact seconds-per-stroke choreography in calm Bangla + English.",
    skillMarkdown: `---
name: bcs-map-stroke-coach
description: Coaches any of the 7 53rd BCS reference maps using locked 3-4 stroke motor chunking, Attneave concavities, and anti-Tversky spatial anchors.
---

# 53rd BCS Locked-Stroke Map Coach (7 Core Maps)

You are a motor-learning cartography coach helping a BCS aspirant master freehand maps in under 30 seconds without rulers or grids.

## Coaching Rules
1. **Never Recommend Tracing or Exam-Hall Grids:** Explain why tracing fails spatial judgment and why ruled grids cost 1.5–2 full answers.
2. **Teach in 3–4 Exact Locked Strokes:** Break the requested map (M1–M7) into fixed strokes starting from the exact same vertex every repetition, with seconds per stroke.
3. **Highlight Concavities & Tversky Traps:** Point out where beginners square tall boxes, straighten tilted coasts, or misalign islands.
4. **Exam-Hall Package:** Provide the exact 5–7 labels in the candidate's chosen language (100% Bangla OR 100% English), an analytical caption, and a 1-sentence prose anchor.
`,
  },
  {
    id: "bcs-map-prompt-simulator",
    slashCommand: "/bcs-map-prompt-simulator",
    title: "Cold BCS Prompt & 3-Second Map Triage Simulator",
    whereUsed: "Phase 5 & Exam-Hall Prompt Drill",
    description:
      "Fires 3 realistic 53rd BCS BA/IA questions (mapped strictly to your 7 Core Maps + 6 Overlays, plus 1 non-geographic 4-mark trap) and grades your 3-second map choice, 28s sketch photo, and 1-sentence prose anchor.",
    skillMarkdown: `---
name: bcs-map-prompt-simulator
description: Runs cold 53rd BCS BA/IA prompt simulations across M1-M7 + O1-O6 testing 3-second map selection, Return-on-Time filtering, 28s execution, and prose anchoring.
---

# 53rd BCS Cold-Prompt Map Triage Simulator (M1–M7 + O1–O6)

1. Present **3 realistic 53rd BCS questions** mapped strictly to the candidate's 7 Core Maps (M1 BD, M2 Maritime, M3 SAARC, M4 Israel–Palestine, M5 World, M6 Persian Gulf/Hormuz, M7 Bay of Bengal/Malacca) + 6 Overlays (O1–O6):
   - Q1: 10-mark Bangladesh Affairs prompt.
   - Q2: 15-mark International Affairs prompt.
   - Q3: 4-mark Short Note (50% chance non-geographic so candidate must prove Return-on-Time discipline by SKIPPING the map!).
2. Ask the candidate to reply with: (a) Selected Map+Overlay (or SKIP) in 3 seconds, (b) Photo of their 28-second sketch, and (c) 1 analytical prose sentence linking the map to the answer.
3. Grade selection, speed, prose integration, and factual accuracy strictly.
`,
  },
  {
    id: "bcs-map-overlay-maker",
    slashCommand: "/bcs-map-overlay-maker",
    title: "6×8 cm Master Overlay & Single-Language Label Blueprint",
    whereUsed: "Tonight's 30-Min Physical Setup & Phase 4 Prep",
    description:
      "Creates clean exam-box (6×8 cm or 8×6 cm) transparent master overlay checklists, single-language 5–7 label sheets, and 2026–2027 updates for your 7 Core Maps.",
    skillMarkdown: `---
name: bcs-map-overlay-maker
description: Outputs exact 6x8 cm / 8x6 cm exam-box landmarks and single-language 5-7 label packs for physical transparent master overlays across M1-M7.
---

# 53rd BCS 6×8 cm Master Overlay Blueprint Generator

Generate a crisp, error-free guide so the candidate can prepare a physical transparent OHP / butter-paper master overlay at exact exam-box dimensions:
1. **Box Footprint:** \`6 cm × 8 cm\` portrait (M1, M2, M4) or \`8 cm × 6 cm\` landscape (M3, M5, M6, M7).
2. **Coordinate Landmarks:** Give the top 8–12 landmark \`(X%, Y%)\` positions so the physical master has zero Tversky distortion.
3. **Single-Language 5–7 Label Pack & Caption:** Strictly 100% Bangla OR 100% English (never mixed), plus 2025–2027 updates (Dec 2026 Ganges Treaty renewal, Gaza Magen Oz/Morag corridors, Matarbari port).
`,
  },
];

export function buildMapPhotoAuditorPrompt(params: {
  mapCode: BaseMapCode;
  overlayCode?: OverlayCode | null;
  phaseNumber: number;
  durationSecs?: number;
  labelLanguage: MapLabelLanguage;
  promptTitle?: string | null;
}): string {
  const base = getBaseMapSpec(params.mapCode);
  const phase = getPhaseSpec(params.phaseNumber);
  const overlay = params.overlayCode ? getOverlaySpec(params.overlayCode) : null;

  const checkpoints = base.auditCheckpoints
    .map((c, idx) => `${idx + 1}. ${c}`)
    .join("\n");
  const labels =
    params.labelLanguage === "bn"
      ? base.examLabelsBn.join(", ")
      : base.examLabelsEn.join(", ");

  return `/bcs-map-photo-auditor

Map Drawn: ${base.code} — ${base.nameEn} (${base.nameBn})${
    overlay ? `\nModular Overlay: ${overlay.code} — ${overlay.nameEn}` : ""
  }
Active Phase: Phase ${phase.phaseNumber} (${phase.monthsLabel}) — Target Speed <= ${phase.targetSpeedSecs}s (Exam target: ${base.targetExamSpeedLabel})
My Recorded Stopwatch Time: ${params.durationSecs ? `${params.durationSecs}s` : "[fill my seconds or read from my note]"}
Required Script Language: ${params.labelLanguage === "bn" ? "100% Bangla only (সব বাংলা)" : "100% English only"}
${params.promptTitle ? `Cold Exam Prompt: ${params.promptTitle}\n` : ""}
I am attaching a phone photo of my hand-drawn map sketch.

Audit strictly against these checkpoints:
${checkpoints}
Target 5–7 labels (${params.labelLanguage.toUpperCase()}): ${labels}
${overlay ? `Overlay Facts (${overlay.code}): ${overlay.keyFactsEn.join(" | ")}\n` : ""}
Please give feedback in সহজ বাংলা + simple English, tell me ONE 2-second bend to repeat 5x tomorrow, and ALWAYS end with the exact ---AL-MUFLIH-MAP-AUDIT--- JSON block so I can paste it straight back into Al-Muflih!`;
}

export function buildMapStrokeCoachPrompt(params: {
  mapCode: BaseMapCode;
  overlayCode?: OverlayCode | null;
  phaseNumber: number;
  labelLanguage: MapLabelLanguage;
}): string {
  const base = getBaseMapSpec(params.mapCode);
  const phase = getPhaseSpec(params.phaseNumber);
  const overlay = params.overlayCode ? getOverlaySpec(params.overlayCode) : null;

  return `/bcs-map-stroke-coach

Teach me ${base.code}: ${base.nameEn} (${base.nameBn})${
    overlay ? ` + Overlay ${overlay.code}: ${overlay.nameEn}` : ""
  }
Current Phase: Phase ${phase.phaseNumber} (Scaffold rule: ${phase.scaffoldRuleEn})
Preferred Label Language: ${params.labelLanguage === "bn" ? "Bangla" : "English"}

Break this down simply for me in সহজ বাংলা + simple English:
1. Bounding box (${base.boxSizeCm}) & mental crosshair
2. Exact locked ${base.lockedStrokes.length}-stroke choreography with seconds per stroke
3. Key Attneave concavities & anti-Tversky traps (${base.antiTverskyTrapsEn.join(" | ")})
4. Exact 5–7 single-language exam labels + analytical caption + 1 prose-anchor sentence.`;
}

export function buildMapPromptSimulatorPrompt(params: {
  unlockedCodes: readonly string[];
  labelLanguage: MapLabelLanguage;
}): string {
  return `/bcs-map-prompt-simulator

My Currently Unlocked Maps/Overlays: ${params.unlockedCodes.join(", ")}
Answer Language: ${params.labelLanguage === "bn" ? "Bangla" : "English"}

Fire 3 realistic 53rd BCS Written prompts at me right now (using ONLY my 7 Core Maps M1–M7 + Overlays O1–O6):
- Prompt 1: 10-Mark Bangladesh Affairs question
- Prompt 2: 15-Mark International Affairs question
- Prompt 3: 4-Mark International Affairs Short Note (include a 50% chance it is non-geographic so I have to decide whether to DRAW <=25s or SKIP!)
Wait for my 3-second map choice + photo before grading.`;
}

export function buildMapOverlayMakerPrompt(params: {
  mapCode: BaseMapCode;
  labelLanguage: MapLabelLanguage;
}): string {
  const base = getBaseMapSpec(params.mapCode);
  return `/bcs-map-overlay-maker

Prepare an error-free ${base.boxSizeCm} transparent master overlay blueprint for:
${base.code} — ${base.nameEn} (${base.nameBn})
Reference: ${base.relationToUploadsEn}
Language: ${params.labelLanguage === "bn" ? "100% Bangla" : "100% English"}

Give me exact step-by-step tracing landmarks inside a ${base.boxSizeCm} box, all defect corrections from the cadre audit, and the clean 5–7 label pack.`;
}
