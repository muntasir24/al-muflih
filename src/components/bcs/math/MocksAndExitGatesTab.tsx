"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  computeBpscNetMcqScore,
  evaluateMathExitGate,
} from "@/lib/bcs/math-curriculum";
import {
  MATH_EXIT_GATES,
  type MathCampaignInfo,
  type MathMockKind,
  type MathMockLogDTO,
  type MathStatsDTO,
} from "@/lib/bcs/math-types";

interface MocksAndExitGatesTabProps {
  todayLogical: string;
  campaign: MathCampaignInfo;
  mocks: MathMockLogDTO[];
  stats: MathStatsDTO;
  onRefresh: () => Promise<void>;
}

const MOCK_KIND_LABELS: Record<MathMockKind, string> = {
  day1_diagnostic: "Day 1 • 50th BCS Preli Cold Diagnostic (35m)",
  phase1_gate: "Week 8 • Phase 1 Exit Gate (NCTB 6–8 + Core MA)",
  month3_checkpoint: "Week 15 • Month 3 Timed 35-Mark Preli Checkpoint",
  phase2_gate: "Week 26 • Phase 2 Exit Gate (Preli + 60m Half Written)",
  phase3_gate: "Week 34 • Phase 3 Exit Gate (Full 3h Written Math + MA)",
  friday_preli_35: "Friday Timed 35-Mark Preli Math (20) + MA (15)",
  friday_written_half: "Friday 60-Min Half Written Math (5 Qs / 50m)",
  friday_written_full_3h: "Friday Full 3h Written Math (50) + MA (50)",
  written_ma_50: "1-Hour Written Mental Ability (50 MCQs, −0.50)",
};

export function MocksAndExitGatesTab({
  todayLogical,
  campaign,
  mocks,
  stats,
  onRefresh,
}: MocksAndExitGatesTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [mockDate, setMockDate] = useState(todayLogical);
  const [mockKind, setMockKind] = useState<MathMockKind>("day1_diagnostic");
  const [title, setTitle] = useState(
    "50th BCS Preli Math (20) + MA (15) Cold Baseline"
  );
  const [preliMathC, setPreliMathC] = useState("");
  const [preliMathW, setPreliMathW] = useState("");
  const [preliMathB, setPreliMathB] = useState("");
  const [preliMaC, setPreliMaC] = useState("");
  const [preliMaW, setPreliMaW] = useState("");
  const [preliMaB, setPreliMaB] = useState("");
  const [writtenMath50, setWrittenMath50] = useState("");
  const [writtenMaC, setWrittenMaC] = useState("");
  const [writtenMaW, setWrittenMaW] = useState("");
  const [durationMins, setDurationMins] = useState("45");
  const [calcHonored, setCalcHonored] = useState(true);
  const [blindGuesses, setBlindGuesses] = useState("0");
  const [reflection, setReflection] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  const livePreliNet =
    preliMathC !== "" || preliMaC !== ""
      ? computeBpscNetMcqScore(
          (Number(preliMathC) || 0) + (Number(preliMaC) || 0),
          (Number(preliMathW) || 0) + (Number(preliMaW) || 0)
        )
      : null;

  const liveWrittenMaNet =
    writtenMaC !== ""
      ? computeBpscNetMcqScore(Number(writtenMaC) || 0, Number(writtenMaW) || 0)
      : null;

  function prefillGate(gateId: MathMockKind, gateTitle: string) {
    setMockKind(gateId);
    setTitle(gateTitle);
    setDurationMins(
      gateId === "phase3_gate"
        ? "180"
        : gateId === "phase2_gate"
        ? "105"
        : "45"
    );
  }

  async function handleSaveMock(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/bcs/math/mocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mockDate,
          mockKind,
          title: title.trim() || MOCK_KIND_LABELS[mockKind],
          preliMathCorrect: preliMathC !== "" ? Number(preliMathC) : null,
          preliMathWrong: preliMathW !== "" ? Number(preliMathW) : null,
          preliMathBlank: preliMathB !== "" ? Number(preliMathB) : null,
          preliMaCorrect: preliMaC !== "" ? Number(preliMaC) : null,
          preliMaWrong: preliMaW !== "" ? Number(preliMaW) : null,
          preliMaBlank: preliMaB !== "" ? Number(preliMaB) : null,
          writtenMathScore50:
            writtenMath50 !== "" ? Number(writtenMath50) : null,
          writtenMaCorrect: writtenMaC !== "" ? Number(writtenMaC) : null,
          writtenMaWrong: writtenMaW !== "" ? Number(writtenMaW) : null,
          durationMins: durationMins !== "" ? Number(durationMins) : null,
          calculatorRuleHonored: calcHonored,
          blindGuessesCount: Number(blindGuesses) || 0,
          kcstReflection: reflection.trim() || null,
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Failed to save mock score.");
      }
      setPreliMathC("");
      setPreliMathW("");
      setPreliMathB("");
      setPreliMaC("");
      setPreliMaW("");
      setPreliMaB("");
      setWrittenMath50("");
      setWrittenMaC("");
      setWrittenMaW("");
      setBlindGuesses("0");
      setReflection("");
      setFeedback({
        ok: true,
        msg: "Logged simulation & updated your 53rd BCS Math/MA Scorecard!",
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : "Failed to save.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMock(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/bcs/math/mocks?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) await onRefresh();
    } finally {
      setDeletingId(null);
    }
  }

  const belowZeroFloor =
    stats.latestWrittenCombined100 !== null &&
    stats.latestWrittenCombined100 < 30;

  return (
    <div className="space-y-6">
      {/* 4 Top Outcome Meters */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-crisp p-4 bg-white">
          <div className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            CUMULATIVE BUDGET (9H/WK)
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.estimatedStudyHours}h{" "}
            <span className="text-sm text-[#52525B]">
              / {stats.targetTotalHours}h
            </span>
          </div>
          <div className="text-[11px] font-mono text-[#15803D] mt-1">
            {stats.fridaySessionsCompleted} Fri 3h ·{" "}
            {stats.writtenFiveMarkTotal} 5-mark Written
          </div>
        </div>

        <div className="card-crisp p-4 bg-white">
          <div className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            LATEST PRELI NET (−0.50 APPLIED)
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.latestPreliNet35 !== null ? stats.latestPreliNet35 : "—"}{" "}
            <span className="text-sm text-[#52525B]">/ 35</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            Peak Target: 27–31 / 35 (Math 16 + MA 13)
          </div>
        </div>

        <div
          className={`card-crisp p-4 ${
            belowZeroFloor ? "bg-[#FEF2F2]" : "bg-white"
          }`}
        >
          <div className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            LATEST WRITTEN COMBINED (008 + 009)
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.latestWrittenCombined100 !== null
              ? stats.latestWrittenCombined100
              : "—"}{" "}
            <span className="text-sm text-[#52525B]">/ 100</span>
          </div>
          <div
            className={`text-[11px] font-mono mt-1 ${
              belowZeroFloor ? "text-[#B91C1C] font-bold" : "text-[#15803D]"
            }`}
          >
            {belowZeroFloor
              ? "⚠ <30% BPSC ZERO-FLOOR DANGER (COUNTS AS 0!)"
              : "Cadre Safe Zone: 85–92 / 100 (≥30% floor cleared)"}
          </div>
        </div>

        <div className="card-crisp p-4 bg-white">
          <div className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            LADDER &amp; SPIRAL MASTERY
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.weeksCompletedCount}/43{" "}
            <span className="text-sm text-[#52525B]">wks</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            {stats.theoremsMasteredCount}/20 Theorems ·{" "}
            {stats.masteredErrorsCount} Purged 3×
          </div>
        </div>
      </section>

      {/* 5 Milestone Exit Gates Tracker */}
      <section className="card-featured p-5 bg-white space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
              5 EMPIRICAL EXIT GATES • WEAK BASELINE → 90/100 WRITTEN &amp;
              29/35 PRELI
            </span>
            <h2 className="text-lg font-extrabold text-[#111111] mt-1">
              {isEn
                ? "Stage Checkpoints (Do Not Advance Blindly — Verify Retention Under Clock)"
                : "৫টি ধাপ উত্তীর্ণ পরীক্ষা (ঘড়ি ধরে সক্ষমতা যাচাই করে পরবর্তী ধাপে যান)"}
            </h2>
          </div>
          <span className="text-xs font-mono font-bold text-[#52525B]">
            Current Campaign Week: Wk {campaign.currentWeekNumber}/43
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {MATH_EXIT_GATES.map((gate) => {
            const evaluation = evaluateMathExitGate(gate.id, mocks);
            const logged = evaluation.bestAttempt;
            const cardCls =
              evaluation.status === "passed"
                ? "bg-[#ECFDF3] border-[#16A34A]"
                : evaluation.status === "attempted_below_target"
                ? "bg-[#FFFBEB] border-[#D97706]"
                : "bg-[#FBFBF8] border-[#111111]";
            return (
              <div
                key={gate.id}
                className={`p-3.5 border-1.5 flex flex-col justify-between gap-2.5 ${cardCls}`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-mono font-extrabold bg-[#111111] text-white">
                      {gate.stageLabel.toUpperCase()}
                    </span>
                    {evaluation.status === "passed" && logged && (
                      <span className="text-[10px] font-mono font-bold text-[#15803D] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Passed {logged.mockDate}
                      </span>
                    )}
                    {evaluation.status === "attempted_below_target" && logged && (
                      <span className="text-[10px] font-mono font-bold text-[#B45309] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Retry Needed
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-extrabold text-[#111111] font-bangla">
                    {isEn ? gate.titleEn : gate.titleBn}
                  </div>
                  <p className="text-[11px] text-[#52525B] font-bangla">
                    {isEn ? gate.targetSummaryEn : gate.targetSummaryBn}
                  </p>
                  {evaluation.status === "attempted_below_target" && (
                    <p className="text-[10px] font-mono font-bold text-[#B45309]">
                      {isEn ? evaluation.reasonEn : evaluation.reasonBn}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E4E4DF]">
                  {logged ? (
                    <span
                      className={`text-[11px] font-mono font-bold ${
                        evaluation.status === "passed"
                          ? "text-[#15803D]"
                          : "text-[#B45309]"
                      }`}
                    >
                      {logged.preliNetScore35 !== null
                        ? `Preli Net: ${logged.preliNetScore35}/35`
                        : `Written: ${
                            (logged.writtenMathScore50 ?? 0) +
                            (logged.writtenMaNet50 ?? 0)
                          }/100`}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-[#71717A]">
                      Target Wk {gate.weekTarget}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => prefillGate(gate.id, gate.titleEn)}
                    className="px-2.5 py-1 text-[10px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
                  >
                    <Target className="w-3 h-3 inline mr-1 -mt-0.5" />
                    Pre-Fill Logger
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* -0.50 BPSC Expected-Value Guessing Law Reminder */}
      <section className="card-crisp p-4 bg-[#FFFDF0] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-bangla">
        <div className="space-y-1">
          <div className="font-mono font-extrabold text-[#111111] uppercase flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-[#16A34A]" />
            <span>
              MATHEMATICAL PROOF OF BPSC −0.50 NEGATIVE MARKING DISCIPLINE:
            </span>
          </div>
          <p className="text-[#52525B]">
            • <strong>0 Eliminated (4 options left, p=0.25):</strong> EV = −0.125
            marks/guess → <strong>STRICTLY LEAVE BLANK!</strong> ·{" "}
            <strong>1 Eliminated (3 options left, p=0.33):</strong> EV = 0.00
            (high variance) → <strong>LEAVE BLANK!</strong> ·{" "}
            <strong>2 Eliminated (50/50 choice, p=0.50):</strong> EV ={" "}
            <strong className="text-[#15803D]">
              +0.25 marks/guess (+2.50 net marks per 10 guesses) → ALWAYS TAKE
              THE SHOT!
            </strong>
          </p>
        </div>
      </section>

      {/* Full Mock & Exit Gate Logger Form */}
      <form
        onSubmit={(e) => void handleSaveMock(e)}
        className="card-crisp p-5 bg-white space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#16A34A]" />
            <span>Log Mock Test, Friday Simulation, or Exit Gate</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            {livePreliNet !== null && (
              <span className="px-2.5 py-1 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-bold">
                Live Preli Net: {livePreliNet} / 35
              </span>
            )}
            {liveWrittenMaNet !== null && (
              <span className="px-2.5 py-1 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-bold">
                Live Written MA Net: {liveWrittenMaNet} / 50
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-mono font-bold mb-1">
              DATE
            </label>
            <input
              type="date"
              value={mockDate}
              onChange={(e) => setMockDate(e.target.value)}
              className="input-minimal w-full text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono font-bold mb-1">
              GATE / SIMULATION KIND
            </label>
            <select
              value={mockKind}
              onChange={(e) => {
                const k = e.target.value as MathMockKind;
                setMockKind(k);
                setTitle(MOCK_KIND_LABELS[k]);
              }}
              className="input-minimal w-full text-xs font-mono"
            >
              {(Object.keys(MOCK_KIND_LABELS) as MathMockKind[]).map((k) => (
                <option key={k} value={k}>
                  {MOCK_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono font-bold mb-1">
              PAPER / MODEL TITLE
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-minimal w-full text-xs"
            />
          </div>
        </div>

        {/* Preli Inputs */}
        <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2">
          <div className="text-[11px] font-mono font-extrabold text-[#111111]">
            PRELIMINARY SECTION (20 MATH + 15 MENTAL ABILITY = 35 MARKS · ZERO
            CALCULATOR):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                MATH ✓ (/20)
              </label>
              <input
                type="number"
                min={0}
                max={25}
                value={preliMathC}
                onChange={(e) => setPreliMathC(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                MATH ✗ (−0.5)
              </label>
              <input
                type="number"
                min={0}
                max={25}
                value={preliMathW}
                onChange={(e) => setPreliMathW(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                MATH BLANK
              </label>
              <input
                type="number"
                min={0}
                max={25}
                value={preliMathB}
                onChange={(e) => setPreliMathB(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                MA ✓ (/15)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={preliMaC}
                onChange={(e) => setPreliMaC(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                MA ✗ (−0.5)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={preliMaW}
                onChange={(e) => setPreliMaW(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                MA BLANK
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={preliMaB}
                onChange={(e) => setPreliMaB(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {/* Written Inputs */}
        <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2">
          <div className="text-[11px] font-mono font-extrabold text-[#111111]">
            WRITTEN SECTION (50 MATH [BASIC CALC] + 50 MA MCQS [ZERO CALC,
            −0.50] = 100 MARKS):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                WRITTEN MATH (/50)
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={50}
                value={writtenMath50}
                onChange={(e) => setWrittenMath50(e.target.value)}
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
                value={writtenMaC}
                onChange={(e) => setWrittenMaC(e.target.value)}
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
                value={writtenMaW}
                onChange={(e) => setWrittenMaW(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                DURATION (MINS)
              </label>
              <input
                type="number"
                min={5}
                max={300}
                value={durationMins}
                onChange={(e) => setDurationMins(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold mb-1">
                BLIND GUESSES (&lt;2 ELIM)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={blindGuesses}
                onChange={(e) => setBlindGuesses(e.target.value)}
                className="input-minimal w-full text-xs font-mono"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-mono font-bold mb-1">
            POST-MORTEM K/C/S/T REFLECTION &amp; 12-MIN CEILING AUDIT
          </label>
          <input
            type="text"
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="e.g. Secured 9 Tier-1 Preli marks in first 8m; lost 1.5m on Coordinate slope sign slip [S]."
            className="input-minimal w-full text-xs font-bangla"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-mono font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={calcHonored}
              onChange={(e) => setCalcHonored(e.target.checked)}
              className="w-4 h-4 accent-[#16A34A]"
            />
            <span>
              Strict BPSC Calculator Law Honored (Zero in Preli/MA; Basic Only
              in Written Math)
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary px-5 py-2 text-xs disabled:opacity-50"
          >
            {saving ? (
              <AlMuflihSpinner size="xs" invert />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>Save Simulation Log</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3 border text-xs font-mono font-bold ${
              feedback.ok
                ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
            }`}
          >
            {feedback.msg}
          </div>
        )}
      </form>

      {/* Mock History */}
      <section className="space-y-3">
        <div className="text-xs font-mono font-extrabold uppercase text-[#111111]">
          LOGGED SIMULATIONS &amp; EXIT GATES ({mocks.length})
        </div>

        {mocks.length === 0 ? (
          <div className="card-minimal p-6 text-center text-xs font-mono text-[#52525B]">
            No simulations logged yet. Take your Day-1 Ungraded 50th BCS Preli
            Math (20) + MA (15) 45-minute Cold Baseline first!
          </div>
        ) : (
          <div className="space-y-2.5">
            {mocks.map((m) => (
              <div
                key={m.id}
                className="p-4 bg-white border-1.5 border-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#111111] text-white">
                      {m.mockDate}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#F4F4F0] border border-[#111111]">
                      {MOCK_KIND_LABELS[m.mockKind] ?? m.mockKind}
                    </span>
                    {m.blindGuessesCount > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        {m.blindGuessesCount} blind guess(es)
                      </span>
                    )}
                    {!m.calculatorRuleHonored && (
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C]">
                        Calc Violation
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-extrabold text-[#111111]">
                    {m.title}
                  </div>
                  {m.kcstReflection && (
                    <p className="text-xs text-[#52525B] font-bangla">
                      {m.kcstReflection}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0 font-mono">
                  {m.preliNetScore35 !== null && (
                    <div className="px-3 py-1.5 bg-[#ECFDF3] border border-[#16A34A] text-right">
                      <div className="text-[10px] text-[#52525B]">
                        PRELI NET
                      </div>
                      <div className="text-sm font-extrabold text-[#15803D]">
                        {m.preliNetScore35} / 35
                      </div>
                    </div>
                  )}

                  {(m.writtenMathScore50 !== null ||
                    m.writtenMaNet50 !== null) && (
                    <div className="px-3 py-1.5 bg-[#FFFDF0] border border-[#111111] text-right">
                      <div className="text-[10px] text-[#52525B]">
                        WRITTEN (M + MA)
                      </div>
                      <div className="text-sm font-extrabold text-[#111111]">
                        {m.writtenMathScore50 ?? "—"} +{" "}
                        {m.writtenMaNet50 ?? "—"} / 100
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={deletingId === m.id}
                    onClick={() => void handleDeleteMock(m.id)}
                    className="p-2 border border-[#D4D4CE] bg-white text-[#71717A] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                    title="Delete simulation log"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
