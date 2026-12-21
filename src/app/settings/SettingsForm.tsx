"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Save,
  RotateCcw,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  DEFAULT_DAILY_ITEMS,
  DEFAULT_IBADAH_SCORING_RULES,
  DEFAULT_MUMINUN_QUESTIONS,
  IBADAH_RULE_LABELS,
  type DailyItemConfig,
  type IbadahLogDTO,
  type IbadahRuleKey,
  type IbadahScoringRules,
  type MuminunAuditKey,
  type PrayerKey,
} from "@/lib/ibadah/types";
import {
  DEFAULT_STUDY_SCORING_RULES,
  type StudyScoringRules,
} from "@/lib/syllabus/types";
import {
  updateDailyItemsConfigAction,
  updateLockedAnswersAction,
  updateMuminunQuestionsAction,
  updateScoringRulesAction,
  updateStudyScoringRulesAction,
  updateUserSettingsAction,
  type SettingsActionState,
} from "./actions";

interface SettingsFormProps {
  email: string;
  todayLogical: string;
  initial: {
    displayName: string;
    city: string;
    country: string;
    timezone: string;
    madhab: string;
    calculationMethod: number;
    dayCutoffHour: number;
    ramadanMode: boolean;
    lastSadaqahDate: string;
  };
  initialQuestions: Record<MuminunAuditKey, string>;
  initialScoringRules: IbadahScoringRules;
  initialStudyScoringRules: StudyScoringRules;
  initialDailyItems: DailyItemConfig[];
  initialTodayLog: IbadahLogDTO;
}

const initialState: SettingsActionState = {
  status: "idle",
  message: "",
};

const QUESTION_FIELDS: Array<{ key: MuminunAuditKey; label: string }> = [
  { key: "khushuSalah", label: "Ayah 23:2 — Khushu in 5 Wakt Salah" },
  { key: "avoidIdleTalk", label: "Ayah 23:3 — Avoiding Idle Talk" },
  {
    key: "monthlySadaqah",
    label: "Ayah 23:4 — Monthly Sadaqah / Zakah (30-day lock)",
  },
  { key: "guardChastity", label: "Ayah 23:5–6 — Guarding Gaze & Chastity" },
  { key: "avoidTransgression", label: "Ayah 23:7 — Avoiding Transgression" },
  { key: "trustsCovenants", label: "Ayah 23:8 — Trusts & Covenants" },
  { key: "guardPrayers", label: "Ayah 23:9 — Guarding All 5 Prayers (5 Wakt)" },
  { key: "fearfulHearts", label: "Ayah 23:60 — Humility & Fear of Acceptance" },
];

const PRAYER_LIST: Array<{ key: PrayerKey; label: string }> = [
  { key: "fajr", label: "Fajr" },
  { key: "dhuhr", label: "Dhuhr" },
  { key: "asr", label: "Asr" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isha", label: "Isha" },
];

const RULE_KEYS = Object.keys(DEFAULT_IBADAH_SCORING_RULES) as IbadahRuleKey[];

export function SettingsForm({
  email,
  todayLogical,
  initial,
  initialQuestions,
  initialScoringRules,
  initialStudyScoringRules,
  initialDailyItems,
  initialTodayLog,
}: SettingsFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateUserSettingsAction,
    initialState
  );
  const [qState, qFormAction, qIsPending] = useActionState(
    updateMuminunQuestionsAction,
    initialState
  );
  const [rState, rFormAction, rIsPending] = useActionState(
    updateScoringRulesAction,
    initialState
  );
  const [srState, srFormAction, srIsPending] = useActionState(
    updateStudyScoringRulesAction,
    initialState
  );
  const [dState, dFormAction, dIsPending] = useActionState(
    updateDailyItemsConfigAction,
    initialState
  );
  const [lState, lFormAction, lIsPending] = useActionState(
    updateLockedAnswersAction,
    initialState
  );

  const [questions, setQuestions] =
    useState<Record<MuminunAuditKey, string>>(initialQuestions);
  const [rules, setRules] = useState<IbadahScoringRules>(initialScoringRules);
  const [studyRules, setStudyRules] = useState<StudyScoringRules>(initialStudyScoringRules);
  const [dailyItems, setDailyItems] =
    useState<DailyItemConfig[]>(initialDailyItems);
  const [sadaqahDate, setSadaqahDate] = useState<string>(
    initial.lastSadaqahDate
  );
  const [settingsTab, setSettingsTab] = useState<"ibadah" | "study">("ibadah");

  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === "#study-scoring-rules") {
        setSettingsTab("study");
      }
    };
    queueMicrotask(syncFromHash);
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  function addDailyItem() {
    const newId = `item_${Date.now().toString(36)}`;
    setDailyItems((prev) => [
      ...prev,
      {
        id: newId,
        title: "New Surah / Dua",
        subtitle: "Daily routine",
        donePoints: 10,
        missPenalty: 0,
        optional: true,
      },
    ]);
  }

  return (
    <div className="space-y-8">
      {/* 2-Tab Switcher: Ibadah Settings vs. Study Settings */}
      <nav className="grid grid-cols-2 border-2 border-[#111111] bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setSettingsTab("ibadah")}
          className={`px-4 py-3 text-xs sm:text-sm font-bold border-r border-[#111111] cursor-pointer ${
            settingsTab === "ibadah"
              ? "bg-[#16A34A] text-white"
              : "bg-white text-[#111111] hover:bg-[#ECFDF3]"
          }`}
        >
          Ibadah &amp; Prayer Settings
        </button>
        <button
          type="button"
          onClick={() => setSettingsTab("study")}
          className={`px-4 py-3 text-xs sm:text-sm font-bold cursor-pointer ${
            settingsTab === "study"
              ? "bg-[#111111] text-white"
              : "bg-white text-[#111111] hover:bg-[#FBFBF8]"
          }`}
        >
          Study &amp; BCS Settings
        </button>
      </nav>

      {settingsTab === "ibadah" && (
        <>
          {/* SECTION 1: Edit Today's Locked YES/NO Answers & Sadaqah Paid Status */}
      <section
        id="locked-answers"
        className="card-featured overflow-hidden bg-white"
      >
        <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase border-b border-[#111111] flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            EDIT TODAY&apos;S LOCKED YES / NO ANSWERS ({todayLogical})
          </span>
          <span>ANTI-ACCIDENTAL CLICK OVERRIDE</span>
        </div>

        <form action={lFormAction} className="p-6 sm:p-7 space-y-5">
          <input type="hidden" name="logDate" value={todayLogical} />
          <p className="text-xs text-[#52525B]">
            Once you mark YES or NO on <code className="font-mono">/ibadah</code>, answers lock to prevent accidental taps. Override any answer, prayer status, or your 30-day Sadaqah/Zakah Paid date here.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {QUESTION_FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block text-[11px] font-mono uppercase text-[#52525B] mb-1">
                  {f.label}
                </label>
                <select
                  name={`ans_${f.key}`}
                  defaultValue={initialTodayLog.muminunAudit[f.key] ?? ""}
                  className="input-minimal text-xs font-mono"
                >
                  <option value="">Unanswered (Unlocked)</option>
                  <option value="yes">YES (Locked)</option>
                  <option value="no">NO (Locked)</option>
                </select>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#E4E4DF]">
            <div className="text-[11px] font-mono uppercase text-[#52525B] mb-2">
              Today&apos;s 5 Wakt Salah Breakdown
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {PRAYER_LIST.map((p) => (
                <div key={p.key}>
                  <label className="block text-[10px] font-mono font-bold uppercase text-[#111111] mb-1">
                    {p.label}
                  </label>
                  <select
                    name={`prayer_${p.key}`}
                    defaultValue={initialTodayLog[p.key]}
                    className="input-minimal text-xs font-mono py-1.5"
                  >
                    <option value="none">Unset</option>
                    <option value="on_time">Prayed ✓</option>
                    <option value="masjid">Masjid ★</option>
                    <option value="qada">Qada</option>
                    <option value="missed">Missed ✕</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E4E4DF] flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[11px] font-mono uppercase text-[#52525B] mb-1">
                Monthly Sadaqah / Zakah Paid Date (Stays &ldquo;Paid&rdquo; for 30 Days)
              </label>
              <input
                type="date"
                name="lastSadaqahDate"
                value={sadaqahDate}
                onChange={(e) => setSadaqahDate(e.target.value)}
                className="input-minimal font-mono text-xs"
              />
            </div>
            {sadaqahDate && (
              <button
                type="button"
                onClick={() => setSadaqahDate("")}
                className="btn-outline-ink px-3 py-2 text-xs"
              >
                Clear Paid Status
              </button>
            )}
          </div>

          {lState.status !== "idle" && (
            <div
              className={`p-3 border text-xs font-semibold flex items-center gap-2 ${
                lState.status === "saved"
                  ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                  : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
              }`}
            >
              {lState.status === "saved" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{lState.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={lIsPending}
            className="btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
          >
            {lIsPending ? (
              <AlMuflihSpinner size="xs" invert />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {lIsPending ? "Updating..." : "Update Locked Answers"}
          </button>
        </form>
      </section>

      {/* SECTION 2: Editable Must-Do Daily Surahs & Duas */}
      <section
        id="daily-items"
        className="card-crisp overflow-hidden bg-white"
      >
        <div className="bg-[#111111] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase flex flex-wrap items-center justify-between gap-2">
          <span>MUST-DO DAILY SURAHS &amp; DUAS (ADD / EDIT TITLE, SUBTITLE &amp; POINTS)</span>
          <button
            type="button"
            onClick={() =>
              setDailyItems(DEFAULT_DAILY_ITEMS.map((item) => ({ ...item })))
            }
            className="inline-flex items-center gap-1 text-[#FACC15] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Defaults
          </button>
        </div>

        <form action={dFormAction} className="p-6 sm:p-7 space-y-5">
          <input
            type="hidden"
            name="dailyItemsJson"
            value={JSON.stringify(dailyItems)}
          />
          <p className="text-xs text-[#52525B]">
            Add as many daily Surahs or Duas as you want, edit both the <strong>Title</strong> and the <strong>grey subtitle</strong> below it, and set their points &amp; optional status.
          </p>

          <div className="space-y-3">
            {dailyItems.map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 bg-[#FBFBF8] border border-[#111111] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                    Surah / Dua Name
                  </label>
                  <input
                    value={item.title}
                    onChange={(e) =>
                      setDailyItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, title: e.target.value } : it
                        )
                      )
                    }
                    required
                    placeholder="e.g. Ayat al-Kursi"
                    className="input-minimal text-xs font-bold font-bangla py-1.5"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                    Grey Subtitle
                  </label>
                  <input
                    value={item.subtitle}
                    onChange={(e) =>
                      setDailyItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, subtitle: e.target.value } : it
                        )
                      )
                    }
                    placeholder="e.g. After every Salah"
                    className="input-minimal text-xs font-mono py-1.5"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-[10px] font-mono uppercase text-[#15803D] mb-1">
                    +Pts
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={item.donePoints}
                    onChange={(e) =>
                      setDailyItems((prev) =>
                        prev.map((it, i) =>
                          i === idx
                            ? { ...it, donePoints: Number(e.target.value) || 0 }
                            : it
                        )
                      )
                    }
                    className="input-minimal text-xs font-mono py-1.5 px-2 text-[#15803D] font-bold"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-[10px] font-mono uppercase text-[#B91C1C] mb-1">
                    -Pts
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    disabled={item.optional}
                    value={item.optional ? 0 : item.missPenalty}
                    onChange={(e) =>
                      setDailyItems((prev) =>
                        prev.map((it, i) =>
                          i === idx
                            ? { ...it, missPenalty: Number(e.target.value) || 0 }
                            : it
                        )
                      )
                    }
                    className="input-minimal text-xs font-mono py-1.5 px-2 text-[#B91C1C] font-bold disabled:opacity-40"
                  />
                </div>

                <div className="sm:col-span-2 pb-1.5">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-mono cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.optional}
                      onChange={(e) =>
                        setDailyItems((prev) =>
                          prev.map((it, i) =>
                            i === idx
                              ? { ...it, optional: e.target.checked }
                              : it
                          )
                        )
                      }
                      className="w-4 h-4 accent-[#16A34A]"
                    />
                    <span>{item.optional ? "Optional" : "Required"}</span>
                  </label>
                </div>

                <div className="sm:col-span-1 flex justify-end pb-1">
                  <button
                    type="button"
                    disabled={dailyItems.length <= 1}
                    onClick={() =>
                      setDailyItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    title="Remove item"
                    className="p-1.5 border border-[#E4E4DF] bg-white text-[#52525B] hover:border-[#DC2626] hover:text-[#DC2626] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={addDailyItem}
              className="btn-secondary px-4 py-2 text-xs"
            >
              <Plus className="w-4 h-4" />
              Add Surah / Dua
            </button>

            <button
              type="submit"
              disabled={dIsPending}
              className="btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
            >
              {dIsPending ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {dIsPending ? "Saving..." : "Save Surahs & Duas"}
            </button>
          </div>

          {dState.status !== "idle" && (
            <div
              className={`p-3 border text-xs font-semibold flex items-center gap-2 ${
                dState.status === "saved"
                  ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                  : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
              }`}
            >
              {dState.status === "saved" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{dState.message}</span>
            </div>
          )}
        </form>
      </section>

      {/* SECTION 3: Custom Ibadah Points & Optional / Mandatory Rules */}
      <section
        id="scoring-rules"
        className="card-crisp overflow-hidden bg-white"
      >
        <div className="bg-[#111111] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase flex items-center justify-between">
          <span>IBADAH POINTS &amp; OPTIONAL RULES (CODEFORCES RATING ENGINE)</span>
          <button
            type="button"
            onClick={() => setRules({ ...DEFAULT_IBADAH_SCORING_RULES })}
            className="inline-flex items-center gap-1 text-[#FACC15] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Defaults
          </button>
        </div>

        <form action={rFormAction} className="p-6 sm:p-7 space-y-5">
          <p className="text-xs text-[#52525B]">
            Configure how many points each Salah, Surah Al-Mu&apos;minun quality, and Tahajjud adds when <strong>Done (+pts)</strong> and subtracts when <strong>Not Done (-pts)</strong>. Check <strong>Optional</strong> to award <strong>0</strong> when skipped.
          </p>

          <div className="overflow-x-auto border border-[#111111]">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#FBFBF8] border-b-2 border-[#111111] font-mono text-[10px] uppercase text-[#52525B]">
                  <th className="py-2.5 px-3">Ibadah Item</th>
                  <th className="py-2.5 px-3 w-28">Done (+pts)</th>
                  <th className="py-2.5 px-3 w-32">Not Done (-pts)</th>
                  <th className="py-2.5 px-3 w-28 text-center">Optional?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4DF]">
                {RULE_KEYS.map((key) => {
                  const meta = IBADAH_RULE_LABELS[key];
                  const rule = rules[key];
                  return (
                    <tr key={key} className="hover:bg-[#FBFBF8]">
                      <td className="py-2 px-3">
                        <div className="font-bold text-[#111111]">
                          {meta.label}
                        </div>
                        <div className="text-[10px] font-mono text-[#52525B]">
                          {meta.group}
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          name={`rule_done_${key}`}
                          min={0}
                          max={200}
                          value={rule.donePoints}
                          onChange={(e) =>
                            setRules((prev) => ({
                              ...prev,
                              [key]: {
                                ...prev[key],
                                donePoints: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="input-minimal font-mono text-xs py-1 px-2 text-[#15803D] font-bold"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          name={`rule_miss_${key}`}
                          min={0}
                          max={200}
                          value={rule.optional ? 0 : rule.missPenalty}
                          disabled={rule.optional}
                          onChange={(e) =>
                            setRules((prev) => ({
                              ...prev,
                              [key]: {
                                ...prev[key],
                                missPenalty: Number(e.target.value) || 0,
                              },
                            }))
                          }
                          className="input-minimal font-mono text-xs py-1 px-2 text-[#B91C1C] font-bold disabled:opacity-40 disabled:bg-[#F1F2EE]"
                        />
                      </td>
                      <td className="py-2 px-3 text-center">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer font-mono text-[11px]">
                          <input
                            type="checkbox"
                            name={`rule_opt_${key}`}
                            checked={rule.optional}
                            onChange={(e) =>
                              setRules((prev) => ({
                                ...prev,
                                [key]: {
                                  ...prev[key],
                                  optional: e.target.checked,
                                },
                              }))
                            }
                            className="w-4 h-4 accent-[#16A34A]"
                          />
                          <span className="text-[#52525B]">
                            {rule.optional ? "0 skip" : "Req"}
                          </span>
                        </label>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {rState.status !== "idle" && (
            <div
              className={`p-3 border text-xs font-semibold flex items-center gap-2 ${
                rState.status === "saved"
                  ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                  : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
              }`}
            >
              {rState.status === "saved" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{rState.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={rIsPending}
            className="btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
          >
            {rIsPending ? (
              <AlMuflihSpinner size="xs" invert />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {rIsPending ? "Saving Rules..." : "Save Points & Optional Rules"}
          </button>
        </form>
      </section>

      {/* SECTION 4: Editable Surah Al-Mu'minun Questions */}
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

        <form action={qFormAction} className="p-6 sm:p-7 space-y-5">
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
        </form>
      </section>

      {/* SECTION 5: General Prayer & Location Preferences */}
      <section className="card-crisp overflow-hidden bg-white">
        <div className="bg-[#FBFBF8] text-[#111111] text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase border-b border-[#111111] flex items-center justify-between">
          <span>GENERAL PRAYER &amp; LOCATION PREFERENCES</span>
          <span>{email}</span>
        </div>

        <form action={formAction} className="p-6 sm:p-7 space-y-6">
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
                City (for Tahajjud Window API)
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
        </form>
      </section>
        </>
      )}

      {settingsTab === "study" && (
        <>
          {/* SECTION 3B: Study Rating Graph Points & Rules (Phase 3) */}
          <section
            id="study-scoring-rules"
            className="card-crisp overflow-hidden bg-white"
          >
            <div className="bg-[#111111] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase flex items-center justify-between">
              <span>STUDY RATING GRAPH • +PTS / -PTS RULES</span>
              <button
                type="button"
                onClick={() => setStudyRules({ ...DEFAULT_STUDY_SCORING_RULES })}
                className="inline-flex items-center gap-1 text-[#FACC15] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Defaults
              </button>
            </div>

            <form action={srFormAction} className="p-6 sm:p-7 space-y-5">
              <p className="text-xs text-[#52525B]">
                Customize how your Codeforces-style Study Rating Graph (starts at 600) awards{" "}
                <strong className="text-[#15803D]">+pts</strong> for completed Todo tasks, target chunks, and uploaded HTML notes, and applies{" "}
                <strong className="text-[#B91C1C]">-pts</strong> for missed planned tasks.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1">
                    Todo Completed (+pts)
                  </label>
                  <input
                    type="number"
                    name="study_taskDonePoints"
                    min={0}
                    max={200}
                    value={studyRules.taskDonePoints}
                    onChange={(e) =>
                      setStudyRules((prev) => ({
                        ...prev,
                        taskDonePoints: Number(e.target.value) || 0,
                      }))
                    }
                    className="input-minimal font-mono font-bold text-[#15803D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1">
                    Missed Planned Todo (-pts)
                  </label>
                  <input
                    type="number"
                    name="study_taskMissPenalty"
                    min={0}
                    max={200}
                    value={studyRules.taskMissPenalty}
                    onChange={(e) =>
                      setStudyRules((prev) => ({
                        ...prev,
                        taskMissPenalty: Number(e.target.value) || 0,
                      }))
                    }
                    className="input-minimal font-mono font-bold text-[#B91C1C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1">
                    Target Chunk Done (+pts)
                  </label>
                  <input
                    type="number"
                    name="study_chunkDonePoints"
                    min={0}
                    max={200}
                    value={studyRules.chunkDonePoints}
                    onChange={(e) =>
                      setStudyRules((prev) => ({
                        ...prev,
                        chunkDonePoints: Number(e.target.value) || 0,
                      }))
                    }
                    className="input-minimal font-mono font-bold text-[#15803D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1">
                    HTML Note Upload (+pts)
                  </label>
                  <input
                    type="number"
                    name="study_htmlUploadBonus"
                    min={0}
                    max={200}
                    value={studyRules.htmlUploadBonus}
                    onChange={(e) =>
                      setStudyRules((prev) => ({
                        ...prev,
                        htmlUploadBonus: Number(e.target.value) || 0,
                      }))
                    }
                    className="input-minimal font-mono font-bold text-[#15803D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1">
                    Daily Heatmap Goal (actions)
                  </label>
                  <input
                    type="number"
                    name="study_dailyGoalTasks"
                    min={1}
                    max={20}
                    value={studyRules.dailyGoalTasks}
                    onChange={(e) =>
                      setStudyRules((prev) => ({
                        ...prev,
                        dailyGoalTasks: Number(e.target.value) || 1,
                      }))
                    }
                    className="input-minimal font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1">
                    Zero Study Day Penalty (-pts)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      name="study_zeroStudyPenalty"
                      min={0}
                      max={200}
                      disabled={studyRules.zeroStudyOptional}
                      value={studyRules.zeroStudyOptional ? 0 : studyRules.zeroStudyPenalty}
                      onChange={(e) =>
                        setStudyRules((prev) => ({
                          ...prev,
                          zeroStudyPenalty: Number(e.target.value) || 0,
                        }))
                      }
                      className="input-minimal font-mono font-bold text-[#B91C1C] disabled:opacity-40"
                    />
                    <label className="inline-flex items-center gap-1 text-[11px] font-mono shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        name="study_zeroStudyOptional"
                        checked={studyRules.zeroStudyOptional}
                        onChange={(e) =>
                          setStudyRules((prev) => ({
                            ...prev,
                            zeroStudyOptional: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#16A34A]"
                      />
                      <span>Skip 0</span>
                    </label>
                  </div>
                </div>
              </div>

              {srState.status !== "idle" && (
                <div
                  className={`p-3 border text-xs font-semibold flex items-center gap-2 ${
                    srState.status === "saved"
                      ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                      : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
                  }`}
                >
                  {srState.status === "saved" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{srState.message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={srIsPending}
                className="btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
              >
                {srIsPending ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {srIsPending ? "Saving Study Rules..." : "Save Study Rating Rules"}
              </button>
            </form>
          </section>

          {/* Quick Links to Per-Engine FSRS Retention & Daily Drip Controls */}
          <section className="card-crisp bg-white p-6 space-y-3">
            <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#111111]">
              FSRS-6 Retention (DR) &amp; Daily Drip Settings
            </h3>
            <p className="text-xs text-[#52525B]">
              Each study engine manages its own Desired Retention (80% / 85% / 90%) and Daily New-Card Cap directly in its header bar:
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/syllabus" className="btn-outline-ink px-3.5 py-2 text-xs">
                Syllabus &amp; Uttoron (/syllabus) →
              </Link>
              <Link href="/exams" className="btn-outline-ink px-3.5 py-2 text-xs">
                OMR &amp; Mistake Vault (/exams) →
              </Link>
              <Link href="/vocab" className="btn-outline-ink px-3.5 py-2 text-xs">
                Vocab FSRS &amp; Drip (/vocab) →
              </Link>
              <Link href="/constitution" className="btn-outline-ink px-3.5 py-2 text-xs">
                Constitution FSRS &amp; Drip (/constitution) →
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
