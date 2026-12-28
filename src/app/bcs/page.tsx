import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Layers,
  Newspaper,
  Sparkles,
} from "lucide-react";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsHubSummary } from "@/lib/bcs/vocab-server";
import { loadBcsNewspaperHubSummary } from "@/lib/bcs/newspaper-server";

export const dynamic = "force-dynamic";

const UPCOMING_MODULES = [
  {
    code: "03",
    title: "English Grammar & Literature",
    subtitle: "30 Preli + 30 Written Grammar + Literature",
  },
  {
    code: "04",
    title: "Bangla Language & Literature",
    subtitle: "35 Preli + 200 Written",
  },
  {
    code: "05",
    title: "Bangladesh & International Affairs",
    subtitle: "50 Preli + 300 Written",
  },
  {
    code: "06",
    title: "Mathematical Reasoning & Mental Ability",
    subtitle: "30 Preli + 100 Written",
  },
  {
    code: "07",
    title: "General Science, ICT & Ethics",
    subtitle: "40 Preli + 100 Written",
  },
] as const;

export default async function BcsHubPage() {
  const { owner, settings } = await getOwnerWithSettings();
  const [summary, newsSummary] = await Promise.all([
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
  ]);

  const { campaign } = summary;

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

      {/* Active Module 01: Scientific Vocabulary */}
      <section className="card-featured bg-white overflow-hidden">
        <div className="bg-[#16A34A] text-white px-5 py-2.5 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            MODULE 01 • ACTIVE (1 HOUR / DAY • FSRS-6 + 4 STRANDS)
          </span>
          <span>{campaign.phase.monthsLabel.toUpperCase()}</span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                English Vocabulary, Sentence Building &amp; Fluency
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Upload your daily Note Khata words, review on Anki-parity FSRS-6
                (87% retention), strengthen Note Khata &amp; 14d+ Syn/Ant, write
                original Bangladesh sentences, and practice 3/2/1 speaking.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/vocab"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open Today&apos;s 1h Workspace</span>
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
                {summary.strandsDone}/4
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

      {/* Active Module 02: 2-Hour Newspaper, Translation, Writing & Speaking */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5 text-[#4ADE80]" />
            MODULE 02 • ACTIVE (2 HOURS / DAY • 4×30M + GEMINI 4 NEON)
          </span>
          <span className="text-[#FACC15]">
            {newsSummary.campaign.phase.shortTitle.toUpperCase()}
          </span>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#111111]">
                2-Hour Newspaper Triage, B↔E Translation, Freehand Writing &amp;
                Speaking
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
                Triage 70 MB daily clippings in Gemini 4 Neon, read ONLY the
                Top-2 editorials, handwrite 12m translations &amp; 15m drafts
                with 2-pass Neon feedback, jot 1 evergreen fact in your physical
                10-Tab Khata, and speak in Gemini Live—saving +1h/day for Math
                &amp; basics.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/bcs/newspaper"
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
              >
                <span>Open 2h Newspaper Cockpit</span>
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

      {/* Upcoming Syllabus Modules Ready for Future Strategy Integration */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#52525B]">
          <Layers className="w-4 h-4 text-[#111111]" />
          <span>Upcoming 53rd BCS Syllabus Sections (Ready for Strategy/)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {UPCOMING_MODULES.map((m) => (
            <div
              key={m.code}
              className="card-minimal bg-white p-4 flex flex-col justify-between gap-2 opacity-85"
            >
              <div>
                <span className="font-mono text-[10px] font-bold text-[#52525B]">
                  MODULE {m.code} • READY FOR STRATEGY
                </span>
                <h3 className="text-sm font-extrabold text-[#111111] mt-1">
                  {m.title}
                </h3>
                <p className="text-xs text-[#52525B] mt-0.5">{m.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
