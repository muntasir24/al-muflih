import Link from "next/link";
import { and, count, eq, gte } from "drizzle-orm";
import {
  CheckCircle2,
  Settings,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Database,
  Flame,
  Gauge,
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
import { normalizeDesiredRetention } from "@/lib/exams/fsrs";
import {
  ALL_UTTORON_PARTS,
  getActiveAndUpcomingUttoronItems,
} from "@/lib/uttoron/part1-blueprint";
import { db } from "@/db";
import {
  constitutionCards,
  constitutionSliceProgress,
  dailyActivityScores,
  dailyIbadahLogs,
  dailyStudyTasks,
  mcqExamAttempts,
  newspaperDailyLogs,
  newspaperTopics,
  syllabusHtmlFiles,
  syllabusMcqs,
  syllabusNodes,
  uttoronCourseLogs,
  vivaDailySessions,
  vivaDossierEntries,
  vivaMockBoards,
  vocabCards,
  writingCollocationCards,
  writingDailySessions,
  writingDrafts,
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

  const [todayIbadahRows, scoreRows, nodeCountRows, mcqRows, attemptCountRows, todayStudyTaskRows, htmlFileCountRows, uttoronRows, vocabRows, constitutionRows, constitutionSliceRows, writingSessionRows, writingColRows, writingDraftCountRows, vivaSessionRows, vivaDossierRows, vivaBoardCountRows, newsLogRows, newsTopicRows] =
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
          fsrsState: syllabusMcqs.fsrsState,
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
      db
        .select()
        .from(uttoronCourseLogs)
        .where(eq(uttoronCourseLogs.userId, owner.userId)),
      db
        .select({
          fsrsState: vocabCards.fsrsState,
          nextReviewAt: vocabCards.nextReviewAt,
          productiveUsesCount: vocabCards.productiveUsesCount,
        })
        .from(vocabCards)
        .where(eq(vocabCards.userId, owner.userId)),
      db
        .select({
          fsrsState: constitutionCards.fsrsState,
          nextReviewAt: constitutionCards.nextReviewAt,
        })
        .from(constitutionCards)
        .where(eq(constitutionCards.userId, owner.userId)),
      db
        .select({
          bareTextRead: constitutionSliceProgress.bareTextRead,
          cardsEncoded: constitutionSliceProgress.cardsEncoded,
          mcqVerified: constitutionSliceProgress.mcqVerified,
          writtenBridgeDone: constitutionSliceProgress.writtenBridgeDone,
        })
        .from(constitutionSliceProgress)
        .where(eq(constitutionSliceProgress.userId, owner.userId)),
      db
        .select({ id: writingDailySessions.id })
        .from(writingDailySessions)
        .where(eq(writingDailySessions.userId, owner.userId)),
      db
        .select({
          fsrsState: writingCollocationCards.fsrsState,
          nextReviewAt: writingCollocationCards.nextReviewAt,
        })
        .from(writingCollocationCards)
        .where(eq(writingCollocationCards.userId, owner.userId)),
      db
        .select({ value: count() })
        .from(writingDrafts)
        .where(eq(writingDrafts.userId, owner.userId)),
      db
        .select({ minutesLogged: vivaDailySessions.minutesLogged })
        .from(vivaDailySessions)
        .where(eq(vivaDailySessions.userId, owner.userId)),
      db
        .select({ rehearsedCount: vivaDossierEntries.rehearsedCount })
        .from(vivaDossierEntries)
        .where(eq(vivaDossierEntries.userId, owner.userId)),
      db
        .select({ value: count() })
        .from(vivaMockBoards)
        .where(eq(vivaMockBoards.userId, owner.userId)),
      db
        .select({ id: newspaperDailyLogs.id })
        .from(newspaperDailyLogs)
        .where(eq(newspaperDailyLogs.userId, owner.userId)),
      db
        .select({ status: newspaperTopics.status })
        .from(newspaperTopics)
        .where(eq(newspaperTopics.userId, owner.userId)),
    ]);

  const nodeCount = Number(nodeCountRows[0]?.value ?? 0);
  const mcqCount = mcqRows.length;
  const nowMs = new Date().getTime();
  const dueTodayCount = mcqRows.filter((m) =>
    isDueForReview(
      m.nextReviewAt ? m.nextReviewAt.toISOString() : null,
      m.mistakeWeight,
      nowMs,
      m.fsrsState
    )
  ).length;
  const desiredRetentionPct = Math.round(
    normalizeDesiredRetention(settings.fsrsDesiredRetention) * 100
  );
  const uttoronMilestone = getActiveAndUpcomingUttoronItems(todayLogical);
  const part1Lectures = ALL_UTTORON_PARTS[0].lectures;
  const uttoronClassesDone = part1Lectures.filter((lec) =>
    uttoronRows.some((r) => r.itemKey === lec.itemKey && r.classAttended)
  ).length;
  const vocabTotalCount = vocabRows.length;
  const vocabDueCount = vocabRows.filter((v) => {
    if (v.fsrsState <= 0) return false;
    if (!v.nextReviewAt) return true;
    return v.nextReviewAt.getTime() <= nowMs;
  }).length;
  const vocabWeaponsCount = vocabRows.filter(
    (v) => v.productiveUsesCount >= 2
  ).length;
  const constitutionTotalCount = constitutionRows.length;
  const constitutionDueCount = constitutionRows.filter((c) => {
    if (c.fsrsState <= 0) return false;
    if (!c.nextReviewAt) return true;
    return c.nextReviewAt.getTime() <= nowMs;
  }).length;
  const constitutionSlicesDone = constitutionSliceRows.filter(
    (s) =>
      s.bareTextRead &&
      s.cardsEncoded &&
      s.mcqVerified &&
      s.writtenBridgeDone
  ).length;
  const writingHabitDays = writingSessionRows.length;
  const writingDueCols = writingColRows.filter((c) => {
    if (c.fsrsState <= 0) return true;
    if (!c.nextReviewAt) return true;
    return c.nextReviewAt.getTime() <= nowMs;
  }).length;
  const writingDraftCount = Number(writingDraftCountRows[0]?.value ?? 0);
  const vivaHours = (
    vivaSessionRows.reduce((sum, r) => sum + r.minutesLogged, 0) / 60
  ).toFixed(1);
  const vivaDossierRehearsals = vivaDossierRows.reduce(
    (sum, r) => sum + r.rehearsedCount,
    0
  );
  const vivaBoardCount = Number(vivaBoardCountRows[0]?.value ?? 0);
  const newsDaysCount = newsLogRows.length;
  const newsAnimatedCount = newsTopicRows.filter(
    (t) => t.status === "animated_understood"
  ).length;
  const newsPendingCount = newsTopicRows.length - newsAnimatedCount;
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

  const studyModules = [
    {
      num: "01",
      title: "Syllabus & Study",
      metric: String(Math.max(0, nodeCount - 6)),
      unit: "/branches",
      subtitle: `${todayTasksDone}/${todayTasksTotal} Todos Today · ${htmlFileCount} HTML Notes`,
      desc: "Unified Non-Dept & Dept tree, Uttoron Part-01 tracker, HTML note uploads, daily todo planner & study rating graph.",
      href: "/syllabus",
      badge: "✓ LIVE • SYLLABUS & UTTORON",
    },
    {
      num: "02",
      title: "AI MCQ & Exams",
      metric: String(mcqCount),
      unit: "/mcqs",
      subtitle: `${attemptCount} Exams · ${dueTodayCount} Due Reviews · Free AI`,
      desc: "AI book scanner (Free API), -0.50 OMR exam runner, FSRS-6 Mistake Vault & animated Visual Deep-Study.",
      href: "/exams",
      badge: "✓ LIVE • OMR & FSRS VAULT",
    },
    {
      num: "03",
      title: "Scientific Vocabulary",
      metric: String(vocabTotalCount),
      unit: "/cards",
      subtitle: `${vocabDueCount} Due FSRS · ${vocabWeaponsCount} ★ Written Weapons`,
      desc: "Barcroft TOPRA progression, anti-interference drip, 20 Greek/Latin roots & Stage-2 Written Output Lab.",
      href: "/vocab",
      badge: "✓ LIVE • VOCAB ENGINE",
    },
    {
      num: "04",
      title: "Constitution Mastery",
      metric: String(constitutionTotalCount),
      unit: "/cards",
      subtitle: `${constitutionDueCount} Due FSRS · ${constitutionSlicesDone}/14 Topic Slices`,
      desc: "4-Block Palace, 4-Station Home Loci, 17 Amendments, Dec 2026 SC Verdicts & Blue-Ink Code-005 Written Lab.",
      href: "/constitution",
      badge: "✓ LIVE • 2026 VERDICTS",
    },
    {
      num: "05",
      title: "Translation & Writing",
      metric: String(writingHabitDays),
      unit: "/66d",
      subtitle: `${writingDueCols} Due Collocations · ${writingDraftCount} Drafts`,
      desc: "4-Stage Back-Translation, 4-23-3 Focus Writing, Hybrid Indirect DWCF, Bangla Promito & Late-2026 Data Bank.",
      href: "/writing",
      badge: "✓ LIVE • DWCF & WRITING",
    },
    {
      num: "06",
      title: "100m Viva & Speaking",
      metric: vivaHours,
      unit: "/216h",
      subtitle: `${vivaDossierRehearsals} Dossier Aloud · ${vivaBoardCount} Boards`,
      desc: "4/3/2 & 45s Fluency, Bengali-L1 Phonetics, 3-Member BPSC Board Sim, 4-Pillar Dossier & 5m Cyclic Sighing.",
      href: "/viva",
      badge: "✓ LIVE • 100M VIVA",
    },
    {
      num: "07",
      title: "Newspaper & Animations",
      metric: String(newsDaysCount),
      unit: "/days",
      subtitle: `${newsAnimatedCount} Animated · ${newsPendingCount} To Research`,
      desc: "5-step NotebookLM Newspaper → Podcast → Quiz → New Topics → Gemini Visual Animation Vault.",
      href: "/newspaper",
      badge: "✓ LIVE • NOTEBOOKLM + AI",
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Clean Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-[#111111] pb-5">
        <div>
          <span className="badge-emerald text-xs font-mono px-3 py-1">
            BISMILLAH • {todayLogical} ({settings.city})
          </span>
          <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            Assalamu Alaikum, {settings.displayName || owner.name}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#52525B]">
            Your Ibadah &amp; Spiritual Covenant and your 53rd BCS Study Workspace are cleanly separated below.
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

      {/* ================================================================= */}
      {/* SECTION 01: IBADAH & SPIRITUAL COVENANT                           */}
      {/* ================================================================= */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#ECFDF3] border-2 border-[#16A34A] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="bg-[#16A34A] text-white font-mono text-[10px] font-extrabold px-2.5 py-1 uppercase tracking-wider">
              SECTION 01 • IBADAH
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

      <hr className="border-t-2 border-dashed border-[#D4D4CE]" />

      {/* ================================================================= */}
      {/* SECTION 02: 53RD BCS & STUDY WORKSPACE                            */}
      {/* ================================================================= */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FBFBF8] border-2 border-[#111111] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="bg-[#111111] text-white font-mono text-[10px] font-extrabold px-2.5 py-1 uppercase tracking-wider">
              SECTION 02 • STUDY
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111]">
              53rd BCS &amp; Study Workspace
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SeedButton alreadySeeded={nodeCount > 0} />
            <Link href="/analytics" className="btn-outline-ink px-3 py-1.5 text-xs">
              Analytics (Phase 4)
            </Link>
          </div>
        </div>

        {/* 53rd BCS Uttoron Pioneer & FSRS-6 Command Banner */}
        <div className="card-ink px-5 py-4 bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#111111]">
                <CalendarDays className="w-3 h-3" />
                53RD BCS UTTORON • PART-01 ({uttoronClassesDone}/{part1Lectures.length} CLASSES)
              </span>
              <span className="inline-flex items-center gap-1 border border-[#16A34A] bg-[#ECFDF3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                <Gauge className="w-3 h-3" />
                FSRS-6: {dueTodayCount} Due Today @ {desiredRetentionPct}% DR
              </span>
            </div>
            <p className="text-sm font-extrabold text-[#111111] font-bangla">
              {uttoronMilestone.headline}
            </p>
            <p className="text-xs text-[#52525B] font-bangla">
              {uttoronMilestone.subheadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link href="/syllabus" className="btn-emerald-flat px-3.5 py-2 text-xs">
              <span>Open Course &amp; Digest</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/exams" className="btn-outline-ink px-3.5 py-2 text-xs">
              <span>FSRS Vault ({dueTodayCount})</span>
            </Link>
          </div>
        </div>

        {/* 5-Card Study Modules Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {studyModules.map((mod) => (
            <div
              key={mod.num}
              className="flex flex-col justify-between card-crisp bg-white"
            >
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#111111]">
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
                    <span className="badge-yellow text-[10px] px-2 py-0.5 border border-[#111111]">
                      {mod.badge}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-5 pt-0">
                <Link
                  href={mod.href}
                  className="w-full py-2.5 text-xs btn-outline-ink"
                >
                  <span>Open {mod.title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
