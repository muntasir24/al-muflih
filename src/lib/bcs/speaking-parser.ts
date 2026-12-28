import { z } from "zod";
import type {
  ParsedSpeakingAuditImport,
  SpeakingErrorCategory,
} from "./speaking-types";

const allowedCategories = [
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
  if ((allowedCategories as readonly string[]).includes(cleaned)) {
    return cleaned as SpeakingErrorCategory;
  }
  if (cleaned.includes("plural")) return "missing_plural";
  if (cleaned.includes("tense") || cleaned.includes("past")) {
    return "tense_shift";
  }
  if (cleaned.includes("gender") || cleaned.includes("he")) {
    return "he_she_gender";
  }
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

const errorItemZ = z.object({
  errorCategory: z.string().trim().optional().default("sva_3rd_person"),
  originalSlip: z.string().trim().min(1).max(320),
  selfRepairHint: z.string().trim().max(240).optional().default(""),
  officerUpgrade: z.string().trim().min(1).max(360),
  whyReason: z.string().trim().max(280).optional().default(""),
});

const auditImportZ = z.object({
  vivaSubstanceNote: z.string().trim().max(500).optional().default(""),
  errors: z.array(errorItemZ).max(6).optional().default([]),
});

function extractJsonCandidate(rawText: string): string | null {
  const markerMatch = rawText.match(
    /---AL-MUFLIH-SPEAKING-IMPORT---\s*([\s\S]*?)\s*---END-AL-MUFLIH-SPEAKING-IMPORT---/i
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
    if (inner && inner.startsWith("{") && inner.includes("errors")) {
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

export function parseNeonSpeakingAuditPaste(
  rawText: string
):
  | { ok: true; data: ParsedSpeakingAuditImport }
  | { ok: false; error: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Paste Gemini 4 Neon's /bcs-neon-auditor reply first.",
    };
  }

  const candidate = extractJsonCandidate(trimmed);
  if (!candidate) {
    return {
      ok: false,
      error:
        "Could not find the ---AL-MUFLIH-SPEAKING-IMPORT--- JSON block. Copy Gemini Neon's full reply.",
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(candidate);
  } catch {
    return {
      ok: false,
      error:
        "The JSON block had a syntax error. Ask Gemini Neon to output only the ---AL-MUFLIH-SPEAKING-IMPORT--- JSON block.",
    };
  }

  const validated = auditImportZ.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      error: "Audit JSON is missing expected error fields.",
    };
  }

  const d = validated.data;
  if (d.errors.length === 0 && !d.vivaSubstanceNote) {
    return {
      ok: false,
      error: "No spoken slips or substance notes were found in that JSON.",
    };
  }

  return {
    ok: true,
    data: {
      vivaSubstanceNote: d.vivaSubstanceNote,
      errors: d.errors.slice(0, 5).map((e) => ({
        errorCategory: normalizeCategory(e.errorCategory),
        originalSlip: e.originalSlip,
        selfRepairHint:
          e.selfRepairHint || "Try saying a cleaner, simpler officer version.",
        officerUpgrade: e.officerUpgrade,
        whyReason: e.whyReason,
      })),
    },
  };
}
