import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  userSettings,
  writingBackTranslations,
  writingDailySessions,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { getDayKeyForLogicalDate } from "@/lib/writing/blueprint-data";
import { evaluateTranslationWithGemini } from "@/lib/writing/gemini-writing";
import { checkBanglaPromito, countWords } from "@/lib/writing/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      mode?: "back_translation" | "b_to_e" | "e_to_b";
      register?: string;
      title?: string;
      sourceEnglish?: string;
      banglaDraft?: string;
      backTranslatedEnglish?: string;
      status?: "stage1_read" | "stage2_bn" | "stage3_waiting" | "stage4_audited";
      auditNotes?: string | null;
      useAiAudit?: boolean;
    };

    const [settings] = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
        writingSettings: userSettings.writingSettings,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);

    const todayLogical = getLogicalDateString(
      settings?.timezone ?? "Asia/Dhaka",
      settings?.dayCutoffHour ?? 4
    );

    const mode = body.mode ?? "back_translation";
    const sourceEnglish = body.sourceEnglish ?? "";
    const banglaDraft = body.banglaDraft ?? "";
    const backTranslatedEnglish = body.backTranslatedEnglish ?? "";
    const promitoWarnings = checkBanglaPromito(banglaDraft);
    const wordCount =
      mode === "e_to_b"
        ? countWords(banglaDraft)
        : countWords(backTranslatedEnglish || banglaDraft || sourceEnglish);

    let aiEvaluation: Awaited<
      ReturnType<typeof evaluateTranslationWithGemini>
    > | null = null;
    if (body.useAiAudit) {
      const src =
        mode === "b_to_e" ? banglaDraft : sourceEnglish || banglaDraft;
      const attempt =
        mode === "e_to_b"
          ? banglaDraft
          : backTranslatedEnglish || sourceEnglish;
      if (src.trim() && attempt.trim()) {
        aiEvaluation = await evaluateTranslationWithGemini(owner.userId, {
          mode,
          sourceText: src,
          userTranslation: attempt,
        });
      }
    }

    const now = new Date();
    let savedRow;

    if (body.id) {
      const [updated] = await db
        .update(writingBackTranslations)
        .set({
          mode,
          register: body.register?.trim() || "editorial",
          title: body.title?.trim() || "Untitled Translation",
          sourceEnglish,
          banglaDraft,
          backTranslatedEnglish,
          status: body.status ?? "stage2_bn",
          auditNotes:
            body.auditNotes !== undefined
              ? body.auditNotes?.trim() || null
              : undefined,
          wordCount,
          promitoWarningsJson: promitoWarnings,
          updatedAt: now,
        })
        .where(
          and(
            eq(writingBackTranslations.id, body.id),
            eq(writingBackTranslations.userId, owner.userId)
          )
        )
        .returning();

      if (!updated) {
        return NextResponse.json(
          { error: "Translation entry not found." },
          { status: 404 }
        );
      }
      savedRow = updated;
    } else {
      const [inserted] = await db
        .insert(writingBackTranslations)
        .values({
          userId: owner.userId,
          logDate: todayLogical,
          mode,
          register: body.register?.trim() || "editorial",
          title: body.title?.trim() || "Untitled Translation",
          sourceEnglish,
          banglaDraft,
          backTranslatedEnglish,
          status: body.status ?? "stage1_read",
          auditNotes: body.auditNotes?.trim() || null,
          wordCount,
          promitoWarningsJson: promitoWarnings,
        })
        .returning();
      savedRow = inserted;
    }

    if (savedRow.status === "stage4_audited") {
      const [existingSession] = await db
        .select()
        .from(writingDailySessions)
        .where(
          and(
            eq(writingDailySessions.userId, owner.userId),
            eq(writingDailySessions.logDate, todayLogical)
          )
        )
        .limit(1);

      if (existingSession) {
        await db
          .update(writingDailySessions)
          .set({
            block2TranslationDone: true,
            wordsTranslated: existingSession.wordsTranslated + wordCount,
            updatedAt: now,
          })
          .where(eq(writingDailySessions.id, existingSession.id));
      } else {
        await db.insert(writingDailySessions).values({
          userId: owner.userId,
          logDate: todayLogical,
          tier: settings?.writingSettings?.tier ?? "tier_a_60",
          dayTemplate: getDayKeyForLogicalDate(todayLogical),
          block2TranslationDone: true,
          wordsTranslated: wordCount,
        });
      }
    }

    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      item: {
        ...savedRow,
        promitoWarnings: savedRow.promitoWarningsJson ?? [],
        createdAt: savedRow.createdAt.toISOString(),
        updatedAt: savedRow.updatedAt.toISOString(),
      },
      aiEvaluation,
    });
  } catch (err) {
    console.error("Back-translation save error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save translation.",
      },
      { status: 500 }
    );
  }
}
