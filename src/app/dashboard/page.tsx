import Link from "next/link";
import { and, count, eq, gte } from "drizzle-orm";
import {
  CheckCircle2,
  Settings,
  ArrowRight,
  ArrowUpRight,
  Database,
  Flame,
  MoonStar,
} from "lucide-react";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  computeForgivingStreak,
  computeIbadahScore,
} from "@/lib/ibadah/scoring";
import {
  createEmptyIbadahLog,
  DEFAULT_SUNNAH_RAWATIB,
  type IbadahLogDTO,
} from "@/lib/ibadah/types";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyIbadahLogs,
  duaVault,
  exams,
  syllabusNodes,
} from "@/db/schema";
import { SeedButton } from "./SeedButton";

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

  const [
    todayIbadahRows,
    scoreRows,
    nodeCountRows,
    examCountRows,
    duaCountRows,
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
      .select()
      .from(dailyActivityScores)
      .where(
        and(
          eq(dailyActivityScores.userId, owner.userId),
          gte(dailyActivityScores.logDate, historyStart)
        )
      ),
    db
      .select({ value: count() })
      .from(syllabusNodes)
      .where(eq(syllabusNodes.userId, owner.userId)),
    db
      .select({ value: count() })
      .from(exams)
      .where(eq(exams.userId, owner.userId)),
    db
      .select({ value: count() })
      .from(duaVault)
      .where(eq(duaVault.userId, owner.userId)),
  ]);

  const nodeCount = Number(nodeCountRows[0]?.value ?? 0);
  const examCount = Number(examCountRows[0]?.value ?? 0);
  const duaCount = Number(duaCountRows[0]?.value ?? 0);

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
      }
    : createEmptyIbadahLog(todayLogical);

  const ibadahBreakdown = computeIbadahScore(todayLog, {
    istighfarTarget: settings.istighfarTarget,
    duroodTarget: settings.duroodTarget,
  });

  const streak = computeForgivingStreak(
    scoreRows.map((s) => ({
      logDate: s.logDate,
      ibadahPoints: s.ibadahPoints,
      studyPoints: s.studyPoints,
      bonusPoints: s.bonusPoints,
      totalPoints: s.totalPoints,
      tierAchieved: s.tierAchieved,
    })),
    todayLogical
  );

  const modules = [
    {
      num: "01",
      title: "Daily Ibadah",
      metric: `${ibadahBreakdown.fardCompletedCount}/5`,
      unit: "Wakt today",
      subtitle: `${streak.currentStreak}d Streak · ${ibadahBreakdown.surahCount}/3 Surahs · ${todayLog.istighfarCount}/${settings.istighfarTarget} Istighfar`,
      desc: "1-tap 5 Wakt logger, live Dhaka prayer times & Tahajjud countdown, contribution heatmap, Quran with meaning & Dua Vault.",
      href: "/ibadah",
      featured: true,
      badge:
        ibadahBreakdown.tierAchieved === "bonus"
          ? "★ BONUS TIER ACHIEVED"
          : ibadahBreakdown.tierAchieved === "base"
          ? "✓ BASE TIER COMPLETE"
          : `${settings.city} · ${settings.madhab.toUpperCase()} LIVE`,
    },
    {
      num: "02",
      title: "Syllabus & FSRS",
      metric: String(nodeCount),
      unit: "/topics",
      subtitle: "Bangla · English · GK · DLD",
      desc: "Nested syllabus tree, KaTeX notes, integrated Pomodoro timer, FSRS recall & Mistake Notebook (Phase 3).",
      href: "/syllabus",
      featured: false,
      badge: null,
    },
    {
      num: "03",
      title: "Target Exams",
      metric: String(examCount),
      unit: "/exams",
      subtitle: "Petrobangla · DU · M:N Sync",
      desc: "Real-time SQL readiness calculation, marks weighting toggle, Mock Test log & SVAR Gantt chart (Phase 4).",
      href: "/exams",
      featured: false,
      badge: null,
    },
    {
      num: "04",
      title: "Heatmap & Review",
      metric: String(duaCount),
      unit: "/duas saved",
      subtitle: "365-Day Grid · Radar · Muhasabah",
      desc: "Unified 4-tab heatmap, Salah-Anchored Time Blocking, Sleep vs. Tahajjud correlation & export (Phase 4).",
      href: "/analytics",
      featured: false,
      badge: null,
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <section className="text-center max-w-2xl mx-auto mb-10">
        <span className="badge-emerald text-xs font-mono px-3 py-1 mb-4">
          BISMILLAH • {todayLogical} ({settings.city})
        </span>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
          Assalamu Alaikum, {settings.displayName || owner.name}
        </h1>

        <p className="mt-2 text-sm sm:text-base text-[#52525B]">
          Phase 2 Daily Ibadah is live — 1-tap 5 Wakt logging, Tahajjud countdown, heatmap, Quran reader &amp; Singapore-pinned speed.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/ibadah" className="btn-primary px-5 py-2 text-xs">
            <span>Open Daily Ibadah</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <SeedButton alreadySeeded={nodeCount > 0} />
          <Link href="/settings" className="btn-secondary px-4 py-1.5 text-xs">
            <Settings className="w-3.5 h-3.5" />
            Preferences ({settings.madhab.toUpperCase()})
          </Link>
        </div>
      </section>

      {/* Live Daily Ibadah Quick Status Strip */}
      <section className="card-crisp px-5 py-3.5 mb-8 flex flex-wrap items-center justify-between gap-3 text-xs bg-white">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#15803D]">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            {ibadahBreakdown.fardCompletedCount}/5 WAKT TODAY
          </span>
          <span className="inline-flex items-center gap-1 font-mono font-bold text-[#111111]">
            <Flame className="w-4 h-4 text-[#16A34A]" />
            {streak.currentStreak}d STREAK
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[#52525B]">
            <MoonStar className="w-3.5 h-3.5 text-[#111111]" />
            TAHAJJUD:{" "}
            <strong className="text-[#111111]">
              {todayLog.tahajjudDone ? "DONE" : "PENDING"}
            </strong>
          </span>
        </div>
        <Link
          href="/api/health"
          target="_blank"
          className="inline-flex items-center gap-1 font-mono font-bold text-[#16A34A] hover:underline"
        >
          <Database className="w-3.5 h-3.5" />
          /api/health
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {modules.map((mod) => (
          <div
            key={mod.num}
            className={`flex flex-col justify-between ${
              mod.featured ? "card-featured" : "card-crisp"
            }`}
          >
            <div>
              {mod.featured && (
                <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold text-center py-1.5 tracking-wider uppercase border-b border-[#111111]">
                  ★ LIVE • PHASE 2 IBADAH
                </div>
              )}

              <div className="p-6">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold ${
                      mod.featured ? "text-[#16A34A]" : "text-[#52525B]"
                    }`}
                  >
                    {mod.title}
                  </span>
                  <span className="font-mono text-[11px] text-[#52525B]">
                    {mod.num}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold font-mono text-[#111111]">
                    {mod.metric}
                  </span>
                  <span className="text-xs font-mono text-[#52525B]">
                    {mod.unit}
                  </span>
                </div>

                <p className="text-xs font-bold text-[#111111] mt-2">
                  {mod.subtitle}
                </p>
                <p className="text-xs text-[#52525B] mt-2 leading-relaxed">
                  {mod.desc}
                </p>

                {mod.badge && (
                  <div className="mt-4">
                    <span className="badge-yellow text-[11px] px-2.5 py-1 border border-[#111111]">
                      {mod.badge}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 pt-0">
              <Link
                href={mod.href}
                className={`w-full py-2.5 text-xs ${
                  mod.featured ? "btn-emerald-flat" : "btn-outline-ink"
                }`}
              >
                <span>Open {mod.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
