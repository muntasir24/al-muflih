"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BatteryLow,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type {
  NewspaperDailyLogDTO,
  NewspaperSessionMode,
  NewspaperWorkspacePayload,
} from "@/lib/bcs/newspaper-types";
import { DailyNewspaperCockpit } from "./DailyNewspaperCockpit";
import { NewspaperScorecardTab } from "./NewspaperScorecardTab";
import { NewspaperRulebookTab } from "./NewspaperRulebookTab";

export type NewspaperTabKey = "cockpit" | "scorecard" | "rulebook";

interface NewspaperWorkspaceProps {
  initialData: NewspaperWorkspacePayload;
  initialTab?: NewspaperTabKey;
}

export function NewspaperWorkspace({
  initialData,
  initialTab = "cockpit",
}: NewspaperWorkspaceProps) {
  const [data, setData] = useState<NewspaperWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<NewspaperTabKey>(initialTab);
  const [seedingDemo, setSeedingDemo] = useState(false);

  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<NewspaperDailyLogDTO> | null>(
    null
  );
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/newspaper/workspace", {
      cache: "no-store",
    });
    if (res.ok) {
      const next = (await res.json()) as NewspaperWorkspacePayload;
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

      await fetch("/api/bcs/newspaper/daily-log", {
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
    (patch: Partial<NewspaperDailyLogDTO>) => {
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

  async function handleSeedDemo() {
    setSeedingDemo(true);
    setResetFeedback(null);
    try {
      const res = await fetch("/api/bcs/newspaper/seed-demo", {
        method: "POST",
      });
      if (res.ok) {
        await refreshAll();
        setResetFeedback(
          "Loaded Dec-27 2-Hour Sample Day (Yesterday + Today's Top-2 Editorials, 5 Collocations, 2 Mentor Sentences, Physical 10-Tab Khata pointer & Month-0 Audit)!"
        );
      }
    } finally {
      setSeedingDemo(false);
    }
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

      const res = await fetch("/api/bcs/newspaper/reset", {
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
          `Cleared today's (${data.todayLogical}) 2-hour Newspaper log.`
        );
      } else {
        setResetPanelOpen(false);
        setResetFeedback(
          "All Newspaper daily logs & Monthly Zero-AI audits reset to Day 0 (Module 01 Vocab untouched)."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats } = data;
  const phase = campaign.phase;

  function setSessionMode(nextMode: NewspaperSessionMode) {
    patchDailyLog({ sessionMode: nextMode });
  }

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
                ? `STEP 0 • ${campaign.daysUntilStart}D UNTIL JAN 1`
                : `DAY ${campaign.campaignDay} / 300 • ${phase.shortTitle.toUpperCase()}`}
            </span>
            <span className="text-[11px] font-mono font-bold text-[#52525B]">
              4×30M (2H/DAY) · SAVES +1H/DAY FOR MATH &amp; BASICS · GEMINI 4 NEON
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-1">
            53rd BCS 2-Hour Newspaper, Translation, Writing &amp; Speaking
          </h1>
        </div>

        {/* Day Mode Switches */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSessionMode(
                dailyLog.sessionMode === "zero_day_15m"
                  ? "weekday_4x30"
                  : "zero_day_15m"
              )
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "zero_day_15m"
                ? "bg-[#FACC15] text-[#111111] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <BatteryLow className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "zero_day_15m"
                ? "15m Zero-Day: ON"
                : "15m Zero-Day"}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setSessionMode(
                dailyLog.sessionMode === "friday_simulation"
                  ? "weekday_4x30"
                  : "friday_simulation"
              )
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "friday_simulation"
                ? "bg-[#111111] text-[#FACC15] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "friday_simulation"
                ? "Friday 2h Zero-AI: ON"
                : "Friday 2h Zero-AI"}
            </span>
          </button>
        </div>
      </section>

      {/* 4-Block 120-Min Progress Pills */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          {
            label: "01 Input & Triage (30m)",
            done: dailyLog.block1Done,
            sub: dailyLog.readingWpm
              ? `${dailyLog.readingWpm} wpm`
              : dailyLog.englishTitle
              ? "Top-2 Set"
              : "Triage + Top 2",
          },
          {
            label: "02 Cols & Translation (30m)",
            done: dailyLog.block2Done,
            sub: `${dailyLog.collocations.length} cols${
              dailyLog.translationScore25
                ? ` · ${dailyLog.translationScore25}/25`
                : ""
            }`,
          },
          {
            label: "03 Writing & Khata (30m)",
            done: dailyLog.block3Done,
            sub: dailyLog.writingScore10
              ? `Score: ${dailyLog.writingScore10}/10`
              : dailyLog.khataLoggedDone
              ? "Physical Khata ✓"
              : "15m Pen + Khata",
          },
          {
            label: "04 Speaking & Viva (30m)",
            done: dailyLog.block4Done,
            sub: dailyLog.vivaQaDone
              ? "Shadow + Viva ✓"
              : `8m Shadow · ${campaign.use432Timer ? "4/3/2" : "3/2/1"}`,
          },
        ].map((b) => (
          <div
            key={b.label}
            className={`px-3 py-2 border-1.5 flex items-center justify-between gap-2 ${
              b.done
                ? "bg-[#ECFDF3] border-[#16A34A]"
                : "bg-white border-[#E4E4DF]"
            }`}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold text-[#111111] truncate">
                {b.label}
              </div>
              <div className="text-[10px] font-mono text-[#52525B] truncate">
                {b.sub}
              </div>
            </div>
            {b.done && (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            )}
          </div>
        ))}
      </section>

      {/* 3 Clean Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {(
          [
            { key: "cockpit", label: "01 • Daily 2h Cockpit" },
            { key: "scorecard", label: "02 • Zero-AI Scorecard & Stats" },
            {
              key: "rulebook",
              label: "03 • Simple Rulebook & Neon Skills",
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

      {/* Tab Body */}
      {activeTab === "cockpit" && (
        <DailyNewspaperCockpit
          todayLogical={data.todayLogical}
          campaign={campaign}
          dailyLog={dailyLog}
          onPatchDailyLog={patchDailyLog}
          onRefresh={refreshAll}
          onSeedDemo={handleSeedDemo}
          seedingDemo={seedingDemo}
        />
      )}

      {activeTab === "scorecard" && (
        <NewspaperScorecardTab
          todayLogical={data.todayLogical}
          stats={stats}
          monthlyAudits={data.monthlyAudits}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "rulebook" && <NewspaperRulebookTab />}

      {/* Testing & Database Reset Controls */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • TESTING CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s 2-hour Newspaper log or wipe Newspaper logs
              &amp; Monthly Zero-AI scorecard history back to Day 0.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={seedingDemo || resettingScope !== null}
              onClick={() => void handleSeedDemo()}
              className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
            >
              {seedingDemo ? (
                <AlMuflihSpinner size="xs" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
              )}
              <span>Load Sample Day (Dec 27)</span>
            </button>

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
              <span>Reset All Newspaper (Day 0)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This permanently deletes all Newspaper daily logs and monthly
              Zero-AI audits in Neon Postgres (Module 01 Vocab FSRS-6 stays
              safe).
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
