"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  computeBpscMcqNet,
  evaluateConstitutionExitGates,
} from "@/lib/bcs/constitution-fsrs";
import { parseNeonConstitutionAuditPaste } from "@/lib/bcs/constitution-parser";
import { buildConstitutionWrittenAuditPrompt } from "@/lib/bcs/constitution-prompts";
import { FSRS6_DEFAULT_PARAMETERS } from "@/lib/bcs/fsrs6";
import { WRITTEN_12_THEMES_AND_5_TENSIONS } from "@/lib/bcs/constitution/jurisprudence-and-matrices";
import {
  CONSTITUTION_EXIT_GATES,
  type ConstitutionCampaignInfo,
  type ConstitutionPresetDTO,
  type ConstitutionStatsDTO,
  type ConstitutionWrittenLogDTO,
} from "@/lib/bcs/constitution-types";

interface WrittenAndMocksTabProps {
  todayLogical: string;
  campaign: ConstitutionCampaignInfo;
  preset: ConstitutionPresetDTO;
  stats: ConstitutionStatsDTO;
  writtenLogs: ConstitutionWrittenLogDTO[];
  onRefreshWorkspace: () => Promise<void>;
}

const WRITTEN_CLOCK_PRESETS = [
  { id: "23m", secs: 23 * 60, mins: 23, label: "23:00 • 20m Essay" },
  { id: "11_5m", secs: Math.round(11.5 * 60), mins: 12, label: "11:30 • 10m Answer" },
  { id: "6m", secs: 6 * 60, mins: 6, label: "06:00 • 5m Short Note" },
  { id: "14m", secs: 14 * 60, mins: 14, label: "14:00 • B↔E Translation" },
  { id: "69m", secs: 69 * 60, mins: 69, label: "69:00 • 60m Mini-Mock" },
] as const;

function fmtTimer(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(
    s % 60
  ).padStart(2, "0")}`;
}

const FIFTIETH_BCS_Q2_BLUEPRINT = {
  questionTitle:
    "50th BCS Written Q2 (Benchmark Model): Obstacles to Fundamental Rights Enforcement & Practical Remedies (20 Marks · 23 Mins)",
  parts: [
    "1. Issue & Thesis (2m): Frame Part III (Arts. 26–44, remedied via Arts. 44(1) & 102) tension between broad textual rights and structural/institutional barriers without filler.",
    "2. Blue-Ink Articles (4m): Cite Art. 8(2) (FPSP non-justiciability), Art. 26 (voidness), Art. 33(4) (preventive detention), Arts. 36–39 (reasonable restrictions), Art. 44(1) & 44(2) (voided 9 Jul 2026 restoring HCD writ exclusivity), Art. 102, and Arts. 141A–141C.",
    "3. Cases & 60s Table (7m): Contrast Dr. Mohiuddin Farooque (PIL + Art. 153(3)), ASK/Rabia Bhuiyan (Art. 32 expansion), BLAST s.54/167 safeguards, Shukur Ali, and Anwar Hossain Chowdhury (centralized Dhaka HCD writs) with a clean 2-col Obstacle -> Reform table.",
    "4. Sourced Data & Obstacles (5m): 46.39–48.55 lakh pending cases (~2,000 per subordinate judge in 2026, SC/Parliament data), remand abuse, and centralized Dhaka HCD writ access after Art. 44(2) annulment.",
    "5. Neutral Way Forward (2m): Scaling mandatory pre-case mediation (62.02% reduction in 20 pilot districts, 2026 CPC/CrPC digital summons), Legal Aid Services Act 2000 expansion & July Charter Clause 6 Emergency life/trial protections.",
  ],
};

export function WrittenAndMocksTab({
  todayLogical,
  campaign,
  preset,
  stats,
  writtenLogs,
  onRefreshWorkspace,
}: WrittenAndMocksTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  // Written / Preli Mock Logger state
  const [entryKind, setEntryKind] = useState<
    | "irac_20m_essay"
    | "day6_short_note"
    | "bilingual_translation"
    | "monthly_exit_gate"
    | "preli_timed_mock"
  >("irac_20m_essay");
  const [languageUsed, setLanguageUsed] = useState<"bn" | "en">(
    campaign.recommendedWrittenLang
  );
  const [clusterTheme, setClusterTheme] = useState<string>(
    WRITTEN_12_THEMES_AND_5_TENSIONS[0].titleEn
  );
  const [promptTitle, setPromptTitle] = useState("");
  const [citedArticlesText, setCitedArticlesText] = useState(
    "Art. 7, Art. 26, Art. 44(1), Art. 102"
  );
  const [citedCasesText, setCitedCasesText] = useState(
    "Anwar Hossain Chowdhury (1989), 15th Amendment Case (AD 9 Jul 2026)"
  );
  const [durationMins, setDurationMins] = useState(23);
  const [s1, setS1] = useState(3);
  const [s2, setS2] = useState(3);
  const [s3, setS3] = useState(3);
  const [s4, setS4] = useState(3);
  const [s5, setS5] = useState(3);
  const [preliTotal, setPreliTotal] = useState(40);
  const [preliCorrect, setPreliCorrect] = useState(35);
  const [preliWrong, setPreliWrong] = useState(2);
  const [notesOrOutline, setNotesOrOutline] = useState("");
  const [neonPaste, setNeonPaste] = useState("");
  const [neonCopied, setNeonCopied] = useState(false);
  const [neonMsg, setNeonMsg] = useState<string | null>(null);
  const [neonErr, setNeonErr] = useState<string | null>(null);
  const [savingLog, setSavingLog] = useState(false);
  const [logFeedback, setLogFeedback] = useState<string | null>(null);

  // Exam-Calibrated Written Countdown Clock (230m net clock presets)
  const [clockPresetSecs, setClockPresetSecs] = useState(23 * 60);
  const [clockSecs, setClockSecs] = useState(23 * 60);
  const [clockRunning, setClockRunning] = useState(false);

  useEffect(() => {
    if (!clockRunning) return;
    const id = setInterval(() => {
      setClockSecs((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [clockRunning]);

  // Preset state
  const [desiredRetention, setDesiredRetention] = useState(
    preset.desiredRetention
  );
  const [dailyNewCap, setDailyNewCap] = useState(preset.dailyNewCardsCap);
  const [maximumInterval, setMaximumInterval] = useState(
    preset.maximumInterval
  );
  const [campaignStartDate, setCampaignStartDate] = useState(
    preset.campaignStartDate
  );
  const [backlogRecovery, setBacklogRecovery] = useState(
    preset.backlogRecoveryMode
  );
  const [showAdvancedWeights, setShowAdvancedWeights] = useState(false);
  const baseWeightsText = (
    preset.weights ?? [...FSRS6_DEFAULT_PARAMETERS]
  ).join(", ");
  const [weightsOverride, setWeightsOverride] = useState<{
    base: string;
    draft: string;
  } | null>(null);
  const weightsDraft =
    weightsOverride?.base === baseWeightsText
      ? weightsOverride.draft
      : baseWeightsText;
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetMsg, setPresetMsg] = useState<string | null>(null);

  const maxForecast = Math.max(
    1,
    ...stats.forecast14Days.map((d) => d.dueCount)
  );

  async function handleCopyWrittenPrompt() {
    const prompt = buildConstitutionWrittenAuditPrompt({
      promptTitle: promptTitle.trim() || clusterTheme,
      language: languageUsed,
      draftText: notesOrOutline,
    });
    try {
      await navigator.clipboard.writeText(prompt);
      setNeonCopied(true);
      setTimeout(() => setNeonCopied(false), 1600);
    } catch {
      // ignore
    }
  }

  function handlePasteNeonAudit() {
    setNeonMsg(null);
    setNeonErr(null);
    try {
      const parsed = parseNeonConstitutionAuditPaste(neonPaste);
      setS1(parsed.scores[0]);
      setS2(parsed.scores[1]);
      setS3(parsed.scores[2]);
      setS4(parsed.scores[3]);
      setS5(parsed.scores[4]);
      if (parsed.citedArticles.length > 0) {
        setCitedArticlesText(parsed.citedArticles.join(", "));
      }
      if (parsed.citedCases.length > 0) {
        setCitedCasesText(parsed.citedCases.join(", "));
      }
      if (parsed.feedbackSummary) {
        setNotesOrOutline((prev) =>
          prev.trim()
            ? `${prev}\n[Neon Pro]: ${parsed.feedbackSummary}`
            : `[Neon Pro]: ${parsed.feedbackSummary}`
        );
      }
      setNeonMsg(
        `✓ Neon Pro Score Imported: ${parsed.totalOutOf20}/20! Now click Save Mock / Written Attempt below.`
      );
      setNeonPaste("");
    } catch (err) {
      setNeonErr(
        err instanceof Error ? err.message : "Could not parse Neon Pro paste."
      );
    }
  }

  async function handleSubmitWrittenLog(e: React.FormEvent) {
    e.preventDefault();
    if (!promptTitle.trim()) return;
    setSavingLog(true);
    setLogFeedback(null);
    try {
      const payload = {
        logDate: todayLogical,
        entryKind,
        languageUsed,
        promptTitle: promptTitle.trim(),
        clusterTheme,
        citedArticles: citedArticlesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        citedCasesOrAmendments: citedCasesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        scorePromptAlignment4: s1,
        scoreBlueInkCitations4: s2,
        scoreCaseAndLivingLaw4: s3,
        scoreTableDiagramNeutral4: s4,
        scorePacing23Min4: s5,
        preliMcqTotal: entryKind === "preli_timed_mock" ? preliTotal : null,
        preliMcqCorrect: entryKind === "preli_timed_mock" ? preliCorrect : null,
        preliMcqWrong: entryKind === "preli_timed_mock" ? preliWrong : null,
        durationMins,
        notesOrOutline: notesOrOutline.trim() || null,
      };
      const res = await fetch("/api/bcs/constitution/written-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Failed to save log.");
      }
      setPromptTitle("");
      setNotesOrOutline("");
      setLogFeedback("Saved entry to Neon Postgres!");
      await onRefreshWorkspace();
    } catch (err) {
      setLogFeedback(
        err instanceof Error ? err.message : "Failed to save log."
      );
    } finally {
      setSavingLog(false);
    }
  }

  async function handleDeleteLog(id: string) {
    const res = await fetch(
      `/api/bcs/constitution/written-logs?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      await onRefreshWorkspace();
    }
  }

  async function handleSavePreset(e: React.FormEvent) {
    e.preventDefault();
    setSavingPreset(true);
    setPresetMsg(null);
    try {
      const res = await fetch("/api/bcs/constitution/preset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          desiredRetention,
          dailyNewCardsCap: dailyNewCap,
          maximumInterval,
          campaignStartDate,
          backlogRecoveryMode: backlogRecovery,
        }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(d.error ?? "Preset update failed.");
      setPresetMsg("FSRS-6 preset updated.");
      await onRefreshWorkspace();
    } catch (err) {
      setPresetMsg(
        err instanceof Error ? err.message : "Preset update failed."
      );
    } finally {
      setSavingPreset(false);
    }
  }

  async function handleSaveCustomWeights() {
    setSavingPreset(true);
    setPresetMsg(null);
    try {
      const parsedWeights = weightsDraft
        .split(/[,\s]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n));
      if (parsedWeights.length !== 21) {
        throw new Error(`Expected 21 FSRS-6 weights, got ${parsedWeights.length}.`);
      }
      const res = await fetch("/api/bcs/constitution/preset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weights: parsedWeights }),
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(d.error ?? "Weight update rejected.");
      setPresetMsg("Saved & clipped 21 FSRS-6 weights cleanly.");
      await onRefreshWorkspace();
    } catch (err) {
      setPresetMsg(
        err instanceof Error ? err.message : "Weight update failed."
      );
    } finally {
      setSavingPreset(false);
    }
  }

  async function handleOptimizeWeights() {
    setSavingPreset(true);
    setPresetMsg(null);
    try {
      const res = await fetch("/api/bcs/constitution/preset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optimizeWeights: true }),
      });
      const d = (await res.json().catch(() => ({}))) as {
        error?: string;
        optimization?: { adopted: boolean; message: string };
      };
      if (!res.ok) throw new Error(d.error ?? "FSRS-6 optimization failed.");
      setPresetMsg(
        d.optimization?.message ?? "FSRS-6 optimization completed."
      );
      await onRefreshWorkspace();
    } catch (err) {
      setPresetMsg(
        err instanceof Error ? err.message : "FSRS-6 optimization failed."
      );
    } finally {
      setSavingPreset(false);
    }
  }

  async function handleResetDefaultWeights() {
    setSavingPreset(true);
    setPresetMsg(null);
    try {
      const res = await fetch("/api/bcs/constitution/preset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetDefaultWeights: true }),
      });
      if (!res.ok) throw new Error("Failed to reset FSRS-6 weights.");
      setWeightsOverride(null);
      setPresetMsg("Restored official 21 FSRS-6 default parameters.");
      await onRefreshWorkspace();
    } catch (err) {
      setPresetMsg(
        err instanceof Error ? err.message : "Weight reset failed."
      );
    } finally {
      setSavingPreset(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Beginner Usage Guide */}
      <section className="card-crisp bg-[#F0FDF4] border border-[#16A34A] p-3.5 text-xs font-bangla space-y-1">
        <p className="text-[#111111]">
          <strong>লিখিত ল্যাব, মক ও FSRS-6 সেটিংস:</strong> (১) উপরের ৪টি কার্ডে আপনার অগ্রগতি দেখুন; (২) নিচে <strong>১২টি লিখিত টপিকের</strong> যেকোনো একটিতে ক্লিক করলে লিখিত লগার আপনাআপনি ভরে যাবে; (৩) ২৩/১১.৫/৬ মিনিটের ঘড়ি চালু করে লিখে নিজে স্লাইডার/বক্সে নম্বর দিন; (৪) নিচের <strong>FSRS-6 Settings</strong>-এ ডিফল্ট মান (<code>0.90</code> ও <code>6/day</code>) আগে থেকেই সেরা—নতুন হলে বদলানোর প্রয়োজন নেই!
        </p>
        <p className="text-[#52525B]">
          <strong>How to use:</strong> Click any of the 12 Written Clusters to prefill the logger, start the <code>23:00 / 11:30 / 06:00</code> timer, save your /20 IRAC or -0.50 Preli mock score. Keep FSRS-6 defaults (<code>0.90</code>, <code>6/day</code>) as-is!
        </p>
      </section>

      {/* 1. 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-crisp p-4 bg-white">
          <p className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            AVG PREDICTED RECALL (DR {Math.round(preset.desiredRetention * 100)}%)
          </p>
          <p className="font-mono text-2xl font-bold text-[#15803D] mt-1">
            {stats.averagePredictedRecall}%
          </p>
          <p className="text-[11px] text-[#52525B] mt-0.5">
            True:{" "}
            {stats.trueRetentionPct !== null
              ? `${stats.trueRetentionPct}% (${stats.trueRetentionSampleSize} rev)`
              : "Collecting cross-day reviews"}{" "}
            · {stats.matureCardsCount} mature
          </p>
        </div>

        <div className="card-crisp p-4 bg-white">
          <p className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            CORPUS DECODED
          </p>
          <p className="font-mono text-2xl font-bold text-[#111111] mt-1">
            {stats.unitsDecodedCount}/{stats.totalUnits}
          </p>
          <p className="text-[11px] text-[#52525B] mt-0.5">
            Tier A: {stats.tierADecodedCount}/{stats.tierAArticlesTotal} Articles
          </p>
        </div>

        <div className="card-crisp p-4 bg-white">
          <p className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            IRAC-BD WRITTEN AVG
          </p>
          <p className="font-mono text-2xl font-bold text-[#1D4ED8] mt-1">
            {stats.averageIracScore20 !== null
              ? `${stats.averageIracScore20}/20`
              : "—"}
          </p>
          <p className="text-[11px] text-[#52525B] mt-0.5">
            {stats.writtenEssaysCompleted} written scripts logged
          </p>
        </div>

        <div className="card-crisp p-4 bg-white">
          <p className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
            LATEST PRELI NET (-0.50)
          </p>
          <p className="font-mono text-2xl font-bold text-[#B45309] mt-1">
            {stats.latestPreliNetPct !== null
              ? `${stats.latestPreliNetPct}%`
              : "—"}
          </p>
          <p className="text-[11px] text-[#52525B] mt-0.5">
            {stats.totalReviewsAllTime} total FSRS-6 reviews
          </p>
        </div>
      </div>

      {/* 2. 14-Day CSS Forecast + 4 Exit Gates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="card-crisp p-5 bg-white space-y-3">
          <h3 className="font-serif text-base font-bold text-[#111111]">
            14-Day FSRS-6 Review Forecast (Load-Balanced)
          </h3>
          <div className="flex items-end gap-1.5 h-32 pt-4 border-b border-[#111111]">
            {stats.forecast14Days.map((bar) => {
              const hPct = Math.max(
                4,
                Math.round((bar.dueCount / maxForecast) * 100)
              );
              return (
                <div
                  key={bar.dayOffset}
                  className="flex-1 flex flex-col items-center justify-end gap-1 group"
                  title={`${bar.label}: ${bar.dueCount} cards due`}
                >
                  <span className="text-[9px] font-mono text-[#52525B]">
                    {bar.dueCount}
                  </span>
                  <div
                    className={`w-full border border-[#111111] ${
                      bar.dayOffset === 0 ? "bg-[#16A34A]" : "bg-[#D1FAE5]"
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                  <span className="text-[9px] font-mono text-[#52525B]">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card-crisp p-5 bg-[#FBFBF8] space-y-2.5">
          <h3 className="font-serif text-base font-bold text-[#111111]">
            4 Hard BCS Exit Gates (Months 2, 5, 8 &amp; 10)
          </h3>
          {(() => {
            const evals = evaluateConstitutionExitGates({
              writtenLogs,
              unitsDecodedCount: stats.unitsDecodedCount,
              writtenEssaysCompleted: stats.writtenEssaysCompleted,
            });
            return CONSTITUTION_EXIT_GATES.map((gate, idx) => {
              const ev = evals[idx];
              const isPassed = ev?.status === "passed";
              const isInProgress = ev?.status === "in_progress";
              return (
                <div
                  key={gate.id}
                  className={`p-2.5 border flex items-start gap-2 text-xs ${
                    isPassed
                      ? "bg-[#ECFDF3] border-[#16A34A]"
                      : isInProgress
                      ? "bg-[#FFFBEB] border-[#D97706]"
                      : "bg-white border-[#D4D4CE]"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isPassed
                        ? "text-[#16A34A]"
                        : isInProgress
                        ? "text-[#D97706]"
                        : "text-[#A1A1AA]"
                    }`}
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <p className="font-mono font-bold text-[#111111]">
                        {gate.label}
                      </p>
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          isPassed
                            ? "text-[#15803D]"
                            : isInProgress
                            ? "text-[#B45309]"
                            : "text-[#71717A]"
                        }`}
                      >
                        {ev?.progressLabel}
                      </span>
                    </div>
                    <p className="text-[#52525B] mt-0.5">{gate.target}</p>
                  </div>
                </div>
              );
            });
          })()}
        </section>
      </div>

      {/* 3. 12 Written Themes + 50th BCS Q2 Topper Model */}
      <section className="card-featured p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#111111]">
              {FIFTIETH_BCS_Q2_BLUEPRINT.questionTitle}
            </h3>
            <p className="text-xs text-[#52525B]">
              Use this 5-Part IRAC-BD template (Odd Week: Bangla 005 • Even
              Week: English Essay) on Day 6 & Production Mode.
            </p>
          </div>
          <span className="badge-emerald">
            This Week: {campaign.recommendedWrittenLang === "bn" ? "Odd Wk = BN" : "Even Wk = EN"}
          </span>
        </div>

        <ol className="space-y-1.5 text-xs bg-[#FBFBF8] p-3.5 border border-[#111111]">
          {FIFTIETH_BCS_Q2_BLUEPRINT.parts.map((line) => (
            <li key={line} className="text-[#27272A]">
              {line}
            </li>
          ))}
        </ol>

        <div>
          <p className="text-xs font-mono font-bold text-[#111111] mb-2">
            12 EXAM-GRADE WRITTEN CLUSTERS (CLICK ANY CLUSTER TO PREFILL LOGGER)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {WRITTEN_12_THEMES_AND_5_TENSIONS.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setClusterTheme(t.titleEn);
                  setPromptTitle(t.titleEn);
                  setCitedArticlesText(t.articles);
                }}
                className="text-left p-2.5 border border-[#D4D4CE] bg-white hover:border-[#16A34A] hover:bg-[#ECFDF3] cursor-pointer space-y-0.5"
              >
                <span className="text-[10px] font-mono font-bold text-[#16A34A]">
                  #{String(idx + 1).padStart(2, "0")} • {t.articles}
                </span>
                <p className="text-xs font-bold text-[#111111]">{t.titleEn}</p>
                <p className="text-[11px] text-[#52525B]">{t.focus}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Timed IRAC-BD / Preli Mock Logger */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#16A34A]" />
            <span>
              Log Timed Written Answer (20-Point IRAC-BD Rubric) or -0.50 Preli
              Mock
            </span>
          </h3>
          <span className="font-mono text-lg font-bold px-2.5 py-1 bg-[#111111] text-[#4ADE80] border border-[#111111]">
            <Clock className="w-3.5 h-3.5 inline mr-1.5" />
            {fmtTimer(clockSecs)}
          </span>
        </div>

        {/* Beginner Reassurance + 4-Step Field Guide */}
        <div className="p-3.5 bg-[#FFFDF0] border-2 border-[#D97706] text-xs font-bangla space-y-1.5">
          <div className="font-mono text-[10px] font-extrabold text-[#B45309] uppercase">
            ভয় পাবেন না! নতুনদের এখনই এখানে আসার দরকার নেই • DO I NEED TO USE THIS FORM NOW? NO!
          </div>
          <p className="text-[#111111]">
            <strong>কখন ব্যবহার করবেন:</strong> আপনার প্রতিদিনের ৪৫ মিনিটের পড়া <strong>Tab 01 (দৈনিক ৪৫মি ককপিট)</strong>-এই সম্পূর্ণ হয়ে যাবে—নতুন হলে এখন এখানে আসার কোনো দরকার নেই! এই অংশটি কেবল খাতায় আলাদা কোনো <strong>মাসিক পরীক্ষা (মাস ২/৫/৮/১০ Exit Gate)</strong> বা <strong>শুক্রবার/মাস ৭+ এর লিখিত রচনা বা প্রিলি মক টেস্ট</strong> দিয়ে তার নম্বর সংরক্ষণের জন্য।
          </p>
          <p className="text-[#52525B]">
            <strong>English:</strong> Your daily 45m routine lives 100% inside Tab 01 (<code>45m Daily Cockpit</code>). Only use this logger later to record separate Monthly Exit Gate mocks (M2, M5, M8, M10) or full written/preli practice scores.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 text-[11px] text-[#111111]">
            <div className="bg-white p-2 border border-[#E4E4DF]">
              <strong>① ঘড়ি (23:00 / 11:30 / 06:00):</strong> খাতায় লেখার সময় মাপার জন্য (ঐচ্ছিক)।
            </div>
            <div className="bg-white p-2 border border-[#E4E4DF]">
              <strong>② Entry Kind ও Language:</strong> লিখিত না প্রিলি মক এবং বাংলা না ইংরেজি তা বাছুন।
            </div>
            <div className="bg-white p-2 border border-[#E4E4DF]">
              <strong>③ Title ও Articles:</strong> উপরের ১২টি টপিকের ১টিতে ক্লিক করলেই এই ঘরগুলো নিজে ভরে যাবে!
            </div>
            <div className="bg-white p-2 border border-[#E4E4DF]">
              <strong>④ ৫টি ছোট বক্স (০–৪):</strong> প্রতিটি ঘরে ০ থেকে ৪ নম্বর বসিয়ে সবুজ <code>Save</code> চাপুন।
            </div>
          </div>
        </div>

        {/* 230m Net Clock Preset Bar */}
        <div className="p-3 bg-[#FBFBF8] border border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {WRITTEN_CLOCK_PRESETS.map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => {
                  setClockRunning(false);
                  setClockPresetSecs(cp.secs);
                  setClockSecs(cp.secs);
                  setDurationMins(cp.mins);
                }}
                className={`px-2.5 py-1 font-mono font-bold border cursor-pointer ${
                  clockPresetSecs === cp.secs
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#D4D4CE] hover:border-[#111111]"
                }`}
              >
                {cp.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setClockRunning((r) => !r)}
              className="btn-outline-ink px-2.5 py-1 text-[11px]"
            >
              {clockRunning ? (
                <>
                  <Pause className="w-3 h-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 text-[#16A34A]" />
                  <span>Start Clock</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setClockRunning(false);
                setClockSecs(clockPresetSecs);
              }}
              className="btn-outline-ink px-2 py-1 text-[11px]"
              aria-label="Reset clock"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmitWrittenLog}
          className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs"
        >
          <div>
            <label className="block font-mono font-bold mb-1">
              Entry Kind • পরীক্ষার ধরন
            </label>
            <select
              value={entryKind}
              onChange={(e) =>
                setEntryKind(e.target.value as typeof entryKind)
              }
              className="input-minimal text-xs"
            >
              <option value="irac_20m_essay">23m Full IRAC-BD Essay (/20)</option>
              <option value="day6_short_note">Day 6 Short Note (6m / 11.5m)</option>
              <option value="bilingual_translation">B↔E Clause Translation</option>
              <option value="monthly_exit_gate">Monthly Exit Gate Check</option>
              <option value="preli_timed_mock">Timed Preli MCQ Mock (-0.50)</option>
            </select>
          </div>

          <div>
            <label className="block font-mono font-bold mb-1">
              Language • ভাষা
            </label>
            <select
              value={languageUsed}
              onChange={(e) => setLanguageUsed(e.target.value as "bn" | "en")}
              className="input-minimal text-xs"
            >
              <option value="bn">Bangla (Code 005)</option>
              <option value="en">English (Essay / Viva)</option>
            </select>
          </div>

          <div>
            <label className="block font-mono font-bold mb-1">
              Duration • সময় (মিনিট)
            </label>
            <input
              type="number"
              min={1}
              max={240}
              value={durationMins}
              onChange={(e) => setDurationMins(Number(e.target.value))}
              className="input-minimal text-xs font-mono"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-mono font-bold mb-1">
              Prompt / Mock Title • প্রশ্নের নাম
            </label>
            <input
              type="text"
              value={promptTitle}
              onChange={(e) => setPromptTitle(e.target.value)}
              placeholder="e.g., Art. 116 Sub-Judice Tension & Judicial Independence"
              className="input-minimal text-xs"
              required
            />
          </div>

          <div>
            <label className="block font-mono font-bold mb-1">
              Cluster Theme • অধ্যায়ের বিষয়
            </label>
            <input
              type="text"
              value={clusterTheme}
              onChange={(e) => setClusterTheme(e.target.value)}
              className="input-minimal text-xs"
              required
            />
          </div>

          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono font-bold mb-1">
                Cited Articles • অনুচ্ছেদ নম্বরসমূহ
              </label>
              <input
                type="text"
                value={citedArticlesText}
                onChange={(e) => setCitedArticlesText(e.target.value)}
                className="input-minimal text-xs font-mono"
              />
            </div>
            <div>
              <label className="block font-mono font-bold mb-1">
                Cases / Amendments • মামলা ও সংশোধনী
              </label>
              <input
                type="text"
                value={citedCasesText}
                onChange={(e) => setCitedCasesText(e.target.value)}
                className="input-minimal text-xs"
              />
            </div>
          </div>

          {entryKind === "preli_timed_mock" ? (
            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#FBFBF8] p-3 border border-[#111111]">
              <div>
                <label className="block font-mono font-bold mb-1">Total MCQs</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={preliTotal}
                  onChange={(e) => setPreliTotal(Number(e.target.value))}
                  className="input-minimal text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono font-bold mb-1">Correct</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={preliCorrect}
                  onChange={(e) => setPreliCorrect(Number(e.target.value))}
                  className="input-minimal text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono font-bold mb-1">Wrong</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={preliWrong}
                  onChange={(e) => setPreliWrong(Number(e.target.value))}
                  className="input-minimal text-xs font-mono"
                />
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-[10px] font-mono text-[#52525B]">
                  NET SCORE (-0.50)
                </span>
                <span className="font-mono text-lg font-bold text-[#15803D]">
                  {computeBpscMcqNet(preliCorrect, preliWrong)} / {preliTotal}
                </span>
              </div>
            </div>
          ) : (
            <div className="md:col-span-3 space-y-3">
              {/* Neon Pro Photo Audit Copy -> Paste Box */}
              <div className="p-3 bg-[#EFF6FF] border border-[#2563EB] space-y-2 text-xs font-bangla">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8] uppercase">
                    🤖 GEMINI NEON PRO দিয়ে খাতা চেক করান (PHOTO UPLOAD → COPY → PASTE HERE)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyWrittenPrompt()}
                    className="btn-secondary px-2.5 py-1 text-[11px]"
                  >
                    {neonCopied ? (
                      <Check className="w-3 h-3 text-[#16A34A]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>Copy /bcs-const-written-auditor</span>
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <textarea
                    rows={2}
                    value={neonPaste}
                    onChange={(e) => setNeonPaste(e.target.value)}
                    placeholder="Gemini Neon Pro-এর উত্তর (---AL-MUFLIH-CONST-AUDIT--- ব্লকসহ) এখানে পেস্ট করে Auto-Fill চাপুন..."
                    className="input-minimal text-xs font-mono bg-white flex-1"
                  />
                  <button
                    type="button"
                    onClick={handlePasteNeonAudit}
                    className="btn-primary px-3 py-1.5 text-xs shrink-0"
                  >
                    Auto-Fill 5 Scores ✓
                  </button>
                </div>
                {neonMsg && <p className="font-bold text-[#15803D]">{neonMsg}</p>}
                {neonErr && <p className="font-bold text-[#B91C1C]">{neonErr}</p>}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-[#FBFBF8] p-3 border border-[#111111]">
                <div className="col-span-2 sm:col-span-5 text-[11px] font-bangla text-[#52525B]">
                  প্রতিটি ঘরে <strong>০ (দুর্বল)</strong> থেকে <strong>৪ (চমৎকার)</strong> নম্বর দিন — মোট ২০ নম্বর (শুরুতে ৮–১২ পেলেও একদম ঠিক আছে!)
                </div>
                {[
                  { label: "1. মূল প্রসঙ্গ / Prompt Align (0–4)", val: s1, set: setS1 },
                  { label: "2. অনুচ্ছেদ / Blue-Ink Articles (0–4)", val: s2, set: setS2 },
                  { label: "3. মামলা ও ২০২৬ / Cases & Law (0–4)", val: s3, set: setS3 },
                  { label: "4. ছক ও ভাষা / Table & Neutral (0–4)", val: s4, set: setS4 },
                  { label: "5. সময়মতো শেষ / 23m Pacing (0–4)", val: s5, set: setS5 },
                ].map((crit) => (
                  <div key={crit.label}>
                    <label className="block font-mono text-[10px] font-bold mb-1">
                      {crit.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={4}
                      value={crit.val}
                      onChange={(e) =>
                        crit.set(
                          Math.min(4, Math.max(0, Number(e.target.value)))
                        )
                      }
                      className="input-minimal text-xs font-mono"
                    />
                  </div>
                ))}
                <div className="col-span-2 sm:col-span-5 text-xs font-mono font-bold text-[#1D4ED8]">
                  Total IRAC-BD Score: {s1 + s2 + s3 + s4 + s5} / 20
                </div>
              </div>
            </div>
          )}

          <div className="md:col-span-3">
            <label className="block font-mono font-bold mb-1">
              Answer Outline / Reflection Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notesOrOutline}
              onChange={(e) => setNotesOrOutline(e.target.value)}
              placeholder="Note missed articles, structural upgrade for next attempt, or viva takeaway..."
              className="input-minimal text-xs"
            />
          </div>

          <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="submit"
              disabled={savingLog}
              className="btn-primary text-xs px-4 py-2"
            >
              {savingLog ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Save Mock / Written Attempt</span>
            </button>
            {logFeedback && (
              <span className="text-xs font-mono font-bold text-[#15803D]">
                ✓ {logFeedback}
              </span>
            )}
          </div>
        </form>

        {/* Recent Logs */}
        {writtenLogs.length > 0 && (
          <div className="pt-4 border-t border-[#E4E4DF] space-y-2">
            <p className="text-xs font-mono font-bold text-[#52525B]">
              RECENT WRITTEN & MOCK LOGS ({writtenLogs.length})
            </p>
            <div className="space-y-2">
              {writtenLogs.slice(0, 12).map((w) => (
                <div
                  key={w.id}
                  className="p-3 bg-[#FBFBF8] border border-[#D4D4CE] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono text-[10px] font-bold text-[#52525B]">
                      {w.logDate} • {w.entryKind} • {w.languageUsed.toUpperCase()}
                    </span>
                    <p className="font-bold text-[#111111]">{w.promptTitle}</p>
                    <p className="text-[11px] text-[#52525B]">
                      {w.citedArticles.join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-sm text-[#15803D]">
                      {w.preliNetScore !== null
                        ? `${w.preliNetScore}/${w.preliMcqTotal ?? 0} Net`
                        : `${w.totalScoreOutOf20 ?? 0}/20`}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteLog(w.id)}
                      className="text-[#B91C1C] hover:underline cursor-pointer"
                      aria-label="Delete log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 5. FSRS-6 Settings + Exports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="card-crisp p-5 bg-white space-y-3">
          <h3 className="font-serif text-base font-bold text-[#111111] flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#16A34A]" />
            <span>Native FSRS-6 Constitution Preset</span>
          </h3>
          <form
            onSubmit={handleSavePreset}
            className="grid grid-cols-2 gap-3 text-xs"
          >
            <p className="col-span-2 text-[11px] font-bangla bg-[#FFFDF0] border border-[#CA8A04] p-2 text-[#111111]">
              <strong>নতুনদের পরামর্শ:</strong> এখানে কোনো সংখ্যা পরিবর্তন করা জরুরি নয়। <code>0.90</code> ও <code>6/day</code> ইতিমধ্যেই ১০ মাসের জন্য অপ্টিমাইজ করা। ব্যস্ত সপ্তাহে কেবল নিচের <em>Backlog Recovery Mode</em> টিক দিতে পারেন।
            </p>
            <div>
              <label className="block font-mono font-bold mb-1">
                Desired Retention (0.75–0.97)
              </label>
              <input
                type="number"
                step="0.01"
                min={0.75}
                max={0.97}
                value={desiredRetention}
                onChange={(e) => setDesiredRetention(Number(e.target.value))}
                className="input-minimal text-xs font-mono"
              />
              <span className="block text-[10px] text-[#52525B] mt-0.5">
                Default 0.90 (0.95+ doubles review load!)
              </span>
            </div>
            <div>
              <label className="block font-mono font-bold mb-1">
                Daily New Cap (0–15)
              </label>
              <input
                type="number"
                min={0}
                max={15}
                value={dailyNewCap}
                onChange={(e) => setDailyNewCap(Number(e.target.value))}
                className="input-minimal text-xs font-mono"
              />
            </div>
            <div>
              <label className="block font-mono font-bold mb-1">
                Max Interval (Days)
              </label>
              <input
                type="number"
                min={30}
                max={36500}
                value={maximumInterval}
                onChange={(e) => setMaximumInterval(Number(e.target.value))}
                className="input-minimal text-xs font-mono"
              />
            </div>
            <div>
              <label className="block font-mono font-bold mb-1">
                10-Month Start Date
              </label>
              <input
                type="date"
                value={campaignStartDate}
                onChange={(e) => setCampaignStartDate(e.target.value)}
                className="input-minimal text-xs font-mono"
              />
            </div>
            <label className="col-span-2 flex items-center gap-2 font-mono font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={backlogRecovery}
                onChange={(e) => setBacklogRecovery(e.target.checked)}
                className="accent-[#16A34A]"
              />
              <span>
                Backlog Recovery Mode (Temporarily force New Cap = 0)
              </span>
            </label>
            <div className="col-span-2 flex items-center justify-between gap-2">
              <button
                type="submit"
                disabled={savingPreset}
                className="btn-primary text-xs px-4 py-2"
              >
                {savingPreset ? "Saving..." : "Save FSRS-6 Settings"}
              </button>
              {presetMsg && (
                <span className="text-xs font-mono text-[#15803D]">
                  {presetMsg}
                </span>
              )}
            </div>
          </form>

          <div className="pt-3 border-t border-[#E4E4DF] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setShowAdvancedWeights((v) => !v)}
                className="underline font-bold text-[#111111] cursor-pointer"
              >
                {showAdvancedWeights
                  ? "Hide 21 FSRS-6 Weights"
                  : "Advanced: 21 FSRS-6 Optimizer & Weights"}
              </button>
              <span className="text-[#52525B]">
                Revlogs: {stats.totalReviewsAllTime}
                {preset.lastOptimizedAt
                  ? ` · Opt ${preset.lastOptimizedAt.slice(0, 10)}`
                  : ""}
              </span>
            </div>

            {showAdvancedWeights && (
              <div className="p-3 bg-[#FBFBF8] border border-[#111111] space-y-2 text-xs">
                <p className="text-[11px] text-[#52525B]">
                  FSRS-6 uses 21 parameters (w[0]–w[20]). Click Optimize monthly
                  once 16+ multi-day reviews exist; Anki&apos;s log-loss safety
                  gate retains current weights if the candidate fit does not
                  improve. Never paste another user&apos;s weights manually.
                </p>
                <textarea
                  rows={2}
                  value={weightsDraft}
                  onChange={(e) =>
                    setWeightsOverride({
                      base: baseWeightsText,
                      draft: e.target.value,
                    })
                  }
                  className="input-minimal text-[11px] font-mono"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={savingPreset}
                    onClick={() => void handleOptimizeWeights()}
                    className="btn-primary px-3 py-1.5 text-[11px]"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Optimize FSRS-6 Parameters</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingPreset}
                    onClick={() => void handleSaveCustomWeights()}
                    className="btn-outline-ink px-3 py-1.5 text-[11px]"
                  >
                    Apply Custom 21 Weights
                  </button>
                  <button
                    type="button"
                    disabled={savingPreset}
                    onClick={() => void handleResetDefaultWeights()}
                    className="btn-outline-ink px-3 py-1.5 text-[11px]"
                  >
                    Reset FSRS-6 Defaults
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="card-crisp p-5 bg-[#FBFBF8] space-y-3">
          <h3 className="font-serif text-base font-bold text-[#111111]">
            {isEn
              ? "Offline Exports & Audit Reports"
              : "অফলাইন এক্সপোর্ট ও অডিট রিপোর্ট"}
          </h3>
          <p className="text-xs text-[#52525B]">
            Download your 2024–2027 Red-Pen Errata checklist, raw FSRS-6 review
            logs for optimization, or full unlocked deck JSON.
          </p>
          <div className="flex flex-col gap-2">
            <a
              href="/api/bcs/constitution/export?format=redpen_md"
              className="btn-outline-ink text-xs py-2 px-3 justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#DC2626]" />
                <span>2024–2027 Red-Pen Living-Law Checklist (.md)</span>
              </span>
              <Download className="w-3.5 h-3.5" />
            </a>
            <a
              href="/api/bcs/constitution/export?format=revlogs_csv"
              className="btn-outline-ink text-xs py-2 px-3 justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" />
                <span>FSRS-6 Revlogs Dataset (.csv)</span>
              </span>
              <Download className="w-3.5 h-3.5" />
            </a>
            <a
              href="/api/bcs/constitution/export?format=constitution_json"
              className="btn-outline-ink text-xs py-2 px-3 justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <Download className="w-4 h-4 text-[#1D4ED8]" />
                <span>Full Constitution Backup (.json)</span>
              </span>
              <Download className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
