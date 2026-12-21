"use client";

import { useCallback, useState } from "react";
import {
  BookOpen,
  Castle,
  Gauge,
  PenTool,
  RefreshCw,
  Scale,
  Upload,
} from "lucide-react";
import type { ConstitutionWorkspacePayload } from "@/lib/constitution/types";
import { ConstitutionPlayerTab } from "./ConstitutionPlayerTab";
import { SectionManualButton } from "@/components/manuals/SectionManualButton";
import { ConstitutionPalaceTab } from "./ConstitutionPalaceTab";
import { ConstitutionTrapsAndAmendmentsTab } from "./ConstitutionTrapsAndAmendmentsTab";
import { ConstitutionWrittenTab } from "./ConstitutionWrittenTab";
import { ConstitutionBankTab } from "./ConstitutionBankTab";

interface ConstitutionWorkspaceProps {
  initialData: ConstitutionWorkspacePayload;
}

type ConstitutionTab = "player" | "palace" | "traps" | "written" | "bank";

export function ConstitutionWorkspace({
  initialData,
}: ConstitutionWorkspaceProps) {
  const [data, setData] = useState<ConstitutionWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<ConstitutionTab>("player");
  const [refreshing, setRefreshing] = useState(false);

  const refreshWorkspace = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/constitution", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as ConstitutionWorkspacePayload;
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const updateSettings = async (
    patch: Partial<ConstitutionWorkspacePayload["settings"]>
  ) => {
    const res = await fetch("/api/constitution/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ constitutionSettings: patch }),
    });
    if (res.ok) {
      await refreshWorkspace();
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-3 sm:px-6 pt-6 sm:pt-8 pb-16">
      {/* Header & Flexible Topic-Matters-Only Command Bar */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                SCIENTIFIC BCS CONSTITUTION • FSRS-6 + 4-BLOCK PALACE
              </span>
              <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold">
                3–6m Preli + 200m Written (005) + 100m Viva
              </span>
              <span className="border border-[#111111] bg-[#ECFDF3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                TOPIC MATTERS ONLY
              </span>
            </div>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111]">
              Bangladesh Constitution Mastery &amp; 2026 Judicial Tracker
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <SectionManualButton section="constitution" />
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
              {[10, 12, 15, 20].map((lim) => (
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
              Topic Slices
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.slicesCompletedCount}/14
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
              ★ Blue-Ink Citations
            </div>
            <div className="text-base font-extrabold text-[#1D4ED8]">
              {data.blueInkCitationsCount}
            </div>
          </div>
        </div>
      </section>

      {/* 5-Tab Switcher */}
      <nav className="grid grid-cols-2 sm:grid-cols-5 border-2 border-[#111111] bg-white overflow-hidden">
        {(
          [
            {
              id: "player" as ConstitutionTab,
              label: "Daily FSRS & Slices",
              icon: BookOpen,
            },
            {
              id: "palace" as ConstitutionTab,
              label: "4-Block Palace",
              icon: Castle,
            },
            {
              id: "traps" as ConstitutionTab,
              label: "Traps, 17 Amends & 2026",
              icon: Scale,
            },
            {
              id: "written" as ConstitutionTab,
              label: "Why? & Written (005)",
              icon: PenTool,
            },
            {
              id: "bank" as ConstitutionTab,
              label: "Scan Digest & Bank",
              icon: Upload,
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
                idx < 4 ? "border-b sm:border-b-0 sm:border-r border-[#111111]" : ""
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
        <ConstitutionPlayerTab
          cards={data.cards}
          dueCardIds={data.dueCardIds}
          dailyDripCardIds={data.dailyDripCardIds}
          sliceProgress={data.sliceProgress}
          settings={data.settings}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "palace" && <ConstitutionPalaceTab />}

      {activeTab === "traps" && (
        <ConstitutionTrapsAndAmendmentsTab
          cards={data.cards}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "written" && (
        <ConstitutionWrittenTab
          writtenDrills={data.writtenDrills}
          freeAiConfigured={data.freeAiConfigured}
          onRefresh={refreshWorkspace}
        />
      )}

      {activeTab === "bank" && (
        <ConstitutionBankTab
          cards={data.cards}
          freeAiConfigured={data.freeAiConfigured}
          onRefresh={refreshWorkspace}
        />
      )}
    </main>
  );
}
