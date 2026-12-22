"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { FORENSIC_PHONETIC_MATRIX } from "@/lib/viva/blueprint-data";
import {
  analyzeSpokenTranscript,
  SPOKEN_ERROR_CATEGORIES,
  type VivaDrillType,
  type VivaFluencySessionDTO,
  type VivaSpokenErrorCategory,
  type VivaWorkspacePayload,
} from "@/lib/viva/types";

interface Props {
  data: VivaWorkspacePayload;
  onRefresh: () => Promise<void>;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function VivaPhoneticsAndFluencyTab({ data, onRefresh }: Props) {
  const [drillType, setDrillType] = useState<VivaDrillType>("4_3_2");
  const [roundIdx, setRoundIdx] = useState<1 | 2 | 3>(1);
  const [topic, setTopic] = useState(
    "Bangladesh's Extended 2029 LDC Graduation & Export Diversification"
  );
  const [r1, setR1] = useState("");
  const [r2, setR2] = useState("");
  const [r3, setR3] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [latestSaved, setLatestSaved] = useState<VivaFluencySessionDTO | null>(
    data.fluencySessions[0] ?? null
  );
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Spoken Error Log state
  const [errCat, setErrCat] = useState<VivaSpokenErrorCategory>("preposition");
  const [errSlip, setErrSlip] = useState("");
  const [errFix, setErrFix] = useState("");
  const [errDrill, setErrDrill] = useState("");

  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const roundDurations =
    drillType === "4_3_2"
      ? [240, 180, 120]
      : drillType === "viva_2_90_45"
      ? [120, 90, 45]
      : [60, 60, 60];
  const targetSec = roundDurations[roundIdx - 1];

  const activeText = roundIdx === 1 ? r1 : roundIdx === 2 ? r2 : r3;
  const setActiveText = (val: string) => {
    if (roundIdx === 1) setR1(val);
    else if (roundIdx === 2) setR2(val);
    else setR3(val);
  };

  const liveStats = analyzeSpokenTranscript(
    activeText,
    Math.max(10, elapsedSec || 30)
  );

  const toggleMic = () => {
    if (micActive) {
      recRef.current?.stop();
      setMicActive(false);
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrMsg(
        "Live browser dictation is unavailable here (use Chrome/Edge or paste transcript from PowerPoint/ChatGPT)."
      );
      return;
    }
    setErrMsg(null);
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (ev) => {
      let chunk = "";
      for (let i = 0; i < ev.results.length; i++) {
        chunk += (ev.results[i][0]?.transcript ?? "") + " ";
      }
      setActiveText(chunk.trim());
    };
    rec.onerror = () => setMicActive(false);
    rec.onend = () => setMicActive(false);
    rec.start();
    recRef.current = rec;
    setMicActive(true);
    setTimerRunning(true);
  };

  const speakPhrase = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  const handleSaveFluency = async (useAiCoach: boolean) => {
    setSaving(true);
    setErrMsg(null);
    try {
      const res = await fetch("/api/viva/fluency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drillType,
          topic,
          round1Transcript: r1,
          round2Transcript: r2,
          round3Transcript: r3,
          durationSeconds: Math.max(elapsedSec, 30),
          useAiCoach,
        }),
      });
      const json = (await res.json()) as {
        session?: VivaFluencySessionDTO;
        error?: string;
      };
      if (!res.ok) {
        setErrMsg(json.error ?? "Failed to save fluency session.");
      } else if (json.session) {
        setLatestSaved(json.session);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddError = async () => {
    if (!errSlip.trim() || !errFix.trim()) return;
    const res = await fetch("/api/viva/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: errCat,
        slipText: errSlip.trim(),
        targetFix: errFix.trim(),
        drillPhrase: errDrill.trim() || errFix.trim(),
      }),
    });
    if (res.ok) {
      setErrSlip("");
      setErrFix("");
      setErrDrill("");
      await onRefresh();
    }
  };

  const toggleErrorMastered = async (id: string, mastered: boolean) => {
    await fetch(`/api/viva/errors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mastered }),
    });
    await onRefresh();
  };

  const deleteError = async (id: string) => {
    await fetch(`/api/viva/errors/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  const wpmOk =
    liveStats.wpm >= data.settings.targetWpmMin &&
    liveStats.wpm <= data.settings.targetWpmMax;

  return (
    <div className="space-y-6">
      {/* 4/3/2 & Viva Compression Fluency Studio */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              4/3/2 &amp; Viva Compression (2m → 90s → 45s) Fluency Studio
            </h2>
            <p className="text-xs text-[#52525B]">
              Speak unscripted under shrinking clocks, run a 30s AI accuracy
              check between rounds, and target 125–150 WPM.
            </p>
          </div>
          <div className="flex gap-1.5 font-mono text-xs">
            {(
              [
                ["4_3_2", "4/3/2 Loop"],
                ["viva_2_90_45", "2m → 90s → 45s"],
                ["shadowing", "Shadowing Summary"],
              ] as Array<[VivaDrillType, string]>
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                onClick={() => setDrillType(t)}
                className={`px-2.5 py-1 border font-bold cursor-pointer ${
                  drillType === t
                    ? "border-[#111111] bg-[#16A34A] text-white"
                    : "border-[#111111] bg-white text-[#111111]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Speaking topic..."
          className="input-minimal text-xs font-bold"
        />

        {/* Round Selector + Clock */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FBFBF8] border border-[#111111] p-3">
          <div className="flex gap-2">
            {([1, 2, 3] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRoundIdx(r);
                  setElapsedSec(0);
                  setTimerRunning(false);
                }}
                className={`px-3 py-1 text-xs font-mono font-bold border cursor-pointer ${
                  roundIdx === r
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-white text-[#111111]"
                }`}
              >
                Round {r} ({roundDurations[r - 1]}s)
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="font-extrabold">
              {elapsedSec}s / {targetSec}s
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              className="border border-[#111111] bg-white px-2 py-1 font-bold cursor-pointer inline-flex items-center gap-1"
            >
              {timerRunning ? (
                <>
                  <Pause className="w-3 h-3" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" /> Start
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setElapsedSec(0);
              }}
              className="border border-[#111111] bg-white p-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={toggleMic}
              className={`border px-2.5 py-1 font-bold cursor-pointer inline-flex items-center gap-1 ${
                micActive
                  ? "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                  : "border-[#111111] bg-white text-[#111111]"
              }`}
            >
              {micActive ? (
                <>
                  <MicOff className="w-3 h-3" /> Stop Mic
                </>
              ) : (
                <>
                  <Mic className="w-3 h-3" /> Mic Dictate
                </>
              )}
            </button>
          </div>
        </div>

        <textarea
          rows={5}
          value={activeText}
          onChange={(e) => setActiveText(e.target.value)}
          placeholder={`Round ${roundIdx} spoken transcript (dictate via mic or paste from PowerPoint / voice app)...`}
          className="input-minimal text-sm leading-relaxed"
        />

        {/* Live Telemetry */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <span
            className={`px-2 py-0.5 border font-bold ${
              wpmOk
                ? "border-[#16A34A] bg-[#ECFDF3] text-[#15803D]"
                : "border-[#111111] bg-[#FBFBF8] text-[#111111]"
            }`}
          >
            {liveStats.wpm} WPM (target 125–150)
          </span>
          <span className="px-2 py-0.5 border border-[#111111] bg-[#FBFBF8]">
            Fillers: {liveStats.fillerCount} ({liveStats.fillersPerMin}/min)
          </span>
          <span className="text-[#52525B]">{liveStats.wordCount} words</span>
        </div>

        {liveStats.l1SlipsDetected.length > 0 && (
          <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 text-xs text-[#991B1B] space-y-0.5">
            <div className="font-bold">Instant Bengali-L1 Slip Detector:</div>
            {liveStats.l1SlipsDetected.map((s, i) => (
              <div key={i}>• {s}</div>
            ))}
          </div>
        )}

        {errMsg && (
          <div className="text-xs font-bold text-[#DC2626]">{errMsg}</div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving || (!r1.trim() && !r2.trim() && !r3.trim())}
            onClick={() => void handleSaveFluency(false)}
            className="btn-outline-ink px-4 py-2 text-xs"
          >
            Save Fluency Drill
          </button>
          {data.freeAiConfigured && (
            <button
              type="button"
              disabled={saving || (!r1.trim() && !r2.trim() && !r3.trim())}
              onClick={() => void handleSaveFluency(true)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Save &amp; Run Between-Round AI Coach
            </button>
          )}
        </div>

        {latestSaved?.aiFeedback && (
          <div className="border-2 border-[#16A34A] bg-[#ECFDF3] p-4 space-y-2 text-xs">
            <div className="font-extrabold text-[#14532D]">
              AI Between-Round Coach ({latestSaved.topic}):
            </div>
            {latestSaved.aiFeedback.topGrammarSlips.length > 0 && (
              <div>
                <strong>Top Grammar Slips:</strong>{" "}
                {latestSaved.aiFeedback.topGrammarSlips.join(" · ")}
              </div>
            )}
            {latestSaved.aiFeedback.fillerHabits.length > 0 && (
              <div>
                <strong>Fillers to Cut:</strong>{" "}
                {latestSaved.aiFeedback.fillerHabits.join(" · ")}
              </div>
            )}
            <div>
              <strong>Structural Cut:</strong>{" "}
              {latestSaved.aiFeedback.structuralCut}
            </div>
            {latestSaved.aiFeedback.crisp45sVersion && (
              <div className="bg-white border border-[#16A34A] p-2.5">
                <strong>45s Officer-Grade Model:</strong>{" "}
                {latestSaved.aiFeedback.crisp45sVersion}
              </div>
            )}
            {latestSaved.aiFeedback.toughFollowUps.length > 0 && (
              <div>
                <strong>Joint Secretary Follow-Ups:</strong>
                <ul className="list-disc pl-5 mt-1">
                  {latestSaved.aiFeedback.toughFollowUps.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 8-Row Forensic Phonetics & Grammar Repair Matrix */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-[#111111]">
            Forensic Bengali-L1 Phonetic &amp; Grammar Repair Matrix (Months 1–2)
          </h3>
          <p className="text-xs text-[#52525B]">
            Click Listen to hear target articulation, then drill aloud with
            Microsoft Reading Coach or ELSA Speak.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {FORENSIC_PHONETIC_MATRIX.map((row) => (
            <div
              key={row.area}
              className="border border-[#111111] bg-[#FBFBF8] p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#111111]">
                  {row.area}
                </span>
                <button
                  type="button"
                  onClick={() => speakPhrase(row.sentence)}
                  className="border border-[#111111] bg-white px-2 py-0.5 text-[10px] font-mono font-bold cursor-pointer inline-flex items-center gap-1 hover:bg-[#ECFDF3]"
                >
                  <Volume2 className="w-3 h-3 text-[#16A34A]" /> Listen
                </button>
              </div>
              <div className="text-[#991B1B]">
                <strong>L1 Slip:</strong> {row.slip}
              </div>
              <div className="text-[#15803D]">
                <strong>Target:</strong> {row.target}
              </div>
              <div className="font-mono text-[11px] bg-white border border-[#E4E4DF] p-2">
                {row.drill}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Spoken Error Log */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <h3 className="text-base font-extrabold text-[#111111]">
          Weekly Spoken Error Log ({data.spokenErrors.filter((e) => !e.mastered).length} Active)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <select
            value={errCat}
            onChange={(e) =>
              setErrCat(e.target.value as VivaSpokenErrorCategory)
            }
            className="input-minimal text-xs font-mono"
          >
            {SPOKEN_ERROR_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={errSlip}
            onChange={(e) => setErrSlip(e.target.value)}
            placeholder="Spoken slip"
            className="input-minimal text-xs"
          />
          <input
            type="text"
            value={errFix}
            onChange={(e) => setErrFix(e.target.value)}
            placeholder="Target fix"
            className="input-minimal text-xs"
          />
          <button
            type="button"
            onClick={() => void handleAddError()}
            className="btn-outline-ink px-3 py-1.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add Spoken Slip
          </button>
        </div>

        <div className="space-y-2">
          {data.spokenErrors.map((e) => (
            <div
              key={e.id}
              className={`border p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                e.mastered
                  ? "border-[#E4E4DF] bg-[#FBFBF8] opacity-65"
                  : "border-[#111111] bg-white"
              }`}
            >
              <div className="space-y-0.5">
                <span className="font-mono text-[10px] font-bold bg-[#FACC15] border border-[#111111] px-1.5 py-0.5 mr-2">
                  {e.category}
                </span>
                <span className="line-through text-[#991B1B] mr-2">
                  {e.slipText}
                </span>
                <span className="font-bold text-[#14532D]">→ {e.targetFix}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void toggleErrorMastered(e.id, !e.mastered)}
                  className="border border-[#16A34A] px-2 py-0.5 text-[11px] font-bold text-[#15803D] cursor-pointer inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {e.mastered ? "Mastered" : "Mark Fixed"}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteError(e.id)}
                  className="text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
