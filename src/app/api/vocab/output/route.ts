import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, vocabCards, vocabOutputDrills } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { evaluateWrittenVocabOutput } from "@/lib/vocab/gemini-vocab";
import { detectInflectedUsage } from "@/lib/vocab/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      drillType?: string;
      promptText?: string;
      targetCardIds?: string[];
      userText?: string;
      useAiCoach?: boolean;
    };

    const userText = body.userText?.trim();
    const targetCardIds = Array.isArray(body.targetCardIds)
      ? body.targetCardIds.filter(Boolean)
      : [];

    if (!userText || userText.length < 10) {
      return NextResponse.json(
        { error: "Please write at least 10 characters before saving." },
        { status: 400 }
      );
    }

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

    const targetCards =
      targetCardIds.length > 0
        ? await db
            .select()
            .from(vocabCards)
            .where(
              and(
                eq(vocabCards.userId, owner.userId),
                inArray(vocabCards.id, targetCardIds)
              )
            )
        : [];

    const usedCards = targetCards.filter((c) =>
      detectInflectedUsage(userText, c.term)
    );
    const usedCardIds = usedCards.map((c) => c.id);

    let aiFeedback: {
      score: number;
      tips: string[];
      modelRewrite: string;
    } | null = null;

    if (body.useAiCoach) {
      aiFeedback = await evaluateWrittenVocabOutput(owner.userId, {
        drillType: body.drillType || "bcs_paragraph",
        promptText: body.promptText || "BCS Written English Practice",
        targetTerms: targetCards.map((c) => c.term),
        userText,
      });
    }

    const [saved] = await db
      .insert(vocabOutputDrills)
      .values({
        userId: owner.userId,
        drillDate: todayLogical,
        drillType: body.drillType || "bcs_paragraph",
        promptText: body.promptText || "BCS Written Practice",
        targetCardIds,
        usedCardIds,
        userText,
        aiFeedbackJson: aiFeedback,
      })
      .returning();

    const now = new Date();
    for (const uc of usedCards) {
      await db
        .update(vocabCards)
        .set({
          productiveUsesCount: uc.productiveUsesCount + 1,
          lastProducedDate: todayLogical,
          updatedAt: now,
        })
        .where(eq(vocabCards.id, uc.id));
    }

    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      drill: {
        ...saved,
        aiFeedback: saved.aiFeedbackJson ?? null,
        createdAt: saved.createdAt.toISOString(),
      },
      usedCount: usedCardIds.length,
    });
  } catch (err) {
    console.error("Failed to save vocab output drill:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save output drill." },
      { status: 500 }
    );
  }
}
