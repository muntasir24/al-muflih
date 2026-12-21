import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { syllabusMcqs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { computeQuestionHash } from "@/lib/exams/gemini";
import {
  detectLanguage,
  normalizeOptionKey,
  type MistakeReason,
  type OptionKey,
} from "@/lib/exams/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as {
      questionText?: string;
      options?: Record<OptionKey, string>;
      correctOption?: OptionKey;
      examTag?: string | null;
      referenceSource?: string | null;
      nodeId?: string;
      bookSolutionMd?: string | null;
      mistakeWeight?: number;
      mistakeReason?: MistakeReason | null;
      markMastered?: boolean;
      sendToMistakeVault?: boolean;
      enrollFsrs?: boolean;
    };

    const [existing] = await db
      .select()
      .from(syllabusMcqs)
      .where(
        and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId))
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "MCQ not found." }, { status: 404 });
    }

    const nextQuestion = body.questionText?.trim() || existing.questionText;
    const nextOptions = body.options
      ? {
          a: body.options.a.trim(),
          b: body.options.b.trim(),
          c: body.options.c.trim(),
          d: body.options.d.trim(),
        }
      : existing.optionsJson;
    const nextCorrect = body.correctOption
      ? normalizeOptionKey(body.correctOption)
      : existing.correctOption;

    const [updated] = await db
      .update(syllabusMcqs)
      .set({
        questionText: nextQuestion,
        optionsJson: nextOptions,
        correctOption: nextCorrect,
        language: detectLanguage(`${nextQuestion} ${nextOptions.a}`),
        questionHash: computeQuestionHash(nextQuestion),
        examTag:
          body.examTag !== undefined
            ? body.examTag?.trim() || null
            : existing.examTag,
        referenceSource:
          body.referenceSource !== undefined
            ? body.referenceSource?.trim() || null
            : existing.referenceSource,
        nodeId: body.nodeId || existing.nodeId,
        bookSolutionMd:
          body.bookSolutionMd !== undefined
            ? body.bookSolutionMd?.trim() || null
            : existing.bookSolutionMd,
        mistakeWeight: body.markMastered
          ? 0
          : body.sendToMistakeVault
            ? Math.max(3, existing.mistakeWeight + 3)
            : body.enrollFsrs
              ? Math.max(1, existing.mistakeWeight)
              : typeof body.mistakeWeight === "number"
                ? Math.max(0, Math.round(body.mistakeWeight))
                : existing.mistakeWeight,
        srIntervalDays: body.markMastered
          ? 0
          : body.sendToMistakeVault || body.enrollFsrs
            ? 1
            : existing.srIntervalDays,
        nextReviewAt: body.markMastered
          ? null
          : body.sendToMistakeVault
            ? new Date(Date.now() + 24 * 60 * 60 * 1000)
            : body.enrollFsrs
              ? new Date()
              : existing.nextReviewAt,
        fsrsState: body.markMastered
          ? 0
          : body.enrollFsrs && (existing.fsrsState ?? 0) === 0
            ? 1
            : existing.fsrsState,
        fsrsStability: body.markMastered
          ? 0
          : body.enrollFsrs && (existing.fsrsStability ?? 0) <= 0
            ? 1
            : existing.fsrsStability,
        fsrsDifficulty: body.markMastered
          ? 0
          : body.enrollFsrs && (existing.fsrsDifficulty ?? 0) <= 0
            ? 5
            : existing.fsrsDifficulty,
        lastMissedAt: body.sendToMistakeVault ? new Date() : existing.lastMissedAt,
        mistakeReason: body.sendToMistakeVault
          ? body.mistakeReason ?? existing.mistakeReason ?? "confused_options"
          : body.mistakeReason !== undefined
            ? body.mistakeReason
            : existing.mistakeReason,
        updatedAt: new Date(),
      })
      .where(
        and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId))
      )
      .returning();

    return NextResponse.json({ ok: true, mcq: updated });
  } catch (err) {
    console.error("Failed to update MCQ:", err);
    return NextResponse.json(
      { error: "Failed to update MCQ." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  // Also delete attached Parallel Universe children when deleting a Core MCQ
  await db
    .delete(syllabusMcqs)
    .where(and(eq(syllabusMcqs.parentMcqId, id), eq(syllabusMcqs.userId, owner.userId)));

  await db
    .delete(syllabusMcqs)
    .where(and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId)));

  return NextResponse.json({ ok: true });
}
