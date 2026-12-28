"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BatteryLow,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type {
  DailyVocabLogDTO,
  VocabWorkspacePayload,
} from "@/lib/bcs/types";
import { FsrsFlashcardStage } from "./FsrsFlashcardStage";
import { KhataUploadPanel } from "./KhataUploadPanel";
import { FourStrandsRoutine } from "./FourStrandsRoutine";
import { KhataVaultTab } from "./KhataVaultTab";
import { FsrsStatsAndSettingsTab } from "./FsrsStatsAndSettingsTab";
import { SimpleRulebookTab } from "./SimpleRulebookTab";

export type VocabTabKey = "study" | "vault" | "stats" | "rulebook";

interface VocabWorkspaceProps {
  initialData: VocabWorkspacePayload;
  initialTab?: VocabTabKey;
}

export function VocabWorkspace({
  initialData,
  initialTab = "study",
}: VocabWorkspaceProps) {
  const [data, setData] = useState<VocabWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<VocabTabKey>(initialTab);
  const [seedingStarter, setSeedingStarter] = useState(false);
  const [showFlowGuide, setShowFlowGuide] = useState(true);

  // Testing / DB Reset state
  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<DailyVocabLogDTO> | null>(null);
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/vocab/queue", { cache: "no-store" });
    if (res.ok) {
      const next = (await res.json()) as VocabWorkspacePayload;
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

      await fetch("/api/bcs/vocab/daily-log", {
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
    (patch: Partial<DailyVocabLogDTO>) => {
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
      if (document.visibilityState === "hidden" && pendingDailyPatchRef.current) {
        void flushDailyLog(true);
      }
    }
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if (dailyTimerRef.current) clearTimeout(dailyTimerRef.current);
    };
  }, [flushDailyLog]);

  async function handleSeedStarter() {
    setSeedingStarter(true);
    try {
      const res = await fetch("/api/bcs/vocab/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seedStarter: true }),
      });
      if (res.ok) {
        await refreshAll();
      }
    } finally {
      setSeedingStarter(false);
    }
  }

  async function toggleBacklogRecovery() {
    const res = await fetch("/api/bcs/vocab/preset", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        backlogRecoveryMode: !data.preset.backlogRecoveryMode,
      }),
    });
    if (res.ok) {
      await refreshAll();
    }
  }

  async function handleResetVocab(scope: "today" | "all") {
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

      const res = await fetch("/api/bcs/vocab/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Could not reset BCS vocabulary data.");
      }

      await refreshAll();
      if (scope === "today") {
        setResetFeedback(`Cleared today's (${data.todayLogical}) routine log.`);
      } else {
        setResetPanelOpen(false);
        setResetFeedback(
          "Reset complete! All words, FSRS-6 cards, revlogs & daily logs cleared back to Day 0."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats, preset } = data;
  const phase = campaign.phase;

  const srsStrandDone =
    data.queue.length === 0 &&
    (dailyLog.reviewsCompleted > 0 || stats.totalCards > 0);
  const mfiStrandDone = dailyLog.mfiDone;
  const mfoStrandDone =
    dailyLog.mfoSentences.filter((s) => s.draftSentence.trim().length > 0)
      .length >= 1 || dailyLog.weekendWrittenDrillDone;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Header */}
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
              DR: {Math.round(preset.desiredRetention * 100)}% · FSRS-6
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-1">
            53rd BCS Vocabulary, Note Khata &amp; Sentences (45m/day)
          </h1>
        </div>

        {/* Survival Mode Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              patchDailyLog({
                neverMissZeroMode: !dailyLog.neverMissZeroMode,
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.neverMissZeroMode
                ? "bg-[#FACC15] text-[#111111] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <BatteryLow className="w-3.5 h-3.5" />
            <span>
              {dailyLog.neverMissZeroMode
                ? "10m Never-Miss-Zero: ON"
                : "10m Never-Miss-Zero"}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              patchDailyLog({ isWeekendSwap: !dailyLog.isWeekendSwap })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.isWeekendSwap
                ? "bg-[#111111] text-[#FACC15] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>
              {dailyLog.isWeekendSwap
                ? "Weekend Written Drill: ON"
                : "Weekend Written Drill"}
            </span>
          </button>
        </div>
      </section>

      {/* Backlog Recovery Banner (if >140 overdue or already active) */}
      {(stats.queueCounts.totalOverdueReviews > 140 ||
        preset.backlogRecoveryMode) && (
        <section className="p-3.5 bg-[#FEF9C3] border-2 border-[#111111] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#111111]">
            <AlertTriangle className="w-4 h-4 text-[#CA8A04] shrink-0" />
            <span>
              {preset.backlogRecoveryMode
                ? "Backlog Recovery Active: 0 new cards, max 110 reviews/day (easiest first) to clear your break smoothly."
                : `${stats.queueCounts.totalOverdueReviews} overdue reviews detected. Activate Backlog Recovery (0 new + 110 max/day) to clear in ~4–6 days.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void toggleBacklogRecovery()}
            className="btn-primary px-3.5 py-1.5 text-xs"
          >
            {preset.backlogRecoveryMode
              ? "Return to Normal Mode"
              : "Enable Backlog Recovery"}
          </button>
        </section>
      )}

      {/* User-Friendly 45-Minute Flow Guide + Link to Module 03 Speaking */}
      <section className="card-crisp bg-[#FFFDF0] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-extrabold uppercase text-[#111111]">
              HOW YOUR 45-MINUTE DAILY ROUTINE WORKS (3 FOCUSED STEPS)
            </span>
            <Link
              href="/bcs/speaking"
              className="px-2.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[10px] font-mono font-bold text-[#15803D] hover:bg-[#16A34A] hover:text-white transition-colors"
            >
              Speaking &amp; Viva moved to Module 03 (/bcs/speaking) →
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setShowFlowGuide((v) => !v)}
            className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
          >
            {showFlowGuide ? "Hide Guide" : "Show Guide"}
          </button>
        </div>

        {showFlowGuide && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-bangla">
            <div className="p-2.5 bg-white border border-[#111111]">
              <strong className="text-[#15803D]">
                Step 1 ({phase.minutesSplit.lfl}m) · Flashcards + Upload:
              </strong>{" "}
              Clear due FSRS-6 cards first, then add today&apos;s {phase.dailyNewWords} words via AI Generate &amp; Save.
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <strong className="text-[#111111]">
                Step 2 ({phase.minutesSplit.mfi}m) · Note Khata &amp; 14d+ Syn:
              </strong>{" "}
              Handwrite today&apos;s words &amp; collocations in your Note Khata and test unlocked 14d+ Syn/Ant below.
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <strong className="text-[#111111]">
                Step 3 ({phase.minutesSplit.mfo}m) · 4 BCS Sentences:
              </strong>{" "}
              Write 4 original Bangladesh sentences, check in Gemini chat, and handwrite each corrected line once.
            </div>
          </div>
        )}
      </section>

      {/* 3-Block 45-Min Progress Pills */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          {
            label: `01 FSRS-6 Reviews (${phase.minutesSplit.lfl}m)`,
            done: srsStrandDone,
            sub: `${dailyLog.reviewsCompleted} revs · +${stats.todayAddedActive + stats.todayAddedReceptive}w`,
          },
          {
            label: `02 Note Khata & Syn (${phase.minutesSplit.mfi}m)`,
            done: mfiStrandDone,
            sub: mfiStrandDone
              ? `Khata ✓ (${dailyLog.mfiMinutes || phase.minutesSplit.mfi}m)`
              : "Write & 14d+ Syn/Ant",
          },
          {
            label: `03 BCS Sentences (${phase.minutesSplit.mfo}m)`,
            done: mfoStrandDone,
            sub: `${
              dailyLog.mfoSentences.filter((s) => s.draftSentence.trim()).length
            } written`,
          },
        ].map((st) => (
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

      {/* Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {(
          [
            { key: "study", label: "01 • Daily 45m Study" },
            {
              key: "vault",
              label: `02 • Note Khata Vault (${stats.totalNotes})`,
            },
            { key: "stats", label: "03 • FSRS-6 Stats & Settings" },
            { key: "rulebook", label: "04 • Simple Rulebook" },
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

      {/* Active Tab Content */}
      {activeTab === "study" && (
        <div className="space-y-6">
          <FsrsFlashcardStage
            queue={data.queue}
            queueCounts={stats.queueCounts}
            canUndoToday={data.canUndoToday}
            onRefresh={refreshAll}
            onSeedStarter={handleSeedStarter}
            seedingStarter={seedingStarter}
          />

          {!dailyLog.neverMissZeroMode && (
            <KhataUploadPanel
              phase={phase}
              todayAddedActive={stats.todayAddedActive}
              todayAddedReceptive={stats.todayAddedReceptive}
              todayAddedCards={stats.todayAddedCards}
              existingNotes={data.notes}
              onSaved={refreshAll}
            />
          )}

          <FourStrandsRoutine
            phase={phase}
            dailyLog={dailyLog}
            todayLogical={data.todayLogical}
            allNotes={data.notes}
            todayUploadedNotes={data.todayUploadedNotes}
            todayActiveNotes={data.todayActiveNotes}
            onPatchDailyLog={patchDailyLog}
          />
        </div>
      )}

      {activeTab === "vault" && (
        <KhataVaultTab notes={data.notes} onRefresh={refreshAll} />
      )}

      {activeTab === "stats" && (
        <FsrsStatsAndSettingsTab
          preset={preset}
          stats={stats}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "rulebook" && <SimpleRulebookTab />}

      {/* Testing & Database Reset Controls (Reset to Day 0) */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • TESTING CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s routine log or wipe all Note Khata words &amp;
              FSRS-6 history to restart fresh at Day 0.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => void handleResetVocab("today")}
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
              <span>Reset All Vocab (Day 0)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This permanently deletes all Note Khata words, FSRS-6 cards,
              review history, and daily logs in Neon Postgres so everything
              starts fresh at Day 0.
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
                onClick={() => void handleResetVocab("all")}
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
