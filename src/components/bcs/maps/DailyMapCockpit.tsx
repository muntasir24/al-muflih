"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  BASE_MAPS_7,
  COLD_BCS_PROMPT_BANK,
  MODULAR_OVERLAYS_6,
  getBaseMapSpec,
  getOverlaySpec,
  getPhaseSpec,
  pickInterleavedGauntlet,
  shouldCheckKrOverlay,
} from "@/lib/bcs/maps-catalog";
import { parseNeonMapAuditPaste } from "@/lib/bcs/maps-parser";
import {
  buildMapPhotoAuditorPrompt,
  buildMapPromptSimulatorPrompt,
  buildMapStrokeCoachPrompt,
} from "@/lib/bcs/maps-prompts";
import {
  CEPEDA_LEITNER_SLOTS,
  type MapCampaignInfo,
  type MapCardDTO,
  type MapDailyLogDTO,
  type MapScaffoldKind,
  type MapStatsDTO,
  type MapTemplateCode,
  type MapUserProgressDTO,
  type OverlayCode,
  type ParsedNeonMapAudit,
  type ScheduledDailyMapTarget,
} from "@/lib/bcs/maps-types";
import { MapReferenceViewer } from "./MapReferenceViewer";

interface DailyMapCockpitProps {
  todayLogical: string;
  campaign: MapCampaignInfo;
  scheduledTarget: ScheduledDailyMapTarget;
  userProgress: MapUserProgressDTO;
  dailyLog: MapDailyLogDTO;
  baseCards: MapCardDTO[];
  dueCards: MapCardDTO[];
  stats: MapStatsDTO;
  onPatchDailyLog: (patch: Partial<MapDailyLogDTO>) => void;
  onPatchUserProgress: (patch: Partial<MapUserProgressDTO>) => Promise<void>;
  onRefresh: () => Promise<void>;
}

interface StepPointItem {
  en: string;
  bn: string;
}

function StepPointList({
  title,
  items,
  variant = "amber",
}: {
  title?: string;
  items: readonly StepPointItem[];
  variant?: "amber" | "blue";
}) {
  const wrapCls =
    variant === "blue"
      ? "bg-white/80 border border-[#93C5FD]"
      : "bg-[#FFFDF0] border border-[#111111]";
  const badgeCls =
    variant === "blue"
      ? "bg-[#2563EB] text-white"
      : "bg-[#111111] text-[#4ADE80]";

  return (
    <div className={`p-3 text-xs font-bangla space-y-2 ${wrapCls}`}>
      {title && (
        <div className="font-mono text-[10px] font-extrabold uppercase tracking-wide text-[#111111] border-b border-[#E4E4DF] pb-1">
          {title}
        </div>
      )}
      <ol className="space-y-1.5">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span
              className={`inline-flex items-center justify-center w-4 h-4 shrink-0 font-mono text-[10px] font-extrabold mt-0.5 ${badgeCls}`}
            >
              {idx + 1}
            </span>
            <div className="leading-snug">
              <div className="font-semibold text-[#111111]">{item.en}</div>
              <div className="text-[#52525B]">{item.bn}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function formatClock(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function DailyMapCockpit({
  todayLogical,
  scheduledTarget,
  userProgress,
  dailyLog,
  baseCards,
  dueCards,
  stats,
  onPatchDailyLog,
  onPatchUserProgress,
  onRefresh,
}: DailyMapCockpitProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const activePhase = getPhaseSpec(dailyLog.activePhaseNumber);
  const targetSpec = getBaseMapSpec(dailyLog.targetMapCode);
  const targetOverlaySpec = dailyLog.targetOverlayCode
    ? getOverlaySpec(dailyLog.targetOverlayCode)
    : null;

  // 15:00 Master Countdown Timer
  const [masterRemaining, setMasterRemaining] = useState(900);
  const [masterRunning, setMasterRunning] = useState(false);

  useEffect(() => {
    if (!masterRunning) return;
    const id = setInterval(() => {
      setMasterRemaining((prev) => {
        if (prev <= 1) {
          setMasterRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [masterRunning]);

  // Precision Per-Draw Stopwatch
  const [swSeconds, setSwSeconds] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [loggedRounds, setLoggedRounds] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!swRunning) return;
    const id = setInterval(() => {
      setSwSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [swRunning]);

  const [showReferenceMap, setShowReferenceMap] = useState(false);
  const [showManualPicker, setShowManualPicker] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyCardCode, setBusyCardCode] = useState<string | null>(null);
  const [savingAttempt, setSavingAttempt] = useState(false);

  // Target Drill Log Controls
  const [manualDurationSecs, setManualDurationSecs] = useState(
    activePhase.targetSpeedSecs
  );
  const [passedAccuracyToggle, setPassedAccuracyToggle] = useState(true);

  const defaultScaffoldForPhase: MapScaffoldKind =
    activePhase.phaseNumber === 1
      ? "four_dots"
      : activePhase.phaseNumber === 2
      ? "blank_paper"
      : activePhase.phaseNumber === 3
      ? "direct_ink"
      : activePhase.phaseNumber === 4
      ? "exam_box_labels"
      : "cold_prompt";

  // Neon Pro Photo Audit Paste-Back State
  const [neonPaste, setNeonPaste] = useState("");
  const [parsedAudit, setParsedAudit] = useState<ParsedNeonMapAudit | null>(
    null
  );
  const [neonMsg, setNeonMsg] = useState<string | null>(null);
  const [neonErr, setNeonErr] = useState<string | null>(null);

  // Manual 1-Line Fix Inputs
  const [errorDraft, setErrorDraft] = useState(dailyLog.oneLineErrorLog ?? "");
  const [fixDraft, setFixDraft] = useState(dailyLog.tomorrowFixNote ?? "");

  // Exam Prompt Simulation state (when sessionMode === "exam_sim_15m")
  const [simPromptIdx, setSimPromptIdx] = useState(0);
  const activeSimPrompt =
    COLD_BCS_PROMPT_BANK[simPromptIdx % COLD_BCS_PROMPT_BANK.length];

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  const unlockedBaseCodes = useMemo(() => {
    const u = baseCards
      .filter((c) => c.unlocked)
      .map((c) => c.templateCode as MapTemplateCode);
    return u.length > 0 ? u : (["M1"] as MapTemplateCode[]);
  }, [baseCards]);

  const gauntletList: MapTemplateCode[] = useMemo(() => {
    if (dailyLog.gauntletMapCodes.length >= 3) {
      return dailyLog.gauntletMapCodes.slice(0, 3);
    }
    return pickInterleavedGauntlet(unlockedBaseCodes, dailyLog.targetMapCode);
  }, [dailyLog.gauntletMapCodes, dailyLog.targetMapCode, unlockedBaseCodes]);

  const setupAllDone =
    userProgress.setupTransparentOverlaysDone &&
    userProgress.setupBlankSheetsPenDone &&
    userProgress.setupLeitnerEnvelopeDone;

  const nextDrawOrdinal = dailyLog.targetDrawsCount + 1;
  const krDecision = shouldCheckKrOverlay(
    dailyLog.activePhaseNumber,
    nextDrawOrdinal
  );

  async function handleCardWarmupDecision(
    card: MapCardDTO,
    passed: boolean
  ) {
    setBusyCardCode(card.templateCode);
    const dur = swSeconds > 0 ? swSeconds : activePhase.targetSpeedSecs;
    setSwRunning(false);
    try {
      const res = await fetch("/api/bcs/maps/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: todayLogical,
          templateCode: card.templateCode,
          attemptKind: "cold_warmup",
          phaseNumber: dailyLog.activePhaseNumber,
          durationSecs: dur,
          targetCeilingSecs: activePhase.targetSpeedSecs,
          passedSpeed: dur <= activePhase.targetSpeedSecs,
          passedAccuracy: passed,
          krChecked: true,
          scaffoldUsed: defaultScaffoldForPhase,
          source: "manual",
          updateCardSlot: true,
          forcedRecommendedAction: passed ? "advance" : "reset_slot1",
        }),
      });
      if (res.ok) {
        setSwSeconds(0);
        await onRefresh();
      }
    } finally {
      setBusyCardCode(null);
    }
  }

  async function handleLogTargetDraw(krCheckedNow: boolean) {
    setSavingAttempt(true);
    const dur = swSeconds > 0 ? swSeconds : manualDurationSecs;
    setSwRunning(false);
    try {
      const res = await fetch("/api/bcs/maps/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: todayLogical,
          templateCode: dailyLog.targetMapCode,
          overlayCode: dailyLog.targetOverlayCode,
          attemptKind: "target_drill",
          phaseNumber: dailyLog.activePhaseNumber,
          durationSecs: dur,
          targetCeilingSecs: activePhase.targetSpeedSecs,
          passedSpeed: dur <= activePhase.targetSpeedSecs,
          passedAccuracy: passedAccuracyToggle,
          krChecked: krCheckedNow,
          scaffoldUsed: defaultScaffoldForPhase,
          source: "manual",
          updateCardSlot: false,
        }),
      });
      if (res.ok) {
        setSwSeconds(0);
        await onRefresh();
      }
    } finally {
      setSavingAttempt(false);
    }
  }

  async function handleLogGauntletDraw(code: MapTemplateCode, roundIdx: number) {
    setBusyCardCode(code);
    const dur = swSeconds > 0 ? swSeconds : activePhase.targetSpeedSecs;
    setSwRunning(false);
    try {
      const res = await fetch("/api/bcs/maps/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: todayLogical,
          templateCode: code,
          attemptKind: "interleaved_gauntlet",
          phaseNumber: dailyLog.activePhaseNumber,
          durationSecs: dur,
          targetCeilingSecs: activePhase.targetSpeedSecs,
          passedSpeed: dur <= activePhase.targetSpeedSecs,
          passedAccuracy: true,
          krChecked: false,
          scaffoldUsed: defaultScaffoldForPhase,
          source: "manual",
          updateCardSlot: true,
        }),
      });
      if (res.ok) {
        setLoggedRounds((prev) => ({ ...prev, [roundIdx]: dur }));
        setSwSeconds(0);
        await onRefresh();
      }
    } finally {
      setBusyCardCode(null);
    }
  }

  function handleShuffleGauntlet() {
    const picked = pickInterleavedGauntlet(
      unlockedBaseCodes,
      dailyLog.targetMapCode
    );
    setLoggedRounds({});
    onPatchDailyLog({ gauntletMapCodes: picked, gauntletTimesSecs: [] });
  }

  async function handleImportNeonAudit() {
    setNeonMsg(null);
    setNeonErr(null);

    const parsed = parseNeonMapAuditPaste(neonPaste, {
      phaseNumber: dailyLog.activePhaseNumber,
      fallbackMapCode: dailyLog.targetMapCode,
    });
    if (!parsed.ok) {
      setNeonErr(parsed.error);
      return;
    }

    const d = parsed.data;
    setSavingAttempt(true);
    try {
      const res = await fetch("/api/bcs/maps/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: todayLogical,
          templateCode: d.mapCode,
          overlayCode: d.overlayCode,
          attemptKind:
            dailyLog.sessionMode === "exam_sim_15m"
              ? "exam_prompt_sim"
              : "neon_photo_audit",
          phaseNumber: dailyLog.activePhaseNumber,
          durationSecs: d.durationSecs,
          targetCeilingSecs: activePhase.targetSpeedSecs,
          passedSpeed: d.passedSpeed,
          passedAccuracy: d.passedAccuracy,
          krChecked: true,
          scaffoldUsed: defaultScaffoldForPhase,
          proportionScore4: d.proportionScore4,
          factualScore4: d.factualScore4,
          presentationScore4: d.presentationScore4,
          tverskyWarnings: d.tverskyWarnings,
          factualFixes: d.factualFixes,
          oneLineErrorLog: d.oneLineErrorLog,
          tomorrowBendDrill: d.tomorrowBendDrill,
          promptTitle:
            dailyLog.sessionMode === "exam_sim_15m"
              ? activeSimPrompt.promptEn
              : null,
          source: "neon_paste",
          updateCardSlot: true,
          forcedRecommendedAction: d.recommendedAction,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error ?? "Failed to save Neon audit.");
      }

      setParsedAudit(d);
      setErrorDraft(d.oneLineErrorLog);
      setFixDraft(d.tomorrowBendDrill);
      onPatchDailyLog({
        oneLineErrorLog: d.oneLineErrorLog,
        tomorrowFixNote: d.tomorrowBendDrill,
        neonAuditDone: true,
        block4Done: true,
      });
      setNeonMsg(
        `✓ Saved (${d.totalScore12}/12 · ${d.durationSecs}s)! ${d.mapCode} ${
          d.recommendedAction === "advance"
            ? "moved +1 Cepeda slot"
            : "reset to Slot 1 (+2d)"
        }.`
      );
      await onRefresh();
    } catch (err) {
      setNeonErr(err instanceof Error ? err.message : "Failed to save audit.");
    } finally {
      setSavingAttempt(false);
    }
  }

  // ---------------------------------------------------------------------------
  // MODE: 5-MINUTE EMERGENCY FLOOR
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "emergency_5m") {
    return (
      <div className="space-y-5">
        <section className="card-featured p-5 bg-[#FFFDF0] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="badge-yellow text-[10px] font-mono px-2.5 py-0.5">
                5-MINUTE EMERGENCY FLOOR • NEVER MISS TWICE
              </span>
              <h2 className="text-xl font-extrabold text-[#111111] mt-1.5 font-bangla">
                {isEn
                  ? "Busy / Sick Day Survival Floor (5 Minutes Only)"
                  : "অসুস্থ বা ব্যস্ত দিনের ৫ মিনিটের সহজ রুটিন"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onPatchDailyLog({ sessionMode: "daily_15m" })}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              Return to Full 15m Mode
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bangla">
            <label className="p-4 bg-white border-2 border-[#111111] flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.emergencyColdDueDone}
                onChange={(e) =>
                  onPatchDailyLog({ emergencyColdDueDone: e.target.checked })
                }
                className="mt-1 w-4 h-4 accent-[#16A34A]"
              />
              <div>
                <div className="font-extrabold text-[#111111]">
                  1. Draw 1 Due Map From Memory (3 min)
                </div>
                <p className="text-[#52525B] mt-1">
                  {dueCards[0]
                    ? `Sketch ${dueCards[0].templateCode} on blank paper in ballpoint pen and check your transparent overlay once.`
                    : "Zero maps due today — sketch your newest map once cold."}
                </p>
              </div>
            </label>

            <label className="p-4 bg-white border-2 border-[#111111] flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.emergencyQuickM1Done}
                onChange={(e) =>
                  onPatchDailyLog({ emergencyQuickM1Done: e.target.checked })
                }
                className="mt-1 w-4 h-4 accent-[#16A34A]"
              />
              <div>
                <div className="font-extrabold text-[#111111]">
                  2. Quick 20-Sec M1 Bangladesh Sketch (2 min)
                </div>
                <p className="text-[#52525B] mt-1">
                  Draw M1 in 4 locked strokes + St. Martin&apos;s dot east of
                  92°E. Done!
                </p>
              </div>
            </label>
          </div>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MODE: EXAM-HALL COLD PROMPT SIMULATION
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "exam_sim_15m") {
    return (
      <div className="space-y-5">
        <section className="card-featured p-5 bg-white space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
            <div>
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                COLD EXAM PROMPT SIMULATION • 3S PICK + ≤28S DRAW
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#111111] mt-1.5 font-bangla">
                {isEn ? activeSimPrompt.promptEn : activeSimPrompt.promptBn}
              </h2>
              <p className="text-xs font-mono text-[#52525B] mt-0.5">
                {activeSimPrompt.paper} ({activeSimPrompt.marks} Marks ·{" "}
                {activeSimPrompt.timeBudgetLabel})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSimPromptIdx((i) => (i + 1) % COLD_BCS_PROMPT_BANK.length)
                }
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Next Prompt</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "simPrompt",
                    buildMapPromptSimulatorPrompt({
                      unlockedCodes: unlockedBaseCodes,
                      labelLanguage: userProgress.preferredLabelLanguage,
                    })
                  )
                }
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                {copiedKey === "simPrompt" ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Copy /bcs-map-prompt-simulator</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bangla">
            <div className="p-3.5 bg-[#ECFDF3] border border-[#16A34A] space-y-1.5">
              <div className="font-mono font-extrabold text-[#15803D]">
                WHICH MAP TO PICK
              </div>
              <p className="font-bold text-[#111111]">
                {activeSimPrompt.shouldDrawMap
                  ? `✓ DRAW: ${activeSimPrompt.recommendedBase}${
                      activeSimPrompt.recommendedOverlay
                        ? ` + ${activeSimPrompt.recommendedOverlay}`
                        : ""
                    }`
                  : "✕ SKIP MAP (Save your 7.2-min clock!)"}
              </p>
              <p className="text-[#52525B]">
                {isEn
                  ? activeSimPrompt.returnOnTimeNoteEn
                  : activeSimPrompt.returnOnTimeNoteBn}
              </p>
            </div>

            <div className="p-3.5 bg-[#FFFDF0] border border-[#111111] space-y-1.5">
              <div className="font-mono font-extrabold text-[#111111]">
                LINK TO YOUR ANSWER SENTENCE
              </div>
              <p className="text-[#111111]">
                {isEn
                  ? activeSimPrompt.modelProseAnchorEn
                  : activeSimPrompt.modelProseAnchorBn}
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-[#EFF6FF] border-2 border-[#2563EB] space-y-3 text-xs font-bangla">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8] uppercase">
                🤖 PHOTO-CHECK YOUR 28-SEC SKETCH WITH GEMINI NEON PRO
              </span>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "simAudit",
                    buildMapPhotoAuditorPrompt({
                      mapCode: activeSimPrompt.recommendedBase ?? "M1",
                      overlayCode: activeSimPrompt.recommendedOverlay,
                      phaseNumber: dailyLog.activePhaseNumber,
                      durationSecs: swSeconds > 0 ? swSeconds : 28,
                      labelLanguage: userProgress.preferredLabelLanguage,
                      promptTitle: activeSimPrompt.promptEn,
                    })
                  )
                }
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copiedKey === "simAudit" ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Copy /bcs-map-photo-auditor</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                rows={2}
                value={neonPaste}
                onChange={(e) => setNeonPaste(e.target.value)}
                placeholder="Paste Gemini Neon Pro's reply (with ---AL-MUFLIH-MAP-AUDIT---) here..."
                className="input-minimal text-xs font-mono flex-1 bg-white"
              />
              <button
                type="button"
                disabled={savingAttempt}
                onClick={() => void handleImportNeonAudit()}
                className="btn-primary px-4 py-2 text-xs shrink-0"
              >
                {savingAttempt ? "Saving..." : "Save Score ✓"}
              </button>
            </div>
            {neonMsg && <p className="font-bold text-[#15803D]">{neonMsg}</p>}
            {neonErr && <p className="font-bold text-[#B91C1C]">{neonErr}</p>}
          </div>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MODE: REGULAR 15-MINUTE DAILY PRACTICE (4 SIMPLE STEPS)
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Tonight's 3-Item Setup Checklist */}
      {!setupAllDone && (
        <section className="card-crisp bg-[#FFFDF0] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="badge-yellow text-[10px] font-mono px-2 py-0.5">
                DO ONCE TONIGHT (30 MIN • ZERO COST)
              </span>
              <h2 className="text-sm font-extrabold text-[#111111] mt-1 font-bangla">
                {isEn
                  ? "Prepare These 3 Items Once So Every 15m Practice Starts Instantly"
                  : "আজ রাতে এই ৩টি জিনিস গুছিয়ে নিন — তাহলে প্রতিদিন ১৫ মিনিটের প্র্যাকটিস ১ সেকেন্ডে শুরু হবে"}
              </h2>
            </div>
            <span className="font-mono text-xs font-bold text-[#111111]">
              {[
                userProgress.setupTransparentOverlaysDone,
                userProgress.setupBlankSheetsPenDone,
                userProgress.setupLeitnerEnvelopeDone,
              ].filter(Boolean).length}
              /3 READY
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-bangla">
            <label className="p-3 bg-white border border-[#111111] flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={userProgress.setupTransparentOverlaysDone}
                onChange={(e) =>
                  void onPatchUserProgress({
                    setupTransparentOverlaysDone: e.target.checked,
                  })
                }
                className="mt-0.5 w-4 h-4 accent-[#16A34A]"
              />
              <span>
                <strong>1. Clear Check Sheets (স্বচ্ছ যাচাই শিট):</strong> Print
                M1–M7 at <code>6×8 cm</code> / <code>8×6 cm</code> from Tab 02
                &amp; trace once on clear plastic/butter paper to spot errors.
              </span>
            </label>

            <label className="p-3 bg-white border border-[#111111] flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={userProgress.setupBlankSheetsPenDone}
                onChange={(e) =>
                  void onPatchUserProgress({
                    setupBlankSheetsPenDone: e.target.checked,
                  })
                }
                className="mt-0.5 w-4 h-4 accent-[#16A34A]"
              />
              <span>
                <strong>2. Blank A4 + 0.5mm Ballpoint (সাদা কাগজ ও কলম):</strong>{" "}
                Unruled white sheets + blue/black pen only (never red ink).
              </span>
            </label>

            <label className="p-3 bg-white border border-[#111111] flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={userProgress.setupLeitnerEnvelopeDone}
                onChange={(e) =>
                  void onPatchUserProgress({
                    setupLeitnerEnvelopeDone: e.target.checked,
                  })
                }
                className="mt-0.5 w-4 h-4 accent-[#16A34A]"
              />
              <span>
                <strong>3. 5 Revision Boxes (৫টি রিভিশন বক্স):</strong> Track
                M1–M7 &amp; O1–O6 in Box 1 (+2d) → Box 5 (+21d).
              </span>
            </label>
          </div>
        </section>
      )}

      {/* Master 15:00 Clock + Per-Draw Stopwatch */}
      <section className="card-featured bg-white p-4 space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-[#F4F4F0] border-2 border-[#111111] px-3 py-1.5">
              <Clock className="w-4 h-4 text-[#111111]" />
              <div>
                <div className="text-[9px] font-mono font-bold text-[#52525B]">
                  15:00 DAILY SESSION
                </div>
                <div
                  className={`font-mono text-lg font-extrabold leading-none ${
                    masterRemaining === 0 ? "text-[#DC2626]" : "text-[#111111]"
                  }`}
                >
                  {formatClock(masterRemaining)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMasterRunning((r) => !r)}
                className="ml-2 px-2.5 py-1 text-xs font-mono font-bold bg-[#111111] text-white hover:bg-[#16A34A] cursor-pointer"
              >
                {masterRunning ? (
                  <Pause className="w-3.5 h-3.5 inline" />
                ) : (
                  <Play className="w-3.5 h-3.5 inline" />
                )}{" "}
                {masterRunning ? "Pause" : "Start 15m"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMasterRunning(false);
                  setMasterRemaining(900);
                }}
                className="p-1 bg-white border border-[#111111] cursor-pointer"
                title="Reset 15:00 clock"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 bg-[#ECFDF3] border-2 border-[#111111] px-3 py-1.5">
              <Timer className="w-4 h-4 text-[#15803D]" />
              <div>
                <div className="text-[9px] font-mono font-bold text-[#15803D]">
                  1-MAP STOPWATCH (&lt;={activePhase.targetSpeedSecs}S)
                </div>
                <div
                  className={`font-mono text-lg font-extrabold leading-none ${
                    swSeconds > activePhase.targetSpeedSecs
                      ? "text-[#DC2626]"
                      : "text-[#111111]"
                  }`}
                >
                  {swSeconds}s
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className={`ml-2 px-2.5 py-1 text-xs font-mono font-bold border border-[#111111] cursor-pointer ${
                  swRunning
                    ? "bg-[#FACC15] text-[#111111]"
                    : "bg-[#16A34A] text-white"
                }`}
              >
                {swRunning ? "Stop" : "Time 1 Map"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwSeconds(0);
                }}
                className="p-1 bg-white border border-[#111111] cursor-pointer"
                title="Reset stopwatch"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <div className="px-3 py-1.5 bg-[#FBFBF8] border border-[#111111]">
              <span className="text-[#52525B]">DRAWS: </span>
              <strong>{stats.totalDraws}</strong>/2,460
            </div>
            <div className="px-3 py-1.5 bg-[#FBFBF8] border border-[#111111]">
              <span className="text-[#52525B]">SUB-30S: </span>
              <strong className="text-[#16A34A]">
                {stats.sub30MapsCount}/7
              </strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-bangla border-t border-[#E4E4DF] pt-2.5">
          <div className="flex items-start gap-2">
            <span className="inline-flex items-center justify-center w-4 h-4 shrink-0 bg-[#111111] text-white font-mono text-[10px] font-extrabold mt-0.5">
              1
            </span>
            <div>
              <span className="font-semibold text-[#111111]">
                Left Clock (15:00 Daily Session):
              </span>{" "}
              Press Start when you begin today&apos;s full 15-min practice.{" "}
              <span className="block text-[#52525B]">
                বামের ঘড়ি: আজকের পুরো ১৫ মিনিটের প্র্যাকটিস হিসাব রাখার জন্য।
              </span>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="inline-flex items-center justify-center w-4 h-4 shrink-0 bg-[#16A34A] text-white font-mono text-[10px] font-extrabold mt-0.5">
              2
            </span>
            <div>
              <span className="font-semibold text-[#111111]">
                Right Stopwatch (Time 1 Map):
              </span>{" "}
              Times one sketch and auto-fills seconds in Save Draw.{" "}
              <span className="block text-[#52525B]">
                ডানের ঘড়ি: ১টি ম্যাপ আঁকতে ঠিক কত সেকেন্ড লাগল তা মাপার জন্য।
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* STEP 1 (MIN 0:00–2:00) — COLD WARM-UP */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
          <div>
            <span className="badge-black text-[10px] font-mono px-2 py-0.5">
              STEP 1 • MIN 00:00–02:00 • DRAW FROM MEMORY
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? "Draw Due Maps Without Peeking at Any Reference"
                : "কোনো ম্যাপ না দেখেই সাদা কাগজে আজকের ডিউ ম্যাপগুলো আঁকুন"}
            </h2>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-[#111111] bg-[#ECFDF3] text-xs font-mono font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.block1Done}
              onChange={(e) =>
                onPatchDailyLog({ block1Done: e.target.checked })
              }
              className="w-4 h-4 accent-[#16A34A]"
            />
            <span>Step 1 Done ✓</span>
          </label>
        </div>

        {dueCards.length === 0 ? (
          <div className="p-3.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bangla">
            ✓ No maps are due in your Revision Boxes today — move right to Step
            2!{" "}
            <span className="text-[#52525B]">
              (আজ রিভিশন বক্সে কোনো ম্যাপ বাকি নেই — সরাসরি Step 2-তে যান)।
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            <StepPointList
              title="HOW TO DO STEP 1 (যেভাবে Step 1 করবেন)"
              items={[
                {
                  en: "Take blank white paper & draw each due card below strictly from memory (do NOT look at Tab 02 first).",
                  bn: "সাদা কাগজে নিচের ম্যাপগুলো না দেখেই স্মৃতি থেকে আঁকুন (আগে Tab 02 দেখবেন না)।",
                },
                {
                  en: "Quickly compare once with your Clear Check Sheet after lifting your pen.",
                  bn: "আঁকা শেষ করে একবার আপনার স্বচ্ছ যাচাই শিট দিয়ে মিলিয়ে নিন।",
                },
                {
                  en: `Clean & within ${activePhase.targetSpeedSecs}s -> click Pass (moves up a box). Slow or bent -> click Miss (returns to Box 1).`,
                  bn: `${activePhase.targetSpeedSecs} সেকেন্ডের ভেতর সুন্দর হলে Pass, নইলে Miss চাপুন।`,
                },
              ]}
            />
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bangla">
              <strong className="text-[#15803D]">
                First day / brand new to M1?
              </strong>{" "}
              Just try 1 quick sketch (or tick <em>Step 1 Done</em> and jump to
              Step 2 below).{" "}
              <span className="text-[#52525B]">
                (আজ প্রথম দিন হলে ভয় পাবেন না — একবার চেষ্টা করেই নিচে Step 2-তে
                স্ট্রোক দেখে শেখা শুরু করুন!)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dueCards.slice(0, 4).map((card) => {
                const baseSpec = BASE_MAPS_7.find(
                  (m) => m.code === card.templateCode
                );
                const ovSpec = MODULAR_OVERLAYS_6.find(
                  (o) => o.code === card.templateCode
                );
                const lag =
                  CEPEDA_LEITNER_SLOTS[
                    Math.max(0, Math.min(4, card.leitnerSlot - 1))
                  ];
                const nextLag =
                  CEPEDA_LEITNER_SLOTS[Math.min(4, card.leitnerSlot)];

                return (
                  <div
                    key={card.id}
                    className="p-3.5 bg-[#FBFBF8] border-2 border-[#111111] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-mono text-xs font-bold">
                        {card.templateCode} · Box {card.leitnerSlot}/5 (Every{" "}
                        {lag}d)
                      </span>
                      <span className="text-[11px] font-mono text-[#52525B]">
                        Best:{" "}
                        {card.bestTimeSecs !== null
                          ? `${card.bestTimeSecs}s`
                          : "—"}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-[#111111] font-bangla">
                      {baseSpec?.nameEn ?? ovSpec?.nameEn}
                      <span className="block text-xs font-normal text-[#52525B]">
                        {baseSpec?.nameBn ?? ovSpec?.nameBn}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyCardCode === card.templateCode}
                        onClick={() => void handleCardWarmupDecision(card, true)}
                        className="btn-emerald-flat px-3 py-1.5 text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          Pass → Box {Math.min(5, card.leitnerSlot + 1)} (+
                          {nextLag}d)
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={busyCardCode === card.templateCode}
                        onClick={() => void handleCardWarmupDecision(card, false)}
                        className="btn-outline-ink px-3 py-1.5 text-xs text-[#B91C1C] border-[#DC2626]"
                      >
                        Miss → Box 1 (+2d)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* STEP 2 (MIN 2:00–10:00) — TARGET PRACTICE + REFERENCE VIEWER */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
          <div>
            <span className="badge-emerald text-[10px] font-mono px-2 py-0.5">
              STEP 2 • MIN 02:00–10:00 • PRACTICE TODAY&apos;S MAP
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? `${targetSpec.code}: ${targetSpec.nameEn} (${dailyLog.targetDrawsCount}/${activePhase.drawsPerDay} draws today)`
                : `${targetSpec.code}: ${targetSpec.nameBn} (আজ ${dailyLog.targetDrawsCount}/${activePhase.drawsPerDay} বার আঁকা হয়েছে)`}
            </h2>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-[#111111] bg-[#ECFDF3] text-xs font-mono font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.block2Done}
              onChange={(e) =>
                onPatchDailyLog({ block2Done: e.target.checked })
              }
              className="w-4 h-4 accent-[#16A34A]"
            />
            <span>Step 2 Done ✓</span>
          </label>
        </div>

        {/* Clear Step 2 Points (EN + বাংলা) */}
        <StepPointList
          title="STEP 2 CHECKLIST — FOLLOW IN ORDER (ক্রমানুসারে করুন)"
          items={[
            {
              en: `Today's target (${scheduledTarget.mapCode}${
                scheduledTarget.overlayCode
                  ? ` + ${scheduledTarget.overlayCode}`
                  : ""
              }) is auto-selected by your schedule — no need to pick a map yourself.`,
              bn: `আপনার ৩০০ দিনের রুটিন অনুযায়ী আজকের ম্যাপ (${scheduledTarget.mapCode}) অটো-নির্বাচিত হয়েছে — নিজে বাছতে হবে না।`,
            },
            {
              en: "Click Time 1 Map above, then draw Strokes 1–4 cleanly on blank white paper.",
              bn: "ওপরের Time 1 Map স্টপওয়াচ চালু করে নিচের স্ট্রোক ১–৪ অনুসরণ করে সাদা কাগজে আঁকুন।",
            },
            {
              en: "Follow the Clear Check Sheet rule bar below to know whether to check this turn or self-check first.",
              bn: "নিচের নীল/হলুদ নির্দেশনা অনুযায়ী এবার স্বচ্ছ শিট মেলাবেন নাকি নিজে ৫ সেকেন্ড যাচাই করবেন তা দেখুন।",
            },
            {
              en: "Repeat any tricky bend 5 times cleanly, then click Save Draw to log your seconds.",
              bn: "কঠিন বাঁকটি আলাদাভাবে ৫ বার অনুশীলন করে নিচে Save Draw বাটনে সেভ করুন।",
            },
          ]}
        />

        {/* Dynamic Auto-Scheduled Target Card + Optional Override Drawer */}
        <div className="p-3.5 bg-[#ECFDF3] border-2 border-[#111111] space-y-2.5 text-xs font-bangla">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-mono text-[10px] font-bold">
                  <Calendar className="w-3 h-3" />
                  AUTO-SCHEDULED TODAY
                </span>
                <span className="px-2 py-0.5 bg-white border border-[#111111] font-mono text-[10px] font-bold text-[#111111]">
                  {scheduledTarget.scheduleBadge}
                </span>
                {(dailyLog.targetMapCode !== scheduledTarget.mapCode ||
                  dailyLog.targetOverlayCode !==
                    scheduledTarget.overlayCode) && (
                  <span className="px-2 py-0.5 bg-[#FACC15] border border-[#111111] font-mono text-[10px] font-bold text-[#111111]">
                    MANUAL OVERRIDE: {dailyLog.targetMapCode}
                    {dailyLog.targetOverlayCode
                      ? `+${dailyLog.targetOverlayCode}`
                      : ""}
                  </span>
                )}
              </div>

              <div className="text-sm sm:text-base font-extrabold text-[#111111]">
                {targetSpec.code}: {targetSpec.nameEn}
                {targetOverlaySpec ? ` + ${targetOverlaySpec.code}` : ""}
                <span className="block text-xs font-semibold text-[#15803D]">
                  {targetSpec.nameBn}
                  {targetOverlaySpec ? ` + ${targetOverlaySpec.nameBn}` : ""}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {(dailyLog.targetMapCode !== scheduledTarget.mapCode ||
                dailyLog.targetOverlayCode !==
                  scheduledTarget.overlayCode) && (
                <button
                  type="button"
                  onClick={() =>
                    onPatchDailyLog({
                      targetMapCode: scheduledTarget.mapCode,
                      targetOverlayCode: scheduledTarget.overlayCode,
                    })
                  }
                  className="btn-emerald-flat px-2.5 py-1 text-[11px]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Auto ({scheduledTarget.mapCode})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowManualPicker((v) => !v)}
                className="btn-outline-ink px-2.5 py-1 text-[11px] bg-white"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>
                  {showManualPicker ? "Hide Switcher" : "Switch Map (Optional)"}
                </span>
              </button>
            </div>
          </div>

          <ul className="space-y-1 text-[#111111] border-t border-[#16A34A]/30 pt-2">
            <li>
              <strong>• Why today?</strong> {scheduledTarget.reasonEn}{" "}
              <span className="text-[#52525B]">({scheduledTarget.reasonBn})</span>
            </li>
            {scheduledTarget.nextScheduledEn && (
              <li className="text-[#52525B]">
                <strong>• Next on schedule:</strong>{" "}
                {scheduledTarget.nextScheduledEn}{" "}
                {scheduledTarget.nextScheduledBn && (
                  <span>({scheduledTarget.nextScheduledBn})</span>
                )}
              </li>
            )}
          </ul>

          {showManualPicker && (
            <div className="pt-2.5 border-t border-[#111111] space-y-2">
              <div className="text-[10px] font-mono font-bold text-[#52525B]">
                OPTIONAL MANUAL OVERRIDE (ONLY IF YOU WANT A DIFFERENT MAP TODAY):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BASE_MAPS_7.map((m) => (
                  <button
                    key={m.code}
                    type="button"
                    onClick={() => onPatchDailyLog({ targetMapCode: m.code })}
                    className={`px-2.5 py-1 text-xs font-bold border-2 cursor-pointer transition-colors ${
                      dailyLog.targetMapCode === m.code
                        ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                        : "bg-white text-[#111111] border-[#111111] hover:bg-[#FFFDF0]"
                    }`}
                  >
                    <span className="font-mono">{m.code}</span>{" "}
                    <span className="font-bangla font-semibold">
                      {isEn
                        ? m.nameEn.split("(")[0].trim()
                        : m.nameBn.split("(")[0].trim()}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[10px] font-mono font-bold text-[#52525B]">
                  EXTRA TOPIC LAYER (MONTHS 7+):
                </span>
                <select
                  aria-label="Optional extra topic layer (Months 7+)"
                  value={dailyLog.targetOverlayCode ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({
                      targetOverlayCode: (e.target.value ||
                        null) as OverlayCode | null,
                    })
                  }
                  className="px-2.5 py-1 text-xs font-mono font-bold border-2 border-[#111111] bg-white"
                >
                  <option value="">
                    None — Base Map Only (Months 1–6 Default)
                  </option>
                  {MODULAR_OVERLAYS_6.map((o) => (
                    <option key={o.code} value={o.code}>
                      + {o.code}: {o.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* 1-Line Phase Rule + Live Clear Check Sheet Indicator */}
        <div
          className={`p-3 border-2 text-xs font-bangla space-y-1 ${
            krDecision.checkRecommended
              ? "bg-[#EFF6FF] border-[#2563EB] text-[#1E3A8A]"
              : "bg-[#FFFBEB] border-[#D97706] text-[#78350F]"
          }`}
        >
          <div className="font-bold">{krDecision.ruleLabelEn}</div>
          <div>{krDecision.ruleLabelBn}</div>
          <div className="text-[11px] font-mono pt-0.5 text-[#111111]">
            Paper Rule: {activePhase.scaffoldRuleEn} · {activePhase.scaffoldRuleBn}
          </div>
        </div>

        {/* Reference Map Toggle + Stroke Coach */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowReferenceMap((v) => !v)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            {showReferenceMap ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            <span>
              {showReferenceMap
                ? "Hide Reference Image"
                : `Show ${targetSpec.code} Reference Map`}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              void copyText(
                "strokeCoach",
                buildMapStrokeCoachPrompt({
                  mapCode: dailyLog.targetMapCode,
                  overlayCode: dailyLog.targetOverlayCode,
                  phaseNumber: dailyLog.activePhaseNumber,
                  labelLanguage: userProgress.preferredLabelLanguage,
                })
              )
            }
            className="btn-outline-ink px-3 py-1.5 text-xs"
          >
            {copiedKey === "strokeCoach" ? (
              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>Copy /bcs-map-stroke-coach</span>
          </button>
        </div>

        {showReferenceMap && (
          <MapReferenceViewer
            key={dailyLog.targetMapCode}
            mapCode={dailyLog.targetMapCode}
            overlayCode={dailyLog.targetOverlayCode}
            labelLanguage={userProgress.preferredLabelLanguage}
            onChangeLabelLanguage={(l) =>
              void onPatchUserProgress({ preferredLabelLanguage: l })
            }
            compact
          />
        )}

        {/* Locked Stroke Order (EN + সহজ বাংলা Together) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-bangla">
          {targetSpec.lockedStrokes.map((st) => (
            <div
              key={st.strokeNumber}
              className="p-2.5 bg-[#FBFBF8] border border-[#111111] space-y-1"
            >
              <span className="font-mono text-[10px] font-extrabold text-[#15803D]">
                STROKE {st.strokeNumber} ({st.secondsBudget}s)
              </span>
              <p className="text-[#111111] font-semibold">{st.instructionEn}</p>
              <p className="text-[#52525B]">{st.instructionBn}</p>
            </div>
          ))}
          {targetOverlaySpec && (
            <div className="md:col-span-2 p-2.5 bg-[#EFF6FF] border border-[#2563EB] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8]">
                EXTRA TOPIC LAYER {targetOverlaySpec.code} ({targetOverlaySpec.targetOverlaySecs}s)
              </span>
              <ul className="list-disc pl-4 mt-1 text-[#111111]">
                {targetOverlaySpec.drawStepsEn.map((step, i) => (
                  <li key={i}>
                    {step}{" "}
                    <span className="text-[#52525B]">
                      ({targetOverlaySpec.drawStepsBn[i] ?? ""})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Simple 1-Row Draw Logger */}
        <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="font-mono font-bold text-[11px]">
              TIME (SECS):
              <input
                type="number"
                min={5}
                max={300}
                value={swSeconds > 0 ? swSeconds : manualDurationSecs}
                onChange={(e) =>
                  setManualDurationSecs(
                    Math.max(5, Number(e.target.value) || 30)
                  )
                }
                className="ml-1.5 w-16 px-2 py-1 border border-[#111111] bg-white font-mono"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 font-mono text-[11px] cursor-pointer">
              <input
                type="checkbox"
                checked={passedAccuracyToggle}
                onChange={(e) => setPassedAccuracyToggle(e.target.checked)}
                className="accent-[#16A34A]"
              />
              <span>Shape Clean ✓</span>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-bangla cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.bendDrillRepeated5x}
                onChange={(e) =>
                  onPatchDailyLog({ bendDrillRepeated5x: e.target.checked })
                }
                className="accent-[#16A34A]"
              />
              <span>Repeated hard bend 5×</span>
            </label>
          </div>

          <button
            type="button"
            disabled={savingAttempt}
            onClick={() => void handleLogTargetDraw(krDecision.checkRecommended)}
            className="btn-primary px-4 py-1.5 text-xs"
          >
            {savingAttempt ? (
              <AlMuflihSpinner size="xs" invert />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>
              Save Draw (
              {swSeconds > 0 ? `${swSeconds}s` : `${manualDurationSecs}s`})
            </span>
          </button>
        </div>
      </section>

      {/* STEP 3 (MIN 10:00–13:00) — 3-MAP SPEED SPRINT */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
          <div>
            <span className="badge-black text-[10px] font-mono px-2 py-0.5">
              STEP 3 • MIN 10:00–13:00 • 3-MAP SPEED SPRINT
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? `Draw 3 Fast Rounds Back-to-Back (<= ${activePhase.targetSpeedSecs}s each, No Eraser)`
                : `রাবার ছাড়া পরপর ৩ রাউন্ড দ্রুত আঁকুন (প্রতিটি <= ${activePhase.targetSpeedSecs} সেকেন্ড)`}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShuffleGauntlet}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle Rounds</span>
            </button>
            <label className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-[#111111] bg-[#ECFDF3] text-xs font-mono font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.block3Done}
                onChange={(e) =>
                  onPatchDailyLog({ block3Done: e.target.checked })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>Step 3 Done ✓</span>
            </label>
          </div>
        </div>

        <StepPointList
          title="WHY 3 NO-ERASER ROUNDS? (রাবার ছাড়া ৩ রাউন্ড কেন)"
          items={[
            {
              en: "In the exam hall you only get 1 fast pen stroke — ban pencils & erasers here.",
              bn: "পরীক্ষার হলে মোছার সময় পাবেন না — তাই সরাসরি বলপেন দিয়ে আঁকুন।",
            },
            {
              en: "Start Time 1 Map, sketch Round 1 -> click Log Round 1 (repeat for Round 2 & 3).",
              bn: "প্রতিটি রাউন্ড এঁকেই নিচের Log Round 1 / 2 / 3 বাটনে সেভ করুন।",
            },
          ]}
        />
        {unlockedBaseCodes.length < 3 && (
          <div className="p-2.5 bg-[#FFFBEB] border border-[#D97706] text-xs font-bangla text-[#92400E] font-semibold">
            ℹ️ Active maps so far: {unlockedBaseCodes.join(", ")} (
            {unlockedBaseCodes.length}/7) — rounds repeat your active map(s)
            without throwing locked maps at you.{" "}
            <span className="font-normal text-[#52525B]">
              (এখন {unlockedBaseCodes.length}টি ম্যাপ চালু আছে, তাই লক করা
              ম্যাপ না দিয়ে চালু ম্যাপই বারবার দেওয়া হয়েছে)।
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {gauntletList.map((code, idx) => {
            const spec = BASE_MAPS_7.find((m) => m.code === code);
            const savedSecs = loggedRounds[idx];
            return (
              <div
                key={`${code}-${idx}`}
                className="p-3.5 bg-[#FBFBF8] border-2 border-[#111111] flex flex-col justify-between gap-2.5"
              >
                <div>
                  <span className="font-mono text-[10px] font-bold text-[#15803D]">
                    ROUND {idx + 1} • {code}
                  </span>
                  <div className="text-sm font-extrabold text-[#111111] mt-0.5 font-bangla">
                    {isEn ? spec?.nameEn : spec?.nameBn}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyCardCode === code}
                  onClick={() => void handleLogGauntletDraw(code, idx)}
                  className={`px-3 py-1.5 text-xs justify-center ${
                    savedSecs !== undefined
                      ? "btn-emerald-flat"
                      : "btn-outline-ink"
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>
                    {savedSecs !== undefined
                      ? `Round ${idx + 1} Saved (${savedSecs}s) ✓`
                      : `Log Round ${idx + 1} (${
                          swSeconds > 0
                            ? `${swSeconds}s`
                            : `${activePhase.targetSpeedSecs}s`
                        })`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* STEP 4 (MIN 13:00–15:00) — GEMINI NEON PRO PHOTO AUDIT + 1-LINE FIX */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
          <div>
            <span className="badge-emerald text-[10px] font-mono px-2 py-0.5">
              STEP 4 • MIN 13:00–15:00 • PHOTO AUDIT &amp; 1-LINE FIX
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? "Check Sketch Photo With Gemini Neon Pro & Log Tomorrow's Fix"
                : "খাতার ছবি Gemini Neon Pro-তে চেক করান ও আগামীকালের ১ লাইন লিখুন"}
            </h2>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-[#111111] bg-[#ECFDF3] text-xs font-mono font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.block4Done}
              onChange={(e) =>
                onPatchDailyLog({ block4Done: e.target.checked })
              }
              className="w-4 h-4 accent-[#16A34A]"
            />
            <span>Step 4 Done ✓</span>
          </label>
        </div>

        {/* Blue Gemini 4 Neon Pro Box */}
        <div className="p-4 bg-[#EFF6FF] border-2 border-[#2563EB] space-y-3 text-xs font-bangla">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] font-extrabold text-[#1D4ED8] uppercase inline-flex items-center gap-1 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                🤖 GEMINI NEON PRO PHOTO CHECK (COPY → PHOTO → PASTE BACK)
              </div>
              <StepPointList
                variant="blue"
                items={[
                  {
                    en: "Take a photo of your pen sketch & click Copy /bcs-map-photo-auditor.",
                    bn: "আপনার আঁকা ম্যাপের ছবি তুলুন এবং Copy /bcs-map-photo-auditor চাপুন।",
                  },
                  {
                    en: "Upload the photo + paste the prompt into Gemini Neon Pro.",
                    bn: "Gemini Neon Pro-তে ছবিটি আপলোড করে কপি করা প্রম্পটটি পেস্ট করুন।",
                  },
                  {
                    en: "Paste Neon Pro's reply (with ---AL-MUFLIH-MAP-AUDIT---) below & click Save Score.",
                    bn: "Neon Pro-এর উত্তর নিচের বক্সে পেস্ট করে Save Score & Shift Box চাপুন।",
                  },
                ]}
              />
            </div>

            <button
              type="button"
              onClick={() =>
                void copyText(
                  "photoAuditor",
                  buildMapPhotoAuditorPrompt({
                    mapCode: dailyLog.targetMapCode,
                    overlayCode: dailyLog.targetOverlayCode,
                    phaseNumber: dailyLog.activePhaseNumber,
                    durationSecs:
                      swSeconds > 0 ? swSeconds : manualDurationSecs,
                    labelLanguage: userProgress.preferredLabelLanguage,
                  })
                )
              }
              className="btn-secondary px-3 py-1.5 text-xs shrink-0"
            >
              {copiedKey === "photoAuditor" ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copy /bcs-map-photo-auditor</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <textarea
              rows={3}
              value={neonPaste}
              onChange={(e) => setNeonPaste(e.target.value)}
              placeholder="Gemini Neon Pro-এর উত্তর (---AL-MUFLIH-MAP-AUDIT--- সহ) এখানে পেস্ট করুন..."
              className="input-minimal text-xs font-mono flex-1 bg-white"
            />
            <button
              type="button"
              disabled={savingAttempt}
              onClick={() => void handleImportNeonAudit()}
              className="btn-primary px-4 py-2 text-xs shrink-0 self-start sm:self-stretch"
            >
              {savingAttempt ? "Saving..." : "Save Score & Shift Box ✓"}
            </button>
          </div>

          {neonMsg && <p className="font-bold text-[#15803D]">{neonMsg}</p>}
          {neonErr && <p className="font-bold text-[#B91C1C]">{neonErr}</p>}

          {parsedAudit && (
            <div className="p-3 bg-white border border-[#2563EB] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold">
                <span>
                  {parsedAudit.mapCode} · {parsedAudit.durationSecs}s · SCORE:{" "}
                  <strong className="text-[#15803D]">
                    {parsedAudit.totalScore12}/12
                  </strong>{" "}
                  (Prop {parsedAudit.proportionScore4}/4 · Fact{" "}
                  {parsedAudit.factualScore4}/4 · Pres{" "}
                  {parsedAudit.presentationScore4}/4)
                </span>
                <span
                  className={
                    parsedAudit.recommendedAction === "advance"
                      ? "text-[#15803D]"
                      : "text-[#B91C1C]"
                  }
                >
                  {parsedAudit.recommendedAction === "advance"
                    ? "ADVANCE CEPEDA SLOT"
                    : "RESET SLOT 1 (+2D)"}
                </span>
              </div>
              {parsedAudit.praiseBn && (
                <p className="text-[#15803D] font-semibold">
                  ✓ {parsedAudit.praiseBn}
                </p>
              )}
              {parsedAudit.tverskyWarnings.length > 0 && (
                <div className="text-[#B45309]">
                  <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                  <strong>Check:</strong>{" "}
                  {parsedAudit.tverskyWarnings.join(" · ")}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Manual 1-Line Note */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-bangla">
          <div>
            <label className="block font-mono font-bold text-[10px] text-[#52525B] mb-1">
              TODAY&apos;S 1-LINE LOG (আজকের ১ লাইনের নোট)
            </label>
            <input
              type="text"
              value={errorDraft}
              onChange={(e) => setErrorDraft(e.target.value)}
              onBlur={() =>
                onPatchDailyLog({ oneLineErrorLog: errorDraft.trim() || null })
              }
              placeholder="e.g., M1: 31s — Chattogram coast slightly steep; slant 20° SE"
              className="input-minimal text-xs"
            />
          </div>

          <div>
            <label className="block font-mono font-bold text-[10px] text-[#52525B] mb-1">
              TOMORROW&apos;S 2-SEC BEND FIX (আগামীকালের ৫× বাঁক অনুশীলন)
            </label>
            <input
              type="text"
              value={fixDraft}
              onChange={(e) => setFixDraft(e.target.value)}
              onBlur={() =>
                onPatchDailyLog({ tomorrowFixNote: fixDraft.trim() || null })
              }
              placeholder="e.g., Repeat Tripura Notch -> Chattogram 20° slant 5×"
              className="input-minimal text-xs"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
