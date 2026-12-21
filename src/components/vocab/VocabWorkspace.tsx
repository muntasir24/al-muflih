"use client";

import { useCallback, useState } from "react";
import {
  BookOpen,
  Gauge,
  Layers,
  PenTool,
  RefreshCw,
  Upload,
} from "lucide-react";
import type { VocabWorkspacePayload } from "@/lib/vocab/types";
import { VocabPlayerTab } from "./VocabPlayerTab";
import { SectionManualButton } from "@/components/manuals/SectionManualButton";
import { VocabOutputTab } from "./VocabOutputTab";
import { VocabBankTab } from "./VocabBankTab";
import { VocabRootsAndDrillTab } from "./VocabRootsAndDrillTab";

interface VocabWorkspaceProps {
  initialData: VocabWorkspacePayload;
}

type VocabTab = "player" | "output" | "bank" | "roots";

export function VocabWorkspace({ initialData }: VocabWorkspaceProps) {
  const [data, setData] = useState<VocabWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<VocabTab>("player");
  const [refreshing, setRefreshing] = useState(false);

  const refreshWorkspace = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/vocab", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as VocabWorkspacePayload;
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const updateSettings = async (
    patch: Partial<VocabWorkspacePayload["settings"]>
  ) => {
    const res = await fetch("/api/vocab/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vocabSettings: patch }),
    });
    if (res.ok) {
      await refreshWorkspace();
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-3 sm:px-6 pt-6 sm:pt-8 pb-16">
      {/* Header & Flexible Target Bar */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                SCIENTIFIC BCS VOCABULARY • FSRS-6 + TOPRA
              </span>
              <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold">
                30m Preli + 200m Written + 100m Viva
              </span>
            </div>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111]">
              Anti-Interference FSRS Vocabulary &amp; Written Output Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <SectionManualButton section="vocab" />
            <div className="inline-flex items-center gap-1 border border-[#111111] bg-[#FBFBF8] px-2.5 py-1.5">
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

            <div className="inline-flex items-center gap-1 border border-[#111111] bg-[#FBFBF8] px-2.5 py-1.5">
              <span>New Drip:</span>
              {[10, 15, 20].map((lim) => (
                <button
                  key={lim}
                  type="button"
                  onClick={() => void updateSettings({ dailyNewLimit: lim })}
                  className={`px-1.5 py-0.5 font-bold cursor-pointer ${
                    data.settings.dailyNewLimit === lim
                      ? "bg-[#111111] text-white"
                      : "text-[#111111] hover:bg-[#E4E4DF]"
                  }`}
                >
                  {lim}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                void updateSettings({
                  preExamFreeze: !data.settings.preExamFreeze,
                })
              }
              className={`border px-2.5 py-1.5 font-bold cursor-pointer ${
                data.settings.preExamFreeze
                  ? "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                  : "border-[#111111] bg-white text-[#111111]"
              }`}
            >
              {data.settings.preExamFreeze
                ? "Pre-Exam Taper ON (0 New)"
                : "Pre-Exam Taper"}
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
            <div className="text-[10px] text-[#52525B] uppercase">Due FSRS</div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.dueCardIds.length}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Anti-Interference Drip
            </div>
            <div className="text-base font-extrabold text-[#16A34A]">
              {data.learnedNewTodayCount}/{data.effectiveDailyCap}
              {data.governorThrottled && (
                <span className="ml-1 text-[9px] text-[#D97706]">(Gov)</span>
              )}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Upload Buffer
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.queuedUploadsCount}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Mature (7d+)
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.matureCardsCount}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5 col-span-2 sm:col-span-1">
            <div className="text-[10px] text-[#52525B] uppercase">
              ★ Written Weapons
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.activeWeaponsCount}
            </div>
          </div>
        </div>
      </section>

      {/* 4-Tab Switcher */}
      <nav className="grid grid-cols-2 sm:grid-cols-4 border-2 border-[#111111] bg-white overflow-hidden">
        {(
          [
            {
              id: "player" as VocabTab,
              label: "Daily FSRS & Pre-Sleep",
              icon: BookOpen,
            },
            {
              id: "output" as VocabTab,
              label: "Written Output Lab (7d+)",
              icon: PenTool,
            },
            {
              id: "bank" as VocabTab,
              label: "Upload, Scan & Bank",
              icon: Upload,
            },
            {
              id: "roots" as VocabTab,
              label: "Roots & -0.50 Drill",
              icon: Layers,
            },
          ] as const
        ).map((t, idx) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center justify-center gap-1.5 px-3 py-3 text-xs font-bold cursor-pointer ${
                idx < 3 ? "border-b sm:border-b-0 sm:border-r border-[#111111]" : ""
              } ${
                active
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#FBFBF8]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </nav>

      {activeTab === "player" && (
        <VocabPlayerTab
          cards={data.cards}
          dueCardIds={data.dueCardIds}
          dailyDripCardIds={data.dailyDripCardIds}
          preSleepCardIds={data.preSleepCardIds}
          settings={data.settings}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "output" && (
        <VocabOutputTab
          cards={data.cards}
          outputDrills={data.outputDrills}
          freeAiConfigured={data.freeAiConfigured}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "bank" && (
        <VocabBankTab
          cards={data.cards}
          pendingAiCount={data.pendingAiCount}
          freeAiConfigured={data.freeAiConfigured}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "roots" && (
        <VocabRootsAndDrillTab
          cards={data.cards}
          roots={data.roots}
          onRefresh={refreshWorkspace}
        />
      )}
    </main>
  );
}
