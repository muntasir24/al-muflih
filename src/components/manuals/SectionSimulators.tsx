"use client";

import { useState } from "react";
import { Check, HelpCircle, RotateCcw, Sparkles, X } from "lucide-react";
import { computeNextFsrsIntervalDays, type FsrsRating } from "@/lib/exams/fsrs";
import { detectInflectedUsage } from "@/lib/vocab/types";
import {
  detectConstitutionCitations,
  matchesConstitutionTarget,
} from "@/lib/constitution/types";
import type { ManualSectionKey } from "./manual-content";

type SalahStatus = "jamaat" | "on_time" | "qada" | "missed";
type MumMode = "yes" | "no" | null;

function SandboxHeader({
  title,
  onReset,
}: {
  title: string;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-200">
      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-700">
        {title}
      </span>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold uppercase border border-zinc-900 bg-white hover:bg-zinc-100 cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" /> Reset Step
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. IBADAH (4 STEP SIMULATORS)                                              */
/* -------------------------------------------------------------------------- */

function IbadahStepSim({ stepIndex }: { stepIndex: number }) {
  // Step 0: 5 Wakt Salah
  const [salah, setSalah] = useState<Record<string, SalahStatus>>({
    Fajr: "jamaat",
    Dhuhr: "on_time",
    Asr: "on_time",
    Maghrib: "qada",
    Isha: "missed",
  });

  // Step 1: 8 Al-Mu'minun traits
  const [traits, setTraits] = useState<Record<string, MumMode>>({
    "Khashi'un (Humble Salah)": "yes",
    "Avoid Laghw (Idle Talk)": "yes",
    "Gaze & Modesty Guard": "no",
    "Trusts & Promises Kept": null,
  });

  // Step 2: Daily Surahs & Fasting Bonus
  const [surahs, setSurahs] = useState<Record<string, boolean>>({
    "Surah Al-Mulk (Night)": true,
    "Ayat al-Kursi (After Salah)": true,
    "Morning/Evening Adhkar": false,
  });
  const [fasting, setFasting] = useState(false);

  // Step 3: Tafseer playlist
  const [watched, setWatched] = useState<Record<string, boolean>>({
    "Ep 1: Surah Al-Mu'minun (1-11)": true,
    "Ep 2: Guarding Salah & Laghw": false,
    "Ep 3: Surah Al-Mulk Reflection": false,
  });

  if (stepIndex === 0) {
    const score = Object.values(salah).reduce((acc, s) => {
      if (s === "jamaat") return acc + 20;
      if (s === "on_time") return acc + 15;
      if (s === "qada") return acc + 6;
      return acc;
    }, 0);

    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 1 Practice: Tap Salah Statuses"
          onReset={() =>
            setSalah({
              Fajr: "jamaat",
              Dhuhr: "on_time",
              Asr: "on_time",
              Maghrib: "qada",
              Isha: "missed",
            })
          }
        />
        <div className="space-y-1.5">
          {Object.entries(salah).map(([name, status]) => (
            <div
              key={name}
              className="flex flex-wrap items-center justify-between gap-2 bg-white border border-zinc-300 px-2.5 py-1.5"
            >
              <span className="text-xs font-bold text-zinc-900">{name}</span>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["jamaat", "Jama'at"],
                    ["on_time", "On Time"],
                    ["qada", "Qada"],
                    ["missed", "Missed"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSalah((p) => ({ ...p, [name]: val }))}
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                      status === val
                        ? val === "missed"
                          ? "bg-rose-600 text-white border-rose-700"
                          : val === "qada"
                          ? "bg-amber-400 text-zinc-900 border-amber-600"
                          : "bg-emerald-600 text-white border-emerald-700"
                        : "bg-zinc-50 text-zinc-700 border-zinc-300 hover:bg-zinc-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-700 px-3 py-2 text-xs font-mono">
          <span className="font-bold text-emerald-950">Salah Score Preview</span>
          <span className="font-extrabold text-emerald-800">{score}% / 100%</span>
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    const yesCount = Object.values(traits).filter((v) => v === "yes").length;
    const total = Object.keys(traits).length;
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 2 Practice: Toggle YES / NO Self-Audit"
          onReset={() =>
            setTraits({
              "Khashi'un (Humble Salah)": "yes",
              "Avoid Laghw (Idle Talk)": "yes",
              "Gaze & Modesty Guard": "no",
              "Trusts & Promises Kept": null,
            })
          }
        />
        <div className="space-y-1.5">
          {Object.entries(traits).map(([label, val]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-2 bg-white border border-zinc-300 px-2.5 py-1.5"
            >
              <span className="text-xs font-semibold text-zinc-900">{label}</span>
              <div className="flex gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setTraits((p) => ({ ...p, [label]: "yes" }))}
                  className={`px-2.5 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                    val === "yes"
                      ? "bg-emerald-600 text-white border-emerald-700"
                      : "bg-white text-zinc-700 border-zinc-300"
                  }`}
                >
                  YES
                </button>
                <button
                  type="button"
                  onClick={() => setTraits((p) => ({ ...p, [label]: "no" }))}
                  className={`px-2.5 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                    val === "no"
                      ? "bg-rose-600 text-white border-rose-700"
                      : "bg-white text-zinc-700 border-zinc-300"
                  }`}
                >
                  NO
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-zinc-900 text-white px-3 py-2 text-xs font-mono flex items-center justify-between">
          <span>Traits Honored Today:</span>
          <span className="font-bold text-emerald-300">
            {yesCount} / {total} (Only &ldquo;YES&rdquo; earns credit)
          </span>
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    const doneCount = Object.values(surahs).filter(Boolean).length;
    const basePts = Math.round((doneCount / 3) * 100);
    const totalPts = Math.min(100, basePts + (fasting ? 15 : 0));
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 3 Practice: Surahs + Sunnah Fasting Bonus"
          onReset={() => {
            setSurahs({
              "Surah Al-Mulk (Night)": true,
              "Ayat al-Kursi (After Salah)": true,
              "Morning/Evening Adhkar": false,
            });
            setFasting(false);
          }}
        />
        <div className="space-y-1.5">
          {Object.entries(surahs).map(([label, checked]) => (
            <button
              key={label}
              type="button"
              onClick={() => setSurahs((p) => ({ ...p, [label]: !p[label] }))}
              className={`w-full flex items-center justify-between px-3 py-1.5 border text-xs font-semibold cursor-pointer ${
                checked
                  ? "bg-emerald-50 border-emerald-700 text-emerald-950"
                  : "bg-white border-zinc-300 text-zinc-700"
              }`}
            >
              <span>{label}</span>
              <span className="font-mono text-[10px] font-bold">
                {checked ? "✓ DONE" : "TAP TO TICK"}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFasting((f) => !f)}
          className={`w-full flex items-center justify-between px-3 py-2 border-2 text-xs font-bold cursor-pointer ${
            fasting
              ? "bg-amber-100 border-amber-700 text-amber-950"
              : "bg-white border-zinc-900 text-zinc-800"
          }`}
        >
          <span>🌙 Voluntary Sunnah Fast (Mon/Thu/Ayyam al-Bid)</span>
          <span className="font-mono text-[10px]">
            {fasting ? "+15% BONUS ACTIVE" : "Optional (+0% penalty if off)"}
          </span>
        </button>
        <div className="bg-emerald-950 text-emerald-100 px-3 py-2 text-xs font-mono flex items-center justify-between">
          <span>Daily Surah &amp; Adhkar + Bonus Score</span>
          <span className="font-bold text-emerald-300">{totalPts}%</span>
        </div>
      </div>
    );
  }

  const watchedCount = Object.values(watched).filter(Boolean).length;
  return (
    <div className="space-y-3">
      <SandboxHeader
        title="Step 4 Practice: Track Tafseer Lecture Progress"
        onReset={() =>
          setWatched({
            "Ep 1: Surah Al-Mu'minun (1-11)": true,
            "Ep 2: Guarding Salah & Laghw": false,
            "Ep 3: Surah Al-Mulk Reflection": false,
          })
        }
      />
      <div className="space-y-1.5">
        {Object.entries(watched).map(([ep, done]) => (
          <button
            key={ep}
            type="button"
            onClick={() => setWatched((p) => ({ ...p, [ep]: !p[ep] }))}
            className={`w-full flex items-center justify-between px-3 py-2 border text-xs font-semibold cursor-pointer ${
              done
                ? "bg-emerald-50 border-emerald-700 text-emerald-950"
                : "bg-white border-zinc-300 text-zinc-800"
            }`}
          >
            <span>▶ {ep}</span>
            <span className="font-mono text-[10px] font-bold">
              {done ? "✓ WATCHED" : "MARK WATCHED"}
            </span>
          </button>
        ))}
      </div>
      <div className="bg-zinc-100 border border-zinc-300 px-3 py-2 text-xs font-mono flex items-center justify-between">
        <span>Playlist Completion (Pure Ibadah, separate from BCS):</span>
        <span className="font-bold text-emerald-800">{watchedCount} / 3</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. SYLLABUS (4 STEP SIMULATORS)                                            */
/* -------------------------------------------------------------------------- */

function SyllabusStepSim({ stepIndex }: { stepIndex: number }) {
  // Step 0: 4-Stage Pipeline
  const [stage, setStage] = useState(0);
  const stages = [
    "1. Lecture Video",
    "2. Lecture PDF/Notes",
    "3. Digest Read",
    "4. MCQ Tested",
  ];

  // Step 1: Digest tree & notes
  const [digestItems, setDigestItems] = useState<Record<string, boolean>>({
    "Digest Sec 1: Language Movement 1952": true,
    "Digest Sec 2: 6-Point Demand 1966": false,
    "Digest Sec 3: Mass Upsurge 1969": false,
  });
  const [noteLink, setNoteLink] = useState("https://youtube.com/watch?v=bcs-sample");

  // Step 2: Today's Todo & Confidence Rating
  const [pushedToToday, setPushedToToday] = useState(false);
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4>(3);

  // Step 3: Cognitive Triage
  const [triageSubject, setTriageSubject] = useState<"Constitution" | "Vocab" | "General">(
    "Constitution"
  );

  if (stepIndex === 0) {
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 1 Practice: Advance a Topic Through 4 Stages"
          onReset={() => setStage(0)}
        />
        <div className="text-xs font-bold text-zinc-900">
          Topic: Liberation War 1971 &amp; Mujibnagar Govt
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {stages.map((label, idx) => {
            const active = idx <= stage;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStage(idx)}
                className={`px-2 py-2 text-[11px] font-mono font-bold border-2 text-left cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-800"
                    : "bg-white text-zinc-700 border-zinc-300 hover:border-zinc-900"
                }`}
              >
                {active ? "✓ " : "○ "}
                {label}
              </button>
            );
          })}
        </div>
        <div className="bg-indigo-50 border border-indigo-700 px-3 py-2 text-xs font-mono text-indigo-950">
          Mastery: <strong>{Math.round(((stage + 1) / 4) * 100)}%</strong> — Notice
          no study hours timer exists; completion is purely topic-stage driven.
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    const done = Object.values(digestItems).filter(Boolean).length;
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 2 Practice: Tick Digest Tree & Attach Note Link"
          onReset={() => {
            setDigestItems({
              "Digest Sec 1: Language Movement 1952": true,
              "Digest Sec 2: 6-Point Demand 1966": false,
              "Digest Sec 3: Mass Upsurge 1969": false,
            });
            setNoteLink("https://youtube.com/watch?v=bcs-sample");
          }}
        />
        <div className="space-y-1">
          {Object.entries(digestItems).map(([item, checked]) => (
            <button
              key={item}
              type="button"
              onClick={() => setDigestItems((p) => ({ ...p, [item]: !p[item] }))}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 border text-xs font-semibold cursor-pointer ${
                checked
                  ? "bg-emerald-50 border-emerald-700 text-emerald-950"
                  : "bg-white border-zinc-300 text-zinc-700"
              }`}
            >
              <span>{item}</span>
              <span className="font-mono text-[10px] font-bold">
                {checked ? "✓ DIGESTED" : "TICK"}
              </span>
            </button>
          ))}
        </div>
        <div className="space-y-1">
          <label className="block text-[10px] font-mono font-bold uppercase text-zinc-600">
            Attached YouTube / HTML Note URL (Sandbox)
          </label>
          <input
            type="text"
            value={noteLink}
            onChange={(e) => setNoteLink(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs font-mono border border-zinc-900 bg-white"
          />
        </div>
        <div className="text-[11px] font-mono text-zinc-700">
          Digest Tree Progress: <strong>{done}/3</strong> sub-topics done
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 3 Practice: Push to Today's Todos & Rate Retention"
          onReset={() => {
            setPushedToToday(false);
            setConfidence(3);
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-zinc-900 p-2.5">
          <div>
            <div className="text-xs font-bold text-zinc-900">
              Topic: Bangladesh Economy &amp; 5-Year Plans
            </div>
            <div className="text-[11px] text-zinc-600">
              No rigid daily hours — add only what you will finish today.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPushedToToday((p) => !p)}
            className={`px-3 py-1.5 text-xs font-mono font-bold border-2 cursor-pointer ${
              pushedToToday
                ? "bg-emerald-600 text-white border-emerald-800"
                : "bg-zinc-900 text-white border-zinc-900"
            }`}
          >
            {pushedToToday ? "✓ In Today's Todos" : "+ Push to Today"}
          </button>
        </div>
        <div>
          <div className="text-[11px] font-mono font-bold uppercase text-zinc-700 mb-1">
            Rate Your Study Confidence (1 = Weak, 4 = Mastered):
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {([1, 2, 3, 4] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setConfidence(r)}
                className={`py-1.5 text-xs font-mono font-bold border-2 cursor-pointer ${
                  confidence === r
                    ? "bg-indigo-600 text-white border-indigo-800"
                    : "bg-white text-zinc-800 border-zinc-300"
                }`}
              >
                {r}/4
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <SandboxHeader
        title="Step 4 Practice: Cognitive Triage Router"
        onReset={() => setTriageSubject("Constitution")}
      />
      <div className="text-xs text-zinc-700">
        Select a topic type to see which dedicated spaced-repetition engine handles it:
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {(["Constitution", "Vocab", "General"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setTriageSubject(s)}
            className={`py-2 text-xs font-mono font-bold border-2 cursor-pointer ${
              triageSubject === s
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-800 border-zinc-300"
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="bg-zinc-900 text-white p-3 text-xs font-mono">
        {triageSubject === "Constitution" &&
          "→ Routes to /constitution: FSRS-6 article cards, 4-Block Memory Palace, & Blue-Ink Written Lab."}
        {triageSubject === "Vocab" &&
          "→ Routes to /vocab: TOPRA Stage 1→2, Pre-Sleep Pass, & Greek/Latin Root Matrix."}
        {triageSubject === "General" &&
          "→ Stays in Syllabus Tracker: 4-Stage Uttoron Pipeline + Digest Tree + Exam OMR."}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. EXAMS & FSRS (4 STEP SIMULATORS)                                        */
/* -------------------------------------------------------------------------- */

function ExamsStepSim({ stepIndex }: { stepIndex: number }) {
  // Step 0: AI Scan Preview
  const [scanned, setScanned] = useState(false);

  // Step 1: EV & OMR
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [guessed, setGuessed] = useState(false);

  // Step 2: FSRS-6 DR slider
  const [dr, setDr] = useState(0.85);
  const [rating, setRating] = useState<FsrsRating>("good");

  // Step 3: Recovery cap & Leech
  const [cap, setCap] = useState<50 | 100 | 200>(100);
  const [lapses, setLapses] = useState(5);

  if (stepIndex === 0) {
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 1 Practice: Simulate Free AI Book-Page Scan ($0)"
          onReset={() => setScanned(false)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-zinc-900 p-2.5">
          <div className="text-xs">
            <strong>Mock Page:</strong> Digest_Bangla_Lit_p42.jpg (4 MCQs detected)
          </div>
          <button
            type="button"
            onClick={() => setScanned(true)}
            className="px-3 py-1.5 text-xs font-mono font-bold bg-zinc-900 text-white border-2 border-zinc-900 cursor-pointer"
          >
            {scanned ? "✓ Parsed via Free AI" : "⚡ Run AI Scan"}
          </button>
        </div>
        {scanned ? (
          <div className="bg-emerald-50 border border-emerald-700 p-2.5 text-xs space-y-1">
            <div className="font-mono font-bold text-emerald-900">
              Extracted Question Preview (Ready to save to Q-Bank):
            </div>
            <div className="text-zinc-800">
              Q: &ldquo;চর্যাপদের কোন কবি নিজেকে বাঙালি বলে দাবি করেছেন?&rdquo; → Ans:{" "}
              <strong>ভুসুকুপা</strong>
            </div>
          </div>
        ) : (
          <div className="text-[11px] font-mono text-zinc-500">
            Click &ldquo;Run AI Scan&rdquo; to preview instant question extraction.
          </div>
        )}
      </div>
    );
  }

  if (stepIndex === 1) {
    const isCorrect = selectedOpt === 2;
    const score =
      selectedOpt === null ? 0 : isCorrect ? 1.0 : guessed ? -0.5 : -0.5;
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 2 Practice: BCS OMR & -0.50 Negative Marking Math"
          onReset={() => {
            setSelectedOpt(null);
            setGuessed(false);
          }}
        />
        <div className="text-xs font-bold text-zinc-900">
          Q: Which constitutional amendment restored the Caretaker Government? (Dummy)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {["12th", "13th", "14th", "15th"].map((opt, idx) => (
            <button
              key={opt}
              type="button"
              onClick={() => setSelectedOpt(idx + 1)}
              className={`px-2.5 py-1.5 text-xs font-mono font-bold border-2 text-left cursor-pointer ${
                selectedOpt === idx + 1
                  ? idx + 1 === 2
                    ? "bg-emerald-600 text-white border-emerald-800"
                    : "bg-rose-600 text-white border-rose-800"
                  : "bg-white text-zinc-800 border-zinc-300"
              }`}
            >
              {String.fromCharCode(65 + idx)}. {opt}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono bg-zinc-100 border border-zinc-300 px-3 py-2">
          <span>
            Net Mark:{" "}
            <strong className={score >= 0 ? "text-emerald-700" : "text-rose-700"}>
              {selectedOpt === null ? "0.00 (Skipped = 0)" : score.toFixed(2)}
            </strong>
          </span>
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={guessed}
              onChange={(e) => setGuessed(e.target.checked)}
            />
            Blind Guess? (EV = -0.125/Q)
          </label>
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    const baseStability = rating === "again" ? 1 : rating === "hard" ? 5 : rating === "good" ? 10 : 18;
    const nextDays = computeNextFsrsIntervalDays(baseStability, dr);
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 3 Practice: FSRS-6 Mistake Vault & Retention Target"
          onReset={() => {
            setDr(0.85);
            setRating("good");
          }}
        />
        <div className="flex flex-wrap gap-1.5">
          {([0.85, 0.9, 0.95] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setDr(val)}
              className={`px-2.5 py-1 text-xs font-mono font-bold border-2 cursor-pointer ${
                dr === val
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-white text-zinc-800 border-zinc-300"
              }`}
            >
              DR {Math.round(val * 100)}% {val === 0.85 ? "(BCS Optimal)" : ""}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {(["again", "hard", "good", "easy"] as FsrsRating[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRating(r)}
              className={`py-1.5 text-xs font-mono font-bold uppercase border-2 cursor-pointer ${
                rating === r
                  ? "bg-indigo-600 text-white border-indigo-800"
                  : "bg-white text-zinc-800 border-zinc-300"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="bg-zinc-900 text-white px-3 py-2 text-xs font-mono flex items-center justify-between">
          <span>FSRS-6 Next Interval (w20=0.1542):</span>
          <span className="font-bold text-amber-300">
            {nextDays} day(s) @ {Math.round(dr * 100)}% DR
          </span>
        </div>
      </div>
    );
  }

  const isLeech = lapses >= 4;
  return (
    <div className="space-y-3">
      <SandboxHeader
        title="Step 4 Practice: Recovery Cap & Leech Surgery Detector"
        onReset={() => {
          setCap(100);
          setLapses(5);
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-zinc-800">Daily Backlog Cap:</span>
        {([50, 100, 200] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCap(c)}
            className={`px-2.5 py-1 text-xs font-mono font-bold border-2 cursor-pointer ${
              cap === c
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-800 border-zinc-300"
            }`}
          >
            {c}/day
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-zinc-300 px-3 py-2">
        <span className="text-xs font-semibold">
          Simulated Card Lapses: <strong>{lapses}</strong>
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setLapses((l) => Math.max(0, l - 1))}
            className="px-2 py-0.5 text-xs font-mono font-bold border border-zinc-900 cursor-pointer"
          >
            -1
          </button>
          <button
            type="button"
            onClick={() => setLapses((l) => l + 1)}
            className="px-2 py-0.5 text-xs font-mono font-bold border border-zinc-900 cursor-pointer"
          >
            +1 Lapse
          </button>
        </div>
      </div>
      <div
        className={`px-3 py-2 text-xs font-mono border ${
          isLeech
            ? "bg-rose-50 border-rose-700 text-rose-900"
            : "bg-emerald-50 border-emerald-700 text-emerald-900"
        }`}
      >
        {isLeech
          ? `⚠️ LEECH FLAGGED (${lapses} lapses ≥ 4): Pause cramming! Rewrite into a smaller clue card. Cap ${cap}/day keeps queue calm.`
          : `✓ Healthy Card (${lapses} lapses < 4). Recovery cap: ${cap} reviews/day.`}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. VOCAB (4 STEP SIMULATORS)                                               */
/* -------------------------------------------------------------------------- */

function VocabStepSim({ stepIndex }: { stepIndex: number }) {
  // Step 0: Stage 1 -> Stage 2 + 7d Lock
  const [unlockedSynonyms, setUnlockedSynonyms] = useState(false);

  // Step 1: Pre-sleep pass
  const [flipped, setFlipped] = useState(false);

  // Step 2: Written Output Lab
  const [sentence, setSentence] = useState(
    "The officer mitigated the crisis while remaining candid."
  );

  // Step 3: Root Matrix + Speed Drill
  const [selectedAffix, setSelectedAffix] = useState<"pre-" | "-logy" | "bene-">("pre-");

  if (stepIndex === 0) {
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 1 Practice: Anti-Interference 7-Day Synonym Lock"
          onReset={() => setUnlockedSynonyms(false)}
        />
        <div className="bg-white border-2 border-zinc-900 p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-zinc-900">Word: MITIGATE</span>
            <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-100 border border-amber-700 text-amber-950 font-bold">
              {unlockedSynonyms ? "STAGE 2 (≥7d)" : "STAGE 1 (Day 1–6)"}
            </span>
          </div>
          <div className="text-xs text-zinc-700">
            Meaning: To make something less severe or painful.
          </div>
          <div className="text-xs font-mono p-2 bg-zinc-100 border border-zinc-300">
            {unlockedSynonyms
              ? "🔓 Synonyms Unlocked: Alleviate, Assuage, Palliate (Safe after 7d stability!)"
              : "🔒 Synonyms Locked for 7 days to prevent semantic interference."}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setUnlockedSynonyms((u) => !u)}
          className="px-3 py-1.5 text-xs font-mono font-bold bg-zinc-900 text-white cursor-pointer"
        >
          {unlockedSynonyms ? "Simulate Day 1 (Lock)" : "Simulate Day 7+ (Unlock Synonyms)"}
        </button>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 2 Practice: 1-Tap Pre-Sleep Consolidation Pass"
          onReset={() => setFlipped(false)}
        />
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="w-full text-left bg-zinc-900 text-white p-3.5 border-2 border-zinc-900 cursor-pointer space-y-1"
        >
          <div className="text-[10px] font-mono uppercase text-amber-300">
            {flipped ? "BACK (TAP TO HIDE)" : "FRONT — PRE-SLEEP TAP TO REVEAL"}
          </div>
          <div className="text-base font-bold">
            {flipped ? "EPHEMERAL → ক্ষণস্থায়ী (lasting a very short time)" : "EPHEMERAL"}
          </div>
        </button>
        <div className="text-[11px] font-mono text-zinc-600">
          Reviewing 10–15 words 15 min before sleep boosts overnight memory consolidation.
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    const usedMitigate = detectInflectedUsage(sentence, "mitigate");
    const usedCandid = detectInflectedUsage(sentence, "candid");
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 3 Practice: Stage-2 Written Output Lab (Inflection-Aware)"
          onReset={() =>
            setSentence("The officer mitigated the crisis while remaining candid.")
          }
        />
        <textarea
          rows={2}
          value={sentence}
          onChange={(e) => setSentence(e.target.value)}
          className="w-full px-2.5 py-2 text-xs font-mono border-2 border-zinc-900 bg-white"
        />
        <div className="flex flex-wrap gap-2">
          {[
            { word: "mitigate", ok: usedMitigate },
            { word: "candid", ok: usedCandid },
          ].map((c) => (
            <span
              key={c.word}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-bold border ${
                c.ok
                  ? "bg-emerald-100 border-emerald-700 text-emerald-900"
                  : "bg-zinc-100 border-zinc-400 text-zinc-600"
              }`}
            >
              {c.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
              {c.word}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const rootInfo = {
    "pre-": "Latin prefix = before (e.g., precursor, preclude, prescient)",
    "-logy": "Greek suffix = study/discourse of (e.g., etymology, pathology)",
    "bene-": "Latin root = good/well (e.g., benevolent, benefactor, benign)",
  }[selectedAffix];

  return (
    <div className="space-y-3">
      <SandboxHeader
        title="Step 4 Practice: Greek/Latin Root & Affix Matrix"
        onReset={() => setSelectedAffix("pre-")}
      />
      <div className="grid grid-cols-3 gap-1.5">
        {(["pre-", "-logy", "bene-"] as const).map((aff) => (
          <button
            key={aff}
            type="button"
            onClick={() => setSelectedAffix(aff)}
            className={`py-1.5 text-xs font-mono font-bold border-2 cursor-pointer ${
              selectedAffix === aff
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-800 border-zinc-300"
            }`}
          >
            {aff}
          </button>
        ))}
      </div>
      <div className="bg-amber-50 border border-amber-700 px-3 py-2 text-xs font-mono text-amber-950">
        {rootInfo}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. CONSTITUTION (4 STEP SIMULATORS)                                        */
/* -------------------------------------------------------------------------- */

function ConstitutionStepSim({ stepIndex }: { stepIndex: number }) {
  // Step 0: Bilingual digit match & Dual-status
  const [digitInput, setDigitInput] = useState("২৯");

  // Step 1: 4-Block Memory Palace
  const [roomRevealed, setRoomRevealed] = useState<number | null>(1);

  // Step 2: Trap-Pair vs Amendment/Verdict
  const [pairPick, setPairPick] = useState<"138" | "141A" | null>(null);

  // Step 3: Blue-Ink Written Lab
  const [essay, setEssay] = useState(
    "Under Article 27 and Article 29, equality before law and equal opportunity in public employment are guaranteed."
  );

  if (stepIndex === 0) {
    const ok = matchesConstitutionTarget(digitInput, "২৯");
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 1 Practice: Bilingual Article Matcher (২৯ == 29)"
          onReset={() => setDigitInput("২৯")}
        />
        <div className="text-xs font-bold text-zinc-900">
          Prompt: Equality of opportunity in public employment is in Article ___?
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={digitInput}
            onChange={(e) => setDigitInput(e.target.value)}
            placeholder="Type 29 or ২৯"
            className="px-2.5 py-1.5 text-xs font-mono border-2 border-zinc-900 bg-white w-36"
          />
          <span
            className={`px-2.5 py-1 text-xs font-mono font-bold border ${
              ok
                ? "bg-emerald-100 border-emerald-700 text-emerald-900"
                : "bg-rose-100 border-rose-700 text-rose-900"
            }`}
          >
            {ok ? "✓ MATCHED (BN & EN accepted)" : "✗ Try 29 or ২৯"}
          </span>
        </div>
        <div className="text-[11px] font-mono bg-amber-50 border border-amber-700 px-2.5 py-1.5 text-amber-950">
          Dual-Status 2026 Alert: Cards show both Pre-2024 Printed Text &amp; Current
          2026 Constitutional Status.
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    const rooms = [
      { id: 1, title: "Entry Gate (Art 1-7)", cue: "Republic, State Religion, Supremacy" },
      { id: 2, title: "Living Room (Art 8-25)", cue: "FPSP (Non-justiciable principles)" },
      { id: 3, title: "Vault Room (Art 26-47A)", cue: "18 Fundamental Rights (Enforceable)" },
      { id: 4, title: "Supreme Bench (Art 94-117)", cue: "Judiciary, Writ (102), Tribunals" },
    ];
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 2 Practice: 4-Block Home Memory Palace"
          onReset={() => setRoomRevealed(1)}
        />
        <div className="grid grid-cols-2 gap-1.5">
          {rooms.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRoomRevealed(r.id)}
              className={`p-2 text-left border-2 cursor-pointer ${
                roomRevealed === r.id
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-white text-zinc-800 border-zinc-300"
              }`}
            >
              <div className="text-[11px] font-mono font-bold">{r.title}</div>
              {roomRevealed === r.id && (
                <div className="text-[10px] text-amber-300 mt-0.5">{r.cue}</div>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    return (
      <div className="space-y-3">
        <SandboxHeader
          title="Step 3 Practice: Trap-Pair Disambiguation (138 vs 141A)"
          onReset={() => setPairPick(null)}
        />
        <div className="text-xs font-bold text-zinc-900">
          Which Article deals with Proclamation of Emergency (not PSC)?
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPairPick("138")}
            className={`p-2 text-xs font-mono font-bold border-2 cursor-pointer ${
              pairPick === "138"
                ? "bg-rose-600 text-white border-rose-800"
                : "bg-white text-zinc-800 border-zinc-300"
            }`}
          >
            Article 138
          </button>
          <button
            type="button"
            onClick={() => setPairPick("141A")}
            className={`p-2 text-xs font-mono font-bold border-2 cursor-pointer ${
              pairPick === "141A"
                ? "bg-emerald-600 text-white border-emerald-800"
                : "bg-white text-zinc-800 border-zinc-300"
            }`}
          >
            Article 141A
          </button>
        </div>
        {pairPick && (
          <div className="text-xs font-mono bg-zinc-900 text-white px-3 py-2">
            {pairPick === "141A"
              ? "✓ Correct! Art 141A = Proclamation of Emergency. (Art 138 = Establishment of PSC)."
              : "✗ Trap! Art 138 = Establishment of PSC. Art 141A = Proclamation of Emergency."}
          </div>
        )}
      </div>
    );
  }

  const hits = detectConstitutionCitations(essay, ["27", "29", "44", "102"]);
  return (
    <div className="space-y-3">
      <SandboxHeader
        title="Step 4 Practice: Why? & Blue-Ink Code-005 Written Lab"
        onReset={() =>
          setEssay(
            "Under Article 27 and Article 29, equality before law and equal opportunity in public employment are guaranteed."
          )
        }
      />
      <textarea
        rows={2}
        value={essay}
        onChange={(e) => setEssay(e.target.value)}
        className="w-full px-2.5 py-2 text-xs font-mono border-2 border-blue-900 bg-blue-50/40 text-blue-950"
      />
      <div className="flex flex-wrap gap-1.5">
        {["27", "29", "44", "102"].map((art) => {
          const hit = hits.includes(art);
          return (
            <span
              key={art}
              className={`px-2 py-0.5 text-[11px] font-mono font-bold border ${
                hit
                  ? "bg-blue-700 text-white border-blue-900"
                  : "bg-white text-zinc-600 border-zinc-300"
              }`}
            >
              {hit ? "✓ " : "○ "}Art {art}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ROUTER                                                                     */
/* -------------------------------------------------------------------------- */

export function StepSimulator({
  section,
  stepIndex,
}: {
  section: ManualSectionKey;
  stepIndex: number;
}) {
  return (
    <div className="bg-zinc-50 border-2 border-zinc-900 p-3.5 space-y-2">
      <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-800">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Try This Step Now (Safe Sandbox — 0 DB Writes)</span>
      </div>
      {section === "ibadah" && <IbadahStepSim stepIndex={stepIndex} />}
      {section === "syllabus" && <SyllabusStepSim stepIndex={stepIndex} />}
      {section === "exams" && <ExamsStepSim stepIndex={stepIndex} />}
      {section === "vocab" && <VocabStepSim stepIndex={stepIndex} />}
      {section === "constitution" && <ConstitutionStepSim stepIndex={stepIndex} />}
    </div>
  );
}

export function ManualBadgeIcon() {
  return <HelpCircle className="w-3.5 h-3.5" />;
}
