import { createHash } from "crypto";
import { db } from "@/db";
import { geminiApiUsageLogs } from "@/db/schema";
import { parseBookPageRange } from "@/lib/syllabus/types";
import {
  detectLanguage,
  normalizeOptionKey,
  toBanglaDigits,
  type BookSourceMode,
  type DetectedPageType,
  type InfoGenStyle,
  type McqSourceType,
  type McqYieldTier,
  type PageCaptureMode,
  type ExtractedMcqDraft,
  type GeminiModelId,
  type MapRegionId,
  type McqExplanationDTO,
  type McqVisualDTO,
  type McqVisualType,
  type McqLanguage,
  type OptionKey,
  type VerificationMode,
} from "./types";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export function getGeminiKeyStatus(): {
  freeConfigured: boolean;
  defaultExtractModel: GeminiModelId;
  defaultExplainModel: GeminiModelId;
} {
  const freeKey = (process.env.GEMINI_API_KEY_FREE ?? process.env.GEMINI_API_KEY ?? "").trim();
  const extractModel =
    process.env.GEMINI_MODEL_EXTRACT?.trim() === "gemini-3.8-flash"
      ? "gemini-3.8-flash"
      : "gemini-3.5-flash-lite";
  const explainModel =
    process.env.GEMINI_MODEL_EXPLAIN?.trim() === "gemini-3.8-flash"
      ? "gemini-3.8-flash"
      : "gemini-3.5-flash-lite";

  return {
    freeConfigured: freeKey.length > 10 && !freeKey.includes("PASTE_YOUR"),
    defaultExtractModel: extractModel,
    defaultExplainModel: explainModel,
  };
}

export function computeQuestionHash(questionText: string): string {
  const normalized = questionText
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, " ")
    .replace(/[.,?!:;'"“”‘’()[\]{}\-–—।]+/g, "")
    .trim();
  return createHash("sha256").update(normalized).digest("hex").slice(0, 32);
}

function getMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

interface GeminiRawResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    groundingMetadata?: {
      groundingChunks?: Array<{
        web?: { uri?: string; title?: string };
      }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
  error?: { message?: string; code?: number };
}

function resolveFreeKey(): string {
  const freeKey = (process.env.GEMINI_API_KEY_FREE ?? process.env.GEMINI_API_KEY ?? "").trim();
  return freeKey.length > 10 && !freeKey.includes("PASTE_YOUR") ? freeKey : "";
}

async function fetchWikipediaContext(
  query: string,
  language: McqLanguage
): Promise<{ contextText: string; sources: Array<{ title: string; url: string }> }> {
  const cleanQuery = query.replace(/[?।()[\]"'“”‘’]/g, " ").trim().slice(0, 140);
  if (!cleanQuery) return { contextText: "", sources: [] };

  const tryLang = async (wikiLang: "bn" | "en") => {
    const searchUrl = `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQuery)}&srlimit=2&format=json`;
    const searchRes = await fetch(searchUrl, {
      signal: AbortSignal.timeout(2500),
      headers: { "User-Agent": "AlMuflihStudyApp/1.0" },
    });
    if (!searchRes.ok) return null;
    const searchJson = (await searchRes.json().catch(() => ({}))) as {
      query?: { search?: Array<{ title?: string }> };
    };
    const titles = (searchJson.query?.search ?? [])
      .map((s) => s.title?.trim())
      .filter((t): t is string => Boolean(t))
      .slice(0, 2);
    if (titles.length === 0) return null;

    const extracts: string[] = [];
    const sources: Array<{ title: string; url: string }> = [];
    for (const title of titles) {
      const sumUrl = `https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
      const sumRes = await fetch(sumUrl, {
        signal: AbortSignal.timeout(2500),
        headers: { "User-Agent": "AlMuflihStudyApp/1.0" },
      }).catch(() => null);
      if (!sumRes || !sumRes.ok) continue;
      const sumJson = (await sumRes.json().catch(() => ({}))) as {
        title?: string;
        extract?: string;
        content_urls?: { desktop?: { page?: string } };
      };
      if (sumJson.extract) {
        extracts.push(`${sumJson.title ?? title}: ${sumJson.extract.slice(0, 480)}`);
      }
      const pageUrl = sumJson.content_urls?.desktop?.page;
      if (pageUrl) {
        sources.push({
          title: `Wikipedia: ${sumJson.title ?? title}`,
          url: pageUrl,
        });
      }
    }
    return extracts.length > 0
      ? { contextText: extracts.join("\n"), sources }
      : null;
  };

  try {
    if (language === "bn") {
      const bn = await tryLang("bn");
      if (bn) return bn;
    }
    const en = await tryLang("en");
    return en ?? { contextText: "", sources: [] };
  } catch {
    return { contextText: "", sources: [] };
  }
}

async function callGeminiFree(params: {
  userId: string;
  model: GeminiModelId;
  action: "extract" | "explain" | "fix";
  body: Record<string, unknown>;
  useGoogleSearch?: boolean;
  fallbackQuery?: { text: string; language: McqLanguage };
}): Promise<{
  text: string;
  sources: Array<{ title: string; url: string }>;
  inputTokens: number;
  outputTokens: number;
  verificationMode: VerificationMode;
}> {
  const freeKey = resolveFreeKey();
  if (!freeKey) {
    throw new Error(
      "Gemini Free API key not configured. Add GEMINI_API_KEY_FREE in .env.local (see .env.example)."
    );
  }

  const url = `${GEMINI_API_BASE}/${encodeURIComponent(params.model)}:generateContent?key=${encodeURIComponent(freeKey)}`;
  const retryDelaysMs = [3000, 6000];

  const requestBody: Record<string, unknown> = { ...params.body };
  if (params.useGoogleSearch) {
    requestBody.tools = [{ google_search: {} }];
  }

  const postWithRetry = async (payload: Record<string, unknown>) => {
    let response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    for (const delayMs of retryDelaysMs) {
      if (response.ok || (response.status !== 429 && response.status !== 503)) break;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    return response;
  };

  let res = await postWithRetry(requestBody);
  let data = (await res.json().catch(() => ({}))) as GeminiRawResponse;
  let usedSearch = Boolean(params.useGoogleSearch);
  let wikiSources: Array<{ title: string; url: string }> = [];

  // Bulletproof $0 fallback: if Free tier rejects google_search tool, strip tool & enrich with Wikipedia
  if (!res.ok && params.useGoogleSearch) {
    const errMsg = data.error?.message ?? "";
    const shouldFallbackFromSearch =
      res.status === 400 ||
      res.status === 403 ||
      (res.status === 429 &&
        /search|grounding|tool|billing|quota|limit/i.test(errMsg));

    if (shouldFallbackFromSearch) {
      usedSearch = false;
      const fallbackBody: Record<string, unknown> = { ...params.body };
      delete fallbackBody.tools;

      if (params.fallbackQuery) {
        const wiki = await fetchWikipediaContext(
          params.fallbackQuery.text,
          params.fallbackQuery.language
        );
        if (wiki.contextText && Array.isArray(fallbackBody.contents)) {
          wikiSources = wiki.sources;
          const origContents = fallbackBody.contents as Array<{
            role?: string;
            parts?: Array<{ text?: string }>;
          }>;
          if (origContents[0]?.parts?.[0]?.text) {
            fallbackBody.contents = [
              {
                ...origContents[0],
                parts: [
                  {
                    text: `${origContents[0].parts[0].text}\n\n[VERIFIED WIKIPEDIA REFERENCE CONTEXT]:\n${wiki.contextText}`,
                  },
                  ...origContents[0].parts.slice(1),
                ],
              },
              ...origContents.slice(1),
            ];
          }
        }
      }

      res = await postWithRetry(fallbackBody);
      data = (await res.json().catch(() => ({}))) as GeminiRawResponse;
    }
  }

  if (!res.ok) {
    const msg = data.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`FREE key error (${res.status}): ${msg}`);
  }

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((p) => p.text ?? "").join("").trim();
  if (!text) {
    throw new Error("Gemini returned an empty response. Try again with a clearer image.");
  }

  const inputTokens = data.usageMetadata?.promptTokenCount ?? 0;
  const outputTokens =
    (data.usageMetadata?.candidatesTokenCount ?? 0) +
    (data.usageMetadata?.thoughtsTokenCount ?? 0);

  // Extract clickable web sources from groundingMetadata if present
  const rawChunks = data.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seenUrls = new Set<string>();
  const sources: Array<{ title: string; url: string }> = [];
  for (const ch of rawChunks) {
    const uri = ch.web?.uri?.trim();
    if (!uri || seenUrls.has(uri)) continue;
    seenUrls.add(uri);
    sources.push({
      title: ch.web?.title?.trim() || new URL(uri).hostname,
      url: uri,
    });
    if (sources.length >= 4) break;
  }
  for (const ws of wikiSources) {
    if (!seenUrls.has(ws.url) && sources.length < 4) {
      seenUrls.add(ws.url);
      sources.push(ws);
    }
  }

  const verificationMode: VerificationMode = usedSearch
    ? "google_search"
    : wikiSources.length > 0
      ? "wikipedia_ai"
      : "book_ai";

  // Persist usage metrics to Neon (non-blocking if logging fails)
  try {
    await db.insert(geminiApiUsageLogs).values({
      userId: params.userId,
      monthKey: getMonthKey(),
      keyTier: "free",
      model: params.model,
      action: params.action,
      inputTokens,
      outputTokens,
      searchGrounded: verificationMode === "google_search",
      estimatedCostUsd: 0,
    });
  } catch {
    // Do not fail user workflow if usage telemetry fails
  }

  return {
    text,
    sources,
    inputTokens,
    outputTokens,
    verificationMode,
  };
}

function parseJsonSafe<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("Could not parse structured JSON returned by Gemini.");
  }
}

export interface SyllabusCandidateNode {
  id: string;
  title: string;
  subjectCode: string;
  bookPage: string | null;
  breadcrumb: string;
  isLeaf: boolean;
}

function findNodeByBcsPage(
  pageNumber: number | null,
  candidates: SyllabusCandidateNode[],
  preferredNodeId?: string | null,
  detectedSubjectHeader?: string | null
): SyllabusCandidateNode | null {
  if (!pageNumber || !Number.isFinite(pageNumber)) return null;
  let matches: Array<{ node: SyllabusCandidateNode; span: number }> = [];
  for (const node of candidates) {
    if (node.subjectCode === "departmental" || node.subjectCode === "other") continue;
    const range = parseBookPageRange(node.bookPage);
    if (!range) continue;
    const fromNum = Number.parseInt(range.from, 10);
    const toNum = range.to ? Number.parseInt(range.to, 10) : fromNum;
    if (!Number.isFinite(fromNum) || !Number.isFinite(toNum)) continue;
    if (pageNumber >= fromNum && pageNumber <= toNum) {
      matches.push({ node, span: toNum - fromNum });
    }
  }
  if (matches.length === 0) return null;

  // Rule 1 (Leaf-first): always prefer actual leaf chapters over parent folders
  const leafMatches = matches.filter((m) => m.node.isLeaf);
  if (leafMatches.length > 0) {
    matches = leafMatches;
  }

  // Rule 2 (Tightest page span): e.g. p.489 matches 488-489 (span 1) before 488-495 (span 7)
  const minSpan = Math.min(...matches.map((m) => m.span));
  const tight = matches.filter((m) => m.span === minSpan);

  // Rule 3 (Semantic tie-breaker ONLY among the tightest matching leaves)
  if (preferredNodeId) {
    const semanticHit = tight.find((m) => m.node.id === preferredNodeId);
    if (semanticHit) return semanticHit.node;
  }

  if (detectedSubjectHeader) {
    const cleanHeader = detectedSubjectHeader.trim().toLowerCase();
    const headerHit = tight.find((m) => {
      const bc = m.node.breadcrumb.toLowerCase();
      if (bc.includes(cleanHeader)) return true;
      const tokens = cleanHeader.split(/\s+/).filter((t) => t.length >= 3);
      return tokens.some((tok) => bc.includes(tok));
    });
    if (headerHit) return headerHit.node;
  }

  return tight[0].node;
}

const BANNED_OPTION_PATTERNS = [
  /^none\s+of\s+the\s+above$/i,
  /^all\s+of\s+the\s+above$/i,
  /^both\s+[a-d]\s+(and|&)\s+[a-d]$/i,
  /উপরের\s*কোনো?টিই\s*নয়/,
  /সবগুলোই?\s*সঠিক/,
  /কোনো?টিই\s*সঠিক\s*নয়/,
];

/**
 * Deterministic post-generation quality gate (zero extra API cost):
 * Rejects AI-generated drafts with empty options, duplicate options, or lazy filler options.
 */
export function passesMcqQualityGate(
  options: Record<OptionKey, string>,
  sourceType: McqSourceType
): boolean {
  const vals = [options.a, options.b, options.c, options.d].map((v) =>
    v.trim()
  );
  if (vals.some((v) => v.length === 0)) return false;

  // For verbatim printed MCQs, preserve the book's exact options; apply strict anti-flaw gate to AI-generated MCQs
  if (sourceType === "ai_generated") {
    const normalized = vals.map((v) =>
      v.toLowerCase().replace(/[.,;:!?'"`“”‘’()\s-]+/g, "")
    );
    if (new Set(normalized).size < 4) return false;
    for (const v of vals) {
      if (BANNED_OPTION_PATTERNS.some((re) => re.test(v))) return false;
    }
  }
  return true;
}

const EXTRACT_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    detectedPageType: {
      type: "STRING",
      enum: ["mcq_page", "info_page", "mixed_page"],
      description:
        "mcq_page if ONLY printed 4-option MCQs exist; info_page if ONLY digest tables/bullets/notes exist; mixed_page if BOTH printed MCQs and info tables/notes exist on the same page.",
    },
    detectedPageNumber: {
      type: "INTEGER",
      nullable: true,
      description: "Printed footer page number converted from Bangla or English digits to integer, or null.",
    },
    detectedSubjectHeader: {
      type: "STRING",
      nullable: true,
      description: "Top subject or chapter header printed on the page (e.g. 'আন্তর্জাতিক বিষয়াবলি', 'বাংলাদেশ বিষয়াবলি'), or null.",
    },
    mcqs: {
      type: "ARRAY",
      description: "Extracted and/or high-yield generated MCQs grounded strictly in the page image.",
      items: {
        type: "OBJECT",
        properties: {
          sourceType: {
            type: "STRING",
            enum: ["extracted", "ai_generated"],
            description: "extracted if copied verbatim from printed 4-option MCQs; ai_generated if synthesized from digest tables/bullets/notes.",
          },
          yieldTier: {
            type: "STRING",
            enum: ["must_know", "high_yield", "bonus"],
            description: "must_know for core BCS/Govt job staples (dates, treaties, leaders, articles, formulas); high_yield for strong secondary facts.",
          },
          questionText: { type: "STRING", description: "Clear question stem in the page's original language." },
          options: {
            type: "OBJECT",
            properties: {
              a: { type: "STRING" },
              b: { type: "STRING" },
              c: { type: "STRING" },
              d: { type: "STRING" },
            },
            required: ["a", "b", "c", "d"],
          },
          correctOption: { type: "STRING", enum: ["a", "b", "c", "d"] },
          language: { type: "STRING", enum: ["en", "bn"] },
          examTag: { type: "STRING", nullable: true, description: "Printed exam tag like '43 ও 45তম বিসিএস' or '50th BCS', or null if none printed." },
          referenceSource: {
            type: "STRING",
            nullable: true,
            description: "Proper citation: e.g. 'বিসিএস প্রিলি ডাইজেস্ট • পৃ. ৪৮৯ • স্বাক্ষরিত চুক্তিসমূহ' or verified printed exam reference.",
          },
          sectionHeading: { type: "STRING", nullable: true, description: "Sub-section heading on the page, or null." },
          bookSolutionMd: { type: "STRING", nullable: true, description: "Printed Solution box or exact proving verbatim book fact/row." },
          concept: {
            type: "STRING",
            description: "MANDATORY easy, clear 2-3 sentence detailed explanation (বিস্তারিত সহজ ব্যাখ্যা) in the question's language.",
          },
          whyCorrect: {
            type: "STRING",
            description: "MANDATORY 1-2 sentence explanation of why the correct option is right.",
          },
          whyOthersWrong: {
            type: "OBJECT",
            description: "MANDATORY explanation for ALL 3 wrong options stating both why wrong here AND what each option actually refers to.",
            properties: {
              a: { type: "STRING", nullable: true },
              b: { type: "STRING", nullable: true },
              c: { type: "STRING", nullable: true },
              d: { type: "STRING", nullable: true },
            },
          },
          memoryHook: { type: "STRING", nullable: true, description: "Short 1-line mnemonic or recall tip." },
          suggestedNodeId: { type: "STRING", description: "Best matching syllabus leaf node ID from the provided catalog." },
          suggestedReason: { type: "STRING", nullable: true, description: "2-4 word topic match reason." },
          visualHint: {
            type: "STRING",
            enum: ["map", "timeline", "flow", "compare", "none"],
            nullable: true,
            description: "Best visual study aid: map if place/country/river/border/HQ/strait/corridor; timeline if history/treaty; flow if science/ICT/process; compare if contrasting systems; else none.",
          },
        },
        required: [
          "sourceType",
          "yieldTier",
          "questionText",
          "options",
          "correctOption",
          "language",
          "examTag",
          "referenceSource",
          "sectionHeading",
          "bookSolutionMd",
          "concept",
          "whyCorrect",
          "whyOthersWrong",
          "suggestedNodeId",
          "suggestedReason",
        ],
      },
    },
  },
  required: ["detectedPageType", "detectedPageNumber", "detectedSubjectHeader", "mcqs"],
};

const EXPLAIN_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    concept: { type: "STRING", description: "2-3 sentence core concept & context explanation." },
    whyCorrect: { type: "STRING", description: "Concise reason why the correct option is right." },
    whyOthersWrong: {
      type: "OBJECT",
      properties: {
        a: { type: "STRING", nullable: true },
        b: { type: "STRING", nullable: true },
        c: { type: "STRING", nullable: true },
        d: { type: "STRING", nullable: true },
      },
    },
    deepHistoryBullets: {
      type: "ARRAY",
      description: "3-4 crisp historical, geopolitical, or conceptual background facts around this MCQ.",
      items: { type: "STRING" },
    },
    bcsAngles: {
      type: "ARRAY",
      description: "2-3 high-yield extra exam facts that BCS/Bank examiners frequently turn into follow-up questions from this topic.",
      items: { type: "STRING" },
    },
    visual: {
      type: "OBJECT",
      nullable: true,
      description: "Structured Dual-Coding visual aid. ALWAYS use type='map' if the question involves ANY place, country, city, river, border, strait, corridor, HQ, or region.",
      properties: {
        type: { type: "STRING", enum: ["map", "timeline", "flow", "compare", "none"] },
        title: { type: "STRING" },
        caption: { type: "STRING", nullable: true },
        region: {
          type: "STRING",
          enum: ["world", "bangladesh", "south_asia", "middle_east", "europe"],
          nullable: true,
        },
        pins: {
          type: "ARRAY",
          nullable: true,
          items: {
            type: "OBJECT",
            properties: {
              label: { type: "STRING" },
              lat: { type: "NUMBER" },
              lng: { type: "NUMBER" },
              role: { type: "STRING", enum: ["primary", "related", "chokepoint"] },
              note: { type: "STRING" },
            },
            required: ["label", "lat", "lng", "role", "note"],
          },
        },
        routes: {
          type: "ARRAY",
          nullable: true,
          items: {
            type: "OBJECT",
            properties: {
              fromIndex: { type: "INTEGER" },
              toIndex: { type: "INTEGER" },
              label: { type: "STRING" },
            },
            required: ["fromIndex", "toIndex", "label"],
          },
        },
        events: {
          type: "ARRAY",
          nullable: true,
          items: {
            type: "OBJECT",
            properties: {
              year: { type: "STRING" },
              title: { type: "STRING" },
              detail: { type: "STRING" },
              highlight: { type: "BOOLEAN", nullable: true },
            },
            required: ["year", "title", "detail"],
          },
        },
        steps: {
          type: "ARRAY",
          nullable: true,
          items: {
            type: "OBJECT",
            properties: {
              label: { type: "STRING" },
              detail: { type: "STRING" },
              highlight: { type: "BOOLEAN", nullable: true },
            },
            required: ["label", "detail"],
          },
        },
        columns: {
          type: "ARRAY",
          nullable: true,
          items: { type: "STRING" },
        },
        rows: {
          type: "ARRAY",
          nullable: true,
          items: {
            type: "OBJECT",
            properties: {
              label: { type: "STRING" },
              values: { type: "ARRAY", items: { type: "STRING" } },
              highlight: { type: "BOOLEAN", nullable: true },
            },
            required: ["label", "values"],
          },
        },
      },
      required: ["type", "title"],
    },
    memoryHook: { type: "STRING", description: "Short 1-line mnemonic or recall hook." },
  },
  required: ["concept", "whyCorrect", "whyOthersWrong", "deepHistoryBullets", "bcsAngles", "visual", "memoryHook"],
};

const VALID_VISUAL_TYPES = new Set<McqVisualType>(["map", "timeline", "flow", "compare", "none"]);
const VALID_MAP_REGIONS = new Set<MapRegionId>(["world", "bangladesh", "south_asia", "middle_east", "europe"]);

const REGION_BOUNDS: Record<MapRegionId, { minLat: number; maxLat: number; minLng: number; maxLng: number }> = {
  bangladesh: { minLat: 20.3, maxLat: 26.8, minLng: 87.8, maxLng: 93.0 },
  south_asia: { minLat: 5.0, maxLat: 37.5, minLng: 60.0, maxLng: 98.0 },
  middle_east: { minLat: 11.0, maxLat: 43.0, minLng: 25.0, maxLng: 65.0 },
  europe: { minLat: 34.0, maxLat: 71.5, minLng: -12.0, maxLng: 46.0 },
  world: { minLat: -60.0, maxLat: 80.0, minLng: -180.0, maxLng: 180.0 },
};

export function sanitizeMcqVisual(raw: unknown): McqVisualDTO | null {
  if (!raw || typeof raw !== "object") return null;
  const v = raw as Partial<McqVisualDTO>;
  const type: McqVisualType =
    v.type && VALID_VISUAL_TYPES.has(v.type) ? v.type : "none";
  if (type === "none") return null;

  const title = (v.title ?? "").trim();
  if (!title) return null;
  const caption = v.caption?.trim() || undefined;

  if (type === "map") {
    const pins = Array.isArray(v.pins)
      ? v.pins
          .filter(
            (p) =>
              p &&
              typeof p.label === "string" &&
              p.label.trim().length > 0 &&
              typeof p.lat === "number" &&
              Number.isFinite(p.lat) &&
              p.lat >= -85 &&
              p.lat <= 85 &&
              typeof p.lng === "number" &&
              Number.isFinite(p.lng) &&
              p.lng >= -180 &&
              p.lng <= 180
          )
          .slice(0, 6)
          .map((p) => ({
            label: p.label.trim(),
            lat: Number(p.lat.toFixed(4)),
            lng: Number(p.lng.toFixed(4)),
            role:
              p.role === "primary" || p.role === "chokepoint" || p.role === "related"
                ? p.role
                : ("related" as const),
            note: (p.note ?? "").trim(),
          }))
      : [];
    if (pins.length === 0) return null;

    let region: MapRegionId =
      v.region && VALID_MAP_REGIONS.has(v.region) ? v.region : "world";
    const bounds = REGION_BOUNDS[region];
    const allInside = pins.every(
      (p) =>
        p.lat >= bounds.minLat &&
        p.lat <= bounds.maxLat &&
        p.lng >= bounds.minLng &&
        p.lng <= bounds.maxLng
    );
    if (!allInside) {
      region = "world";
    }

    const routes = Array.isArray(v.routes)
      ? v.routes
          .filter(
            (r) =>
              r &&
              Number.isInteger(r.fromIndex) &&
              Number.isInteger(r.toIndex) &&
              r.fromIndex >= 0 &&
              r.fromIndex < pins.length &&
              r.toIndex >= 0 &&
              r.toIndex < pins.length &&
              r.fromIndex !== r.toIndex
          )
          .slice(0, 5)
          .map((r) => ({
            fromIndex: r.fromIndex,
            toIndex: r.toIndex,
            label: (r.label ?? "").trim(),
          }))
      : [];

    return { type: "map", title, caption, region, pins, routes };
  }

  if (type === "timeline") {
    const events = Array.isArray(v.events)
      ? v.events
          .filter((e) => e && typeof e.year === "string" && typeof e.title === "string" && e.title.trim())
          .slice(0, 6)
          .map((e) => ({
            year: e.year.trim(),
            title: e.title.trim(),
            detail: (e.detail ?? "").trim(),
            highlight: Boolean(e.highlight),
          }))
      : [];
    if (events.length < 2) return null;
    return { type: "timeline", title, caption, events };
  }

  if (type === "flow") {
    const steps = Array.isArray(v.steps)
      ? v.steps
          .filter((s) => s && typeof s.label === "string" && s.label.trim())
          .slice(0, 6)
          .map((s) => ({
            label: s.label.trim(),
            detail: (s.detail ?? "").trim(),
            highlight: Boolean(s.highlight),
          }))
      : [];
    if (steps.length < 2) return null;
    return { type: "flow", title, caption, steps };
  }

  if (type === "compare") {
    const columns = Array.isArray(v.columns)
      ? v.columns.map((c) => String(c).trim()).filter(Boolean).slice(0, 4)
      : [];
    const rows = Array.isArray(v.rows)
      ? v.rows
          .filter((r) => r && typeof r.label === "string" && r.label.trim() && Array.isArray(r.values))
          .slice(0, 6)
          .map((r) => ({
            label: r.label.trim(),
            values: r.values.slice(0, columns.length || 3).map((x) => String(x).trim()),
            highlight: Boolean(r.highlight),
          }))
      : [];
    if (columns.length < 2 || rows.length < 2) return null;
    return { type: "compare", title, caption, columns, rows };
  }

  return null;
}

const AI_FIX_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    questionText: { type: "STRING", description: "Proofread question text." },
    options: {
      type: "OBJECT",
      properties: {
        a: { type: "STRING" },
        b: { type: "STRING" },
        c: { type: "STRING" },
        d: { type: "STRING" },
      },
      required: ["a", "b", "c", "d"],
    },
    correctOption: { type: "STRING", enum: ["a", "b", "c", "d"] },
    changeNote: { type: "STRING", description: "Short 1-sentence summary of what was fixed or verified." },
  },
  required: ["questionText", "options", "correctOption", "changeNote"],
};

function normalizeYieldTier(raw: string | null | undefined): McqYieldTier {
  if (raw === "high_yield" || raw === "bonus") return raw;
  return "must_know";
}

function buildWhyOthersWrong(
  raw: Partial<Record<OptionKey, string>> | undefined,
  correctOption: OptionKey,
  options: Record<OptionKey, string>,
  language: McqLanguage
): Partial<Record<OptionKey, string>> {
  const out: Partial<Record<OptionKey, string>> = {};
  for (const k of ["a", "b", "c", "d"] as OptionKey[]) {
    if (k === correctOption) continue;
    const text = raw?.[k]?.trim();
    out[k] =
      text ||
      (language === "bn"
        ? `"${options[k]}" এই প্রশ্নের সঠিক তথ্য বা উত্তর নয়; মূল তথ্যের সাথে মিল নেই।`
        : `"${options[k]}" does not match the correct fact tested in this question.`);
  }
  return out;
}

export async function extractMcqsFromImages(params: {
  userId: string;
  images: Array<{ mimeType: string; base64Data: string }>;
  bookSource: BookSourceMode;
  captureMode?: PageCaptureMode;
  infoQuestionCount?: number;
  infoStyle?: InfoGenStyle;
  excludeQuestions?: string[];
  selectedNodeId?: string | null;
  candidates: SyllabusCandidateNode[];
  model: GeminiModelId;
}): Promise<{
  mcqs: ExtractedMcqDraft[];
  detectedPageType: DetectedPageType;
  detectedPageNumber: number | null;
  detectedSubjectHeader: string | null;
  pageMatchedNodeId: string | null;
}> {
  const {
    userId,
    images,
    bookSource,
    captureMode = "auto",
    infoQuestionCount = 0,
    infoStyle = "standard",
    excludeQuestions = [],
    selectedNodeId,
    candidates,
    model,
  } = params;

  const fallbackNodeId = selectedNodeId || candidates[0]?.id || "";
  const sortedCatalog = [...candidates].sort(
    (a, b) => Number(b.isLeaf) - Number(a.isLeaf)
  );
  const compactCatalog = sortedCatalog
    .slice(0, 700)
    .map(
      (c) =>
        `${c.id} | ${c.bookPage ? `p.${c.bookPage}` : c.subjectCode} | ${c.breadcrumb}`
    )
    .join("\n");

  const excludeBlock =
    excludeQuestions.length > 0
      ? `\nDO NOT REPEAT OR PARAPHRASE any of these already-generated questions (mine DIFFERENT facts/rows/sections on the page instead):\n${excludeQuestions
          .slice(0, 35)
          .map((q, i) => `${i + 1}. ${q.slice(0, 140)}`)
          .join("\n")}`
      : "";

  const antiFlawRules =
    "ANTI-FLAW RULES: (a) NEVER use 'None of the above', 'All of the above', 'উপরের কোনোটিই নয়', or 'সবগুলোই সঠিক'. (b) Keep all 4 options grammatically parallel and roughly similar in length so length never leaks the answer. (c) Every option must be unique with ONE unambiguous best answer, using neighboring entities/dates/names from the SAME page as plausible distractors.";

  const styleRule =
    infoStyle === "bcs_mix"
      ? `Mix ~55% Direct Recall (dates/leaders/treaties), ~25% Odd-One-Out/Elimination ('কোনটি ... নয়?'), and ~20% Comparison/Multi-Statement (i, ii, iii) MCQs. ${antiFlawRules}`
      : `Balance Direct Recall, Odd-One-Out/Elimination, and Comparison single-best-answer MCQs for cognitive diversity. ${antiFlawRules}`;

  const yieldTargetRule =
    infoQuestionCount <= 0
      ? "SMART HIGH-YIELD AUTO: Adapt naturally to page density — extract ALL genuinely exam-worthy BCS/NSI/Petrobangla/CSE facts from every table, bullet list, and fact box (typically 4–7 on a sparse page, 12–22 on a dense multi-table page). ZERO weak filler questions, ZERO missed core facts. Tag core staples as yieldTier='must_know' and supporting facts as 'high_yield'."
      : `Generate up to ${infoQuestionCount} high-yield BCS/Bank/Govt exam MCQs derived STRICTLY from the facts printed on this image (fewer if the page has fewer real facts — never invent filler). Tag core staples as yieldTier='must_know'.`;

  const explanationMandate = `MANDATORY FOR EVERY SINGLE MCQ (both extracted & generated):
- "referenceSource": Proper concise reference (e.g. "বিসিএস প্রিলি ডাইজেস্ট • পৃ. ৪৮৯ • স্বাক্ষরিত চুক্তিসমূহ" or printed exam tag like "৪৩ ও ৪৫তম বিসিএস").
- "bookSolutionMd": Exact printed Solution box or short verbatim proving row/fact from the page.
- "concept": Easy, clear 2-3 sentence detailed explanation (সহজ ও বিস্তারিত ব্যাখ্যা) in the question's language so the student understands the story/rule effortlessly.
- "whyCorrect": 1-2 sentences explaining why the correct option is right.
- "whyOthersWrong": MUST explain ALL 3 wrong options (each of the 3 non-correct keys among a/b/c/d) — stating BOTH why it is wrong here AND what that option actually refers to!`;

  const modeInstructions =
    captureMode === "mcq_only"
      ? `MODE: STRICT VERBATIM MCQ EXTRACTION ONLY.
- Set "detectedPageType" to "mcq_page".
- Extract ALL printed multiple-choice questions verbatim (preserve exact Bangla/English spelling) with sourceType="extracted".
- Match printed answer keys (margin circles, inline "ans. C", or bottom "Answers"/"উত্তরমালা" tables).
- ${explanationMandate}`
      : captureMode === "info_generate"
        ? `MODE: INFO-TO-MCQ GENERATOR (IGNORE any printed MCQ section; focus ONLY on information tables, bullet lists, and fact boxes).
- Set "detectedPageType" to "info_page" and every item's sourceType="ai_generated".
- ${yieldTargetRule}
- Use the SAME language as the page (Bangla page -> Bangla MCQs; English page -> English MCQs).
- ${styleRule}
- Build plausible distractors by pulling neighboring entities/dates/countries/names from the SAME page.
- Put the exact sub-section heading on the page (e.g. "স্বাক্ষরিত চুক্তিসমূহ") into "sectionHeading".
- ${explanationMandate}${excludeBlock}`
        : `MODE: 3-WAY AUTO-DETECT PAGE TYPE ("mcq_page" | "info_page" | "mixed_page").
- Inspect the entire page carefully:
  * If the page ONLY contains printed numbered MCQs with 4 options, set "detectedPageType" to "mcq_page" and extract ALL of them verbatim (sourceType="extracted").
  * If the page ONLY contains digest information (tables, bullet points, summaries, fact boxes), set "detectedPageType" to "info_page", set sourceType="ai_generated", and apply: ${yieldTargetRule} (${styleRule} same language as page, plausible same-page distractors, capture "sectionHeading").
  * If the page contains BOTH printed 4-option MCQs AND digest info tables/boxes/notes (mixed page), set "detectedPageType" to "mixed_page": extract ALL printed MCQs verbatim with sourceType="extracted" AND generate Smart High-Yield MCQs from the info tables/notes with sourceType="ai_generated" (${yieldTargetRule}).
- ${explanationMandate}${excludeBlock}`;

  const prompt = `You are a precision MCQ extractor and exam question generator for Bangladesh competitive exam books (BCS, NSI, Petrobangla AM ICT, Assistant Programmer, DU/BUET MSc).

${modeInstructions}

COMMON RULES:
1. Normalize option keys to "a", "b", "c", "d" and set "correctOption" to "a" | "b" | "c" | "d".
2. Detect any printed footer page number (e.g. "৩৩১" -> 331, "৪৮৯" -> 489, "৪৯৩" -> 493) as an integer in "detectedPageNumber" (convert Bangla digits to Western digits), or null if absent.
3. Detect the top printed subject/chapter header (e.g. "আন্তর্জাতিক বিষয়াবলি", "বাংলাদেশ বিষয়াবলি") in "detectedSubjectHeader", or null if absent.
4. For printed MCQs, capture any printed exam tag (e.g. "৪৩ ও ৪৫তম বিসিএস", "[50th BCS]") in "examTag" ONLY if printed on the page (never invent exam tags).
5. ${
    bookSource === "other_book"
      ? `Pick the single best matching leaf node ID from the SYLLABUS CATALOG below for EACH question in "suggestedNodeId" with a 2-4 word "suggestedReason".`
      : `Primary routing uses "detectedPageNumber" matched to the tightest leaf chapter. Also pick the best matching leaf node ID from the SYLLABUS CATALOG below in "suggestedNodeId" to break multi-topic page ties or act as fallback if the page number is cropped out.`
  }

SYLLABUS CATALOG (id | page/subject | path):
${compactCatalog}`;

  const imageParts = images.map((img) => ({
    inlineData: {
      mimeType: img.mimeType || "image/jpeg",
      data: img.base64Data,
    },
  }));

  const res = await callGeminiFree({
    userId,
    model,
    action: "extract",
    body: {
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }, ...imageParts],
        },
      ],
      generationConfig: {
        temperature: captureMode === "mcq_only" ? 0.1 : 0.25,
        responseMimeType: "application/json",
        responseSchema: EXTRACT_RESPONSE_SCHEMA,
      },
    },
  });

  const parsed = parseJsonSafe<{
    detectedPageType?: string;
    detectedPageNumber?: number | null;
    detectedSubjectHeader?: string | null;
    mcqs?: Array<{
      questionText?: string;
      options?: Partial<Record<OptionKey, string>>;
      correctOption?: string;
      language?: string;
      examTag?: string | null;
      referenceSource?: string | null;
      sectionHeading?: string | null;
      bookSolutionMd?: string | null;
      concept?: string | null;
      whyCorrect?: string | null;
      whyOthersWrong?: Partial<Record<OptionKey, string>>;
      memoryHook?: string | null;
      sourceType?: McqSourceType | null;
      yieldTier?: McqYieldTier | null;
      suggestedNodeId?: string;
      suggestedReason?: string | null;
      visualHint?: McqVisualType | null;
    }>;
  }>(res.text);

  const detectedPageType: DetectedPageType =
    captureMode === "info_generate"
      ? "info_page"
      : captureMode === "mcq_only"
        ? "mcq_page"
        : parsed.detectedPageType === "mixed_page"
          ? "mixed_page"
          : parsed.detectedPageType === "info_page"
            ? "info_page"
            : "mcq_page";

  const detectedPageNumber =
    typeof parsed.detectedPageNumber === "number" && Number.isFinite(parsed.detectedPageNumber)
      ? Math.round(parsed.detectedPageNumber)
      : null;

  const detectedSubjectHeader = parsed.detectedSubjectHeader?.trim() || null;

  const validIds = new Set(candidates.map((c) => c.id));
  const rawList = Array.isArray(parsed.mcqs) ? parsed.mcqs : [];
  const defaultSourceType: McqSourceType =
    detectedPageType === "info_page" ? "ai_generated" : "extracted";
  const resolveItemSourceType = (raw?: string | null): McqSourceType =>
    raw === "ai_generated" || raw === "extracted" ? raw : defaultSourceType;

  let firstPageMatchedId: string | null = null;
  const nowIso = new Date().toISOString();

  const mcqs: ExtractedMcqDraft[] = rawList
    .filter((item) => {
      if (!item.questionText || item.questionText.trim().length <= 2) return false;
      const candidateOpts: Record<OptionKey, string> = {
        a: (item.options?.a ?? "").trim(),
        b: (item.options?.b ?? "").trim(),
        c: (item.options?.c ?? "").trim(),
        d: (item.options?.d ?? "").trim(),
      };
      return passesMcqQualityGate(candidateOpts, resolveItemSourceType(item.sourceType));
    })
    .map((item, idx) => {
      const sourceType = resolveItemSourceType(item.sourceType);
      const yieldTier = normalizeYieldTier(item.yieldTier);
      const qText = item.questionText!.trim();
      const opts: Record<OptionKey, string> = {
        a: (item.options?.a ?? "").trim(),
        b: (item.options?.b ?? "").trim(),
        c: (item.options?.c ?? "").trim(),
        d: (item.options?.d ?? "").trim(),
      };
      const correctOption = normalizeOptionKey(item.correctOption);
      const lang: McqLanguage =
        item.language === "bn" || item.language === "en"
          ? item.language
          : detectLanguage(`${qText} ${opts.a} ${opts.b}`);

      const semanticNodeId =
        item.suggestedNodeId && validIds.has(item.suggestedNodeId)
          ? item.suggestedNodeId
          : null;

      const pageMatched =
        bookSource === "bcs_digest"
          ? findNodeByBcsPage(
              detectedPageNumber,
              candidates,
              semanticNodeId,
              detectedSubjectHeader
            )
          : null;
      if (pageMatched && !firstPageMatchedId) {
        firstPageMatchedId = pageMatched.id;
      }

      let targetNodeId = fallbackNodeId;
      let reason: string | null = item.suggestedReason?.trim() || null;
      let matchedBy: "page_number" | "ai_topic" | "fallback" = "fallback";

      if (bookSource === "bcs_digest" && pageMatched) {
        targetNodeId = pageMatched.id;
        reason = `Matched p.${detectedPageNumber} (${pageMatched.bookPage})`;
        matchedBy = "page_number";
      } else if (semanticNodeId) {
        targetNodeId = semanticNodeId;
        matchedBy = "ai_topic";
      }

      const sectionHeading = item.sectionHeading?.trim() || null;
      let examTag = item.examTag?.trim() || null;
      if (sourceType === "ai_generated" && !examTag) {
        const parts = ["AI-Gen"];
        if (detectedPageNumber) parts.push(`p.${detectedPageNumber}`);
        if (sectionHeading) parts.push(sectionHeading.slice(0, 40));
        examTag = parts.join(" • ");
      }

      const refParts: string[] = [];
      if (bookSource === "bcs_digest") {
        refParts.push(lang === "bn" ? "বিসিএস প্রিলি ডাইজেস্ট" : "BCS Preli Digest");
      }
      if (detectedPageNumber) {
        refParts.push(
          lang === "bn" ? `পৃ. ${toBanglaDigits(detectedPageNumber)}` : `p.${detectedPageNumber}`
        );
      }
      if (sectionHeading) {
        refParts.push(sectionHeading.slice(0, 48));
      } else if (pageMatched?.title) {
        refParts.push(pageMatched.title.slice(0, 48));
      }
      const referenceSource =
        item.referenceSource?.trim() ||
        (refParts.length > 0 ? refParts.join(" • ") : examTag);

      const bookSolutionMd = item.bookSolutionMd?.trim() || null;
      const conceptText =
        item.concept?.trim() ||
        bookSolutionMd ||
        (lang === "bn"
          ? `সঠিক উত্তর (${correctOption}) ${opts[correctOption]} — বইয়ের মূল তথ্য থেকে যাচাইকৃত।`
          : `Correct answer is ${opts[correctOption]} based on the source page.`);
      const whyCorrectText =
        item.whyCorrect?.trim() ||
        bookSolutionMd ||
        (lang === "bn"
          ? `প্রদত্ত তথ্য অনুযায়ী "${opts[correctOption]}" সঠিক উত্তর।`
          : `"${opts[correctOption]}" directly matches the source fact.`);

      const explanation: McqExplanationDTO = {
        concept: conceptText,
        whyCorrect: whyCorrectText,
        whyOthersWrong: buildWhyOthersWrong(item.whyOthersWrong, correctOption, opts, lang),
        memoryHook: item.memoryHook?.trim() || "",
        sources: [],
        verificationMode: "book_ai",
        updatedAt: nowIso,
      };

      return {
        tempId: `draft-${idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        questionText: qText,
        options: opts,
        correctOption,
        language: lang,
        examTag,
        referenceSource,
        sectionHeading,
        bookSolutionMd,
        explanation,
        suggestedNodeId: targetNodeId,
        suggestedReason: reason,
        sourceType,
        yieldTier,
        matchedBy,
        visualHint:
          item.visualHint && VALID_VISUAL_TYPES.has(item.visualHint)
            ? item.visualHint
            : undefined,
      };
    });

  const tierRank: Record<McqYieldTier, number> = {
    must_know: 0,
    high_yield: 1,
    bonus: 2,
  };
  mcqs.sort((a, b) => tierRank[a.yieldTier] - tierRank[b.yieldTier]);

  return {
    mcqs,
    detectedPageType,
    detectedPageNumber,
    detectedSubjectHeader,
    pageMatchedNodeId: firstPageMatchedId,
  };
}

export async function explainMcqWithWebSearch(params: {
  userId: string;
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  selectedOption?: OptionKey | null;
  language: McqLanguage;
  topicBreadcrumb: string;
  bookSolutionMd?: string | null;
  model: GeminiModelId;
}): Promise<{
  explanation: McqExplanationDTO;
}> {
  const {
    userId,
    questionText,
    options,
    correctOption,
    selectedOption,
    language,
    topicBreadcrumb,
    bookSolutionMd,
    model,
  } = params;

  const wrongKeys = (["a", "b", "c", "d"] as OptionKey[]).filter(
    (k) => k !== correctOption
  );

  const langInstruction =
    language === "bn"
      ? "Write the explanation in clear, easy, natural Bangla (using standard English technical/literary terms where appropriate)."
      : "Write the explanation in crisp, clear English (add brief Bangla glosses only if helpful for Bangla literature/grammar terms).";

  const prompt = `You are an elite BCS Cadre & Bangladesh competitive exam mentor (BCS, NSI, Petrobangla AM ICT, DU/BUET MSc).
Use Google Search (or provided Wikipedia reference context) to verify facts and build a visual, high-retention "More Info & Deep Study" breakdown.
Remember: BCS questions are original and frequently come from the EXPLANATION, HISTORY, and WRONG OPTIONS of a topic!

Topic: ${topicBreadcrumb}
Question: ${questionText}
Options:
(a) ${options.a}
(b) ${options.b}
(c) ${options.c}
(d) ${options.d}
Correct Option: (${correctOption}) ${options[correctOption]}
${selectedOption && selectedOption !== correctOption ? `User Mistakenly Chose: (${selectedOption}) ${options[selectedOption]}` : ""}
${bookSolutionMd ? `Book Solution Note: ${bookSolutionMd}` : ""}

${langInstruction}

VISUALIZATION RULES (Dual Coding — CRITICAL):
1. MAP PRIORITY: If this question or its topic mentions ANY geographic place, country, capital, city, river, sea, strait, corridor, border, enclave, conflict zone, treaty city, or organization headquarters, ALWAYS set visual.type = "map"!
   - Pick the tightest matching region: "bangladesh" (if all pins are inside Bangladesh), "south_asia", "middle_east", "europe", or "world".
   - Provide 2 to 5 accurate real-world lat/lng pins (mark the main answer location role="primary", strategic straits/corridors role="chokepoint", neighboring/related places role="related") with short exam-useful notes.
   - Add "routes" connecting pins if it involves a corridor, strait, treaty alliance, border, or journey.
2. TIMELINE: If not primarily geographic and the topic is historical, political, constitutional, or treaty/event-based, set visual.type = "timeline" with 3-5 chronological events (set highlight=true on the event tested by this MCQ).
3. FLOW: If it is science, ICT, space/orbits, economics, or a step-by-step constitutional/legal mechanism, set visual.type = "flow" with 3-5 ordered steps.
4. COMPARE: If the MCQ tests easily confused entities (e.g., defense systems, treaties, literary works, organizations), set visual.type = "compare" with 2-3 columns and 3-4 rows.
5. NONE: Only set visual.type = "none" for pure grammar, spelling, vocabulary, or arithmetic where a graphic would be decorative clutter.

CONTENT RULES:
- "concept": 2-3 crisp, easy sentences explaining the core concept & story behind the question.
- "whyCorrect": 1-2 sentences explaining why (${correctOption}) is right.
- "whyOthersWrong": MANDATORY for ALL 3 of (${wrongKeys[0]}), (${wrongKeys[1]}), (${wrongKeys[2]}): explain BOTH why it is wrong here AND what that option actually refers to (so the student learns 4 exam facts from 1 MCQ).
- "deepHistoryBullets": 3-4 concise historical/background/context bullets.
- "bcsAngles": 2-3 high-yield extra facts ("যেখান থেকে নতুন বিসিএস প্রশ্ন আসতে পারে") closely tied to this topic.
- "memoryHook": 1 ultra-short recall trick or mnemonic.`;

  const res = await callGeminiFree({
    userId,
    model,
    action: "explain",
    useGoogleSearch: true,
    fallbackQuery: {
      text: `${questionText} ${options[correctOption]}`,
      language,
    },
    body: {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: EXPLAIN_RESPONSE_SCHEMA,
      },
    },
  });

  const parsed = parseJsonSafe<{
    concept?: string;
    whyCorrect?: string;
    whyOthersWrong?: Partial<Record<OptionKey, string>>;
    deepHistoryBullets?: string[];
    bcsAngles?: string[];
    visual?: unknown;
    memoryHook?: string;
  }>(res.text);

  const explanation: McqExplanationDTO = {
    concept: parsed.concept?.trim() || "Concept verified.",
    whyCorrect: parsed.whyCorrect?.trim() || `Option (${correctOption.toUpperCase()}) is correct.`,
    whyOthersWrong: buildWhyOthersWrong(parsed.whyOthersWrong, correctOption, options, language),
    deepHistoryBullets: Array.isArray(parsed.deepHistoryBullets)
      ? parsed.deepHistoryBullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 5)
      : [],
    bcsAngles: Array.isArray(parsed.bcsAngles)
      ? parsed.bcsAngles.map((b) => String(b).trim()).filter(Boolean).slice(0, 4)
      : [],
    visual: sanitizeMcqVisual(parsed.visual),
    memoryHook: parsed.memoryHook?.trim() || "",
    sources: res.sources,
    verificationMode: res.verificationMode,
    updatedAt: new Date().toISOString(),
  };

  return {
    explanation,
  };
}

export async function aiFixMcqTypo(params: {
  userId: string;
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  language: McqLanguage;
  topicBreadcrumb: string;
  bookSolutionMd?: string | null;
  sourceType?: McqSourceType;
  model: GeminiModelId;
}): Promise<{
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  changeNote: string;
}> {
  const {
    userId,
    questionText,
    options,
    correctOption,
    language,
    topicBreadcrumb,
    bookSolutionMd,
    sourceType,
    model,
  } = params;

  const prompt = `You are a meticulous proofreader and fact-checker for Bangladesh competitive exam MCQs.
Use Google Search (or provided Wikipedia context) to verify both the spelling/OCR typos (especially Bangla যুক্তবর্ণ / English spelling) AND whether the marked correct answer is actually factually right.

Topic: ${topicBreadcrumb}
Language: ${language}
Question: ${questionText}
Options:
(a) ${options.a}
(b) ${options.b}
(c) ${options.c}
(d) ${options.d}
Currently Marked Answer: (${correctOption})${
    bookSolutionMd
      ? `
Printed Book Fact / Source Reference: ${bookSolutionMd}`
      : ""
  }${
    sourceType === "ai_generated"
      ? `
NOTE: This MCQ was generated directly from the student's 2026 study book. Anchor factual verification to the Printed Book Fact above; only change "correctOption" if it contradicts the printed book fact or is clearly an error.`
      : ""
  }

Fix any OCR typos in the question or options, and fix "correctOption" ONLY if the currently marked answer is factually wrong. Do NOT rewrite a valid question unnecessarily.

Return ONLY valid JSON (no markdown fences):
{
  "questionText": "cleaned question text",
  "options": { "a": "...", "b": "...", "c": "...", "d": "..." },
  "correctOption": "a" | "b" | "c" | "d",
  "changeNote": "Short 1-sentence summary of what was fixed (or 'Verified: no errors found')"
}`;

  const res = await callGeminiFree({
    userId,
    model,
    action: "fix",
    useGoogleSearch: true,
    fallbackQuery: {
      text: `${questionText} ${options[correctOption]}`,
      language,
    },
    body: {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: AI_FIX_RESPONSE_SCHEMA,
      },
    },
  });

  const parsed = parseJsonSafe<{
    questionText?: string;
    options?: Partial<Record<OptionKey, string>>;
    correctOption?: string;
    changeNote?: string;
  }>(res.text);

  return {
    questionText: parsed.questionText?.trim() || questionText,
    options: {
      a: parsed.options?.a?.trim() || options.a,
      b: parsed.options?.b?.trim() || options.b,
      c: parsed.options?.c?.trim() || options.c,
      d: parsed.options?.d?.trim() || options.d,
    },
    correctOption: normalizeOptionKey(parsed.correctOption ?? correctOption),
    changeNote: parsed.changeNote?.trim() || "Verified and cleaned by Gemini.",
  };
}

const PARALLEL_UNIVERSE_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    coreReferenceSource: {
      type: "STRING",
      nullable: true,
      description: "Verified concise reference citation for the core question (e.g., exam year, article, or book chapter), or null.",
    },
    coreExplanation: EXPLAIN_RESPONSE_SCHEMA,
    parallelMcqs: {
      type: "ARRAY",
      description: "3 to 5 tightly related 'Parallel Universe' follow-up MCQs spinning off wrong options, dates, constitutional articles, treaties, or high-yield BCS/Govt job angles.",
      items: {
        type: "OBJECT",
        properties: {
          questionText: { type: "STRING" },
          options: {
            type: "OBJECT",
            properties: {
              a: { type: "STRING" },
              b: { type: "STRING" },
              c: { type: "STRING" },
              d: { type: "STRING" },
            },
            required: ["a", "b", "c", "d"],
          },
          correctOption: { type: "STRING", enum: ["a", "b", "c", "d"] },
          language: { type: "STRING", enum: ["en", "bn"] },
          examTag: {
            type: "STRING",
            nullable: true,
            description: "Real verified past BCS/Govt exam tag ONLY if 100% factually certain (e.g. '৩৫তম বিসিএস'), otherwise null. NEVER guess.",
          },
          referenceSource: {
            type: "STRING",
            description: "Proper reference (e.g. article/law/treaty/year/book topic).",
          },
          yieldTier: { type: "STRING", enum: ["must_know", "high_yield", "bonus"] },
          concept: {
            type: "STRING",
            description: "Easy, clear 2-3 sentence detailed explanation (বিস্তারিত সহজ ব্যাখ্যা).",
          },
          whyCorrect: {
            type: "STRING",
            description: "1-2 sentences explaining why the correct option is right.",
          },
          whyOthersWrong: {
            type: "OBJECT",
            description: "MANDATORY explanation for ALL 3 wrong options.",
            properties: {
              a: { type: "STRING", nullable: true },
              b: { type: "STRING", nullable: true },
              c: { type: "STRING", nullable: true },
              d: { type: "STRING", nullable: true },
            },
          },
          memoryHook: { type: "STRING", nullable: true },
        },
        required: [
          "questionText",
          "options",
          "correctOption",
          "language",
          "examTag",
          "referenceSource",
          "yieldTier",
          "concept",
          "whyCorrect",
          "whyOthersWrong",
        ],
      },
    },
  },
  required: ["coreReferenceSource", "coreExplanation", "parallelMcqs"],
};

export interface ParallelMcqDraft {
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  language: McqLanguage;
  examTag: string | null;
  referenceSource: string;
  yieldTier: McqYieldTier;
  explanation: McqExplanationDTO;
}

export async function generateParallelUniverseForMcq(params: {
  userId: string;
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  language: McqLanguage;
  topicBreadcrumb: string;
  bookSolutionMd?: string | null;
  referenceSource?: string | null;
  existingQuestions?: string[];
  model: GeminiModelId;
}): Promise<{
  coreExplanation: McqExplanationDTO;
  coreReferenceSource: string | null;
  parallelMcqs: ParallelMcqDraft[];
  verificationMode: VerificationMode;
}> {
  const {
    userId,
    questionText,
    options,
    correctOption,
    language,
    topicBreadcrumb,
    bookSolutionMd,
    referenceSource,
    existingQuestions = [],
    model,
  } = params;

  const wrongKeys = (["a", "b", "c", "d"] as OptionKey[]).filter(
    (k) => k !== correctOption
  );

  const langInstruction =
    language === "bn"
      ? "Write EVERYTHING in crisp, easy, natural Bangla (keep standard English/Bangla exam terms as used in BCS/Govt exams)."
      : "Write EVERYTHING in crisp, clear English.";

  const excludeBlock =
    existingQuestions.length > 0
      ? `\nDO NOT REPEAT any of these already-saved questions:\n${existingQuestions
          .slice(0, 35)
          .map((q, i) => `${i + 1}. ${q.slice(0, 140)}`)
          .join("\n")}`
      : "";

  const prompt = `You are building a "প্যারালাল ইউনিভার্স (Parallel Universe) Last-Hour Revision Bank" cluster for Bangladesh competitive exams (BCS, NSI, Petrobangla AM ICT, DU/BUET MSc).
Given ONE Core MCQ ("মূল প্রশ্ন"), do TWO things using Google Search (or provided Wikipedia reference context):

1. **Enrich Core Question ("coreExplanation" & "coreReferenceSource"):**
   - Easy, memorable 2-3 sentence "concept" + "whyCorrect".
   - Explain ALL 3 wrong options (${wrongKeys.join(", ")}) in "whyOthersWrong" (both why wrong here AND what each option actually refers to).
   - "deepHistoryBullets" (3-4 crisp facts), "bcsAngles" (2-3 follow-up angles), "visual" (map/timeline/flow/compare per Dual-Coding rules), and "memoryHook".

2. **Generate 4 Parallel Relevant Follow-up MCQs ("parallelMcqs": 3 to 5 MCQs, Q-১..Q-৫):**
   - Follow the exact "প্যারালাল ইউনিভার্স" strategy:
     * Spin off MCQs directly from the Core Question's **wrong options** (e.g., if Core asks about UNCAC and options have UNCLOS/UNCTAD/CEDAW, create parallel MCQs testing UNCLOS, UNCTAD, CEDAW, full forms, adoption/effective years, Bangladesh accession, HQ, or neighboring constitutional articles/treaties!).
     * Include high-frequency BCS / NSI / Govt job angles from the exact same micro-topic.
   - ANTI-FLAW RULES: NEVER use 'None of the above', 'All of the above', 'উপরের কোনোটিই নয়', or 'সবগুলোই সঠিক'. All 4 options must be distinct, plausible, and roughly parallel in length.
   - MANDATORY ON EVERY PARALLEL MCQ:
     * "referenceSource": Proper concise reference (e.g., "বাংলাদেশ সংবিধান অনুচ্ছেদ ২৭" or "UNODC • ২০০৩ সালে গৃহীত" or "${referenceSource || topicBreadcrumb}").
     * "examTag": Real past BCS/Govt exam tag ONLY if 100% certain (e.g., "৩৫তম বিসিএস"), else null.
     * "concept" & "whyCorrect": Easy, clear detailed ব্যাখ্যা.
     * "whyOthersWrong": Explain ALL 3 wrong options!

Core Topic: ${topicBreadcrumb}
Core Question: ${questionText}
Options:
(a) ${options.a}
(b) ${options.b}
(c) ${options.c}
(d) ${options.d}
Correct Option: (${correctOption}) ${options[correctOption]}
${bookSolutionMd ? `Book Source Fact: ${bookSolutionMd}` : ""}
${referenceSource ? `Existing Reference: ${referenceSource}` : ""}
${excludeBlock}

${langInstruction}`;

  const res = await callGeminiFree({
    userId,
    model,
    action: "explain",
    useGoogleSearch: true,
    fallbackQuery: {
      text: `${questionText} ${options[correctOption]}`,
      language,
    },
    body: {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: "application/json",
        responseSchema: PARALLEL_UNIVERSE_RESPONSE_SCHEMA,
      },
    },
  });

  const parsed = parseJsonSafe<{
    coreReferenceSource?: string | null;
    coreExplanation?: {
      concept?: string;
      whyCorrect?: string;
      whyOthersWrong?: Partial<Record<OptionKey, string>>;
      deepHistoryBullets?: string[];
      bcsAngles?: string[];
      visual?: unknown;
      memoryHook?: string;
    };
    parallelMcqs?: Array<{
      questionText?: string;
      options?: Partial<Record<OptionKey, string>>;
      correctOption?: string;
      language?: string;
      examTag?: string | null;
      referenceSource?: string | null;
      yieldTier?: string | null;
      concept?: string | null;
      whyCorrect?: string | null;
      whyOthersWrong?: Partial<Record<OptionKey, string>>;
      memoryHook?: string | null;
    }>;
  }>(res.text);

  const nowIso = new Date().toISOString();

  const coreExplanation: McqExplanationDTO = {
    concept: parsed.coreExplanation?.concept?.trim() || "Concept verified.",
    whyCorrect:
      parsed.coreExplanation?.whyCorrect?.trim() ||
      `Option (${correctOption.toUpperCase()}) is correct.`,
    whyOthersWrong: buildWhyOthersWrong(
      parsed.coreExplanation?.whyOthersWrong,
      correctOption,
      options,
      language
    ),
    deepHistoryBullets: Array.isArray(parsed.coreExplanation?.deepHistoryBullets)
      ? parsed.coreExplanation!.deepHistoryBullets
          .map((b) => String(b).trim())
          .filter(Boolean)
          .slice(0, 5)
      : [],
    bcsAngles: Array.isArray(parsed.coreExplanation?.bcsAngles)
      ? parsed.coreExplanation!.bcsAngles
          .map((b) => String(b).trim())
          .filter(Boolean)
          .slice(0, 4)
      : [],
    visual: sanitizeMcqVisual(parsed.coreExplanation?.visual),
    memoryHook: parsed.coreExplanation?.memoryHook?.trim() || "",
    sources: res.sources,
    verificationMode: res.verificationMode,
    updatedAt: nowIso,
  };

  const parallelMcqs: ParallelMcqDraft[] = (parsed.parallelMcqs ?? [])
    .filter((item) => {
      if (!item.questionText || item.questionText.trim().length <= 4) return false;
      const candidateOpts: Record<OptionKey, string> = {
        a: (item.options?.a ?? "").trim(),
        b: (item.options?.b ?? "").trim(),
        c: (item.options?.c ?? "").trim(),
        d: (item.options?.d ?? "").trim(),
      };
      return passesMcqQualityGate(candidateOpts, "ai_generated");
    })
    .slice(0, 5)
    .map((item) => {
      const qText = item.questionText!.trim();
      const opts: Record<OptionKey, string> = {
        a: (item.options?.a ?? "").trim(),
        b: (item.options?.b ?? "").trim(),
        c: (item.options?.c ?? "").trim(),
        d: (item.options?.d ?? "").trim(),
      };
      const pCorrect = normalizeOptionKey(item.correctOption);
      const pLang: McqLanguage =
        item.language === "bn" || item.language === "en"
          ? item.language
          : detectLanguage(`${qText} ${opts.a}`);
      const refStr =
        item.referenceSource?.trim() ||
        referenceSource ||
        topicBreadcrumb;

      return {
        questionText: qText,
        options: opts,
        correctOption: pCorrect,
        language: pLang,
        examTag: item.examTag?.trim() || null,
        referenceSource: refStr,
        yieldTier: normalizeYieldTier(item.yieldTier),
        explanation: {
          concept:
            item.concept?.trim() ||
            (pLang === "bn"
              ? `সঠিক উত্তর "${opts[pCorrect]}" — মূল প্রশ্নের প্রাসঙ্গিক তথ্য থেকে সংকলিত।`
              : `Correct answer is "${opts[pCorrect]}" from this topic's parallel exam cluster.`),
          whyCorrect:
            item.whyCorrect?.trim() ||
            (pLang === "bn"
              ? `তথ্যসূত্র (${refStr}) অনুযায়ী এটি সঠিক।`
              : `Verified right according to ${refStr}.`),
          whyOthersWrong: buildWhyOthersWrong(item.whyOthersWrong, pCorrect, opts, pLang),
          memoryHook: item.memoryHook?.trim() || "",
          sources: res.sources,
          verificationMode: res.verificationMode,
          updatedAt: nowIso,
        },
      };
    });

  return {
    coreExplanation,
    coreReferenceSource: parsed.coreReferenceSource?.trim() || null,
    parallelMcqs,
    verificationMode: res.verificationMode,
  };
}
