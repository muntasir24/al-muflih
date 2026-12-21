import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  constitutionCards,
  constitutionWrittenDrills,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { evaluateConstitutionWrittenOutput } from "@/lib/constitution/gemini-constitution";
import { detectConstitutionCitations } from "@/lib/constitution/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      themeKey?: string;
      themeTitle?: string;
      promptText?: string;
      targetArticles?: string[];
      userText?: string;
      useAiCoach?: boolean;
    };

    const userText = body.userText?.trim();
    const targetArticles = Array.isArray(body.targetArticles)
      ? body.targetArticles.filter(Boolean)
      : [];

    if (!userText || userText.length < 15) {
      return NextResponse.json(
        { error: "Please write at least 15 characters before saving." },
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

    const detectedCitations = detectConstitutionCitations(
      userText,
      targetArticles
    );

    let aiFeedback: {
      score: number;
      tips: string[];
      modelParagraph: string;
    } | null = null;

    if (body.useAiCoach) {
      aiFeedback = await evaluateConstitutionWrittenOutput(owner.userId, {
        themeTitle: body.themeTitle || "Bangladesh Constitution Written (005)",
        promptText: body.promptText || "BCS Written Constitutional Analysis",
        targetArticles,
        userText,
      });
    }

    const [saved] = await db
      .insert(constitutionWrittenDrills)
      .values({
        userId: owner.userId,
        drillDate: todayLogical,
        themeKey: body.themeKey || "custom_theme",
        promptText: body.promptText || "BCS Written Constitutional Analysis",
        targetArticles,
        detectedCitations,
        userText,
        aiFeedbackJson: aiFeedback,
      })
      .returning();

    // Increment writtenUsesCount on matching cards
    if (detectedCitations.length > 0) {
      const userCards = await db
        .select({
          id: constitutionCards.id,
          articleRef: constitutionCards.articleRef,
          targetExact: constitutionCards.targetExact,
          writtenUsesCount: constitutionCards.writtenUsesCount,
        })
        .from(constitutionCards)
        .where(eq(constitutionCards.userId, owner.userId));

      const citedLower = new Set(detectedCitations.map((c) => c.toLowerCase()));
      const now = new Date();
      for (const card of userCards) {
        const refMatch = citedLower.has(card.targetExact.toLowerCase());
        if (refMatch) {
          await db
            .update(constitutionCards)
            .set({
              writtenUsesCount: card.writtenUsesCount + 1,
              lastWrittenDate: todayLogical,
              updatedAt: now,
            })
            .where(eq(constitutionCards.id, card.id));
        }
      }
    }

    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      drill: {
        ...saved,
        aiFeedback: saved.aiFeedbackJson ?? null,
        createdAt: saved.createdAt.toISOString(),
      },
      detectedCount: detectedCitations.length,
    });
  } catch (err) {
    console.error("Failed to save constitution written drill:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to save written constitution outline.",
      },
      { status: 500 }
    );
  }
}
