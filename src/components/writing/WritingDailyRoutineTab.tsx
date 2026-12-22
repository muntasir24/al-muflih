"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  Rocket,
  ShieldAlert,
} from "lucide-react";
import {
  EMERGENCY_FLOOR_META,
  getDayKeyForLogicalDate,
  PRACTICE_TIERS,
  WEEKLY_INTERLEAVED_MATRIX,
} from "@/lib/writing/blueprint-data";
import type {
  DayTemplateKey,
  WritingGenre,
  WritingSettingsDTO,
  WritingWorkspacePayload,
} from "@/lib/writing/types";
import type { WritingTab } from "./WritingWorkspace";

interface Props {
  data: WritingWorkspacePayload;
  onRefresh: () => Promise<void>;
  onJumpTab: (tab: WritingTab) => void;
  onLaunchFocus: (genre: WritingGenre, baseline?: boolean) => void;
  onUpdateSettings: (patch: Partial<WritingSettingsDTO>) => Promise<void>;
}

export function WritingDailyRoutineTab({
  data,
  onRefresh,
  onJumpTab,
  onLaunchFocus,
  onUpdateSettings,
}: Props) {
  const defaultDay =
    data.todaySession?.dayTemplate ??
    getDayKeyForLogicalDate(data.todayLogical);
  const [selectedDay, setSelectedDay] = useState<DayTemplateKey>(defaultDay);
  const [editorialSource, setEditorialSource] = useState(
    data.todaySession?.editorialSource ?? ""
  );
  const [sentenceFrame, setSentenceFrame] = useState(
    data.todaySession?.sentenceFrame ?? ""
  );
  const [savingSession, setSavingSession] = useState(false);

  // Quick-add Fact & Collocation from Block 1
  const [factHeadline, setFactHeadline] = useState("");
  const [factBody, setFactBody] = useState("");
  const [factDomain, setFactDomain] = useState("Policy & Economy");
  const [colBn, setColBn] = useState("");
  const [colEn, setColEn] = useState("");
  const [quickStatus, setQuickStatus] = useState<string | null>(null);

  // Habit & Handwriting settings
  const [ifThenCue, setIfThenCue] = useState(data.settings.ifThenCue);
  const [floorCue, setFloorCue] = useState(data.settings.floorCue);
  const [recoveryCue, setRecoveryCue] = useState(data.settings.recoveryCue);
  const [wpp, setWpp] = useState(data.settings.wordsPerPage);
  const [savingCues, setSavingCues] = useState(false);

  const dayMeta =
    WEEKLY_INTERLEAVED_MATRIX.find((d) => d.dayKey === selectedDay) ??
    WEEKLY_INTERLEAVED_MATRIX[0];
  const tierMeta = PRACTICE_TIERS[data.settings.tier];
  const s = data.todaySession;

  const saveSessionPatch = async (patch: Record<string, unknown>) => {
    setSavingSession(true);
    try {
      const res = await fetch("/api/writing/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: data.todayLogical,
          dayTemplate: selectedDay,
          ...patch,
        }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setSavingSession(false);
    }
  };

  const handleQuickAddFact = async () => {
    if (!factHeadline.trim() || !factBody.trim()) return;
    const res = await fetch("/api/writing/data-bank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: factDomain,
        headline: factHeadline.trim(),
        verifiedFacts: factBody.trim(),
        sourceCitation: editorialSource.trim() || "Editorial Mining",
        bcsApplication: "Focus Writing & Affairs",
      }),
    });
    if (res.ok) {
      setFactHeadline("");
      setFactBody("");
      setQuickStatus("Saved fact to Living Data Bank.");
      await onRefresh();
    }
  };

  const handleQuickAddCollocation = async () => {
    if (!colBn.trim() || !colEn.trim()) return;
    const res = await fetch("/api/writing/collocations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        banglaCue: colBn.trim(),
        englishTarget: colEn.trim(),
        domain: factDomain,
        sourceType: "editorial_mining",
      }),
    });
    if (res.ok) {
      setColBn("");
      setColEn("");
      setQuickStatus("Added collocation to FSRS-6 Deck.");
      await onRefresh();
    }
  };

  const handleSaveCues = async () => {
    setSavingCues(true);
    try {
      await onUpdateSettings({
        ifThenCue,
        floorCue,
        recoveryCue,
        wordsPerPage: wpp,
      });
    } finally {
      setSavingCues(false);
    }
  };

  const habitPct = Math.min(
    100,
    Math.round((data.habitDaysCompleted / 66) * 100)
  );
  const pagesFor500 = (500 / Math.max(80, wpp)).toFixed(1);
  const pagesFor100 = (100 / Math.max(80, wpp)).toFixed(2);

  return (
    <div className="space-y-6">
      {/* 15-Minute Emergency Floor Banner */}
      {s?.isFloorMode && (
        <section className="border-2 border-[#D97706] bg-[#FEF3C7] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-sm text-[#92400E]">
              <ShieldAlert className="w-4 h-4" />
              {EMERGENCY_FLOOR_META.title} (Active Today)
            </div>
            <button
              type="button"
              onClick={() => void saveSessionPatch({ isFloorMode: false })}
              className="border border-[#92400E] bg-white px-2.5 py-1 text-xs font-bold text-[#92400E] cursor-pointer"
            >
              Switch Back to Full {tierMeta.minutes}m
            </button>
          </div>
          <ul className="list-disc pl-5 text-xs text-[#78350F] space-y-1">
            {EMERGENCY_FLOOR_META.steps.map((st, idx) => (
              <li key={idx}>{st}</li>
            ))}
          </ul>
          <p className="text-[11px] font-mono text-[#92400E]">
            {EMERGENCY_FLOOR_META.rationale}
          </p>
        </section>
      )}

      {/* Weekly Interleaved Day Selector */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              4-Block Interleaved Routine — {tierMeta.label}
            </h2>
            <p className="text-xs text-[#52525B]">{tierMeta.cumulativeOutput}</p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchFocus("focus_250", true)}
            className="btn-outline-ink px-3 py-1.5 text-xs shrink-0"
          >
            <Rocket className="w-3.5 h-3.5 text-[#16A34A]" />
            Run Day-1 35m Baseline Diagnostic
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {WEEKLY_INTERLEAVED_MATRIX.map((d) => {
            const active = d.dayKey === selectedDay;
            return (
              <button
                key={d.dayKey}
                type="button"
                onClick={() => {
                  setSelectedDay(d.dayKey);
                  void saveSessionPatch({ dayTemplate: d.dayKey });
                }}
                className={`px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
                  active
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111] hover:border-[#111111]"
                }`}
              >
                {d.labelEn}
              </button>
            );
          })}
        </div>

        {/* 4 Blocks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Block 1 */}
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] font-bold bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] px-2 py-0.5">
                  BLOCK 1 • {tierMeta.blockMinutes[0]} MIN • INPUT
                </span>
                <h3 className="mt-1.5 text-sm font-extrabold text-[#111111]">
                  Active Bilingual Input &amp; Text Mining
                </h3>
              </div>
              <button
                type="button"
                disabled={savingSession}
                onClick={() =>
                  void saveSessionPatch({
                    block1InputDone: !(s?.block1InputDone ?? false),
                  })
                }
                className="cursor-pointer shrink-0"
                title="Toggle Block 1 Done"
              >
                {s?.block1InputDone ? (
                  <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
                ) : (
                  <Circle className="w-6 h-6 text-[#52525B]" />
                )}
              </button>
            </div>
            <p className="text-xs text-[#52525B]">
              Read 1 editorial (Daily Star / Prothom Alo / Economist). Extract{" "}
              <strong>2 policy facts</strong> + <strong>3 collocations</strong>{" "}
              + <strong>1 complex sentence frame</strong>.
            </p>
            <div className="space-y-2 pt-1">
              <input
                type="text"
                value={editorialSource}
                onChange={(e) => setEditorialSource(e.target.value)}
                placeholder="Editorial source (e.g. Daily Star — LDC 2029)"
                className="input-minimal text-xs"
              />
              <input
                type="text"
                value={sentenceFrame}
                onChange={(e) => setSentenceFrame(e.target.value)}
                placeholder="Complex sentence frame mined today..."
                className="input-minimal text-xs"
              />
              <button
                type="button"
                disabled={savingSession}
                onClick={() =>
                  void saveSessionPatch({ editorialSource, sentenceFrame })
                }
                className="btn-outline-ink px-3 py-1 text-xs"
              >
                Save Mining Notes
              </button>
            </div>
          </div>

          {/* Block 2 */}
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold bg-[#FACC15] border border-[#111111] text-[#111111] px-2 py-0.5">
                    BLOCK 2 • {tierMeta.blockMinutes[1]} MIN • TRANSLATION
                  </span>
                  <h3 className="mt-1.5 text-sm font-extrabold text-[#111111]">
                    {dayMeta.block2Title}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={savingSession}
                  onClick={() =>
                    void saveSessionPatch({
                      block2TranslationDone: !(
                        s?.block2TranslationDone ?? false
                      ),
                    })
                  }
                  className="cursor-pointer shrink-0"
                >
                  {s?.block2TranslationDone ? (
                    <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
                  ) : (
                    <Circle className="w-6 h-6 text-[#52525B]" />
                  )}
                </button>
              </div>
              <p className="text-xs text-[#52525B]">{dayMeta.block2Focus}</p>
            </div>
            <button
              type="button"
              onClick={() => onJumpTab("translation")}
              className="btn-emerald-flat px-3 py-2 text-xs w-full"
            >
              <span>Open Translation Lab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Block 3 */}
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold bg-[#111111] text-white px-2 py-0.5">
                    BLOCK 3 • {tierMeta.blockMinutes[2]} MIN • OUTPUT
                  </span>
                  <h3 className="mt-1.5 text-sm font-extrabold text-[#111111]">
                    {dayMeta.block3Title}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={savingSession}
                  onClick={() =>
                    void saveSessionPatch({
                      block3WritingDone: !(s?.block3WritingDone ?? false),
                    })
                  }
                  className="cursor-pointer shrink-0"
                >
                  {s?.block3WritingDone ? (
                    <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
                  ) : (
                    <Circle className="w-6 h-6 text-[#52525B]" />
                  )}
                </button>
              </div>
              <p className="text-xs text-[#52525B]">{dayMeta.block3Focus}</p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchFocus(dayMeta.block3Genre, false)}
              className="btn-emerald-flat px-3 py-2 text-xs w-full"
            >
              <span>Start Today&apos;s Timed Writing</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Block 4 */}
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold bg-white border border-[#111111] text-[#111111] px-2 py-0.5">
                    BLOCK 4 • {tierMeta.blockMinutes[3]} MIN • DWCF + FSRS
                  </span>
                  <h3 className="mt-1.5 text-sm font-extrabold text-[#111111]">
                    Hybrid DWCF Audit &amp; L1→L2 Collocations
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={savingSession}
                  onClick={() =>
                    void saveSessionPatch({
                      block4AuditDone: !(s?.block4AuditDone ?? false),
                    })
                  }
                  className="cursor-pointer shrink-0"
                >
                  {s?.block4AuditDone ? (
                    <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
                  ) : (
                    <Circle className="w-6 h-6 text-[#52525B]" />
                  )}
                </button>
              </div>
              <p className="text-xs text-[#52525B]">
                Run 4-domain self-audit + indirect DWCF error-coding, then clear
                your {data.dueCollocationIds.length} due L1→L2 collocation cards.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpTab("collocations")}
              className="btn-outline-ink px-3 py-2 text-xs w-full"
            >
              <span>
                Review Collocations ({data.dueCollocationIds.length} Due)
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Quick Editorial Mining Capture (Block 1 -> Data Bank & FSRS) */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#111111]">
            Block 1 Quick Capture: Save Fact &amp; Collocation
          </h3>
          {quickStatus && (
            <span className="text-xs font-mono font-bold text-[#16A34A]">
              {quickStatus}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-[#E4E4DF] p-3 space-y-2">
            <div className="text-xs font-bold text-[#111111]">
              + Add Verified Fact to Living Data Bank
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={factDomain}
                onChange={(e) => setFactDomain(e.target.value)}
                placeholder="Domain"
                className="input-minimal text-xs"
              />
              <input
                type="text"
                value={factHeadline}
                onChange={(e) => setFactHeadline(e.target.value)}
                placeholder="Headline (e.g. FY26 Remittance)"
                className="input-minimal text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={factBody}
              onChange={(e) => setFactBody(e.target.value)}
              placeholder="Exact number, date & constitutional link..."
              className="input-minimal text-xs"
            />
            <button
              type="button"
              onClick={() => void handleQuickAddFact()}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Save to Data Bank
            </button>
          </div>

          <div className="border border-[#E4E4DF] p-3 space-y-2">
            <div className="text-xs font-bold text-[#111111]">
              + Add L1→L2 Collocation to FSRS-6 Deck
            </div>
            <input
              type="text"
              value={colBn}
              onChange={(e) => setColBn(e.target.value)}
              placeholder="Bangla cue (e.g. দীর্ঘস্থায়ী সংকট)"
              className="input-minimal text-xs font-bangla"
            />
            <input
              type="text"
              value={colEn}
              onChange={(e) => setColEn(e.target.value)}
              placeholder="Target English (e.g. protracted predicament)"
              className="input-minimal text-xs"
            />
            <button
              type="button"
              onClick={() => void handleQuickAddCollocation()}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Enroll in FSRS Deck
            </button>
          </div>
        </div>
      </section>

      {/* 66-Day Habit Automaticity & If-Then Architecture */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-crisp bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#111111] flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#16A34A]" />
              66-Day Habit Automaticity (Lally et al., 2010)
            </h3>
            <span className="font-mono text-xs font-bold text-[#16A34A]">
              {habitPct}% ({data.habitDaysCompleted}/66)
            </span>
          </div>
          <div className="w-full h-4 border-2 border-[#111111] bg-[#FBFBF8] relative overflow-hidden">
            <div
              className="h-full bg-[#16A34A] transition-all"
              style={{ width: `${habitPct}%` }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-[#52525B]">
            <span>Day 1 Baseline</span>
            <span>Day 21 (Willpower Trap)</span>
            <span>Day 66 (Plateau)</span>
          </div>
          <p className="text-xs text-[#52525B]">
            Forgiving Streak: <strong>{data.forgivingStreak} days</strong>{" "}
            (&ldquo;Never Miss Twice&rdquo; — 1 missed day preserves trajectory).
          </p>

          <div className="pt-2 border-t border-[#E4E4DF] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#111111]">
                Handwriting Density Calibrator (Words / Page)
              </span>
              <input
                type="number"
                min={80}
                max={350}
                value={wpp}
                onChange={(e) => setWpp(Number(e.target.value) || 160)}
                className="w-20 border border-[#111111] px-2 py-1 text-xs font-mono text-right"
              />
            </div>
            <p className="text-[11px] font-mono text-[#52525B]">
              At {wpp} words/page: 500w Essay ≈{" "}
              <strong>{pagesFor500} pages</strong> · 100w Summary ≈{" "}
              <strong>{pagesFor100} pages</strong> (never count words in hall).
            </p>
          </div>
        </div>

        <div className="card-crisp bg-white p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#111111]">
            If–Then Implementation Intentions (d = 0.65)
          </h3>
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-[#52525B]">
              Ideal-Day Morning Cue
              <textarea
                rows={2}
                value={ifThenCue}
                onChange={(e) => setIfThenCue(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
            <label className="block text-[11px] font-bold text-[#52525B]">
              15-Min Emergency Floor Cue
              <textarea
                rows={2}
                value={floorCue}
                onChange={(e) => setFloorCue(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
            <label className="block text-[11px] font-bold text-[#52525B]">
              Never-Miss-Twice Recovery Cue
              <textarea
                rows={2}
                value={recoveryCue}
                onChange={(e) => setRecoveryCue(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
          </div>
          <button
            type="button"
            disabled={savingCues}
            onClick={() => void handleSaveCues()}
            className="btn-primary px-4 py-1.5 text-xs"
          >
            {savingCues ? "Saving..." : "Save Cues & Density"}
          </button>
        </div>
      </section>
    </div>
  );
}
