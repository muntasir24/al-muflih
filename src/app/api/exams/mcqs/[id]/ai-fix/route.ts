import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { syllabusMcqs, syllabusNodes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { aiFixMcqTypo, computeQuestionHash } from "@/lib/exams/gemini";
import type {
  GeminiModelId,
  McqLanguage,
  OptionKey,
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
      .select({ title: syllabusNodes.title, subjectCode: syllabusNodes.subjectCode })
      .from(syllabusNodes)
      .where(eq(syllabusNodes.id, mcq.nodeId))
      .limit(1);

    const model: GeminiModelId =
      body.model === "gemini-3.8-flash"
        ? "gemini-3.8-flash"
        : "gemini-3.5-flash-lite";

    const fixed = await aiFixMcqTypo({
      userId: owner.userId,
      questionText: mcq.questionText,
      options: mcq.optionsJson,
      correctOption: mcq.correctOption as OptionKey,
      language: (mcq.language === "bn" ? "bn" : "en") as McqLanguage,
      topicBreadcrumb: node ? `${node.subjectCode} > ${node.title}` : "General",
      bookSolutionMd: mcq.bookSolutionMd ?? null,
      sourceType: mcq.sourceType === "ai_generated" ? "ai_generated" : "extracted",
      model,
    });

    await db
      .update(syllabusMcqs)
      .set({
        questionText: fixed.questionText,
        optionsJson: fixed.options,
        correctOption: fixed.correctOption,
        questionHash: computeQuestionHash(fixed.questionText),
        updatedAt: new Date(),
      })
      .where(and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId)));

    return NextResponse.json({
      ok: true,
      ...fixed,
    });
  } catch (err) {
    console.error("Failed to AI-fix MCQ:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to AI-verify/fix MCQ.",
      },
      { status: 500 }
    );
  }
}
