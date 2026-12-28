import { z } from "zod";
import type {
  MathErrorCode,
  MathSyllabusClusterKey,
  MathVaultItemKind,
  ParsedMathAuditImport,
  ParsedMathAuditImportItem,
} from "./math-types";

const ALLOWED_CLUSTERS: readonly MathSyllabusClusterKey[] = [
  "c1_arithmetic",
  "c2_algebra",
  "c3_exp_log_series",
  "c4_geometry_trig_coord",
  "c5_sets_comb_prob_stats",
  "ma1_verbal",
  "ma2_numerical",
  "ma3_problem_solving",
  "ma4_spatial_abstract",
  "ma5_mechanical",
  "ma6_spelling_lang",
] as const;

export function normalizeMathCluster(
  raw: string | undefined
): MathSyllabusClusterKey {
  const c = (raw ?? "").trim().toLowerCase();
  if ((ALLOWED_CLUSTERS as readonly string[]).includes(c)) {
    return c as MathSyllabusClusterKey;
  }
  if (c.includes("log") || c.includes("exp") || c.includes("series") || c.includes("binom") || c === "c3") {
    return "c3_exp_log_series";
  }
  if (c.includes("geom") || c.includes("trig") || c.includes("coord") || c.includes("mensur") || c === "c4") {
    return "c4_geometry_trig_coord";
  }
  if (c.includes("set") || c.includes("venn") || c.includes("prob") || c.includes("perm") || c.includes("comb") || c.includes("stat") || c.includes("func") || c === "c5") {
    return "c5_sets_comb_prob_stats";
  }
  if (c.includes("alg") || c.includes("quad") || c.includes("ineq") || c.includes("eq") || c === "c2") {
    return "c2_algebra";
  }
  if (c.includes("verbal") || c.includes("syllog") || c.includes("analog") || c === "ma1") {
    return "ma1_verbal";
  }
  if (c.includes("clock") || c.includes("calend") || c.includes("blood") || c.includes("direct") || c.includes("rank") || c.includes("seat") || c === "ma3") {
    return "ma3_problem_solving";
  }
  if (c.includes("mirror") || c.includes("water") || c.includes("cube") || c.includes("space") || c.includes("spatial") || c.includes("matrix") || c === "ma4") {
    return "ma4_spatial_abstract";
  }
  if (c.includes("mech") || c.includes("gear") || c.includes("lever") || c.includes("pulley") || c === "ma5") {
    return "ma5_mechanical";
  }
  if (c.includes("spell") || c.includes("lang") || c === "ma6") {
    return "ma6_spelling_lang";
  }
  if (c.includes("ma") || c.includes("num_series")) {
    return "ma2_numerical";
  }
  return "c1_arithmetic";
}

export function normalizeMathErrorCode(raw: string | undefined): MathErrorCode {
  const u = (raw ?? "").trim().toUpperCase();
  if (u === "K" || u.startsWith("KNOW") || u.startsWith("FORM")) return "K";
  if (u === "S" || u.startsWith("SPEED") || u.startsWith("SLIP") || u.startsWith("CALC")) return "S";
  if (u === "T" || u.startsWith("TRAP") || u.startsWith("MISREAD")) return "T";
  return "C";
}

function normalizeItemKind(raw: string | undefined): MathVaultItemKind {
  return (raw ?? "").trim().toLowerCase() === "formula_sheet"
    ? "formula_sheet"
    : "error_problem";
}

const importItemZ = z.object({
  itemKind: z.string().trim().optional().default("error_problem"),
  syllabusCluster: z.string().trim().optional().default("c1_arithmetic"),
  errorCode: z.string().trim().optional().default("C"),
  sourceRef: z.string().trim().max(140).optional().default(""),
  problemCue: z.string().trim().min(2).max(600),
  selfExplanation: z.string().trim().max(500).optional().default(""),
  correctStrategy: z.string().trim().min(2).max(700),
  shortcutBreakNote: z.string().trim().max(360).optional().default(""),
});

const auditEnvelopeZ = z.object({
  writtenPresentationNote: z.string().trim().max(600).optional().default(""),
  items: z.array(importItemZ).max(12).optional().default([]),
  errors: z.array(importItemZ).max(12).optional().default([]),
});

function extractJsonCandidate(rawText: string): string | null {
  const markerMatch = rawText.match(
    /---AL-MUFLIH-MATH-IMPORT---\s*([\s\S]*?)\s*---END-AL-MUFLIH-MATH-IMPORT---/i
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
    if (
      inner &&
      (inner.startsWith("{") || inner.startsWith("[")) &&
      (inner.includes("problemCue") || inner.includes("errorCode"))
    ) {
      return inner;
    }
  }

  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const slice = rawText.slice(firstBrace, lastBrace + 1).trim();
    if (slice.includes("problemCue")) {
      return slice;
    }
  }

  return null;
}

/**
 * Fallback deterministic pipe parser:
 * Code (K/C/S/T) | Cluster | Problem Cue | Why Failed (Self-Explanation) | Clean Strategy
 */
function tryParsePipeLines(rawText: string): ParsedMathAuditImportItem[] {
  const lines = rawText.split(/\r?\n/);
  const items: ParsedMathAuditImportItem[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("|")) continue;
    const cols = line.split("|").map((c) => c.trim());
    if (cols.length < 4) continue;

    const code = normalizeMathErrorCode(cols[0]);
    const cluster = normalizeMathCluster(cols[1]);
    const problemCue = cols[2] ?? "";
    const selfExplanation = cols[3] ?? "";
    const correctStrategy = cols[4] || selfExplanation;
    const sourceRef = cols[5] ?? "";

    if (problemCue.length >= 3 && correctStrategy.length >= 2) {
      items.push({
        itemKind: "error_problem",
        syllabusCluster: cluster,
        errorCode: code,
        sourceRef: sourceRef.slice(0, 140),
        problemCue: problemCue.slice(0, 600),
        selfExplanation:
          selfExplanation.slice(0, 500) ||
          "Re-solve line-by-line and verify trigger conditions.",
        correctStrategy: correctStrategy.slice(0, 700),
        shortcutBreakNote: "",
      });
    }
  }

  return items.slice(0, 12);
}

/**
 * 100% deterministic local parser (zero external AI calls):
 * 1) Parses `/bcs-math-auditor` `---AL-MUFLIH-MATH-IMPORT---` JSON block or fenced JSON.
 * 2) Also accepts pipe-delimited notebook lines (`K/C/S/T | Cluster | Problem | Why Failed | Clean Fix`).
 */
export function parseNeonMathAuditPaste(
  rawText: string
):
  | { ok: true; data: ParsedMathAuditImport }
  | { ok: false; error: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error:
        "Paste Gemini 4 Neon's /bcs-math-auditor output (or pipe-separated error lines) first.",
    };
  }

  const candidate = extractJsonCandidate(trimmed);
  if (candidate) {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(candidate);
    } catch {
      return {
        ok: false,
        error:
          "The JSON block had a syntax error. Ask Gemini Neon to re-output the ---AL-MUFLIH-MATH-IMPORT--- JSON block.",
      };
    }

    const normalizedEnvelope = Array.isArray(parsedJson)
      ? { items: parsedJson }
      : parsedJson;

    const validated = auditEnvelopeZ.safeParse(normalizedEnvelope);
    if (!validated.success) {
      return {
        ok: false,
        error: "Math import JSON is missing problemCue or correctStrategy.",
      };
    }

    const d = validated.data;
    const rawList = d.items.length > 0 ? d.items : d.errors;

    if (rawList.length === 0 && !d.writtenPresentationNote) {
      return {
        ok: false,
        error: "No math error items were found in that JSON block.",
      };
    }

    return {
      ok: true,
      data: {
        writtenPresentationNote: d.writtenPresentationNote,
        items: rawList.slice(0, 10).map((it) => ({
          itemKind: normalizeItemKind(it.itemKind),
          syllabusCluster: normalizeMathCluster(it.syllabusCluster),
          errorCode: normalizeMathErrorCode(it.errorCode),
          sourceRef: it.sourceRef,
          problemCue: it.problemCue,
          selfExplanation:
            it.selfExplanation ||
            "State in 1 sentence why your first approach failed.",
          correctStrategy: it.correctStrategy,
          shortcutBreakNote: it.shortcutBreakNote,
        })),
      },
    };
  }

  const pipeItems = tryParsePipeLines(trimmed);
  if (pipeItems.length > 0) {
    return {
      ok: true,
      data: {
        writtenPresentationNote: "",
        items: pipeItems,
      },
    };
  }

  return {
    ok: false,
    error:
      "Could not find ---AL-MUFLIH-MATH-IMPORT--- JSON or pipe-formatted lines (Code | Cluster | Problem | Why Failed | Clean Strategy).",
  };
}
