import Link from "next/link";
import { and, eq, gte } from "drizzle-orm";
import {
  CheckCircle2,
  Settings,
  ArrowRight,
  ArrowUpRight,
  Database,
  Flame,
  MoonStar,
  PlaySquare,
} from "lucide-react";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  computeForgivingStreak,
  computeIbadahScore,
  getSadaqahWindowInfo,
  MUMINUN_TOTAL,
} from "@/lib/ibadah/scoring";
import {
  createEmptyIbadahLog,
  normalizeDailyItemsCompleted,
  normalizeDailyItemsConfig,
  normalizeMuminunAudit,
  normalizeScoringRules,
  type IbadahLogDTO,
} from "@/lib/ibadah/types";
import { loadUserPlaylists } from "@/lib/ibadah/playlists-server";
import { db } from "@/db";
import { dailyActivityScores, dailyIbadahLogs } from "@/db/schema";

export const dynamic = "force-dynamic";

function subtractDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - days));
  return dt.toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const { owner, settings } = await getOwnerWithSettings();

  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );
  const historyStart = subtractDaysIso(todayLogical, 125);

  const [todayIbadahRows, scoreRows, playlists] = await Promise.all([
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
      .select()
      .from(dailyActivityScores)
      .where(
        and(
          eq(dailyActivityScores.userId, owner.userId),
          gte(dailyActivityScores.logDate, historyStart)
        )
      ),
    loadUserPlaylists(owner.userId),
  ]);

  const row = todayIbadahRows[0];
  const todayLog: IbadahLogDTO = row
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
        dailyItemsCompleted: normalizeDailyItemsCompleted(
          row.dailyItemsCompleted,
          {
            surahMulk: row.surahMulk,
            surahMuminun: row.surahMuminun,
            baqarahLast2: row.baqarahLast2,
          }
        ),
        muminunAudit: normalizeMuminunAudit(row.muminunAudit),
        fastingType: row.fastingType,
        jumuahChecklist: row.jumuahChecklist ?? null,
        bedtime: row.bedtime ?? null,
        wakeupTime: row.wakeupTime ?? null,
        zeroDayTag: row.zeroDayTag ?? null,
      }
    : createEmptyIbadahLog(todayLogical);

  const sadaqahActive = getSadaqahWindowInfo(
    settings.lastSadaqahDate,
    todayLogical
  ).active;
  const dailyItemsConfig = normalizeDailyItemsConfig(settings.dailyItemsConfig);
  const ibadahBreakdown = computeIbadahScore(
    todayLog,
    sadaqahActive,
    normalizeScoringRules(settings.ibadahScoringRules),
    false,
    dailyItemsConfig
  );

  const streak = computeForgivingStreak(
    scoreRows.map((s) => ({
      logDate: s.logDate,
      ibadahPoints: s.ibadahPoints,
      bonusPoints: s.bonusPoints,
      totalPoints: s.totalPoints,
      tierAchieved: s.tierAchieved,
    })),
    todayLogical
  );

  const totalEpisodes = playlists.reduce((sum, p) => sum + p.totalCount, 0);
  const completedEpisodes = playlists.reduce(
    (sum, p) => sum + p.completedCount,
    0
  );

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-[#111111] pb-5">
        <div>
          <span className="badge-emerald text-xs font-mono px-3 py-1">
            BISMILLAH • {todayLogical} ({settings.city})
          </span>
          <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            Assalamu Alaikum, {settings.displayName || owner.name}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#52525B]">
            Your calm, distraction-free daily Ibadah &amp; spiritual accountability overview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/api/health"
            target="_blank"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-bold border border-[#111111] bg-white text-[#16A34A] hover:bg-[#ECFDF3]"
          >
            <Database className="w-3.5 h-3.5" />
            /api/health
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <Link href="/settings" className="btn-secondary px-4 py-1.5 text-xs">
            <Settings className="w-3.5 h-3.5" />
            Preferences ({settings.madhab.toUpperCase()})
          </Link>
        </div>
      </section>

      {/* Main Ibadah Status Banner */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#ECFDF3] border-2 border-[#16A34A] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="bg-[#16A34A] text-white font-mono text-[10px] font-extrabold px-2.5 py-1 uppercase tracking-wider">
              DAILY IBADAH
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#14532D]">
              Daily Ibadah &amp; Spiritual Covenant
            </h2>
            <span className="badge-yellow text-[10px] px-2 py-0.5 border border-[#111111]">
              {ibadahBreakdown.tierAchieved === "bonus"
                ? "★ BONUS TIER ACHIEVED"
                : ibadahBreakdown.tierAchieved === "base"
                ? "✓ BASE TIER COMPLETE"
                : `${settings.city} · ${settings.madhab.toUpperCase()}`}
            </span>
          </div>

          <Link href="/ibadah" className="btn-emerald-flat px-4 py-2 text-xs">
            <span>Open Daily Ibadah</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 4 Live KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-featured bg-white p-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#52525B]">
              <span>5 WAKT SALAH</span>
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold font-mono text-[#111111]">
              {ibadahBreakdown.fardCompletedCount}
              <span className="text-sm text-[#52525B]">/5</span>
            </div>
            <p className="mt-1 text-[11px] text-[#52525B]">
              Fajr · Dhuhr · Asr · Maghrib · Isha
            </p>
          </div>

          <div className="card-crisp bg-white p-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#52525B]">
              <span>AL-MU&apos;MINUN</span>
              <MoonStar className="w-4 h-4 text-[#111111]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold font-mono text-[#111111]">
              {ibadahBreakdown.muminunYesCount}
              <span className="text-sm text-[#52525B]">/{MUMINUN_TOTAL}</span>
            </div>
            <p className="mt-1 text-[11px] text-[#52525B]">
              Surah Al-Mu&apos;minun (23:1–11) daily audit
            </p>
          </div>

          <div className="card-crisp bg-white p-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#52525B]">
              <span>SURAHS &amp; DUAS</span>
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold font-mono text-[#111111]">
              {ibadahBreakdown.dailyItemsDoneCount}
              <span className="text-sm text-[#52525B]">
                /{ibadahBreakdown.dailyItemsTotalCount}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#52525B]">
              Daily Surahs, Adhkar &amp; Tafseer playlists
            </p>
          </div>

          <div className="card-crisp bg-white p-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#52525B]">
              <span>IBADAH STREAK</span>
              <Flame className="w-4 h-4 text-[#16A34A]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold font-mono text-[#16A34A]">
              {streak.currentStreak}d
            </div>
            <p className="mt-1 text-[11px] text-[#52525B]">
              {streak.totalActiveDays} active days · Best {streak.bestStreak}d
            </p>
          </div>
        </div>
      </section>

      {/* 3 Quick-Access Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        <div className="card-crisp bg-white p-5 flex flex-col justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#15803D]">
              01 • PRAYER &amp; AUDIT
            </span>
            <h3 className="mt-1 text-base font-extrabold text-[#111111]">
              Daily Ibadah Tracker
            </h3>
            <p className="mt-1.5 text-xs text-[#52525B] leading-relaxed">
              Log 5 Wakt Salah, Tahajjud, Surah Al-Mu&apos;minun (23:1–11), Sunnah fasting, and inspect your Ibadah Rating Graph &amp; Heatmap.
            </p>
          </div>
          <Link href="/ibadah" className="btn-emerald-flat py-2.5 text-xs w-full">
            <span>Open Daily Ibadah</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="card-crisp bg-white p-5 flex flex-col justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#52525B]">
              02 • QURAN TAFSEER
            </span>
            <h3 className="mt-1 text-base font-extrabold text-[#111111] flex items-center gap-2">
              <PlaySquare className="w-4 h-4 text-[#16A34A]" />
              Quran Tafseer Playlists
            </h3>
            <p className="mt-1.5 text-xs text-[#52525B] leading-relaxed">
              {playlists.length} active playlist{playlists.length === 1 ? "" : "s"} ·{" "}
              <strong className="text-[#111111]">
                {completedEpisodes}/{totalEpisodes}
              </strong>{" "}
              episodes completed.
            </p>
          </div>
          <Link href="/ibadah" className="btn-outline-ink py-2.5 text-xs w-full">
            <span>Continue Listening</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="card-crisp bg-white p-5 flex flex-col justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#52525B]">
              03 • PREFERENCES
            </span>
            <h3 className="mt-1 text-base font-extrabold text-[#111111]">
              Prayer &amp; Audit Settings
            </h3>
            <p className="mt-1.5 text-xs text-[#52525B] leading-relaxed">
              Unlock accidental Surah Al-Mu&apos;minun taps, customize daily Surahs &amp; Duas, or update City, Madhab, and 4:00 AM cutoff.
            </p>
          </div>
          <Link href="/settings" className="btn-outline-ink py-2.5 text-xs w-full">
            <span>Open Settings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </main>
  );
}
