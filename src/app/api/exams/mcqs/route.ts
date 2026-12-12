import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { syllabusMcqs, syllabusNodes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { computeQuestionHash } from "@/lib/exams/gemini";
import {
  computeTextSimilarity,
  detectLanguage,
  normalizeOptionKey,
  type McqExplanationDTO,
  type McqYieldTier,
  type OptionKey,
} from "@/lib/exams/types";

interface SaveMcqInput {
  nodeId: string;
  parentMcqId?: string | null;
  bookSource?: "bcs_digest" | "other_book";
  sourceType?: "extracted" | "ai_generated";
  yieldTier?: McqYieldTier;
  language?: "en" | "bn";
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  examTag?: string | null;
  referenceSource?: string | null;
  bookSolutionMd?: string | null;
  explanation?: McqExplanationDTO | null;
  forceSave?: boolean;
}

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { items?: SaveMcqInput[] };
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return NextResponse.json(
        { error: "No MCQs provided to save." },
        { status: 400 }
      );
    }

    const nodeIds = Array.from(new Set(items.map((i) => i.nodeId).filter(Boolean)));
    const validNodes = await db
      .select({ id: syllabusNodes.id })
      .from(syllabusNodes)
      .where(
        and(
          eq(syllabusNodes.userId, owner.userId),
          inArray(syllabusNodes.id, nodeIds)
        )
      );
    const validSet = new Set(validNodes.map((n) => n.id));

    // Load existing questions in target nodes for fuzzy duplicate guard (>= 90% similarity)
    const existingRows =
      nodeIds.length > 0
        ? await db
            .select({
              nodeId: syllabusMcqs.nodeId,
              questionText: syllabusMcqs.questionText,
            })
            .from(syllabusMcqs)
            .where(
              and(
                eq(syllabusMcqs.userId, owner.userId),
                inArray(syllabusMcqs.nodeId, nodeIds)
              )
            )
        : [];
    const existingByNode = new Map<string, string[]>();
    for (const row of existingRows) {
      const list = existingByNode.get(row.nodeId) ?? [];
      list.push(row.questionText);
      existingByNode.set(row.nodeId, list);
    }

    let inserted = 0;
    const insertedIds: string[] = [];
    let skipped = 0;
    let fuzzySkipped = 0;

    for (const item of items) {
      const qText = item.questionText?.trim();
      if (!qText || !validSet.has(item.nodeId)) {
        skipped += 1;
        continue;
      }

      if (!item.forceSave) {
        const nodeExisting = existingByNode.get(item.nodeId) ?? [];
        const isFuzzyDup = nodeExisting.some(
          (ex) => computeTextSimilarity(qText, ex) >= 0.9
        );
        if (isFuzzyDup) {
          skipped += 1;
          fuzzySkipped += 1;
          continue;
        }
      }

      const opts: Record<OptionKey, string> = {
        a: (item.options?.a ?? "").trim(),
        b: (item.options?.b ?? "").trim(),
        c: (item.options?.c ?? "").trim(),
        d: (item.options?.d ?? "").trim(),
      };

      const hash = computeQuestionHash(qText);
      const lang =
        item.language === "bn" || item.language === "en"
          ? item.language
          : detectLanguage(`${qText} ${opts.a}`);

      const res = await db
        .insert(syllabusMcqs)
        .values({
          userId: owner.userId,
          nodeId: item.nodeId,
          parentMcqId: item.parentMcqId ?? null,
          bookSource: item.bookSource === "other_book" ? "other_book" : "bcs_digest",
          sourceType: item.sourceType === "ai_generated" ? "ai_generated" : "extracted",
          yieldTier:
            item.yieldTier === "high_yield" || item.yieldTier === "bonus"
              ? item.yieldTier
              : "must_know",
          language: lang,
          questionText: qText,
          optionsJson: opts,
          correctOption: normalizeOptionKey(item.correctOption),
          examTag: item.examTag?.trim() || null,
          referenceSource: item.referenceSource?.trim() || null,
          bookSolutionMd: item.bookSolutionMd?.trim() || null,
          explanationJson: item.explanation ?? null,
          questionHash: hash,
        })
        .onConflictDoNothing({
          target: [
            syllabusMcqs.userId,
            syllabusMcqs.nodeId,
            syllabusMcqs.questionHash,
          ],
        })
        .returning({ id: syllabusMcqs.id });

      if (res.length > 0) {
        inserted += 1;
        insertedIds.push(res[0].id);
        const list = existingByNode.get(item.nodeId) ?? [];
        list.push(qText);
        existingByNode.set(item.nodeId, list);
      } else {
        skipped += 1;
      }
    }

    return NextResponse.json({ ok: true, inserted, insertedIds, skipped, fuzzySkipped });
  } catch (err) {
    console.error("Failed to save MCQs:", err);
    return NextResponse.json(
      { error: "Failed to save MCQs to Neon PostgreSQL." },
      { status: 500 }
    );
  }
}
