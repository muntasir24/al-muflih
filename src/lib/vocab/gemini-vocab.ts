import { db } from "@/db";
import { geminiApiUsageLogs } from "@/db/schema";
import { normalizeVocabTerm, type VocabCategory, type VocabContrastDTO } from "./types";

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

export function isVocabFreeAiConfigured(): boolean {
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

async function callGeminiVocab(params: {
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

export interface EnrichedVocabDraft {
  term: string;
  category: VocabCategory;
  partOfSpeech: string;
  themeCluster: string;
  contextSentence: string;
  clozeSentence: string;
  meaningBn: string;
  nuanceEn: string;
  collocations: string[];
  morphologyNote: string | null;
  rootKey: string | null;
  synonymGroupKey: string | null;
  contrast: VocabContrastDTO | null;
  examTag?: string | null;
}

const VALID_CATEGORIES = new Set<VocabCategory>([
  "word",
  "preposition",
  "idiom",
  "spelling",
  "one_word",
  "group_verb",
  "analogy",
]);

function normalizeCategory(raw: string | undefined): VocabCategory {
  const c = (raw ?? "").trim().toLowerCase() as VocabCategory;
  return VALID_CATEGORIES.has(c) ? c : "word";
}

function buildCloze(sentence: string, term: string): string {
  if (sentence.includes("{{c1::")) return sentence;
  const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b(${escaped})\\b`, "i");
  if (re.test(sentence)) {
    return sentence.replace(re, "{{c1::$1}}");
  }
  return `${sentence} [{{c1::${term.trim()}}}]`;
}

export async function enrichVocabTermsWithGemini(
  userId: string,
  items: Array<{ term: string; meaningBn?: string; category?: VocabCategory }>
): Promise<EnrichedVocabDraft[]> {
  if (items.length === 0) return [];

  const listText = items
    .slice(0, 15)
    .map(
      (it, i) =>
        `${i + 1}. "${it.term}"${it.meaningBn ? ` (Hint: ${it.meaningBn})` : ""}${it.category ? ` [${it.category}]` : ""}`
    )
    .join("\n");

  const prompt = `You are a BCS Preliminary & 200-mark Written English linguistics mentor.
For each English vocabulary item (word, preposition, idiom, spelling trap, group verb, or one-word substitution), build ONE atomic, exam-ready spaced-repetition flashcard:
1. "contextSentence": Natural, formal Bangladesh/BCS-relevant sentence (economy, governance, climate, diplomacy, judiciary, or education).
2. "clozeSentence": Same sentence replacing ONLY the target term with {{c1::exact_term}}.
3. "meaningBn": Crisp, natural Bangla meaning.
4. "nuanceEn": 1 short sentence on usage register / trap (e.g., preposition rule or spelling trap).
5. "collocations": 2–3 natural verb-noun or adj-noun collocations.
6. "morphologyNote": ONLY if etymologically true (Greek/Latin root/affixes — NEVER invent false etymologies like 'un-' in 'uncle'). Otherwise null.
7. "synonymGroupKey": Canonical lowercase snake_case semantic tag (e.g. "reduce_severity", "stingy_frugal") for anti-interference spacing.
8. "contrast": { "synonyms": [2-3], "antonyms": [1-2], "synformWarning": "optional look-alike trap" }.

ITEMS:
${listText}

Return ONLY valid JSON:
{
  "cards": [
    {
      "term": "...",
      "category": "word|preposition|idiom|spelling|one_word|group_verb|analogy",
      "partOfSpeech": "v.|n.|adj.|adv.|prep. phrase|idiom|phrasal v.",
      "themeCluster": "Governance & Policy|Economy & Trade|Climate & Policy|Diplomacy & Governance|Judiciary & Rights|Science & Tech|Literature & Rhetoric",
      "contextSentence": "...",
      "clozeSentence": "... {{c1::...}} ...",
      "meaningBn": "...",
      "nuanceEn": "...",
      "collocations": ["...", "..."],
      "morphologyNote": null,
      "rootKey": null,
      "synonymGroupKey": "...",
      "contrast": { "synonyms": ["..."], "antonyms": ["..."], "synformWarning": "..." }
    }
  ]
}`;

  const rawText = await callGeminiVocab({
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

  const parsed = parseJsonSafe<{
    cards?: Array<Partial<EnrichedVocabDraft>>;
  }>(rawText);

  const byNorm = new Map(
    (parsed.cards ?? [])
      .filter((c) => typeof c.term === "string" && c.term.trim().length > 0)
      .map((c) => [normalizeVocabTerm(c.term!), c])
  );

  return items.slice(0, 15).map((orig) => {
    const hit = byNorm.get(normalizeVocabTerm(orig.term));
    const term = hit?.term?.trim() || orig.term.trim();
    const contextSentence =
      hit?.contextSentence?.trim() ||
      `Effective administration requires careful use of ${term}.`;
    return {
      term,
      category: normalizeCategory(hit?.category ?? orig.category),
      partOfSpeech: hit?.partOfSpeech?.trim() || "n.",
      themeCluster: hit?.themeCluster?.trim() || "Governance & Policy",
      contextSentence,
      clozeSentence: buildCloze(
        hit?.clozeSentence?.trim() || contextSentence,
        term
      ),
      meaningBn: hit?.meaningBn?.trim() || orig.meaningBn?.trim() || "অর্থ যোগ করুন",
      nuanceEn:
        hit?.nuanceEn?.trim() ||
        "Practice active recall in context before reviewing synonyms.",
      collocations: Array.isArray(hit?.collocations)
        ? hit!.collocations.map(String).filter(Boolean).slice(0, 4)
        : [],
      morphologyNote: hit?.morphologyNote?.trim() || null,
      rootKey: hit?.rootKey?.trim() || null,
      synonymGroupKey: hit?.synonymGroupKey?.trim() || null,
      contrast: hit?.contrast
        ? {
            synonyms: Array.isArray(hit.contrast.synonyms)
              ? hit.contrast.synonyms.map(String).filter(Boolean).slice(0, 4)
              : [],
            antonyms: Array.isArray(hit.contrast.antonyms)
              ? hit.contrast.antonyms.map(String).filter(Boolean).slice(0, 3)
              : [],
            synformWarning: hit.contrast.synformWarning?.trim() || undefined,
          }
        : null,
    };
  });
}

export async function extractVocabFromBookImages(
  userId: string,
  images: Array<{ mimeType: string; base64Data: string }>
): Promise<EnrichedVocabDraft[]> {
  if (images.length === 0) return [];

  const prompt = `Extract high-yield BCS English vocabulary items (words, appropriate prepositions, idioms & phrases, spelling traps, group verbs, or one-word substitutions) from these book / digest / editorial page photos.
Extract up to 20 of the best exam-worthy items (skip trivial words like 'go', 'good', 'book').
For each item, build a complete Gold-Standard card with "contextSentence", "clozeSentence" ({{c1::term}}), "meaningBn", "nuanceEn", "collocations", "examTag" (if printed), verified "morphologyNote" (or null), "synonymGroupKey", and "contrast".

Return ONLY valid JSON:
{
  "cards": [
    {
      "term": "...",
      "category": "word|preposition|idiom|spelling|one_word|group_verb|analogy",
      "partOfSpeech": "...",
      "themeCluster": "...",
      "examTag": null,
      "contextSentence": "...",
      "clozeSentence": "... {{c1::...}} ...",
      "meaningBn": "...",
      "nuanceEn": "...",
      "collocations": ["..."],
      "morphologyNote": null,
      "rootKey": null,
      "synonymGroupKey": "...",
      "contrast": { "synonyms": ["..."], "antonyms": ["..."], "synformWarning": "..." }
    }
  ]
}`;

  const rawText = await callGeminiVocab({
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

  const parsed = parseJsonSafe<{ cards?: Array<Partial<EnrichedVocabDraft>> }>(
    rawText
  );

  return (parsed.cards ?? [])
    .filter((c) => typeof c.term === "string" && c.term.trim().length > 0)
    .slice(0, 25)
    .map((c) => {
      const term = c.term!.trim();
      const contextSentence =
        c.contextSentence?.trim() || `Study ${term} in a formal BCS context.`;
      return {
        term,
        category: normalizeCategory(c.category),
        partOfSpeech: c.partOfSpeech?.trim() || "n.",
        themeCluster: c.themeCluster?.trim() || "Governance & Policy",
        examTag: c.examTag?.trim() || "BCS Digest Scan",
        contextSentence,
        clozeSentence: buildCloze(c.clozeSentence?.trim() || contextSentence, term),
        meaningBn: c.meaningBn?.trim() || "অর্থ যাচাই করুন",
        nuanceEn: c.nuanceEn?.trim() || "Verified from book page.",
        collocations: Array.isArray(c.collocations)
          ? c.collocations.map(String).filter(Boolean).slice(0, 4)
          : [],
        morphologyNote: c.morphologyNote?.trim() || null,
        rootKey: c.rootKey?.trim() || null,
        synonymGroupKey: c.synonymGroupKey?.trim() || null,
        contrast: c.contrast
          ? {
              synonyms: Array.isArray(c.contrast.synonyms)
                ? c.contrast.synonyms.map(String).filter(Boolean).slice(0, 4)
                : [],
              antonyms: Array.isArray(c.contrast.antonyms)
                ? c.contrast.antonyms.map(String).filter(Boolean).slice(0, 3)
                : [],
              synformWarning: c.contrast.synformWarning?.trim() || undefined,
            }
          : null,
      };
    });
}

export async function evaluateWrittenVocabOutput(
  userId: string,
  params: {
    drillType: string;
    promptText: string;
    targetTerms: string[];
    userText: string;
  }
): Promise<{
  score: number;
  tips: string[];
  modelRewrite: string;
}> {
  const prompt = `You are a strict 200-mark BCS Written English examiner.
Evaluate the student's response for: (1) collocation naturalness, (2) appropriate prepositions, (3) formal academic register, and (4) natural deployment of the target vocabulary (${params.targetTerms.join(", ")}).

Drill Type: ${params.drillType}
Prompt: ${params.promptText}
Student Response:
${params.userText}

Return ONLY valid JSON:
{
  "score": 8,
  "tips": ["Surgical fix 1...", "Surgical fix 2...", "Collocation tip 3..."],
  "modelRewrite": "Clean 200-mark BCS Written standard version naturally using the target words."
}`;

  const rawText = await callGeminiVocab({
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
    modelRewrite?: string;
  }>(rawText);

  return {
    score: Math.min(10, Math.max(1, Math.round(Number(parsed.score) || 7))),
    tips: Array.isArray(parsed.tips)
      ? parsed.tips.map(String).filter(Boolean).slice(0, 4)
      : ["Focus on natural verb-noun collocations and concise formal register."],
    modelRewrite: parsed.modelRewrite?.trim() || params.userText,
  };
}
