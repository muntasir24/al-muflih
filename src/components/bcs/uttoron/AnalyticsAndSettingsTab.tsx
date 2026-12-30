"use client";

import { useState } from "react";
import {
  Download,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  TOTAL_UTTORON_CARD_BUDGET,
  UTTORON_SUBJECT_TRACKS,
} from "@/lib/bcs/uttoron-syllabus";
import type { UttoronWorkspacePayload } from "@/lib/bcs/uttoron-types";
import { FsrsHowItWorksCard } from "./FsrsHowItWorksCard";
import { SectionGuideBanner } from "./SectionGuideBanner";

interface AnalyticsAndSettingsTabProps {
  data: UttoronWorkspacePayload;
  onRefresh: () => Promise<void>;
}

export function AnalyticsAndSettingsTab({
  data,
  onRefresh,
}: AnalyticsAndSettingsTabProps) {
  const { preset, stats } = data;

  const [drCore, setDrCore] = useState(preset.desiredRetentionCore);
  const [drConf, setDrConf] = useState(preset.desiredRetentionConfusion);
  const [maxIvl, setMaxIvl] = useState(preset.maximumInterval);
  const [dailyNewCap, setDailyNewCap] = useState(preset.dailyNewCardsCap);
  const [startDate, setStartDate] = useState(preset.campaignStartDate);
  const [monthsTarget, setMonthsTarget] = useState(preset.campaignMonthsTarget);
  const [ramadanMode, setRamadanMode] = useState(preset.ramadanMode);
  const [backlogMode, setBacklogMode] = useState(preset.backlogRecoveryMode);
  const [holidaysText, setHolidaysText] = useState(
    preset.holidayDates.join(", ")
  );
  const baseWeightsText = preset.weights.join(", ");
  const [weightsOverride, setWeightsOverride] = useState<{
    base: string;
    draft: string;
  } | null>(null);
  const weightsText =
    weightsOverride?.base === baseWeightsText
      ? weightsOverride.draft
      : baseWeightsText;
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const maxDue = Math.max(1, ...stats.forecast14Days.map((d) => d.dueCount));

  async function savePreset(payload: Record<string, unknown>) {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/bcs/uttoron/preset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        optimization?: { adopted: boolean; message: string };
      };
      if (!res.ok) throw new Error(json.error ?? "Failed to update preset.");
      if (json.optimization) {
        setMsg({
          ok: json.optimization.adopted,
          text: json.optimization.message,
        });
      } else {
        setMsg({ ok: true, text: "Saved Uttoron FSRS-6 settings to Neon!" });
      }
      await onRefresh();
    } catch (err) {
      setMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Save failed.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionGuideBanner
        badgeText="10–12 MONTH SURVIVAL ANALYTICS"
        titleBn="৭,২৬৯ কার্ডের সীমা, আগামী ১৪ দিনের কাজের চাপ এবং Dual FSRS-6 সেটিংস (৮৮% মূল + ৯০% কনফিউশন খাতা)"
        titleEn="Monitor your 7,269-card corpus budget, 14-day Exam-Shielded workload forecast & dual FSRS-6 settings"
        steps={[
          {
            step: "১. ৮৮% + ৯০% সুইট-স্পট",
            bn: "৮৮% Retention রাখলে পরীক্ষার দিন ৯৪% মনে থাকে; ৯৫%+ করলে রিভিউ দ্বিগুণ হয়ে বার্নআউট হয়।",
            en: "88% core DR yields ~94% exam-day recall while preventing the >95% review explosion.",
          },
          {
            step: "২. ১৪ দিনের লোড ব্যালান্সার",
            bn: "Weekly (০.৫০) ও Monthly (০.৩৫) পরীক্ষার দিনে অ্যাপ অটোমেটিক কার্ড কমিয়ে আশেপাশের দিনে সরিয়ে দেয়।",
            en: "Exam-Aware Load Balancer shifts reviews away from heavy Weekly (0.50), Monthly (0.35) & Eid (0.05) days.",
          },
          {
            step: "৩. ব্যাকলগ ও JSON ব্যাকআপ",
            bn: "কয়েকদিন মিস হলে 'Backlog Recovery' অন করুন এবং মাঝে মাঝে JSON Export করে ব্যাকআপ রাখুন।",
            en: "Toggle Backlog Recovery after missed days and download JSON backups anytime.",
          },
        ]}
      />

      {/* Top 4 Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-featured bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            TOTAL CORPUS BUDGET
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalActiveCards}
            <span className="text-xs text-[#52525B]">
              /{TOTAL_UTTORON_CARD_BUDGET}
            </span>
          </div>
          <div className="text-[11px] font-mono text-[#16A34A] mt-1">
            Confusion Khata: {stats.confusionCardsCount} · Core:{" "}
            {stats.coreCardsCount}
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            PREDICTED &amp; TRUE RETENTION
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#16A34A] mt-1">
            {stats.averagePredictedRecall}%
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            True:{" "}
            {stats.trueRetentionPct !== null
              ? `${stats.trueRetentionPct}% (${stats.trueRetentionSampleSize} rev)`
              : "Collecting cross-day reviews"}{" "}
            · {stats.matureCardsCount} mature
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            155 COMBINED + 347 FOUNDATION
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.lecturesCompletedCount}/{stats.lecturesTotalCount}
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            Foundation: {stats.totalFoundationVideosCleared}/347 · 🔴{" "}
            {stats.redTopicsCount} · 🟡 {stats.yellowTopicsCount} · 🟢{" "}
            {stats.greenTopicsCount}
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            FSRS-6 REVIEWS &amp; LEECHES
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalReviewsAllTime}
          </div>
          <div className="text-[11px] font-mono text-[#DC2626] mt-1">
            Leech Repairs Needed: {stats.leechCount}
          </div>
        </div>
      </section>

      {/* 14-Day Forecast Chart */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <span className="text-xs font-mono font-extrabold uppercase flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#16A34A]" />
            <span>14-DAY EXAM-SHIELDED FSRS-6 WORKLOAD FORECAST</span>
          </span>
          <span className="text-[11px] font-mono text-[#52525B]">
            Yellow/Red bars = Shielded Exam/Holiday Days (Load Balancer reduces due spikes)
          </span>
        </div>

        <div className="grid grid-cols-14 gap-1.5 items-end h-36 pt-4">
          {stats.forecast14Days.map((d) => {
            const pct = Math.round((d.dueCount / maxDue) * 100);
            const shielded = d.dayWeight < 0.8;
            return (
              <div
                key={d.dayOffset}
                className="flex flex-col items-center justify-end h-full gap-1"
                title={`${d.dateIso}: ${d.dueCount} due | weight=${d.dayWeight}${
                  d.examLabel ? ` | ${d.examLabel}` : ""
                }`}
              >
                <span className="text-[9px] font-mono font-bold text-[#111111]">
                  {d.dueCount > 0 ? d.dueCount : ""}
                </span>
                <div
                  style={{ height: `${Math.max(4, pct)}%` }}
                  className={`w-full border border-[#111111] ${
                    d.dayOffset === 0
                      ? "bg-[#16A34A]"
                      : shielded
                      ? "bg-[#FACC15]"
                      : "bg-[#BBF7D0]"
                  }`}
                />
                <span className="text-[8px] font-mono text-[#52525B] truncate max-w-full">
                  {d.dayOffset === 0 ? "Now" : d.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subject Corpus Budget Thermometers */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="text-xs font-mono font-extrabold uppercase pb-2 border-b border-[#E4E4DF]">
          SUBJECT-BY-SUBJECT CARD BUDGET THERMOMETER (7,269 TARGET)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {UTTORON_SUBJECT_TRACKS.map((s) => {
            const sc = stats.subjectCounts[s.slug];
            const count = sc?.activeCards ?? 0;
            const pct = Math.min(100, Math.round((count / s.totalCorpusBudget) * 100));
            return (
              <div
                key={s.slug}
                className="p-3 border border-[#111111] bg-[#FBFBF8] space-y-1.5"
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="font-bangla">{s.nameBn}</span>
                  <span className="font-mono text-[11px]">
                    {count}/{s.totalCorpusBudget}
                  </span>
                </div>
                <div className="w-full h-2 bg-white border border-[#111111]">
                  <div
                    className="h-full bg-[#16A34A]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[10px] font-mono text-[#52525B]">
                  Confusion Khata: {sc?.confusionCards ?? 0} · Classes:{" "}
                  {sc?.lecturesCompleted ?? 0}/{sc?.lecturesTotal ?? 0}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete FSRS-6 Workflow Explainer */}
      <FsrsHowItWorksCard />

      {/* Dual FSRS-6 Settings */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-[#E4E4DF]">
          <SlidersHorizontal className="w-4 h-4 text-[#16A34A]" />
          <span className="text-xs font-mono font-extrabold uppercase">
            DUAL FSRS-6 SCHEDULER SETTINGS &amp; 21-PARAMETER WEIGHTS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Core Desired Retention ({Math.round(drCore * 100)}% • Sweet Spot 88%)
            </label>
            <input
              type="range"
              min={0.78}
              max={0.95}
              step={0.01}
              value={drCore}
              onChange={(e) => setDrCore(Number(e.target.value))}
              className="w-full accent-[#16A34A]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Confusion Khata DR ({Math.round(drConf * 100)}% • Recommended 90%)
            </label>
            <input
              type="range"
              min={0.82}
              max={0.96}
              step={0.01}
              value={drConf}
              onChange={(e) => setDrConf(Number(e.target.value))}
              className="w-full accent-[#DC2626]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Max Interval (Days • Default 180d)
            </label>
            <input
              type="number"
              min={30}
              max={365}
              value={maxIvl}
              onChange={(e) => setMaxIvl(Number(e.target.value) || 180)}
              className="input-minimal font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Daily New Card Cap (15–30)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={dailyNewCap}
              onChange={(e) => setDailyNewCap(Number(e.target.value) || 30)}
              className="input-minimal font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Campaign Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-minimal font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Target Horizon (Months: 10–12)
            </label>
            <input
              type="number"
              min={6}
              max={18}
              value={monthsTarget}
              onChange={(e) => setMonthsTarget(Number(e.target.value) || 12)}
              className="input-minimal font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-xs font-bold">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={ramadanMode}
              onChange={(e) => setRamadanMode(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
            <span>Ramadan Mode (Morning FSRS + 25 new/day cap)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={backlogMode}
              onChange={(e) => setBacklogMode(e.target.checked)}
              className="w-4 h-4 accent-[#D97706]"
            />
            <span>Backlog Recovery Mode (0 new · Descending R · 250 cap)</span>
          </label>
        </div>

        <div>
          <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
            Holiday / Eid Shield Dates (Comma-separated ISO YYYY-MM-DD, weight = 0.05)
          </label>
          <input
            type="text"
            value={holidaysText}
            onChange={(e) => setHolidaysText(e.target.value)}
            className="input-minimal font-mono text-xs"
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-[10px] font-mono uppercase text-[#52525B]">
              21 FSRS-6 Weights (Rust fsrs-rs Optimizer &amp; Log-Loss Safety Gate)
            </label>
            {preset.lastOptimizedAt && (
              <span className="text-[10px] font-mono text-[#15803D] font-bold">
                Last Optimized: {preset.lastOptimizedAt.slice(0, 10)} (
                {preset.optimizedRevlogCount} revlogs)
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#52525B]">
            Click Optimize monthly once 16+ multi-day reviews exist; Anki&apos;s
            log-loss safety gate retains your current weights if candidate
            weights do not improve fit. Never copy another user&apos;s weights.
          </p>
          <textarea
            rows={2}
            value={weightsText}
            onChange={(e) =>
              setWeightsOverride({
                base: baseWeightsText,
                draft: e.target.value,
              })
            }
            className="input-minimal font-mono text-[11px]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void savePreset({ optimizeWeights: true })}
              className="btn-primary px-4 py-1.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Optimize FSRS-6 Parameters</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                const parsedWeights = weightsText
                  .split(/[,\s]+/)
                  .map((s) => Number(s.trim()))
                  .filter((n) => Number.isFinite(n));
                void savePreset({ weights: parsedWeights });
              }}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              Apply Custom 21 Weights
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void savePreset({ resetDefaultWeights: true })}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default Weights</span>
            </button>
          </div>
        </div>

        {msg && (
          <p
            className={`text-xs font-bold ${
              msg.ok ? "text-[#15803D]" : "text-[#DC2626]"
            }`}
          >
            {msg.text}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4E4DF]">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                const holidays = holidaysText
                  .split(/[,\s]+/)
                  .map((s) => s.trim())
                  .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
                void savePreset({
                  desiredRetentionCore: drCore,
                  desiredRetentionConfusion: drConf,
                  maximumInterval: maxIvl,
                  dailyNewCardsCap: dailyNewCap,
                  campaignStartDate: startDate,
                  campaignMonthsTarget: monthsTarget,
                  ramadanMode,
                  backlogRecoveryMode: backlogMode,
                  holidayDates: holidays,
                });
              }}
              className="btn-primary px-5 py-2 text-xs"
            >
              {saving ? <AlMuflihSpinner size="xs" invert /> : "Save FSRS-6 Settings"}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="/api/bcs/uttoron/export?format=revlogs_csv"
              className="btn-outline-ink px-3 py-2 text-xs"
            >
              <Download className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Export revlogs.csv</span>
            </a>
            <a
              href="/api/bcs/uttoron/export"
              className="btn-secondary px-4 py-2 text-xs"
            >
              <Download className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Export Full JSON Backup</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
