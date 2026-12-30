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
            <div className="bg-[#111111] text-white px-5 py-2.5 flex items-center justify-between gap-2 text-xs font-mono font-bold">
              <span className="inline-flex items-center gap-1.5 truncate">
                <GraduationCap className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                <span className="truncate">02 • 53RD BCS MASTER HUB</span>
              </span>
              <span className="text-[#FACC15] whitespace-nowrap shrink-0">
                {bcsSummary.campaign.isPreCampaign
                  ? `STARTS IN ${bcsSummary.campaign.daysUntilStart}D`
                  : `DAY ${bcsSummary.campaign.campaignDay}/300`}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono">
                <div className="bg-white border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#10B981]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#111111]">
                      {uttoronSummary.stepsDone}/{uttoronSummary.stepsTotal}
                    </div>
                    <div className="text-[10px] font-bold text-[#15803D] mt-0.5">
                      UTTORON ({uttoronSummary.dueCardsCount} DUE)
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#06B6D4]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#111111]">
                      {bcsSummary.strandsDone}/{bcsSummary.strandsTotal}
                    </div>
                    <div className="text-[10px] font-bold text-[#0E7490] mt-0.5">
                      45M VOCAB ({bcsSummary.dueCardsCount} DUE)
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#EC4899]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#111111]">
                      {newsSummary.blocksDone}/{newsSummary.blocksTotal}
                    </div>
                    <div className="text-[10px] font-bold text-[#BE185D] mt-0.5">
                      90M NEWS
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#F97316]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#111111]">
                      {speakingSummary.blocksDone}/{speakingSummary.blocksTotal}
                    </div>
                    <div className="text-[10px] font-bold text-[#C2410C] mt-0.5">
                      30M VIVA • R{speakingSummary.comfortRung}
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#F59E0B]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#111111]">
                      {mathSummary.blocksDone}/{mathSummary.blocksTotal}
                    </div>
                    <div className="text-[10px] font-bold text-[#B45309] mt-0.5">
                      {mathSummary.sessionMode === "friday_3h"
                        ? "3H FRI MATH"
                        : "60M MATH + MA"}
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#8B5CF6]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#111111]">
                      {constSummary.blocksDone}/{constSummary.blocksTotal}
                    </div>
                    <div className="text-[10px] font-bold text-[#6D28D9] mt-0.5">
                      {constSummary.sessionMode === "mvd_12m"
                        ? "12M CONST"
                        : `45M CONST (${constSummary.dueCardsCount})`}
                    </div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#3B82F6]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#111111]">
                      {mapSummary.blocksDone}/{mapSummary.blocksTotal}
                    </div>
                    <div className="text-[10px] font-bold text-[#1D4ED8] mt-0.5">
                      15M MAPS ({mapSummary.dueCardsCount} DUE)
                    </div>
                  </div>
                </div>

                <div className="bg-[#ECFDF3] border-2 border-[#111111] overflow-hidden">
                  <div className="h-1 bg-[#16A34A]" />
                  <div className="p-2.5">
                    <div className="text-lg font-extrabold text-[#15803D]">
                      {synergyPlan.overallBottle.completedPct}%
                    </div>
                    <div className="text-[10px] font-bold text-[#15803D] mt-0.5">
                      FULL BCS
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#52525B] leading-relaxed">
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
                className={`block p-3 border-2 border-[#111111] text-xs font-mono transition-colors ${
                  synergyPlan.isGlobalMvdActive
                    ? "bg-[#FEF9C3]"
                    : "bg-[#FBFBF8] hover:bg-[#ECFDF3]"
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

          <div className="p-5 pt-0 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { href: "/bcs/uttoron", label: "Uttoron FSRS", color: "#10B981" },
              { href: "/bcs/vocab", label: "45m Vocab", color: "#06B6D4" },
              { href: "/bcs/newspaper", label: "90m News", color: "#EC4899" },
              { href: "/bcs/speaking", label: "30m Viva", color: "#F97316" },
              {
                href: "/bcs/math",
                label:
                  mathSummary.sessionMode === "friday_3h"
                    ? "3h Math"
                    : "60m Math",
                color: "#F59E0B",
              },
              { href: "/bcs/constitution", label: "45m Const", color: "#8B5CF6" },
              { href: "/bcs/maps", label: "15m Maps", color: "#3B82F6" },
            ].map((mod) => (
              <Link
                key={mod.href}
                href={mod.href}
                className="inline-flex items-center justify-between gap-1.5 px-3 py-2 text-xs font-bold bg-white text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FBFBF8] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <span
                    className="w-2 h-2 border border-[#111111] shrink-0"
                    style={{ backgroundColor: mod.color }}
                  />
                  <span className="truncate">{mod.label}</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            ))}
            <Link
              href="/bcs"
              className="btn-primary px-3 py-2 text-xs justify-between"
            >
              <span>BCS Hub</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
