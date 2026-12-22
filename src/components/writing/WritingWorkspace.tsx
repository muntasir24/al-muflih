"use client";

import { useCallback, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  Database,
  Gauge,
  Languages,
  PenTool,
  RefreshCw,
} from "lucide-react";
import { PRACTICE_TIERS } from "@/lib/writing/blueprint-data";
import type {
  WritingGenre,
  WritingTier,
  WritingWorkspacePayload,
} from "@/lib/writing/types";
import { WritingDailyRoutineTab } from "./WritingDailyRoutineTab";
import { WritingTranslationTab } from "./WritingTranslationTab";
import { WritingFocusDwcfTab } from "./WritingFocusDwcfTab";
import { WritingCollocationsAndErrorsTab } from "./WritingCollocationsAndErrorsTab";
import { WritingDataBankAndRoadmapTab } from "./WritingDataBankAndRoadmapTab";

interface WritingWorkspaceProps {
  initialData: WritingWorkspacePayload;
}

export type WritingTab =
  | "routine"
  | "translation"
  | "focus"
  | "collocations"
  | "databank";

export function WritingWorkspace({ initialData }: WritingWorkspaceProps) {
  const [data, setData] = useState<WritingWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<WritingTab>("routine");
  const [focusLaunchGenre, setFocusLaunchGenre] = useState<{
    key: number;
    genre: WritingGenre;
    baseline?: boolean;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refreshWorkspace = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/writing", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as WritingWorkspacePayload;
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const updateSettings = async (
    patch: Partial<WritingWorkspacePayload["settings"]>
  ) => {
    const res = await fetch("/api/writing/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writingSettings: patch }),
    });
    if (res.ok) {
      await refreshWorkspace();
    }
  };

  const toggleFloorMode = async () => {
    const nextFloor = !(data.todaySession?.isFloorMode ?? false);
    const res = await fetch("/api/writing/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        logDate: data.todayLogical,
        isFloorMode: nextFloor,
      }),
    });
    if (res.ok) {
      await refreshWorkspace();
    }
  };

  const s = data.todaySession;
  const blocksDoneCount = s
    ? [
        s.block1InputDone,
        s.block2TranslationDone,
        s.block3WritingDone,
        s.block4AuditDone,
      ].filter(Boolean).length
    : 0;

  const sortedErrorCodes = Object.entries(data.errorTallyByCode).sort(
    (a, b) => b[1] - a[1]
  );
  const topError = sortedErrorCodes[0];

  const handleLaunchFocus = (genre: WritingGenre, baseline = false) => {
    setFocusLaunchGenre({ key: Date.now(), genre, baseline });
    setActiveTab("focus");
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-3 sm:px-6 pt-6 sm:pt-8 pb-16">
      {/* Header & Feasibility Command Bar */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                SCIENTIFIC BCS WRITING • DWCF + BACK-TRANSLATION
              </span>
              <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold">
                610/900 Written Marks (67.8%)
              </span>
              <span className="border border-[#111111] bg-[#ECFDF3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                1.20 min/mark
              </span>
            </div>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111]">
              Translation, Freehand &amp; Focus Writing Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            {/* Tier Switcher */}
            <div className="inline-flex items-center gap-1 border border-[#111111] bg-[#FBFBF8] px-2 py-1.5">
              <span>Tier:</span>
              {(["tier_a_60", "tier_b_90", "tier_c_120"] as WritingTier[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => void updateSettings({ tier: t })}
                    className={`px-1.5 py-0.5 font-bold cursor-pointer ${
                      data.settings.tier === t
                        ? "bg-[#111111] text-white"
                        : "text-[#111111] hover:bg-[#E4E4DF]"
                    }`}
                  >
                    {PRACTICE_TIERS[t].minutes}m
                  </button>
                )
              )}
            </div>

            {/* 15m Emergency Floor Toggle */}
            <button
              type="button"
              onClick={() => void toggleFloorMode()}
              className={`border px-2.5 py-1.5 font-bold cursor-pointer ${
                s?.isFloorMode
                  ? "border-[#D97706] bg-[#FEF3C7] text-[#92400E]"
                  : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
              title="Busy/Sick Day 15-Minute Minimum-Viable Floor"
            >
              {s?.isFloorMode ? "15m Floor ACTIVE" : "15m Floor"}
            </button>

            {/* FSRS Desired Retention */}
            <div className="inline-flex items-center gap-1 border border-[#111111] bg-[#FBFBF8] px-2 py-1.5">
              <Gauge className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>DR:</span>
              {([0.8, 0.85, 0.9] as const).map((dr) => (
                <button
                  key={dr}
                  type="button"
                  onClick={() => void updateSettings({ desiredRetention: dr })}
                  className={`px-1.5 py-0.5 font-bold cursor-pointer ${
                    data.settings.desiredRetention === dr
                      ? "bg-[#16A34A] text-white"
                      : "text-[#111111] hover:bg-[#E4E4DF]"
                  }`}
                >
                  {Math.round(dr * 100)}%
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void refreshWorkspace()}
              disabled={refreshing}
              className="border border-[#111111] bg-white p-1.5 cursor-pointer"
              title="Sync"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* 5 Live Outcome Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs font-mono">
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              66-Day Habit
            </div>
            <div className="text-base font-extrabold text-[#16A34A]">
              {data.habitDaysCompleted}/66d{" "}
              <span className="text-[10px] text-[#111111]">
                · {data.forgivingStreak}d streak
              </span>
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Today&apos;s Blocks
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {s?.isFloorMode ? "FLOOR (15m)" : `${blocksDoneCount}/4`}
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Due Collocations
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.dueCollocationIds.length}{" "}
              <span className="text-[10px] text-[#52525B]">
                / {data.collocations.length}
              </span>
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Drafts &amp; Trans.
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.drafts.length + data.backTranslations.length}{" "}
              {data.pendingBlindCount > 0 && (
                <span className="text-[10px] text-[#D97706]">
                  · {data.pendingBlindCount} blind due
                </span>
              )}
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Top Error Code
            </div>
            <div className="text-base font-extrabold text-[#DC2626]">
              {topError ? `[${topError[0]}] ×${topError[1]}` : "None yet"}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-[#E4E4DF]">
          <button
            type="button"
            onClick={() => setActiveTab("routine")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "routine"
                ? "border-[#111111] bg-[#16A34A] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            Daily Routine
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("translation")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "translation"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            Translation Lab
            {data.pendingBlindCount > 0 && (
              <span className="ml-1 bg-[#FACC15] text-[#111111] px-1.5 py-0.2 font-mono text-[10px]">
                {data.pendingBlindCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("focus")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "focus"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            Focus &amp; DWCF
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("collocations")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "collocations"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Collocations &amp; Errors
            {data.dueCollocationIds.length > 0 && (
              <span className="ml-1 bg-[#ECFDF3] text-[#15803D] border border-[#16A34A] px-1.5 py-0.2 font-mono text-[10px]">
                {data.dueCollocationIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("databank")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "databank"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Data Bank &amp; Roadmap
          </button>

          {!data.freeAiConfigured && (
            <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-[#52525B] px-2">
              <BookOpen className="w-3 h-3" />
              0-API Manual Mode Active
            </span>
          )}
        </div>
      </section>

      {activeTab === "routine" && (
        <WritingDailyRoutineTab
          data={data}
          onRefresh={refreshWorkspace}
          onJumpTab={setActiveTab}
          onLaunchFocus={handleLaunchFocus}
          onUpdateSettings={updateSettings}
        />
      )}

      {activeTab === "translation" && (
        <WritingTranslationTab data={data} onRefresh={refreshWorkspace} />
      )}

      {activeTab === "focus" && (
        <WritingFocusDwcfTab
          key={focusLaunchGenre?.key ?? "default"}
          data={data}
          launchConfig={focusLaunchGenre}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "collocations" && (
        <WritingCollocationsAndErrorsTab
          data={data}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "databank" && (
        <WritingDataBankAndRoadmapTab
          data={data}
          onRefresh={refreshWorkspace}
          onUpdateSettings={updateSettings}
        />
      )}
    </main>
  );
}
