import { z } from "zod";
import { getPhaseSpec } from "./maps-catalog";
import type {
  BaseMapCode,
  OverlayCode,
  ParsedNeonMapAudit,
} from "./maps-types";

const BASE_MAP_CODES: readonly BaseMapCode[] = [
  "M1",
  "M2",
  "M3",
  "M4",
  "M5",
  "M6",
  "M7",
] as const;

const OVERLAY_CODES: readonly OverlayCode[] = [
  "O1",
  "O2",
  "O3",
  "O4",
  "O5",
  "O6",
] as const;

export function normalizeBaseMapCode(raw: string | undefined): BaseMapCode {
  const up = (raw ?? "").trim().toUpperCase();
  if ((BASE_MAP_CODES as readonly string[]).includes(up)) {
    return up as BaseMapCode;
  }
  const mMatch = up.match(/\bM([1-7])\b/);
  if (mMatch) return `M${mMatch[1]}` as BaseMapCode;
  if (up.includes("MARITIME") || up.includes("UNCLOS")) return "M2";
  if (up.includes("SAARC") || up.includes("SOUTH ASIA")) return "M3";
  if (
    up.includes("LEVANT") ||
    up.includes("GAZA") ||
    up.includes("PALESTINE") ||
    up.includes("ISRAEL")
  ) {
    return "M4";
  }
  if (up.includes("WORLD") || up.includes("CONTINENT")) return "M5";
  if (
    up.includes("HORMUZ") ||
    up.includes("GULF") ||
    up.includes("MIDDLE EAST") ||
    up.includes("OMAN")
  ) {
    return "M6";
  }
  if (
    up.includes("INDO") ||
    up.includes("MALACCA") ||
    up.includes("PEARL") ||
    up.includes("BIMSTEC") ||
    up.includes("BENGAL") ||
    up.includes("CHINA SEA")
  ) {
    return "M7";
  }
  return "M1";
}

export function normalizeOverlayCode(
  raw: string | null | undefined
): OverlayCode | null {
  if (!raw) return null;
  const up = raw.trim().toUpperCase();
  if (!up || up === "NONE" || up === "NULL") return null;
  if ((OVERLAY_CODES as readonly string[]).includes(up)) {
    return up as OverlayCode;
  }
  const oMatch = up.match(/\bO([1-6])\b/);
  if (oMatch) return `O${oMatch[1]}` as OverlayCode;
  return null;
}

function clamp4(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(4, Math.max(0, Math.round(n)));
}

const mapAuditJsonZ = z.object({
  mapCode: z.string().trim().optional().default("M1"),
  overlayCode: z.string().trim().nullable().optional().default(null),
  durationSecs: z.number().finite().min(1).max(600).optional().default(30),
  proportionScore4: z.number().finite(),
  factualScore4: z.number().finite(),
  presentationScore4: z.number().finite(),
  passedSpeed: z.boolean().optional(),
  passedAccuracy: z.boolean().optional(),
  recommendedAction: z.string().trim().optional().default(""),
  tverskyWarnings: z.array(z.string().trim()).optional().default([]),
  factualFixes: z.array(z.string().trim()).optional().default([]),
  praiseBn: z.string().trim().optional().default(""),
  oneLineErrorLog: z.string().trim().optional().default(""),
  tomorrowBendDrill: z.string().trim().optional().default(""),
});

function extractJsonBlock(rawText: string): {
  json: string;
  source: "marker" | "fence";
} | null {
  const markerMatch = rawText.match(
    /---AL-MUFLIH-MAP-AUDIT---\s*([\s\S]*?)\s*---END-AL-MUFLIH-MAP-AUDIT---/i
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
      (inner.includes("proportionScore4") || inner.includes("mapCode"))
    ) {
      return { json: inner, source: "fence" };
    }
  }
  return null;
}

/**
 * Fallback deterministic pipe format:
 * M1 | 31 | 3/4 | 4/4 | 3/4 | advance | One-line drift note | Tomorrow bend drill
 */
function tryParsePipeLine(
  rawText: string,
  phaseCeilingSecs: number
): ParsedNeonMapAudit | null {
  const lines = rawText.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("|")) continue;
    const cols = line.split("|").map((c) => c.trim());
    if (cols.length < 5) continue;

    const mapCode = normalizeBaseMapCode(cols[0]);
    const durRaw = Number(cols[1]?.replace(/[^\d.]/g, ""));
    const durationSecs =
      Number.isFinite(durRaw) && durRaw > 0 ? Math.round(durRaw) : 30;
    const p4 = clamp4(Number(cols[2]?.split("/")[0]));
    const f4 = clamp4(Number(cols[3]?.split("/")[0]));
    const pr4 = clamp4(Number(cols[4]?.split("/")[0]));
    const totalScore12 = p4 + f4 + pr4;
    const actionRaw = (cols[5] ?? "").toLowerCase();
    const passedSpeed = durationSecs <= phaseCeilingSecs;
    const passedAccuracy = totalScore12 >= 9;
    const recommendedAction: "advance" | "reset_slot1" =
      actionRaw.includes("reset") || actionRaw.includes("miss")
        ? "reset_slot1"
        : actionRaw.includes("pass") || actionRaw.includes("adv")
        ? "advance"
        : passedSpeed && passedAccuracy
        ? "advance"
        : "reset_slot1";

    return {
      mapCode,
      overlayCode: null,
      durationSecs,
      proportionScore4: p4,
      factualScore4: f4,
      presentationScore4: pr4,
      totalScore12,
      passedSpeed,
      passedAccuracy,
      recommendedAction,
      tverskyWarnings: [],
      factualFixes: [],
      praiseBn: "",
      oneLineErrorLog:
        cols[6] || `${mapCode}: ${durationSecs}s (${totalScore12}/12)`,
      tomorrowBendDrill: cols[7] || "",
      rawSummary: rawText.slice(0, 1200),
      parseSource: "pipe",
    };
  }
  return null;
}

/**
 * 100% deterministic local parser (zero external AI API calls):
 * Parses Gemini 4 Neon Pro `/bcs-map-photo-auditor` output.
 */
export function parseNeonMapAuditPaste(
  rawText: string,
  options?: { phaseNumber?: number; fallbackMapCode?: BaseMapCode }
):
  | { ok: true; data: ParsedNeonMapAudit }
  | { ok: false; error: string } {
  const text = rawText.trim();
  if (!text) {
    return {
      ok: false,
      error:
        "Paste Gemini 4 Neon Pro's /bcs-map-photo-auditor reply (with ---AL-MUFLIH-MAP-AUDIT---) first.",
    };
  }

  const phase = getPhaseSpec(options?.phaseNumber ?? 1);
  const candidate = extractJsonBlock(text);

  if (candidate) {
    let rawObj: unknown;
    try {
      rawObj = JSON.parse(candidate.json);
    } catch {
      return {
        ok: false,
        error:
          "Found ---AL-MUFLIH-MAP-AUDIT--- block, but JSON syntax was broken. Re-copy the full Neon Pro block.",
      };
    }

    const parsed = mapAuditJsonZ.safeParse(rawObj);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          "Map audit JSON is missing proportionScore4 / factualScore4 / presentationScore4 (0–4).",
      };
    }

    const d = parsed.data;
    const mapCode = d.mapCode
      ? normalizeBaseMapCode(d.mapCode)
      : options?.fallbackMapCode ?? "M1";
    const overlayCode = normalizeOverlayCode(d.overlayCode);
    const durationSecs = Math.max(1, Math.min(600, Math.round(d.durationSecs)));
    const p4 = clamp4(d.proportionScore4);
    const f4 = clamp4(d.factualScore4);
    const pr4 = clamp4(d.presentationScore4);
    const totalScore12 = p4 + f4 + pr4;

    const passedSpeed =
      d.passedSpeed !== undefined
        ? d.passedSpeed
        : durationSecs <= phase.targetSpeedSecs;
    const passedAccuracy =
      d.passedAccuracy !== undefined ? d.passedAccuracy : totalScore12 >= 9;

    const recLower = d.recommendedAction.toLowerCase();
    const recommendedAction: "advance" | "reset_slot1" =
      recLower.includes("reset") || recLower.includes("slot1")
        ? "reset_slot1"
        : recLower.includes("adv")
        ? "advance"
        : passedSpeed && passedAccuracy
        ? "advance"
        : "reset_slot1";

    const proseSummary = text
      .replace(
        /---AL-MUFLIH-MAP-AUDIT---[\s\S]*?---END-AL-MUFLIH-MAP-AUDIT---/i,
        ""
      )
      .trim()
      .slice(0, 1400);

    return {
      ok: true,
      data: {
        mapCode,
        overlayCode,
        durationSecs,
        proportionScore4: p4,
        factualScore4: f4,
        presentationScore4: pr4,
        totalScore12,
        passedSpeed,
        passedAccuracy,
        recommendedAction,
        tverskyWarnings: d.tverskyWarnings.filter(Boolean).slice(0, 6),
        factualFixes: d.factualFixes.filter(Boolean).slice(0, 6),
        praiseBn: d.praiseBn,
        oneLineErrorLog:
          d.oneLineErrorLog ||
          `${mapCode}: ${durationSecs}s (${totalScore12}/12)`,
        tomorrowBendDrill: d.tomorrowBendDrill,
        rawSummary: proseSummary,
        parseSource: candidate.source,
      },
    };
  }

  const pipeRes = tryParsePipeLine(text, phase.targetSpeedSecs);
  if (pipeRes) {
    return { ok: true, data: pipeRes };
  }

  return {
    ok: false,
    error:
      "Could not find ---AL-MUFLIH-MAP-AUDIT--- JSON or pipe format (M1 | 31 | 3/4 | 4/4 | 3/4 | advance | drift | fix).",
  };
}
