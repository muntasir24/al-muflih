import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  GraduationCap,
  Map as MapIcon,
  Mic,
  Newspaper,
  Scale,
  Sparkles,
} from "lucide-react";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadBcsHubSummary } from "@/lib/bcs/vocab-server";
import { loadBcsNewspaperHubSummary } from "@/lib/bcs/newspaper-server";
import { loadBcsSpeakingHubSummary } from "@/lib/bcs/speaking-server";
import { loadBcsMathHubSummary } from "@/lib/bcs/math-server";
import { loadBcsConstitutionHubSummary } from "@/lib/bcs/constitution-server";
import { loadBcsMapHubSummary } from "@/lib/bcs/maps-server";
import { loadBcsUttoronHubSummary } from "@/lib/bcs/uttoron-server";
import { computeDailySynergyPlan } from "@/lib/bcs/synergy-governor";
import { loadBcsActivityHeatmap } from "@/lib/bcs/synergy-server";
import { BcsSynergyGovernorCard } from "@/components/bcs/BcsSynergyGovernorCard";

export const dynamic = "force-dynamic";

export default async function BcsHubPage() {
  const { owner, settings } = await getOwnerWithSettings();
  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );
  const [
    summary,
    newsSummary,
    speakingSummary,
    mathSummary,
    constSummary,
    mapSummary,
    uttoronSummary,
    heatmap,
  ] = await Promise.all([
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
    loadBcsActivityHeatmap(owner.userId, todayLogical),
  ]);

  const { campaign } = summary;
  const synergyPlan = computeDailySynergyPlan({
    todayLogical: summary.todayLogical,
    ramadanMode: uttoronSummary.effectiveRamadanMode || settings.ramadanMode,
    activeLectureCode: uttoronSummary.activeLectureCode,
    campaignStartDate: uttoronSummary.campaignStartDate,
    campaignMonthsTarget: uttoronSummary.campaignMonthsTarget,
    dueCounts: {
      uttoron: uttoronSummary.dueCardsCount,
      vocab: summary.dueCardsCount,
      constitution: constSummary.dueCardsCount,
      math: mathSummary.dueVaultCount,
      speaking: speakingSummary.dueErrorsCount,
      maps: mapSummary.dueCardsCount,
    },
    moduleModes: {
      vocabNeverMissZero: summary.neverMissZeroMode,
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
        done: summary.strandsDone,
        total: summary.strandsTotal,
        totalNotes: summary.totalNotes,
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

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Campaign Banner */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-[#111111] pb-5">
        <div>
          <span className="badge-emerald text-xs font-mono px-3 py-1">
            {campaign.isPreCampaign
              ? `53RD BCS • STEP 0 (${campaign.daysUntilStart} DAYS UNTIL JAN 1)`
              : `53RD BCS • DAY ${campaign.campaignDay} / 300`}
          </span>
          <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] flex items-center gap-2.5">
            <GraduationCap className="w-7 h-7 text-[#16A34A]" />
            <span>53rd BCS 10-Month Study Hub</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#52525B]">
            {campaign.phase.title} — {campaign.phase.focusText}
          </p>
        </div>

        <Link
          href="/bcs/vocab?tab=rulebook"
          className="btn-secondary px-4 py-2 text-xs shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>Simple Rulebook</span>
        </Link>
      </section>

      {/* Active Module 08: Smart Daily Routine, Bottles & Codeforces Activity Graph */}
      <BcsSynergyGovernorCard plan={synergyPlan} heatmap={heatmap} />

      {/* Active Module 01: Scientific Vocabulary */}
      <section className="card-featured bg-white overflow-hidden">
        <div className="bg-[#16A34A] text-white px-5 py-2.5 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            MODULE 01 • ACTIVE (45 MIN / DAY • FSRS-6 + 3 STRANDS)
          </span>
          <span>{campaign.phase.monthsLabel.toUpperCase()}</span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                English Vocabulary &amp; Sentence Building
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Upload your daily Note Khata words, review on Anki-parity FSRS-6
                (87% retention), strengthen Note Khata &amp; 14d+ Syn/Ant, and
                write original Bangladesh sentences. Speaking moved to Module 03.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/vocab"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open Today&apos;s 45m Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bcs/vocab?tab=vault"
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                Note Khata Vault
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">DUE FSRS CARDS</div>
              <div className="text-xl font-extrabold text-[#16A34A] mt-0.5">
                {summary.dueCardsCount}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">KHATA BANK</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {summary.totalNotes}
                <span className="text-xs text-[#52525B]">/2,100</span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TODAY&apos;S STRANDS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {summary.strandsDone}/{summary.strandsTotal}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">AVG RECALL</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {summary.averagePredictedRecall}%
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Module 02: 90-Minute Newspaper, Translation & Writing */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5 text-[#4ADE80]" />
            MODULE 02 • ACTIVE (90 MIN / DAY • 3×30M + GEMINI 4 NEON)
          </span>
          <span className="text-[#FACC15]">
            {newsSummary.campaign.phase.shortTitle.toUpperCase()}
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                90-Minute Newspaper Triage, B↔E Translation &amp; Freehand
                Writing
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Triage 70 MB daily clippings in Gemini 4 Neon, read ONLY the
                Top-2 editorials, handwrite translations &amp; 15m drafts with
                2-pass Neon feedback, and jot 1 evergreen fact in your physical
                10-Tab Khata. Speaking moved to Module 03.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/newspaper"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open 90m Newspaper Cockpit</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bcs/newspaper?tab=scorecard"
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                Zero-AI Scorecard
              </Link>
              <Link
                href="/bcs/newspaper?tab=rulebook"
                className="btn-outline-ink px-4 py-2.5 text-xs"
              >
                Neon Skills &amp; Rules
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TODAY&apos;S BLOCKS</div>
              <div className="text-xl font-extrabold text-[#16A34A] mt-0.5">
                {newsSummary.blocksDone}/{newsSummary.blocksTotal}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">EDITORIALS READ</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {newsSummary.totalEditorialsRead}
                <span className="text-xs text-[#52525B]">/257</span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">COLLOCATIONS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {newsSummary.totalCollocationsLogged}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">LATEST SPEED</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {newsSummary.latestWpm ? `${newsSummary.latestWpm} wpm` : "—"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Module 03: English Speaking & BCS Viva (25-30m/day) */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#16A34A] text-white px-5 py-2.5 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5" />
            MODULE 03 • ACTIVE (25–30 MIN / DAY • INTROVERT VIVA SYSTEM)
          </span>
          <span>{speakingSummary.campaign.phase.shortTitle.toUpperCase()}</span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                English Speaking &amp; BCS Viva (Gemini Live + Neon 1-Pass
                Repair)
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Built specifically for introverts with 25–30m/day: 3m calming
                prime + 7m 3/2/1 fluency drills + 12m Gemini Live voice roleplay
                + 8m Neon 1-Pass self-repair, STAR Viva Vault, and Monthly
                Comfort Ladder (Rung 1 to 5).
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/speaking"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open 30m Speaking Cockpit</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bcs/speaking?tab=vault"
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                Viva Profile &amp; Vault
              </Link>
              <Link
                href="/bcs/speaking?tab=rulebook"
                className="btn-outline-ink px-4 py-2.5 text-xs"
              >
                Introvert Rulebook
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TODAY&apos;S BLOCKS</div>
              <div className="text-xl font-extrabold text-[#16A34A] mt-0.5">
                {speakingSummary.blocksDone}/{speakingSummary.blocksTotal}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">DUE ERROR CARDS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {speakingSummary.dueErrorsCount}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">COMFORT RUNG</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                Rung {speakingSummary.comfortRung}/5
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">STAR VIVA VAULT</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {speakingSummary.starStoriesCompleted}/15
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Module 04: Mathematical Reasoning & Mental Ability (1h Daily + 3h Friday) */}
      <section className="card-featured bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-[#4ADE80]" />
            MODULE 04 • ACTIVE (60M DAILY + 3H FRIDAY • NCTB + K/C/S/T SPIRAL)
          </span>
          <span className="text-[#FACC15]">
            {mathSummary.campaign.phase.shortTitle.toUpperCase()} • WK{" "}
            {mathSummary.campaign.currentWeekNumber}/43
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                Mathematical Reasoning &amp; Mental Ability (35 Preli + 100
                Written Marks)
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Weak-baseline 387-hour mastery engine (1h Sat–Thu + 3h Friday):
                no-calculator automaticity flasher, 4-step NCTB backward fading,
                shuffled zero-calculator interleaving, 4-Code (K/C/S/T) D+1/4/12/28
                spaced vault, and 4 Gemini 4 Neon Pro skills (zero in-app API).
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/math"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>
                  {mathSummary.sessionMode === "friday_3h"
                    ? "Open Friday 3h Engine"
                    : "Open 60m Math Cockpit"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bcs/math?tab=vault"
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                43-Wk Ladder &amp; Vault
              </Link>
              <Link
                href="/bcs/math?tab=rulebook"
                className="btn-outline-ink px-4 py-2.5 text-xs"
              >
                Rulebook &amp; Neon Skills
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TODAY&apos;S BLOCKS</div>
              <div className="text-xl font-extrabold text-[#16A34A] mt-0.5">
                {mathSummary.blocksDone}/{mathSummary.blocksTotal}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">43-WEEK LADDER</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {mathSummary.weeksCompletedCount}
                <span className="text-xs text-[#52525B]">/43</span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">DUE K/C/S/T ITEMS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {mathSummary.dueVaultCount}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">LATEST PRELI NET</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {mathSummary.latestPreliNet35 !== null
                  ? `${mathSummary.latestPreliNet35}/35`
                  : "—"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Module 05: Bilingual Constitution Mastery Engine */}
      <section className="card-featured bg-white p-0 overflow-hidden">
        <div className="bg-[#111111] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-2">
            <Scale className="w-3.5 h-3.5 text-[#4ADE80]" />
            MODULE 05 • ACTIVE (45 MIN / DAY • BILINGUAL CONSTITUTION + FSRS-6)
          </span>
          <span className="text-[#FACC15]">
            {constSummary.campaign.phase.shortTitle.toUpperCase()} • UNIT #
            {constSummary.activeUnitNumber}/150
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                Bangladesh Constitution Mastery (Bangla + English)
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Zero-knowledge 10-month engine on{" "}
                <strong className="text-[#111111]">
                  Unit #{constSummary.activeUnitNumber}/150:{" "}
                  {constSummary.activeUnitTitle}
                </strong>
                . Native FSRS-6 (DR 90%, 3-lapse leech loop), split Shadhu/EN
                bare-act reader with Art. 153(3) &amp; 2024–2027 Living-Law
                overlays, 7 comparison matrices, and 5-Part IRAC-BD Written
                grading.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/constitution"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open 45m Cockpit</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bcs/constitution?tab=explorer"
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                Explorer
              </Link>
              <Link
                href="/bcs/constitution?tab=rulebook"
                className="btn-outline-ink px-4 py-2.5 text-xs"
              >
                Rulebook
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TODAY&apos;S BLOCKS</div>
              <div className="text-xl font-extrabold text-[#16A34A] mt-0.5">
                {constSummary.blocksDone}/{constSummary.blocksTotal}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">150-UNIT LADDER</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {constSummary.unitsDecodedCount}
                <span className="text-xs text-[#52525B]">/150</span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">DUE FSRS-6 QUEUE</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {constSummary.dueCardsCount}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">AVG RECALL / LEECHES</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {constSummary.averagePredictedRecall}% ·{" "}
                {constSummary.activeLeechesCount} leech
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Module 06: 30-Second Rapid Freehand Map Mastery */}
      <section className="card-featured bg-white overflow-hidden">
        <div className="bg-[#16A34A] text-white px-5 py-2.5 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <MapIcon className="w-3.5 h-3.5" />
            MODULE 06 • ACTIVE (15 MIN / DAY • 7 CORE MAPS + 6 OVERLAYS + CEPEDA 5-SLOT)
          </span>
          <span>
            PHASE {mapSummary.campaign.phase.phaseNumber}/5 (&lt;=
            {mapSummary.campaign.phase.targetSpeedSecs}S TARGET)
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                30-Second Rapid Freehand Map Mastery (BA + IA Written Edge)
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Master your 7 real reference maps (Bangladesh 5:7 with fixed 92°E,
                Maritime 118,813 sq km, SAARC, Israel–Palestine 41.5° Gaza, World
                3-rail, Persian Gulf/Hormuz &amp; Bay of Bengal/Malacca) + 6
                overlays with 5-slot (+2/+4/+7/+14/+21d) spacing and Gemini 4
                Neon Pro photo audits.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/maps"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open 15m Map Cockpit</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bcs/maps?tab=atlas"
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                7+6 Atlas &amp; 5-Slot Box
              </Link>
              <Link
                href="/bcs/maps?tab=rulebook"
                className="btn-outline-ink px-4 py-2.5 text-xs"
              >
                Easy Rulebook &amp; Neon
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TODAY&apos;S BLOCKS</div>
              <div className="text-xl font-extrabold text-[#16A34A] mt-0.5">
                {mapSummary.blocksDone}/{mapSummary.blocksTotal}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">DUE CEPEDA MAPS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {mapSummary.dueCardsCount}
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TIMED SKETCHES</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {mapSummary.totalDraws}
                <span className="text-xs text-[#52525B]">/2,460</span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">SUB-30S MAPS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {mapSummary.sub30MapsCount}/7
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Module 07: Uttoron 53rd BCS Pioneer FSRS-6 & Confusion Khata OS */}
      <section className="card-featured bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-[#4ADE80]" />
            MODULE 07 • ACTIVE (UTTORON 53RD PIONEER • FSRS-6 + CONFUSION KHATA + PART-02+ AUTO-ADJUST)
          </span>
          <span className="text-[#FACC15]">
            ACTIVE: {uttoronSummary.activeLectureCode}
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111] font-bangla">
                Uttoron 53rd BCS Pioneer Master OS (135+20 Classes · Confusion Khata · Part-02+ Upload)
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl font-bangla">
                Zero-Anki native FSRS-6 (88% Core + 90% Confusion Khata), your exact 7-step Recorded Pipeline (Video → Search → Practice Book → Notes → Exam → Confusion Khata), Exam-Shielded Load Balancer, Non-Destructive Pre-Exam Refresh &amp; Gemini Part-02+ Routine Auto-Adjuster.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/uttoron"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open Uttoron FSRS-6 OS</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bcs/uttoron?tab=confusion"
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                Confusion Khata
              </Link>
              <Link
                href="/bcs/uttoron?tab=rulebook"
                className="btn-outline-ink px-4 py-2.5 text-xs"
              >
                Rulebook &amp; Flowcharts
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-[#ECFDF3] border border-[#16A34A]">
              <div className="text-[10px] text-[#15803D]">DUE FSRS-6 CARDS</div>
              <div className="text-xl font-extrabold text-[#16A34A] mt-0.5">
                {uttoronSummary.dueCardsCount}
                <span className="text-xs text-[#15803D]">
                  {" "}
                  ({uttoronSummary.confusionDueCount} conf)
                </span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">155-CLASS PROGRESS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {uttoronSummary.lecturesCompletedCount}
                <span className="text-xs text-[#52525B]">
                  /{uttoronSummary.lecturesTotalCount}
                </span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">CORPUS / KHATA</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {uttoronSummary.totalCards}
                <span className="text-xs text-[#52525B]">/7,269</span>
              </div>
            </div>
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <div className="text-[10px] text-[#52525B]">TODAY&apos;S PILLARS</div>
              <div className="text-xl font-extrabold text-[#111111] mt-0.5">
                {uttoronSummary.stepsDone}/{uttoronSummary.stepsTotal}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
