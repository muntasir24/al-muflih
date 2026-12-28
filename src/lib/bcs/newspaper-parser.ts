import { z } from "zod";
import type { ParsedTriageImport } from "./newspaper-types";

const collocationZ = z.object({
  chunkEn: z.string().trim().min(1).max(160),
  meaningBn: z.string().trim().max(240).default(""),
  sourceSentence: z.string().trim().max(400).optional(),
});

const legacyGkZ = z.object({
  themeTab: z.coerce.number().int().min(1).max(10).default(1),
  headline: z.string().trim().max(160).default(""),
  factBullet: z.string().trim().max(600).default(""),
  whyCausalLine: z.string().trim().max(500).optional().default(""),
});

const triageImportZ = z.object({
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
  collocations: z.array(collocationZ).max(10).optional().default([]),
  mentorSentences: z
    .array(z.string().trim().max(500))
    .max(6)
    .optional()
    .default([]),
  evergreenKhataPointer: z.string().trim().max(500).optional().default(""),
  gkItems: z.array(legacyGkZ).max(10).optional().default([]),
});

function extractJsonCandidate(rawText: string): string | null {
  const markerMatch = rawText.match(
    /---AL-MUFLIH-IMPORT---\s*([\s\S]*?)\s*---END-AL-MUFLIH-IMPORT---/i
  );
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
    if (inner && inner.startsWith("{") && inner.includes("englishTitle")) {
      return inner;
    }
  }

  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return rawText.slice(firstBrace, lastBrace + 1).trim();
  }

  return null;
}

export function parseNeonTriagePaste(
  rawText: string
):
  | { ok: true; data: ParsedTriageImport; warnings: string[] }
  | { ok: false; error: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Paste Gemini 4 Neon's /bcs-news-triage output first.",
    };
  }

  const candidate = extractJsonCandidate(trimmed);
  if (!candidate) {
    return {
      ok: false,
      error:
        "Could not find the ---AL-MUFLIH-IMPORT--- JSON block. Make sure you copied Gemini Neon's full reply.",
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(candidate);
  } catch {
    return {
      ok: false,
      error:
        "The JSON block had a syntax error. Ask Gemini Neon to re-output only the ---AL-MUFLIH-IMPORT--- JSON block.",
    };
  }

  const validated = triageImportZ.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      error: "Triage JSON is missing expected fields or has invalid values.",
    };
  }

  const d = validated.data;
  const warnings: string[] = [];

  if (!d.englishTitle && !d.banglaTitle) {
    return {
      ok: false,
      error: "No English or Bangla editorial title was found in the JSON.",
    };
  }

  const fallbackPointer =
    d.gkItems[0]?.headline && d.gkItems[0]?.factBullet
      ? `Tab 0${d.gkItems[0].themeTab}: ${d.gkItems[0].headline} — ${d.gkItems[0].factBullet}`
      : "";

  return {
    ok: true,
    data: {
      englishTitle: d.englishTitle,
      englishSource: d.englishSource || "The Daily Star",
      englishPage: d.englishPage,
      englishThemeTab: d.englishThemeTab,
      englishWordCount: d.englishWordCount,
      banglaTitle: d.banglaTitle,
      banglaSource: d.banglaSource || "Prothom Alo",
      banglaPage: d.banglaPage,
      banglaThemeTab: d.banglaThemeTab,
      skipSummary: d.skipSummary,
      collocations: d.collocations.slice(0, 5),
      mentorSentences: d.mentorSentences.slice(0, 2),
      evergreenKhataPointer:
        (d.evergreenKhataPointer || fallbackPointer).slice(0, 480),
    },
    warnings,
  };
}
