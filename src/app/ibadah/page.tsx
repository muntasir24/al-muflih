import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { dailyActivityScores, dailyIbadahLogs } from "@/db/schema";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { fetchMonthlyPrayerCalendar } from "@/lib/ibadah/aladhan";
import {
  computeMuminunStats,
  getSadaqahWindowInfo,
} from "@/lib/ibadah/scoring";
import {
  createEmptyIbadahLog,
  normalizeDailyItemsCompleted,
  normalizeDailyItemsConfig,
  normalizeMuminunAudit,
  normalizeScoringRules,
  type ActivityScoreDTO,
  type AlAdhanDayData,
  type IbadahLogDTO,
  type MuminunHistoryPoint,
} from "@/lib/ibadah/types";
import { loadUserPlaylists } from "@/lib/ibadah/playlists-server";
import { IbadahWorkspace } from "@/components/ibadah/IbadahWorkspace";

export const dynamic = "force-dynamic";

function subtractDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - days));
  return dt.toISOString().slice(0, 10);
}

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

export default async function IbadahPage() {
  const { owner, settings } = await getOwnerWithSettings();

  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );
  const historyStart = subtractDaysIso(todayLogical, 125);
  const chartStart = subtractDaysIso(todayLogical, 35);
  const [yearStr, monthStr] = todayLogical.split("-");

  const [allRecentRows, scoreRows, calendarDays, initialPlaylists] = await Promise.all([
    db
      .select()
      .from(dailyIbadahLogs)
      .where(
        and(
          eq(dailyIbadahLogs.userId, owner.userId),
          gte(dailyIbadahLogs.logDate, historyStart)
        )
      ),
    db
      .select()
      .from(dailyActivityScores)
      .where(
        and(
          eq(dailyActivityScores.userId, owner.userId),
          gte(dailyActivityScores.logDate, historyStart)
        )
      ),
    fetchMonthlyPrayerCalendar({
      city: settings.city,
      country: settings.country,
      method: settings.calculationMethod,
      madhab: settings.madhab,
      year: Number(yearStr),
      month: Number(monthStr),
      timeoutMs: 2500,
    }).catch((): Record<string, AlAdhanDayData> | null => null),
    loadUserPlaylists(owner.userId),
  ]);

  const todayRow = allRecentRows.find((r) => r.logDate === todayLogical);
  const initialLog: IbadahLogDTO = todayRow
    ? rowToDto(todayRow)
    : createEmptyIbadahLog(todayLogical);

  const initialRecentLogs: IbadahLogDTO[] = allRecentRows
    .filter((r) => r.logDate >= chartStart)
    .map(rowToDto);

  const initialMuminunHistory: MuminunHistoryPoint[] = allRecentRows.map((r) => {
    const normalized = normalizeMuminunAudit(r.muminunAudit);
    const sActive = getSadaqahWindowInfo(
      settings.lastSadaqahDate,
      r.logDate
    ).active;
    const stats = computeMuminunStats(normalized, sActive);
    return {
      logDate: r.logDate,
      yesCount: stats.yesCount,
      noCount: stats.noCount,
      answeredCount: stats.answeredCount,
    };
  });

  const initialScores: ActivityScoreDTO[] = scoreRows.map((s) => ({
    logDate: s.logDate,
    ibadahPoints: s.ibadahPoints,
    studyPoints: s.studyPoints,
    bonusPoints: s.bonusPoints,
    totalPoints: s.totalPoints,
    tierAchieved: s.tierAchieved,
  }));

  const scoringRules = normalizeScoringRules(settings.ibadahScoringRules);
  const dailyItemsConfig = normalizeDailyItemsConfig(settings.dailyItemsConfig);

  return (
    <IbadahWorkspace
      todayLogical={todayLogical}
      settings={{
        displayName: settings.displayName,
        timezone: settings.timezone,
        city: settings.city,
        country: settings.country,
        madhab: settings.madhab,
        calculationMethod: settings.calculationMethod,
        dayCutoffHour: settings.dayCutoffHour,
        lastSadaqahDate: settings.lastSadaqahDate ?? null,
        muminunQuestions: settings.muminunQuestions ?? null,
        ibadahScoringRules: scoringRules,
        dailyItemsConfig,
        ramadanMode: settings.ramadanMode,
      }}
      initialLog={initialLog}
      initialScores={initialScores}
      initialMuminunHistory={initialMuminunHistory}
      initialRecentLogs={initialRecentLogs}
      initialCalendarDays={calendarDays}
      initialPlaylists={initialPlaylists}
    />
  );
}
