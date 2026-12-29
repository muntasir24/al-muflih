"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BatteryLow,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  HelpCircle,
  Map as MapIcon,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { MAP_PHASES, getPhaseSpec } from "@/lib/bcs/maps-catalog";
import type {
  MapDailyLogDTO,
  MapSessionMode,
  MapUserProgressDTO,
  MapWorkspacePayload,
} from "@/lib/bcs/maps-types";
import { DailyMapCockpit } from "./DailyMapCockpit";
import { MapAtlasAndLeitnerTab } from "./MapAtlasAndLeitnerTab";
import { MapAuditAndExamTab } from "./MapAuditAndExamTab";
import { MapRulebookTab } from "./MapRulebookTab";

export type MapTabKey = "cockpit" | "atlas" | "exam" | "rulebook";

interface MapWorkspaceProps {
  initialData: MapWorkspacePayload;
  initialTab?: MapTabKey;
}

export function MapWorkspace({
  initialData,
  initialTab = "cockpit",
}: MapWorkspaceProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [data, setData] = useState<MapWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<MapTabKey>(initialTab);
  const [showFlowBanner, setShowFlowBanner] = useState(true);

  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<MapDailyLogDTO> | null>(null);
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dailySnapshotRef = useRef<MapDailyLogDTO>(initialData.dailyLog);

  useEffect(() => {
    dailySnapshotRef.current = data.dailyLog;
  }, [data.dailyLog]);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/maps/workspace", { cache: "no-store" });
    if (res.ok) {
      const next = (await res.json()) as MapWorkspacePayload;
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

      await fetch("/api/bcs/maps/daily-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: data.todayLogical,
          targetMapCode: dailySnapshotRef.current.targetMapCode,
          targetOverlayCode: dailySnapshotRef.current.targetOverlayCode,
          ...patch,
        }),
        keepalive: useKeepalive,
      }).catch(() => {});
    },
    [data.todayLogical]
  );

  const patchDailyLog = useCallback(
    (patch: Partial<MapDailyLogDTO>) => {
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

  const patchUserProgress = useCallback(
    async (patch: Partial<MapUserProgressDTO>) => {
      setData((prev) => ({
        ...prev,
        userProgress: { ...prev.userProgress, ...patch },
      }));
      await fetch("/api/bcs/maps/progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }).catch(() => {});
    },
    []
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

      const res = await fetch("/api/bcs/maps/reset", {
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
          `Cleared today's (${data.todayLogical}) Rapid Map daily log.`
        );
      } else {
        setResetPanelOpen(false);
        setResetFeedback(
          "All Rapid Map daily logs, timed attempts, Cepeda slots & setup checklists reset to Day 0."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats, userProgress } = data;
  const activePhase = getPhaseSpec(dailyLog.activePhaseNumber);

  function toggleMode(targetMode: MapSessionMode) {
    if (dailyLog.sessionMode === targetMode) {
      patchDailyLog({ sessionMode: "daily_15m" });
    } else {
      patchDailyLog({ sessionMode: targetMode });
    }
  }

  const progressPills =
    dailyLog.sessionMode === "emergency_5m"
      ? [
          {
            label: "E1 • 3m Cold Due Map Draw",
            done: dailyLog.emergencyColdDueDone,
            sub: `${data.dueCards.length} due today`,
          },
          {
            label: "E2 • 2m Quick M1 (5:7) Sketch",
            done: dailyLog.emergencyQuickM1Done,
            sub: "Never miss twice!",
          },
        ]
      : [
          {
            label: "1 • Memory Warm-Up (0–2m)",
            done: dailyLog.block1Done,
            sub: `${dailyLog.coldDueMapsPassed}/${dailyLog.coldDueMapsAttempted} due passed`,
          },
          {
            label: "2 • Practice + Check (2–10m)",
            done: dailyLog.block2Done,
            sub: `${dailyLog.targetMapCode}${
              dailyLog.targetOverlayCode ? `+${dailyLog.targetOverlayCode}` : ""
            } · ${dailyLog.targetDrawsCount}/${activePhase.drawsPerDay} draws`,
          },
          {
            label: "3 • 3-Map Sprint (10–13m)",
            done: dailyLog.block3Done,
            sub: `${Math.min(3, dailyLog.gauntletMapCodes.length)}/3 sprint rounds`,
          },
          {
            label: "4 • Neon Pro Audit (13–15m)",
            done: dailyLog.block4Done,
            sub: dailyLog.neonAuditDone
              ? "Neon Score Saved ✓"
              : "Photo + 1-line note",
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
                ? `STEP 0 • ${campaign.daysUntilStart}D UNTIL JAN 1 (START TONIGHT)`
                : `DAY ${campaign.campaignDay} / 300 • PHASE ${activePhase.phaseNumber}/5`}
            </span>
            <span className="px-2.5 py-0.5 bg-[#FFFDF0] border border-[#111111] text-[10px] font-mono font-bold text-[#111111]">
              GOAL: &lt;={activePhase.targetSpeedSecs}S ({activePhase.monthsLabel})
            </span>
            <span className="text-[11px] font-mono font-bold text-[#52525B]">
              15 MIN / DAY • 7 CORE MAPS + 6 OVERLAYS • &lt;=30S EXAM GOAL
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-1 flex items-center gap-2">
            <MapIcon className="w-6 h-6 text-[#16A34A] shrink-0" />
            <span>53rd BCS Rapid Freehand Map Mastery</span>
          </h1>
        </div>

        {/* Mode Switchers & Phase Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Active Phase"
            value={dailyLog.activePhaseNumber}
            onChange={(e) =>
              patchDailyLog({
                activePhaseNumber: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
              })
            }
            className="px-2.5 py-1.5 text-xs font-mono font-bold border-2 border-[#111111] bg-white cursor-pointer"
          >
            {MAP_PHASES.map((p) => (
              <option key={p.phaseNumber} value={p.phaseNumber}>
                Phase {p.phaseNumber} ({p.targetSpeedSecs}s · {p.monthsLabel})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => toggleMode("emergency_5m")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "emergency_5m"
                ? "bg-[#FACC15] text-[#111111] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <BatteryLow className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "emergency_5m"
                ? "5m Floor: ON"
                : "5m Floor"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleMode("exam_sim_15m")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "exam_sim_15m"
                ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "exam_sim_15m"
                ? "Exam Prompt Sim: ON"
                : "Exam Prompt Sim"}
            </span>
          </button>
        </div>
      </section>

      {/* New Here? 1-Minute Plain Meaning Guide (English + সহজ বাংলা) */}
      <section className="card-crisp bg-[#FFFDF0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span className="text-xs font-extrabold text-[#111111] font-bangla">
              {isEn
                ? "NEW HERE? 1-MINUTE PLAIN GUIDE — ONLY 15 MIN/DAY, BALLPOINT PEN, NO TRACING"
                : "নতুন হলে ১ মিনিটে সহজ নিয়ম বুঝে নিন — প্রতিদিন মাত্র ১৫ মিনিট (সাধারণ কলম ও সাদা কাগজ)"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowFlowBanner((v) => !v)}
            className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
          >
            {showFlowBanner ? "Hide Guide" : "Show Meaning Guide"}
          </button>
        </div>

        {showFlowBanner && (
          <div className="space-y-3 text-xs font-bangla">
            {/* 4 Terms Explained Simply */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="p-2.5 bg-white border border-[#111111] space-y-1">
                <div className="font-extrabold text-[#15803D]">
                  1. Revision Boxes (Box 1–5)
                </div>
                <p className="text-[#111111] leading-snug">
                  Memory folders (Not test limits): <strong>Box 1</strong> =
                  check every 2 days; <strong>Box 5</strong> = mastered (every
                  21 days). Pass a map → moves up 1 box. Miss → back to Box 1.
                </p>
                <p className="text-[#52525B] leading-snug">
                  <strong>সহজ বাংলা:</strong> এটি মনে রাখার ফোল্ডার। ঠিকভাবে
                  আঁকলে পরের বক্সে (+৪, +৭, +১৪, +২১ দিন) যাবে; ভুল হলে আবার Box
                  1-এ ফিরবে।
                </p>
              </div>

              <div className="p-2.5 bg-white border border-[#111111] space-y-1">
                <div className="font-extrabold text-[#111111]">
                  2. Clear Check Sheet (OHP)
                </div>
                <p className="text-[#111111] leading-snug">
                  A transparent plastic/butter sheet traced once over our
                  printed map. Place it on top of your sketch after drawing to
                  spot bent coastlines in 2 seconds!
                </p>
                <p className="text-[#52525B] leading-snug">
                  <strong>সহজ বাংলা:</strong> স্বচ্ছ পলিথিন বা বাটার পেপারের ওপর
                  আসল ম্যাপ একবার এঁকে রাখুন। আঁকা শেষে খাতার ওপর বসালেই ভুল ধরে
                  ফেলবেন।
                </p>
              </div>

              <div className="p-2.5 bg-white border border-[#111111] space-y-1">
                <div className="font-extrabold text-[#111111]">
                  3. Start Early (Unlock Now)
                </div>
                <p className="text-[#111111] leading-snug">
                  Only <strong>M1 opens on Day 1</strong>, then 1 new map opens
                  every ~9 days so you aren&apos;t overwhelmed. Click{" "}
                  <em>Start Early</em> only if you want an upcoming map now.
                </p>
                <p className="text-[#52525B] leading-snug">
                  <strong>সহজ বাংলা:</strong> চাপ কমাতে প্রতি ~৯ দিনে ১টি করে
                  নতুন ম্যাপ খোলে। আগে শিখতে চাইলে তবেই কেবল{" "}
                  <em>Start Early</em> চাপুন।
                </p>
              </div>

              <div className="p-2.5 bg-white border border-[#111111] space-y-1">
                <div className="font-extrabold text-[#111111]">
                  4. Extra Topic Layers (O1–O6)
                </div>
                <p className="text-[#111111] leading-snug">
                  Optional 8–10s details (Ports, Padma Bridge, Hormuz, UNCLOS)
                  added ONLY in <strong>Months 7+</strong>. Keep{" "}
                  <em>None</em> selected until then!
                </p>
                <p className="text-[#52525B] leading-snug">
                  <strong>সহজ বাংলা:</strong> এগুলো মূল ম্যাপের ওপর বাড়তি তথ্য
                  (মাস ৭ থেকে প্র্যাকটিস করবেন)। এখন এটি <em>None</em>-এ রাখুন।
                </p>
              </div>
            </div>

            {/* Quick 4-Step Timing Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 bg-[#ECFDF3] border border-[#16A34A] p-2.5">
              <div>
                <strong>Step 1 (0–2m):</strong> Draw due maps from memory{" "}
                <span className="text-[#52525B]">(না দেখে আঁকুন)</span>
              </div>
              <div>
                <strong>Step 2 (2–10m):</strong> Follow 4 strokes &amp; check{" "}
                <span className="text-[#52525B]">(স্ট্রোক দেখে প্র্যাকটিস)</span>
              </div>
              <div>
                <strong>Step 3 (10–13m):</strong> 3 fast timed rounds{" "}
                <span className="text-[#52525B]">(পরপর ৩ বার দ্রুত আঁকা)</span>
              </div>
              <div>
                <strong>Step 4 (13–15m):</strong> Photo to Neon Pro + 1 line{" "}
                <span className="text-[#52525B]">(ছবি চেক ও ১ লাইন নোট)</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Live Progress Strip */}
      <section
        className={`grid gap-2.5 ${
          progressPills.length === 2
            ? "grid-cols-1 sm:grid-cols-2"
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

      {/* 4 Simple Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {(
          [
            {
              key: "cockpit",
              label:
                dailyLog.sessionMode === "exam_sim_15m"
                  ? "01 • Cold Exam Prompt Drill"
                  : "01 • Today's 15m Practice",
            },
            {
              key: "atlas",
              label: `02 • 7 Maps & Revision Boxes (${stats.dueCardsCount} due)`,
            },
            {
              key: "exam",
              label: `03 • 6 Common Mistakes (${stats.cadreAuditReviewedCount}/6) & Exam Drill`,
            },
            {
              key: "rulebook",
              label: "04 • Simple Rulebook & Neon Pro Guide",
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
        <DailyMapCockpit
          todayLogical={data.todayLogical}
          campaign={campaign}
          scheduledTarget={data.scheduledTarget}
          userProgress={userProgress}
          dailyLog={dailyLog}
          baseCards={data.baseCards}
          dueCards={data.dueCards}
          stats={stats}
          onPatchDailyLog={patchDailyLog}
          onPatchUserProgress={patchUserProgress}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "atlas" && (
        <MapAtlasAndLeitnerTab
          todayLogical={data.todayLogical}
          activePhaseNumber={dailyLog.activePhaseNumber}
          userProgress={userProgress}
          baseCards={data.baseCards}
          overlayCards={data.overlayCards}
          onPatchDailyLog={patchDailyLog}
          onPatchUserProgress={patchUserProgress}
          onJumpToCockpit={() => setActiveTab("cockpit")}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "exam" && (
        <MapAuditAndExamTab
          todayLogical={data.todayLogical}
          activePhaseNumber={dailyLog.activePhaseNumber}
          userProgress={userProgress}
          baseCards={data.baseCards}
          recentAttempts={data.recentAttempts}
          stats={stats}
          onPatchUserProgress={patchUserProgress}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "rulebook" && (
        <MapRulebookTab
          dailyLog={dailyLog}
          userProgress={userProgress}
          onJumpToCockpit={() => setActiveTab("cockpit")}
        />
      )}

      {/* Export & Reset Footer */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              EXPORT &amp; RESET CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Download your speed log or reset today / all map records to Day 0.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/bcs/maps/export?format=maps_md"
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export .md</span>
            </a>
            <a
              href="/api/bcs/maps/export?format=maps_json"
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup .json</span>
            </a>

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
              <span>Reset Today</span>
            </button>

            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => setResetPanelOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-[#DC2626] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All Maps</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This deletes all Rapid Map logs, timed attempts, and 5-slot cards in
              Neon Postgres (other BCS modules stay untouched).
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
          <p className="text-xs font-mono font-bold text-[#15803D]">
            ✓ {resetFeedback}
          </p>
        )}
      </section>
    </main>
  );
}
