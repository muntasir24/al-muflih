"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BatteryLow,
  Calendar,
  CheckCircle2,
  Flame,
  GraduationCap,
  HelpCircle,
  Layers,
  NotebookPen,
  RotateCcw,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type {
  UttoronDailyLogDTO,
  UttoronDayMode,
  UttoronWorkspacePayload,
} from "@/lib/bcs/uttoron-types";
import {
  DailyUttoronCockpit,
  type CockpitQueueMode,
} from "./DailyUttoronCockpit";
import { ConfusionKhataStudioTab } from "./ConfusionKhataStudioTab";
import { MasterSyllabusBoardTab } from "./MasterSyllabusBoardTab";
import { RoutineAndExamAutopsyTab } from "./RoutineAndExamAutopsyTab";
import { AnalyticsAndSettingsTab } from "./AnalyticsAndSettingsTab";
import { UttoronRulebookTab } from "./UttoronRulebookTab";

export type UttoronTabKey =
  | "cockpit"
  | "confusion"
  | "syllabus"
  | "routine"
  | "analytics"
  | "rulebook";

interface UttoronWorkspaceProps {
  initialData: UttoronWorkspacePayload;
  initialTab?: UttoronTabKey;
}

const DAY_MODES: readonly {
  mode: UttoronDayMode;
  labelEn: string;
  labelBn: string;
}[] = [
  {
    mode: "recorded_pipeline",
    labelEn: "Recorded 7-Step Flow",
    labelBn: "রেকর্ডেড ৭-ধাপ",
  },
  {
    mode: "exam_confusion_autopsy",
    labelEn: "Exam & Confusion Autopsy",
    labelBn: "এক্সাম ও কনফিউশন অটোপসি",
  },
  {
    mode: "ramadan_morning",
    labelEn: "Ramadan Morning Peak",
    labelBn: "রমজান সকাল পিক",
  },
  {
    mode: "emergency_due_only",
    labelEn: "⚡ Emergency Due-Only",
    labelBn: "⚡ জরুরি শুধু ডিউ",
  },
];

export function UttoronWorkspace({
  initialData,
  initialTab = "cockpit",
}: UttoronWorkspaceProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [data, setData] = useState<UttoronWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<UttoronTabKey>(initialTab);
  const [queueMode, setQueueMode] = useState<CockpitQueueMode>("main");
  const [preExamScopeCodes, setPreExamScopeCodes] = useState<string[]>([]);
  const [preExamTitle, setPreExamTitle] = useState<string | null>(null);
  const [showFlowBanner, setShowFlowBanner] = useState(true);

  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<UttoronDailyLogDTO> | null>(null);
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/uttoron/workspace", {
      cache: "no-store",
    });
    if (res.ok) {
      const next = (await res.json()) as UttoronWorkspacePayload;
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

      await fetch("/api/bcs/uttoron/daily-log", {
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
    (patch: Partial<UttoronDailyLogDTO>) => {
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

  async function handleSwitchDayMode(nextMode: UttoronDayMode) {
    setData((prev) => ({
      ...prev,
      dailyLog: { ...prev.dailyLog, dayMode: nextMode },
    }));
    await fetch("/api/bcs/uttoron/daily-log", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        logDate: data.todayLogical,
        dayMode: nextMode,
      }),
    }).catch(() => {});
    await refreshAll();
  }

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

  async function handleToggleBacklogRecovery() {
    await fetch("/api/bcs/uttoron/preset", {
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
      const res = await fetch("/api/bcs/uttoron/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          scope === "today"
            ? { scope: "today", logDate: data.todayLogical }
            : { scope: "all" }
        ),
      });
      if (!res.ok) throw new Error("Reset failed.");
      await refreshAll();
      setResetPanelOpen(false);
      setResetFeedback(
        scope === "today"
          ? `Cleared today's (${data.todayLogical}) Uttoron daily log.`
          : "Reset all Uttoron cards, revlogs, Confusion Khata, exam logs & progress back to Day 0 (Part-01 routine re-seeded)."
      );
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats, preset } = data;
  const pillarsDone = [
    dailyLog.stepFsrsDone,
    dailyLog.stepLecturePipelineDone,
    dailyLog.stepConfusionHarvestDone,
  ].filter(Boolean).length;

  const isBacklogTriggered =
    stats.queueCounts.totalOverdueReviews > 180 || preset.backlogRecoveryMode;

  const tabs: Array<{
    id: UttoronTabKey;
    labelEn: string;
    labelBn: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: "cockpit",
      labelEn: "Cockpit & FSRS-6",
      labelBn: "ককপিট ও FSRS-6",
      icon: <Flame className="w-3.5 h-3.5" />,
      badge: data.queue.length > 0 ? String(data.queue.length) : undefined,
    },
    {
      id: "confusion",
      labelEn: "Confusion Khata & AI",
      labelBn: "কনফিউশন খাতা ও AI",
      icon: <NotebookPen className="w-3.5 h-3.5" />,
      badge:
        stats.pendingStagingCount > 0
          ? `${stats.pendingStagingCount} pending`
          : undefined,
    },
    {
      id: "syllabus",
      labelEn: "135+20 Syllabus & Board",
      labelBn: "১৩৫+২০ সিলেবাস বোর্ড",
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      id: "routine",
      labelEn: "Routine, Part-02+ & -0.50",
      labelBn: "রুটিন, পার্ট-২ ও এক্সাম",
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      id: "analytics",
      labelEn: "Analytics & FSRS Settings",
      labelBn: "অ্যানালিটিক্স ও সেটিংস",
      icon: <TrendingUp className="w-3.5 h-3.5" />,
    },
    {
      id: "rulebook",
      labelEn: "Rulebook & Flowcharts",
      labelBn: "রুলবুক ও ফ্লোচার্ট",
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Master Header */}
      <section className="card-featured bg-white p-5 sm:p-6 space-y-4">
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
                MODULE 07 • UTTORON 53RD PIONEER • FSRS-6 (88% / 90%)
              </span>
              <span className="badge-black">
                {campaign.isPreCampaign
                  ? `T-${campaign.daysUntilStart}d Pre-Campaign`
                  : `Month ${campaign.campaignMonth}/${preset.campaignMonthsTarget} • Day ${campaign.campaignDay}`}
              </span>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111111] mt-2 font-bangla flex items-center gap-2.5">
              <GraduationCap className="w-7 h-7 text-[#16A34A] shrink-0" />
              <span>
                {isEn
                  ? "Uttoron 53rd BCS Pioneer FSRS-6 & Confusion Khata OS"
                  : "উত্তরণ ৫৩তম বিসিএস পয়োনিয়ার FSRS-6 ও কনফিউশন খাতা মাস্টার OS"}
              </span>
            </h1>
            <p className="text-xs text-[#52525B] font-bangla">
              Phase {campaign.phase.phaseNumber}:{" "}
              {isEn ? campaign.phase.titleEn : campaign.phase.titleBn} •
              Zero-Anki Native FSRS-6 · Self-Paced Recorded Pipeline · Part-02+
              Auto-Adjust
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <div className="px-3 py-2 border-2 border-[#111111] bg-[#ECFDF3]">
              <span className="text-[10px] text-[#52525B] block">
                ACTIVE LECTURE
              </span>
              <span className="font-bold text-[#15803D]">
                {dailyLog.activeLectureCode}
              </span>
            </div>
            <div className="px-3 py-2 border-2 border-[#111111] bg-white">
              <span className="text-[10px] text-[#52525B] block">
                TODAY&apos;S PILLARS
              </span>
              <span className="font-bold text-[#111111]">
                {pillarsDone}/3 DONE
              </span>
            </div>
            <div className="px-3 py-2 border-2 border-[#111111] bg-white">
              <span className="text-[10px] text-[#52525B] block">
                FOUNDATION
              </span>
              <span className="font-bold text-[#15803D]">
                {stats.totalFoundationVideosCleared}/347
              </span>
            </div>
            <div className="px-3 py-2 border-2 border-[#111111] bg-white">
              <span className="text-[10px] text-[#52525B] block">
                DUE FSRS QUEUE
              </span>
              <span className="font-bold text-[#1D4ED8]">
                {stats.queueCounts.learningDue + stats.queueCounts.reviewDue}{" "}
                rev + {stats.queueCounts.newAvailable} new
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {DAY_MODES.map((m) => {
              const active = dailyLog.dayMode === m.mode;
              return (
                <button
                  key={m.mode}
                  type="button"
                  onClick={() => void handleSwitchDayMode(m.mode)}
                  className={`px-3 py-1.5 text-[11px] font-mono font-bold border-2 cursor-pointer transition-all ${
                    active
                      ? m.mode === "emergency_due_only"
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

          <button
            type="button"
            onClick={() => setShowFlowBanner((v) => !v)}
            className="px-3 py-1 border border-[#111111] bg-[#FBFBF8] hover:bg-[#ECFDF3] text-[11px] font-mono font-bold cursor-pointer"
          >
            {showFlowBanner
              ? "Hide Start-to-End Flow • লুকান"
              : "Show Start-to-End Flow • সহজ ফ্লো"}
          </button>
        </div>
      </section>

      {/* Collapsible Live Start-to-End 3-Step Daily Flowchart */}
      {showFlowBanner && activeTab === "cockpit" && (
        <section className="card-crisp p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-extrabold text-[#16A34A] uppercase">
              SELF-PACED DAILY LOOP • সময়ের চাপ নেই — আজ শুধু এই ৩টি ধাপ করুন
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("rulebook")}
              className="text-[11px] font-mono font-bold underline text-[#15803D] cursor-pointer"
            >
              Open Full Rulebook &amp; 4 Flowcharts →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-bangla">
            {[
              {
                num: "PILLAR 1",
                done: dailyLog.stepFsrsDone,
                bn: "১. আগে ডিউ FSRS-6 কার্ড রিভিউ (কনফিউশন খাতা ৯০% + মূল ৮৮%)",
                en: "Clear due FSRS-6 queue first (or Pre-Exam Refresh before exams).",
              },
              {
                num: "PILLAR 2",
                done: dailyLog.stepLecturePipelineDone,
                bn: "২. রেকর্ডেড লেকচার ৭-ধাপ (ভিডিও ১.৫x → YT/Google/ফাউন্ডেশন → প্রিলি বই ও ডাইজেস্ট → নোট → উত্তরণ এক্সাম)",
                en: "Work 7 steps on 1 Recorded Lecture at your own pace.",
              },
              {
                num: "PILLAR 3",
                done: dailyLog.stepConfusionHarvestDone,
                bn: "৩. কনফিউশন খাতা স্টুডিওতে অপশন A vs B ও অদেখা প্রশ্ন FSRS-এ সেভ করুন",
                en: "Turn Option Confusions & Unseen Qs into 90%-DR FSRS cards.",
              },
            ].map((p) => (
              <div
                key={p.num}
                className={`p-3 border-2 ${
                  p.done
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : "bg-white border-[#111111]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                  <span>{p.num}</span>
                  <span className={p.done ? "text-[#15803D]" : "text-[#B45309]"}>
                    {p.done ? "DONE ✓" : "PENDING"}
                  </span>
                </div>
                <p className="font-bold text-[#111111] mt-1">{p.bn}</p>
                <p className="text-[11px] text-[#52525B] mt-0.5">{p.en}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Backlog Recovery Banner */}
      {isBacklogTriggered && (
        <section className="card-crisp p-4 bg-[#FFFBEB] border-2 border-[#D97706] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0" />
            <div className="font-bangla">
              <p className="font-bold text-[#92400E]">
                {preset.backlogRecoveryMode
                  ? "Backlog Recovery Mode Active — New Cards Paused (0/day) & Sorted by Highest Recall First"
                  : `Overdue Notice: ${stats.queueCounts.totalOverdueReviews} reviews due (>180)`}
              </p>
              <p className="text-[#78350F]">
                নতুন কার্ড ০ রেখে দিনে ২৫০টি করে Highest-R (Descending Retrievability) কার্ড শেষ করে ব্যাকলগ ক্লিয়ার করুন।
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleBacklogRecovery()}
            className="btn-outline-ink text-xs px-3 py-1.5 bg-white"
          >
            <BatteryLow className="w-3.5 h-3.5 text-[#D97706]" />
            <span>
              {preset.backlogRecoveryMode
                ? "Exit Recovery Mode"
                : "Enable Backlog Recovery"}
            </span>
          </button>
        </section>
      )}

      {/* 6 Primary Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-2 cursor-pointer transition-all ${
                active
                  ? "bg-[#111111] text-white border-[#111111] shadow-[3px_3px_0px_#16A34A]"
                  : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
              }`}
            >
              {tab.icon}
              <span className="font-bangla">
                {isEn ? tab.labelEn : tab.labelBn}
              </span>
              {tab.badge && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#16A34A] text-white">
                  {tab.badge}
                </span>
              )}
              {tab.id === "cockpit" && pillarsDone === 3 && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Content */}
      {activeTab === "cockpit" && (
        <DailyUttoronCockpit
          data={data}
          queueMode={queueMode}
          preExamScopeCodes={preExamScopeCodes}
          preExamTitle={preExamTitle}
          onChangeQueueMode={setQueueMode}
          onPatchDailyLog={patchDailyLog}
          onReplaceWorkspace={(ws) => setData(ws)}
          onRefresh={refreshAll}
          onOpenTab={(t) => setActiveTab(t)}
        />
      )}

      {activeTab === "confusion" && (
        <ConfusionKhataStudioTab
          data={data}
          onReplaceWorkspace={(ws) => setData(ws)}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "syllabus" && (
        <MasterSyllabusBoardTab
          data={data}
          onPatchDailyLog={patchDailyLog}
          onRefresh={refreshAll}
          onJumpToCockpit={() => setActiveTab("cockpit")}
        />
      )}

      {activeTab === "routine" && (
        <RoutineAndExamAutopsyTab
          data={data}
          onReplaceWorkspace={(ws) => setData(ws)}
          onRefresh={refreshAll}
          onLaunchPreExamRefresh={(scopeCodes, title) => {
            setPreExamScopeCodes(scopeCodes);
            setPreExamTitle(title);
            setQueueMode("pre_exam_refresh");
            setActiveTab("cockpit");
          }}
        />
      )}

      {activeTab === "analytics" && (
        <AnalyticsAndSettingsTab data={data} onRefresh={refreshAll} />
      )}

      {activeTab === "rulebook" && (
        <UttoronRulebookTab
          activeLectureCode={dailyLog.activeLectureCode}
          onJumpToCockpit={() => setActiveTab("cockpit")}
        />
      )}

      {/* Isolated Database Reset Controls */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • ISOLATED UTTORON CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s daily checklist or reset all Uttoron cards,
              revlogs, Confusion Khata &amp; progress back to Day 0 (Modules
              01–06 stay untouched).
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
              <span>Reset All Uttoron (Day 0)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This permanently clears all Uttoron FSRS-6 cards, revlogs,
              staging drafts, lecture progress &amp; exam logs and re-seeds
              Part-01. Other BCS modules stay untouched.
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
