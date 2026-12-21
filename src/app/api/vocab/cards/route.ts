import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { vocabCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { parseBulkVocabText } from "@/lib/vocab/auto-queue";
import {
  enrichVocabTermsWithGemini,
  type EnrichedVocabDraft,
} from "@/lib/vocab/gemini-vocab";
import {
  normalizeVocabTerm,
  type VocabCategory,
  type VocabSourceType,
} from "@/lib/vocab/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      mode?: "single" | "bulk" | "drafts";
      term?: string;
      meaningBn?: string;
      category?: VocabCategory;
      contextSentence?: string;
      examTag?: string | null;
      useAi?: boolean;
      rawText?: string;
      sourceType?: VocabSourceType;
      items?: EnrichedVocabDraft[];
    };

    const existingRows = await db
      .select({ termNormalized: vocabCards.termNormalized })
      .from(vocabCards)
      .where(eq(vocabCards.userId, owner.userId));
    const existingSet = new Set(existingRows.map((r) => r.termNormalized));

    if (body.mode === "single") {
      const term = body.term?.trim();
      if (!term) {
        return NextResponse.json({ error: "Term is required." }, { status: 400 });
      }
      const norm = normalizeVocabTerm(term);
      if (existingSet.has(norm)) {
        return NextResponse.json({ ok: true, inserted: 0, skipped: 1, duplicate: true });
      }

      let draft: EnrichedVocabDraft;
      if (body.useAi) {
        const enriched = await enrichVocabTermsWithGemini(owner.userId, [
          { term, meaningBn: body.meaningBn, category: body.category },
        ]);
        draft = enriched[0];
      } else {
        const sentence =
          body.contextSentence?.trim() ||
          `Practice using "${term}" accurately in BCS writing.`;
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const cloze = new RegExp(`\\b${escaped}\\b`, "i").test(sentence)
          ? sentence.replace(new RegExp(`\\b(${escaped})\\b`, "i"), "{{c1::$1}}")
          : `${sentence} [{{c1::${term}}}]`;
        draft = {
          term,
          category: body.category ?? "word",
          partOfSpeech: body.category === "idiom" ? "idiom" : "n.",
          themeCluster: "Governance & Policy",
          contextSentence: sentence,
          clozeSentence: cloze,
          meaningBn: body.meaningBn?.trim() || "অর্থ যোগ করুন",
          nuanceEn: "Custom added item.",
          collocations: [],
          morphologyNote: null,
          rootKey: null,
          synonymGroupKey: null,
          contrast: null,
        };
      }

      await db.insert(vocabCards).values({
        userId: owner.userId,
        term: draft.term,
        termNormalized: norm,
        sourceType: "user_single",
        sourcePriority: 1,
        queueOrder: 0,
        enrichmentStatus: "ready",
        category: draft.category,
        partOfSpeech: draft.partOfSpeech,
        tier: 1,
        themeCluster: draft.themeCluster,
        examTag: body.examTag?.trim() || "Personal Upload",
        contextSentence: draft.contextSentence,
        clozeSentence: draft.clozeSentence,
        meaningBn: draft.meaningBn,
        nuanceEn: draft.nuanceEn,
        collocationsJson: draft.collocations,
        morphologyNote: draft.morphologyNote,
        rootKey: draft.rootKey,
        synonymGroupKey: draft.synonymGroupKey,
        contrastJson: draft.contrast,
      });

      return NextResponse.json({ ok: true, inserted: 1, skipped: 0 });
    }

    if (body.mode === "bulk") {
      const parsed = parseBulkVocabText(
        body.rawText ?? "",
        body.category ?? "word"
      );
      if (parsed.length === 0) {
        return NextResponse.json(
          { error: "No valid words found in pasted text." },
          { status: 400 }
        );
      }

      const fresh = parsed.filter(
        (p) => !existingSet.has(normalizeVocabTerm(p.term))
      );
      const skipped = parsed.length - fresh.length;

      if (fresh.length > 0) {
        await db
          .insert(vocabCards)
          .values(
            fresh.map((item, idx) => ({
              userId: owner.userId,
              term: item.term,
              termNormalized: normalizeVocabTerm(item.term),
              sourceType: body.sourceType ?? "user_bulk",
              sourcePriority: 1,
              queueOrder: idx + 1,
              enrichmentStatus: item.meaningBn ? "pending_ai" : "pending_ai",
              category: item.category,
              partOfSpeech: item.category === "idiom" ? "idiom" : "n.",
              tier: 1,
              themeCluster: "Governance & Policy",
              examTag: item.examTag || "Bulk Upload",
              contextSentence: `Recall the BCS meaning and usage of "${item.term}".`,
              clozeSentence: `Practice {{c1::${item.term}}} in formal writing.`,
              meaningBn: item.meaningBn || "AI এনরিচমেন্ট বা অর্থ যোগ বাকি",
              nuanceEn: "Queued in Priority-1 Anti-Interference Buffer.",
              collocationsJson: [],
            }))
          )
          .onConflictDoNothing();
      }

      return NextResponse.json({
        ok: true,
        inserted: fresh.length,
        skipped,
      });
    }

    if (body.mode === "drafts") {
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) {
        return NextResponse.json({ error: "No drafts provided." }, { status: 400 });
      }
      const fresh = items.filter(
        (d) => d.term && !existingSet.has(normalizeVocabTerm(d.term))
      );
      const skipped = items.length - fresh.length;

      if (fresh.length > 0) {
        await db
          .insert(vocabCards)
          .values(
            fresh.map((d, idx) => ({
              userId: owner.userId,
              term: d.term.trim(),
              termNormalized: normalizeVocabTerm(d.term),
              sourceType: body.sourceType ?? "digest_scan",
              sourcePriority: 1,
              queueOrder: idx + 1,
              enrichmentStatus: "ready",
              category: d.category,
              partOfSpeech: d.partOfSpeech,
              tier: 1,
              themeCluster: d.themeCluster,
              examTag: d.examTag || "BCS Digest Scan",
              contextSentence: d.contextSentence,
              clozeSentence: d.clozeSentence,
              meaningBn: d.meaningBn,
              nuanceEn: d.nuanceEn,
              collocationsJson: d.collocations,
              morphologyNote: d.morphologyNote,
              rootKey: d.rootKey,
              synonymGroupKey: d.synonymGroupKey,
              contrastJson: d.contrast,
            }))
          )
          .onConflictDoNothing();
      }

      return NextResponse.json({ ok: true, inserted: fresh.length, skipped });
    }

    return NextResponse.json({ error: "Invalid mode." }, { status: 400 });
  } catch (err) {
    console.error("Failed to save vocab cards:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save vocab cards." },
      { status: 500 }
    );
  }
}
