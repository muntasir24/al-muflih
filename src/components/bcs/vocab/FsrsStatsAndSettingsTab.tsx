"use client";

import { useState } from "react";
import {
  Download,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type {
  VocabPresetDTO,
  VocabStatsDTO,
} from "@/lib/bcs/types";

interface FsrsStatsAndSettingsTabProps {
  preset: VocabPresetDTO;
  stats: VocabStatsDTO;
  onRefresh: () => Promise<void>;
}

export function FsrsStatsAndSettingsTab({
  preset,
  stats,
  onRefresh,
}: FsrsStatsAndSettingsTabProps) {
  const [retention, setRetention] = useState(preset.desiredRetention);
  const [startDate, setStartDate] = useState(preset.campaignStartDate);
  const [backlogMode, setBacklogMode] = useState(preset.backlogRecoveryMode);
  const [customWeightsText, setCustomWeightsText] = useState(
    preset.weights.join(", ")
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const maxDue = Math.max(
    1,
    ...stats.forecast14Days.map((d) => d.dueCount)
  );

  async function savePreset(payload: Record<string, unknown>) {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/bcs/vocab/preset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to update FSRS-6 preset.");
      }
      setMsg({ ok: true, text: "Saved FSRS-6 preset to Neon PostgreSQL 18!" });
      await onRefresh();
    } catch (err) {
      setMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Update failed.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 4 Master 300-Day Outcome Meters */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-featured bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            VOCABULARY BANK
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalNotes}
            <span className="text-xs text-[#52525B]">/2,100</span>
          </div>
          <div className="text-[11px] font-mono text-[#16A34A] mt-1">
            Avg Recall: {stats.averagePredictedRecall}% · {stats.totalCards}{" "}
            cards
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            KHATA &amp; 14D+ SYN/ANT
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.synAntUnlockedCount}
            <span className="text-xs text-[#52525B]"> unlocked</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            {stats.khataSessionsCompleted} Khata strengthening sessions
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            WRITTEN OUTPUT
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalSentencesWritten}
            <span className="text-xs text-[#52525B]">/960</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            {stats.totalWeekendDrills}/43 weekly Written drills
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            MATURE MEMORY (S ≥ 21D)
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.matureCardsCount}
            <span className="text-xs text-[#52525B]"> mature</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            {stats.totalReviewsAllTime} FSRS-6 reviews · {stats.leechCount}{" "}
            leeches
          </div>
        </div>
      </section>

      {/* 14-Day Forecast Chart */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <span className="text-xs font-mono font-extrabold uppercase">
            14-DAY FSRS-6 DUE WORKLOAD FORECAST
          </span>
          <span className="text-[11px] font-mono text-[#52525B]">
            Mature (S ≥ 21d): {stats.matureCardsCount} · Leech Alerts:{" "}
            {stats.leechCount}
          </span>
        </div>
        <p className="text-[11px] text-[#52525B]">
          Shows how many flashcards are scheduled each day over the next 2
          weeks so you can spot spikes early.
        </p>

        <div className="grid grid-cols-14 gap-1.5 items-end h-32 pt-4">
          {stats.forecast14Days.map((d) => {
            const pct = Math.round((d.dueCount / maxDue) * 100);
            return (
              <div
                key={d.dayOffset}
                className="flex flex-col items-center justify-end h-full gap-1"
                title={`${d.label}: ${d.dueCount} due cards`}
              >
                <span className="text-[9px] font-mono font-bold text-[#111111]">
                  {d.dueCount > 0 ? d.dueCount : ""}
                </span>
                <div
                  style={{ height: `${Math.max(4, pct)}%` }}
                  className={`w-full border border-[#111111] ${
                    d.dayOffset === 0 ? "bg-[#16A34A]" : "bg-[#BBF7D0]"
                  }`}
                />
                <span className="text-[8px] font-mono text-[#52525B] truncate max-w-full">
                  {d.dayOffset === 0 ? "Now" : d.label.slice(3)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* FSRS-6 Preset Controls & Backups */}
      <section className="card-crisp bg-white p-5 space-y-5">
        <div className="flex items-center gap-2 pb-2 border-b border-[#E4E4DF]">
          <SlidersHorizontal className="w-4 h-4 text-[#16A34A]" />
          <span className="text-xs font-mono font-extrabold uppercase">
            FSRS-6 SCHEDULER SETTINGS &amp; PERSONAL WEIGHTS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Desired Retention ({Math.round(retention * 100)}% — Sweet Spot:
              87%)
            </label>
            <input
              type="range"
              min={0.75}
              max={0.95}
              step={0.01}
              value={retention}
              onChange={(e) => setRetention(Number(e.target.value))}
              className="w-full accent-[#16A34A]"
            />
            {retention > 0.91 && (
              <p className="text-[10px] text-[#DC2626] font-bold mt-1">
                Warning: &gt;91% retention doubles daily review load!
              </p>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              10-Month Campaign Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-minimal font-mono text-xs"
            />
          </div>

          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={backlogMode}
                onChange={(e) => setBacklogMode(e.target.checked)}
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>Backlog Recovery (0 new · 110 max/day)</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void savePreset({
                desiredRetention: retention,
                campaignStartDate: startDate,
                backlogRecoveryMode: backlogMode,
              })
            }
            className="btn-primary px-5 py-2 text-xs"
          >
            {saving && <AlMuflihSpinner size="xs" invert />}
            <span>Save Retention &amp; Campaign Settings</span>
          </button>

          <a
            href="/api/bcs/vocab/export?format=revlogs_csv"
            className="btn-secondary px-4 py-2 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export revlogs.csv</span>
          </a>

          <a
            href="/api/bcs/vocab/export?format=khata_json"
            className="btn-outline-ink px-4 py-2 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup Note Khata (JSON)</span>
          </a>
        </div>

        {/* Optional Personalized 21-Weight Updater */}
        <div className="pt-4 border-t border-[#E4E4DF] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-[#111111]">
                21 FSRS-6 Weights (Validated &amp; Log-Loss Safety Gated)
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-mono font-bold border ${
                  stats.totalReviewsAllTime >= 1000
                    ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                    : "bg-[#FFFDF0] border-[#111111] text-[#111111]"
                }`}
              >
                {stats.totalReviewsAllTime.toLocaleString()} / 1,000 REVIEWS
              </span>
            </div>
            <button
              type="button"
              onClick={() => void savePreset({ resetDefaultWeights: true })}
              className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#52525B] hover:text-[#111111] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Default Weights</span>
            </button>
          </div>
          <p className="text-[11px] text-[#52525B]">
            {stats.totalReviewsAllTime < 1000
              ? "Strategy Rule: Keep the default 21 FSRS-6 weights above until you pass 1,000+ logged reviews in Month 2+ (optimizing too early overfits noisy beginner data)."
              : "1,000+ reviews reached! You may optimize once per month using revlogs.csv — our binary cross-entropy log-loss safety gate rejects any weights that perform worse than your current set."}
          </p>
          <textarea
            rows={2}
            value={customWeightsText}
            onChange={(e) => setCustomWeightsText(e.target.value)}
            className="input-minimal font-mono text-[11px]"
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              const arr = customWeightsText
                .split(/[\s,]+/)
                .map((x) => Number(x.trim()))
                .filter((x) => !Number.isNaN(x));
              void savePreset({ weights: arr });
            }}
            className="btn-outline-ink px-4 py-1.5 text-xs"
          >
            Validate &amp; Apply 21 Weights
          </button>
        </div>

        {msg && (
          <div
            className={`p-3 border text-xs font-bold flex items-center gap-2 ${
              msg.ok
                ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
            }`}
          >
            {msg.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{msg.text}</span>
          </div>
        )}
      </section>
    </div>
  );
}
