"use client";

import { useCallback, useState } from "react";
import {
  BookOpen,
  CalendarCheck,
  FileText,
  Mic,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { VivaPhaseNumber, VivaWorkspacePayload } from "@/lib/viva/types";
import { VivaDailyAndCalmTab } from "./VivaDailyAndCalmTab";
import { VivaPhoneticsAndFluencyTab } from "./VivaPhoneticsAndFluencyTab";
import { VivaBoardSimulatorTab } from "./VivaBoardSimulatorTab";
import { VivaDossierTab } from "./VivaDossierTab";
import { VivaStackAndRoadmapTab } from "./VivaStackAndRoadmapTab";

interface VivaWorkspaceProps {
  initialData: VivaWorkspacePayload;
}

export type VivaTab =
  | "daily"
  | "phonetics"
  | "board"
  | "dossier"
  | "stack";

const PHASE_MINUTES: Record<VivaPhaseNumber, number> = {
  1: 45,
  2: 60,
  3: 75,
  4: 90,
};

export function VivaWorkspace({ initialData }: VivaWorkspaceProps) {
  const [data, setData] = useState<VivaWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<VivaTab>("daily");
  const [refreshing, setRefreshing] = useState(false);

  const refreshWorkspace = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/viva", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as VivaWorkspacePayload;
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const updateSettings = async (
    patch: Partial<VivaWorkspacePayload["settings"]>
  ) => {
    const res = await fetch("/api/viva/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vivaSettings: patch }),
    });
    if (res.ok) {
      await refreshWorkspace();
    }
  };

  const toggleFloorMode = async () => {
    const nextFloor = !(data.todaySession?.isFloorMode ?? false);
    const res = await fetch("/api/viva/session", {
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
  const drillsDoneCount = s
    ? [
        s.phoneticsShadowingDone,
        s.fluencyDrillDone,
        s.boardSimDone,
        s.cyclicSighingDone,
        s.videoAuditDone,
      ].filter(Boolean).length
    : 0;

  const totalHours = (data.totalDeliberateMinutes / 60).toFixed(1);
  const dossierRehearsals = data.dossier.reduce(
    (sum, d) => sum + d.rehearsedCount,
    0
  );
  const latestFluency = data.fluencySessions[0] ?? null;
  const yoodliRemaining = Math.max(0, 5 - data.settings.yoodliUsedSlots.length);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-3 sm:px-6 pt-6 sm:pt-8 pb-16">
      {/* Header & Phase Command Bar */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                100-MARK COMPETENCY VIVA • 8-MONTH PLAN
              </span>
              <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold">
                100/1,000 Merit · 50% Pass
              </span>
              <span className="border border-[#111111] bg-[#ECFDF3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                125–150 WPM Target
              </span>
            </div>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111]">
              BCS Viva Speaking, 3-Member Board &amp; Composure Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <div className="inline-flex items-center gap-1 border border-[#111111] bg-[#FBFBF8] px-2 py-1.5">
              <span>Phase:</span>
              {([1, 2, 3, 4] as VivaPhaseNumber[]).map((ph) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => void updateSettings({ phase: ph })}
                  className={`px-1.5 py-0.5 font-bold cursor-pointer ${
                    data.settings.phase === ph
                      ? "bg-[#111111] text-white"
                      : "text-[#111111] hover:bg-[#E4E4DF]"
                  }`}
                >
                  P{ph} ({PHASE_MINUTES[ph]}m)
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void toggleFloorMode()}
              className={`border px-2.5 py-1.5 font-bold cursor-pointer ${
                s?.isFloorMode
                  ? "border-[#D97706] bg-[#FEF3C7] text-[#92400E]"
                  : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              {s?.isFloorMode ? "10m Floor ACTIVE" : "10m Floor"}
            </button>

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
              Deliberate Hours
            </div>
            <div className="text-base font-extrabold text-[#16A34A]">
              {totalHours}h{" "}
              <span className="text-[10px] text-[#52525B]">
                / 216h · Wk {data.settings.currentWeek}/32
              </span>
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Today&apos;s Drills
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {s?.isFloorMode ? "FLOOR (10m)" : `${drillsDoneCount}/5`}{" "}
              <span className="text-[10px] text-[#16A34A]">
                · {data.forgivingStreak}d streak
              </span>
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Dossier Aloud
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {dossierRehearsals}×{" "}
              <span className="text-[10px] text-[#52525B]">
                ({data.dossier.length} topics)
              </span>
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Latest Fluency
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {latestFluency && latestFluency.wpm > 0
                ? `${latestFluency.wpm} WPM`
                : "Not logged"}
            </div>
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Yoodli Free Slots
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {yoodliRemaining}/5 left
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-[#E4E4DF]">
          <button
            type="button"
            onClick={() => setActiveTab("daily")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "daily"
                ? "border-[#111111] bg-[#16A34A] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            Daily &amp; Calm
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("phonetics")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "phonetics"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            Phonetics &amp; 4/3/2
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("board")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "board"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            3-Member Board
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("dossier")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "dossier"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            4-Pillar Dossier
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("stack")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 cursor-pointer ${
              activeTab === "stack"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            AI Stack &amp; Etiquette
          </button>

          {!data.freeAiConfigured && (
            <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-[#52525B] px-2">
              <BookOpen className="w-3 h-3" />
              0-API Offline Mode Active
            </span>
          )}
        </div>
      </section>

      {activeTab === "daily" && (
        <VivaDailyAndCalmTab
          data={data}
          onRefresh={refreshWorkspace}
          onJumpTab={setActiveTab}
          onUpdateSettings={updateSettings}
        />
      )}

      {activeTab === "phonetics" && (
        <VivaPhoneticsAndFluencyTab data={data} onRefresh={refreshWorkspace} />
      )}

      {activeTab === "board" && (
        <VivaBoardSimulatorTab data={data} onRefresh={refreshWorkspace} />
      )}

      {activeTab === "dossier" && (
        <VivaDossierTab data={data} onRefresh={refreshWorkspace} />
      )}

      {activeTab === "stack" && (
        <VivaStackAndRoadmapTab
          data={data}
          onUpdateSettings={updateSettings}
        />
      )}
    </main>
  );
}
