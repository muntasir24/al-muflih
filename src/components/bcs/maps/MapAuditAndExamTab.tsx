"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ShieldCheck,
  Shuffle,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  CADRE_6_MAP_AUDIT,
  COLD_BCS_PROMPT_BANK,
  EXAM_TIME_ECONOMICS,
  MAP_PHASES,
} from "@/lib/bcs/maps-catalog";
import {
  buildMapPhotoAuditorPrompt,
  buildMapPromptSimulatorPrompt,
} from "@/lib/bcs/maps-prompts";
import type {
  MapAttemptDTO,
  MapCardDTO,
  MapStatsDTO,
  MapUserProgressDTO,
} from "@/lib/bcs/maps-types";

interface MapAuditAndExamTabProps {
  todayLogical: string;
  activePhaseNumber: number;
  userProgress: MapUserProgressDTO;
  baseCards: MapCardDTO[];
  recentAttempts: MapAttemptDTO[];
  stats: MapStatsDTO;
  onPatchUserProgress: (patch: Partial<MapUserProgressDTO>) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function MapAuditAndExamTab({
  todayLogical,
  activePhaseNumber,
  userProgress,
  baseCards,
  recentAttempts,
  stats,
  onPatchUserProgress,
  onRefresh,
}: MapAuditAndExamTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [promptIdx, setPromptIdx] = useState(0);
  const [revealVerdict, setRevealVerdict] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [simSecs, setSimSecs] = useState(25);
  const [loggingSim, setLoggingSim] = useState(false);

  const activePrompt =
    COLD_BCS_PROMPT_BANK[promptIdx % COLD_BCS_PROMPT_BANK.length];

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2000);
    } catch {
      // ignore
    }
  }

  async function toggleAuditFix(id: string) {
    const next = {
      ...userProgress.cadreAuditFixesReviewed,
      [id]: !userProgress.cadreAuditFixesReviewed[id],
    };
    await onPatchUserProgress({ cadreAuditFixesReviewed: next });
  }

  async function togglePhaseGrad(phaseNum: number) {
    const key = `phase_${phaseNum}`;
    const next = {
      ...userProgress.phaseGraduationsPassed,
      [key]: !userProgress.phaseGraduationsPassed[key],
    };
    await onPatchUserProgress({ phaseGraduationsPassed: next });
  }

  async function logColdPromptDrill() {
    if (!activePrompt.recommendedBase) return;
    setLoggingSim(true);
    try {
      const res = await fetch("/api/bcs/maps/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: todayLogical,
          templateCode: activePrompt.recommendedBase,
          overlayCode: activePrompt.recommendedOverlay,
          attemptKind: "exam_prompt_sim",
          phaseNumber: activePhaseNumber,
          durationSecs: simSecs,
          targetCeilingSecs: 30,
          passedSpeed: simSecs <= 30,
          passedAccuracy: true,
          krChecked: true,
          scaffoldUsed: "cold_prompt",
          promptTitle: activePrompt.promptEn,
          source: "manual",
          updateCardSlot: false,
        }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setLoggingSim(false);
    }
  }

  const unlockedCodes = baseCards
    .filter((c) => c.unlocked)
    .map((c) => c.templateCode);

  return (
    <div className="space-y-6">
      {/* 1. 6 Common Cadre Reference Mistakes to Fix First */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
          <div>
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
              CHECK BEFORE DAY 1 • {stats.cadreAuditReviewedCount}/6 REVIEWED
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? "6 Common Reference Map Mistakes to Fix Before Practicing"
                : "প্র্যাকটিস শুরুর আগে যে ৬টি ভুল অবশ্যই ঠিক করে নেবেন"}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bangla">
          {CADRE_6_MAP_AUDIT.map((item) => {
            const checked = Boolean(
              userProgress.cadreAuditFixesReviewed[item.id]
            );
            return (
              <div
                key={item.id}
                className={`p-4 border-2 space-y-2 ${
                  checked
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : "bg-[#FBFBF8] border-[#111111]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-extrabold text-[#111111]">
                      {item.imageLabel}
                    </span>
                    <span className="ml-2 px-1.5 py-0.5 bg-[#111111] text-[#4ADE80] font-mono text-[10px] font-bold">
                      → {item.upgradesTo}
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => void toggleAuditFix(item.id)}
                      className="w-4 h-4 accent-[#16A34A]"
                    />
                    <span>Got It ✓</span>
                  </label>
                </div>

                <div className="p-2 bg-[#FEF2F2] border border-[#DC2626] text-[#7F1D1D]">
                  <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                  <strong>Fix This:</strong>{" "}
                  {isEn ? item.errorsToFixEn : item.errorsToFixBn}
                </div>

                <div className="p-2 bg-white border border-[#111111] text-[#111111]">
                  <strong>30s Upgrade:</strong>{" "}
                  {isEn ? item.upgrade30sEn : item.upgrade30sBn}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Time Saved vs Grids */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla">
            {isEn
              ? "Why 30-Sec Freehand Maps Save 1.5 to 2 Full Questions Per Exam"
              : "কেন ৩০-সেকেন্ড ফ্রিহ্যান্ড ম্যাপে ১.৫ থেকে ২টি প্রশ্ন বেশি লেখা যায়"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-3 bg-[#ECFDF3] border border-[#16A34A]">
            <div className="text-[10px] text-[#15803D]">
              30-SEC FREEHAND (6 BA MAPS)
            </div>
            <div className="text-2xl font-extrabold text-[#15803D]">3.0 min</div>
            <div className="text-[11px] text-[#111111]">
              Only 1.25% of 4-hr paper
            </div>
          </div>
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]">
            <div className="text-[10px] text-[#B91C1C]">
              3-MIN GRID (6 BA MAPS)
            </div>
            <div className="text-2xl font-extrabold text-[#B91C1C]">
              18.0 min
            </div>
            <div className="text-[11px] text-[#111111]">
              1.5 full 10-mark Qs lost!
            </div>
          </div>
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]">
            <div className="text-[10px] text-[#B91C1C]">
              3-MIN GRID (5 IA MAPS)
            </div>
            <div className="text-2xl font-extrabold text-[#B91C1C]">
              15.0 min
            </div>
            <div className="text-[11px] text-[#111111]">
              2.0 full 4-mark notes lost!
            </div>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          {EXAM_TIME_ECONOMICS.map((row) => (
            <div
              key={row.labelEn}
              className="p-3 bg-[#FBFBF8] border border-[#111111] space-y-1.5"
            >
              <div className="flex justify-between font-bold font-bangla">
                <span>{isEn ? row.labelEn : row.labelBn}</span>
                <span className="font-mono text-[#52525B]">
                  {row.budgetDescEn}
                </span>
              </div>
              <div className="space-y-1 font-mono text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="w-28 text-[#15803D] font-bold">
                    30s Freehand ({row.freehandPct}%)
                  </span>
                  <div className="flex-1 h-3 bg-white border border-[#111111]">
                    <div
                      className="h-full bg-[#16A34A]"
                      style={{ width: `${row.freehandPct}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-28 text-[#B91C1C] font-bold">
                    3m Grid ({row.gridPct}%)
                  </span>
                  <div className="flex-1 h-3 bg-white border border-[#111111]">
                    <div
                      className="h-full bg-[#DC2626]"
                      style={{ width: `${row.gridPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Cold BCS Prompt Drill */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
          <div>
            <span className="badge-black text-[10px] font-mono px-2 py-0.5">
              3-SECOND MAP DECISION DRILL (M1–M7)
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? "Read a Real BCS Question → Pick Map in 3s (or Skip!) → Draw <=30s"
                : "বাস্তব বিসিএস প্রশ্ন দেখে ৩ সেকেন্ডে সিদ্ধান্ত নিন: কোন ম্যাপ আঁকবেন নাকি বাদ দেবেন?"}
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setPromptIdx((i) => (i + 1) % COLD_BCS_PROMPT_BANK.length);
                setRevealVerdict(false);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Next Question</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void copyText(
                  "promptSim",
                  buildMapPromptSimulatorPrompt({
                    unlockedCodes,
                    labelLanguage: userProgress.preferredLabelLanguage,
                  })
                )
              }
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              {copiedKey === "promptSim" ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copy /bcs-map-prompt-simulator</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-[#FFFDF0] border-2 border-[#111111] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold">
            <span>
              {activePrompt.paper} · {activePrompt.marks} MARKS ·{" "}
              {activePrompt.timeBudgetLabel}
            </span>
            <button
              type="button"
              onClick={() => setRevealVerdict((r) => !r)}
              className="px-2.5 py-1 bg-[#111111] text-white cursor-pointer"
            >
              {revealVerdict ? "Hide Answer" : "Reveal Best Map & Sentence"}
            </button>
          </div>
          <p className="text-sm sm:text-base font-extrabold text-[#111111] font-bangla">
            {isEn ? activePrompt.promptEn : activePrompt.promptBn}
          </p>

          {revealVerdict && (
            <div className="p-3 bg-white border border-[#16A34A] text-xs font-bangla space-y-2">
              <div className="font-bold text-[#15803D]">
                {activePrompt.shouldDrawMap
                  ? `✓ DRAW: ${activePrompt.recommendedBase}${
                      activePrompt.recommendedOverlay
                        ? ` + ${activePrompt.recommendedOverlay}`
                        : ""
                    }`
                  : "✕ SKIP MAP — Non-Geographic 4-Mark Short Note!"}
              </div>
              <p className="text-[#111111]">
                {isEn
                  ? activePrompt.returnOnTimeNoteEn
                  : activePrompt.returnOnTimeNoteBn}
              </p>
              <p className="text-[#52525B]">
                <strong>Link Sentence:</strong>{" "}
                {isEn
                  ? activePrompt.modelProseAnchorEn
                  : activePrompt.modelProseAnchorBn}
              </p>
              {activePrompt.shouldDrawMap && activePrompt.recommendedBase && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={simSecs}
                    onChange={(e) =>
                      setSimSecs(Math.max(5, Number(e.target.value) || 25))
                    }
                    className="w-16 px-2 py-1 border border-[#111111] font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={loggingSim}
                    onClick={() => void logColdPromptDrill()}
                    className="btn-emerald-flat px-3 py-1 text-xs"
                  >
                    {loggingSim ? "Saving..." : `Log Sim (${simSecs}s)`}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        "simPhoto",
                        buildMapPhotoAuditorPrompt({
                          mapCode: activePrompt.recommendedBase!,
                          overlayCode: activePrompt.recommendedOverlay,
                          phaseNumber: activePhaseNumber,
                          durationSecs: simSecs,
                          labelLanguage: userProgress.preferredLabelLanguage,
                          promptTitle: activePrompt.promptEn,
                        })
                      )
                    }
                    className="btn-outline-ink px-3 py-1 text-xs"
                  >
                    {copiedKey === "simPhoto" ? (
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copy /bcs-map-photo-auditor</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 4. 5-Phase Graduation Checkboxes */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla">
            {isEn
              ? "5-Phase Graduation Checkpoints"
              : "৫টি ধাপের উত্তীর্ণ হওয়ার মাপকাঠি"}
          </h3>
        </div>

        <div className="space-y-2 text-xs font-bangla">
          {MAP_PHASES.map((p) => {
            const passed = Boolean(
              userProgress.phaseGraduationsPassed[`phase_${p.phaseNumber}`]
            );
            return (
              <label
                key={p.phaseNumber}
                className={`p-3 border-1.5 flex items-start gap-3 cursor-pointer ${
                  passed
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : "bg-[#FBFBF8] border-[#111111]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={passed}
                  onChange={() => void togglePhaseGrad(p.phaseNumber)}
                  className="mt-0.5 w-4 h-4 accent-[#16A34A]"
                />
                <div className="flex-1">
                  <div className="font-mono font-extrabold text-[#111111]">
                    PHASE {p.phaseNumber} ({p.monthsLabel} · {p.daysLabel}) ·
                    &lt;={p.targetSpeedSecs}S · {p.interleavePct}% MIXED
                  </div>
                  <p className="text-[#52525B] mt-0.5">
                    {isEn ? p.graduationBenchmarkEn : p.graduationBenchmarkBn}
                  </p>
                </div>
                {passed && (
                  <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                )}
              </label>
            );
          })}
        </div>
      </section>

      {/* 5. Recent Speed & Neon Audit Log */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#111111] font-mono">
            RECENT TIMED DRAWS &amp; NEON PRO AUDITS ({recentAttempts.length})
          </h3>
          {stats.avgDurationSecs !== null && (
            <span className="text-xs font-mono font-bold text-[#15803D]">
              AVG: {stats.avgDurationSecs}s
            </span>
          )}
        </div>

        {recentAttempts.length === 0 ? (
          <p className="text-xs text-[#52525B]">
            No timed map draws recorded yet. Log your first draw in Tab 01!
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {recentAttempts.map((a) => (
              <div
                key={a.id}
                className="p-2.5 bg-[#FBFBF8] border border-[#111111] text-xs flex flex-wrap items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-mono font-bold text-[#111111]">
                    {a.logDate} · {a.templateCode}
                    {a.overlayCode ? `+${a.overlayCode}` : ""} ·{" "}
                    <span
                      className={
                        a.passedSpeed ? "text-[#15803D]" : "text-[#B91C1C]"
                      }
                    >
                      {a.durationSecs}s / {a.targetCeilingSecs}s
                    </span>
                    {a.totalScore12 !== null && (
                      <span className="ml-2 text-[#1D4ED8]">
                        · Neon {a.totalScore12}/12
                      </span>
                    )}
                  </div>
                  {a.oneLineErrorLog && (
                    <div className="text-[#52525B] font-bangla">
                      {a.oneLineErrorLog}
                    </div>
                  )}
                </div>

                <span
                  className={`px-2 py-0.5 font-mono text-[10px] font-bold border ${
                    a.passedSpeed && a.passedAccuracy
                      ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                      : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
                  }`}
                >
                  {a.passedSpeed && a.passedAccuracy ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 inline mr-1" />
                      PASS
                    </>
                  ) : (
                    "DRIFT / SLOW"
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
