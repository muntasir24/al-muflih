"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BatteryLow,
  BookOpen,
  Calculator,
  CalendarClock,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { getMathWeekSpec } from "@/lib/bcs/math-curriculum";
import {
  MATH_PHASES,
  WEEKLY_ROLE_SCHEDULE,
  type MathDailyLogDTO,
  type MathDailyRole,
  type MathSessionMode,
  type MathWorkspacePayload,
} from "@/lib/bcs/math-types";
import { DailyMathCockpit } from "./DailyMathCockpit";
import { CurriculumAndErrorVaultTab } from "./CurriculumAndErrorVaultTab";
import { MocksAndExitGatesTab } from "./MocksAndExitGatesTab";
import { MathRulebookTab } from "./MathRulebookTab";

export type MathTabKey = "cockpit" | "vault" | "mocks" | "rulebook";

interface MathWorkspaceProps {
  initialData: MathWorkspacePayload;
  initialTab?: MathTabKey;
}

const ROLE_PILLS: readonly {
  role: MathDailyRole;
  labelEn: string;
  labelBn: string;
}[] = [
  {
    role: "math_core",
    labelEn: "Sat/Tue • Math Core",
    labelBn: "শনি/মঙ্গল • মূল গণিত",
  },
  {
    role: "math_written",
    labelEn: "Sun/Wed • Math + 5m Written",
    labelBn: "রবি/বুধ • গণিত + ৫ নম্বর লিখিত",
  },
  {
    role: "ma_focus",
    labelEn: "Mon • 100% Mental Ability",
    labelBn: "সোম • ১০০% মানসিক দক্ষতা",
  },
  {
    role: "math_ma_mix",
    labelEn: "Thu • 35m Math + 25m MA",
    labelBn: "বৃহস্পতি • গণিত + MA স্প্রিন্ট",
  },
];

export function MathWorkspace({
  initialData,
  initialTab = "cockpit",
}: MathWorkspaceProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [data, setData] = useState<MathWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<MathTabKey>(initialTab);
  const [showFlowBanner, setShowFlowBanner] = useState(true);

  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<MathDailyLogDTO> | null>(null);
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/math/workspace", {
      cache: "no-store",
    });
    if (res.ok) {
      const next = (await res.json()) as MathWorkspacePayload;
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

      await fetch("/api/bcs/math/daily-log", {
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
    (patch: Partial<MathDailyLogDTO>) => {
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

      const res = await fetch("/api/bcs/math/reset", {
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
          `Cleared today's (${data.todayLogical}) Math & Mental Ability checkbook log.`
        );
      } else {
        setResetPanelOpen(false);
        setResetFeedback(
          "All Math & Mental Ability daily logs, K/C/S/T spaced errors, 43-week checkboxes & mock scores reset to Day 0 (Vocab, Newspaper & Speaking untouched)."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats } = data;
  const activeWeekSpec = getMathWeekSpec(dailyLog.weekNumber);
  const activePhase =
    MATH_PHASES.find((p) => p.phaseNumber === activeWeekSpec.phaseNumber) ??
    campaign.phase;

  function toggleMode(targetMode: MathSessionMode) {
    if (dailyLog.sessionMode === targetMode) {
      const fallbackRole =
        campaign.todaySchedule.dailyRole === "friday_engine"
          ? "math_core"
          : campaign.todaySchedule.dailyRole;
      patchDailyLog({
        sessionMode: "weekday_60m",
        dailyRole: fallbackRole,
      });
      return;
    }
    if (targetMode === "friday_3h") {
      patchDailyLog({
        sessionMode: "friday_3h",
        dailyRole: "friday_engine",
      });
    } else {
      patchDailyLog({ sessionMode: targetMode });
    }
  }

  function handleSelectRole(role: MathDailyRole) {
    const defaultTarget =
      role === "ma_focus" ? 20 : role === "math_ma_mix" ? 15 : 8;
    patchDailyLog({
      sessionMode: "weekday_60m",
      dailyRole: role,
      interleavedTargetCount: defaultTarget,
    });
  }

  const activeRoleSchedule =
    WEEKLY_ROLE_SCHEDULE.find((s) => s.dailyRole === dailyLog.dailyRole) ??
    campaign.todaySchedule;

  const progressPills =
    dailyLog.sessionMode === "emergency_15m"
      ? [
          {
            label: "E1 • 10m Formula / Due Error",
            done: dailyLog.emergencyFormula10mDone,
            sub: `${data.dueErrors.length + data.dueFormulas.length} due today`,
          },
          {
            label: "E2 • 5m 5-MCQ Zero-Calc Set",
            done: dailyLog.emergencyFiveMcq5mDone,
            sub: "Never miss twice!",
          },
        ]
      : dailyLog.sessionMode === "friday_3h"
      ? [
          {
            label: "F1 • 40m Cold Error Purge",
            done: dailyLog.fridayErrorPurgeDone,
            sub: `${data.dueErrors.length} due K/C/S/T slips`,
          },
          {
            label: "F2 • 90–120m Timed Mock",
            done: dailyLog.fridayMockDone,
            sub:
              activePhase.phaseNumber <= 2
                ? "Preli 35m / Half Written"
                : "Full 3h Written Math+MA",
          },
          {
            label: "F3 • 45m K/C/S/T Post-Mortem",
            done: dailyLog.fridayPostMortemDone,
            sub: `Prep Week ${Math.min(43, dailyLog.weekNumber + 1)} NCTB`,
          },
        ]
      : [
          {
            label: "01 • 10m Retrieval Warm-Up",
            done: dailyLog.block1Done,
            sub:
              dailyLog.warmupKind === "fluency_bootcamp"
                ? `Fluency: ${dailyLog.warmupDrillsCorrect}/${dailyLog.warmupDrillsAnswered}`
                : `Formulas: ${dailyLog.formulasReviewedCount} recalled`,
          },
          {
            label: "02 • 20m Backward Fading",
            done: dailyLog.block2Done,
            sub: `${
              [
                dailyLog.fadingStep1WorkedDone,
                dailyLog.fadingStep2Last1Done,
                dailyLog.fadingStep3Last2Done,
                dailyLog.fadingStep4ColdWrittenDone,
              ].filter(Boolean).length
            }/4 fading steps`,
          },
          {
            label: "03 • 20m Interleaved No-Calc",
            done: dailyLog.block3Done,
            sub: `${dailyLog.interleavedSolvedCount}/${dailyLog.interleavedTargetCount} solved${
              dailyLog.dailyRole === "math_written"
                ? dailyLog.writtenFiveMarkDone
                  ? " · 5m Written ✓"
                  : " · +1 5m Written"
                : ""
            }`,
          },
          {
            label: "04 • 10m K/C/S/T Error Spiral",
            done: dailyLog.block4Done,
            sub: `${dailyLog.dueErrorsResolvedCount} due fixed · ${dailyLog.newErrorsLoggedCount} logged`,
          },
        ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div>
          <Link
            href="/bcs"
            className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#52525B] hover:text-[#111111]"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>53RD BCS HUB</span>
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
              {campaign.isPreCampaign
                ? `STEP 0 • ${campaign.daysUntilStart}D UNTIL JAN 1 (DAY-1 DIAGNOSTIC)`
                : `DAY ${campaign.campaignDay} / 300 • WK ${dailyLog.weekNumber} / 43`}
            </span>
            <span className="px-2.5 py-0.5 bg-[#FFFDF0] border border-[#111111] text-[10px] font-mono font-bold text-[#111111]">
              {activePhase.shortTitle.toUpperCase()} ({activePhase.monthsLabel})
            </span>
            <span className="text-[11px] font-mono font-bold text-[#52525B]">
              1H DAILY + 3H FRIDAY = 387H · 135 OBJECTIVE MARKS
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-1 flex items-center gap-2">
            <Calculator className="w-6 h-6 text-[#16A34A] shrink-0" />
            <span>53rd BCS Mathematical Reasoning &amp; Mental Ability</span>
          </h1>
        </div>

        {/* Mode Switchers */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleMode("emergency_15m")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "emergency_15m"
                ? "bg-[#FACC15] text-[#111111] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <BatteryLow className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "emergency_15m"
                ? "15m Emergency Floor: ON"
                : "15m Emergency Floor"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleMode("friday_3h")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "friday_3h"
                ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "friday_3h"
                ? "Friday 3h Engine: ON"
                : "Friday 3h Engine"}
            </span>
          </button>
        </div>
      </section>

      {/* Weekday Role Strip + Cognitive Loop Explainer Banner */}
      <section className="card-crisp bg-[#FFFDF0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span className="text-xs font-mono font-extrabold uppercase text-[#111111]">
              {dailyLog.sessionMode === "friday_3h"
                ? isEn
                  ? "FRIDAY 3-HOUR (180M) CONSOLIDATION & FULL SIMULATION ENGINE"
                  : "শুক্রবার ৩ ঘণ্টার (১৮০ মি) রিভিশন, বকেয়া ভুল শূন্যকরণ ও পূর্ণাঙ্গ মক ইঞ্জিন"
                : dailyLog.sessionMode === "emergency_15m"
                ? isEn
                  ? "15-MINUTE EMERGENCY FLOOR — NEVER MISS TWICE"
                  : "১৫ মিনিটের ইমার্জেন্সি ফ্লোর — ব্যস্ত বা অসুস্থ দিনে ধারাবাহিকতা রক্ষা"
                : isEn
                ? `TODAY'S 60-MIN ROLE: ${activeRoleSchedule.badgeEn}`
                : `আজকের ৬০ মিনিটের রুটিন: ${activeRoleSchedule.badgeBn}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {dailyLog.sessionMode === "weekday_60m" &&
              ROLE_PILLS.map((rp) => (
                <button
                  key={rp.role}
                  type="button"
                  onClick={() => handleSelectRole(rp.role)}
                  className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                    dailyLog.dailyRole === rp.role
                      ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                      : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                  }`}
                >
                  {isEn ? rp.labelEn : rp.labelBn}
                </button>
              ))}
            <button
              type="button"
              onClick={() => setShowFlowBanner((v) => !v)}
              className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
            >
              {showFlowBanner ? "Hide Flow" : "Show Flow"}
            </button>
          </div>
        </div>

        {showFlowBanner && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs font-bangla">
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#15803D]">
                {isEn
                  ? "1. Min 0–10 • Warm-Up"
                  : "১. মিনিট ০–১০ • ওয়ার্ম-আপ"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "No-calculator tables/squares/fractions/MA symmetry flasher (M1–2) or Blank-Sheet Formula Spiral (M3–10)."
                  : "ক্যালকুলেটর ছাড়া নামতা/বর্গ/ভগ্নাংশ/প্রতিবিম্ব ফ্ল্যাশার (মাস ১–২) অথবা সাদা কাগজে না দেখে সূত্র লেখা (মাস ৩–১০)।"}
              </p>
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#111111]">
                {isEn
                  ? "2. Min 10–30 • Backward Fading"
                  : "২. মিনিট ১০–৩০ • ব্যাকওয়ার্ড ফেডিং"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Study 1 NCTB worked example -> cover final step -> cover last 2 steps -> solve 1 cold in Written 'দেওয়া আছে / প্রশ্নমতে' style."
                  : "NCTB উদাহরণ বুঝুন -> শেষ ধাপ ঢেকে করুন -> শেষ ২ ধাপ ঢেকে করুন -> না দেখে 'দেওয়া আছে / প্রশ্নমতে' ফরম্যাটে সমাধান করুন।"}
              </p>
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#111111]">
                {isEn
                  ? "3. Min 30–50 • Interleaved No-Calc"
                  : "৩. মিনিট ৩০–৫০ • মিক্সড নো-ক্যালক"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Shuffled problems across 3–4 prior chapters + MA with ZERO calculator (+1 full 5-mark Written solution on Sun & Wed)."
                  : "আগের ৩–৪টি অধ্যায় + মানসিক দক্ষতার শাফলড প্র্যাকটিস (ক্যালকুলেটর ছাড়া; রবি ও বুধবার +১টি ৫ নম্বরের লিখিত সমাধান)।"}
              </p>
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#111111]">
                {isEn
                  ? "4. Min 50–60 • K/C/S/T Spiral"
                  : "৪. মিনিট ৫০–৬০ • K/C/S/T ভুল লগ"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Re-solve due D+1/4/12/28 errors cold on paper, tag today's slips (K/C/S/T) + 1-sentence why, or 1-paste from /bcs-math-auditor."
                  : "বকেয়া D+1/4/12/28 ভুল না দেখে খাতায় করুন এবং আজকের ভুলগুলো K/C/S/T কোডসহ বা /bcs-math-auditor থেকে ১-পেস্টে জমা দিন।"}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Live Block Progress Strip */}
      <section
        className={`grid gap-2.5 ${
          progressPills.length === 2
            ? "grid-cols-1 sm:grid-cols-2"
            : progressPills.length === 3
            ? "grid-cols-1 sm:grid-cols-3"
            : "grid-cols-2 sm:grid-cols-4"
        }`}
      >
        {progressPills.map((st) => (
          <div
            key={st.label}
            className={`px-3 py-2 border-1.5 flex items-center justify-between gap-2 ${
              st.done
                ? "bg-[#ECFDF3] border-[#16A34A]"
                : "bg-white border-[#E4E4DF]"
            }`}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold text-[#111111] truncate">
                {st.label}
              </div>
              <div className="text-[10px] font-mono text-[#52525B] truncate">
                {st.sub}
              </div>
            </div>
            {st.done && (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            )}
          </div>
        ))}
      </section>

      {/* 4 Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {(
          [
            {
              key: "cockpit",
              label:
                dailyLog.sessionMode === "friday_3h"
                  ? "01 • Friday 3h Mock Cockpit"
                  : "01 • Daily 60m Checkbook Cockpit",
            },
            {
              key: "vault",
              label: `02 • 43-Wk NCTB Ladder & K/C/S/T Vault (${stats.activeErrorsCount})`,
            },
            {
              key: "mocks",
              label: `03 • Mocks, Exit Gates & -0.50 Audit (${data.mocks.length})`,
            },
            {
              key: "rulebook",
              label: "04 • Detailed Rulebook & 4 Neon Skills",
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-xs font-mono font-bold border-2 cursor-pointer transition-colors ${
              activeTab === tab.key
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
            }`}
          >
            {tab.key === "rulebook" && (
              <BookOpen className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-[#16A34A]" />
            )}
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Tab Content */}
      {activeTab === "cockpit" && (
        <DailyMathCockpit
          todayLogical={data.todayLogical}
          campaign={campaign}
          dailyLog={dailyLog}
          dueErrors={data.dueErrors}
          dueFormulas={data.dueFormulas}
          stats={stats}
          onPatchDailyLog={patchDailyLog}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "vault" && (
        <CurriculumAndErrorVaultTab
          todayLogical={data.todayLogical}
          activeWeekNumber={dailyLog.weekNumber}
          weekProgressMap={data.weekProgressMap}
          theoremsDoneMap={data.theoremsDoneMap}
          allVaultItems={data.allVaultItems}
          stats={stats}
          onSelectActiveWeek={(wk) => {
            const spec = getMathWeekSpec(wk);
            patchDailyLog({
              weekNumber: wk,
              activeTopicTitle:
                dailyLog.dailyRole === "ma_focus"
                  ? spec.maFocusEn
                  : spec.nctbRef,
            });
            setActiveTab("cockpit");
          }}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "mocks" && (
        <MocksAndExitGatesTab
          todayLogical={data.todayLogical}
          campaign={campaign}
          mocks={data.mocks}
          stats={stats}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "rulebook" && (
        <MathRulebookTab
          dailyLog={dailyLog}
          onJumpToCockpit={() => setActiveTab("cockpit")}
        />
      )}

      {/* Testing & Database Reset Controls */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • TESTING CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s Math &amp; Mental Ability checkbook log or wipe
              all Math logs, K/C/S/T errors, 43-week progress &amp; mocks back
              to Day 0.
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
              <span>Reset All Math &amp; MA (Day 0)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This permanently deletes all Math &amp; Mental Ability daily logs,
              K/C/S/T spaced error items, 43-week checkboxes, and mock test logs
              in Neon Postgres (Vocab, Newspaper &amp; Speaking stay untouched).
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
