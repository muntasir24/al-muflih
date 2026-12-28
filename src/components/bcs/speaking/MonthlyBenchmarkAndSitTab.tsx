"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { buildMonthlyBenchmarkPrompt } from "@/lib/bcs/speaking-prompts";
import {
  INTROVERT_RUNGS,
  MONTHLY_SPEAKING_TARGETS,
  UNSEEN_BENCHMARK_PROMPTS,
  type SpeakingBenchmarkDTO,
  type SpeakingCampaignInfo,
  type SpeakingStatsDTO,
} from "@/lib/bcs/speaking-types";

interface MonthlyBenchmarkAndSitTabProps {
  todayLogical: string;
  campaign: SpeakingCampaignInfo;
  comfortRung: number;
  stats: SpeakingStatsDTO;
  benchmarks: SpeakingBenchmarkDTO[];
  onUpdateRung: (rung: number) => void;
  onRefresh: () => Promise<void>;
}

function fmtClock(secs: number): string {
  const m = Math.floor(Math.max(0, secs) / 60);
  const s = Math.max(0, secs) % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MonthlyBenchmarkAndSitTab({
  todayLogical,
  comfortRung,
  stats,
  benchmarks,
  onUpdateRung,
  onRefresh,
}: MonthlyBenchmarkAndSitTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  // 2-Min Benchmark Timer
  const [benchSecs, setBenchSecs] = useState(120);
  const [benchRunning, setBenchRunning] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Form State
  const [benchmarkMonth, setBenchmarkMonth] = useState(todayLogical.slice(0, 7));
  const [promptUsed, setPromptUsed] = useState<string>(
    UNSEEN_BENCHMARK_PROMPTS[0]
  );
  const [totalWords, setTotalWords] = useState("");
  const [pauses2s, setPauses2s] = useState("");
  const [fillersPerMin, setFillersPerMin] = useState("");
  const [errorFreePct, setErrorFreePct] = useState("");
  const [humanMocks, setHumanMocks] = useState("0");
  const [comfortScore, setComfortScore] = useState("3");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!benchRunning) return;
    const id = setInterval(() => {
      setBenchSecs((p) => {
        if (p <= 1) {
          setBenchRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [benchRunning]);

  async function copyCounterPrompt() {
    try {
      await navigator.clipboard.writeText(
        buildMonthlyBenchmarkPrompt(promptUsed)
      );
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      // ignore
    }
  }

  async function handleSaveBenchmark(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/bcs/speaking/monthly-benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          benchmarkMonth,
          benchmarkDate: todayLogical,
          promptUsed,
          totalWords2Min: totalWords ? Number(totalWords) : null,
          midClausePauses2s: pauses2s ? Number(pauses2s) : null,
          fillersPerMin: fillersPerMin ? Number(fillersPerMin) : null,
          errorFreeClausePct: errorFreePct ? Number(errorFreePct) : null,
          humanMocksCompletedThisMonth: Number(humanMocks) || 0,
          comfortScore1To5: Number(comfortScore) || 3,
          notes: notes.trim() || null,
        }),
      });
      if (res.ok) {
        setSavedMsg(`Saved Monthly 2-Min Benchmark for ${benchmarkMonth}!`);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  const autoWpm =
    totalWords && Number(totalWords) > 0
      ? Math.round(Number(totalWords) / 2)
      : null;

  return (
    <div className="space-y-6">
      {/* 4 Top 300-Day Outcome Meters */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-featured bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            ACTIVE SPEAKING VOLUME
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.estimatedSpeakingHours}h
            <span className="text-xs text-[#52525B]">/125h</span>
          </div>
          <div className="text-[11px] font-mono text-[#16A34A] mt-1">
            {stats.totalSessionsCompleted} completed Viva sessions
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            OFFICER SPEECH RATE
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.latestWpm ?? "—"}
            <span className="text-xs text-[#52525B]"> WPM</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            Month 10 Target: 115–130 WPM
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            SPACED ERRORS MASTERED
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalMasteredErrors}
            <span className="text-xs text-[#52525B]"> mastered</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            {stats.totalActiveErrors} active in +1d→+60d loop
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            STAR &amp; HUMAN MOCKS
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.starStoriesCompleted}/15
            <span className="text-xs text-[#52525B]"> STAR</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            {stats.identityCardsCompleted}/4 Identity · {stats.totalHumanMocks}{" "}
            human mocks
          </div>
        </div>
      </section>

      {/* Monthly 2-Minute Objective Audio Benchmark */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold uppercase">
              MONTHLY 5-MIN OBJECTIVE BENCHMARK (1ST OF MONTH • NO AI BAND SCORES)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            <a
              href="/api/bcs/speaking/export?format=viva_md"
              className="text-[#16A34A] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              <span>Export STAR &amp; Fixes (.md)</span>
            </a>
            <a
              href="/api/bcs/speaking/export?format=speaking_json"
              className="text-[#52525B] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              <span>JSON Backup</span>
            </a>
          </div>
        </div>

        <div className="p-3 bg-[#FFFDF0] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bangla">
          <div>
            <strong>{isEn ? "Step 1 (2m):" : "ধাপ ১ (২ মি):"}</strong>{" "}
            {isEn
              ? "Pick 1 unseen prompt below, hit Start 2:00, and record a 2-minute phone voice memo without prep."
              : "নিচের ১টি অদেখা প্রশ্ন নিয়ে Start 2:00 চেপে প্রস্তুতি ছাড়াই ফোনে ২ মিনিট রেকর্ড করুন।"}
          </div>
          <div>
            <strong>{isEn ? "Step 2 (2m):" : "ধাপ ২ (২ মি):"}</strong>{" "}
            {isEn
              ? "Upload the .m4a clip to Gemini 4 Neon with the Verbatim Counter Prompt (counts real WPM & clauses—zero fake scores!)."
              : ".m4a ফাইলটি Gemini 4 Neon-এ দিয়ে Verbatim Counter Prompt পেস্ট করলে আসল শব্দসংখ্যা ও ভুলহীন বাক্যের % বের করে দেবে।"}
          </div>
          <div>
            <strong>{isEn ? "Step 3 (1m):" : "ধাপ ৩ (১ মি):"}</strong>{" "}
            {isEn
              ? "Enter Total Words below (Al-Muflih computes your WPM) and save your Month 0 → Month 10 climb."
              : "নিচে মোট শব্দ সংখ্যা লিখে সেভ করুন—সাইট নিজেই আপনার WPM ও উন্নতি হিসাব করবে।"}
          </div>
        </div>

        {/* 2:00 Stopwatch + Prompt Picker */}
        <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[240px] space-y-1">
            <label className="block text-[10px] font-mono uppercase text-[#52525B]">
              Unseen Benchmark Question
            </label>
            <select
              value={promptUsed}
              onChange={(e) => setPromptUsed(e.target.value)}
              className="input-minimal text-xs py-1.5"
            >
              {UNSEEN_BENCHMARK_PROMPTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span className="text-lg font-extrabold text-[#16A34A]">
              {fmtClock(benchSecs)}
            </span>
            <button
              type="button"
              onClick={() => setBenchRunning((r) => !r)}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              {benchRunning ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{benchRunning ? "Pause" : "Start 2:00"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBenchRunning(false);
                setBenchSecs(120);
              }}
              className="p-1.5 border border-[#111111] bg-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void copyCounterPrompt()}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              {copiedPrompt ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedPrompt
                  ? "Copied Counter Prompt!"
                  : "Copy Neon Verbatim Counter Prompt"}
              </span>
            </button>
          </div>
        </div>

        {/* Target Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse border border-[#111111]">
            <thead className="bg-[#FBFBF8] border-b-2 border-[#111111] font-mono text-[10px] uppercase">
              <tr>
                <th className="p-2.5">Objective Metric</th>
                <th className="p-2.5">Month 0</th>
                <th className="p-2.5">Month 3</th>
                <th className="p-2.5">Month 6</th>
                <th className="p-2.5">Month 10 Ready</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4DF]">
              {MONTHLY_SPEAKING_TARGETS.map((r) => (
                <tr key={r.key}>
                  <td className="p-2.5 font-bold text-[#111111]">{r.label}</td>
                  <td className="p-2.5 font-mono text-[#52525B]">{r.m0}</td>
                  <td className="p-2.5 font-mono">{r.m3}</td>
                  <td className="p-2.5 font-mono">{r.m6}</td>
                  <td className="p-2.5 font-mono font-bold text-[#15803D]">
                    {r.m10}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Log Monthly Benchmark Form */}
        <form
          onSubmit={handleSaveBenchmark}
          className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3"
        >
          <div className="text-[11px] font-mono font-bold uppercase text-[#111111]">
            Log Monthly Benchmark Numbers{" "}
            {autoWpm !== null && (
              <span className="text-[#16A34A] ml-2">
                → Computed Speed: {autoWpm} WPM
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Month
              </label>
              <input
                type="month"
                value={benchmarkMonth}
                onChange={(e) => setBenchmarkMonth(e.target.value)}
                required
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                2-Min Total Words
              </label>
              <input
                type="number"
                value={totalWords}
                onChange={(e) => setTotalWords(e.target.value)}
                placeholder="220"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                &gt;2s Freezes
              </label>
              <input
                type="number"
                value={pauses2s}
                onChange={(e) => setPauses2s(e.target.value)}
                placeholder="3"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Fillers / Min
              </label>
              <input
                type="number"
                step="0.5"
                value={fillersPerMin}
                onChange={(e) => setFillersPerMin(e.target.value)}
                placeholder="4.5"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Error-Free %
              </label>
              <input
                type="number"
                step="1"
                value={errorFreePct}
                onChange={(e) => setErrorFreePct(e.target.value)}
                placeholder="65"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Human Mocks
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={humanMocks}
                onChange={(e) => setHumanMocks(e.target.value)}
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={comfortScore}
              onChange={(e) => setComfortScore(e.target.value)}
              className="input-minimal text-xs font-mono py-1.5 w-auto"
            >
              <option value="1">Calmness 1/5 (Very Nervous)</option>
              <option value="2">Calmness 2/5 (Shaky)</option>
              <option value="3">Calmness 3/5 (Steady)</option>
              <option value="4">Calmness 4/5 (Composed)</option>
              <option value="5">Calmness 5/5 (Officer Poise)</option>
            </select>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Note top 2 remaining slips or human mock takeaway..."
              className="input-minimal text-xs py-1.5 flex-1 min-w-[200px]"
            />
            <button
              type="submit"
              disabled={saving}
              className="btn-primary px-4 py-2 text-xs"
            >
              {saving ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>Save Monthly Benchmark</span>
            </button>
          </div>

          {savedMsg && (
            <div className="text-xs font-bold text-[#15803D] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedMsg}</span>
            </div>
          )}
        </form>

        {benchmarks.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {benchmarks.map((b) => (
              <div
                key={b.id}
                className="p-3 bg-[#ECFDF3]/45 border border-[#16A34A] text-xs space-y-1 font-mono"
              >
                <div className="flex items-center justify-between font-extrabold text-[#111111]">
                  <span>{b.benchmarkMonth}</span>
                  <span className="text-[10px] text-[#52525B]">
                    Calm: {b.comfortScore1To5 ?? "—"}/5
                  </span>
                </div>
                <div className="text-[11px] text-[#111111]">
                  {b.speechRateWpm ?? "—"} WPM · Freezes:{" "}
                  {b.midClausePauses2s ?? "—"} · Error-Free:{" "}
                  {b.errorFreeClausePct ?? "—"}%
                </div>
                <div className="text-[11px] text-[#15803D]">
                  Fillers/m: {b.fillersPerMin ?? "—"} · Human Mocks:{" "}
                  {b.humanMocksCompletedThisMonth}
                </div>
                {b.notes && (
                  <p className="font-sans text-[11px] text-[#52525B] pt-1">
                    {b.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5-Rung Introvert Desensitization Selector & Human Mock Tracker */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold uppercase">
              INTROVERT 5-RUNG COMFORT LADDER (CLICK TO SET YOUR ACTIVE RUNG)
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#52525B]">
            Months 6–10 Transfer Goal: 1–2 Human Mocks/Month
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
          {INTROVERT_RUNGS.map((r) => {
            const active = comfortRung === r.rung;
            return (
              <button
                key={r.rung}
                type="button"
                onClick={() => onUpdateRung(r.rung)}
                className={`p-3 border-2 text-left cursor-pointer transition-colors flex flex-col justify-between gap-1.5 ${
                  active
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : "bg-[#FBFBF8] border-[#E4E4DF] hover:border-[#111111]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                    <span className={active ? "text-[#15803D]" : "text-[#52525B]"}>
                      {r.monthsLabel.toUpperCase()}
                    </span>
                    {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />}
                  </div>
                  <div className="font-extrabold text-[#111111] mt-1">
                    {isEn ? r.titleEn : r.titleBn}
                  </div>
                  <p className="text-[11px] text-[#52525B] mt-1 leading-snug">
                    {isEn ? r.descEn : r.descBn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
