"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, AlertCircle, Save, RotateCcw } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  DEFAULT_MUMINUN_QUESTIONS,
  type MuminunAuditKey,
} from "@/lib/ibadah/types";
import {
  updateMuminunQuestionsAction,
  updateUserSettingsAction,
  type SettingsActionState,
} from "./actions";

interface SettingsFormProps {
  email: string;
  initial: {
    displayName: string;
    city: string;
    country: string;
    timezone: string;
    madhab: string;
    calculationMethod: number;
    dayCutoffHour: number;
    ramadanMode: boolean;
  };
  initialQuestions: Record<MuminunAuditKey, string>;
}

const initialState: SettingsActionState = {
  status: "idle",
  message: "",
};

const QUESTION_FIELDS: Array<{ key: MuminunAuditKey; label: string }> = [
  { key: "khushuSalah", label: "Ayah 23:2 — Khushu in 5 Wakt Salah" },
  { key: "avoidIdleTalk", label: "Ayah 23:3 — Avoiding Idle Talk" },
  { key: "monthlySadaqah", label: "Ayah 23:4 — Monthly Sadaqah / Zakah (30-day lock)" },
  { key: "guardChastity", label: "Ayah 23:5–7 — Guarding Gaze & Chastity" },
  { key: "trustsCovenants", label: "Ayah 23:8 — Trusts & Covenants" },
  { key: "guardPrayers", label: "Ayah 23:9 — Guarding All 5 Prayers" },
];

export function SettingsForm({
  email,
  initial,
  initialQuestions,
}: SettingsFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateUserSettingsAction,
    initialState
  );
  const [qState, qFormAction, qIsPending] = useActionState(
    updateMuminunQuestionsAction,
    initialState
  );

  const [questions, setQuestions] =
    useState<Record<MuminunAuditKey, string>>(initialQuestions);

  return (
    <div className="space-y-8">
      {/* Card 1: General Ibadah & Prayer Preferences */}
      <div className="card-featured overflow-hidden">
        <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase border-b border-[#111111] flex items-center justify-between">
          <span>★ WORKSPACE PREFERENCES</span>
          <span>{email}</span>
        </div>

        <div className="p-6 sm:p-8">
          <div className="pb-4 mb-6 border-b border-[#E4E4DF]">
            <h1 className="text-2xl font-extrabold text-[#111111]">
              Ibadah &amp; Prayer Settings
            </h1>
            <p className="text-xs text-[#52525B] mt-1">
              Changes save directly to your{" "}
              <code className="font-mono">user_settings</code> table in Neon
              PostgreSQL 18.
            </p>
          </div>

          <form action={formAction} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  Display Name
                </label>
                <input
                  name="displayName"
                  defaultValue={initial.displayName}
                  required
                  className="input-minimal"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  Timezone
                </label>
                <input
                  name="timezone"
                  defaultValue={initial.timezone}
                  required
                  className="input-minimal font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  City (for AlAdhan Prayer Times)
                </label>
                <input
                  name="city"
                  defaultValue={initial.city}
                  required
                  className="input-minimal"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  Country
                </label>
                <input
                  name="country"
                  defaultValue={initial.country}
                  required
                  className="input-minimal"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  Asr Juristic Method (Madhab)
                </label>
                <select
                  name="madhab"
                  defaultValue={initial.madhab}
                  className="input-minimal"
                >
                  <option value="hanafi">Hanafi (Bangladesh Default)</option>
                  <option value="shafi">Shafi / Standard</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  Prayer Calculation Method
                </label>
                <select
                  name="calculationMethod"
                  defaultValue={String(initial.calculationMethod)}
                  className="input-minimal"
                >
                  <option value="1">1 — Univ. of Islamic Sciences, Karachi</option>
                  <option value="3">3 — Muslim World League</option>
                  <option value="4">4 — Umm Al-Qura, Makkah</option>
                  <option value="2">2 — ISNA</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  Late-Night Day Cutoff Hour (0–6 AM)
                </label>
                <input
                  type="number"
                  name="dayCutoffHour"
                  defaultValue={initial.dayCutoffHour}
                  min={0}
                  max={6}
                  className="input-minimal font-mono"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    name="ramadanMode"
                    defaultChecked={initial.ramadanMode}
                    className="w-4 h-4 accent-[#16A34A]"
                  />
                  <span className="text-sm font-bold text-[#111111]">
                    Enable Ramadan Mode
                  </span>
                </label>
              </div>
            </div>

            {state.status !== "idle" && (
              <div
                className={`p-3 border text-xs font-semibold flex items-center gap-2 ${
                  state.status === "saved"
                    ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                    : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
                }`}
              >
                {state.status === "saved" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{state.message}</span>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={isPending}
                className="btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
              >
                {isPending ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isPending ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Card 2: Separate Editable Surah Al-Mu'minun Questions Section */}
      <section
        id="muminun-questions"
        className="card-crisp overflow-hidden bg-white"
      >
        <div className="bg-[#111111] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase flex items-center justify-between">
          <span>SURAH AL-MU&apos;MINUN (23:1–11) • EDITABLE AUDIT QUESTIONS</span>
          <button
            type="button"
            onClick={() => setQuestions({ ...DEFAULT_MUMINUN_QUESTIONS })}
            className="inline-flex items-center gap-1 text-[#FACC15] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Defaults
          </button>
        </div>

        <form action={qFormAction} className="p-6 sm:p-8 space-y-5">
          <p className="text-xs text-[#52525B]">
            Customize the exact self-accountability questions shown under each Ayah of Surah Al-Mu&apos;minun on your Daily Ibadah dashboard (English or Bangla).
          </p>

          <div className="space-y-4">
            {QUESTION_FIELDS.map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                  {field.label}
                </label>
                <input
                  name={`q_${field.key}`}
                  value={questions[field.key]}
                  onChange={(e) =>
                    setQuestions((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  required
                  minLength={3}
                  maxLength={200}
                  className="input-minimal font-bangla"
                />
              </div>
            ))}
          </div>

          {qState.status !== "idle" && (
            <div
              className={`p-3 border text-xs font-semibold flex items-center gap-2 ${
                qState.status === "saved"
                  ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                  : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
              }`}
            >
              {qState.status === "saved" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{qState.message}</span>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={qIsPending}
              className="btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
            >
              {qIsPending ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {qIsPending ? "Saving Questions..." : "Save Audit Questions"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
