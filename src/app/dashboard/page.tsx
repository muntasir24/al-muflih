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
import { isDueForReview } from "@/lib/exams/types";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyIbadahLogs,
  dailyStudyTasks,
  mcqExamAttempts,
  syllabusHtmlFiles,
  syllabusMcqs,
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

  const [todayIbadahRows, scoreRows, nodeCountRows, mcqRows, attemptCountRows, todayStudyTaskRows, htmlFileCountRows] =
    await Promise.all([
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
        .select({
          mistakeWeight: syllabusMcqs.mistakeWeight,
          nextReviewAt: syllabusMcqs.nextReviewAt,
        })
        .from(syllabusMcqs)
        .where(eq(syllabusMcqs.userId, owner.userId)),
      db
        .select({ value: count() })
        .from(mcqExamAttempts)
        .where(eq(mcqExamAttempts.userId, owner.userId)),
      db
        .select({ isCompleted: dailyStudyTasks.isCompleted })
        .from(dailyStudyTasks)
        .where(
          and(
            eq(dailyStudyTasks.userId, owner.userId),
            eq(dailyStudyTasks.taskDate, todayLogical)
          )
        ),
      db
        .select({ value: count() })
        .from(syllabusHtmlFiles)
        .where(eq(syllabusHtmlFiles.userId, owner.userId)),
    ]);

  const nodeCount = Number(nodeCountRows[0]?.value ?? 0);
  const mcqCount = mcqRows.length;
  const dueTodayCount = mcqRows.filter((m) =>
    isDueForReview(
      m.nextReviewAt ? m.nextReviewAt.toISOString() : null,
      m.mistakeWeight
    )
  ).length;
  const attemptCount = Number(attemptCountRows[0]?.value ?? 0);
  const todayTasksTotal = todayStudyTaskRows.length;
  const todayTasksDone = todayStudyTaskRows.filter((t) => t.isCompleted).length;
  const htmlFileCount = Number(htmlFileCountRows[0]?.value ?? 0);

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
      metric: `${ibadahBreakdown.muminunYesCount}/${MUMINUN_TOTAL}`,
      unit: "Al-Mu'minun",
      subtitle: `${ibadahBreakdown.fardCompletedCount}/5 Wakt · ${streak.currentStreak}d Streak · ${ibadahBreakdown.dailyItemsDoneCount}/${ibadahBreakdown.dailyItemsTotalCount} Surahs/Duas`,
      desc: "Surah Al-Mu'minun (23:1–11) daily audit, Codeforces rating graph (starts at 600), covenant heatmap & Tahajjud window.",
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
      title: "Syllabus & Study",
      metric: String(Math.max(0, nodeCount - 6)),
      unit: "/branches",
      subtitle: `${todayTasksDone}/${todayTasksTotal} Todos Today · ${htmlFileCount} HTML Notes`,
      desc: "6 root subjects, visual tree map, HTML note uploads, auto target chunks, daily todo planner & study rating graph.",
      href: "/syllabus",
      featured: false,
      badge: "✓ LIVE • PHASE 3 v1",
    },
    {
      num: "03",
      title: "AI MCQ & Exams",
      metric: String(mcqCount),
      unit: "/mcqs",
      subtitle: `${attemptCount} Exams · ${dueTodayCount} Due Reviews · Free AI`,
      desc: "AI book scanner (Free API), OMR exam runner, adaptive Mistake Vault & animated Visual Deep-Study.",
      href: "/exams",
      featured: false,
      badge: "✓ LIVE • PHASE 4.5",
    },
    {
      num: "04",
      title: "Heatmap & Review",
      metric: `${streak.totalActiveDays}`,
      unit: "/active days",
      subtitle: "365-Day Grid · Radar · Muhasabah",
      desc: "Unified heatmap, Salah-Anchored Time Blocking, Sleep vs. Tahajjud correlation & export (Phase 4).",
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
          Phase 2 Ibadah, Phase 3 Syllabus Hub &amp; Phase 4.5 AI MCQ Bank &amp; OMR Exams are live.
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
            AL-MU&apos;MINUN:{" "}
            <strong className="text-[#111111]">
              {ibadahBreakdown.muminunYesCount}/{MUMINUN_TOTAL}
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
