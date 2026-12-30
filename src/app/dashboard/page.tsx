import Link from "next/link";
import { and, eq, gte } from "drizzle-orm";
import {
  Settings,
  ArrowRight,
  Flame,
  GraduationCap,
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
import { loadBcsHubSummary } from "@/lib/bcs/vocab-server";
import { loadBcsNewspaperHubSummary } from "@/lib/bcs/newspaper-server";
import { loadBcsSpeakingHubSummary } from "@/lib/bcs/speaking-server";
import { loadBcsMathHubSummary } from "@/lib/bcs/math-server";
import { loadBcsConstitutionHubSummary } from "@/lib/bcs/constitution-server";
import { loadBcsMapHubSummary } from "@/lib/bcs/maps-server";
import { loadBcsUttoronHubSummary } from "@/lib/bcs/uttoron-server";
import { computeDailySynergyPlan } from "@/lib/bcs/synergy-governor";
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

  const [
    todayIbadahRows,
    scoreRows,
    playlists,
    bcsSummary,
    newsSummary,
    speakingSummary,
    mathSummary,
    constSummary,
    mapSummary,
    uttoronSummary,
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
    loadUserPlaylists(owner.userId),
    loadBcsHubSummary(
      owner.userId,
      settings.timezone,
      settings.dayCutoffHour
    ),
    loadBcsNewspaperHubSummary(
      owner.userId,
      settings.timezone,
      settings.dayCutoffHour
    ),
    loadBcsSpeakingHubSummary(
      owner.userId,
      settings.timezone,
      settings.dayCutoffHour
    ),
    loadBcsMathHubSummary(
      owner.userId,
      settings.timezone,
      settings.dayCutoffHour
    ),
    loadBcsConstitutionHubSummary(
      owner.userId,
      settings.timezone,
      settings.dayCutoffHour
    ),
    loadBcsMapHubSummary(
      owner.userId,
      settings.timezone,
      settings.dayCutoffHour
    ),
    loadBcsUttoronHubSummary(
      owner.userId,
      settings.timezone,
      settings.dayCutoffHour
    ),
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

  const synergyPlan = computeDailySynergyPlan({
    todayLogical,
    ramadanMode: uttoronSummary.effectiveRamadanMode || settings.ramadanMode,
    activeLectureCode: uttoronSummary.activeLectureCode,
    campaignStartDate: uttoronSummary.campaignStartDate,
    campaignMonthsTarget: uttoronSummary.campaignMonthsTarget,
    dueCounts: {
      uttoron: uttoronSummary.dueCardsCount,
      vocab: bcsSummary.dueCardsCount,
      constitution: constSummary.dueCardsCount,
      math: mathSummary.dueVaultCount,
      speaking: speakingSummary.dueErrorsCount,
      maps: mapSummary.dueCardsCount,
    },
    moduleModes: {
      vocabNeverMissZero: bcsSummary.neverMissZeroMode,
      newspaperMode: newsSummary.sessionMode,
      speakingMode: speakingSummary.sessionMode,
      mathMode: mathSummary.sessionMode,
      constitutionMode: constSummary.sessionMode,
      mapsMode: mapSummary.sessionMode,
      uttoronMode: uttoronSummary.dayMode,
    },
    moduleProgress: {
      uttoron: {
        stepsDone: uttoronSummary.stepsDone,
        stepsTotal: uttoronSummary.stepsTotal,
        lecturesCompleted: uttoronSummary.lecturesCompletedCount,
        lecturesTotal: uttoronSummary.lecturesTotalCount,
        foundationCleared: uttoronSummary.totalFoundationVideosCleared,
        totalCards: uttoronSummary.totalCards,
      },
      vocab: {
        done: bcsSummary.strandsDone,
        total: bcsSummary.strandsTotal,
        totalNotes: bcsSummary.totalNotes,
      },
      newspaper: {
        done: newsSummary.blocksDone,
        total: newsSummary.blocksTotal,
        editorialsRead: newsSummary.totalEditorialsRead,
      },
      speaking: {
        done: speakingSummary.blocksDone,
        total: speakingSummary.blocksTotal,
        starStories: speakingSummary.starStoriesCompleted,
        comfortRung: speakingSummary.comfortRung,
      },
      math: {
        done: mathSummary.blocksDone,
        total: mathSummary.blocksTotal,
        weeksCompleted: mathSummary.weeksCompletedCount,
      },
      constitution: {
        done: constSummary.blocksDone,
        total: constSummary.blocksTotal,
        unitsDecoded: constSummary.unitsDecodedCount,
      },
      maps: {
        done: mapSummary.blocksDone,
        total: mapSummary.blocksTotal,
        sub30Maps: mapSummary.sub30MapsCount,
        totalDraws: mapSummary.totalDraws,
      },
    },
  });

  const smartDoneCount = synergyPlan.scheduleSlots.filter(
    (s) => s.autoCompleted
  ).length;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Calm Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-[#111111] pb-5">
        <div>
          <span className="badge-emerald text-xs font-mono px-3 py-1">
            BISMILLAH • {todayLogical} ({settings.city})
          </span>
          <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            Assalamu Alaikum, {settings.displayName || owner.name}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#52525B]">
            Two calm daily pillars: protect your Deen first, then build your
            53rd BCS mastery one focused hour at a time.
          </p>
        </div>

        <Link href="/settings" className="btn-secondary px-4 py-2 text-xs shrink-0">
          <Settings className="w-3.5 h-3.5" />
          <span>Settings</span>
        </Link>
      </section>

      {/* Two-Block Daily Mission View */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* MISSION 01: Daily Ibadah */}
        <div className="card-featured bg-white flex flex-col justify-between">
          <div>
            <div className="bg-[#16A34A] text-white px-5 py-2.5 border-b-2 border-[#111111] flex items-center justify-between text-xs font-mono font-bold">
              <span className="inline-flex items-center gap-1.5">
                <MoonStar className="w-3.5 h-3.5" />
                01 • DAILY IBADAH
              </span>
              <span>
                {ibadahBreakdown.tierAchieved === "bonus"
                  ? "★ BONUS TIER"
                  : ibadahBreakdown.tierAchieved === "base"
                  ? "✓ BASE COMPLETE"
                  : settings.madhab.toUpperCase()}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono">
                <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
                  <div className="text-lg font-extrabold text-[#111111]">
                    {ibadahBreakdown.fardCompletedCount}/5
                  </div>
                  <div className="text-[10px] text-[#52525B]">SALAH</div>
                </div>
                <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
                  <div className="text-lg font-extrabold text-[#111111]">
                    {ibadahBreakdown.muminunYesCount}/{MUMINUN_TOTAL}
                  </div>
                  <div className="text-[10px] text-[#52525B]">MU&apos;MINUN</div>
                </div>
                <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
                  <div className="text-lg font-extrabold text-[#111111]">
                    {ibadahBreakdown.dailyItemsDoneCount}/
                    {ibadahBreakdown.dailyItemsTotalCount}
                  </div>
                  <div className="text-[10px] text-[#52525B]">SURAHS</div>
                </div>
                <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A]">
                  <div className="text-lg font-extrabold text-[#16A34A] inline-flex items-center gap-1">
                    <Flame className="w-4 h-4" />
                    {streak.currentStreak}d
                  </div>
                  <div className="text-[10px] text-[#15803D]">STREAK</div>
                </div>
              </div>

              <p className="text-xs text-[#52525B] flex items-center gap-2">
                <PlaySquare className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                <span>
                  Tafseer Playlists:{" "}
                  <strong className="text-[#111111]">
                    {completedEpisodes}/{totalEpisodes}
                  </strong>{" "}
                  episodes completed
                </span>
              </p>
            </div>
          </div>

          <div className="p-5 pt-0">
            <Link href="/ibadah" className="btn-primary w-full py-2.5 text-xs sm:text-sm">
              <span>Open Daily Ibadah</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* MISSION 02: 53rd BCS Daily Study */}
        <div className="card-crisp bg-white flex flex-col justify-between">
          <div>
            <div className="bg-[#111111] text-white px-5 py-2.5 flex items-center justify-between text-xs font-mono font-bold">
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#4ADE80]" />
                02 • 53RD BCS (VOCAB + NEWS + VIVA + MATH + CONST + 15M MAPS)
              </span>
              <span className="text-[#FACC15]">
                {bcsSummary.campaign.isPreCampaign
                  ? `STARTS IN ${bcsSummary.campaign.daysUntilStart}D`
                  : `DAY ${bcsSummary.campaign.campaignDay}/300`}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-center font-mono">
                <div className="p-2.5 bg-[#ECFDF3] border-2 border-[#16A34A]">
                  <div className="text-lg font-extrabold text-[#16A34A]">
                    {uttoronSummary.stepsDone}/{uttoronSummary.stepsTotal}
                  </div>
                  <div className="text-[10px] text-[#15803D]">
                    UTTORON ({uttoronSummary.dueCardsCount} DUE)
                  </div>
                </div>
                <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A]">
                  <div className="text-lg font-extrabold text-[#16A34A]">
                    {bcsSummary.strandsDone}/{bcsSummary.strandsTotal}
                  </div>
                  <div className="text-[10px] text-[#15803D]">
                    45M VOCAB ({bcsSummary.dueCardsCount} DUE)
                  </div>
                </div>
                <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
                  <div className="text-lg font-extrabold text-[#111111]">
                    {newsSummary.blocksDone}/{newsSummary.blocksTotal}
                  </div>
                  <div className="text-[10px] text-[#52525B]">90M NEWS</div>
                </div>
                <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
                  <div className="text-lg font-extrabold text-[#111111]">
                    {speakingSummary.blocksDone}/{speakingSummary.blocksTotal}
                  </div>
                  <div className="text-[10px] text-[#52525B]">30M VIVA</div>
                </div>
                <div className="p-2.5 bg-[#FFFDF0] border border-[#111111]">
                  <div className="text-lg font-extrabold text-[#111111]">
                    {mathSummary.blocksDone}/{mathSummary.blocksTotal}
                  </div>
                  <div className="text-[10px] text-[#111111]">
                    {mathSummary.sessionMode === "friday_3h"
                      ? "3H FRI MATH"
                      : "60M MATH + MA"}
                  </div>
                </div>
                <div className="p-2.5 bg-[#ECFDF3] border border-[#111111]">
                  <div className="text-lg font-extrabold text-[#15803D]">
                    {constSummary.blocksDone}/{constSummary.blocksTotal}
                  </div>
                  <div className="text-[10px] text-[#111111]">
                    {constSummary.sessionMode === "mvd_12m"
                      ? "12M CONST"
                      : "45M CONST"}
                  </div>
                </div>
                <div className="p-2.5 bg-[#EFF6FF] border border-[#2563EB]">
                  <div className="text-lg font-extrabold text-[#1D4ED8]">
                    {mapSummary.blocksDone}/{mapSummary.blocksTotal}
                  </div>
                  <div className="text-[10px] text-[#1D4ED8]">
                    15M MAPS ({mapSummary.dueCardsCount} DUE)
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#52525B]">
                Uttoron:{" "}
                <strong className="text-[#111111]">
                  {uttoronSummary.activeLectureCode}
                </strong>{" "}
                ({uttoronSummary.lecturesCompletedCount}/
                {uttoronSummary.lecturesTotalCount}) · {bcsSummary.campaign.phase.title} · Math Wk{" "}
                <strong className="text-[#111111]">
                  {mathSummary.campaign.currentWeekNumber}/43
                </strong>{" "}
                ({mathSummary.dueVaultCount} due K/C/S/T) · Speaking Rung{" "}
                <strong className="text-[#111111]">
                  {speakingSummary.comfortRung}/5
                </strong>{" "}
                · Const Unit{" "}
                <strong className="text-[#111111]">
                  {constSummary.activeUnitNumber}/150
                </strong>{" "}
                ({constSummary.dueCardsCount} due) · Maps{" "}
                <strong className="text-[#111111]">
                  {mapSummary.sub30MapsCount}/7
                </strong>{" "}
                &le;30s ({mapSummary.totalDraws} draws)
                {mathSummary.latestPreliNet35 !== null
                  ? ` · Preli Math+MA ${mathSummary.latestPreliNet35}/35`
                  : ""}
              </p>

              <Link
                href="/bcs#synergy-governor"
                className={`block p-2.5 border text-xs font-mono ${
                  synergyPlan.isGlobalMvdActive
                    ? "bg-[#FEF9C3] border-[#111111]"
                    : "bg-[#FBFBF8] border-[#111111] hover:bg-[#ECFDF3]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#111111]">
                  <span>
                    {synergyPlan.isGlobalMvdActive
                      ? `EASY DAY MODE ON (~1h Light Revision)`
                      : `SMART ROUTINE: ${smartDoneCount}/${synergyPlan.scheduleSlots.length} Today • Full BCS ${synergyPlan.overallBottle.completedPct}% (${synergyPlan.countdown.monthsLeft}M ${synergyPlan.countdown.extraDaysLeft}D Left)`}
                  </span>
                  <span className="text-[#15803D]">
                    {synergyPlan.totalDueItemsCount} DUE · SMART ROUTINE →
                  </span>
                </div>
              </Link>
            </div>
          </div>

          <div className="p-5 pt-0 flex flex-wrap gap-2">
            <Link
              href="/bcs/uttoron"
              className="btn-primary flex-1 py-2.5 text-xs"
            >
              <span>Uttoron FSRS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/bcs/vocab"
              className="btn-emerald-flat flex-1 py-2.5 text-xs"
            >
              <span>45m Vocab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/bcs/newspaper"
              className="btn-primary flex-1 py-2.5 text-xs"
            >
              <span>90m News</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/bcs/speaking"
              className="btn-secondary flex-1 py-2.5 text-xs"
            >
              <span>30m Viva</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/bcs/math"
              className="btn-secondary flex-1 py-2.5 text-xs border-2 border-[#16A34A]"
            >
              <span>
                {mathSummary.sessionMode === "friday_3h"
                  ? "3h Math"
                  : "60m Math"}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#16A34A]" />
            </Link>
            <Link
              href="/bcs/constitution"
              className="btn-secondary flex-1 py-2.5 text-xs border-2 border-[#111111]"
            >
              <span>45m Const</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/bcs/maps"
              className="btn-secondary flex-1 py-2.5 text-xs border-2 border-[#2563EB]"
            >
              <span>15m Maps</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8]" />
            </Link>
            <Link href="/bcs" className="btn-outline-ink px-3.5 py-2.5 text-xs">
              Hub
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
