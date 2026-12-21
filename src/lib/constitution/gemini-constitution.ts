import { db } from "@/db";
import { geminiApiUsageLogs } from "@/db/schema";
import type { ConstitutionTemplateType } from "./types";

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

export function isConstitutionFreeAiConfigured(): boolean {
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

async function callGeminiConstitution(params: {
  userId: string;
  action: "extract" | "explain";
  body: Record<string, unknown>;
}): Promise<string> {
  const freeKey = resolveFreeKey();
  if (!freeKey) {
    throw new Error(
      "Gemini Free API key not configured. Add GEMINI_API_KEY_FREE in .env.local or use 0-API manual mode."
    );
  }

  const url = `${GEMINI_API_BASE}/${encodeURIComponent(DEFAULT_MODEL)}:generateContent?key=${encodeURIComponent(freeKey)}`;

  let res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params.body),
  });

  if (!res.ok && (res.status === 429 || res.status === 503)) {
    await new Promise((r) => setTimeout(r, 3000));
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

export interface EnrichedConstitutionDraft {
  articleRef: string;
  targetExact: string;
  templateType: ConstitutionTemplateType;
  blockNumber: 1 | 2 | 3 | 4;
  partLabel: string;
  sliceKey: string;
  frontPrompt: string;
  backAnswer: string;
  memoryHook: string | null;
  examTag: string | null;
}

function clampBlock(n: unknown): 1 | 2 | 3 | 4 {
  const num = Number(n);
  if (num === 1 || num === 2 || num === 3 || num === 4) return num;
  return 1;
}

function normalizeTemplate(raw: unknown): ConstitutionTemplateType {
  if (raw === "cloze" || raw === "scenario") return raw;
  return "bidirectional";
}

export async function enrichConstitutionSingleWithGemini(
  userId: string,
  input: {
    articleRef: string;
    noteHint?: string;
    sliceKey?: string;
  }
): Promise<EnrichedConstitutionDraft> {
  const prompt = `You are a Bangladesh BCS Preliminary & Written (Code 005) Constitutional Law mentor.
Create ONE atomic, high-yield bilingual (Bangla + English) FSRS flashcard for:
Reference: "${input.articleRef}"
Hint: "${input.noteHint || "BCS Preli & Written high-yield rule"}"

Important Dec 2026 context if applicable:
- 16th Amendment struck down (AD Oct 2024 → Supreme Judicial Council under Art. 96 stands).
- 15th Amendment partly void (HCD Dec 2024 / AD Jul 2026 → Art. 7A, 7B, 44(2), Caretaker abolition, Art. 142 referendum repeal struck down).
- 13th Amendment Caretaker (Ch. IIA 58B–58E) revived prospectively (AD Nov 2025).

Return ONLY valid JSON:
{
  "articleRef": "${input.articleRef}",
  "targetExact": "exact number/token e.g. 77 or 141A",
  "templateType": "bidirectional",
  "blockNumber": 1,
  "partLabel": "Part V — The Legislature",
  "frontPrompt": "Bangla/English active recall question...",
  "backAnswer": "Exact article + concise rule...",
  "memoryHook": "Short mnemonic or trap warning, or null",
  "examTag": "e.g. 46th BCS or null"
}`;

  const raw = await callGeminiConstitution({
    userId,
    action: "extract",
    body: {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<Partial<EnrichedConstitutionDraft>>(raw);
  return {
    articleRef: parsed.articleRef?.trim() || input.articleRef,
    targetExact: parsed.targetExact?.trim() || input.articleRef,
    templateType: normalizeTemplate(parsed.templateType),
    blockNumber: clampBlock(parsed.blockNumber),
    partLabel: parsed.partLabel?.trim() || "Bangladesh Constitution",
    sliceKey: input.sliceKey || "S09",
    frontPrompt:
      parsed.frontPrompt?.trim() ||
      `${input.articleRef} — সংবিধানের মূল বিধান কী?`,
    backAnswer:
      parsed.backAnswer?.trim() ||
      input.noteHint?.trim() ||
      `${input.articleRef} rule`,
    memoryHook: parsed.memoryHook?.trim() || null,
    examTag: parsed.examTag?.trim() || null,
  };
}

export async function extractConstitutionFromBookImages(
  userId: string,
  images: Array<{ mimeType: string; base64Data: string }>
): Promise<EnrichedConstitutionDraft[]> {
  if (images.length === 0) return [];

  const prompt = `Extract up to 20 high-yield BCS Constitution flashcards from these "বিসিএস প্রিলি ডাইজেস্ট" (pp. 443–469) or Bangladesh Constitution book pages.
Focus on exact Article numbers, Schedules, Amendments, Age/Tenure limits, and Past BCS questions.
Return ONLY valid JSON:
{
  "cards": [
    {
      "articleRef": "Art. 77",
      "targetExact": "77",
      "templateType": "bidirectional|cloze|scenario",
      "blockNumber": 2,
      "partLabel": "Part V — The Legislature",
      "sliceKey": "S07",
      "frontPrompt": "Bangla/English recall prompt...",
      "backAnswer": "Exact Bangla/English answer...",
      "memoryHook": "Optional trap note or null",
      "examTag": "e.g. 44th BCS or null"
    }
  ]
}`;

  const raw = await callGeminiConstitution({
    userId,
    action: "extract",
    body: {
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            ...images.map((img) => ({
              inlineData: {
                mimeType: img.mimeType || "image/jpeg",
                data: img.base64Data,
              },
            })),
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<{
    cards?: Array<Partial<EnrichedConstitutionDraft>>;
  }>(raw);

  return (parsed.cards ?? [])
    .filter(
      (c) =>
        typeof c.frontPrompt === "string" &&
        c.frontPrompt.trim().length > 0 &&
        typeof c.backAnswer === "string" &&
        c.backAnswer.trim().length > 0
    )
    .slice(0, 20)
    .map((c) => ({
      articleRef: c.articleRef?.trim() || "Digest Scan",
      targetExact: c.targetExact?.trim() || c.articleRef?.trim() || "Art",
      templateType: normalizeTemplate(c.templateType),
      blockNumber: clampBlock(c.blockNumber),
      partLabel: c.partLabel?.trim() || "BCS Preli Digest (Constitution)",
      sliceKey: c.sliceKey?.trim() || "S09",
      frontPrompt: c.frontPrompt!.trim(),
      backAnswer: c.backAnswer!.trim(),
      memoryHook: c.memoryHook?.trim() || null,
      examTag: c.examTag?.trim() || "Digest Scan",
    }));
}

export async function evaluateConstitutionWrittenOutput(
  userId: string,
  params: {
    themeTitle: string;
    promptText: string;
    targetArticles: string[];
    userText: string;
  }
): Promise<{
  score: number;
  tips: string[];
  modelParagraph: string;
}> {
  const prompt = `You are a strict 200-mark BCS Written Bangladesh Affairs (Code 005) examiner.
Evaluate the candidate's analytical answer for:
1. Exact constitutional Article citations (and whether 2024–2026 Supreme Court verdicts on Arts. 7A/7B/44(2)/58B–58E/96/116/142 vs pending 18th Amendment Bill are accurately distinguished).
2. Analytical "Why?" causal chain linking Preli facts to governance/judicial principles.
3. Concise, cadre-scoring Written structure.

Theme: ${params.themeTitle}
Prompt: ${params.promptText}
Expected Citations: ${params.targetArticles.join(", ")}
Candidate Answer:
${params.userText}

Return ONLY valid JSON:
{
  "score": 8,
  "tips": ["Surgical fix 1...", "Surgical fix 2...", "Citation/2026-status tip 3..."],
  "modelParagraph": "High-scoring 200-mark Written analytical paragraph citing exact Articles & landmark cases."
}`;

  const raw = await callGeminiConstitution({
    userId,
    action: "explain",
    body: {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<{
    score?: number;
    tips?: string[];
    modelParagraph?: string;
  }>(raw);

  return {
    score: Math.min(10, Math.max(1, Math.round(Number(parsed.score) || 7))),
    tips: Array.isArray(parsed.tips)
      ? parsed.tips.map(String).filter(Boolean).slice(0, 4)
      : [
          "Highlight exact Article numbers in blue ink and link them to Supreme Court precedent.",
        ],
    modelParagraph: parsed.modelParagraph?.trim() || params.userText,
  };
}
