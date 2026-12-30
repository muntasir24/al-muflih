import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyIbadahLogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner, invalidateOwnerSettingsCache } from "@/lib/auth/owner";
import {
  computeIbadahScore,
  computeMuminunStats,
  getSadaqahWindowInfo,
} from "@/lib/ibadah/scoring";
import {
  createEmptyIbadahLog,
  DEFAULT_MUMINUN_AUDIT,
  normalizeDailyItemsCompleted,
  normalizeDailyItemsConfig,
  normalizeMuminunAudit,
  normalizeScoringRules,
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
const auditAnswerZ = z.enum(["yes", "no"]).nullable();

const patchSchema = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hijriDate: z.string().max(80).nullable().optional(),
  dayMode: dayModeZ.optional(),
  fajr: prayerStatusZ.optional(),
  dhuhr: prayerStatusZ.optional(),
  asr: prayerStatusZ.optional(),
  maghrib: prayerStatusZ.optional(),
  isha: prayerStatusZ.optional(),
  markAllFiveStatus: z.enum(["masjid", "on_time", "qada", "missed"]).optional(),
  tahajjudDone: z.boolean().optional(),
  surahMulk: z.boolean().optional(),
  surahMuminun: z.boolean().optional(),
  baqarahLast2: z.boolean().optional(),
  dailyItemsCompleted: z.record(z.string().max(60), z.boolean()).optional(),
  muminunAudit: z
    .object({
      khushuSalah: auditAnswerZ.optional(),
      avoidIdleTalk: auditAnswerZ.optional(),
      monthlySadaqah: auditAnswerZ.optional(),
      guardChastity: auditAnswerZ.optional(),
      avoidTransgression: auditAnswerZ.optional(),
      trustsCovenants: auditAnswerZ.optional(),
      guardPrayers: auditAnswerZ.optional(),
      fearfulHearts: auditAnswerZ.optional(),
    })
    .optional(),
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
    tahajjudDone: row.tahajjudDone,
    surahMulk: row.surahMulk,
    surahMuminun: row.surahMuminun,
    baqarahLast2: row.baqarahLast2,
    dailyItemsCompleted: normalizeDailyItemsCompleted(row.dailyItemsCompleted, {
      surahMulk: row.surahMulk,
      surahMuminun: row.surahMuminun,
      baqarahLast2: row.baqarahLast2,
    }),
    muminunAudit: normalizeMuminunAudit(row.muminunAudit),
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
    tahajjudDone: data.tahajjudDone ?? false,
    surahMulk: data.dailyItemsCompleted?.surah_mulk ?? data.surahMulk ?? false,
    surahMuminun:
      data.dailyItemsCompleted?.surah_muminun ?? data.surahMuminun ?? false,
    baqarahLast2:
      data.dailyItemsCompleted?.baqarah_last_2 ?? data.baqarahLast2 ?? false,
    dailyItemsCompleted: data.dailyItemsCompleted ?? {},
    muminunAudit: {
      ...DEFAULT_MUMINUN_AUDIT,
      ...(data.muminunAudit ?? {}),
    },
    fastingType: data.fastingType ?? "none",
    jumuahChecklist: data.jumuahChecklist ?? null,
    bedtime: data.bedtime ?? null,
    wakeupTime: data.wakeupTime ?? null,
    zeroDayTag: data.zeroDayTag ?? null,
    updatedAt: now,
  };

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

  if (data.tahajjudDone !== undefined)
    conflictSet.tahajjudDone = data.tahajjudDone;
  if (data.surahMulk !== undefined) conflictSet.surahMulk = data.surahMulk;
  if (data.surahMuminun !== undefined)
    conflictSet.surahMuminun = data.surahMuminun;
  if (data.baqarahLast2 !== undefined)
    conflictSet.baqarahLast2 = data.baqarahLast2;

  if (data.dailyItemsCompleted !== undefined) {
    const patchJson = JSON.stringify(data.dailyItemsCompleted);
    conflictSet.dailyItemsCompleted = sql`COALESCE(${dailyIbadahLogs.dailyItemsCompleted}, '{}'::jsonb) || ${patchJson}::jsonb`;
    if (data.dailyItemsCompleted.surah_mulk !== undefined) {
      conflictSet.surahMulk = data.dailyItemsCompleted.surah_mulk;
    }
    if (data.dailyItemsCompleted.surah_muminun !== undefined) {
      conflictSet.surahMuminun = data.dailyItemsCompleted.surah_muminun;
    }
    if (data.dailyItemsCompleted.baqarah_last_2 !== undefined) {
      conflictSet.baqarahLast2 = data.dailyItemsCompleted.baqarah_last_2;
    }
  }

  if (data.muminunAudit !== undefined) {
    const patchJson = JSON.stringify(data.muminunAudit);
    conflictSet.muminunAudit = sql`COALESCE(${dailyIbadahLogs.muminunAudit}, '{}'::jsonb) || ${patchJson}::jsonb`;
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

  let updatedLastSadaqahDate: string | null | undefined = undefined;
  if (data.muminunAudit?.monthlySadaqah === "yes") {
    updatedLastSadaqahDate = data.logDate;
  } else if (data.muminunAudit?.monthlySadaqah === "no") {
    updatedLastSadaqahDate = null;
  }

  const [upsertedRows, settingsRows] = await Promise.all([
    db
      .insert(dailyIbadahLogs)
      .values(insertValues)
      .onConflictDoUpdate({
        target: [dailyIbadahLogs.userId, dailyIbadahLogs.logDate],
        set: conflictSet,
      })
      .returning(),
    updatedLastSadaqahDate !== undefined
      ? db
          .update(userSettings)
          .set({
            lastSadaqahDate: updatedLastSadaqahDate,
            updatedAt: now,
          })
          .where(eq(userSettings.userId, owner.userId))
          .returning({
            lastSadaqahDate: userSettings.lastSadaqahDate,
            ibadahScoringRules: userSettings.ibadahScoringRules,
            dailyItemsConfig: userSettings.dailyItemsConfig,
          })
      : db
          .select({
            lastSadaqahDate: userSettings.lastSadaqahDate,
            ibadahScoringRules: userSettings.ibadahScoringRules,
            dailyItemsConfig: userSettings.dailyItemsConfig,
          })
          .from(userSettings)
          .where(eq(userSettings.userId, owner.userId))
          .limit(1),
  ]);

  const savedDto = rowToDto(upsertedRows[0]);
  if (updatedLastSadaqahDate !== undefined) {
    invalidateOwnerSettingsCache(owner.userId);
  }
  const lastSadaqahDate = settingsRows[0]?.lastSadaqahDate ?? null;
  const sadaqahActive = getSadaqahWindowInfo(
    lastSadaqahDate,
    data.logDate
  ).active;
  const rules = normalizeScoringRules(settingsRows[0]?.ibadahScoringRules);
  const dailyItems = normalizeDailyItemsConfig(
    settingsRows[0]?.dailyItemsConfig
  );
  const breakdown = computeIbadahScore(
    savedDto,
    sadaqahActive,
    rules,
    false,
    dailyItems
  );
  const muminunStats = computeMuminunStats(savedDto.muminunAudit, sadaqahActive);

  const [activityRow] = await db
    .insert(dailyActivityScores)
    .values({
      userId: owner.userId,
      logDate: data.logDate,
      ibadahPoints: breakdown.ibadahPoints,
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
        totalPoints: breakdown.ibadahPoints + breakdown.bonusPoints,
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
      bonusPoints: activityRow.bonusPoints,
      totalPoints: activityRow.totalPoints,
      tierAchieved: activityRow.tierAchieved,
    },
    muminunStats,
    lastSadaqahDate,
    breakdown,
  });
}
