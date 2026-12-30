import { z } from "zod";
import type { ExtractedStagingDraft } from "./gemini-uttoron";
import {
  extractScopeLectureCodes,
  foldBanglaDigits,
  lintCardAtomicity,
  matchCanonicalLectureCode,
  normalizeBanglaText,
} from "./uttoron-bangla";
import { UTTORON_LECTURE_MAP } from "./uttoron-syllabus";
import type {
  UttoronCardCategory,
  UttoronParsedRoutineRowDraft,
  UttoronPresetTier,
  UttoronRoutineEventType,
  UttoronSubjectSlug,
} from "./uttoron-types";

// ============================================================================
// 1. GEMINI 4 NEON PRO PROMPT BUILDERS (COPY -> PASTE BACK IN 0MS)
// ============================================================================

export function buildNeonProKhataPrompt(params: {
  lectureCode: string;
  lectureTitleBn: string;
  topicsBn: string;
  preferredCategory: UttoronCardCategory;
  extraNotes?: string;
}): string {
  const categoryGuide =
    params.preferredCategory === "confusion_option"
      ? "Focus primarily on Option Confusions (A vs B) & memory hooks."
      : params.preferredCategory === "unseen_question"
        ? "Focus primarily on Unseen / New exam questions."
        : params.preferredCategory === "written_ammo"
          ? "Extract single deployable Written Ammo citations/data."
          : "Extract atomic facts, cloze blanks, or option contrasts.";

  return `/bcs-uttoron-khata-extractor
Target Lecture: ${params.lectureCode} — ${params.lectureTitleBn}
Syllabus Scope: ${params.topicsBn}
Preferred Category: ${params.preferredCategory} (${categoryGuide})
My Study Stack: Uttoron Preli Books + Uttoron Preli Digest + Foundation Classes + Google/YouTube.

Please inspect the attached Confusion Khata photo(s) / Digest page / notes${
    params.extraNotes?.trim()
      ? ` AND/OR text below:\n${params.extraNotes.trim().slice(0, 4000)}`
      : " (I am attaching photo(s) or pasting my notes)."
  }

RULES:
1. First give a brief, clear explanation in সহজ বাংলা + English for any Option A vs B confusions or conceptual traps.
2. Verify any 2024–2026 Bangladesh updates (RPO-2025 Tk 50,000 deposit & Art. 91AA, 15th/16th Amendment SC verdicts, UNGA LDC 24 Nov 2029).
3. Follow Wozniak's Minimum Information Principle: keep each "backAnswer" strictly <= 18 words (one atomic fact or one A-vs-B contrast per card; split multi-item lists).
4. ALWAYS end with this EXACT machine-readable block so I can paste your reply into Al-Muflih to auto-add the cards straight to FSRS-6:

---AL-MUFLIH-UTTORON-CARDS---
{
  "lectureCode": "${params.lectureCode}",
  "items": [
    {
      "cardCategory": "${params.preferredCategory}",
      "frontPrompt": "[${params.lectureCode}] Concise Bangla/English question or {{c1::cloze}} prompt",
      "backAnswer": "Atomic answer <= 18 words",
      "optionAContrast": "Option A vs Option B (if confusion, else empty string)",
      "distinguishingHook": "1-line Bangla/English memory shortcut (মনে রাখার সূত্র)",
      "sourceQuote": "Short phrase from my Khata/Digest"
    }
  ]
}
---END-AL-MUFLIH-UTTORON-CARDS---`;
}

export function buildNeonProFeynmanPrompt(params: {
  lectureCode: string;
  lectureTitleBn: string;
  topicsBn: string;
  outlineDraft: string;
}): string {
  return `/bcs-uttoron-feynman-auditor
Lecture: ${params.lectureCode} — ${params.lectureTitleBn}
Topics: ${params.topicsBn}

My Closed-Book Feynman Attempt (written from memory without looking at Uttoron Preli Digest / Book):
${params.outlineDraft.trim() || "[I am attaching a photo of my handwritten closed-book Feynman page]"}

Please:
1. Praise what I recalled accurately, then pinpoint ONLY my missing/fuzzy concepts or 2024–2026 factual gaps in সহজ বাংলা + simple English.
2. Give 1 simple real-world/Bangladesh analogy to lock the hardest idea.
3. End with 2–3 atomic gap/Written-Ammo FSRS-6 cards inside this EXACT block so I can paste them back into Al-Muflih:

---AL-MUFLIH-UTTORON-CARDS---
{
  "lectureCode": "${params.lectureCode}",
  "items": [
    {
      "cardCategory": "written_ammo",
      "frontPrompt": "[${params.lectureCode} • Feynman Gap] ...",
      "backAnswer": "Atomic fact <= 18 words",
      "optionAContrast": "",
      "distinguishingHook": "1-line memory anchor",
      "sourceQuote": "Feynman Gap Audit"
    }
  ]
}
---END-AL-MUFLIH-UTTORON-CARDS---`;
}

export function buildNeonProRoutinePrompt(routinePartHint = "Part-02"): string {
  return `/bcs-uttoron-routine-importer
Target Routine Part: ${routinePartHint}

Please read the attached Uttoron 53rd BCS Pioneer Routine PDF / screenshot(s) completely and extract EVERY class and exam row in chronological order.
RULES:
1. Convert DD.MM.YY dates (e.g. ২৬.০২.২৭) into strict ISO YYYY-MM-DD (e.g. 2027-02-26).
2. If a row has BOTH a Live Class and a Live Exam, include both fields on that row!
3. Mark "ramadanShifted": true and "liveTimeDhaka": "14:30" if Ramadan 2:30 PM timing applies; otherwise "19:00".
4. ALWAYS end with this EXACT machine-readable block so I can paste it into Al-Muflih to auto-adjust my routine & FSRS Easy-Day shields:

---AL-MUFLIH-UTTORON-ROUTINE---
{
  "routinePart": "${routinePartHint}",
  "rows": [
    {
      "eventDateIso": "2027-02-26",
      "dayLabelBn": "শুক্রবার",
      "liveClassLabel": "বাংলাদেশ বিষয়াবলি-০৪",
      "liveTimeDhaka": "19:00",
      "examLabel": "বাংলাদেশ বিষয়াবলি-০৩ MCQ (30×1=30)",
      "examType": "daily_exam",
      "mcqCount": 30,
      "writtenMarks": 0,
      "durationMin": 15,
      "scopeText": "বাংলাদেশ বিষয়াবলি-০৩",
      "ramadanShifted": false
    }
  ]
}
---END-AL-MUFLIH-UTTORON-ROUTINE---`;
}

// ============================================================================
// 2. DETERMINISTIC NEON PRO OUTPUT PARSERS (ZERO EXTERNAL API CALL)
// ============================================================================

const neonCardItemZ = z.object({
  cardCategory: z
    .enum([
      "confusion_option",
      "unseen_question",
      "lecture_fact",
      "homework_item",
      "written_ammo",
      "cloze_fact",
    ])
    .optional()
    .default("confusion_option"),
  frontPrompt: z.string().trim().min(3).max(600),
  backAnswer: z.string().trim().min(1).max(500),
  optionAContrast: z.string().trim().max(300).optional().default(""),
  distinguishingHook: z.string().trim().max(300).optional().default(""),
  sourceQuote: z.string().trim().max(320).optional().default(""),
});

const neonCardsPayloadZ = z.union([
  z.object({
    lectureCode: z.string().trim().optional(),
    items: z.array(neonCardItemZ).min(1).max(40),
  }),
  z.array(neonCardItemZ).min(1).max(40),
]);

function extractBlockOrJsonFence(
  rawText: string,
  startMarker: string,
  endMarker: string,
  requiredKeyword: string
): string | null {
  const escapedStart = startMarker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedEnd = endMarker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const markerRe = new RegExp(
    `${escapedStart}\\s*([\\s\\S]*?)\\s*${escapedEnd}`,
    "i"
  );
  const markerMatch = rawText.match(markerRe);
  if (markerMatch?.[1]) {
    return markerMatch[1]
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
  }

  const fenceMatches = Array.from(
    rawText.matchAll(/```(?:json)?\s*([\s\S]*?)\s*```/gi)
  );
  for (let i = fenceMatches.length - 1; i >= 0; i--) {
    const inner = fenceMatches[i][1]?.trim();
    if (
      inner &&
      (inner.startsWith("{") || inner.startsWith("[")) &&
      inner.includes(requiredKeyword)
    ) {
      return inner;
    }
  }

  const trimmed = rawText.trim();
  if (
    (trimmed.startsWith("{") || trimmed.startsWith("[")) &&
    trimmed.includes(requiredKeyword)
  ) {
    return trimmed;
  }

  return null;
}

export function isNeonProCardsOutput(rawText: string): boolean {
  return (
    /---AL-MUFLIH-UTTORON-CARDS---/i.test(rawText) ||
    extractBlockOrJsonFence(
      rawText,
      "---AL-MUFLIH-UTTORON-CARDS---",
      "---END-AL-MUFLIH-UTTORON-CARDS---",
      "frontPrompt"
    ) !== null
  );
}

export function parseNeonProCardsPaste(
  rawText: string,
  fallbackLectureCode: string,
  fallbackCategory: UttoronCardCategory = "confusion_option"
): ExtractedStagingDraft[] {
  const text = rawText.trim();
  if (!text) {
    throw new Error("Paste Gemini 4 Neon Pro's output first.");
  }

  const jsonStr = extractBlockOrJsonFence(
    text,
    "---AL-MUFLIH-UTTORON-CARDS---",
    "---END-AL-MUFLIH-UTTORON-CARDS---",
    "frontPrompt"
  );
  if (!jsonStr) {
    throw new Error(
      "Could not find the ---AL-MUFLIH-UTTORON-CARDS--- JSON block. Use 'Copy Prompt for Neon Pro' first so Neon Pro includes the exact block."
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonStr);
  } catch {
    throw new Error(
      "Found the Neon Pro cards block, but JSON syntax was broken. Copy the full ---AL-MUFLIH-UTTORON-CARDS--- ... ---END-AL-MUFLIH-UTTORON-CARDS--- block."
    );
  }

  const validated = neonCardsPayloadZ.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(
      "Neon Pro JSON is missing required fields (items[].frontPrompt / backAnswer)."
    );
  }

  const rawItems = Array.isArray(validated.data)
    ? validated.data
    : validated.data.items;
  const resolvedCodeRaw = Array.isArray(validated.data)
    ? fallbackLectureCode
    : validated.data.lectureCode || fallbackLectureCode;
  const lectureCode =
    matchCanonicalLectureCode(resolvedCodeRaw) ?? fallbackLectureCode;
  const lectureMeta = UTTORON_LECTURE_MAP[lectureCode];
  const subjectTrack: UttoronSubjectSlug =
    lectureMeta?.subjectTrack ?? "bd_affairs";

  return rawItems.map((item) => {
    const frontPrompt = normalizeBanglaText(item.frontPrompt);
    const backAnswer = normalizeBanglaText(item.backAnswer);
    const cardCategory: UttoronCardCategory =
      item.cardCategory ?? fallbackCategory;
    const targetPreset: UttoronPresetTier =
      cardCategory === "confusion_option" || cardCategory === "unseen_question"
        ? "confusion_90"
        : "core_88";
    const lint = lintCardAtomicity(frontPrompt, backAnswer, subjectTrack);

    return {
      subjectTrack,
      lectureCode,
      cardCategory,
      targetPreset,
      frontPrompt,
      backAnswer,
      optionAContrast: item.optionAContrast?.trim()
        ? normalizeBanglaText(item.optionAContrast)
        : null,
      distinguishingHook: item.distinguishingHook?.trim()
        ? normalizeBanglaText(item.distinguishingHook)
        : null,
      sourceQuote: item.sourceQuote?.trim()
        ? normalizeBanglaText(item.sourceQuote)
        : "Gemini 4 Neon Pro",
      culturalRiskBand: lint.culturalRiskBand,
    };
  });
}

// Routine Neon Pro Paste Parser
const neonRoutinePayloadZ = z.object({
  routinePart: z.string().trim().min(2).max(40).default("Part-02"),
  rows: z
    .array(
      z.object({
        eventDateIso: z
          .string()
          .trim()
          .regex(/^\d{4}-\d{2}-\d{2}$/),
        dayLabelBn: z.string().trim().max(40).optional().default(""),
        liveClassLabel: z.string().trim().max(240).optional().default(""),
        liveTimeDhaka: z.string().trim().max(20).optional().default("19:00"),
        examLabel: z.string().trim().max(320).optional().default(""),
        examType: z
          .enum([
            "none",
            "daily_exam",
            "weekly_exam",
            "fortnightly_written",
            "monthly_exam",
            "mentoring",
          ])
          .optional()
          .default("none"),
        mcqCount: z.coerce.number().int().min(0).max(300).optional().default(0),
        writtenMarks: z.coerce
          .number()
          .int()
          .min(0)
          .max(300)
          .optional()
          .default(0),
        durationMin: z.coerce
          .number()
          .int()
          .min(0)
          .max(300)
          .optional()
          .default(0),
        scopeText: z.string().trim().max(320).optional().default(""),
        ramadanShifted: z.boolean().optional().default(false),
      })
    )
    .min(1)
    .max(120),
});

export function isNeonProRoutineOutput(rawText: string): boolean {
  return (
    /---AL-MUFLIH-UTTORON-ROUTINE---/i.test(rawText) ||
    extractBlockOrJsonFence(
      rawText,
      "---AL-MUFLIH-UTTORON-ROUTINE---",
      "---END-AL-MUFLIH-UTTORON-ROUTINE---",
      "eventDateIso"
    ) !== null
  );
}

export function parseNeonProRoutinePaste(
  rawText: string,
  routinePartHint = "Part-02"
): {
  routinePart: string;
  events: UttoronParsedRoutineRowDraft[];
} {
  const jsonStr = extractBlockOrJsonFence(
    rawText.trim(),
    "---AL-MUFLIH-UTTORON-ROUTINE---",
    "---END-AL-MUFLIH-UTTORON-ROUTINE---",
    "eventDateIso"
  );
  if (!jsonStr) {
    throw new Error(
      "Could not find ---AL-MUFLIH-UTTORON-ROUTINE--- JSON block."
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonStr);
  } catch {
    throw new Error(
      "Found Neon Pro routine block, but JSON syntax was invalid."
    );
  }

  const validated = neonRoutinePayloadZ.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error("Routine JSON is missing valid rows[].eventDateIso.");
  }

  const cleanPart = foldBanglaDigits(
    normalizeBanglaText(validated.data.routinePart || routinePartHint)
  ).trim();
  const partMatch = cleanPart.match(/(\d+)/);
  const routinePart = partMatch
    ? `Part-${partMatch[1].padStart(2, "0")}`
    : cleanPart.slice(0, 24) || "Part-02";
  const partPrefix = routinePart.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

  const events: UttoronParsedRoutineRowDraft[] = [];

  validated.data.rows.forEach((row, idx) => {
    const dayLabelBn = normalizeBanglaText(row.dayLabelBn ?? "");
    const classLabel = normalizeBanglaText(row.liveClassLabel ?? "");
    const examLabel = normalizeBanglaText(row.examLabel ?? "");
    const scopeText = normalizeBanglaText(row.scopeText ?? examLabel);

    if (
      examLabel &&
      row.examType !== "none" &&
      !/^[-–—]+$/.test(examLabel)
    ) {
      const eType: UttoronRoutineEventType = row.examType;
      const scopeCodes = extractScopeLectureCodes(scopeText || examLabel);
      const primaryCode =
        scopeCodes.length === 1
          ? scopeCodes[0]
          : matchCanonicalLectureCode(examLabel);

      const loadWeightOverride =
        eType === "monthly_exam"
          ? 0.35
          : eType === "weekly_exam"
            ? 0.5
            : eType === "fortnightly_written"
              ? 0.65
              : null;

      events.push({
        seedKey: `${partPrefix}-${row.eventDateIso}-EXM-${idx}`,
        routinePart,
        eventDate: row.eventDateIso,
        dayLabelBn,
        eventType: eType,
        titleBn: examLabel,
        titleEn: examLabel,
        lectureCode: primaryCode,
        scopeLectureCodes:
          scopeCodes.length > 0 ? scopeCodes : primaryCode ? [primaryCode] : [],
        startTimeDhaka: "00:00",
        windowHours: eType === "mentoring" ? null : 32,
        ramadanShifted: Boolean(row.ramadanShifted),
        mcqCount:
          row.mcqCount > 0
            ? row.mcqCount
            : eType === "weekly_exam"
              ? 100
              : eType === "monthly_exam"
                ? 200
                : eType === "daily_exam"
                  ? 30
                  : null,
        writtenMarks:
          row.writtenMarks > 0
            ? row.writtenMarks
            : eType === "fortnightly_written"
              ? 100
              : null,
        durationMin:
          row.durationMin > 0
            ? row.durationMin
            : eType === "weekly_exam"
              ? 60
              : eType === "monthly_exam"
                ? 120
                : eType === "fortnightly_written"
                  ? 180
                  : 15,
        loadWeightOverride,
      });
    }

    if (classLabel && !/^[-–—]+$/.test(classLabel)) {
      const isMentoring = /মেন্টরিং|mentoring/i.test(classLabel);
      const lecCode = matchCanonicalLectureCode(classLabel);
      events.push({
        seedKey: `${partPrefix}-${row.eventDateIso}-CLS-${idx}`,
        routinePart,
        eventDate: row.eventDateIso,
        dayLabelBn,
        eventType: isMentoring ? "mentoring" : "live_class",
        titleBn: classLabel,
        titleEn: lecCode ? `${lecCode} • ${classLabel}` : classLabel,
        lectureCode: lecCode,
        scopeLectureCodes: lecCode ? [lecCode] : [],
        startTimeDhaka:
          row.liveTimeDhaka || (row.ramadanShifted ? "14:30" : "19:00"),
        windowHours: null,
        ramadanShifted: Boolean(row.ramadanShifted),
        mcqCount: null,
        writtenMarks: null,
        durationMin: isMentoring ? 60 : 120,
        loadWeightOverride: null,
      });
    }
  });

  return { routinePart, events };
}
