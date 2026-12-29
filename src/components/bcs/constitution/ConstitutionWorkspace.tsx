"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BatteryLow,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  HelpCircle,
  RotateCcw,
  Scale,
  Table2,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type {
  ConstitutionDailyLogDTO,
  ConstitutionWorkspacePayload,
  ConstSessionMode,
} from "@/lib/bcs/constitution-types";
import { DailyConstitutionCockpit } from "./DailyConstitutionCockpit";
import { BilingualExplorerTab } from "./BilingualExplorerTab";
import { MatricesAndLivingLawTab } from "./MatricesAndLivingLawTab";
import { WrittenAndMocksTab } from "./WrittenAndMocksTab";
import { ConstitutionRulebookTab } from "./ConstitutionRulebookTab";

export type ConstitutionTabKey =
  | "cockpit"
  | "explorer"
  | "matrices"
  | "written"
  | "rulebook";

interface ConstitutionWorkspaceProps {
  initialData: ConstitutionWorkspacePayload;
  initialTab?: ConstitutionTabKey;
}

const SESSION_MODES: readonly {
  mode: ConstSessionMode;
  labelEn: string;
  labelBn: string;
}[] = [
  {
    mode: "regular_45m",
    labelEn: "D1–5 Build 45m",
    labelBn: "নিয়মিত ৪৫মি (বিল্ড)",
  },
  {
    mode: "production_essay_45m",
    labelEn: "M7+ Production 45m",
    labelBn: "প্রোডাকশন ৪৫মি (লিখিত)",
  },
  {
    mode: "day6_synthesis_45m",
    labelEn: "Day 6 Matrix + Written",
    labelBn: "দিন ৬ ছক + লিখিত",
  },
  {
    mode: "day7_audit_45m",
    labelEn: "Day 7 Leech + 15-MCQ",
    labelBn: "দিন ৭ লিচ + পরীক্ষা",
  },
  {
    mode: "prelim_sprint_45m",
    labelEn: "🎯 Prelim Sprint",
    labelBn: "🎯 প্রিলি স্প্রিন্ট",
  },
  {
    mode: "mvd_12m",
    labelEn: "⚡ 12m Survival Floor",
    labelBn: "⚡ ১২মি জরুরি ফ্লোর",
  },
];

export function ConstitutionWorkspace({
  initialData,
  initialTab = "cockpit",
}: ConstitutionWorkspaceProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [data, setData] = useState<ConstitutionWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<ConstitutionTabKey>(initialTab);
  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<ConstitutionDailyLogDTO> | null>(
    null
  );
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/constitution/workspace", {
      cache: "no-store",
    });
    if (res.ok) {
      const next = (await res.json()) as ConstitutionWorkspacePayload;
      setData(next);
    }
  }, []);

  const flushDailyLog = useCallback(
    async (useKeepalive = false) => {
      if (dailyTimerRef.current) {
        clearTimeout(dailyTimerRef.current);
        dailyTimerRef.current = null;
      }
      const patch = pendingDailyPatchRef.current;
      if (!patch) return;
      pendingDailyPatchRef.current = null;

      await fetch("/api/bcs/constitution/daily-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: data.todayLogical,
          ...patch,
        }),
        keepalive: useKeepalive,
      }).catch(() => {});
    },
    [data.todayLogical]
  );

  const patchDailyLog = useCallback(
    (patch: Partial<ConstitutionDailyLogDTO>) => {
      setData((prev) => ({
        ...prev,
        dailyLog: { ...prev.dailyLog, ...patch },
      }));
      pendingDailyPatchRef.current = {
        ...(pendingDailyPatchRef.current ?? {}),
        ...patch,
      };
      if (dailyTimerRef.current) clearTimeout(dailyTimerRef.current);
      dailyTimerRef.current = setTimeout(() => {
        void flushDailyLog(false);
      }, 220);
    },
    [flushDailyLog]
  );

  useEffect(() => {
    function onHide() {
      if (
        document.visibilityState === "hidden" &&
        pendingDailyPatchRef.current
      ) {
        void flushDailyLog(true);
      }
    }
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if (dailyTimerRef.current) clearTimeout(dailyTimerRef.current);
    };
  }, [flushDailyLog]);

  async function handleEnableBacklogRecovery() {
    await fetch("/api/bcs/constitution/preset", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        backlogRecoveryMode: !data.preset.backlogRecoveryMode,
      }),
    });
    await refreshAll();
  }

  async function handleReset(scope: "today" | "all") {
    setResettingScope(scope);
    setResetFeedback(null);
    if (dailyTimerRef.current) {
      clearTimeout(dailyTimerRef.current);
      dailyTimerRef.current = null;
    }
    pendingDailyPatchRef.current = null;

    try {
      const payload =
        scope === "today"
          ? { scope: "today", logDate: data.todayLogical }
          : { scope: "all" };

      const res = await fetch("/api/bcs/constitution/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Reset failed.");
      }
      await refreshAll();
      if (scope === "today") {
        setResetFeedback(
          `Cleared today's (${data.todayLogical}) Constitution 3-block checklist.`
        );
      } else {
        setResetPanelOpen(false);
        setResetFeedback(
          "Reset all Constitution cards (back to 0 unlocked), revlogs, 150-unit progress, daily logs & written logs to Day 0 (Vocab, Newspaper, Speaking & Math untouched)."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats, preset } = data;
  const blocksDoneCount =
    dailyLog.sessionMode === "mvd_12m"
      ? [dailyLog.mvd10mFsrsDone, dailyLog.mvd2mOralArticleReciteDone].filter(
          Boolean
        ).length
      : [dailyLog.block1Done, dailyLog.block2Done, dailyLog.block3Done].filter(
          Boolean
        ).length;
  const blocksTotalCount = dailyLog.sessionMode === "mvd_12m" ? 2 : 3;

  const isBacklogTriggered =
    stats.queueCounts.totalOverdueReviews > 90 || preset.backlogRecoveryMode;

  const tabs: Array<{
    id: ConstitutionTabKey;
    labelEn: string;
    labelBn: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "cockpit",
      labelEn: "45m Daily Cockpit",
      labelBn: "দৈনিক ৪৫মি ককপিট",
      icon: <Flame className="w-3.5 h-3.5" />,
    },
    {
      id: "explorer",
      labelEn: "Split Bilingual Explorer",
      labelBn: "সংবিধান এক্সপ্লোরার",
      icon: <BookOpen className="w-3.5 h-3.5" />,
    },
    {
      id: "matrices",
      labelEn: "Matrices, Shadhu & Cases",
      labelBn: "ছক, সাধু শব্দ ও মামলা",
      icon: <Table2 className="w-3.5 h-3.5" />,
    },
    {
      id: "written",
      labelEn: "IRAC Written, Mocks & FSRS",
      labelBn: "লিখিত, মক ও FSRS-6",
      icon: <Scale className="w-3.5 h-3.5" />,
    },
    {
      id: "rulebook",
      labelEn: "Survival Rulebook",
      labelBn: "বিস্তারিত রুলবুক",
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <section className="card-featured p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/bcs"
                className="btn-outline-ink px-2.5 py-1 text-[11px]"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>53rd BCS Hub</span>
              </Link>
              <span className="badge-emerald">
                MODULE 05 • NATIVE FSRS-6 (DR {Math.round(preset.desiredRetention * 100)}%)
              </span>
              <span className="badge-black">
                {campaign.isPreCampaign
                  ? `T-${campaign.daysUntilStart}d Pre-Campaign`
                  : `Month ${campaign.campaignMonth}/10 • Day ${campaign.campaignDay}/300`}
              </span>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111111] mt-2">
              {isEn
                ? "Bangladesh Constitution Mastery (Bangla + English)"
                : "বাংলাদেশের সংবিধান মাস্টারি ইঞ্জিন (বাংলা ও ইংরেজি)"}
            </h1>
            <p className="text-xs text-[#52525B] font-bangla">
              {isEn
                ? `Phase ${campaign.phase.phaseNumber}: ${campaign.phase.titleEn} • Decode -> 2-Col Fold -> Unlock 6 Atomic Cards -> 5+1+1 Retention`
                : `ধাপ ${campaign.phase.phaseNumber}: ${campaign.phase.titleBn} • আগে পাঠ ও ভাঁজ পরীক্ষা -> ৬টি কার্ড আনলক -> ৫+১+১ চক্র`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <div className="px-3 py-2 border-2 border-[#111111] bg-[#ECFDF3]">
              <span className="text-[10px] text-[#52525B] block">
                ACTIVE UNIT
              </span>
              <span className="font-bold text-[#15803D]">
                Unit #{dailyLog.activeUnitNumber}/150
              </span>
            </div>
            <div className="px-3 py-2 border-2 border-[#111111] bg-white">
              <span className="text-[10px] text-[#52525B] block">
                TODAY&apos;S BLOCKS
              </span>
              <span className="font-bold text-[#111111]">
                {blocksDoneCount}/{blocksTotalCount} DONE
              </span>
            </div>
            <div className="px-3 py-2 border-2 border-[#111111] bg-white">
              <span className="text-[10px] text-[#52525B] block">
                DUE QUEUE
              </span>
              <span className="font-bold text-[#1D4ED8]">
                {stats.queueCounts.learningDue + stats.queueCounts.reviewDue}{" "}
                rev + {stats.queueCounts.newAvailable} new
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switcher + Weekly Cadence Strip */}
        <div className="pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {SESSION_MODES.map((m) => {
              const active = dailyLog.sessionMode === m.mode;
              return (
                <button
                  key={m.mode}
                  type="button"
                  onClick={() => patchDailyLog({ sessionMode: m.mode })}
                  className={`px-2.5 py-1.5 text-[11px] font-mono font-bold border-2 transition-all cursor-pointer ${
                    active
                      ? m.mode === "mvd_12m"
                        ? "bg-[#D97706] text-white border-[#111111]"
                        : "bg-[#111111] text-[#4ADE80] border-[#111111] shadow-[2px_2px_0px_#16A34A]"
                      : "bg-white text-[#111111] border-[#D4D4CE] hover:border-[#111111]"
                  }`}
                >
                  {isEn ? m.labelEn : m.labelBn}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-[#52525B]">
            <CalendarClock className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              Written Cycle:{" "}
              <strong className="text-[#111111]">
                {campaign.recommendedWrittenLang === "bn"
                  ? "Odd Week = Bangla (005)"
                  : "Even Week = English"}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {/* Backlog Recovery Banner if > 90 overdue or active */}
      {isBacklogTriggered && (
        <section className="card-crisp p-4 bg-[#FFFBEB] border-2 border-[#D97706] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-[#92400E]">
                {preset.backlogRecoveryMode
                  ? "Backlog Recovery Mode Active — New Cards Paused (0/day)"
                  : `Overdue Queue Notice: ${stats.queueCounts.totalOverdueReviews} reviews due`}
              </p>
              <p className="text-[#78350F]">
                Clear overdue FSRS-6 reviews in 25–30/day batches with 0 new
                cards before decoding new units.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleEnableBacklogRecovery()}
            className="btn-outline-ink text-xs px-3 py-1.5 bg-white"
          >
            <BatteryLow className="w-3.5 h-3.5 text-[#D97706]" />
            <span>
              {preset.backlogRecoveryMode
                ? "Exit Backlog Recovery Mode"
                : "Pause New Cards (Recovery Mode)"}
            </span>
          </button>
        </section>
      )}

      {/* 5 Primary Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-2 transition-all cursor-pointer ${
                active
                  ? "bg-[#111111] text-white border-[#111111] shadow-[3px_3px_0px_#16A34A]"
                  : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
              }`}
            >
              {tab.icon}
              <span>{isEn ? tab.labelEn : tab.labelBn}</span>
              {tab.id === "cockpit" && blocksDoneCount === blocksTotalCount && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Body */}
      {activeTab === "cockpit" && (
        <DailyConstitutionCockpit
          data={data}
          onPatchDailyLog={patchDailyLog}
          onReplaceWorkspace={(ws) => setData(ws)}
          onOpenTab={(t) => setActiveTab(t)}
        />
      )}

      {activeTab === "explorer" && (
        <BilingualExplorerTab
          articleIndex={data.articleIndex}
          unitProgressMap={data.unitProgressMap}
          initialArticles={data.activeUnitArticles}
          onRefreshWorkspace={refreshAll}
        />
      )}

      {activeTab === "matrices" && (
        <MatricesAndLivingLawTab
          articleIndex={data.articleIndex}
          activeCardsSample={data.activeCardsSample}
          leechCards={data.leechCards}
          onRefreshWorkspace={refreshAll}
        />
      )}

      {activeTab === "written" && (
        <WrittenAndMocksTab
          todayLogical={data.todayLogical}
          campaign={data.campaign}
          preset={data.preset}
          stats={data.stats}
          writtenLogs={data.writtenLogs}
          onRefreshWorkspace={refreshAll}
        />
      )}

      {activeTab === "rulebook" && (
        <ConstitutionRulebookTab
          dailyLog={data.dailyLog}
          onJumpToCockpit={() => setActiveTab("cockpit")}
        />
      )}

      {/* Isolated Database Reset Controls */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • ISOLATED CONSTITUTION CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s 3-block Constitution checklist or wipe all
              Constitution FSRS-6 revlogs, 150-unit locks & written logs back to
              Day 0 (Vocab, Newspaper, Speaking & Math stay untouched).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => void handleReset("today")}
              className="btn-outline-ink px-3 py-1.5 text-xs disabled:opacity-50"
            >
              {resettingScope === "today" ? (
                <AlMuflihSpinner size="xs" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>Reset Today&apos;s Log</span>
            </button>

            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => setResetPanelOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-[#DC2626] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All Constitution (Day 0)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This permanently clears all Constitution daily logs, FSRS-6
              revlogs, 150-unit unlock records & written logs, and restores the
              842 seeded cards to Day 0 locked state. Other BCS modules stay
              intact.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResetPanelOpen(false)}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resettingScope !== null}
                onClick={() => void handleReset("all")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-[#DC2626] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer disabled:opacity-60"
              >
                {resettingScope === "all" ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Wipe All</span>
              </button>
            </div>
          </div>
        )}

        {resetFeedback && (
          <p className="mt-3 text-xs font-mono font-bold text-[#15803D]">
            ✓ {resetFeedback}
          </p>
        )}
      </section>
    </main>
  );
}
