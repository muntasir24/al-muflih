import { z } from "zod";
import { getGeminiApiKey } from "./gemini-vocab";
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
  UttoronCulturalRiskBand,
  UttoronParsedRoutineRowDraft,
  UttoronPresetTier,
  UttoronRoutineEventType,
  UttoronSubjectSlug,
} from "./uttoron-types";

const GEMINI_UTTORON_MODELS = [
  "gemini-2.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
] as const;

async function callGeminiUttoronJson<T>(params: {
  systemPrompt: string;
  parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  >;
  responseSchema: Record<string, unknown>;
  zodSchema: z.ZodType<T>;
  temperature: number;
}): Promise<{ data: T; modelUsed: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY_FREE is not configured in .env.local. You can still add Confusion Khata cards & Routine rows manually!"
    );
  }

  let lastErr = "Gemini request failed.";

  for (const model of GEMINI_UTTORON_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: params.systemPrompt }],
            },
            contents: [{ role: "user", parts: params.parts }],
            generationConfig: {
              temperature: params.temperature,
              responseMimeType: "application/json",
              responseSchema: params.responseSchema,
            },
          }),
          signal: controller.signal,
          cache: "no-store",
        }
      );

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        lastErr = `Gemini (${model}) HTTP ${res.status}: ${errBody.slice(0, 220)}`;
        if (res.status === 404 || res.status === 429 || res.status >= 500) {
          continue;
        }
        throw new Error(lastErr);
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!rawText) {
        lastErr = `Gemini (${model}) returned an empty response.`;
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();

      const parsedJson: unknown = JSON.parse(cleaned);
      const validated = params.zodSchema.safeParse(parsedJson);
      if (!validated.success) {
        lastErr = `Gemini (${model}) returned unexpected JSON shape.`;
        continue;
      }

      return { data: validated.data, modelUsed: model };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(lastErr);
}

// ============================================================================
// 1. CONFUSION KHATA & LECTURE NOTE PHOTO/TEXT EXTRACTOR -> STAGING INBOX
// ============================================================================

const extractedCardsZod = z.array(
  z.object({
    cardCategory: z
      .enum([
        "confusion_option",
        "unseen_question",
        "lecture_fact",
        "homework_item",
        "written_ammo",
        "cloze_fact",
      ])
      .default("confusion_option"),
    frontPrompt: z.string().trim().min(4).max(500),
    backAnswer: z.string().trim().min(1).max(320),
    optionAContrast: z.string().trim().max(260).optional().default(""),
    distinguishingHook: z.string().trim().max(260).optional().default(""),
    sourceQuote: z.string().trim().max(320).optional().default(""),
  })
);

const EXTRACTED_CARDS_JSON_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      cardCategory: {
        type: "STRING",
        enum: [
          "confusion_option",
          "unseen_question",
          "lecture_fact",
          "homework_item",
          "written_ammo",
          "cloze_fact",
        ],
      },
      frontPrompt: { type: "STRING" },
      backAnswer: { type: "STRING" },
      optionAContrast: { type: "STRING" },
      distinguishingHook: { type: "STRING" },
      sourceQuote: { type: "STRING" },
    },
    required: ["cardCategory", "frontPrompt", "backAnswer"],
  },
};

export interface ExtractedStagingDraft {
  subjectTrack: UttoronSubjectSlug;
  lectureCode: string;
  cardCategory: UttoronCardCategory;
  targetPreset: UttoronPresetTier;
  frontPrompt: string;
  backAnswer: string;
  optionAContrast: string | null;
  distinguishingHook: string | null;
  sourceQuote: string | null;
  culturalRiskBand: UttoronCulturalRiskBand;
}

export async function extractConfusionOrLectureCardsWithGemini(params: {
  lectureCode: string;
  subjectTrack: UttoronSubjectSlug;
  preferredCategory: UttoronCardCategory;
  rawText?: string;
  inlineFile?: { base64Data: string; mimeType: string };
  maxItems?: number;
}): Promise<{ drafts: ExtractedStagingDraft[]; modelUsed: string }> {
  const maxItems = Math.min(18, Math.max(1, params.maxItems ?? 12));
  const lectureMeta = UTTORON_LECTURE_MAP[params.lectureCode];

  const systemPrompt = `You are a precision 53rd BCS FSRS-6 flashcard architect extracting study items from a student's Confusion Khata (কনফিউশন খাতা) or Uttoron lecture notes.

STRICT WOZNIAK & ANTI-HALLUCINATION RULES:
1. Extract ONLY facts, option confusions, or unseen questions explicitly present in the provided image/text (max ${maxItems} cards). NEVER invent outside dates or statistics.
2. Minimum Information Principle: Each "backAnswer" MUST be concise (ideally <= 18 words, testing ONE atomic fact or ONE A-vs-B contrast). Never dump long lists onto one card—split them.
3. For Option Confusions ("confusion_option"): Put both confused choices clearly in "frontPrompt" and "optionAContrast" (e.g. "A vs B") and write a crisp 1-line "distinguishingHook" in Bangla/English.
4. For Unseen Questions ("unseen_question"): Frame an unambiguous active-recall prompt with bracketed prefix like "[${params.lectureCode} • অদেখা প্রশ্ন] ...".
5. For Written Ammo ("written_ammo"): Extract ONLY a single deployable evidence unit (Article number, court verdict date, UNGA resolution, or survey number).
6. For "sourceQuote": Quote the short verbatim phrase from the uploaded notes/image backing this card.
7. Respect 2024–2026 verified updates if mentioned: RPO-2025 (Tk 50,000 deposit, Art. 91AA EEAC), 15th Amendment SC ruling (Arts. 7A/7B/44(2) void; Art. 142 & Caretaker Ch. IIA revived), and UNGA LDC extension to 24 Nov 2029.`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.inlineFile) {
    parts.push({
      inlineData: {
        mimeType: params.inlineFile.mimeType,
        data: params.inlineFile.base64Data,
      },
    });
  }

  parts.push({
    text: `Target Lecture: ${params.lectureCode}${
      lectureMeta ? ` (${lectureMeta.titleBn} — ${lectureMeta.topicsEn})` : ""
    }
Preferred Default Category: ${params.preferredCategory}
Extract up to ${maxItems} atomic FSRS-6 cards from the attached material.${
      params.rawText?.trim()
        ? `\n\nStudent Raw Note / Khata Text:\n${params.rawText.slice(0, 16_000)}`
        : ""
    }`,
  });

  const { data, modelUsed } = await callGeminiUttoronJson({
    systemPrompt,
    parts,
    responseSchema: EXTRACTED_CARDS_JSON_SCHEMA,
    zodSchema: extractedCardsZod,
    temperature: 0.15,
  });

  const drafts: ExtractedStagingDraft[] = data.slice(0, maxItems).map((item) => {
    const frontPrompt = normalizeBanglaText(item.frontPrompt);
    const backAnswer = normalizeBanglaText(item.backAnswer);
    const lint = lintCardAtomicity(
      frontPrompt,
      backAnswer,
      params.subjectTrack
    );

    const cardCategory = item.cardCategory ?? params.preferredCategory;
    const targetPreset: UttoronPresetTier =
      cardCategory === "confusion_option" || cardCategory === "unseen_question"
        ? "confusion_90"
        : "core_88";

    return {
      subjectTrack: params.subjectTrack,
      lectureCode: params.lectureCode,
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
        : null,
      culturalRiskBand: lint.culturalRiskBand,
    };
  });

  return { drafts, modelUsed };
}

// ============================================================================
// 2. AUTO-ADJUSTING PART-02+ ROUTINE PDF / IMAGE / TEXT PARSER
// ============================================================================

const routineParseZod = z.object({
  routinePart: z.string().trim().min(2).max(40).default("Part-02"),
  rows: z
    .array(
      z.object({
        eventDateIso: z
          .string()
          .trim()
          .regex(/^\d{4}-\d{2}-\d{2}$/),
        dayLabelBn: z.string().trim().max(30).optional().default(""),
        liveClassLabel: z.string().trim().max(220).optional().default(""),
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
    .max(120),
});

const ROUTINE_PARSE_JSON_SCHEMA = {
  type: "OBJECT",
  properties: {
    routinePart: { type: "STRING" },
    rows: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          eventDateIso: { type: "STRING" },
          dayLabelBn: { type: "STRING" },
          liveClassLabel: { type: "STRING" },
          liveTimeDhaka: { type: "STRING" },
          examLabel: { type: "STRING" },
          examType: {
            type: "STRING",
            enum: [
              "none",
              "daily_exam",
              "weekly_exam",
              "fortnightly_written",
              "monthly_exam",
              "mentoring",
            ],
          },
          mcqCount: { type: "INTEGER" },
          writtenMarks: { type: "INTEGER" },
          durationMin: { type: "INTEGER" },
          scopeText: { type: "STRING" },
          ramadanShifted: { type: "BOOLEAN" },
        },
        required: ["eventDateIso"],
      },
    },
  },
  required: ["routinePart", "rows"],
};

function sanitizePartSlug(part: string): string {
  const clean = foldBanglaDigits(normalizeBanglaText(part)).trim();
  const m = clean.match(/(\d+)/);
  if (m) return `Part-${m[1].padStart(2, "0")}`;
  return clean.slice(0, 24) || "Part-02";
}

export async function parseUttoronRoutineUploadWithGemini(params: {
  routinePartHint: string;
  rawText?: string;
  inlineFile?: { base64Data: string; mimeType: string };
}): Promise<{
  routinePart: string;
  events: UttoronParsedRoutineRowDraft[];
  modelUsed: string;
}> {
  const systemPrompt = `You extract an Uttoron 53rd BCS Pioneer Batch Routine table (Part-02, Part-03, etc.) from a PDF/image/text into structured JSON.
CRITICAL PARSING RULES:
1. Convert DD.MM.YY or DD/MM/YYYY dates (e.g. "২৬.০২.২৭" or "26.02.27") strictly into ISO YYYY-MM-DD (e.g. "2027-02-26").
2. Each routine row can contain a Live Class ("liveClassLabel") AND/OR a Live Exam ("examLabel"). Preserve both!
3. If the header or row mentions Ramadan 2:30 PM ("দুপুর ২.৩০" / "14:30"), set "liveTimeDhaka": "14:30" and "ramadanShifted": true; otherwise "19:00".
4. Identify "examType":
   - "daily_exam" for 30 MCQ lecture exams
   - "weekly_exam" for Weekly Exam (100 MCQ)
   - "fortnightly_written" for লিখিত পাক্ষিক এক্সাম (Written 100 marks)
   - "monthly_exam" for Monthly Exam (200 MCQ)
   - "mentoring" for মেন্টরিং সেশন
   - "none" if no exam on that row.
5. For "scopeText", copy the exact lecture names inside parentheses (e.g. "বাংলাদেশ-০৪, সাধারণ বিজ্ঞান-০৩, বাংলা ভাষা-০৩").`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.inlineFile) {
    parts.push({
      inlineData: {
        mimeType: params.inlineFile.mimeType,
        data: params.inlineFile.base64Data,
      },
    });
  }

  parts.push({
    text: `Routine Part Hint: ${params.routinePartHint}
Extract every class and exam row faithfully in chronological order.${
      params.rawText?.trim()
        ? `\n\nPasted Routine Text:\n${params.rawText.slice(0, 24_000)}`
        : ""
    }`,
  });

  const { data, modelUsed } = await callGeminiUttoronJson({
    systemPrompt,
    parts,
    responseSchema: ROUTINE_PARSE_JSON_SCHEMA,
    zodSchema: routineParseZod,
    temperature: 0.05,
  });

  const routinePart = sanitizePartSlug(data.routinePart || params.routinePartHint);
  const partPrefix = routinePart.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const events: UttoronParsedRoutineRowDraft[] = [];

  data.rows.forEach((row, idx) => {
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
        scopeLectureCodes: scopeCodes.length > 0 ? scopeCodes : primaryCode ? [primaryCode] : [],
        startTimeDhaka: "00:00",
        windowHours: eType === "mentoring" ? null : 32,
        ramadanShifted: Boolean(row.ramadanShifted),
        mcqCount: row.mcqCount > 0 ? row.mcqCount : eType === "weekly_exam" ? 100 : eType === "monthly_exam" ? 200 : eType === "daily_exam" ? 30 : null,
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
        startTimeDhaka: row.liveTimeDhaka || (row.ramadanShifted ? "14:30" : "19:00"),
        windowHours: null,
        ramadanShifted: Boolean(row.ramadanShifted),
        mcqCount: null,
        writtenMarks: null,
        durationMin: isMentoring ? 60 : 120,
        loadWeightOverride: null,
      });
    }
  });

  return { routinePart, events, modelUsed };
}
