import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { syllabusMcqs, syllabusNodes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  computeQuestionHash,
  generateParallelUniverseForMcq,
} from "@/lib/exams/gemini";
import {
  evaluateMcqDuplicate,
  type DuplicateCompareTarget,
  type GeminiModelId,
  type McqLanguage,
  type OptionKey,
} from "@/lib/exams/types";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      model?: GeminiModelId;
    };

    const [mcq] = await db
      .select()
      .from(syllabusMcqs)
      .where(and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId)))
      .limit(1);

    if (!mcq) {
      return NextResponse.json({ error: "MCQ not found." }, { status: 404 });
    }

    const [node] = await db
      .select({
        title: syllabusNodes.title,
        subjectCode: syllabusNodes.subjectCode,
        bookPage: syllabusNodes.bookPage,
      })
      .from(syllabusNodes)
      .where(eq(syllabusNodes.id, mcq.nodeId))
      .limit(1);

    const existingRows = await db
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
          eq(syllabusMcqs.nodeId, mcq.nodeId)
        )
      )
      .limit(50);

    const existingPool: DuplicateCompareTarget[] = existingRows.map((r) => ({
      questionText: r.questionText,
      correctAnswerText:
        r.optionsJson?.[r.correctOption as OptionKey] ?? null,
      bookSolutionMd: r.bookSolutionMd ?? null,
    }));
    const existingTexts = existingRows.map((r) => r.questionText);
    const topicBreadcrumb = node
      ? `${node.subjectCode.toUpperCase()} › ${node.title}${node.bookPage ? ` (p.${node.bookPage})` : ""}`
      : "General";

    const model: GeminiModelId =
      body.model === "gemini-3.8-flash"
        ? "gemini-3.8-flash"
        : "gemini-3.5-flash-lite";

    const result = await generateParallelUniverseForMcq({
      userId: owner.userId,
      questionText: mcq.questionText,
      options: mcq.optionsJson,
      correctOption: mcq.correctOption as OptionKey,
      language: (mcq.language === "bn" ? "bn" : "en") as McqLanguage,
      topicBreadcrumb,
      bookSolutionMd: mcq.bookSolutionMd,
      referenceSource: mcq.referenceSource,
      existingQuestions: existingTexts,
      model,
    });

    const now = new Date();
    await db
      .update(syllabusMcqs)
      .set({
        explanationJson: result.coreExplanation,
        referenceSource: result.coreReferenceSource || mcq.referenceSource,
        updatedAt: now,
      })
      .where(and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId)));

    let insertedParallelCount = 0;
    for (const p of result.parallelMcqs) {
      const dup = evaluateMcqDuplicate(
        {
          questionText: p.questionText,
          correctAnswerText: p.options[p.correctOption] ?? null,
          bookSolutionMd: null,
        },
        existingPool
      );
      if (dup.isDuplicate) continue;

      const hash = computeQuestionHash(p.questionText);
      const inserted = await db
        .insert(syllabusMcqs)
        .values({
          userId: owner.userId,
          nodeId: mcq.nodeId,
          parentMcqId: mcq.id,
          bookSource: mcq.bookSource,
          sourceType: "ai_generated",
          yieldTier: p.yieldTier,
          language: p.language,
          questionText: p.questionText,
          optionsJson: p.options,
          correctOption: p.correctOption,
          examTag: p.examTag,
          referenceSource: p.referenceSource,
          bookSolutionMd: null,
          explanationJson: p.explanation,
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

      if (inserted.length > 0) {
        insertedParallelCount += 1;
        existingPool.push({
          questionText: p.questionText,
          correctAnswerText: p.options[p.correctOption] ?? null,
          bookSolutionMd: null,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      coreExplanation: result.coreExplanation,
      insertedParallelCount,
      verificationMode: result.verificationMode,
    });
  } catch (err) {
    console.error("Failed to generate Parallel Universe MCQs:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate Parallel Universe follow-up MCQs.",
      },
      { status: 500 }
    );
  }
}
