import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, writingDailySessions } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { getDayKeyForLogicalDate } from "@/lib/writing/blueprint-data";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    logDate?: string;
    tier?: string;
    isFloorMode?: boolean;
    dayTemplate?: string;
    block1InputDone?: boolean;
    block2TranslationDone?: boolean;
    block3WritingDone?: boolean;
    block4AuditDone?: boolean;
    editorialSource?: string | null;
    sentenceFrame?: string | null;
    wordsTranslated?: number;
    wordsDrafted?: number;
    notes?: string | null;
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
  const logDate = body.logDate?.trim() || todayLogical;

  const [existing] = await db
    .select()
    .from(writingDailySessions)
    .where(
      and(
        eq(writingDailySessions.userId, owner.userId),
        eq(writingDailySessions.logDate, logDate)
      )
    )
    .limit(1);

  const now = new Date();
  const defaultTier = settings?.writingSettings?.tier ?? "tier_a_60";
  const defaultDay = getDayKeyForLogicalDate(logDate);

  if (existing) {
    const [updated] = await db
      .update(writingDailySessions)
      .set({
        tier: body.tier ?? existing.tier,
        isFloorMode:
          typeof body.isFloorMode === "boolean"
            ? body.isFloorMode
            : existing.isFloorMode,
        dayTemplate: body.dayTemplate ?? existing.dayTemplate,
        block1InputDone:
          typeof body.block1InputDone === "boolean"
            ? body.block1InputDone
            : existing.block1InputDone,
        block2TranslationDone:
          typeof body.block2TranslationDone === "boolean"
            ? body.block2TranslationDone
            : existing.block2TranslationDone,
        block3WritingDone:
          typeof body.block3WritingDone === "boolean"
            ? body.block3WritingDone
            : existing.block3WritingDone,
        block4AuditDone:
          typeof body.block4AuditDone === "boolean"
            ? body.block4AuditDone
            : existing.block4AuditDone,
        editorialSource:
          body.editorialSource !== undefined
            ? body.editorialSource?.trim() || null
            : existing.editorialSource,
        sentenceFrame:
          body.sentenceFrame !== undefined
            ? body.sentenceFrame?.trim() || null
            : existing.sentenceFrame,
        wordsTranslated:
          typeof body.wordsTranslated === "number"
            ? Math.max(0, Math.round(body.wordsTranslated))
            : existing.wordsTranslated,
        wordsDrafted:
          typeof body.wordsDrafted === "number"
            ? Math.max(0, Math.round(body.wordsDrafted))
            : existing.wordsDrafted,
        notes:
          body.notes !== undefined
            ? body.notes?.trim() || null
            : existing.notes,
        updatedAt: now,
      })
      .where(eq(writingDailySessions.id, existing.id))
      .returning();

    await syncDailyStudyScore(owner.userId, logDate, todayLogical);
    return NextResponse.json({ ok: true, session: updated });
  }

  const [inserted] = await db
    .insert(writingDailySessions)
    .values({
      userId: owner.userId,
      logDate,
      tier: body.tier ?? defaultTier,
      isFloorMode: body.isFloorMode ?? false,
      dayTemplate: body.dayTemplate ?? defaultDay,
      block1InputDone: body.block1InputDone ?? false,
      block2TranslationDone: body.block2TranslationDone ?? false,
      block3WritingDone: body.block3WritingDone ?? false,
      block4AuditDone: body.block4AuditDone ?? false,
      editorialSource: body.editorialSource?.trim() || null,
      sentenceFrame: body.sentenceFrame?.trim() || null,
      wordsTranslated: Math.max(0, Math.round(body.wordsTranslated ?? 0)),
      wordsDrafted: Math.max(0, Math.round(body.wordsDrafted ?? 0)),
      notes: body.notes?.trim() || null,
    })
    .returning();

  await syncDailyStudyScore(owner.userId, logDate, todayLogical);
  return NextResponse.json({ ok: true, session: inserted });
}
