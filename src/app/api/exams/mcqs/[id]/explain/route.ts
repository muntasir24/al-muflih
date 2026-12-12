import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { syllabusMcqs, syllabusNodes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { explainMcqWithWebSearch } from "@/lib/exams/gemini";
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
      selectedOption?: OptionKey | null;
      force?: boolean;
      forceRefresh?: boolean;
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

    if (mcq.explanationJson && !body.force && !body.forceRefresh) {
      return NextResponse.json({
        ok: true,
        cached: true,
        explanation: mcq.explanationJson,
      });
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

    const result = await explainMcqWithWebSearch({
      userId: owner.userId,
      questionText: mcq.questionText,
      options: mcq.optionsJson,
      correctOption: mcq.correctOption as OptionKey,
      selectedOption: body.selectedOption ?? null,
      language: (mcq.language === "bn" ? "bn" : "en") as McqLanguage,
      topicBreadcrumb: node ? `${node.subjectCode} > ${node.title}` : "General",
      bookSolutionMd: mcq.bookSolutionMd,
      model,
    });

    await db
      .update(syllabusMcqs)
      .set({
        explanationJson: result.explanation,
        updatedAt: new Date(),
      })
      .where(and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId)));

    return NextResponse.json({
      ok: true,
      cached: false,
      ...result,
    });
  } catch (err) {
    console.error("Failed to explain MCQ:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate concept explanation.",
      },
      { status: 500 }
    );
  }
}
