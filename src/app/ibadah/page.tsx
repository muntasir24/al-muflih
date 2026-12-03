import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyIbadahLogs,
  duaVault,
  quranLogs,
} from "@/db/schema";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { fetchMonthlyPrayerCalendar } from "@/lib/ibadah/aladhan";
import {
  computeMuminunStats,
  getSadaqahWindowInfo,
} from "@/lib/ibadah/scoring";
import {
  createEmptyIbadahLog,
  normalizeMuminunAudit,
  type ActivityScoreDTO,
  type AlAdhanDayData,
  type DuaDTO,
  type IbadahLogDTO,
  type MuminunHistoryPoint,
  type QuranLogDTO,
} from "@/lib/ibadah/types";
import { IbadahWorkspace } from "@/components/ibadah/IbadahWorkspace";

export const dynamic = "force-dynamic";

function subtractDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - days));
  return dt.toISOString().slice(0, 10);
}

export default async function IbadahPage() {
  const { owner, settings } = await getOwnerWithSettings();

  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );
  const historyStart = subtractDaysIso(todayLogical, 125);
  const [yearStr, monthStr] = todayLogical.split("-");

  const [
    todayLogRows,
    muminunRows,
    scoreRows,
    recentQuranRows,
    duaRows,
    calendarDays,
  ] = await Promise.all([
    db
      .select()
      .from(dailyIbadahLogs)
      .where(
        and(
          eq(dailyIbadahLogs.userId, owner.userId),
          eq(dailyIbadahLogs.logDate, todayLogical)
        )
      )
      .limit(1),
    db
      .select({
        logDate: dailyIbadahLogs.logDate,
        muminunAudit: dailyIbadahLogs.muminunAudit,
      })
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
    db
      .select()
      .from(quranLogs)
      .where(eq(quranLogs.userId, owner.userId))
      .orderBy(desc(quranLogs.createdAt))
      .limit(20),
    db
      .select()
      .from(duaVault)
      .where(eq(duaVault.userId, owner.userId))
      .orderBy(desc(duaVault.isPinned), desc(duaVault.createdAt)),
    fetchMonthlyPrayerCalendar({
      city: settings.city,
      country: settings.country,
      method: settings.calculationMethod,
      madhab: settings.madhab,
      year: Number(yearStr),
      month: Number(monthStr),
      timeoutMs: 2500,
    }).catch((): Record<string, AlAdhanDayData> | null => null),
  ]);

  const row = todayLogRows[0];
  const initialLog: IbadahLogDTO = row
    ? {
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
        muminunAudit: normalizeMuminunAudit(row.muminunAudit),
        fastingType: row.fastingType,
        jumuahChecklist: row.jumuahChecklist ?? null,
        bedtime: row.bedtime ?? null,
        wakeupTime: row.wakeupTime ?? null,
        zeroDayTag: row.zeroDayTag ?? null,
      }
    : createEmptyIbadahLog(todayLogical);

  const initialMuminunHistory: MuminunHistoryPoint[] = muminunRows.map((r) => {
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

  const initialQuranLogs: QuranLogDTO[] = recentQuranRows.map((q) => ({
    id: q.id,
    logDate: q.logDate,
    surahNumber: q.surahNumber,
    ayahFrom: q.ayahFrom,
    ayahTo: q.ayahTo,
    readWithMeaning: q.readWithMeaning,
    reflectionLine: q.reflectionLine,
    createdAt: q.createdAt.toISOString(),
  }));

  const initialDuas: DuaDTO[] = duaRows.map((d) => ({
    id: d.id,
    title: d.title,
    arabicText: d.arabicText,
    transliteration: d.transliteration,
    meaningBn: d.meaningBn,
    meaningEn: d.meaningEn,
    category: d.category,
    isPinned: d.isPinned,
    createdAt: d.createdAt.toISOString(),
  }));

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
        quranTranslationBnId: settings.quranTranslationBnId,
        quranTranslationEnId: settings.quranTranslationEnId,
        quranBookmarkSurah: settings.quranBookmarkSurah,
        quranBookmarkAyah: settings.quranBookmarkAyah,
        ramadanMode: settings.ramadanMode,
      }}
      initialLog={initialLog}
      initialScores={initialScores}
      initialMuminunHistory={initialMuminunHistory}
      initialQuranLogs={initialQuranLogs}
      initialDuas={initialDuas}
      initialCalendarDays={calendarDays}
    />
  );
}
