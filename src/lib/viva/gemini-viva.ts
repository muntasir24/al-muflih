import { db } from "@/db";
import { geminiApiUsageLogs } from "@/db/schema";
import type {
  VivaBoardScoresDTO,
  VivaBoardTurnDTO,
  VivaFluencyAiFeedbackDTO,
  VivaSettingsDTO,
} from "./types";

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

export function isVivaFreeAiConfigured(): boolean {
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

async function callGeminiViva(params: {
  userId: string;
  action: "explain" | "fix";
  body: Record<string, unknown>;
}): Promise<string> {
  const freeKey = resolveFreeKey();
  if (!freeKey) {
    throw new Error(
      "Gemini Free API key not configured. Add GEMINI_API_KEY_FREE in .env.local or use 0-API offline mode."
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

export async function auditFluencyTranscriptWithGemini(
  userId: string,
  input: {
    topic: string;
    transcript: string;
    drillType: string;
  }
): Promise<VivaFluencyAiFeedbackDTO> {
  const prompt = `I am a Bangladeshi BCS viva candidate running a ${input.drillType} speaking drill on: "${input.topic}".
Here is my raw spoken transcript:
"""
${input.transcript.slice(0, 3500)}
"""

Do NOT turn this into heavy literary prose. Return STRICT JSON only:
{
  "topGrammarSlips": ["Flag top 3 preposition, article (a/an/the), auxiliary/tense, or Banglish phrasing errors"],
  "fillerHabits": ["Flag repeated phrases or filler habits to replace with 1-sec pause"],
  "structuralCut": "1 structural detour to cut so the next round is tighter",
  "crisp45sVersion": "A crisp, polite 35-to-45-second spoken response in plain officer-grade English organized with First, Second, Finally",
  "toughFollowUps": ["Follow-up Q1", "Follow-up Q2", "Follow-up Q3"]
}`;

  const raw = await callGeminiViva({
    userId,
    action: "explain",
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<Partial<VivaFluencyAiFeedbackDTO>>(raw);
  return {
    topGrammarSlips: Array.isArray(parsed.topGrammarSlips)
      ? parsed.topGrammarSlips.slice(0, 4)
      : [],
    fillerHabits: Array.isArray(parsed.fillerHabits)
      ? parsed.fillerHabits.slice(0, 3)
      : [],
    structuralCut:
      parsed.structuralCut?.trim() ||
      "Trim background context and open directly with your thesis.",
    crisp45sVersion: parsed.crisp45sVersion?.trim() || "",
    toughFollowUps: Array.isArray(parsed.toughFollowUps)
      ? parsed.toughFollowUps.slice(0, 3)
      : [],
  };
}

export async function generateBoardQuestionWithGemini(
  userId: string,
  input: {
    settings: VivaSettingsDTO;
    cadreFocus: string;
    history: VivaBoardTurnDTO[];
  }
): Promise<{
  role: "Chairman" | "Joint Secretary" | "Subject Expert";
  question: string;
  previousCritique?: string;
}> {
  const nextRoleIndex = input.history.length % 3;
  const role: "Chairman" | "Joint Secretary" | "Subject Expert" =
    nextRoleIndex === 0
      ? "Chairman"
      : nextRoleIndex === 1
      ? "Joint Secretary"
      : "Subject Expert";

  const historyText = input.history
    .map(
      (h, idx) =>
        `Q${idx + 1} (${h.role}): ${h.question}\nCandidate: ${h.answer}`
    )
    .join("\n\n");

  const prompt = `Act as a formal 3-member BPSC BCS Viva Board conducting a 100-mark competency interview.
Candidate Profile:
- Major: ${input.settings.majorSubject}
- Top 3 Cadres: 1. ${input.settings.cadre1}, 2. ${input.settings.cadre2}, 3. ${input.settings.cadre3}
- Home District: ${input.settings.homeDistrict}, Upazila: ${input.settings.homeUpazila}
- Focus Cadre: ${input.cadreFocus}

Transcript so far:
${historyText || "(Opening question)"}

Now act as **${role}**:
- Chairman tests integrity, constitutional neutrality (15th Amendment Jul 2026 verdict, 1971/2024), and composure.
- Joint Secretary tests field administration, disaster response, service rules, and ethical dilemmas.
- Subject Expert tests ${input.settings.majorSubject} applied to public administration, LDC 2029 deferral, or diplomacy.
Give ZERO praise. Return STRICT JSON:
{
  "previousCritique": "${input.history.length > 0 ? "1-sentence strict critique of candidate's last answer (grammar, conciseness, or neutrality)" : ""}",
  "question": "ONE crisp, realistic viva question from ${role}"
}`;

  const raw = await callGeminiViva({
    userId,
    action: "explain",
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<{
    previousCritique?: string;
    question?: string;
  }>(raw);

  return {
    role,
    question:
      parsed.question?.trim() ||
      "How will you apply your academic training to solve practical governance challenges in Bangladesh?",
    previousCritique: parsed.previousCritique?.trim() || undefined,
  };
}

export async function gradeMockBoardWithGemini(
  userId: string,
  input: {
    cadreFocus: string;
    history: VivaBoardTurnDTO[];
  }
): Promise<VivaBoardScoresDTO> {
  const transcript = input.history
    .map((h, i) => `Q${i + 1} (${h.role}): ${h.question}\nA: ${h.answer}`)
    .join("\n\n");

  const prompt = `Grade this 100-mark BPSC BCS Viva Board transcript for ${input.cadreFocus}.
Transcript:
"""
${transcript.slice(0, 4500)}
"""

Return STRICT JSON only (each subscore 0–25, total100 = sum):
{
  "composure": 18,
  "conciseness": 17,
  "grammar": 17,
  "logic": 18,
  "total100": 70,
  "gapsToStudy": ["Gap 1", "Gap 2", "Gap 3"]
}`;

  const raw = await callGeminiViva({
    userId,
    action: "fix",
    body: {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    },
  });

  const parsed = parseJsonSafe<Partial<VivaBoardScoresDTO>>(raw);
  const clamp25 = (v: unknown) =>
    Math.min(25, Math.max(5, Math.round(Number(v) || 15)));
  const composure = clamp25(parsed.composure);
  const conciseness = clamp25(parsed.conciseness);
  const grammar = clamp25(parsed.grammar);
  const logic = clamp25(parsed.logic);

  return {
    composure,
    conciseness,
    grammar,
    logic,
    total100: composure + conciseness + grammar + logic,
    gapsToStudy: Array.isArray(parsed.gapsToStudy)
      ? parsed.gapsToStudy.slice(0, 4)
      : [],
  };
}
