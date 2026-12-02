import { NextRequest, NextResponse } from "next/server";
import { and, count, eq, sql } from "drizzle-orm";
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

const prayerStatusZ = z.enum(["none", "masjid", "on_time", "qada", "missed"]);
const dayModeZ = z.enum(["normal", "low_energy", "travel", "ramadan"]);
const fastingTypeZ = z.enum([
  "none",
  "ramadan",
  "mon_thu",
  "ayyam_al_beed",
  "nafl",
]);

const patchSchema = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hijriDate: z.string().max(80).nullable().optional(),
  dayMode: dayModeZ.optional(),
  fajr: prayerStatusZ.optional(),
  dhuhr: prayerStatusZ.optional(),
  asr: prayerStatusZ.optional(),
  maghrib: prayerStatusZ.optional(),
  isha: prayerStatusZ.optional(),
  markAllFiveStatus: z.enum(["masjid", "on_time", "qada"]).optional(),
  sunnahRawatib: z
    .object({
      fajrPre: z.boolean().optional(),
      dhuhrPre: z.boolean().optional(),
      dhuhrPost: z.boolean().optional(),
      maghribPost: z.boolean().optional(),
      ishaPost: z.boolean().optional(),
    })
    .optional(),
  witrDone: z.boolean().optional(),
  duhaDone: z.boolean().optional(),
  tahajjudDone: z.boolean().optional(),
  qadaCompletedCount: z.number().int().min(0).max(500).optional(),
  qadaDelta: z.number().int().min(-50).max(50).optional(),
  surahMulk: z.boolean().optional(),
  surahMuminun: z.boolean().optional(),
  baqarahLast2: z.boolean().optional(),
  istighfarCount: z.number().int().min(0).max(100000).optional(),
  istighfarDelta: z.number().int().min(-1000).max(1000).optional(),
  duroodCount: z.number().int().min(0).max(100000).optional(),
  duroodDelta: z.number().int().min(-1000).max(1000).optional(),
  fastingType: fastingTypeZ.optional(),
  jumuahChecklist: z
    .object({
      ghusl: z.boolean().optional(),
      surahKahf: z.boolean().optional(),
      earlyMasjid: z.boolean().optional(),
      extraDurood: z.boolean().optional(),
    })
    .optional(),
  bedtime: z.string().max(10).nullable().optional(),
  wakeupTime: z.string().max(10).nullable().optional(),
  zeroDayTag: z.string().max(80).nullable().optional(),
});

function rowToDto(row: typeof dailyIbadahLogs.$inferSelect): IbadahLogDTO {
  return {
    logDate: row.logDate,
    hijriDate: row.hijriDate ?? null,
    dayMode: row.dayMode,
    fajr: row.fajr,
    dhuhr: row.dhuhr,
    asr: row.asr,
    maghrib: row.maghrib,
    isha: row.isha,
    sunnahRawatib: {
      ...DEFAULT_SUNNAH_RAWATIB,
      ...(row.sunnahRawatib ?? {}),
    },
    witrDone: row.witrDone,
    duhaDone: row.duhaDone,
    tahajjudDone: row.tahajjudDone,
    qadaCompletedCount: row.qadaCompletedCount,
    surahMulk: row.surahMulk,
    surahMuminun: row.surahMuminun,
    baqarahLast2: row.baqarahLast2,
    istighfarCount: row.istighfarCount,
    duroodCount: row.duroodCount,
    fastingType: row.fastingType,
    jumuahChecklist: row.jumuahChecklist ?? null,
    bedtime: row.bedtime ?? null,
    wakeupTime: row.wakeupTime ?? null,
    zeroDayTag: row.zeroDayTag ?? null,
  };
}

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dateParam = request.nextUrl.searchParams.get("date");
  if (!dateParam || !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return NextResponse.json(
      { error: "Valid ?date=YYYY-MM-DD is required" },
      { status: 400 }
    );
  }

  const rows = await db
    .select()
    .from(dailyIbadahLogs)
    .where(
      and(
        eq(dailyIbadahLogs.userId, owner.userId),
        eq(dailyIbadahLogs.logDate, dateParam)
      )
    )
    .limit(1);

  const log = rows[0] ? rowToDto(rows[0]) : createEmptyIbadahLog(dateParam);
  return NextResponse.json({ log });
}

/**
 * Race-condition-safe atomic partial upsert for rapid Ibadah updates.
 * Only touches fields present in the patch; uses SQL-level deltas for counters
 * and JSONB merge (||) for nested objects so concurrent clicks never clobber each other.
 */
export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date();

  const fajrVal = data.markAllFiveStatus ?? data.fajr;
  const dhuhrVal = data.markAllFiveStatus ?? data.dhuhr;
  const asrVal = data.markAllFiveStatus ?? data.asr;
  const maghribVal = data.markAllFiveStatus ?? data.maghrib;
  const ishaVal = data.markAllFiveStatus ?? data.isha;

  const insertValues: typeof dailyIbadahLogs.$inferInsert = {
    userId: owner.userId,
    logDate: data.logDate,
    hijriDate: data.hijriDate ?? null,
    dayMode: data.dayMode ?? "normal",
    fajr: fajrVal ?? "none",
    dhuhr: dhuhrVal ?? "none",
    asr: asrVal ?? "none",
    maghrib: maghribVal ?? "none",
    isha: ishaVal ?? "none",
    sunnahRawatib: {
      ...DEFAULT_SUNNAH_RAWATIB,
      ...(data.sunnahRawatib ?? {}),
    },
    witrDone: data.witrDone ?? false,
    duhaDone: data.duhaDone ?? false,
    tahajjudDone: data.tahajjudDone ?? false,
    qadaCompletedCount: Math.max(
      0,
      data.qadaCompletedCount ?? data.qadaDelta ?? 0
    ),
    surahMulk: data.surahMulk ?? false,
    surahMuminun: data.surahMuminun ?? false,
    baqarahLast2: data.baqarahLast2 ?? false,
    istighfarCount: Math.max(
      0,
      data.istighfarCount ?? data.istighfarDelta ?? 0
    ),
    duroodCount: Math.max(0, data.duroodCount ?? data.duroodDelta ?? 0),
    fastingType: data.fastingType ?? "none",
    jumuahChecklist: data.jumuahChecklist ?? null,
    bedtime: data.bedtime ?? null,
    wakeupTime: data.wakeupTime ?? null,
    zeroDayTag: data.zeroDayTag ?? null,
    updatedAt: now,
  };

  // Build partial conflict update set — strictly only fields sent in this request!
  const conflictSet: Record<string, unknown> = {
    updatedAt: now,
  };

  if (data.hijriDate !== undefined) conflictSet.hijriDate = data.hijriDate;
  if (data.dayMode !== undefined) conflictSet.dayMode = data.dayMode;
  if (fajrVal !== undefined) conflictSet.fajr = fajrVal;
  if (dhuhrVal !== undefined) conflictSet.dhuhr = dhuhrVal;
  if (asrVal !== undefined) conflictSet.asr = asrVal;
  if (maghribVal !== undefined) conflictSet.maghrib = maghribVal;
  if (ishaVal !== undefined) conflictSet.isha = ishaVal;

  if (data.sunnahRawatib !== undefined) {
    const patchJson = JSON.stringify(data.sunnahRawatib);
    conflictSet.sunnahRawatib = sql`COALESCE(${dailyIbadahLogs.sunnahRawatib}, '{}'::jsonb) || ${patchJson}::jsonb`;
  }

  if (data.witrDone !== undefined) conflictSet.witrDone = data.witrDone;
  if (data.duhaDone !== undefined) conflictSet.duhaDone = data.duhaDone;
  if (data.tahajjudDone !== undefined)
    conflictSet.tahajjudDone = data.tahajjudDone;

  if (data.qadaDelta !== undefined) {
    conflictSet.qadaCompletedCount = sql`GREATEST(0, ${dailyIbadahLogs.qadaCompletedCount} + ${data.qadaDelta})`;
  } else if (data.qadaCompletedCount !== undefined) {
    conflictSet.qadaCompletedCount = data.qadaCompletedCount;
  }

  if (data.surahMulk !== undefined) conflictSet.surahMulk = data.surahMulk;
  if (data.surahMuminun !== undefined)
    conflictSet.surahMuminun = data.surahMuminun;
  if (data.baqarahLast2 !== undefined)
    conflictSet.baqarahLast2 = data.baqarahLast2;

  if (data.istighfarDelta !== undefined) {
    conflictSet.istighfarCount = sql`GREATEST(0, ${dailyIbadahLogs.istighfarCount} + ${data.istighfarDelta})`;
  } else if (data.istighfarCount !== undefined) {
    conflictSet.istighfarCount = data.istighfarCount;
  }

  if (data.duroodDelta !== undefined) {
    conflictSet.duroodCount = sql`GREATEST(0, ${dailyIbadahLogs.duroodCount} + ${data.duroodDelta})`;
  } else if (data.duroodCount !== undefined) {
    conflictSet.duroodCount = data.duroodCount;
  }

  if (data.fastingType !== undefined)
    conflictSet.fastingType = data.fastingType;

  if (data.jumuahChecklist !== undefined) {
    const patchJson = JSON.stringify(data.jumuahChecklist);
    conflictSet.jumuahChecklist = sql`COALESCE(${dailyIbadahLogs.jumuahChecklist}, '{}'::jsonb) || ${patchJson}::jsonb`;
  }

  if (data.bedtime !== undefined) conflictSet.bedtime = data.bedtime;
  if (data.wakeupTime !== undefined) conflictSet.wakeupTime = data.wakeupTime;
  if (data.zeroDayTag !== undefined) conflictSet.zeroDayTag = data.zeroDayTag;

  // Execute atomic upsert + settings/quran check in parallel
  const [upsertedRows, settingsRows, quranCountRows] = await Promise.all([
    db
      .insert(dailyIbadahLogs)
      .values(insertValues)
      .onConflictDoUpdate({
        target: [dailyIbadahLogs.userId, dailyIbadahLogs.logDate],
        set: conflictSet,
      })
      .returning(),
    db
      .select({
        istighfarTarget: userSettings.istighfarTarget,
        duroodTarget: userSettings.duroodTarget,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
    db
      .select({ value: count() })
      .from(quranLogs)
      .where(
        and(
          eq(quranLogs.userId, owner.userId),
          eq(quranLogs.logDate, data.logDate)
        )
      ),
  ]);

  const savedRow = upsertedRows[0];
  const savedDto = rowToDto(savedRow);
  const targets = {
    istighfarTarget: settingsRows[0]?.istighfarTarget ?? 100,
    duroodTarget: settingsRows[0]?.duroodTarget ?? 100,
  };
  const hasQuranToday = Number(quranCountRows[0]?.value ?? 0) > 0;

  const breakdown = computeIbadahScore(savedDto, targets, hasQuranToday);

  // Atomic heatmap ledger upsert preserving existing studyPoints & subjectMinutes
  const [activityRow] = await db
    .insert(dailyActivityScores)
    .values({
      userId: owner.userId,
      logDate: data.logDate,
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

  return NextResponse.json({
    log: savedDto,
    activityScore: {
      logDate: activityRow.logDate,
      ibadahPoints: activityRow.ibadahPoints,
      studyPoints: activityRow.studyPoints,
      bonusPoints: activityRow.bonusPoints,
      totalPoints: activityRow.totalPoints,
      tierAchieved: activityRow.tierAchieved,
    },
    breakdown,
  });
}
