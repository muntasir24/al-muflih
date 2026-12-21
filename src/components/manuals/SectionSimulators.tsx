"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { computeNextFsrsIntervalDays, type FsrsRating } from "@/lib/exams/fsrs";
import { detectInflectedUsage } from "@/lib/vocab/types";
import {
  detectConstitutionCitations,
  matchesConstitutionTarget,
} from "@/lib/constitution/types";
import type { ManualSectionKey } from "./manual-content";

/* ============================================================================
 * 1. IBADAH SANDBOX SIMULATOR (100% Pure Ibadah)
 * ============================================================================ */
type SimPrayer = "none" | "masjid" | "on_time" | "qada" | "missed";

export function IbadahManualSim() {
  const [prayers, setPrayers] = useState<Record<string, SimPrayer>>({
    Fajr: "masjid",
    Dhuhr: "on_time",
    Asr: "none",
    Maghrib: "none",
    Isha: "none",
  });
  const [muminun, setMuminun] = useState<{
    khushu: "yes" | "no" | null;
    idleTalk: "yes" | "no" | null;
  }>({ khushu: null, idleTalk: null });
  const [sunnahFast, setSunnahFast] = useState(false);

  const stats = useMemo(() => {
    let waktDone = 0;
    let pts = 0;
    for (const st of Object.values(prayers)) {
      if (st === "masjid") {
        waktDone += 1;
        pts += 25;
      } else if (st === "on_time") {
        waktDone += 1;
        pts += 20;
      } else if (st === "qada") {
        pts += 8;
      } else if (st === "missed") {
        pts -= 15;
      }
    }
    if (muminun.khushu === "yes") pts += 10;
    if (muminun.idleTalk === "yes") pts += 10;
    if (sunnahFast) pts += 15;

    const baseMet = waktDone === 5 || (muminun.khushu === "yes" && muminun.idleTalk === "yes");
    const tier = baseMet && sunnahFast ? "BONUS ★" : baseMet ? "BASE ✓" : "NONE";
    return { waktDone, pts, tier };
  }, [prayers, muminun, sunnahFast]);

  return (
    <div className="space-y-4 text-xs">
      <div className="border border-[#16A34A] bg-[#ECFDF3] p-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono font-bold text-[#14532D]">
          SANDBOX PREVIEW (Safe — does not touch your real Ibadah log)
        </span>
        <div className="flex items-center gap-2 font-mono font-extrabold">
          <span className="border border-[#111111] bg-white px-2 py-0.5">
            {stats.waktDone}/5 WAKT
          </span>
          <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5">
            {stats.pts >= 0 ? `+${stats.pts}` : stats.pts} PTS
          </span>
          <span className="border border-[#16A34A] bg-[#16A34A] text-white px-2 py-0.5">
            TIER: {stats.tier}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
          Step A: Tap Salah Statuses (Try Masjid ★ vs Missed)
        </div>
        <div className="grid gap-2 sm:grid-cols-5">
          {Object.entries(prayers).map(([name, val]) => (
            <div key={name} className="border border-[#111111] bg-[#FBFBF8] p-2 space-y-1.5">
              <div className="font-bold text-[#111111]">{name}</div>
              <select
                value={val}
                onChange={(e) =>
                  setPrayers((p) => ({ ...p, [name]: e.target.value as SimPrayer }))
                }
                className="w-full border border-[#111111] bg-white px-1.5 py-1 font-mono text-[11px]"
              >
                <option value="none">Unset</option>
                <option value="masjid">Masjid ★ (+25)</option>
                <option value="on_time">On-Time ✓ (+20)</option>
                <option value="qada">Qada (+8)</option>
                <option value="missed">Missed (-15)</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="border border-[#111111] bg-white p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
              Step B: Al-Mu&apos;minun Lock Demo
            </span>
            <button
              type="button"
              onClick={() => setMuminun({ khushu: null, idleTalk: null })}
              className="inline-flex items-center gap-1 font-mono text-[10px] underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Unlock Demo
            </button>
          </div>

          {(
            [
              { key: "khushu" as const, label: "23:2 — Prayed with Khushu today?" },
              { key: "idleTalk" as const, label: "23:3 — Avoided idle talk (Laghw)?" },
            ] as const
          ).map((q) => {
            const ans = muminun[q.key];
            return (
              <div
                key={q.key}
                className="flex items-center justify-between gap-2 border border-[#E4E4DF] bg-[#FBFBF8] p-2"
              >
                <span className="font-semibold text-[#111111]">{q.label}</span>
                {ans ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold border border-[#111111] bg-[#ECFDF3] px-2 py-0.5 text-[#14532D]">
                    <Lock className="w-3 h-3" /> {ans.toUpperCase()} LOCKED
                  </span>
                ) : (
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMuminun((m) => ({ ...m, [q.key]: "yes" }))}
                      className="border border-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold cursor-pointer"
                    >
                      YES
                    </button>
                    <button
                      type="button"
                      onClick={() => setMuminun((m) => ({ ...m, [q.key]: "no" }))}
                      className="border border-[#DC2626] bg-[#FEE2E2] px-2 py-0.5 font-mono text-[10px] font-bold cursor-pointer"
                    >
                      NO
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="border border-[#111111] bg-white p-3 space-y-2 flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
              Step C: Bonus Tier Trigger
            </div>
            <label className="mt-2 flex items-center gap-2 border border-[#111111] bg-[#FBFBF8] p-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={sunnahFast}
                onChange={(e) => setSunnahFast(e.target.checked)}
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span className="font-bold text-[#111111]">
                Sunnah Fast (+15 Bonus → unlocks ★ BONUS TIER when 5/5 Wakt)
              </span>
            </label>
          </div>
          <p className="text-[11px] text-[#52525B]">
            <strong>Forgiving Streak:</strong> Missing 1 day uses a &ldquo;Never Miss Twice&rdquo; grace shield; 2 consecutive misses reset the streak.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. SYLLABUS & UTTORON SANDBOX SIMULATOR
 * ============================================================================ */
export function SyllabusManualSim() {
  const [stages, setStages] = useState({
    preRead: true,
    liveClass: false,
    dailyMcq: false,
    fsrs: false,
  });
  const [chapters, setChapters] = useState({
    ch1: true,
    ch2: false,
  });

  const treePct =
    ((chapters.ch1 ? 100 : 0) + (chapters.ch2 ? 100 : 0)) / 2;
  const studyPts =
    (chapters.ch1 ? 15 : 0) +
    (chapters.ch2 ? 15 : 0) +
    (stages.dailyMcq ? 20 : 0);

  return (
    <div className="space-y-4 text-xs">
      <div className="border border-[#111111] bg-[#FBFBF8] p-3 flex flex-wrap items-center justify-between gap-2 font-mono">
        <span className="font-bold text-[#111111]">
          SANDBOX: Topic Matters Only (Dynamic Tree % + Study Rating)
        </span>
        <div className="flex items-center gap-2 font-extrabold">
          <span className="border border-[#16A34A] bg-[#DCFCE7] text-[#14532D] px-2 py-0.5">
            Parent Subject: {treePct}%
          </span>
          <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5">
            +{studyPts} Study Rating Pts
          </span>
        </div>
      </div>

      <div className="border border-[#111111] bg-white p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono font-extrabold bg-[#111111] text-white px-2 py-0.5">
            BL-01
          </span>
          <strong className="font-bangla text-sm">বাংলা সাহিত্য-০১</strong>
          <span className="border border-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#14532D]">
            HIGH-SRS (60%)
          </span>
        </div>
        <p className="text-[#52525B] font-bangla">
          Tick the 4 deliverables in order as you complete the topic (no hour timer):
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "preRead" as const, label: "1. Pre-Read (pp. 104–115)" },
              { key: "liveClass" as const, label: "2. 7PM Live Class" },
              { key: "dailyMcq" as const, label: "3. 20-MCQ (-0.50)" },
              { key: "fsrs" as const, label: "4. FSRS Encoded" },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setStages((prev) => ({ ...prev, [s.key]: !prev[s.key] }))}
              className={`inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-[11px] font-bold cursor-pointer ${
                stages[s.key]
                  ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                  : "border-[#111111] bg-white text-[#111111]"
              }`}
            >
              {stages[s.key] && <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />}
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border border-[#111111] bg-white p-3.5 space-y-2">
        <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
          Digest Tree Live Auto-Calculation (Bangla Literature → প্রাচীন ও মধ্যযুগ: {treePct}%)
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex items-center gap-2 border border-[#111111] bg-[#FBFBF8] p-2.5 cursor-pointer font-bangla">
            <input
              type="checkbox"
              checked={chapters.ch1}
              onChange={(e) => setChapters((c) => ({ ...c, ch1: e.target.checked }))}
              className="w-4 h-4 accent-[#16A34A]"
            />
            <span>অধ্যায় ০১: প্রাচীন যুগ ও চর্যাপদ (p.104–110)</span>
          </label>
          <label className="flex items-center gap-2 border border-[#111111] bg-[#FBFBF8] p-2.5 cursor-pointer font-bangla">
            <input
              type="checkbox"
              checked={chapters.ch2}
              onChange={(e) => setChapters((c) => ({ ...c, ch2: e.target.checked }))}
              className="w-4 h-4 accent-[#16A34A]"
            />
            <span>অধ্যায় ০২: মধ্যযুগ ও শ্রীকৃষ্ণকীর্তন (p.111–118)</span>
          </label>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. EXAMS & FSRS-6 SANDBOX SIMULATOR
 * ============================================================================ */
export function ExamsManualSim() {
  const [eliminated, setEliminated] = useState<0 | 1 | 2 | 3>(2);
  const [dr, setDr] = useState<0.8 | 0.85 | 0.9>(0.85);
  const [revealed, setRevealed] = useState(false);
  const [lastGrade, setLastGrade] = useState<{
    rating: FsrsRating;
    days: number;
  } | null>(null);

  const evInfo = useMemo(() => {
    const remaining = 4 - eliminated;
    const p = 1 / remaining;
    const ev = Math.round((p * 1 - (1 - p) * 0.5) * 1000) / 1000;
    const rule =
      eliminated >= 3
        ? "100% Certain → Mark Immediately (Pass 1)"
        : eliminated === 2
          ? "50/50 Choice (+0.25 EV) → Mark Confidently (Pass 2)"
          : eliminated === 1
            ? "1-of-3 (0.00 EV) → Skip (Pure Variance)"
            : "Blind Guess (-0.125 EV) → NEVER GUESS (Strictly Skip)";
    return { remaining, ev, rule };
  }, [eliminated]);

  const sampleStability = 10;
  const previews = useMemo(
    () => ({
      again: 1,
      hard: Math.max(1, Math.round(computeNextFsrsIntervalDays(sampleStability, dr) * 0.65)),
      good: computeNextFsrsIntervalDays(sampleStability, dr),
      easy: Math.min(365, Math.round(computeNextFsrsIntervalDays(sampleStability, dr) * 1.38)),
    }),
    [dr]
  );

  return (
    <div className="space-y-4 text-xs">
      {/* EV Math Simulator */}
      <div className="border-2 border-[#111111] bg-[#FBFBF8] p-3.5 space-y-2.5">
        <div className="font-mono text-[10px] font-bold uppercase text-[#111111]">
          1. Interactive -0.50 Expected-Value (EV) Decision Simulator
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#52525B]">Wrong options you eliminated:</span>
          {([0, 1, 2, 3] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setEliminated(n)}
              className={`border px-2.5 py-1 font-mono font-bold cursor-pointer ${
                eliminated === n
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#111111] bg-white text-[#111111]"
              }`}
            >
              {n} eliminated ({4 - n} left)
            </button>
          ))}
        </div>
        <div
          className={`border p-2.5 font-mono font-bold ${
            evInfo.ev > 0
              ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
              : evInfo.ev === 0
                ? "border-[#D97706] bg-[#FEF3C7] text-[#92400E]"
                : "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
          }`}
        >
          EV = {evInfo.ev >= 0 ? `+${evInfo.ev}` : evInfo.ev} → {evInfo.rule}
        </div>
      </div>

      {/* FSRS-6 Interval Simulator */}
      <div className="border-2 border-[#111111] bg-white p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
            2. Interactive FSRS-6 (w20=0.1542) Scheduler (Card S=10d)
          </span>
          <div className="inline-flex border border-[#111111] font-mono text-[10px]">
            {([0.8, 0.85, 0.9] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDr(d)}
                className={`px-2 py-0.5 font-bold cursor-pointer ${
                  dr === d ? "bg-[#16A34A] text-white" : "bg-white text-[#111111]"
                }`}
              >
                DR {Math.round(d * 100)}%
              </button>
            ))}
          </div>
        </div>

        <div className="border border-[#E4E4DF] bg-[#FBFBF8] p-3 font-bangla">
          <strong>Sample Mistake Card:</strong> অ্যাটর্নি জেনারেল (অনুচ্ছেদ ৬৪) সংবিধানের কোন বিভাগের অংশ?
        </div>

        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="btn-primary px-3.5 py-1.5 text-xs"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Reveal Answer &amp; Try FSRS Buttons</span>
          </button>
        ) : (
          <div className="space-y-2">
            <div className="border border-[#16A34A] bg-[#ECFDF3] p-2 font-bangla font-bold text-[#14532D]">
              ✓ নির্বাহী বিভাগ (Part IV Executive) — 46th BCS Trap!
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
              {(
                [
                  { r: "again" as FsrsRating, lbl: "Again", d: previews.again, cls: "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]" },
                  { r: "hard" as FsrsRating, lbl: "Hard", d: previews.hard, cls: "border-[#D97706] bg-[#FEF3C7] text-[#92400E]" },
                  { r: "good" as FsrsRating, lbl: "Good", d: previews.good, cls: "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]" },
                  { r: "easy" as FsrsRating, lbl: "Easy", d: previews.easy, cls: "border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A]" },
                ] as const
              ).map((b) => (
                <button
                  key={b.r}
                  type="button"
                  onClick={() => setLastGrade({ rating: b.r, days: b.d })}
                  className={`border p-2 font-bold cursor-pointer ${b.cls}`}
                >
                  {b.lbl} · {b.d}d
                </button>
              ))}
            </div>
            {lastGrade && (
              <div className="font-mono text-[11px] font-bold text-[#15803D]">
                Scheduled next review in {lastGrade.days} day(s) at {Math.round(dr * 100)}% Desired Retention!
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. VOCABULARY TOPRA & WRITTEN SANDBOX SIMULATOR
 * ============================================================================ */
export function VocabManualSim() {
  const [stage, setStage] = useState<"stage1" | "stage2">("stage1");
  const [typedWord, setTypedWord] = useState("");
  const [checkedSpelling, setCheckedSpelling] = useState<boolean | null>(null);
  const [synUnlocked, setSynUnlocked] = useState(false);
  const [writtenSample, setWrittenSample] = useState(
    "Coastal embankments mitigated cyclone damage."
  );

  const usedMitigate = detectInflectedUsage(writtenSample, "mitigate");
  const usedAlacrity = detectInflectedUsage(writtenSample, "alacrity");

  return (
    <div className="space-y-4 text-xs">
      <div className="border-2 border-[#111111] bg-white p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
            1. Barcroft Two-Stage TOPRA Simulator
          </span>
          <div className="inline-flex border border-[#111111] font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setStage("stage1")}
              className={`px-2 py-1 font-bold cursor-pointer ${
                stage === "stage1" ? "bg-[#111111] text-white" : "bg-white"
              }`}
            >
              Stage 1 (Days 1–3)
            </button>
            <button
              type="button"
              onClick={() => setStage("stage2")}
              className={`px-2 py-1 font-bold cursor-pointer ${
                stage === "stage2" ? "bg-[#16A34A] text-white" : "bg-white"
              }`}
            >
              Stage 2 (Day 4+ Cloze)
            </button>
          </div>
        </div>

        {stage === "stage1" ? (
          <div className="border border-[#E4E4DF] bg-[#FBFBF8] p-3 space-y-1">
            <div className="text-base font-extrabold text-[#111111]">alacrity</div>
            <p className="text-[#3F3F46]">
              The team accepted the administrative reform with{" "}
              <mark className="bg-[#FEF08A] px-1 font-bold">alacrity</mark>.
            </p>
            <p className="text-[11px] font-mono text-[#15803D]">
              → Days 1–3 protect spelling from premature output overload (EN→BN + Audio).
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="border border-[#16A34A] bg-[#ECFDF3] px-2.5 py-1.5 font-bangla">
              <strong>CUE:</strong> সততাপূর্ণ আগ্রহ / সানন্দ তৎপরতা (n.)
            </div>
            <div className="border border-[#E4E4DF] bg-[#FBFBF8] p-2.5">
              The team accepted the administrative reform with [ ________ ].
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={typedWord}
                onChange={(e) => {
                  setTypedWord(e.target.value);
                  setCheckedSpelling(null);
                }}
                placeholder="Type exact spelling (alacrity)..."
                className="input-minimal font-mono text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setCheckedSpelling(typedWord.trim().toLowerCase() === "alacrity")
                }
                className="btn-outline-ink px-3 py-1.5 text-xs shrink-0"
              >
                Check
              </button>
            </div>
            {checkedSpelling !== null && (
              <div
                className={`font-mono font-bold ${
                  checkedSpelling ? "text-[#15803D]" : "text-[#DC2626]"
                }`}
              >
                {checkedSpelling
                  ? "✓ Exact spelling locked!"
                  : "✗ Try typing: alacrity"}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4DF] pt-2">
          <span className="font-mono text-[11px]">
            {synUnlocked
              ? "🔓 Stability ≥ 7d: Synonyms unlocked (enthusiasm, eagerness · Ant: apathy)"
              : "🔒 Stability < 7d: Synonyms hidden to prevent semantic-cluster confusion"}
          </span>
          <button
            type="button"
            onClick={() => setSynUnlocked((v) => !v)}
            className="border border-[#111111] bg-[#FBFBF8] px-2 py-0.5 font-mono text-[10px] font-bold cursor-pointer"
          >
            Toggle 7d Lock
          </button>
        </div>
      </div>

      {/* Inflection-Aware Written Chip Simulator */}
      <div className="border-2 border-[#111111] bg-white p-3.5 space-y-2">
        <div className="font-mono text-[10px] font-bold uppercase text-[#111111]">
          2. Stage-2 Written Lab: Inflection-Aware Chip Tester (0 API)
        </div>
        <div className="flex flex-wrap gap-2">
          <span
            className={`inline-flex items-center gap-1 border px-2 py-0.5 font-bold ${
              usedMitigate
                ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                : "border-[#111111] bg-[#FBFBF8]"
            }`}
          >
            {usedMitigate && <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />}
            mitigate
          </span>
          <span
            className={`inline-flex items-center gap-1 border px-2 py-0.5 font-bold ${
              usedAlacrity
                ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                : "border-[#111111] bg-[#FBFBF8]"
            }`}
          >
            {usedAlacrity && <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />}
            alacrity
          </span>
        </div>
        <input
          type="text"
          value={writtenSample}
          onChange={(e) => setWrittenSample(e.target.value)}
          className="input-minimal text-xs"
          placeholder="Try adding 'with alacrity' to watch the second chip turn green..."
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. CONSTITUTION PALACE, 2026 VERDICT & BLUE-INK SANDBOX SIMULATOR
 * ============================================================================ */
export function ConstitutionManualSim() {
  const [rangePick, setRangePick] = useState<string | null>(null);
  const [artInput, setArtInput] = useState("");
  const [artResult, setArtResult] = useState<boolean | null>(null);
  const [writtenDraft, setWrittenDraft] = useState(
    "Because Art. 70 bars conscience votes, Art. 96 SJC protects judicial independence."
  );

  const detectedBlue = detectConstitutionCitations(writtenDraft, [
    "70",
    "96",
    "16th",
    "July Charter",
  ]);

  return (
    <div className="space-y-4 text-xs">
      {/* 4-Block Range Elimination Mini-Game */}
      <div className="border-2 border-[#111111] bg-white p-3.5 space-y-2">
        <div className="font-mono text-[10px] font-bold uppercase text-[#111111]">
          1. 4-Block Range-Elimination Mini-Game (+0.25 to +1.00 EV)
        </div>
        <p className="text-[#111111] font-semibold">
          Even without memorizing Tier-3 Article 110, knowing{" "}
          <span className="font-mono bg-[#FACC15] px-1">Part VI (Judiciary) = 94–117</span>{" "}
          solves: &ldquo;Which article governs Supreme Court rulemaking?&rdquo;
        </p>
        <div className="grid grid-cols-4 gap-2 font-mono">
          {["Art. 73", "Art. 88", "Art. 110", "Art. 131"].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setRangePick(opt)}
              className={`border py-1.5 font-bold cursor-pointer ${
                rangePick === opt
                  ? opt === "Art. 110"
                    ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                    : "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                  : "border-[#111111] bg-[#FBFBF8]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
        {rangePick && (
          <div className="font-mono text-[11px] font-bold text-[#15803D]">
            {rangePick === "Art. 110"
              ? "✓ Instant +1.00! 73 & 88 sit in Part V (65–93); 131 sits in Part VIII (127–132)."
              : "✗ Outside 94–117! Only Art. 110 lives inside Part VI (Judiciary)."}
          </div>
        )}
      </div>

      {/* Bilingual Digit Target + 2026 Dual-Status Preview */}
      <div className="border-2 border-[#111111] bg-white p-3.5 space-y-2">
        <div className="font-mono text-[10px] font-bold uppercase text-[#111111]">
          2. Bilingual Digit Recall (Type ২৯, 29, or Art. 29)
        </div>
        <div className="bg-[#FBFBF8] border border-[#E4E4DF] p-2.5 font-bangla font-bold">
          «সরকারি নিয়োগ-লাভে সুযোগের সমতা» — সংবিধানের কত নং অনুচ্ছেদ?
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={artInput}
            onChange={(e) => {
              setArtInput(e.target.value);
              setArtResult(null);
            }}
            placeholder="Type ২৯ or 29..."
            className="input-minimal font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => setArtResult(matchesConstitutionTarget(artInput, "29"))}
            className="btn-outline-ink px-3 py-1.5 text-xs shrink-0"
          >
            Check
          </button>
        </div>
        {artResult !== null && (
          <div
            className={`font-mono font-bold ${
              artResult ? "text-[#15803D]" : "text-[#DC2626]"
            }`}
          >
            {artResult
              ? "✓ Matched Art. 29 (Part III — 47th BCS)!"
              : "✗ Try typing ২৯ or 29"}
          </div>
        )}
        <div className="border border-[#DC2626] bg-[#FEF2F2] p-2 text-[11px] text-[#991B1B] flex items-start gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            <strong>Dual-Status Dec 2026 Alert:</strong> Cards like 7A, 7B, 44(2), 58B–58E, 96, 116 &amp; 142 automatically show both <em>bdlaws printed text</em> and <em>2024–2026 SC operative status</em>.
          </span>
        </div>
      </div>

      {/* Blue-Ink Citation Detector */}
      <div className="border-2 border-[#111111] bg-white p-3.5 space-y-2">
        <div className="font-mono text-[10px] font-bold uppercase text-[#111111] flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#1D4ED8]" />
          3. Code-005 Blue-Ink Citation Detector (Type &ldquo;16th&rdquo; or &ldquo;July Charter&rdquo;)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["70", "96", "16th", "July Charter"].map((tok) => {
            const hit = detectedBlue.includes(tok);
            return (
              <span
                key={tok}
                className={`border px-2 py-0.5 font-mono font-bold ${
                  hit
                    ? "border-[#1D4ED8] bg-[#DBEAFE] text-[#1E3A8A]"
                    : "border-[#111111] bg-[#FBFBF8]"
                }`}
              >
                {hit ? "✓ " : ""}
                {tok}
              </span>
            );
          })}
        </div>
        <input
          type="text"
          value={writtenDraft}
          onChange={(e) => setWrittenDraft(e.target.value)}
          className="input-minimal text-xs"
        />
      </div>
    </div>
  );
}

export function SectionSimulatorRouter({
  section,
}: {
  section: ManualSectionKey;
}) {
  if (section === "ibadah") return <IbadahManualSim />;
  if (section === "syllabus") return <SyllabusManualSim />;
  if (section === "exams") return <ExamsManualSim />;
  if (section === "vocab") return <VocabManualSim />;
  return <ConstitutionManualSim />;
}
