import { z } from "zod";

export interface ParsedConstWrittenAudit {
  scores: [number, number, number, number, number];
  totalOutOf20: number;
  citedArticles: string[];
  citedCases: string[];
  feedbackSummary: string;
  parseSource: "marker" | "fence" | "regex";
}

function clamp4(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(4, Math.max(0, Math.round(n)));
}

const auditJsonZ = z.object({
  promptAlignment: z.number().finite(),
  blueInkCitations: z.number().finite(),
  caseAndLivingLaw: z.number().finite(),
  tableAndNeutrality: z.number().finite(),
  pacing23Min: z.number().finite(),
  citedArticles: z.array(z.string().trim()).optional().default([]),
  citedCases: z.array(z.string().trim()).optional().default([]),
  feedbackSummary: z.string().trim().optional().default(""),
});

function extractJsonBlock(rawText: string): {
  json: string;
  source: "marker" | "fence";
} | null {
  const markerMatch = rawText.match(
    /---AL-MUFLIH-CONST-AUDIT---\s*([\s\S]*?)\s*---END-AL-MUFLIH-CONST-AUDIT---/i
  );
  if (markerMatch?.[1]) {
    const cleaned = markerMatch[1]
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return { json: cleaned, source: "marker" };
  }

  const fenceMatches = Array.from(
    rawText.matchAll(/```(?:json)?\s*([\s\S]*?)\s*```/gi)
  );
  for (let i = fenceMatches.length - 1; i >= 0; i--) {
    const inner = fenceMatches[i][1]?.trim();
    if (
      inner &&
      inner.startsWith("{") &&
      (inner.includes("promptAlignment") || inner.includes("blueInkCitations"))
    ) {
      return { json: inner, source: "fence" };
    }
  }
  return null;
}

export function parseNeonConstitutionAuditPaste(
  rawText: string
): ParsedConstWrittenAudit {
  const text = rawText.trim();
  if (!text) {
    throw new Error("Paste Gemini Neon Pro's response first.");
  }

  const candidate = extractJsonBlock(text);
  if (candidate) {
    let rawObj: unknown;
    try {
      rawObj = JSON.parse(candidate.json);
    } catch {
      throw new Error(
        "Found the Neon Pro audit block, but JSON syntax was broken. Copy the full ---AL-MUFLIH-CONST-AUDIT--- block."
      );
    }

    const parsed = auditJsonZ.safeParse(rawObj);
    if (!parsed.success) {
      throw new Error(
        "Audit JSON is missing one of the 5 IRAC-BD scores (0–4)."
      );
    }

    const d = parsed.data;
    const scores: [number, number, number, number, number] = [
      clamp4(d.promptAlignment),
      clamp4(d.blueInkCitations),
      clamp4(d.caseAndLivingLaw),
      clamp4(d.tableAndNeutrality),
      clamp4(d.pacing23Min),
    ];

    return {
      scores,
      totalOutOf20: scores.reduce((a, b) => a + b, 0),
      citedArticles: d.citedArticles.filter(Boolean).slice(0, 15),
      citedCases: d.citedCases.filter(Boolean).slice(0, 10),
      feedbackSummary:
        d.feedbackSummary ||
        text
          .replace(
            /---AL-MUFLIH-CONST-AUDIT---[\s\S]*?---END-AL-MUFLIH-CONST-AUDIT---/i,
            ""
          )
          .trim()
          .slice(0, 1500),
      parseSource: candidate.source,
    };
  }

  // Fallback: extract five "X/4" scores from prose
  const fractionMatches = Array.from(
    text.matchAll(/\b([0-4](?:\.\d+)?)\s*\/\s*4\b/g)
  ).map((m) => clamp4(Number(m[1])));

  if (fractionMatches.length >= 5) {
    const scores: [number, number, number, number, number] = [
      fractionMatches[0],
      fractionMatches[1],
      fractionMatches[2],
      fractionMatches[3],
      fractionMatches[4],
    ];
    return {
      scores,
      totalOutOf20: scores.reduce((a, b) => a + b, 0),
      citedArticles: [],
      citedCases: [],
      feedbackSummary: text.slice(0, 1500),
      parseSource: "regex",
    };
  }

  throw new Error(
    "Could not find the 5 IRAC-BD scores (0–4). Re-copy using the /bcs-const-written-auditor button so Neon Pro includes the ---AL-MUFLIH-CONST-AUDIT--- block."
  );
}

export interface ParsedConstWhyCheck {
  scoreOutOf5: number | null;
  verdict: string;
  praiseBn: string;
  upgradeBn: string;
  modelOneLiner: string;
  rawSummary: string;
  parseSource: "marker" | "fence" | "regex";
}

function clamp5(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(5, Math.max(0, Math.round(n)));
}

const whyCheckJsonZ = z.object({
  scoreOutOf5: z.number().finite(),
  verdict: z.string().trim().optional().default(""),
  praiseBn: z.string().trim().optional().default(""),
  upgradeBn: z.string().trim().optional().default(""),
  modelOneLiner: z.string().trim().optional().default(""),
});

function extractWhyJsonBlock(rawText: string): {
  json: string;
  source: "marker" | "fence";
} | null {
  const markerMatch = rawText.match(
    /---AL-MUFLIH-WHY-CHECK---\s*([\s\S]*?)\s*---END-AL-MUFLIH-WHY-CHECK---/i
  );
  if (markerMatch?.[1]) {
    const cleaned = markerMatch[1]
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return { json: cleaned, source: "marker" };
  }

  const fenceMatches = Array.from(
    rawText.matchAll(/```(?:json)?\s*([\s\S]*?)\s*```/gi)
  );
  for (let i = fenceMatches.length - 1; i >= 0; i--) {
    const inner = fenceMatches[i][1]?.trim();
    if (inner && inner.startsWith("{") && inner.includes("scoreOutOf5")) {
      return { json: inner, source: "fence" };
    }
  }
  return null;
}

export function parseNeonWhyCheckPaste(rawText: string): ParsedConstWhyCheck {
  const text = rawText.trim();
  if (!text) {
    throw new Error("Paste Gemini Neon Pro's response first.");
  }

  const candidate = extractWhyJsonBlock(text);
  if (candidate) {
    let rawObj: unknown;
    try {
      rawObj = JSON.parse(candidate.json);
    } catch {
      throw new Error(
        "Found the Neon Pro Why-Check block, but JSON syntax was broken. Copy the full ---AL-MUFLIH-WHY-CHECK--- block."
      );
    }

    const parsed = whyCheckJsonZ.safeParse(rawObj);
    if (!parsed.success) {
      throw new Error("Why-Check JSON is missing numeric scoreOutOf5 (0–5).");
    }

    const d = parsed.data;
    const scoreOutOf5 = clamp5(d.scoreOutOf5);
    const verdict =
      d.verdict ||
      (scoreOutOf5 >= 4
        ? "Strong"
        : scoreOutOf5 >= 3
          ? "Good"
          : "Needs Upgrade");
    const proseSummary = text
      .replace(
        /---AL-MUFLIH-WHY-CHECK---[\s\S]*?---END-AL-MUFLIH-WHY-CHECK---/i,
        ""
      )
      .trim()
      .slice(0, 1200);

    return {
      scoreOutOf5,
      verdict,
      praiseBn: d.praiseBn,
      upgradeBn: d.upgradeBn,
      modelOneLiner: d.modelOneLiner,
      rawSummary: proseSummary,
      parseSource: candidate.source,
    };
  }

  // Fallback: optional X/5 fraction + freeform prose
  const scoreMatch = text.match(/\b([0-5](?:\.\d+)?)\s*\/\s*5\b/);
  const scoreOutOf5 = scoreMatch ? clamp5(Number(scoreMatch[1])) : null;
  const verdict =
    scoreOutOf5 === null
      ? "Reviewed"
      : scoreOutOf5 >= 4
        ? "Strong"
        : scoreOutOf5 >= 3
          ? "Good"
          : "Needs Upgrade";

  return {
    scoreOutOf5,
    verdict,
    praiseBn: "",
    upgradeBn: "",
    modelOneLiner: "",
    rawSummary: text.slice(0, 1200),
    parseSource: "regex",
  };
}
