import { z } from "zod";
import { getGeminiApiKey } from "./gemini-vocab";
import type { ParsedTriageImport } from "./newspaper-types";
import {
  VIVA_DOMAIN_LABELS,
  type ParsedSpeakingAuditImport,
  type SpeakingErrorCategory,
  type VivaDomainKey,
  type VivaPersonalProfile,
} from "./speaking-types";

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
] as const;

const ALLOWED_ERROR_CATEGORIES: readonly SpeakingErrorCategory[] = [
  "sva_3rd_person",
  "missing_plural",
  "tense_shift",
  "he_she_gender",
  "missing_dummy_subject",
  "preposition_article",
  "wordy_bangla_idiom",
  "prosody_fricatives",
  "formulaic_chunk",
] as const;

function normalizeCategory(raw: string | undefined): SpeakingErrorCategory {
  const cleaned = (raw ?? "").trim().toLowerCase();
  if ((ALLOWED_ERROR_CATEGORIES as readonly string[]).includes(cleaned)) {
    return cleaned as SpeakingErrorCategory;
  }
  if (cleaned.includes("plural")) return "missing_plural";
  if (cleaned.includes("tense") || cleaned.includes("past")) return "tense_shift";
  if (cleaned.includes("gender") || cleaned.includes("he")) return "he_she_gender";
  if (cleaned.includes("dummy") || cleaned.includes("there")) {
    return "missing_dummy_subject";
  }
  if (cleaned.includes("prep") || cleaned.includes("article")) {
    return "preposition_article";
  }
  if (cleaned.includes("prosody") || cleaned.includes("stress")) {
    return "prosody_fricatives";
  }
  if (cleaned.includes("chunk") || cleaned.includes("frame")) {
    return "formulaic_chunk";
  }
  if (cleaned.includes("wordy") || cleaned.includes("literal")) {
    return "wordy_bangla_idiom";
  }
  return "sva_3rd_person";
}

async function callGeminiJson<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  responseSchema: Record<string, unknown>;
  zodSchema: z.ZodType<T>;
  temperature: number;
}): Promise<{ data: T; modelUsed: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY_FREE is not configured in your environment variables."
    );
  }

  let lastErr = "Gemini request failed.";

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);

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
            contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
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
// 1. PRE-SPEAKING CLOSED-BOOK CUE HELPER (TOPIC + DOMAIN + 3 HINTS + VIVA Q)
// ============================================================================

const ALLOWED_VIVA_DOMAINS: readonly VivaDomainKey[] = [
  "personal_cadre",
  "star_competency",
  "home_district",
  "constitution_liberation",
  "economy_global",
  "ethics_crisis",
  "impromptu_speech",
] as const;

function normalizeVivaDomain(
  raw: string | undefined,
  fallback: VivaDomainKey
): VivaDomainKey {
  const cleaned = (raw ?? "").trim().toLowerCase();
  if ((ALLOWED_VIVA_DOMAINS as readonly string[]).includes(cleaned)) {
    return cleaned as VivaDomainKey;
  }
  return fallback;
}

const speakingHintsZod = z.object({
  pickedTopic: z.string().trim().min(4).max(180),
  vivaDomain: z.string().trim().optional().default("economy_global"),
  vivaQuestion: z.string().trim().min(5).max(240),
  hints: z.array(z.string().trim().min(1).max(80)).min(3).max(3),
});

const SPEAKING_HINTS_JSON_SCHEMA = {
  type: "OBJECT",
  properties: {
    pickedTopic: { type: "STRING" },
    vivaDomain: {
      type: "STRING",
      enum: [...ALLOWED_VIVA_DOMAINS],
    },
    vivaQuestion: { type: "STRING" },
    hints: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
  },
  required: ["pickedTopic", "vivaDomain", "vivaQuestion", "hints"],
};

export async function generateSpeakingHintsWithGemini(params: {
  topicTitle: string;
  vivaDomain: VivaDomainKey;
  khataNoteSummary?: string | null;
  collocations?: string[];
  vivaProfile?: Partial<VivaPersonalProfile>;
  editorialCandidates?: Array<{
    label: string;
    lang: "en" | "bn";
    title: string;
    khataNoteSummary?: string | null;
    collocations?: string[];
  }>;
}): Promise<{
  pickedTopic: string;
  vivaDomain: VivaDomainKey;
  vivaQuestion: string;
  hints: [string, string, string];
  modelUsed: string;
}> {
  const domainLabel =
    VIVA_DOMAIN_LABELS[params.vivaDomain]?.labelEn ?? params.vivaDomain;

  const profileBits = [
    params.vivaProfile?.honorsSubject
      ? `Honors Subject: ${params.vivaProfile.honorsSubject}`
      : "",
    params.vivaProfile?.homeDistrict
      ? `Home District: ${params.vivaProfile.homeDistrict}`
      : "",
    params.vivaProfile?.firstCadre
      ? `1st Cadre: ${params.vivaProfile.firstCadre}`
      : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const hasEditorials = Boolean(
    params.editorialCandidates && params.editorialCandidates.length > 0
  );

  const systemPrompt = `You prepare a clear English speaking topic and brief CLOSED-BOOK memory cues for an introverted Bangladeshi 53rd BCS candidate BEFORE their voice session starts.
Strictly obey these rules:
1. DO NOT write paragraphs, scripts, model answers, scores, feedback, or coaching.
2. Output JSON with ONLY:
   - "pickedTopic": ${
     hasEditorials
       ? "Pick the single highest-yield BCS Viva speaking topic from the provided Module 02 newspaper editorial(s). If the chosen editorial headline is in Bangla, cleanly translate/reframe its core policy issue into clear natural English (max 150 chars)."
       : "Distill the provided topic into one crisp, natural English BCS Viva speaking topic title (max 150 chars)."
   }
   - "vivaDomain": Pick the single best matching domain from: ${ALLOWED_VIVA_DOMAINS.join(", ")}.
   - "vivaQuestion": 1 realistic, polite, 1-sentence BPSC Viva Board question on pickedTopic (max 200 characters).
   - "hints": an array of EXACTLY 3 ultra-short noun/verb cue phrases (2 to 5 words each, STRICTLY <= 42 characters per hint, NO full sentences):
     * Hint 1: Core concept / cause
     * Hint 2: 1 concrete Bangladesh / real-world anchor
     * Hint 3: Balanced administrative or policy fix`;

  const editorialBlock = hasEditorials
    ? `Module 02 Newspaper Editorials:\n${params
        .editorialCandidates!.map(
          (e, i) =>
            `${i + 1}. [${e.label} | ${e.lang.toUpperCase()}] ${e.title}${
              e.khataNoteSummary ? ` (Khata: ${e.khataNoteSummary})` : ""
            }`
        )
        .join("\n")}`
    : "";

  const userLines = [
    editorialBlock,
    params.topicTitle.trim()
      ? `Current / Fallback Topic: ${params.topicTitle.trim()}`
      : "",
    `Current Domain Hint: ${domainLabel}`,
    profileBits ? `Candidate Context: ${profileBits}` : "",
    params.khataNoteSummary?.trim()
      ? `Candidate's Khata Fact: ${params.khataNoteSummary.trim()}`
      : "",
    params.collocations && params.collocations.length > 0
      ? `Optional Editorial Chunks: ${params.collocations.slice(0, 5).join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const { data, modelUsed } = await callGeminiJson({
    systemPrompt,
    userPrompt: userLines,
    responseSchema: SPEAKING_HINTS_JSON_SCHEMA,
    zodSchema: speakingHintsZod,
    temperature: 0.25,
  });

  const cleanHint = (h: string) => h.trim().replace(/\s+/g, " ").slice(0, 45);
  return {
    pickedTopic: data.pickedTopic.trim().slice(0, 160),
    vivaDomain: normalizeVivaDomain(data.vivaDomain, params.vivaDomain),
    vivaQuestion: data.vivaQuestion.trim().slice(0, 220),
    hints: [
      cleanHint(data.hints[0] ?? "Core cause & impact"),
      cleanHint(data.hints[1] ?? "Bangladesh field reality"),
      cleanHint(data.hints[2] ?? "Balanced policy solution"),
    ],
    modelUsed,
  };
}

// ============================================================================
// 2. SMART SECRETARY EXTRACTOR — SPEAKING NEON AUDIT PASTE
// ============================================================================

const speakingAuditExtractZod = z.object({
  vivaSubstanceNote: z.string().trim().max(500).optional().default(""),
  errors: z
    .array(
      z.object({
        errorCategory: z.string().trim().optional().default("sva_3rd_person"),
        originalSlip: z.string().trim().min(1).max(320),
        selfRepairHint: z.string().trim().max(240).optional().default(""),
        officerUpgrade: z.string().trim().min(1).max(360),
        whyReason: z.string().trim().max(280).optional().default(""),
      })
    )
    .max(5)
    .default([]),
});

const SPEAKING_AUDIT_JSON_SCHEMA = {
  type: "OBJECT",
  properties: {
    vivaSubstanceNote: { type: "STRING" },
    errors: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          errorCategory: {
            type: "STRING",
            enum: [...ALLOWED_ERROR_CATEGORIES],
          },
          originalSlip: { type: "STRING" },
          selfRepairHint: { type: "STRING" },
          officerUpgrade: { type: "STRING" },
          whyReason: { type: "STRING" },
        },
        required: [
          "errorCategory",
          "originalSlip",
          "selfRepairHint",
          "officerUpgrade",
          "whyReason",
        ],
      },
    },
  },
  required: ["vivaSubstanceNote", "errors"],
};

export async function extractSpeakingAuditWithGemini(rawText: string): Promise<{
  data: ParsedSpeakingAuditImport;
  modelUsed: string;
}> {
  const systemPrompt = `You are ONLY a faithful JSON data formatter extracting structured fields from text that Gemini 4 Neon Pro ALREADY generated.
STRICT RULES:
1. Do NOT invent new mistakes, do NOT re-grade, and do NOT add new coaching beyond what is written in the pasted text.
2. Extract:
   - "vivaSubstanceNote": concise summary of the Viva Board substance bullets from the pasted reply (max 480 chars; empty string if none mentioned).
   - "errors": up to 5 quoted slips + upgrades already present in the pasted reply, mapping "errorCategory" to the best fit from: ${ALLOWED_ERROR_CATEGORIES.join(", ")}.`;

  const { data, modelUsed } = await callGeminiJson({
    systemPrompt,
    userPrompt: `Extract the structured Speaking Audit JSON from this pasted Gemini Neon reply:\n\n${rawText.slice(
      0,
      20_000
    )}`,
    responseSchema: SPEAKING_AUDIT_JSON_SCHEMA,
    zodSchema: speakingAuditExtractZod,
    temperature: 0.1,
  });

  if (data.errors.length === 0 && !data.vivaSubstanceNote) {
    throw new Error(
      "Could not find spoken slip upgrades or substance notes in the pasted text."
    );
  }

  return {
    data: {
      vivaSubstanceNote: data.vivaSubstanceNote.trim().slice(0, 480),
      errors: data.errors.slice(0, 5).map((e) => ({
        errorCategory: normalizeCategory(e.errorCategory),
        originalSlip: e.originalSlip.trim(),
        selfRepairHint:
          e.selfRepairHint.trim() ||
          "Try saying a cleaner, simpler officer version.",
        officerUpgrade: e.officerUpgrade.trim(),
        whyReason: e.whyReason.trim(),
      })),
    },
    modelUsed,
  };
}

// ============================================================================
// 3. SMART SECRETARY EXTRACTOR — NEWSPAPER NEON TRIAGE PASTE
// ============================================================================

const newspaperTriageExtractZod = z.object({
  englishTitle: z.string().trim().max(240).optional().default(""),
  englishSource: z
    .string()
    .trim()
    .max(100)
    .optional()
    .default("The Daily Star"),
  englishPage: z.string().trim().max(40).optional().default(""),
  englishThemeTab: z.coerce.number().int().min(1).max(10).optional().default(1),
  englishWordCount: z.coerce
    .number()
    .int()
    .min(0)
    .max(10000)
    .optional()
    .default(830),
  banglaTitle: z.string().trim().max(240).optional().default(""),
  banglaSource: z.string().trim().max(100).optional().default("Prothom Alo"),
  banglaPage: z.string().trim().max(40).optional().default(""),
  banglaThemeTab: z.coerce.number().int().min(1).max(10).optional().default(1),
  skipSummary: z.string().trim().max(400).optional().default(""),
  collocations: z
    .array(
      z.object({
        chunkEn: z.string().trim().min(1).max(160),
        meaningBn: z.string().trim().max(240).default(""),
        sourceSentence: z.string().trim().max(400).optional(),
      })
    )
    .max(5)
    .optional()
    .default([]),
  mentorSentences: z
    .array(z.string().trim().max(500))
    .max(2)
    .optional()
    .default([]),
  evergreenKhataPointer: z.string().trim().max(500).optional().default(""),
});

const NEWSPAPER_TRIAGE_JSON_SCHEMA = {
  type: "OBJECT",
  properties: {
    englishTitle: { type: "STRING" },
    englishSource: { type: "STRING" },
    englishPage: { type: "STRING" },
    englishThemeTab: { type: "INTEGER" },
    englishWordCount: { type: "INTEGER" },
    banglaTitle: { type: "STRING" },
    banglaSource: { type: "STRING" },
    banglaPage: { type: "STRING" },
    banglaThemeTab: { type: "INTEGER" },
    skipSummary: { type: "STRING" },
    collocations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          chunkEn: { type: "STRING" },
          meaningBn: { type: "STRING" },
          sourceSentence: { type: "STRING" },
        },
        required: ["chunkEn", "meaningBn"],
      },
    },
    mentorSentences: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    evergreenKhataPointer: { type: "STRING" },
  },
  required: ["englishTitle", "banglaTitle", "collocations", "mentorSentences"],
};

export async function extractNewspaperTriageWithGemini(rawText: string): Promise<{
  data: ParsedTriageImport;
  modelUsed: string;
}> {
  const systemPrompt = `You are ONLY a faithful JSON data formatter extracting structured fields from a 53rd BCS newspaper triage reply that Gemini 4 Neon Pro ALREADY generated.
STRICT RULES:
1. Do NOT invent articles, facts, or evaluations not present in the pasted text.
2. Map themes cleanly to Khata Tab 1..10:
   1=Banking/Macro, 2=Constitution/Gov, 3=Climate/Energy, 4=Foreign Policy, 5=Global Geopolitics, 6=AI/ICT, 7=Agri/Trade/LDC, 8=Edu/Health/SDGs, 9=Defense/Maritime, 10=Quotes/Articles.
3. Extract up to 5 collocations, up to 2 mentor sentences, the #1 English editorial, the #1 Bangla op-ed, skip summary, and 1 evergreen Khata pointer.`;

  const { data, modelUsed } = await callGeminiJson({
    systemPrompt,
    userPrompt: `Extract the structured Newspaper Triage JSON from this pasted Gemini Neon reply:\n\n${rawText.slice(
      0,
      25_000
    )}`,
    responseSchema: NEWSPAPER_TRIAGE_JSON_SCHEMA,
    zodSchema: newspaperTriageExtractZod,
    temperature: 0.1,
  });

  if (!data.englishTitle && !data.banglaTitle) {
    throw new Error(
      "Could not find an English or Bangla editorial headline in the pasted text."
    );
  }

  return {
    data: {
      englishTitle: data.englishTitle.trim(),
      englishSource: data.englishSource.trim() || "The Daily Star",
      englishPage: data.englishPage.trim(),
      englishThemeTab: data.englishThemeTab,
      englishWordCount: data.englishWordCount,
      banglaTitle: data.banglaTitle.trim(),
      banglaSource: data.banglaSource.trim() || "Prothom Alo",
      banglaPage: data.banglaPage.trim(),
      banglaThemeTab: data.banglaThemeTab,
      skipSummary: data.skipSummary.trim(),
      collocations: data.collocations.slice(0, 5),
      mentorSentences: data.mentorSentences.slice(0, 2),
      evergreenKhataPointer: data.evergreenKhataPointer.trim().slice(0, 480),
    },
    modelUsed,
  };
}
