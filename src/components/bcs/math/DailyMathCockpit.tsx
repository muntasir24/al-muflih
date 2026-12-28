"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  buildFluencyFlashDeck,
  computeBpscNetMcqScore,
  getMathWeekSpec,
  getRecommendedInterleavedClusters,
  MATH_43_WEEK_LADDER,
} from "@/lib/bcs/math-curriculum";
import { parseNeonMathAuditPaste } from "@/lib/bcs/math-parser";
import {
  buildInterleavedDrillPrompt,
  buildMaSchematicPrompt,
  buildMathAuditorPrompt,
  buildMathFaderPrompt,
} from "@/lib/bcs/math-prompts";
import {
  FLUENCY_DECK_LABELS,
  KCST_CODE_SPECS,
  MATH_PHASES,
  MATH_SPIRAL_DAYS,
  MATH_SYLLABUS_CLUSTERS,
  type FluencyDeckKey,
  type FluencyFlashPrompt,
  type MathCampaignInfo,
  type MathDailyLogDTO,
  type MathErrorCode,
  type MathErrorItemDTO,
  type MathMockKind,
  type MathStatsDTO,
  type MathSyllabusClusterKey,
  type MathVaultItemKind,
} from "@/lib/bcs/math-types";

interface DailyMathCockpitProps {
  todayLogical: string;
  campaign: MathCampaignInfo;
  dailyLog: MathDailyLogDTO;
  dueErrors: MathErrorItemDTO[];
  dueFormulas: MathErrorItemDTO[];
  stats: MathStatsDTO;
  onPatchDailyLog: (patch: Partial<MathDailyLogDTO>) => void;
  onRefresh: () => Promise<void>;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface InlineCountdownTimerProps {
  presets: readonly { label: string; seconds: number }[];
  defaultSeconds: number;
  onElapsedTick?: (deltaSecs: number) => void;
}

function InlineCountdownTimer({
  presets,
  defaultSeconds,
  onElapsedTick,
}: InlineCountdownTimerProps) {
  const [targetSecs, setTargetSecs] = useState(defaultSeconds);
  const [remainingSecs, setRemainingSecs] = useState(defaultSeconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemainingSecs((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
      onElapsedTick?.(1);
    }, 1000);
    return () => clearInterval(id);
  }, [running, onElapsedTick]);

  function selectPreset(secs: number) {
    setRunning(false);
    setTargetSecs(secs);
    setRemainingSecs(secs);
  }

  const pct =
    targetSecs > 0
      ? Math.min(100, Math.round(((targetSecs - remainingSecs) / targetSecs) * 100))
      : 0;

  return (
    <div className="flex flex-wrap items-center gap-2 bg-[#F4F4F0] border border-[#111111] px-2.5 py-1.5">
      <Clock className="w-3.5 h-3.5 text-[#111111]" />
      <span
        className={`font-mono text-sm font-extrabold px-2 py-0.5 border border-[#111111] ${
          remainingSecs === 0
            ? "bg-[#DC2626] text-white"
            : remainingSecs <= 60
            ? "bg-[#FACC15] text-[#111111]"
            : "bg-white text-[#111111]"
        }`}
      >
        {formatClock(remainingSecs)}
      </span>

      <button
        type="button"
        onClick={() => {
          if (remainingSecs === 0) setRemainingSecs(targetSecs);
          setRunning((r) => !r);
        }}
        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] cursor-pointer ${
          running
            ? "bg-[#FACC15] text-[#111111]"
            : "bg-[#111111] text-white hover:bg-[#16A34A]"
        }`}
      >
        {running ? (
          <>
            <Pause className="w-3 h-3" />
            <span>Pause</span>
          </>
        ) : (
          <>
            <Play className="w-3 h-3" />
            <span>Start</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          setRunning(false);
          setRemainingSecs(targetSecs);
        }}
        className="p-1 bg-white border border-[#111111] hover:bg-[#E4E4DF] cursor-pointer"
        title="Reset timer"
      >
        <RotateCcw className="w-3 h-3" />
      </button>

      {presets.length > 1 && (
        <div className="flex flex-wrap items-center gap-1 ml-1">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => selectPreset(p.seconds)}
              className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                targetSecs === p.seconds
                  ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                  : "bg-white border-[#D4D4CE] text-[#52525B] hover:border-[#111111]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      <div className="w-14 h-1.5 bg-white border border-[#111111] overflow-hidden hidden sm:block">
        <div
          className="h-full bg-[#16A34A] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function DailyMathCockpit({
  todayLogical,
  campaign,
  dailyLog,
  dueErrors,
  dueFormulas,
  stats,
  onPatchDailyLog,
  onRefresh,
}: DailyMathCockpitProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const weekSpec = useMemo(
    () => getMathWeekSpec(dailyLog.weekNumber),
    [dailyLog.weekNumber]
  );
  const nextWeekSpec = useMemo(
    () => getMathWeekSpec(Math.min(43, dailyLog.weekNumber + 1)),
    [dailyLog.weekNumber]
  );
  const activePhase =
    MATH_PHASES.find((p) => p.phaseNumber === weekSpec.phaseNumber) ??
    campaign.phase;
  const interleavedClusters = useMemo(
    () => getRecommendedInterleavedClusters(dailyLog.weekNumber),
    [dailyLog.weekNumber]
  );

  // Copy feedback state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [previewPromptKey, setPreviewPromptKey] = useState<
    "fader" | "ma" | "interleaved" | "auditor" | null
  >(null);

  // Block 1 Fluency Flasher state
  const [selectedDeck, setSelectedDeck] =
    useState<FluencyDeckKey>("tables_12_20");
  const [deckOrder, setDeckOrder] = useState<FluencyFlashPrompt[]>(() =>
    buildFluencyFlashDeck("tables_12_20")
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [answerRevealed, setAnswerRevealed] = useState(false);

  function selectFluencyDeck(dk: FluencyDeckKey) {
    setSelectedDeck(dk);
    setDeckOrder(buildFluencyFlashDeck(dk));
    setCardIndex(0);
    setAnswerRevealed(false);
  }

  function shuffleDeck() {
    setDeckOrder((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setCardIndex(0);
    setAnswerRevealed(false);
  }

  const currentFlashcard =
    deckOrder.length > 0 ? deckOrder[cardIndex % deckOrder.length] : null;

  function handleFlashGrade(correct: boolean) {
    onPatchDailyLog({
      warmupDrillsAnswered: dailyLog.warmupDrillsAnswered + 1,
      warmupDrillsCorrect:
        dailyLog.warmupDrillsCorrect + (correct ? 1 : 0),
    });
    setAnswerRevealed(false);
    setCardIndex((idx) => (idx + 1) % Math.max(1, deckOrder.length));
  }

  // Due Vault Cards reveal & loading state
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [busyVaultId, setBusyVaultId] = useState<string | null>(null);

  async function handleVaultAction(
    item: MathErrorItemDTO,
    action: "solved_cold" | "failed_reset_1d" | "toggle_star"
  ) {
    setBusyVaultId(item.id);
    try {
      const res = await fetch(`/api/bcs/math/errors/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        if (action === "solved_cold") {
          if (item.itemKind === "formula_sheet") {
            onPatchDailyLog({
              formulasReviewedCount: dailyLog.formulasReviewedCount + 1,
            });
          } else {
            onPatchDailyLog({
              dueErrorsResolvedCount: dailyLog.dueErrorsResolvedCount + 1,
            });
          }
        }
        await onRefresh();
      }
    } finally {
      setBusyVaultId(null);
    }
  }

  // Block 4 / F3: 1-Paste Neon Audit OR Manual K/C/S/T Logger
  const [entryMode, setEntryMode] = useState<"paste" | "manual">("paste");
  const [pasteText, setPasteText] = useState("");
  const [pasteStatus, setPasteStatus] = useState<{
    ok: boolean;
    msg: string;
    writtenNote?: string;
  } | null>(null);
  const [savingVault, setSavingVault] = useState(false);

  // Manual K/C/S/T entry state
  const [manualKind, setManualKind] =
    useState<MathVaultItemKind>("error_problem");
  const [manualCode, setManualCode] = useState<MathErrorCode>("C");
  const [manualCluster, setManualCluster] = useState<MathSyllabusClusterKey>(
    weekSpec.primaryClusters[0] ?? "c1_arithmetic"
  );
  const [manualSource, setManualSource] = useState("");
  const [manualCue, setManualCue] = useState("");
  const [manualWhy, setManualWhy] = useState("");
  const [manualFix, setManualFix] = useState("");
  const [manualBreak, setManualBreak] = useState("");
  const [manualStarred, setManualStarred] = useState(false);

  async function handlePasteImport() {
    setPasteStatus(null);
    const parsed = parseNeonMathAuditPaste(pasteText);
    if (!parsed.ok) {
      setPasteStatus({ ok: false, msg: parsed.error });
      return;
    }

    if (parsed.data.items.length === 0) {
      setPasteStatus({
        ok: true,
        msg: "Presentation feedback parsed (0 error items to add).",
        writtenNote: parsed.data.writtenPresentationNote,
      });
      return;
    }

    setSavingVault(true);
    try {
      const res = await fetch("/api/bcs/math/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: parsed.data.items }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Failed to save imported K/C/S/T items.");
      }
      const saved = (await res.json()) as { createdCount: number };
      onPatchDailyLog({
        newErrorsLoggedCount:
          dailyLog.newErrorsLoggedCount + saved.createdCount,
      });
      setPasteText("");
      setPasteStatus({
        ok: true,
        msg: `Saved ${saved.createdCount} K/C/S/T item(s) to your D+1 -> D+4 -> D+12 -> D+28 Spaced Spiral!`,
        writtenNote: parsed.data.writtenPresentationNote,
      });
      await onRefresh();
    } catch (err) {
      setPasteStatus({
        ok: false,
        msg: err instanceof Error ? err.message : "Save failed.",
      });
    } finally {
      setSavingVault(false);
    }
  }

  async function handleManualSave(e: React.FormEvent) {
    e.preventDefault();
    setPasteStatus(null);
    if (manualCue.trim().length < 3 || manualFix.trim().length < 3) {
      setPasteStatus({
        ok: false,
        msg: "Enter both the Problem/Topic Cue and the Clean Strategy/Formulas.",
      });
      return;
    }

    setSavingVault(true);
    try {
      const res = await fetch("/api/bcs/math/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemKind: manualKind,
          syllabusCluster: manualCluster,
          errorCode: manualCode,
          sourceRef: manualSource.trim() || `Week ${dailyLog.weekNumber}`,
          problemCue: manualCue.trim(),
          selfExplanation:
            manualWhy.trim() ||
            (manualKind === "formula_sheet"
              ? "1-Page Blank-Sheet Formula & Trap Sheet"
              : KCST_CODE_SPECS[manualCode].repairRuleEn),
          correctStrategy: manualFix.trim(),
          shortcutBreakNote: manualBreak.trim(),
          isRedStarred: manualStarred,
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Failed to save item.");
      }
      if (manualKind === "error_problem") {
        onPatchDailyLog({
          newErrorsLoggedCount: dailyLog.newErrorsLoggedCount + 1,
        });
      }
      setManualCue("");
      setManualWhy("");
      setManualFix("");
      setManualBreak("");
      setManualStarred(false);
      setPasteStatus({
        ok: true,
        msg:
          manualKind === "formula_sheet"
            ? "Added 1-Page Formula Sheet to your Blank-Sheet Retrieval Spiral (due D+1)!"
            : `Logged [${manualCode}] slip into your D+1 -> D+4 -> D+12 -> D+28 Spaced Spiral!`,
      });
      await onRefresh();
    } catch (err) {
      setPasteStatus({
        ok: false,
        msg: err instanceof Error ? err.message : "Failed to save.",
      });
    } finally {
      setSavingVault(false);
    }
  }

  // Friday Block F2 Inline Quick Mock Logger state
  const [friKind, setFriKind] = useState<MathMockKind>(
    activePhase.phaseNumber <= 2 ? "friday_preli_35" : "friday_written_full_3h"
  );
  const [friTitle, setFriTitle] = useState(
    `Week ${dailyLog.weekNumber} Friday Consolidation Test`
  );
  const [friPreliMathC, setFriPreliMathC] = useState("");
  const [friPreliMathW, setFriPreliMathW] = useState("");
  const [friPreliMaC, setFriPreliMaC] = useState("");
  const [friPreliMaW, setFriPreliMaW] = useState("");
  const [friWrittenMath50, setFriWrittenMath50] = useState("");
  const [friWrittenMaC, setFriWrittenMaC] = useState("");
  const [friWrittenMaW, setFriWrittenMaW] = useState("");
  const [friBlindGuesses, setFriBlindGuesses] = useState("0");
  const [friCalcHonored, setFriCalcHonored] = useState(true);
  const [friSaving, setFriSaving] = useState(false);
  const [friMsg, setFriMsg] = useState<string | null>(null);

  async function handleFridayQuickMockSave(e: React.FormEvent) {
    e.preventDefault();
    setFriMsg(null);
    setFriSaving(true);
    try {
      const pmC = friPreliMathC !== "" ? Number(friPreliMathC) : null;
      const pmW = friPreliMathW !== "" ? Number(friPreliMathW) : null;
      const pmaC = friPreliMaC !== "" ? Number(friPreliMaC) : null;
      const pmaW = friPreliMaW !== "" ? Number(friPreliMaW) : null;
      const wm50 = friWrittenMath50 !== "" ? Number(friWrittenMath50) : null;
      const wmaC = friWrittenMaC !== "" ? Number(friWrittenMaC) : null;
      const wmaW = friWrittenMaW !== "" ? Number(friWrittenMaW) : null;

      const res = await fetch("/api/bcs/math/mocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mockDate: todayLogical,
          mockKind: friKind,
          title:
            friTitle.trim() || `Week ${dailyLog.weekNumber} Friday Mock`,
          preliMathCorrect: pmC,
          preliMathWrong: pmW,
          preliMaCorrect: pmaC,
          preliMaWrong: pmaW,
          writtenMathScore50: wm50,
          writtenMaCorrect: wmaC,
          writtenMaWrong: wmaW,
          calculatorRuleHonored: friCalcHonored,
          blindGuessesCount: Number(friBlindGuesses) || 0,
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Could not save mock score.");
      }
      onPatchDailyLog({ fridayMockDone: true });
      setFriMsg("Saved Friday simulation score to Scorecard & marked F2 Done!");
      await onRefresh();
    } catch (err) {
      setFriMsg(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setFriSaving(false);
    }
  }

  // Prompt builders
  const weakCodeSummary = useMemo(() => {
    const entries = (Object.keys(stats.kcstCounts) as MathErrorCode[])
      .filter((k) => stats.kcstCounts[k] > 0)
      .map((k) => `${k}=${stats.kcstCounts[k]}`);
    return entries.length > 0 ? entries.join(", ") : undefined;
  }, [stats.kcstCounts]);

  const faderPrompt = useMemo(
    () => buildMathFaderPrompt(weekSpec, dailyLog.activeTopicTitle),
    [weekSpec, dailyLog.activeTopicTitle]
  );
  const maPrompt = useMemo(
    () => buildMaSchematicPrompt(weekSpec, dailyLog.activeTopicTitle),
    [weekSpec, dailyLog.activeTopicTitle]
  );
  const interleavedPrompt = useMemo(
    () =>
      buildInterleavedDrillPrompt({
        weekNumber: dailyLog.weekNumber,
        clusters: interleavedClusters,
        weakCodeSummary,
        isThursdaySprint: dailyLog.dailyRole === "math_ma_mix",
      }),
    [
      dailyLog.weekNumber,
      interleavedClusters,
      weakCodeSummary,
      dailyLog.dailyRole,
    ]
  );
  const auditorPrompt = useMemo(
    () =>
      buildMathAuditorPrompt({
        weekSpec,
        contextLabel: `Week ${weekSpec.weekNumber} (${
          dailyLog.activeTopicTitle || weekSpec.nctbRef
        })`,
      }),
    [weekSpec, dailyLog.activeTopicTitle]
  );

  async function copyText(key: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2200);
  }

  function changeWeek(nextWk: number) {
    const clamped = Math.min(43, Math.max(1, nextWk));
    const spec = getMathWeekSpec(clamped);
    if (spec.primaryClusters[0]) {
      setManualCluster(spec.primaryClusters[0]);
    }
    onPatchDailyLog({
      weekNumber: clamped,
      activeTopicTitle:
        dailyLog.dailyRole === "ma_focus" ? spec.maFocusEn : spec.nctbRef,
    });
  }

  // Shared Due Error Queue Renderer (used in Weekday Block 4 & Friday Block F1)
  function renderDueErrorQueue() {
    if (dueErrors.length === 0) {
      return (
        <div className="p-3.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-mono text-[#15803D]">
          ✓ 0 due K/C/S/T error slips waiting today! Log any fresh mistakes from
          today&apos;s practice below so tomorrow&apos;s D+1 spiral catches them.
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        <div className="text-[11px] font-mono font-bold text-[#111111] uppercase">
          DUE TODAY FOR COLD RE-SOLVE ({dueErrors.length}) — SOLVE ON PAPER
          BEFORE REVEALING STRATEGY:
        </div>
        {dueErrors.map((err) => {
          const codeSpec = KCST_CODE_SPECS[err.errorCode];
          const clusterSpec = MATH_SYLLABUS_CLUSTERS[err.syllabusCluster];
          const isOpen = !!revealedIds[err.id];
          const stageDays =
            MATH_SPIRAL_DAYS[
              Math.min(err.intervalStage, MATH_SPIRAL_DAYS.length - 1)
            ];

          return (
            <div
              key={err.id}
              className="p-3.5 bg-white border-1.5 border-[#111111] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono font-extrabold border ${codeSpec.badgeColor}`}
                  >
                    {codeSpec.titleEn}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#F4F4F0] border border-[#111111]">
                    {clusterSpec.shortCode} • {clusterSpec.labelEn}
                  </span>
                  <span className="text-[10px] font-mono text-[#52525B]">
                    Spiral D+{stageDays} · Clean Solves: {err.cleanSolveCount}/3
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busyVaultId === err.id}
                  onClick={() => void handleVaultAction(err, "toggle_star")}
                  className={`p-1 border cursor-pointer ${
                    err.isRedStarred
                      ? "bg-[#FEF2F2] border-[#DC2626] text-[#DC2626]"
                      : "bg-white border-[#D4D4CE] text-[#71717A]"
                  }`}
                  title="Red-Star for Week 43 Final Taper"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      err.isRedStarred ? "fill-[#DC2626]" : ""
                    }`}
                  />
                </button>
              </div>

              <div className="text-sm font-bold text-[#111111] font-bangla">
                {err.problemCue}
              </div>
              {err.sourceRef && (
                <div className="text-[11px] font-mono text-[#52525B]">
                  Source: {err.sourceRef}
                </div>
              )}

              {!isOpen ? (
                <button
                  type="button"
                  onClick={() =>
                    setRevealedIds((prev) => ({ ...prev, [err.id]: true }))
                  }
                  className="btn-outline-ink px-3 py-1.5 text-xs"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Solved Cold on Paper → Reveal Why &amp; Strategy</span>
                </button>
              ) : (
                <div className="space-y-2 pt-2 border-t border-[#E4E4DF]">
                  <div className="p-2.5 bg-[#FFFDF0] border border-[#111111] text-xs font-bangla">
                    <span className="font-mono font-bold uppercase text-[#B45309]">
                      Why First Attempt Failed:{" "}
                    </span>
                    {err.selfExplanation}
                  </div>
                  <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bangla">
                    <span className="font-mono font-bold uppercase text-[#15803D]">
                      Clean BPSC Fix:{" "}
                    </span>
                    {err.correctStrategy}
                  </div>
                  {err.shortcutBreakNote && (
                    <div className="text-[11px] font-mono text-[#B91C1C]">
                      ⚠ Trap / Where Shortcut Breaks: {err.shortcutBreakNote}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyVaultId === err.id}
                      onClick={() =>
                        void handleVaultAction(err, "solved_cold")
                      }
                      className="btn-emerald-flat px-3 py-1.5 text-xs disabled:opacity-50"
                    >
                      {busyVaultId === err.id ? (
                        <AlMuflihSpinner size="xs" invert />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Solved Cold ✓ (Advance Spiral)</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyVaultId === err.id}
                      onClick={() =>
                        void handleVaultAction(err, "failed_reset_1d")
                      }
                      className="px-3 py-1.5 text-xs font-mono font-bold border border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer disabled:opacity-50"
                    >
                      Stumbled (Reset to Tomorrow D+1)
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({
                          ...prev,
                          [err.id]: false,
                        }))
                      }
                      className="px-2.5 py-1.5 text-[11px] font-mono text-[#52525B] hover:text-[#111111] cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5 inline mr-1" />
                      Hide
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // Shared New K/C/S/T Logger (used in Weekday Block 4 & Friday Block F3)
  function renderNewErrorLogger() {
    return (
      <div className="space-y-3 pt-3 border-t border-[#E4E4DF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-mono font-extrabold uppercase text-[#111111]">
            LOG TODAY&apos;S SLIPS OR 1-PAGE FORMULA SHEET (100% LOCAL · ZERO
            IN-APP API):
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void copyText("auditor", auditorPrompt)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-bold bg-[#111111] text-[#4ADE80] border border-[#111111] cursor-pointer hover:bg-[#27272A]"
            >
              {copiedKey === "auditor" ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedKey === "auditor"
                  ? "Copied /bcs-math-auditor!"
                  : "Copy /bcs-math-auditor Prompt"}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setEntryMode((m) => (m === "paste" ? "manual" : "paste"))
              }
              className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#F4F4F0] cursor-pointer"
            >
              {entryMode === "paste"
                ? "Switch to Manual K/C/S/T Form"
                : "Switch to 1-Paste Neon Output"}
            </button>
          </div>
        </div>

        {entryMode === "paste" ? (
          <div className="space-y-2">
            <p className="text-xs text-[#52525B] font-bangla">
              {isEn
                ? "Attach a photo of your handwritten notebook to Gemini 4 Neon Pro with /bcs-math-auditor, re-solve from its Part-1 hint first, then paste its ---AL-MUFLIH-MATH-IMPORT--- block (or pipe lines: K | c2_algebra | Problem | Why Failed | Clean Fix) below:"
                : "আপনার খাতার ছবি Gemini 4 Neon Pro-তে /bcs-math-auditor দিয়ে পাঠান, আগে হিন্টস দেখে নিজে ঠিক করুন, তারপর নিচের বক্সে ---AL-MUFLIH-MATH-IMPORT--- ব্লকটি পেস্ট করুন:"}
            </p>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`---AL-MUFLIH-MATH-IMPORT---\n{\n  "items": [{ "errorCode": "T", "syllabusCluster": "c2_algebra", "problemCue": "...", "selfExplanation": "...", "correctStrategy": "..." }]\n}\n---END-AL-MUFLIH-MATH-IMPORT---`}
              className="input-minimal w-full font-mono text-xs"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingVault}
                onClick={() => void handlePasteImport()}
                className="btn-primary px-4 py-2 text-xs disabled:opacity-50"
              >
                {savingVault ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Parse Locally &amp; Add to D+1 Spiral</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPreviewPromptKey((p) =>
                    p === "auditor" ? null : "auditor"
                  )
                }
                className="btn-outline-ink px-3 py-2 text-xs"
              >
                {previewPromptKey === "auditor"
                  ? "Hide Prompt"
                  : "Preview Auditor Prompt"}
              </button>
            </div>
            {previewPromptKey === "auditor" && (
              <pre className="p-3 bg-[#111111] text-[#E4E4E7] text-[11px] font-mono whitespace-pre-wrap overflow-x-auto">
                {auditorPrompt}
              </pre>
            )}
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleManualSave(e)}
            className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setManualKind("error_problem")}
                className={`px-3 py-1 text-xs font-mono font-bold border cursor-pointer ${
                  manualKind === "error_problem"
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111]"
                }`}
              >
                K/C/S/T Error Slip
              </button>
              <button
                type="button"
                onClick={() => {
                  setManualKind("formula_sheet");
                  setManualCode("K");
                }}
                className={`px-3 py-1 text-xs font-mono font-bold border cursor-pointer ${
                  manualKind === "formula_sheet"
                    ? "bg-[#16A34A] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111]"
                }`}
              >
                1-Page Blank-Sheet Formula Card
              </button>
            </div>

            {manualKind === "error_problem" && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(["K", "C", "S", "T"] as const).map((code) => {
                  const sp = KCST_CODE_SPECS[code];
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setManualCode(code)}
                      className={`p-2 text-left border cursor-pointer ${
                        manualCode === code
                          ? `${sp.badgeColor} border-2`
                          : "bg-white border-[#D4D4CE] text-[#52525B]"
                      }`}
                    >
                      <div className="text-xs font-mono font-extrabold">
                        {sp.titleEn}
                      </div>
                      <div className="text-[10px] font-bangla mt-0.5 line-clamp-2">
                        {isEn ? sp.repairRuleEn : sp.repairRuleBn}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#111111] mb-1">
                  SYLLABUS CLUSTER
                </label>
                <select
                  value={manualCluster}
                  onChange={(e) =>
                    setManualCluster(e.target.value as MathSyllabusClusterKey)
                  }
                  className="input-minimal w-full text-xs font-mono"
                >
                  {(
                    Object.keys(
                      MATH_SYLLABUS_CLUSTERS
                    ) as MathSyllabusClusterKey[]
                  ).map((k) => {
                    const c = MATH_SYLLABUS_CLUSTERS[k];
                    return (
                      <option key={k} value={k}>
                        {c.shortCode} — {c.labelEn}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#111111] mb-1">
                  SOURCE / PAPER REF
                </label>
                <input
                  type="text"
                  value={manualSource}
                  onChange={(e) => setManualSource(e.target.value)}
                  placeholder="e.g. 50th BCS Preli / NCTB HM Ch 6"
                  className="input-minimal w-full text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold text-[#111111] mb-1">
                {manualKind === "formula_sheet"
                  ? "CHAPTER / TOPIC PROMPT (WHAT TO WRITE ON A BLANK SHEET)"
                  : "PROBLEM CUE (QUESTION STEM TO RE-SOLVE COLD)"}
              </label>
              <textarea
                rows={2}
                value={manualCue}
                onChange={(e) => setManualCue(e.target.value)}
                placeholder={
                  manualKind === "formula_sheet"
                    ? "e.g. Painted n×n×n Cube Cutting + Clock Angle + Reflex Trap Formulas"
                    : "e.g. At 3:40, what is the REFLEX angle (প্রবৃদ্ধ কোণ) between hour and minute hands?"
                }
                className="input-minimal w-full text-xs font-bangla"
              />
            </div>

            {manualKind === "error_problem" && (
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#111111] mb-1">
                  1-SENTENCE SELF-EXPLANATION (WHY DID MY FIRST APPROACH FAIL?)
                </label>
                <input
                  type="text"
                  value={manualWhy}
                  onChange={(e) => setManualWhy(e.target.value)}
                  placeholder="e.g. Computed |11×40 − 60×3|/2 = 130° accurately, but missed 'প্রবৃদ্ধ কোণ (reflex)' and forgot 360° − 130° = 230°."
                  className="input-minimal w-full text-xs font-bangla"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-mono font-bold text-[#111111] mb-1">
                {manualKind === "formula_sheet"
                  ? "KEY IDENTITIES, CONDITIONS & TRAP WARNINGS (HIDDEN UNTIL REVEALED)"
                  : "CLEAN STEP-BY-STEP STRATEGY / BPSC WRITTEN DERIVATION"}
              </label>
              <textarea
                rows={2}
                value={manualFix}
                onChange={(e) => setManualFix(e.target.value)}
                placeholder={
                  manualKind === "formula_sheet"
                    ? "3-face=8, 2-face=12(n-2), 1-face=6(n-2)², 0-face=(n-2)³; Clock θ=|11M-60H|/2; Reflex=360-θ."
                    : "θ = |11(40) − 60(3)|/2 = 130°. Underline 'প্রবৃদ্ধ কোণ' -> Reflex = 360° − 130° = 230°."
                }
                className="input-minimal w-full text-xs font-bangla"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-mono font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={manualStarred}
                  onChange={(e) => setManualStarred(e.target.checked)}
                  className="w-4 h-4 accent-[#DC2626]"
                />
                <span>★ Red-Star for Final 7-Day Taper Review</span>
              </label>

              <button
                type="submit"
                disabled={savingVault}
                className="btn-primary px-4 py-2 text-xs disabled:opacity-50"
              >
                {savingVault ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Save to D+1 Spaced Spiral</span>
              </button>
            </div>
          </form>
        )}

        {pasteStatus && (
          <div
            className={`p-3 border text-xs font-mono ${
              pasteStatus.ok
                ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
            }`}
          >
            <div className="font-bold">{pasteStatus.msg}</div>
            {pasteStatus.writtenNote && (
              <div className="mt-1 text-[#111111] font-bangla">
                <strong>BPSC Written Presentation Note:</strong>{" "}
                {pasteStatus.writtenNote}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Week & 2026 NCTB Curriculum Anchor Card */}
      <section className="card-featured p-4 sm:p-5 space-y-3 bg-white">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
              {weekSpec.weeksBadge.toUpperCase()}
            </span>
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
              NCTB: {weekSpec.nctbRef}
            </span>
            {dailyLog.weekNumber !== campaign.currentWeekNumber && (
              <button
                type="button"
                onClick={() => changeWeek(campaign.currentWeekNumber)}
                className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FFFDF0] border border-[#111111] hover:bg-[#FACC15] cursor-pointer"
              >
                Sync to Campaign Week {campaign.currentWeekNumber}
              </button>
            )}
          </div>

          {/* Week Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={dailyLog.weekNumber <= 1}
              onClick={() => changeWeek(dailyLog.weekNumber - 1)}
              className="p-1.5 border border-[#111111] bg-white hover:bg-[#F4F4F0] disabled:opacity-40 cursor-pointer"
              title="Previous week"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <select
              value={dailyLog.weekNumber}
              onChange={(e) => changeWeek(Number(e.target.value))}
              className="input-minimal py-1 px-2 text-xs font-mono font-bold max-w-[240px]"
            >
              {MATH_43_WEEK_LADDER.map((w) => (
                <option key={w.weekNumber} value={w.weekNumber}>
                  Wk {w.weekNumber}/43 — {w.nctbRef}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={dailyLog.weekNumber >= 43}
              onClick={() => changeWeek(dailyLog.weekNumber + 1)}
              className="p-1.5 border border-[#111111] bg-white hover:bg-[#F4F4F0] disabled:opacity-40 cursor-pointer"
              title="Next week"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-bangla">
          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="text-[10px] font-mono font-extrabold uppercase text-[#15803D]">
              THIS WEEK&apos;S NCTB MATHEMATICAL REASONING FOCUS
            </div>
            <p className="text-[#111111] font-semibold mt-1 leading-relaxed">
              {isEn ? weekSpec.mathFocusEn : weekSpec.mathFocusBn}
            </p>
          </div>
          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="text-[10px] font-mono font-extrabold uppercase text-[#7E22CE]">
              THIS WEEK&apos;S MENTAL ABILITY (65-MARK) FOCUS
            </div>
            <p className="text-[#111111] font-semibold mt-1 leading-relaxed">
              {isEn ? weekSpec.maFocusEn : weekSpec.maFocusBn}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <div className="flex-1 flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-mono font-bold text-[#111111]">
              TODAY&apos;S NARROW SUB-SKILL:
            </label>
            <input
              type="text"
              value={dailyLog.activeTopicTitle ?? ""}
              onChange={(e) =>
                onPatchDailyLog({ activeTopicTitle: e.target.value })
              }
              placeholder="e.g. Simple vs Compound Interest 2-year difference derivation"
              className="input-minimal py-1 px-2.5 text-xs flex-1 min-w-[220px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <a
              href="https://nctb.gov.bd"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] bg-[#ECFDF3] text-[#15803D] font-bold hover:bg-[#16A34A] hover:text-white"
            >
              <span>NCTB PDFs</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://bn.khanacademy.org"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] bg-white text-[#111111] font-bold hover:bg-[#F4F4F0]"
            >
              <span>Khan Bangla (≤15m)</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://www.indiabix.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] bg-white text-[#111111] font-bold hover:bg-[#F4F4F0]"
            >
              <span>IndiaBIX MA</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* MODE C: 15-MINUTE EMERGENCY FLOOR ("NEVER MISS TWICE")            */}
      {/* ================================================================= */}
      {dailyLog.sessionMode === "emergency_15m" && (
        <section className="card-crisp p-5 bg-[#FFFDF0] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="badge-yellow text-[10px] font-mono px-2.5 py-0.5">
                15-MINUTE EMERGENCY FLOOR • NEVER MISS TWICE
              </span>
              <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                {isEn
                  ? "Low-Energy / Busy Day Continuity Protocol (15 Minutes Total)"
                  : "অসুস্থ বা প্রচণ্ড ব্যস্ত দিনের ১৫ মিনিটের ধারাবাহিকতা রুটিন"}
              </h2>
            </div>
            <InlineCountdownTimer
              presets={[
                { label: "10m Recall", seconds: 600 },
                { label: "5m 5-MCQ", seconds: 300 },
              ]}
              defaultSeconds={600}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="p-4 bg-white border-2 border-[#111111] flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.emergencyFormula10mDone}
                onChange={(e) =>
                  onPatchDailyLog({ emergencyFormula10mDone: e.target.checked })
                }
                className="w-5 h-5 mt-0.5 accent-[#16A34A]"
              />
              <div className="text-xs font-bangla">
                <div className="font-mono font-extrabold text-sm text-[#111111]">
                  STEP E1 (10 MIN) • FORMULA OR DUE ERROR RECALL
                </div>
                <p className="text-[#52525B] mt-1">
                  {isEn
                    ? "Write out 1 page of your Formula & Trap Notebook from memory OR solve 1–2 due K/C/S/T error problems cold on paper."
                    : "মুখস্থ থেকে ১ পৃষ্ঠার সূত্র সাদা কাগজে লিখুন অথবা ১–২টি বকেয়া K/C/S/T ভুল অঙ্ক না দেখে সমাধান করুন।"}
                </p>
              </div>
            </label>

            <label className="p-4 bg-white border-2 border-[#111111] flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.emergencyFiveMcq5mDone}
                onChange={(e) =>
                  onPatchDailyLog({ emergencyFiveMcq5mDone: e.target.checked })
                }
                className="w-5 h-5 mt-0.5 accent-[#16A34A]"
              />
              <div className="text-xs font-bangla">
                <div className="font-mono font-extrabold text-sm text-[#111111]">
                  STEP E2 (5 MIN) • 5-QUESTION ZERO-CALCULATOR SET
                </div>
                <p className="text-[#52525B] mt-1">
                  {isEn
                    ? "Solve 5 shuffled past-BCS Math/MA MCQs with zero calculator to keep neural retrieval warm."
                    : "ক্যালকুলেটর ছাড়া বিগত বিসিএসের ৫টি মিক্সড গণিত/মানসিক দক্ষতা MCQ সমাধান করুন।"}
                </p>
              </div>
            </label>
          </div>

          {dueErrors.length > 0 && renderDueErrorQueue()}
        </section>
      )}

      {/* ================================================================= */}
      {/* MODE B: FRIDAY 3-HOUR (180M) CONSOLIDATION & FULL MOCK ENGINE     */}
      {/* ================================================================= */}
      {dailyLog.sessionMode === "friday_3h" && (
        <div className="space-y-5">
          {/* Block F1: 40m Error Purge */}
          <section className="card-crisp p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                  FRIDAY BLOCK F1 • MIN 0–40 (40 MIN)
                </span>
                <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                  {isEn
                    ? "Zero Out Due D+1 / D+4 / D+12 / D+28 Error-Log Problems Cold"
                    : "বকেয়া D+1 / D+4 / D+12 / D+28 ভুল অঙ্কগুলো না দেখে খাতায় সমাধান"}
                </h2>
              </div>
              <InlineCountdownTimer
                presets={[{ label: "40m Purge", seconds: 2400 }]}
                defaultSeconds={2400}
              />
            </div>

            {renderDueErrorQueue()}

            <label className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[#ECFDF3] border-1.5 border-[#16A34A] text-xs font-mono font-extrabold text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.fridayErrorPurgeDone}
                onChange={(e) =>
                  onPatchDailyLog({ fridayErrorPurgeDone: e.target.checked })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>MARK BLOCK F1 DONE (40M ERROR-LOG PURGE COMPLETE)</span>
            </label>
          </section>

          {/* Block F2: 90–120m+ Timed Simulation */}
          <section className="card-crisp p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                  FRIDAY BLOCK F2 • MIN 40–140 (90–120M OR FULL 3H WRITTEN)
                </span>
                <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                  {activePhase.phaseNumber <= 2
                    ? isEn
                      ? "Timed Mixed Preli Set (35 Marks, No Calc) or 60m Half Written Test"
                      : "ঘড়ি ধরে ৩৫ নম্বরের প্রিলি মক (ক্যালকুলেটর ছাড়া) অথবা ৬০ মিনিটের অর্ধ-লিখিত পরীক্ষা"
                    : isEn
                    ? "Full 3-Hour BPSC Written Simulation (2h Math Basic Calc + 1h 50-MCQ MA No Calc)"
                    : "পূর্ণ ৩ ঘণ্টার বিসিএস লিখিত সিমুলেশন (২ ঘণ্টা গণিত + ১ ঘণ্টা ৫০-MCQ মানসিক দক্ষতা)"}
                </h2>
              </div>
              <InlineCountdownTimer
                key={`f2-${activePhase.phaseNumber}`}
                presets={[
                  { label: "45m Preli 35-Q", seconds: 2700 },
                  { label: "60m Half Written", seconds: 3600 },
                  { label: "120m Written Math", seconds: 7200 },
                  { label: "60m Written MA", seconds: 3600 },
                ]}
                defaultSeconds={activePhase.phaseNumber <= 2 ? 2700 : 7200}
              />
            </div>

            <div className="p-3 bg-[#FFFDF0] border border-[#111111] text-xs font-bangla space-y-1">
              <div className="font-mono font-bold text-[#111111]">
                STRICT BPSC EXAM-HALL DISCIPLINE:
              </div>
              <p className="text-[#52525B]">
                • <strong>Preli (35m) &amp; Written MA (50m):</strong> ZERO
                calculator, +1 / −0.50 marking. Only guess when ≥2 options are
                eliminated (50/50 = +2.50 net marks per 10 guesses; 0–1
                eliminated = leave blank!).
              </p>
              <p className="text-[#52525B]">
                • <strong>Written Math (50m, Code 008):</strong> Basic
                non-scientific calculator ONLY · 12:00 hard ceiling per 5-mark
                question (6:00 per sub-part on 18-subpart papers!) · Blue
                headings + Black ballpoint + <code>দেওয়া আছে / প্রশ্নমতে</code>.
              </p>
            </div>

            {/* Inline Quick Score Logger */}
            <form
              onSubmit={(e) => void handleFridayQuickMockSave(e)}
              className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3"
            >
              <div className="text-xs font-mono font-extrabold text-[#111111] uppercase">
                RECORD TODAY&apos;S FRIDAY TEST SCORE (AUTO-COMPUTES −0.50 NET
                SCORE):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    TEST TYPE
                  </label>
                  <select
                    value={friKind}
                    onChange={(e) => setFriKind(e.target.value as MathMockKind)}
                    className="input-minimal w-full text-xs font-mono"
                  >
                    <option value="day1_diagnostic">
                      Day 1: 50th BCS Preli Cold Diagnostic (35m)
                    </option>
                    <option value="friday_preli_35">
                      Friday Timed Preli Math (20) + MA (15)
                    </option>
                    <option value="friday_written_half">
                      60-Min Half Written Math (5 Qs / 50m scaled)
                    </option>
                    <option value="friday_written_full_3h">
                      Full 3h Written Math (50) + Written MA (50)
                    </option>
                    <option value="written_ma_50">
                      1-Hour Written Mental Ability (50 MCQs)
                    </option>
                    <option value="phase1_gate">Week 8 • Phase 1 Exit Gate</option>
                    <option value="month3_checkpoint">
                      Week 15 • Month 3 Preli Checkpoint
                    </option>
                    <option value="phase2_gate">Week 26 • Phase 2 Exit Gate</option>
                    <option value="phase3_gate">Week 34 • Phase 3 Exit Gate</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    PAPER / SOURCE TITLE
                  </label>
                  <input
                    type="text"
                    value={friTitle}
                    onChange={(e) => setFriTitle(e.target.value)}
                    className="input-minimal w-full text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    PRELI MATH ✓ (/20)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={friPreliMathC}
                    onChange={(e) => setFriPreliMathC(e.target.value)}
                    placeholder="e.g. 14"
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    PRELI MATH ✗ (−0.5)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={friPreliMathW}
                    onChange={(e) => setFriPreliMathW(e.target.value)}
                    placeholder="e.g. 2"
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    PRELI MA ✓ (/15)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={friPreliMaC}
                    onChange={(e) => setFriPreliMaC(e.target.value)}
                    placeholder="e.g. 12"
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    PRELI MA ✗ (−0.5)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={friPreliMaW}
                    onChange={(e) => setFriPreliMaW(e.target.value)}
                    placeholder="e.g. 1"
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    WRITTEN MATH (/50)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={50}
                    value={friWrittenMath50}
                    onChange={(e) => setFriWrittenMath50(e.target.value)}
                    placeholder="e.g. 38"
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    WRITTEN MA ✓ (/50)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={friWrittenMaC}
                    onChange={(e) => setFriWrittenMaC(e.target.value)}
                    placeholder="e.g. 43"
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    WRITTEN MA ✗ (−0.5)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={friWrittenMaW}
                    onChange={(e) => setFriWrittenMaW(e.target.value)}
                    placeholder="e.g. 2"
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold mb-1">
                    BLIND GUESSES (TARGET 0)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={friBlindGuesses}
                    onChange={(e) => setFriBlindGuesses(e.target.value)}
                    className="input-minimal w-full text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold">
                    <input
                      type="checkbox"
                      checked={friCalcHonored}
                      onChange={(e) => setFriCalcHonored(e.target.checked)}
                      className="w-4 h-4 accent-[#16A34A]"
                    />
                    <span>BPSC Calculator Rule Honored</span>
                  </label>
                  {(friPreliMathC !== "" || friPreliMaC !== "") && (
                    <span className="px-2 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-bold">
                      Preli Net:{" "}
                      {computeBpscNetMcqScore(
                        (Number(friPreliMathC) || 0) +
                          (Number(friPreliMaC) || 0),
                        (Number(friPreliMathW) || 0) +
                          (Number(friPreliMaW) || 0)
                      )}{" "}
                      / 35
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={friSaving}
                  className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
                >
                  {friSaving ? (
                    <AlMuflihSpinner size="xs" invert />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>Save Score &amp; Complete F2</span>
                </button>
              </div>

              {friMsg && (
                <div className="text-xs font-mono font-bold text-[#15803D]">
                  ✓ {friMsg}
                </div>
              )}
            </form>

            <label className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[#ECFDF3] border-1.5 border-[#16A34A] text-xs font-mono font-extrabold text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.fridayMockDone}
                onChange={(e) =>
                  onPatchDailyLog({ fridayMockDone: e.target.checked })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>MARK BLOCK F2 DONE (TIMED SIMULATION COMPLETE)</span>
            </label>
          </section>

          {/* Block F3: 40–50m Post-Mortem & Next Week Setup */}
          <section className="card-crisp p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                  FRIDAY BLOCK F3 • MIN 140–180 (40–50 MIN)
                </span>
                <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                  {isEn
                    ? "Deep K/C/S/T Post-Mortem & Next Week NCTB Bookmark Setup"
                    : "গভীর K/C/S/T পোস্ট-মর্টেম ও আগামী সপ্তাহের NCTB অধ্যায় প্রস্তুতকরণ"}
                </h2>
              </div>
              <InlineCountdownTimer
                presets={[{ label: "45m Post-Mortem", seconds: 2700 }]}
                defaultSeconds={2700}
              />
            </div>

            {renderNewErrorLogger()}

            {/* Next Week Preview */}
            <div className="p-3.5 bg-[#FFFDF0] border border-[#111111] text-xs font-bangla space-y-1">
              <div className="font-mono font-extrabold text-[#111111] uppercase">
                BOOKMARK FOR TOMORROW (SATURDAY) — WEEK{" "}
                {nextWeekSpec.weekNumber}/43 ({nextWeekSpec.nctbRef}):
              </div>
              <p className="text-[#111111]">
                <strong>Math:</strong>{" "}
                {isEn ? nextWeekSpec.mathFocusEn : nextWeekSpec.mathFocusBn}
              </p>
              <p className="text-[#52525B]">
                <strong>Mental Ability:</strong>{" "}
                {isEn ? nextWeekSpec.maFocusEn : nextWeekSpec.maFocusBn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-mono font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.formulaNotebookUpdated}
                  onChange={(e) =>
                    onPatchDailyLog({
                      formulaNotebookUpdated: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>Updated Physical 1-Page Formula &amp; Trap Notebook</span>
              </label>

              <label className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[#ECFDF3] border-1.5 border-[#16A34A] text-xs font-mono font-extrabold text-[#111111] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.fridayPostMortemDone}
                  onChange={(e) =>
                    onPatchDailyLog({ fridayPostMortemDone: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>MARK BLOCK F3 DONE (3-HOUR FRIDAY ENGINE COMPLETE!)</span>
              </label>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE A: DAILY 60-MINUTE (SAT–THU) 4-STAGE COGNITIVE LOOP          */}
      {/* ================================================================= */}
      {dailyLog.sessionMode === "weekday_60m" && (
        <div className="space-y-5">
          {/* STAGE 01 • MIN 0–10: RETRIEVAL WARM-UP */}
          <section className="card-crisp p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                  STAGE 01 • MIN 0–10 (10 MIN) • ZERO CALCULATOR
                </span>
                <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                  {isEn
                    ? "Retrieval Warm-Up: Automaticity Flasher or Blank-Sheet Formula Spiral"
                    : "ওয়ার্ম-আপ: মৌখিক হিসাব ফ্ল্যাশার অথবা সাদা কাগজে না দেখে সূত্র লেখা"}
                </h2>
              </div>

              <InlineCountdownTimer
                presets={[{ label: "10:00 Warm-Up", seconds: 600 }]}
                defaultSeconds={600}
              />
            </div>

            {/* Warmup Mode Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onPatchDailyLog({ warmupKind: "fluency_bootcamp" })
                }
                className={`px-3 py-1.5 text-xs font-mono font-bold border-2 cursor-pointer ${
                  dailyLog.warmupKind === "fluency_bootcamp"
                    ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
                }`}
              >
                Fluency Boot Camp Flasher (Recommended M1–2 &amp; Mon MA)
              </button>
              <button
                type="button"
                onClick={() =>
                  onPatchDailyLog({ warmupKind: "blank_sheet_formulas" })
                }
                className={`px-3 py-1.5 text-xs font-mono font-bold border-2 cursor-pointer ${
                  dailyLog.warmupKind === "blank_sheet_formulas"
                    ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
                }`}
              >
                Blank-Sheet Formula Spiral ({dueFormulas.length} Due · M3–10)
              </button>
            </div>

            {dailyLog.warmupKind === "fluency_bootcamp" ? (
              <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      Object.keys(FLUENCY_DECK_LABELS) as FluencyDeckKey[]
                    ).map((dk) => (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => selectFluencyDeck(dk)}
                        className={`px-2.5 py-1 text-[11px] font-mono font-bold border cursor-pointer ${
                          selectedDeck === dk
                            ? "bg-[#16A34A] text-white border-[#111111]"
                            : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                        }`}
                      >
                        {isEn
                          ? FLUENCY_DECK_LABELS[dk].labelEn
                          : FLUENCY_DECK_LABELS[dk].labelBn}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={shuffleDeck}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold bg-white border border-[#111111] hover:bg-[#F4F4F0] cursor-pointer"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Shuffle</span>
                  </button>
                </div>

                {currentFlashcard && (
                  <div className="p-4 bg-white border-2 border-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-mono font-bold text-[#52525B]">
                        CARD {(cardIndex % deckOrder.length) + 1} /{" "}
                        {deckOrder.length} · ANSWER IN &lt;3 SECONDS WITHOUT
                        CALCULATOR
                      </div>
                      <div className="text-lg sm:text-xl font-extrabold text-[#111111] font-mono">
                        {currentFlashcard.prompt}
                      </div>
                      {answerRevealed && (
                        <div className="pt-1 space-y-1">
                          <div className="text-base font-extrabold text-[#15803D] font-mono">
                            → {currentFlashcard.answer}
                          </div>
                          {currentFlashcard.tip && (
                            <div className="text-xs text-[#52525B] font-bangla">
                              💡 {currentFlashcard.tip}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!answerRevealed ? (
                        <button
                          type="button"
                          onClick={() => setAnswerRevealed(true)}
                          className="btn-primary px-4 py-2 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Reveal Answer</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleFlashGrade(true)}
                            className="btn-emerald-flat px-3.5 py-2 text-xs"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Got It (&lt;3s)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFlashGrade(false)}
                            className="px-3.5 py-2 text-xs font-mono font-bold border-2 border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] cursor-pointer"
                          >
                            Hesitated / Again
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#52525B]">
                  <span>
                    Today&apos;s Mental Drills:{" "}
                    <strong className="text-[#111111]">
                      {dailyLog.warmupDrillsCorrect} /{" "}
                      {dailyLog.warmupDrillsAnswered}
                    </strong>{" "}
                    instant recalls (or drill directly on scratch paper!)
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3">
                <p className="text-xs text-[#52525B] font-bangla">
                  {isEn
                    ? "Take a blank sheet of paper. Write every identity, theorem condition, and trap warning for due chapters from pure memory BEFORE opening your physical 1-Page Formula Notebook or clicking Reveal:"
                    : "একটি সাদা কাগজ নিন। খাতা না দেখে স্মৃতি থেকে নিচের অধ্যায়ের সব সূত্র ও শর্ত লিখুন, তারপর মিলিয়ে নিন:"}
                </p>

                {dueFormulas.length === 0 ? (
                  <div className="p-3 bg-white border border-[#E4E4DF] text-xs font-mono flex flex-wrap items-center justify-between gap-2">
                    <span>
                      0 digital formula cards due today — recall 1 page from
                      your physical Formula &amp; Trap Notebook!
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onPatchDailyLog({
                          formulasReviewedCount:
                            dailyLog.formulasReviewedCount + 1,
                        })
                      }
                      className="btn-outline-ink px-2.5 py-1 text-[11px]"
                    >
                      +1 Physical Formula Page Recalled (
                      {dailyLog.formulasReviewedCount})
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dueFormulas.map((fm) => {
                      const isOpen = !!revealedIds[fm.id];
                      return (
                        <div
                          key={fm.id}
                          className="p-3 bg-white border border-[#111111] space-y-2"
                        >
                          <div className="font-bold text-sm text-[#111111]">
                            {fm.problemCue}
                          </div>
                          {!isOpen ? (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedIds((p) => ({ ...p, [fm.id]: true }))
                              }
                              className="btn-outline-ink px-3 py-1 text-xs"
                            >
                              Write on Blank Paper First → Reveal Sheet
                            </button>
                          ) : (
                            <div className="space-y-2">
                              <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bangla whitespace-pre-wrap">
                                {fm.correctStrategy}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={busyVaultId === fm.id}
                                  onClick={() =>
                                    void handleVaultAction(fm, "solved_cold")
                                  }
                                  className="btn-emerald-flat px-3 py-1 text-xs"
                                >
                                  ✓ Recalled Cleanly (Advance Spiral)
                                </button>
                                <button
                                  type="button"
                                  disabled={busyVaultId === fm.id}
                                  onClick={() =>
                                    void handleVaultAction(
                                      fm,
                                      "failed_reset_1d"
                                    )
                                  }
                                  className="px-3 py-1 text-xs font-mono font-bold border border-[#DC2626] text-[#B91C1C] bg-[#FEF2F2] cursor-pointer"
                                >
                                  Missed Item (Reset D+1)
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <label className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[#ECFDF3] border-1.5 border-[#16A34A] text-xs font-mono font-extrabold text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.block1Done}
                onChange={(e) =>
                  onPatchDailyLog({ block1Done: e.target.checked })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>MARK STAGE 01 DONE (10M WARM-UP COMPLETE)</span>
            </label>
          </section>

          {/* STAGE 02 • MIN 10–30: 4-STEP BACKWARD FADING */}
          <section className="card-crisp p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                  STAGE 02 • MIN 10–30 (20 MIN) •{" "}
                  {dailyLog.dailyRole === "ma_focus"
                    ? "MONDAY MENTAL ABILITY PENCIL SCHEMATICS"
                    : "RENKL 4-STEP BACKWARD FADING"}
                </span>
                <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                  {dailyLog.dailyRole === "ma_focus"
                    ? isEn
                      ? "Learn 1 Mental Ability Domain Rule & Draw Relational Pencil Schematics"
                      : "মানসিক দক্ষতার ১টি নিয়ম ও পেন্সিল ডায়াগ্রাম (গাছ/ভেন/দিক/ঘনক) শিখুন"
                    : isEn
                    ? "NCTB Concept First → 4-Step Backward Fading (Never Memorize Blind Shortcuts!)"
                    : "আগে NCTB মূল নিয়ম → ৪-ধাপের ব্যাকওয়ার্ড ফেডিং (অন্ধ শর্টকাট মুখস্থ নয়!)"}
                </h2>
              </div>

              <InlineCountdownTimer
                presets={[{ label: "20:00 Fading", seconds: 1200 }]}
                defaultSeconds={1200}
              />
            </div>

            {/* Copy Neon Tutor Skill Prompts */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyText("fader", faderPrompt)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold border-2 border-[#111111] cursor-pointer ${
                  dailyLog.dailyRole !== "ma_focus"
                    ? "bg-[#111111] text-[#4ADE80]"
                    : "bg-white text-[#111111]"
                }`}
              >
                {copiedKey === "fader" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedKey === "fader"
                    ? "Copied /bcs-math-fader!"
                    : "Copy /bcs-math-fader Prompt"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void copyText("ma", maPrompt)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold border-2 border-[#111111] cursor-pointer ${
                  dailyLog.dailyRole === "ma_focus"
                    ? "bg-[#111111] text-[#4ADE80]"
                    : "bg-white text-[#111111]"
                }`}
              >
                {copiedKey === "ma" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedKey === "ma"
                    ? "Copied /bcs-ma-schematic!"
                    : "Copy /bcs-ma-schematic Prompt"}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setPreviewPromptKey((p) =>
                    p === (dailyLog.dailyRole === "ma_focus" ? "ma" : "fader")
                      ? null
                      : dailyLog.dailyRole === "ma_focus"
                      ? "ma"
                      : "fader"
                  )
                }
                className="px-2.5 py-1.5 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#F4F4F0] cursor-pointer"
              >
                {previewPromptKey === "fader" || previewPromptKey === "ma"
                  ? "Hide Prompt"
                  : "Preview Prompt"}
              </button>
            </div>

            {(previewPromptKey === "fader" || previewPromptKey === "ma") && (
              <pre className="p-3 bg-[#111111] text-[#E4E4E7] text-[11px] font-mono whitespace-pre-wrap overflow-x-auto">
                {previewPromptKey === "ma" ? maPrompt : faderPrompt}
              </pre>
            )}

            {/* 4 Fading Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  field: "fadingStep1WorkedDone" as const,
                  checked: dailyLog.fadingStep1WorkedDone,
                  titleEn: "1. Full Worked Example + WHY Note",
                  titleBn: "১. সম্পূর্ণ উদাহরণ + প্রতিটি লাইনের 'কেন' বোঝা",
                  subEn:
                    "Read 1 NCTB worked example pen-in-hand & write a 5-word note on why each step works.",
                  subBn:
                    "NCTB বইয়ের ১টি উদাহরণ কলম হাতে বুঝুন এবং প্রতিটি ধাপ কেন হলো পাশে ছোট নোট লিখুন।",
                },
                {
                  field: "fadingStep2Last1Done" as const,
                  checked: dailyLog.fadingStep2Last1Done,
                  titleEn: "2. Fade Final Step (Cover & Finish)",
                  titleBn: "২. শেষ ধাপ ঢেকে নিজে শেষ করা",
                  subEn:
                    "Take a twin worked example, cover the final step with paper, and complete it yourself.",
                  subBn:
                    "একই নিয়মের ২য় উদাহরণের শেষ লাইন কাগজ দিয়ে ঢেকে নিজে সমাধান শেষ করুন।",
                },
                {
                  field: "fadingStep3Last2Done" as const,
                  checked: dailyLog.fadingStep3Last2Done,
                  titleEn: "3. Fade Last 2 Algebraic Steps",
                  titleBn: "৩. শেষ ২টি বীজগাণিতিক ধাপ না দেখে করা",
                  subEn:
                    "Read only the initial equation setup, hide the rest, and derive the answer cleanly.",
                  subBn:
                    "শুধু শুরুর সমীকরণ দেখে বাকি ২ ধাপ সম্পূর্ণ নিজে খাতায় সমাধান করুন।",
                },
                {
                  field: "fadingStep4ColdWrittenDone" as const,
                  checked: dailyLog.fadingStep4ColdWrittenDone,
                  titleEn: "4. Cold BPSC Written Format + <45s Check",
                  titleBn: "৪. সম্পূর্ণ না দেখে 'দেওয়া আছে / প্রশ্নমতে' সমাধান",
                  subEn:
                    "Solve 1 fresh problem cold in Written format, THEN note the <45s Preli compression.",
                  subBn:
                    "১টি নতুন অঙ্ক না দেখে লিখিত ফরম্যাটে করুন; তারপর প্রিলির <৪৫ সেকেন্ডের সংক্ষিপ্ত রূপ নোট করুন।",
                },
              ].map((step) => (
                <label
                  key={step.field}
                  className={`p-3 border-1.5 flex items-start gap-2.5 cursor-pointer ${
                    step.checked
                      ? "bg-[#ECFDF3] border-[#16A34A]"
                      : "bg-white border-[#111111]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={step.checked}
                    onChange={(e) => {
                      const nextVal = e.target.checked;
                      const allFour =
                        (step.field === "fadingStep1WorkedDone"
                          ? nextVal
                          : dailyLog.fadingStep1WorkedDone) &&
                        (step.field === "fadingStep2Last1Done"
                          ? nextVal
                          : dailyLog.fadingStep2Last1Done) &&
                        (step.field === "fadingStep3Last2Done"
                          ? nextVal
                          : dailyLog.fadingStep3Last2Done) &&
                        (step.field === "fadingStep4ColdWrittenDone"
                          ? nextVal
                          : dailyLog.fadingStep4ColdWrittenDone);
                      onPatchDailyLog({
                        [step.field]: nextVal,
                        ...(allFour ? { block2Done: true } : {}),
                      });
                    }}
                    className="w-4 h-4 mt-0.5 accent-[#16A34A]"
                  />
                  <div className="text-xs font-bangla">
                    <div className="font-mono font-extrabold text-[#111111]">
                      {isEn ? step.titleEn : step.titleBn}
                    </div>
                    <p className="text-[#52525B] mt-0.5 leading-snug">
                      {isEn ? step.subEn : step.subBn}
                    </p>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#52525B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.videoCapRespected}
                  onChange={(e) =>
                    onPatchDailyLog({ videoCapRespected: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>
                  ≤15-Min Video Cap Respected (Zero Passive Playlist Bingeing!)
                </span>
              </label>

              <label className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[#ECFDF3] border-1.5 border-[#16A34A] text-xs font-mono font-extrabold text-[#111111] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.block2Done}
                  onChange={(e) =>
                    onPatchDailyLog({ block2Done: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>MARK STAGE 02 DONE (20M FADING COMPLETE)</span>
              </label>
            </div>
          </section>

          {/* STAGE 03 • MIN 30–50: INTERLEAVED ZERO-CALCULATOR PRACTICE */}
          <section className="card-crisp p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                  STAGE 03 • MIN 30–50 (20 MIN) • INTERLEAVED NO-CALCULATOR SET
                </span>
                <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                  {dailyLog.dailyRole === "ma_focus"
                    ? isEn
                      ? "Timed 20 Mental Ability MCQs in 20 Min (Past BCS + IndiaBIX, Zero Calc)"
                      : "২০ মিনিটে ঘড়ি ধরে ২০টি মানসিক দক্ষতা MCQ (বিগত বিসিএস + IndiaBIX)"
                    : dailyLog.dailyRole === "math_ma_mix"
                    ? isEn
                      ? "Thursday Mix: Shuffled Math + 12-Min 15-MCQ Mental Ability Speed Sprint"
                      : "বৃহস্পতিবার মিক্স: শাফলড গণিত + ১২ মিনিটে ১৫টি মানসিক দক্ষতা স্পিড স্প্রিন্ট"
                    : isEn
                    ? "Shuffled Problems Across 3–4 Prior Chapters + MA (Train Strategy Choice!)"
                    : "আগের ৩–৪টি অধ্যায় + মানসিক দক্ষতার মিক্সড প্র্যাকটিস (ক্যালকুলেটর ছাড়া!)"}
                </h2>
              </div>

              <InlineCountdownTimer
                presets={[
                  { label: "20:00 Set", seconds: 1200 },
                  { label: "12:00 5m-Written / MA Sprint", seconds: 720 },
                ]}
                defaultSeconds={1200}
                onElapsedTick={(d) =>
                  onPatchDailyLog({
                    interleavedDurationSecs:
                      dailyLog.interleavedDurationSecs + d,
                  })
                }
              />
            </div>

            {/* Sun/Wed 5-Mark Written Callout */}
            {dailyLog.dailyRole === "math_written" && (
              <div className="p-3.5 bg-[#FFFDF0] border-2 border-[#111111] text-xs font-bangla space-y-1">
                <div className="font-mono font-extrabold text-[#15803D] uppercase">
                  ✍ SUNDAY / WEDNESDAY MANDATORY DELIVERABLE — 1 FULL 5-MARK
                  BPSC WRITTEN SOLUTION:
                </div>
                <p className="text-[#111111]">
                  {isEn
                    ? "Write 1 complete 5-mark answer on lined paper (≤12:00 hard ceiling): 1-inch margin, blue question heading + black ballpoint body, explicit 'দেওয়া আছে' & 'প্রশ্নমতে', pencil schematic / Sample Space (নমুনা ক্ষেত্র), and zero unexplained Preli shortcuts!"
                    : "লাইন টানা কাগজে ≤১২ মিনিটে ১টি পূর্ণাঙ্গ ৫ নম্বরের বিসিএস লিখিত অঙ্ক লিখুন: ১ ইঞ্চি মার্জিন, নীল শিরোনাম + কালো বলপয়েন্ট, স্পষ্ট 'দেওয়া আছে' ও 'প্রশ্নমতে', পেন্সিল চিত্র বা নমুনা ক্ষেত্র—কোনো প্রিলি শর্টকাট ব্যবহার করবেন না!"}
                </p>
              </div>
            )}

            {/* Recommended Interleaved Clusters + Prompt Copy */}
            <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-mono font-bold text-[#111111]">
                  TODAY&apos;S SHUFFLED CLUSTERS (NO 2 CONSECUTIVE ITEMS FROM
                  SAME CHAPTER):
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText("interleaved", interleavedPrompt)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono font-bold bg-[#111111] text-[#4ADE80] border border-[#111111] cursor-pointer"
                  >
                    {copiedKey === "interleaved" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedKey === "interleaved"
                        ? "Copied /bcs-interleaved-drill!"
                        : "Copy /bcs-interleaved-drill Prompt"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewPromptKey((p) =>
                        p === "interleaved" ? null : "interleaved"
                      )
                    }
                    className="px-2 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white cursor-pointer"
                  >
                    {previewPromptKey === "interleaved" ? "Hide" : "Preview"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {interleavedClusters.map((ck) => {
                  const c = MATH_SYLLABUS_CLUSTERS[ck];
                  return (
                    <span
                      key={ck}
                      className="px-2.5 py-1 text-[11px] font-mono font-bold bg-white border border-[#111111]"
                    >
                      {c.shortCode}: {isEn ? c.labelEn : c.labelBn}
                    </span>
                  );
                })}
              </div>

              {previewPromptKey === "interleaved" && (
                <pre className="p-3 bg-[#111111] text-[#E4E4E7] text-[11px] font-mono whitespace-pre-wrap overflow-x-auto">
                  {interleavedPrompt}
                </pre>
              )}
            </div>

            {/* Solved Counter & Discipline Checkboxes */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
                  <span>SOLVED:</span>
                  <button
                    type="button"
                    onClick={() =>
                      onPatchDailyLog({
                        interleavedSolvedCount: Math.max(
                          0,
                          dailyLog.interleavedSolvedCount - 1
                        ),
                      })
                    }
                    className="px-2 py-0.5 border border-[#111111] bg-white cursor-pointer"
                  >
                    −
                  </button>
                  <span className="px-2.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D]">
                    {dailyLog.interleavedSolvedCount} /{" "}
                    {dailyLog.interleavedTargetCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onPatchDailyLog({
                        interleavedSolvedCount:
                          dailyLog.interleavedSolvedCount + 1,
                      })
                    }
                    className="px-2 py-0.5 border border-[#111111] bg-white cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs font-mono font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.noCalculatorHonored}
                    onChange={(e) =>
                      onPatchDailyLog({ noCalculatorHonored: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#16A34A]"
                  />
                  <span>Zero Calculator Honored</span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#15803D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.writtenFiveMarkDone}
                    onChange={(e) =>
                      onPatchDailyLog({ writtenFiveMarkDone: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#16A34A]"
                  />
                  <span>1 Full 5-Mark Written Solution Done</span>
                </label>
              </div>

              <label className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[#ECFDF3] border-1.5 border-[#16A34A] text-xs font-mono font-extrabold text-[#111111] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.block3Done}
                  onChange={(e) =>
                    onPatchDailyLog({ block3Done: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>MARK STAGE 03 DONE (20M INTERLEAVED COMPLETE)</span>
              </label>
            </div>
          </section>

          {/* STAGE 04 • MIN 50–60: 4-CODE K/C/S/T ERROR LOG & SPIRAL */}
          <section className="card-crisp p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="badge-yellow text-[10px] font-mono px-2.5 py-0.5">
                  STAGE 04 • MIN 50–60 (10 MIN) • K / C / S / T SPACED SPIRAL
                </span>
                <h2 className="text-lg font-extrabold text-[#111111] mt-1">
                  {isEn
                    ? "Cold Re-Solve Due Errors + Log Today's Slips With 1-Sentence Self-Explanation"
                    : "বকেয়া ভুল না দেখে সমাধান + আজকের ভুলগুলো ১ লাইনের কারণসহ K/C/S/T লগে জমা"}
                </h2>
              </div>

              <InlineCountdownTimer
                presets={[{ label: "10:00 Error Audit", seconds: 600 }]}
                defaultSeconds={600}
              />
            </div>

            {!dailyLog.noCalculatorHonored && (
              <div className="p-3 bg-[#FEF2F2] border border-[#DC2626] text-xs font-mono text-[#B91C1C] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Calculator Alert: BPSC bans calculators in Preliminary &amp;
                  Written MA. Re-do any calculator-assisted arithmetic by hand!
                </span>
              </div>
            )}

            {renderDueErrorQueue()}
            {renderNewErrorLogger()}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-mono font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.formulaNotebookUpdated}
                  onChange={(e) =>
                    onPatchDailyLog({
                      formulaNotebookUpdated: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>
                  Added Any [K] Formula / [T] Trap to Physical 1-Page Notebook
                </span>
              </label>

              <label className="inline-flex items-center gap-2.5 px-4 py-2 bg-[#16A34A] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-xs font-mono font-extrabold cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.block4Done}
                  onChange={(e) =>
                    onPatchDailyLog({ block4Done: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#111111]"
                />
                <span>MARK STAGE 04 DONE (TODAY&apos;S 60M LOOP COMPLETE!)</span>
              </label>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
