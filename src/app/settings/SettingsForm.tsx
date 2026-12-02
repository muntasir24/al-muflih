"use client";

import { useActionState } from "react";
import { CheckCircle2, AlertCircle, Save } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  updateUserSettingsAction,
  type SettingsActionState,
} from "./actions";

interface SettingsFormProps {
  initial: {
    displayName: string;
    city: string;
    country: string;
    timezone: string;
    madhab: string;
    calculationMethod: number;
    dayCutoffHour: number;
    istighfarTarget: number;
    duroodTarget: number;
    ramadanMode: boolean;
  };
}

const initialState: SettingsActionState = {
  status: "idle",
  message: "",
};

export function SettingsForm({ initial }: SettingsFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateUserSettingsAction,
    initialState
  );

  return (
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
            Daily Istighfar Target
          </label>
          <input
            type="number"
            name="istighfarTarget"
            defaultValue={initial.istighfarTarget}
            min={10}
            max={10000}
            className="input-minimal font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
            Daily Durood Target
          </label>
          <input
            type="number"
            name="duroodTarget"
            defaultValue={initial.duroodTarget}
            min={10}
            max={10000}
            className="input-minimal font-mono"
          />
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
  );
}
