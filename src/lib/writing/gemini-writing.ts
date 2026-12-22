import { db } from "@/db";
import { geminiApiUsageLogs } from "@/db/schema";
import type { WritingAiDwcfDTO } from "./types";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

function resolveFreeKey(): string {
  const freeKey = (
    process.env.GEMINI_API_KEY_FREE ??
    process.env.GEMINI_API_KEY ??
    ""
  ).trim();
  return freeKey.length > 10 && !freeKey.includes("PASTE_YOUR") ? freeKey : "";
}

export function isWritingFreeAiConfigured(): boolean {
  return resolveFreeKey().length > 0;
}

interface GeminiRawResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
  error?: { message?: string };
}

async function callGeminiWriting(params: {
  userId: string;
  action: "explain" | "fix";
  body: Record<string, unknown>;
}): Promise<string> {
  const freeKey = resolveFreeKey();
  if (!freeKey) {
    throw new Error(
      "Gemini Free API key not configured. Add GEMINI_API_KEY_FREE in .env.local or use 0-API manual DWCF mode."
    );
  }

  const url = `${GEMINI_API_BASE}/${encodeURIComponent(DEFAULT_MODEL)}:generateContent?key=${encodeURIComponent(freeKey)}`;

  let res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params.body),
  });

  if (!res.ok && (res.status === 429 || res.status === 503)) {
    await new Promise((r) => setTimeout(r, 2500));
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params.body),
    });
  }

  const data = (await res.json().catch(() => ({}))) as GeminiRawResponse;
  if (!res.ok) {
    throw new Error(data.error?.message ?? `Gemini error (${res.status})`);
  }

  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  try {
    await db.insert(geminiApiUsageLogs).values({
      userId: params.userId,
      monthKey: new Date().toISOString().slice(0, 7),
      keyTier: "free",
      model: DEFAULT_MODEL,
      action: params.action,
      inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
      outputTokens:
        (data.usageMetadata?.candidatesTokenCount ?? 0) +
        (data.usageMetadata?.thoughtsTokenCount ?? 0),
      searchGrounded: false,
      estimatedCostUsd: 0,
    });
  } catch {
    // Non-blocking telemetry
  }

  return text;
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
    throw new Error("Could not parse structured JSON from Gemini.");
  }
}

export async function runIndirectDwcfCoach(
  userId: string,
  input: {
    promptTitle: string;
    genre: string;
    draftText: string;
  }
): Promise<WritingAiDwcfDTO> {
  const prompt = `Act as a strict BCS Written English examiner applying Dynamic Written Corrective Feedback (DWCF).
Prompt: "${input.promptTitle}" (Genre: ${input.genre})

Candidate Draft:
"""
${input.draftText.slice(0, 4500)}
"""

CRITICAL PEDAGOGICAL RULES:
1. Do NOT rewrite the essay or give corrected sentences for rule-based grammar errors!
2. In "indirectFlags", flag sentences with rule-based errors using ONLY these indirect codes: ["SVA", "TNS", "FRAG", "WO", "ART", "SP_PUNC"] and provide a brief hint WITHOUT giving the fix.
3. In "directFixes", provide direct corrections ONLY for untreatable lexical, prepositional, or literal-Bangla calque errors using codes "PREP", "COL", or "LIT" with a 1-line contrastive explanation.
4. Score the draft out of 10 across Task Response, Coherence, Lexis, and Grammar.

Return STRICT JSON only:
{
  "indirectFlags": [
    { "sentence": "exact short quote from draft", "codes": ["SVA"], "hint": "check subject-verb agreement" }
  ],
  "directFixes": [
    { "original": "short phrase", "code": "COL", "fix": "upgraded academic phrase", "contrastiveNote": "1-line reason" }
  ],
  "scores": { "taskResponse": 7, "coherence": 7, "lexis": 6, "grammar": 7 },
  "summaryNote": "2-sentence examiner takeaway"
}`;

  const raw = await callGeminiWriting({
    userId,
    action: "explain",
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<Partial<WritingAiDwcfDTO>>(raw);
  const clampScore = (v: unknown) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 6;
    return Math.min(10, Math.max(1, Math.round(n)));
  };

  return {
    indirectFlags: Array.isArray(parsed.indirectFlags)
      ? parsed.indirectFlags
          .filter((f) => f && typeof f.sentence === "string")
          .slice(0, 12)
      : [],
    directFixes: Array.isArray(parsed.directFixes)
      ? parsed.directFixes
          .filter((d) => d && typeof d.original === "string")
          .slice(0, 10)
      : [],
    scores: {
      taskResponse: clampScore(parsed.scores?.taskResponse),
      coherence: clampScore(parsed.scores?.coherence),
      lexis: clampScore(parsed.scores?.lexis),
      grammar: clampScore(parsed.scores?.grammar),
    },
    summaryNote:
      typeof parsed.summaryNote === "string" && parsed.summaryNote.trim()
        ? parsed.summaryNote.trim()
        : "Focus on fixing the flagged rule-based errors yourself before reviewing model prose.",
  };
}

export async function generateModelReformulation(
  userId: string,
  input: {
    promptTitle: string;
    revisedText: string;
  }
): Promise<string> {
  const prompt = `You are a BCS Written English mentor (The Daily Star / Economist editorial register).
The candidate has ALREADY self-corrected their draft on: "${input.promptTitle}".
Provide:
1. A crisp, policy-grade editorial reformulation (matching the candidate's length, max 280 words).
2. At the bottom, list 4 high-value Bangla↔English contrastive collocation upgrades extracted from your reformulation.

Candidate's Self-Corrected Draft:
"""
${input.revisedText.slice(0, 3500)}
"""`;

  return callGeminiWriting({
    userId,
    action: "fix",
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.35 },
    },
  });
}

export async function evaluateTranslationWithGemini(
  userId: string,
  input: {
    mode: "b_to_e" | "e_to_b" | "back_translation";
    sourceText: string;
    userTranslation: string;
  }
): Promise<{
  score: number;
  literalCalques: string[];
  suggestedCollocations: string[];
  improvedVersion: string;
  promitoTip: string;
}> {
  const prompt = `You are a BCS Written Translation examiner (Bengali ↔ English contrastive linguistics).
Mode: ${input.mode}
Source Text:
"""
${input.sourceText.slice(0, 2000)}
"""
Candidate Translation:
"""
${input.userTranslation.slice(0, 2000)}
"""

Return STRICT JSON only:
{
  "score": 18,
  "literalCalques": ["list 1-3 literal Banglish or translationese traps spotted"],
  "suggestedCollocations": ["Bangla phrase → idiomatic English (or vice versa)"],
  "improvedVersion": "Clean, natural BCS exam-grade model translation",
  "promitoTip": "1 concise Bangla Academy Promito / syntactic tip"
}
Note: score is out of 25.`;

  const raw = await callGeminiWriting({
    userId,
    action: "explain",
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<{
    score?: number;
    literalCalques?: string[];
    suggestedCollocations?: string[];
    improvedVersion?: string;
    promitoTip?: string;
  }>(raw);

  return {
    score: Math.min(25, Math.max(1, Math.round(Number(parsed.score) || 16))),
    literalCalques: Array.isArray(parsed.literalCalques)
      ? parsed.literalCalques.slice(0, 5)
      : [],
    suggestedCollocations: Array.isArray(parsed.suggestedCollocations)
      ? parsed.suggestedCollocations.slice(0, 6)
      : [],
    improvedVersion: parsed.improvedVersion?.trim() || "",
    promitoTip:
      parsed.promitoTip?.trim() ||
      "Keep Cholito Bangla consistent and avoid literal clause mirroring.",
  };
}
