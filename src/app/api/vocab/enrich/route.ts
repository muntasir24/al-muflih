import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { vocabCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  enrichVocabTermsWithGemini,
  extractVocabFromBookImages,
} from "@/lib/vocab/gemini-vocab";
import type { VocabCategory } from "@/lib/vocab/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      mode?: "pending" | "ocr";
      images?: Array<{ mimeType: string; base64Data: string }>;
    };

    if (body.mode === "ocr") {
      const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
      if (images.length === 0) {
        return NextResponse.json(
          { error: "Upload at least 1 page photo." },
          { status: 400 }
        );
      }
      const drafts = await extractVocabFromBookImages(owner.userId, images);
      return NextResponse.json({ ok: true, drafts });
    }

    const pending = await db
      .select()
      .from(vocabCards)
      .where(
        and(
          eq(vocabCards.userId, owner.userId),
          eq(vocabCards.enrichmentStatus, "pending_ai")
        )
      )
      .limit(15);

    if (pending.length === 0) {
      return NextResponse.json({ ok: true, enriched: 0, remaining: 0 });
    }

    const enrichedList = await enrichVocabTermsWithGemini(
      owner.userId,
      pending.map((p) => ({
        term: p.term,
        meaningBn: p.meaningBn.startsWith("AI এনরিচমেন্ট") ? "" : p.meaningBn,
        category: p.category as VocabCategory,
      }))
    );

    const now = new Date();
    for (let i = 0; i < pending.length; i += 1) {
      const row = pending[i];
      const d = enrichedList[i];
      if (!d) continue;
      await db
        .update(vocabCards)
        .set({
          category: d.category,
          partOfSpeech: d.partOfSpeech,
          themeCluster: d.themeCluster,
          contextSentence: d.contextSentence,
          clozeSentence: d.clozeSentence,
          meaningBn: d.meaningBn,
          nuanceEn: d.nuanceEn,
          collocationsJson: d.collocations,
          morphologyNote: d.morphologyNote,
          rootKey: d.rootKey,
          synonymGroupKey: d.synonymGroupKey,
          contrastJson: d.contrast,
          enrichmentStatus: "ready",
          updatedAt: now,
        })
        .where(eq(vocabCards.id, row.id));
    }

    const stillPending = await db
      .select({ id: vocabCards.id })
      .from(vocabCards)
      .where(
        and(
          eq(vocabCards.userId, owner.userId),
          eq(vocabCards.enrichmentStatus, "pending_ai")
        )
      );

    return NextResponse.json({
      ok: true,
      enriched: pending.length,
      remaining: stillPending.length,
    });
  } catch (err) {
    console.error("Vocab AI enrich/OCR failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Vocab AI failed." },
      { status: 500 }
    );
  }
}
