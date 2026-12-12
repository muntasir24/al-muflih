import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { scannedBookPages, syllabusMcqs, syllabusNodes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  extractMcqsFromImages,
  type SyllabusCandidateNode,
} from "@/lib/exams/gemini";
import {
  evaluateMcqDuplicate,
  type BookSourceMode,
  type DuplicateCompareTarget,
  type GeminiModelId,
  type InfoGenStyle,
  type OptionKey,
  type PageCaptureMode,
} from "@/lib/exams/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      images?: Array<{ mimeType?: string; base64Data?: string }>;
      bookSource?: BookSourceMode;
      captureMode?: PageCaptureMode;
      infoQuestionCount?: number;
      infoStyle?: InfoGenStyle;
      excludeQuestions?: string[];
      selectedNodeId?: string;
      model?: GeminiModelId;
      imageHash?: string;
      forceRescan?: boolean;
      fileName?: string;
    };

    const bookSource: BookSourceMode =
      body.bookSource === "other_book" ? "other_book" : "bcs_digest";
    const cleanImageHash =
      typeof body.imageHash === "string" ? body.imageHash.trim().slice(0, 128) : "";

    // Layer 1 Guard: Check if exact image hash was already scanned (0 Gemini API calls)
    if (cleanImageHash && !body.forceRescan) {
      const [existingPage] = await db
        .select({
          pageNumber: scannedBookPages.pageNumber,
          mcqCount: scannedBookPages.mcqCount,
          scannedDate: scannedBookPages.scannedDate,
          nodeId: scannedBookPages.nodeId,
          fileName: scannedBookPages.fileName,
        })
        .from(scannedBookPages)
        .where(
          and(
            eq(scannedBookPages.userId, owner.userId),
            eq(scannedBookPages.imageHash, cleanImageHash)
          )
        )
        .limit(1);

      if (existingPage) {
        return NextResponse.json({
          ok: true,
          alreadyScanned: true,
          existingPage,
          mcqs: [],
          detectedPageNumber: existingPage.pageNumber,
          detectedPageType: "mcq_page",
        });
      }
    }

    const images = (body.images ?? [])
      .filter((i) => typeof i?.base64Data === "string" && i.base64Data.length > 50)
      .slice(0, 5)
      .map((i) => ({
        mimeType: i.mimeType || "image/jpeg",
        base64Data: i.base64Data!,
      }));

    if (images.length === 0) {
      return NextResponse.json(
        { error: "Please attach at least one clear book photo or screenshot." },
        { status: 400 }
      );
    }

    const nodeRows = await db
      .select({
        id: syllabusNodes.id,
        parentId: syllabusNodes.parentId,
        depth: syllabusNodes.depth,
        sortOrder: syllabusNodes.sortOrder,
        title: syllabusNodes.title,
        subjectCode: syllabusNodes.subjectCode,
        bookPage: syllabusNodes.bookPage,
      })
      .from(syllabusNodes)
      .where(
        and(
          eq(syllabusNodes.userId, owner.userId),
          eq(syllabusNodes.isArchived, false)
        )
      )
      .orderBy(asc(syllabusNodes.depth), asc(syllabusNodes.sortOrder));

    const nodeMap = new Map(nodeRows.map((n) => [n.id, n]));
    const parentIds = new Set(
      nodeRows.map((n) => n.parentId).filter((id): id is string => Boolean(id))
    );

    const buildBreadcrumb = (id: string): string => {
      const parts: string[] = [];
      let cur = nodeMap.get(id);
      let guard = 0;
      while (cur && guard < 6) {
        parts.unshift(cur.title);
        cur = cur.parentId ? nodeMap.get(cur.parentId) : undefined;
        guard += 1;
      }
      return parts.join(" > ");
    };

    // Send all real leaf chapters (exclude 'Other Skill' from AI auto-routing)
    const candidates: SyllabusCandidateNode[] = nodeRows
      .filter((n) => n.subjectCode !== "other" && n.depth > 0 && !parentIds.has(n.id))
      .map((n) => ({
        id: n.id,
        title: n.title,
        subjectCode: n.subjectCode,
        bookPage: n.bookPage ?? null,
        breadcrumb: buildBreadcrumb(n.id),
        isLeaf: true,
      }));

    const fallbackNodeId =
      (body.selectedNodeId && nodeMap.has(body.selectedNodeId)
        ? body.selectedNodeId
        : candidates[0]?.id ??
          nodeRows.find((n) => n.subjectCode !== "other")?.id ??
          nodeRows[0]?.id) ?? "";

    if (!fallbackNodeId) {
      return NextResponse.json(
        { error: "No syllabus topics found. Seed your syllabus tree first." },
        { status: 400 }
      );
    }

    const model: GeminiModelId =
      body.model === "gemini-3.8-flash"
        ? "gemini-3.8-flash"
        : "gemini-3.5-flash-lite";

    const captureMode: PageCaptureMode =
      body.captureMode === "mcq_only" || body.captureMode === "info_generate"
        ? body.captureMode
        : "auto";
    const rawCount = Number(body.infoQuestionCount);
    const infoQuestionCount =
      !Number.isFinite(rawCount) || rawCount <= 0
        ? 0
        : Math.min(20, Math.max(3, Math.round(rawCount)));
    const infoStyle: InfoGenStyle =
      body.infoStyle === "bcs_mix" ? "bcs_mix" : "standard";

    // Layer 3 Guard: Merge client drafts + saved DB MCQs into excludeQuestions
    const savedExcludes = await db
      .select({ questionText: syllabusMcqs.questionText })
      .from(syllabusMcqs)
      .where(
        and(
          eq(syllabusMcqs.userId, owner.userId),
          eq(syllabusMcqs.bookSource, bookSource)
        )
      )
      .orderBy(desc(syllabusMcqs.createdAt))
      .limit(35);

    const clientExcludes = Array.isArray(body.excludeQuestions)
      ? body.excludeQuestions.filter(
          (q): q is string => typeof q === "string" && q.trim().length > 3
        )
      : [];
    const excludeQuestions = Array.from(
      new Set([...clientExcludes, ...savedExcludes.map((s) => s.questionText)])
    ).slice(0, 50);

    const result = await extractMcqsFromImages({
      userId: owner.userId,
      images,
      bookSource,
      captureMode,
      infoQuestionCount,
      infoStyle,
      excludeQuestions,
      selectedNodeId: fallbackNodeId,
      candidates,
      model,
    });

    // Layer 2 Guard: Check if footer page number was already scanned previously
    let pageAlreadyScanned: {
      pageNumber: number | null;
      mcqCount: number;
      scannedDate: string;
      nodeId: string | null;
    } | null = null;
    if (result.detectedPageNumber) {
      const [prevPage] = await db
        .select({
          pageNumber: scannedBookPages.pageNumber,
          mcqCount: scannedBookPages.mcqCount,
          scannedDate: scannedBookPages.scannedDate,
          nodeId: scannedBookPages.nodeId,
        })
        .from(scannedBookPages)
        .where(
          and(
            eq(scannedBookPages.userId, owner.userId),
            eq(scannedBookPages.bookSource, bookSource),
            eq(scannedBookPages.pageNumber, result.detectedPageNumber)
          )
        )
        .limit(1);
      if (prevPage) pageAlreadyScanned = prevPage;
    }

    // Layer 4 Guard: Server-side paraphrase & answer-aware duplicate tagging
    const matchedNodeIds = Array.from(
      new Set(result.mcqs.map((m) => m.suggestedNodeId).filter(Boolean))
    );
    const existingForNodes =
      matchedNodeIds.length > 0
        ? await db
            .select({
              questionText: syllabusMcqs.questionText,
              optionsJson: syllabusMcqs.optionsJson,
              correctOption: syllabusMcqs.correctOption,
              bookSolutionMd: syllabusMcqs.bookSolutionMd,
            })
            .from(syllabusMcqs)
            .where(
              and(
                eq(syllabusMcqs.userId, owner.userId),
                inArray(syllabusMcqs.nodeId, matchedNodeIds)
              )
            )
        : [];

    const dbPool: DuplicateCompareTarget[] = existingForNodes.map((row) => ({
      questionText: row.questionText,
      correctAnswerText:
        row.optionsJson?.[row.correctOption as OptionKey] ?? null,
      bookSolutionMd: row.bookSolutionMd ?? null,
    }));

    const taggedMcqs = result.mcqs.map((draft) => {
      const check = evaluateMcqDuplicate(
        {
          questionText: draft.questionText,
          correctAnswerText: draft.options[draft.correctOption] ?? null,
          bookSolutionMd: draft.bookSolutionMd ?? null,
        },
        dbPool
      );
      return check.isDuplicate
        ? {
            ...draft,
            duplicateScore: check.score,
            duplicateReason: check.reason,
            duplicateOfQuestion: check.matchedQuestion,
          }
        : draft;
    });

    return NextResponse.json({
      ok: true,
      ...result,
      mcqs: taggedMcqs,
      pageAlreadyScanned,
    });
  } catch (err) {
    console.error("MCQ extraction error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to extract MCQs from image.",
      },
      { status: 500 }
    );
  }
}
