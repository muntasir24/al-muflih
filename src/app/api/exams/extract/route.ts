import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { syllabusNodes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  extractMcqsFromImages,
  type SyllabusCandidateNode,
} from "@/lib/exams/gemini";
import type {
  BookSourceMode,
  GeminiModelId,
  InfoGenStyle,
  PageCaptureMode,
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
    };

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

    const bookSource: BookSourceMode =
      body.bookSource === "other_book" ? "other_book" : "bcs_digest";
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
    const excludeQuestions = Array.isArray(body.excludeQuestions)
      ? body.excludeQuestions
          .filter((q): q is string => typeof q === "string" && q.trim().length > 3)
          .slice(0, 40)
      : [];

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

    return NextResponse.json({
      ok: true,
      ...result,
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
