import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsVocabCards, bcsVocabNotes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  enrichVocabWordsWithGemini,
  extractAndEnrichKhataImageWithGemini,
  getGeminiApiKey,
} from "@/lib/bcs/gemini-vocab";
import { detectSynonymInterference } from "@/lib/bcs/pedagogy";

const wordEntryZ = z.object({
  word: z.string().trim().min(1).max(120),
  preferredTier: z.enum(["auto", "active", "receptive"]).optional(),
  preferredReceptiveMode: z
    .enum(["auto", "context", "spelling_type", "preposition_cloze"])
    .optional(),
});

const enrichRequestZ = z.union([
  z.object({
    words: z.array(wordEntryZ).min(1).max(20),
  }),
  z.object({
    imageBase64: z.string().min(32).max(8_000_000),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  }),
]);

export async function GET() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ configured: Boolean(getGeminiApiKey()) });
}

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!getGeminiApiKey()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY_FREE is not set in .env.local. You can still use manual entry or pipe bulk paste.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = enrichRequestZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [existingNotes, existingCards] = await Promise.all([
    db
      .select()
      .from(bcsVocabNotes)
      .where(eq(bcsVocabNotes.userId, owner.userId)),
    db
      .select({
        noteId: bcsVocabCards.noteId,
        stability: bcsVocabCards.stability,
      })
      .from(bcsVocabCards)
      .where(eq(bcsVocabCards.userId, owner.userId)),
  ]);

  const existingHeadwords = new Set(
    existingNotes.map((n) => n.normalizedHeadword)
  );
  const minStabByNote = new Map<string, number | null>();
  for (const c of existingCards) {
    if (c.stability === null) continue;
    const prev = minStabByNote.get(c.noteId);
    if (prev === undefined || prev === null || c.stability < prev) {
      minStabByNote.set(c.noteId, c.stability);
    }
  }

  try {
    let generatedNotes;
    let modelUsed = "";
    const skippedDuplicates: string[] = [];

    if ("words" in parsed.data) {
      const uniqueNewWords = [];
      const seenReq = new Set<string>();
      for (const item of parsed.data.words) {
        const norm = item.word.trim().toLowerCase();
        if (existingHeadwords.has(norm)) {
          skippedDuplicates.push(item.word.trim());
          continue;
        }
        if (seenReq.has(norm)) continue;
        seenReq.add(norm);
        uniqueNewWords.push(item);
      }

      if (uniqueNewWords.length === 0) {
        return NextResponse.json(
          {
            error: `All requested words already exist in your Note Khata Vault (${skippedDuplicates.join(
              ", "
            )}).`,
          },
          { status: 409 }
        );
      }

      const result = await enrichVocabWordsWithGemini(uniqueNewWords);
      generatedNotes = result.notes;
      modelUsed = result.modelUsed;
    } else {
      const result = await extractAndEnrichKhataImageWithGemini({
        base64Data: parsed.data.imageBase64,
        mimeType: parsed.data.mimeType,
      });
      modelUsed = result.modelUsed;
      generatedNotes = result.notes.filter((n) => {
        const norm = n.headword.trim().toLowerCase();
        if (existingHeadwords.has(norm)) {
          skippedDuplicates.push(n.headword);
          return false;
        }
        return true;
      });
    }

    const interferenceWarnings = detectSynonymInterference(
      generatedNotes,
      existingNotes.map((n) => ({
        headword: n.headword,
        banglaMeaning: n.banglaMeaning,
        anchorSynonym: n.anchorSynonym,
        minStability: minStabByNote.get(n.id) ?? null,
      }))
    );

    return NextResponse.json({
      items: generatedNotes,
      skippedDuplicates,
      interferenceWarnings,
      modelUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gemini enrichment failed.";
    const status = message.includes("429") ? 429 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
