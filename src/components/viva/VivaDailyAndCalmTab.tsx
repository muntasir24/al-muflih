"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wind,
} from "lucide-react";
import {
  getVivaDayKey,
  VIVA_PHASES,
  VIVA_WEEKLY_ROUTINE,
} from "@/lib/viva/blueprint-data";
import type {
  VivaDayKey,
  VivaSettingsDTO,
  VivaWorkspacePayload,
} from "@/lib/viva/types";
import type { VivaTab } from "./VivaWorkspace";

interface Props {
  data: VivaWorkspacePayload;
  onRefresh: () => Promise<void>;
  onJumpTab: (tab: VivaTab) => void;
  onUpdateSettings: (patch: Partial<VivaSettingsDTO>) => Promise<void>;
}

export function VivaDailyAndCalmTab({
  data,
  onRefresh,
  onJumpTab,
  onUpdateSettings,
}: Props) {
  const defaultDay =
    data.todaySession?.dayTemplate ?? getVivaDayKey(data.todayLogical);
  const [selectedDay, setSelectedDay] = useState<VivaDayKey>(defaultDay);
  const [minutesLogged, setMinutesLogged] = useState(
    data.todaySession?.minutesLogged ?? 0
  );
  const [saving, setSaving] = useState(false);

  // Stanford Cyclic Sighing 5-Min Pacer (9s cycle: 0-2.5s Inhale 1, 2.5-3.5s Top-up, 3.5-9.0s Exhale)
  const [sighRunning, setSighRunning] = useState(false);
  const [sighElapsedMs, setSighElapsedMs] = useState(0);

  // Candidate Profile Editor
  const [majorSubject, setMajorSubject] = useState(data.settings.majorSubject);
  const [cadre1, setCadre1] = useState(data.settings.cadre1);
  const [cadre2, setCadre2] = useState(data.settings.cadre2);
  const [cadre3, setCadre3] = useState(data.settings.cadre3);
  const [homeDistrict, setHomeDistrict] = useState(data.settings.homeDistrict);
  const [homeUpazila, setHomeUpazila] = useState(data.settings.homeUpazila);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (!sighRunning) return;
    const id = setInterval(() => {
      setSighElapsedMs((prev) => {
        if (prev + 250 >= 300_000) {
          setSighRunning(false);
          return 300_000;
        }
        return prev + 250;
      });
    }, 250);
    return () => clearInterval(id);
  }, [sighRunning]);

  const cyclePosMs = sighElapsedMs % 9000;
  const sighPhase =
    cyclePosMs < 2500
      ? "1. Inhale Gently (Nose — 2.5s)"
      : cyclePosMs < 3500
      ? "2. Short Top-Up Inhale (Nose — 1.0s)"
      : "3. Long Slow Exhale (Mouth — 5.5s)";
  const sighColor =
    cyclePosMs < 2500
      ? "bg-[#ECFDF3] border-[#16A34A] text-[#14532D]"
      : cyclePosMs < 3500
      ? "bg-[#FEF3C7] border-[#D97706] text-[#92400E]"
      : "bg-[#111111] border-[#111111] text-white";

  const remainingSec = Math.max(0, Math.ceil((300_000 - sighElapsedMs) / 1000));
  const remMin = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const remSec = String(remainingSec % 60).padStart(2, "0");

  const s = data.todaySession;
  const dayMeta =
    VIVA_WEEKLY_ROUTINE.find((d) => d.dayKey === selectedDay) ??
    VIVA_WEEKLY_ROUTINE[0];
  const phaseMeta =
    VIVA_PHASES.find((p) => p.phase === data.settings.phase) ?? VIVA_PHASES[0];

  const saveSessionPatch = async (patch: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch("/api/viva/session", {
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
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    await onUpdateSettings({
      majorSubject,
      cadre1,
      cadre2,
      cadre3,
      homeDistrict,
      homeUpazila,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {s?.isFloorMode && (
        <section className="border-2 border-[#D97706] bg-[#FEF3C7] p-4 space-y-1.5 text-xs">
          <div className="font-extrabold text-[#92400E] flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" />
            10-Minute Emergency Floor Active — Keep Daily Speaking Cue Alive
          </div>
          <p className="text-[#78350F]">
            1) Speak one 45-second Dossier answer aloud + 2) Complete 5 minutes
            of Cyclic Sighing. Never Miss Twice.
          </p>
        </section>
      )}

      {/* Weekly Micro-Routine & 5 Daily Checkboxes */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              {phaseMeta.title} ({phaseMeta.minutesPerDay}m/day ·{" "}
              {phaseMeta.weeks})
            </h2>
            <p className="text-xs text-[#52525B]">{phaseMeta.focus}</p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span>Log mins:</span>
            <input
              type="number"
              min={0}
              max={240}
              value={minutesLogged}
              onChange={(e) => setMinutesLogged(Number(e.target.value) || 0)}
              className="w-16 border border-[#111111] px-2 py-1 text-right"
            />
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveSessionPatch({ minutesLogged })}
              className="btn-outline-ink px-2.5 py-1 text-xs"
            >
              Save
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {VIVA_WEEKLY_ROUTINE.map((d) => (
            <button
              key={d.dayKey}
              type="button"
              onClick={() => {
                setSelectedDay(d.dayKey);
                void saveSessionPatch({ dayTemplate: d.dayKey });
              }}
              className={`px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                d.dayKey === selectedDay
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
              }`}
            >
              {d.label.split(" ")[0]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#FBFBF8] border border-[#111111] p-3.5 text-xs">
          <div>
            <div className="font-mono text-[10px] font-bold text-[#16A34A]">
              MORNING BLOCK
            </div>
            <div className="font-semibold text-[#111111] mt-0.5">
              {dayMeta.morningBlock}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] font-bold text-[#111111]">
              EVENING BLOCK
            </div>
            <div className="font-semibold text-[#111111] mt-0.5">
              {dayMeta.eveningBlock}
            </div>
          </div>
        </div>

        {/* 5 Daily Drill Checkboxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          {(
            [
              ["phoneticsShadowingDone", "Phonetics / Shadowing", "phonetics"],
              ["fluencyDrillDone", "4/3/2 or 45s Fluency", "phonetics"],
              ["boardSimDone", "3-Member Board / Coach", "board"],
              ["cyclicSighingDone", "5m Cyclic Sighing", null],
              ["videoAuditDone", "Muted + Audio Video Audit", "board"],
            ] as Array<[string, string, VivaTab | null]>
          ).map(([field, label, jump]) => {
            const done = Boolean(
              s?.[field as keyof typeof s]
            );
            return (
              <div
                key={field}
                className={`border-2 p-3 flex flex-col justify-between gap-2 ${
                  done
                    ? "border-[#16A34A] bg-[#ECFDF3]"
                    : "border-[#111111] bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-[#111111]">{label}</span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void saveSessionPatch({ [field]: !done })
                    }
                    className="cursor-pointer shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#52525B]" />
                    )}
                  </button>
                </div>
                {jump && (
                  <button
                    type="button"
                    onClick={() => onJumpTab(jump)}
                    className="text-[11px] font-mono font-bold text-[#15803D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Open <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Stanford Cyclic Sighing Pacer + Excitement Reappraisal */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-ink bg-white p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#111111] flex items-center gap-1.5">
              <Wind className="w-4 h-4 text-[#16A34A]" />
              5-Minute Cyclic Sighing Pacer (Stanford Trial, Balban 2023)
            </h3>
            <span className="font-mono text-sm font-extrabold">
              {remMin}:{remSec}
            </span>
          </div>

          <div
            className={`border-2 p-5 text-center font-extrabold text-sm transition-colors ${sighColor}`}
          >
            {sighRunning ? sighPhase : "Ready: Double Nasal Inhale + Long Mouth Exhale"}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSighRunning((r) => !r)}
              className="btn-emerald-flat px-4 py-2 text-xs"
            >
              {sighRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Start 5-Min Pacer
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setSighRunning(false);
                setSighElapsedMs(0);
              }}
              className="btn-outline-ink px-3 py-2 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={() => void saveSessionPatch({ cyclicSighingDone: true })}
              className="btn-outline-ink px-3 py-2 text-xs ml-auto"
            >
              ✓ Mark Sighing Done
            </button>
          </div>

          <div className="border border-[#111111] bg-[#FEF3C7] p-3 text-xs text-[#78350F]">
            <div className="font-extrabold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Excitement Reappraisal (Brooks 2014, Harvard):
            </div>
            <p className="mt-1">
              Never tell yourself &ldquo;calm down&rdquo; before entering the
              boardroom. Say aloud: <strong>&ldquo;I am excited to present my
              preparation.&rdquo;</strong> It channels high arousal into sharp
              vocal energy.
            </p>
          </div>
        </div>

        {/* Personal Candidate Profile (Auto-Personalizes Prompts 1 & 4) */}
        <div className="card-crisp bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Personal Candidate Profile (Personalizes AI Board Prompts)
            </h3>
            {profileSaved && (
              <span className="font-mono text-xs font-bold text-[#16A34A]">
                ✓ Saved
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="block font-bold">
              Honours / Master&apos;s Major
              <input
                type="text"
                value={majorSubject}
                onChange={(e) => setMajorSubject(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
            <label className="block font-bold">
              1st Cadre Choice
              <input
                type="text"
                value={cadre1}
                onChange={(e) => setCadre1(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
            <label className="block font-bold">
              2nd Cadre Choice
              <input
                type="text"
                value={cadre2}
                onChange={(e) => setCadre2(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
            <label className="block font-bold">
              3rd Cadre Choice
              <input
                type="text"
                value={cadre3}
                onChange={(e) => setCadre3(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
            <label className="block font-bold">
              Home District
              <input
                type="text"
                value={homeDistrict}
                onChange={(e) => setHomeDistrict(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
            <label className="block font-bold">
              Home Upazila
              <input
                type="text"
                value={homeUpazila}
                onChange={(e) => setHomeUpazila(e.target.value)}
                className="input-minimal text-xs mt-1"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => void handleSaveProfile()}
            className="btn-primary px-4 py-1.5 text-xs"
          >
            Save Viva Profile
          </button>
        </div>
      </section>
    </div>
  );
}
