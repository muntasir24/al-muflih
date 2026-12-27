import { z } from "zod";
import {
  BCS_VOCAB_TAGS,
  type CorpusTier,
  type KhataNoteInput,
  type ReceptiveMode,
  type VocabTier,
} from "./types";

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
] as const;

const ALLOWED_TAGS = new Set<string>(BCS_VOCAB_TAGS);

export interface WordEnrichRequestItem {
  word: string;
  preferredTier?: "auto" | VocabTier;
  preferredReceptiveMode?: "auto" | ReceptiveMode;
}

const geminiItemSchema = z.object({
  headword: z.string().trim().min(1).max(120),
  tier: z.enum(["active", "receptive"]).default("active"),
  receptiveMode: z
    .enum(["context", "spelling_type", "preposition_cloze"])
    .default("context"),
  corpusTier: z
    .enum(["ngsl", "awl_nawl", "editorial_idiom", "bcs_pyq"])
    .default("ngsl"),
  partOfSpeech: z.string().trim().max(24).default("v."),
  isUncountable: z.boolean().default(false),
  banglaMeaning: z.string().trim().min(1).max(240),
  englishMeaning: z.string().trim().max(300).optional().default(""),
  contextSentence: z.string().trim().min(2).max(500),
  collocations: z.array(z.string().trim().max(100)).max(8).default([]),
  collocationPromptBn: z.string().trim().max(200).optional().default(""),
  wordFamily: z
    .object({
      noun: z.string().trim().max(80).optional().default(""),
      verb: z.string().trim().max(80).optional().default(""),
      adj: z.string().trim().max(80).optional().default(""),
      adv: z.string().trim().max(80).optional().default(""),
    })
    .optional(),
  mentalSceneBd: z.string().trim().max(260).optional().default(""),
  khataNote: z.string().trim().max(400).optional().default(""),
  anchorSynonym: z.string().trim().max(120).optional().default(""),
  anchorAntonym: z.string().trim().max(120).optional().default(""),
  tags: z.array(z.string().trim().max(40)).max(10).default([]),
});

const geminiResponseSchema = z.array(geminiItemSchema);

const GEMINI_RESPONSE_JSON_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      headword: { type: "STRING" },
      tier: { type: "STRING", enum: ["active", "receptive"] },
      receptiveMode: {
        type: "STRING",
        enum: ["context", "spelling_type", "preposition_cloze"],
      },
      corpusTier: {
        type: "STRING",
        enum: ["ngsl", "awl_nawl", "editorial_idiom", "bcs_pyq"],
      },
      partOfSpeech: { type: "STRING" },
      isUncountable: { type: "BOOLEAN" },
      banglaMeaning: { type: "STRING" },
      englishMeaning: { type: "STRING" },
      contextSentence: { type: "STRING" },
      collocations: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
      collocationPromptBn: { type: "STRING" },
      wordFamily: {
        type: "OBJECT",
        properties: {
          noun: { type: "STRING" },
          verb: { type: "STRING" },
          adj: { type: "STRING" },
          adv: { type: "STRING" },
        },
      },
      mentalSceneBd: { type: "STRING" },
      khataNote: { type: "STRING" },
      anchorSynonym: { type: "STRING" },
      anchorAntonym: { type: "STRING" },
      tags: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
    },
    required: [
      "headword",
      "tier",
      "receptiveMode",
      "corpusTier",
      "partOfSpeech",
      "isUncountable",
      "banglaMeaning",
      "englishMeaning",
      "contextSentence",
      "collocations",
      "tags",
    ],
  },
};

export function getGeminiApiKey(): string | null {
  const raw =
    process.env.GEMINI_API_KEY_FREE?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    "";
  if (!raw || raw.includes("PASTE_YOUR")) return null;
  return raw;
}

const BCS_PEDAGOGY_SYSTEM_PROMPT = `You are a rigorous English & SLA coach for a Bangladeshi 53rd BCS candidate preparing for Preliminary (30 English + 15 Mental Ability), Compulsory Written English (200 marks: comprehension, 100-word summary, essay, B<->E translation, sentence-making, Noun/Verb/Adj grids), and 100-mark Viva Voce.

Generate rich, accurate FSRS-6 vocabulary card data in JSON for each requested word/idiom/phrase following these exact rules:
1. banglaMeaning: Crisp, natural Cambridge English-Bengali core meaning (2-6 Bangla words, e.g. "প্রশমিত করা / তীব্রতা কমানো").
2. englishMeaning: Concise learner definition under 18 words.
3. partOfSpeech: Strictly one of "v.", "n.", "adj.", "adv.", "phr.v.", "idiom".
4. isUncountable: true ONLY for uncountable English nouns Bangladeshi learners often miscount (e.g. information, furniture, advice, equipment, luggage, research, news). Otherwise false.
5. tier:
   - "active" (Tier A: 2 cards) for high-utility NGSL, Coxhead AWL/NAWL, or Daily Star editorial words needed in BCS essays, translations, and Viva speaking (e.g. mitigate, allocate, pervasive, empower, thrive).
   - "receptive" (Tier B: 1 card) for rare BCS Preliminary words (e.g. crepuscular, dilettante), idioms (e.g. smell a rat), spelling traps (e.g. reminiscence, Gazette), or appropriate prepositions (e.g. comply with).
   - If the user provided preferredTier ("active" or "receptive"), STRICTLY honor it.
6. receptiveMode:
   - "spelling_type" if it is a classic BCS spelling trap (reminiscence, occasion, committee, Gazette, maintenance, bureaucracy).
   - "preposition_cloze" if it is a verb/adjective + fixed preposition phrase (comply with, abstain from, adept at).
   - Otherwise "context".
   - If the user provided preferredReceptiveMode (not "auto"), STRICTLY honor it.
7. corpusTier: Choose best fit from "ngsl", "awl_nawl", "editorial_idiom", "bcs_pyq".
8. collocations: 2-3 natural OZDIC-style collocations containing the target word (e.g. ["mitigate risks", "mitigate the impact of"]).
9. collocationPromptBn: For active words, a Bangla -> blanked partner prompt (e.g. "ঝুঁকি কমানো → ______ risks"). Empty string if not applicable.
10. contextSentence: 1 concrete, meaning-revealing sentence anchored in Bangladesh governance, banking, economy, climate, education, or real daily life. MUST contain the exact target word/idiom naturally. NEVER write vague filler like "The weather is inclement."
11. wordFamily: { noun, verb, adj, adv } — fill ONLY real English forms (use "" for forms that do not exist).
12. mentalSceneBd: 1 short vivid Bangladesh-specific mental image for Paivio Dual Coding (e.g. "Dhaka WASA pumps easing monsoon waterlogging").
13. khataNote: 1 crisp study tip (root cue, spelling trick, or Bangla L1 trap warning such as "Never say discuss about").
14. anchorSynonym & anchorAntonym:
   - anchorSynonym: Start with 1 simple, already-familiar anchor synonym followed by 1-2 high-yield BCS exam synonyms (e.g. "reduce, alleviate, ease"). Use "" only if none exist (e.g. idiomatic phrases without a single-word synonym).
   - anchorAntonym: Provide 1-2 clear, BCS Written-ready antonyms suitable for making antonym sentences (e.g. "exacerbate, aggravate"). Use "" if none exist.
15. tags: 1-3 tags chosen ONLY from ["#NGSL", "#AWL", "#WPME_Roots", "#BCS_PYQ", "#Idioms", "#Spelling", "#DailyStar"].`;

async function callGeminiStructuredJson(
  parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  >
): Promise<{ items: z.infer<typeof geminiResponseSchema>; modelUsed: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY_FREE is not configured in your environment variables."
    );
  }

  let lastErr = "Gemini request failed.";

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18_000);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: BCS_PEDAGOGY_SYSTEM_PROMPT }],
            },
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: "application/json",
              responseSchema: GEMINI_RESPONSE_JSON_SCHEMA,
            },
          }),
          signal: controller.signal,
          cache: "no-store",
        }
      );

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        lastErr = `Gemini (${model}) HTTP ${res.status}: ${errBody.slice(0, 220)}`;
        if (res.status === 404 || res.status === 429 || res.status >= 500) {
          continue;
        }
        throw new Error(lastErr);
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!rawText) {
        lastErr = `Gemini (${model}) returned an empty response.`;
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();

      const parsedJson: unknown = JSON.parse(cleaned);
      const validated = geminiResponseSchema.safeParse(parsedJson);
      if (!validated.success) {
        lastErr = `Gemini (${model}) returned invalid JSON structure.`;
        continue;
      }

      return { items: validated.data, modelUsed: model };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(lastErr);
}

function toKhataNoteInput(
  raw: z.infer<typeof geminiItemSchema>,
  override?: WordEnrichRequestItem
): KhataNoteInput {
  const tier: VocabTier =
    override?.preferredTier && override.preferredTier !== "auto"
      ? override.preferredTier
      : raw.tier;

  const receptiveMode: ReceptiveMode =
    override?.preferredReceptiveMode &&
    override.preferredReceptiveMode !== "auto"
      ? override.preferredReceptiveMode
      : raw.receptiveMode;

  const cleanTags = raw.tags.filter((t) => ALLOWED_TAGS.has(t));
  if (cleanTags.length === 0) {
    cleanTags.push(tier === "active" ? "#NGSL" : "#BCS_PYQ");
  }

  const wf = raw.wordFamily;
  const wordFamily = {
    noun: wf?.noun?.trim() || undefined,
    verb: wf?.verb?.trim() || undefined,
    adj: wf?.adj?.trim() || undefined,
    adv: wf?.adv?.trim() || undefined,
  };

  return {
    headword: raw.headword.trim(),
    tier,
    receptiveMode: tier === "receptive" ? receptiveMode : "context",
    corpusTier: raw.corpusTier as CorpusTier,
    partOfSpeech: raw.partOfSpeech.trim() || "v.",
    isUncountable: raw.isUncountable,
    banglaMeaning: raw.banglaMeaning.trim(),
    englishMeaning: raw.englishMeaning?.trim() || undefined,
    contextSentence: raw.contextSentence.trim(),
    collocations: raw.collocations.filter((c) => c.trim().length > 0).slice(0, 4),
    collocationPromptBn: raw.collocationPromptBn?.trim() || undefined,
    wordFamily,
    mentalSceneBd: raw.mentalSceneBd?.trim() || undefined,
    khataNote: raw.khataNote?.trim() || undefined,
    anchorSynonym: raw.anchorSynonym?.trim() || undefined,
    anchorAntonym: raw.anchorAntonym?.trim() || undefined,
    tags: cleanTags.slice(0, 4),
  };
}

export async function enrichVocabWordsWithGemini(
  items: WordEnrichRequestItem[]
): Promise<{ notes: KhataNoteInput[]; modelUsed: string }> {
  const limited = items.slice(0, 20);
  const promptLines = limited.map((item, idx) => {
    const hints: string[] = [];
    if (item.preferredTier && item.preferredTier !== "auto") {
      hints.push(`preferredTier=${item.preferredTier}`);
    }
    if (
      item.preferredReceptiveMode &&
      item.preferredReceptiveMode !== "auto"
    ) {
      hints.push(`preferredReceptiveMode=${item.preferredReceptiveMode}`);
    }
    return `${idx + 1}. "${item.word.trim()}"${
      hints.length ? ` (${hints.join(", ")})` : ""
    }`;
  });

  const { items: rawItems, modelUsed } = await callGeminiStructuredJson([
    {
      text: `Generate complete 53rd BCS FSRS-6 vocabulary entries (in the exact same order) for these ${limited.length} English words/idioms:\n\n${promptLines.join(
        "\n"
      )}`,
    },
  ]);

  const notes = rawItems.map((raw, idx) => {
    const matchingOverride =
      limited.find(
        (req) =>
          req.word.trim().toLowerCase() === raw.headword.trim().toLowerCase()
      ) ?? limited[idx];
    return toKhataNoteInput(raw, matchingOverride);
  });

  return { notes, modelUsed };
}

export async function extractAndEnrichKhataImageWithGemini(params: {
  base64Data: string;
  mimeType: string;
}): Promise<{ notes: KhataNoteInput[]; modelUsed: string }> {
  const { items: rawItems, modelUsed } = await callGeminiStructuredJson([
    {
      inlineData: {
        mimeType: params.mimeType,
        data: params.base64Data,
      },
    },
    {
      text: "Read this Note Khata image carefully. Extract up to 15 English vocabulary words, idioms, or phrases written on the page (respecting any handwritten Bangla meanings or example notes visible), and generate complete 53rd BCS FSRS-6 vocabulary entries for each extracted item.",
    },
  ]);

  return {
    notes: rawItems.map((raw) => toKhataNoteInput(raw)),
    modelUsed,
  };
}
