import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  userSettings,
  writingDailySessions,
  writingDrafts,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { getDayKeyForLogicalDate } from "@/lib/writing/blueprint-data";
import { countWords, type WritingSelfAuditDTO } from "@/lib/writing/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    id?: string;
    genre?: string;
    subjectCode?: string;
    promptTitle?: string;
    outlineText?: string | null;
    pestelJson?: Record<string, string> | null;
    draftText?: string;
    revisedText?: string | null;
    durationSeconds?: number;
    isBaseline?: boolean;
    selfAuditJson?: WritingSelfAuditDTO | null;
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

  const draftText = body.draftText ?? "";
  const wordCount = countWords(draftText);
  const durationSeconds = Math.max(0, Math.round(body.durationSeconds ?? 0));
  const wpm =
    durationSeconds >= 15
      ? Number(((wordCount / durationSeconds) * 60).toFixed(1))
      : 0;
  const now = new Date();

  let saved;
  if (body.id) {
    const [existing] = await db
      .select()
      .from(writingDrafts)
      .where(
        and(
          eq(writingDrafts.id, body.id),
          eq(writingDrafts.userId, owner.userId)
        )
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Draft not found." }, { status: 404 });
    }

    const nextDraftText = body.draftText !== undefined ? draftText : existing.draftText;
    const nextWords = countWords(nextDraftText);
    const nextDur =
      body.durationSeconds !== undefined ? durationSeconds : existing.durationSeconds;
    const nextWpm =
      nextDur >= 15 ? Number(((nextWords / nextDur) * 60).toFixed(1)) : existing.wpm;

    const [updated] = await db
      .update(writingDrafts)
      .set({
        genre: body.genre ?? existing.genre,
        subjectCode: body.subjectCode ?? existing.subjectCode,
        promptTitle: body.promptTitle?.trim() || existing.promptTitle,
        outlineText:
          body.outlineText !== undefined
            ? body.outlineText
            : existing.outlineText,
        pestelJson:
          body.pestelJson !== undefined ? body.pestelJson : existing.pestelJson,
        draftText: nextDraftText,
        revisedText:
          body.revisedText !== undefined
            ? body.revisedText
            : existing.revisedText,
        wordCount: nextWords,
        durationSeconds: nextDur,
        wpm: nextWpm,
        isBaseline:
          typeof body.isBaseline === "boolean"
            ? body.isBaseline
            : existing.isBaseline,
        selfAuditJson:
          body.selfAuditJson !== undefined
            ? body.selfAuditJson
            : existing.selfAuditJson,
        updatedAt: now,
      })
      .where(eq(writingDrafts.id, existing.id))
      .returning();

    saved = updated;
  } else {
    const [inserted] = await db
      .insert(writingDrafts)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        genre: body.genre ?? "focus_250",
        subjectCode: body.subjectCode ?? "003",
        promptTitle: body.promptTitle?.trim() || "BCS Focus Writing Prompt",
        outlineText: body.outlineText ?? null,
        pestelJson: body.pestelJson ?? null,
        draftText,
        revisedText: body.revisedText ?? null,
        wordCount,
        durationSeconds,
        wpm,
        isBaseline: body.isBaseline ?? false,
        selfAuditJson: body.selfAuditJson ?? null,
      })
      .returning();
    saved = inserted;
  }

  if (saved.wordCount >= 30) {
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
          block3WritingDone: true,
          wordsDrafted: Math.max(existingSession.wordsDrafted, saved.wordCount),
          updatedAt: now,
        })
        .where(eq(writingDailySessions.id, existingSession.id));
    } else {
      await db.insert(writingDailySessions).values({
        userId: owner.userId,
        logDate: todayLogical,
        tier: settings?.writingSettings?.tier ?? "tier_a_60",
        dayTemplate: getDayKeyForLogicalDate(todayLogical),
        block3WritingDone: true,
        wordsDrafted: saved.wordCount,
      });
    }
  }

  await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

  return NextResponse.json({
    ok: true,
    draft: {
      ...saved,
      selfAudit: saved.selfAuditJson ?? null,
      aiDwcf: saved.aiDwcfJson ?? null,
      createdAt: saved.createdAt.toISOString(),
      updatedAt: saved.updatedAt.toISOString(),
    },
  });
}
