import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  scannedBookPages,
  syllabusMcqs,
  syllabusNodes,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { computeQuestionHash } from "@/lib/exams/gemini";
import {
  detectLanguage,
  evaluateMcqDuplicate,
  normalizeOptionKey,
  type DuplicateCompareTarget,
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

interface ScannedPageMetaInput {
  imageHash: string;
  bookSource?: "bcs_digest" | "other_book";
  pageNumber?: number | null;
  fileName?: string | null;
  nodeId?: string | null;
  mcqCount?: number;
}

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      items?: SaveMcqInput[];
      scannedPagesMeta?: ScannedPageMetaInput[];
    };
    const items = Array.isArray(body.items) ? body.items : [];
    const scannedPagesMeta = Array.isArray(body.scannedPagesMeta)
      ? body.scannedPagesMeta.filter(
          (p) => typeof p?.imageHash === "string" && p.imageHash.trim().length > 0
        )
      : [];

    if (items.length === 0 && scannedPagesMeta.length === 0) {
      return NextResponse.json(
        { error: "No MCQs provided to save." },
        { status: 400 }
      );
    }

    const nodeIds = Array.from(new Set(items.map((i) => i.nodeId).filter(Boolean)));
    const validNodes =
      nodeIds.length > 0
        ? await db
            .select({ id: syllabusNodes.id })
            .from(syllabusNodes)
            .where(
              and(
                eq(syllabusNodes.userId, owner.userId),
                inArray(syllabusNodes.id, nodeIds)
              )
            )
        : [];
    const validSet = new Set(validNodes.map((n) => n.id));

    // Layer 4 Guard: Load existing questions + correct answer + source fact per node
    const existingRows =
      nodeIds.length > 0
        ? await db
            .select({
              nodeId: syllabusMcqs.nodeId,
              questionText: syllabusMcqs.questionText,
              optionsJson: syllabusMcqs.optionsJson,
              correctOption: syllabusMcqs.correctOption,
              bookSolutionMd: syllabusMcqs.bookSolutionMd,
            })
            .from(syllabusMcqs)
            .where(
              and(
                eq(syllabusMcqs.userId, owner.userId),
                inArray(syllabusMcqs.nodeId, nodeIds)
              )
            )
        : [];
    const existingByNode = new Map<string, DuplicateCompareTarget[]>();
    for (const row of existingRows) {
      const list = existingByNode.get(row.nodeId) ?? [];
      list.push({
        questionText: row.questionText,
        correctAnswerText:
          row.optionsJson?.[row.correctOption as OptionKey] ?? null,
        bookSolutionMd: row.bookSolutionMd ?? null,
      });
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

      const opts: Record<OptionKey, string> = {
        a: (item.options?.a ?? "").trim(),
        b: (item.options?.b ?? "").trim(),
        c: (item.options?.c ?? "").trim(),
        d: (item.options?.d ?? "").trim(),
      };
      const correctOpt = normalizeOptionKey(item.correctOption);

      if (!item.forceSave) {
        const nodeExisting = existingByNode.get(item.nodeId) ?? [];
        const dup = evaluateMcqDuplicate(
          {
            questionText: qText,
            correctAnswerText: opts[correctOpt],
            bookSolutionMd: item.bookSolutionMd ?? null,
          },
          nodeExisting
        );
        if (dup.isDuplicate) {
          skipped += 1;
          fuzzySkipped += 1;
          continue;
        }
      }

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
          correctOption: correctOpt,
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
        list.push({
          questionText: qText,
          correctAnswerText: opts[correctOpt],
          bookSolutionMd: item.bookSolutionMd ?? null,
        });
        existingByNode.set(item.nodeId, list);
      } else {
        skipped += 1;
      }
    }

    // Record scanned book page hashes & footer page numbers in ledger
    if (scannedPagesMeta.length > 0) {
      const [settings] = await db
        .select({
          timezone: userSettings.timezone,
          dayCutoffHour: userSettings.dayCutoffHour,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, owner.userId))
        .limit(1);

      const todayLogical = getLogicalDateString(
        settings?.timezone ?? "Asia/Dhaka",
        settings?.dayCutoffHour ?? 4
      );
      const now = new Date();

      for (const meta of scannedPagesMeta) {
        const cleanHash = meta.imageHash.trim().slice(0, 128);
        if (!cleanHash) continue;
        const pageNum =
          typeof meta.pageNumber === "number" && Number.isFinite(meta.pageNumber)
            ? Math.round(meta.pageNumber)
            : null;
        const resolvedNodeId =
          meta.nodeId && validSet.has(meta.nodeId) ? meta.nodeId : null;

        await db
          .insert(scannedBookPages)
          .values({
            userId: owner.userId,
            bookSource: meta.bookSource === "other_book" ? "other_book" : "bcs_digest",
            pageNumber: pageNum,
            imageHash: cleanHash,
            fileName: meta.fileName?.trim().slice(0, 200) || null,
            nodeId: resolvedNodeId,
            mcqCount: Math.max(0, Math.round(Number(meta.mcqCount) || 0)),
            scannedDate: todayLogical,
          })
          .onConflictDoUpdate({
            target: [scannedBookPages.userId, scannedBookPages.imageHash],
            set: {
              pageNumber: pageNum,
              nodeId: resolvedNodeId,
              mcqCount: Math.max(0, Math.round(Number(meta.mcqCount) || 0)),
              scannedDate: todayLogical,
              updatedAt: now,
            },
          });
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
