import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyIbadahLogs,
  quranLogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { computeIbadahScore } from "@/lib/ibadah/scoring";
import {
  createEmptyIbadahLog,
  DEFAULT_SUNNAH_RAWATIB,
  type IbadahLogDTO,
} from "@/lib/ibadah/types";

const createQuranLogSchema = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  surahNumber: z.number().int().min(1).max(114),
  ayahFrom: z.number().int().min(1).max(286),
  ayahTo: z.number().int().min(1).max(286),
  readWithMeaning: z.boolean().default(true),
  reflectionLine: z.string().trim().max(500).optional().nullable(),
  updateBookmark: z.boolean().optional(),
});

const bookmarkSchema = z.object({
  surahNumber: z.number().int().min(1).max(114),
  ayahNumber: z.number().int().min(1).max(286),
});

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createQuranLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Quran log payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const ayahFrom = Math.min(d.ayahFrom, d.ayahTo);
  const ayahTo = Math.max(d.ayahFrom, d.ayahTo);
  const now = new Date();

  const [insertedRows, existingIbadahRows, settingsRows] = await Promise.all([
    db
      .insert(quranLogs)
      .values({
        userId: owner.userId,
        logDate: d.logDate,
        surahNumber: d.surahNumber,
        ayahFrom,
        ayahTo,
        readWithMeaning: d.readWithMeaning,
        reflectionLine: d.reflectionLine?.trim() || null,
      })
      .returning(),
    db
      .select()
      .from(dailyIbadahLogs)
      .where(
        and(
          eq(dailyIbadahLogs.userId, owner.userId),
          eq(dailyIbadahLogs.logDate, d.logDate)
        )
      )
      .limit(1),
    db
      .select({
        istighfarTarget: userSettings.istighfarTarget,
        duroodTarget: userSettings.duroodTarget,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
  ]);

  if (d.updateBookmark !== false) {
    await db
      .update(userSettings)
      .set({
        quranBookmarkSurah: d.surahNumber,
        quranBookmarkAyah: ayahTo,
        updatedAt: now,
      })
      .where(eq(userSettings.userId, owner.userId));
  }

  // Recalculate daily_activity_scores with hasQuranToday = true
  const existingRow = existingIbadahRows[0];
  const dto: IbadahLogDTO = existingRow
    ? {
        logDate: existingRow.logDate,
        hijriDate: existingRow.hijriDate ?? null,
        dayMode: existingRow.dayMode,
        fajr: existingRow.fajr,
        dhuhr: existingRow.dhuhr,
        asr: existingRow.asr,
        maghrib: existingRow.maghrib,
        isha: existingRow.isha,
        sunnahRawatib: {
          ...DEFAULT_SUNNAH_RAWATIB,
          ...(existingRow.sunnahRawatib ?? {}),
        },
        witrDone: existingRow.witrDone,
        duhaDone: existingRow.duhaDone,
        tahajjudDone: existingRow.tahajjudDone,
        qadaCompletedCount: existingRow.qadaCompletedCount,
        surahMulk: existingRow.surahMulk,
        surahMuminun: existingRow.surahMuminun,
        baqarahLast2: existingRow.baqarahLast2,
        istighfarCount: existingRow.istighfarCount,
        duroodCount: existingRow.duroodCount,
        fastingType: existingRow.fastingType,
        jumuahChecklist: existingRow.jumuahChecklist ?? null,
        bedtime: existingRow.bedtime ?? null,
        wakeupTime: existingRow.wakeupTime ?? null,
        zeroDayTag: existingRow.zeroDayTag ?? null,
      }
    : createEmptyIbadahLog(d.logDate);

  const breakdown = computeIbadahScore(
    dto,
    {
      istighfarTarget: settingsRows[0]?.istighfarTarget ?? 100,
      duroodTarget: settingsRows[0]?.duroodTarget ?? 100,
    },
    true
  );

  const [activityRow] = await db
    .insert(dailyActivityScores)
    .values({
      userId: owner.userId,
      logDate: d.logDate,
      ibadahPoints: breakdown.ibadahPoints,
      studyPoints: 0,
      bonusPoints: breakdown.bonusPoints,
      totalPoints: breakdown.ibadahPoints + breakdown.bonusPoints,
      tierAchieved: breakdown.tierAchieved,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [dailyActivityScores.userId, dailyActivityScores.logDate],
      set: {
        ibadahPoints: breakdown.ibadahPoints,
        bonusPoints: breakdown.bonusPoints,
        totalPoints: sql`${breakdown.ibadahPoints} + ${dailyActivityScores.studyPoints} + ${breakdown.bonusPoints}`,
        tierAchieved: breakdown.tierAchieved,
        updatedAt: now,
      },
    })
    .returning();

  const row = insertedRows[0];
  return NextResponse.json({
    quranLog: {
      id: row.id,
      logDate: row.logDate,
      surahNumber: row.surahNumber,
      ayahFrom: row.ayahFrom,
      ayahTo: row.ayahTo,
      readWithMeaning: row.readWithMeaning,
      reflectionLine: row.reflectionLine,
      createdAt: row.createdAt.toISOString(),
    },
    activityScore: {
      logDate: activityRow.logDate,
      ibadahPoints: activityRow.ibadahPoints,
      studyPoints: activityRow.studyPoints,
      bonusPoints: activityRow.bonusPoints,
      totalPoints: activityRow.totalPoints,
      tierAchieved: activityRow.tierAchieved,
    },
  });
}

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bookmarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bookmark" }, { status: 400 });
  }

  await db
    .update(userSettings)
    .set({
      quranBookmarkSurah: parsed.data.surahNumber,
      quranBookmarkAyah: parsed.data.ayahNumber,
      updatedAt: new Date(),
    })
    .where(eq(userSettings.userId, owner.userId));

  return NextResponse.json({
    saved: true,
    surahNumber: parsed.data.surahNumber,
    ayahNumber: parsed.data.ayahNumber,
  });
}

export async function DELETE(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  await db
    .delete(quranLogs)
    .where(and(eq(quranLogs.id, id), eq(quranLogs.userId, owner.userId)));

  return NextResponse.json({ deleted: true });
}
