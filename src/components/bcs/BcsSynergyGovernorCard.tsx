"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BatteryCharging,
  CalendarClock,
  Check,
  Clock,
  Compass,
  MoonStar,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { GlobalResetControl } from "@/components/ui/GlobalResetControl";
import { BcsJourneyRoadmap } from "@/components/bcs/BcsJourneyRoadmap";
import {
  BcsCodeforcesHeatmap,
  BcsDualProgressBottles,
} from "@/components/bcs/BcsSmartRoutineVisuals";
import type {
  BcsHeatmapPayload,
  DailySynergyPlan,
  RoutineClockPreset,
} from "@/lib/bcs/synergy-governor";

interface BcsSynergyGovernorCardProps {
  plan: DailySynergyPlan;
  heatmap?: BcsHeatmapPayload;
}

function formatHoursLabel(mins: number): string {
  const h = mins / 60;
  return `${mins}m (~${h.toFixed(1)}h)`;
}

const STORAGE_CHANGE_EVENT = "bcs-smart-routine-storage";

function subscribeSmartRoutineStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(STORAGE_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(STORAGE_CHANGE_EVENT, onStoreChange);
  };
}

function getServerSnapshotNull(): string | null {
  return null;
}

export function BcsSynergyGovernorCard({
  plan,
  heatmap,
}: BcsSynergyGovernorCardProps) {
  const router = useRouter();
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const presetStorageKey = "bcs-smart-routine-preset-v1";
  const checksStorageKey = `bcs-smart-routine-checks:${plan.todayLogical}`;
  const defaultPreset: RoutineClockPreset = plan.ramadanMode
    ? "ramadan"
    : "early_bird";

  const storedPresetRaw = useSyncExternalStore(
    subscribeSmartRoutineStorage,
    () => {
      try {
        return window.localStorage.getItem(presetStorageKey);
      } catch {
        return null;
      }
    },
    getServerSnapshotNull
  );

  const storedChecksRaw = useSyncExternalStore(
    subscribeSmartRoutineStorage,
    () => {
      try {
        return window.localStorage.getItem(checksStorageKey);
      } catch {
        return null;
      }
    },
    getServerSnapshotNull
  );

  const clockPreset: RoutineClockPreset =
    storedPresetRaw === "fajr_5am" ||
    storedPresetRaw === "early_bird" ||
    storedPresetRaw === "flexible_day" ||
    storedPresetRaw === "ramadan"
      ? storedPresetRaw
      : defaultPreset;

  const manualChecks = useMemo<Record<string, boolean>>(() => {
    if (!storedChecksRaw) return {};
    try {
      const parsed = JSON.parse(storedChecksRaw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, boolean>;
      }
    } catch {
      // Ignore invalid JSON
    }
    return {};
  }, [storedChecksRaw]);

  function handleSelectClockPreset(preset: RoutineClockPreset) {
    try {
      window.localStorage.setItem(presetStorageKey, preset);
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // Ignore storage failure
    }
  }

  function handleToggleSlot(slotId: string, currentChecked: boolean) {
    const next = { ...manualChecks, [slotId]: !currentChecked };
    try {
      window.localStorage.setItem(checksStorageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // Ignore storage failure
    }
  }

  function handleResetManualChecks() {
    try {
      window.localStorage.removeItem(checksStorageKey);
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // Ignore storage failure
    }
  }

  async function handleToggleEasyMode(activate: boolean) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bcs/synergy/mvd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activate }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Failed to switch Easy Day Mode.");
      }
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to switch Easy Day Mode."
      );
    } finally {
      setBusy(false);
    }
  }

  const slotStates = plan.scheduleSlots.map((slot) => {
    const checked =
      slot.id in manualChecks ? manualChecks[slot.id] : slot.autoCompleted;
    return { slot, checked };
  });

  const todayDoneCount = slotStates.filter((s) => s.checked).length;
  const todayTotalCount = slotStates.length;
  const todayDoneMins = slotStates
    .filter((s) => s.checked)
    .reduce((sum, s) => sum + s.slot.durationMins, 0);
  const todayTotalMins = slotStates.reduce(
    (sum, s) => sum + s.slot.durationMins,
    0
  );

  const hasManualOverrides = Object.keys(manualChecks).length > 0;
  const { countdown } = plan;

  return (
    <section
      id="synergy-governor"
      className="card-featured bg-white overflow-hidden"
    >
      {/* Top Banner + 10-Month Countdown */}
      <div
        className={`px-5 py-3 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold ${
          plan.isGlobalMvdActive
            ? "bg-[#FEF08A] text-[#111111]"
            : "bg-[#111111] text-white"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Compass
            className={`w-4 h-4 ${
              plan.isGlobalMvdActive ? "text-[#111111]" : "text-[#4ADE80]"
            }`}
          />
          {isEn
            ? "SMART DAILY ROUTINE & 10-MONTH PROGRESS HUB"
            : "স্মার্ট রুটিন ও ১০ মাসের বিসিএস অগ্রগতি"}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {plan.ramadanMode && (
            <span className="px-2 py-0.5 bg-[#16A34A] text-white inline-flex items-center gap-1">
              <MoonStar className="w-3 h-3" />
              {isEn ? "RAMADAN MODE ON" : "রমজান রুটিন"}
            </span>
          )}
          <span
            className={`px-2 py-0.5 border ${
              plan.isGlobalMvdActive
                ? "bg-white text-[#111111] border-[#111111]"
                : "bg-[#FACC15] text-[#111111] border-[#111111]"
            }`}
          >
            {countdown.isPreCampaign
              ? isEn
                ? `${countdown.monthsLeft}M ${countdown.extraDaysLeft}D LEFT • STARTS IN ${countdown.daysUntilStart}D`
                : `বাকি ${countdown.monthsLeft} মাস ${countdown.extraDaysLeft} দিন • শুরু ${countdown.daysUntilStart} দিনে`
              : isEn
              ? `MONTH ${countdown.currentMonth}/${countdown.campaignMonthsTarget} • ${countdown.monthsLeft}M ${countdown.extraDaysLeft}D LEFT`
              : `মাস ${countdown.currentMonth}/${countdown.campaignMonthsTarget} • বাকি ${countdown.monthsLeft} মাস ${countdown.extraDaysLeft} দিন`}
          </span>
          <span
            className={
              plan.isGlobalMvdActive ? "text-[#111111]" : "text-[#4ADE80]"
            }
          >
            {isEn ? "CLASS:" : "ক্লাস:"} {plan.activeLectureCode}
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* 10-Month Countdown Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 bg-[#ECFDF3] border-2 border-[#16A34A]">
            <div className="text-[10px] font-bold text-[#15803D] inline-flex items-center gap-1">
              <CalendarClock className="w-3.5 h-3.5" />
              {isEn ? "TIME LEFT TO TARGET" : "লক্ষ্য পর্যন্ত বাকি"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#111111] mt-0.5 font-bangla">
              {countdown.monthsLeft} {isEn ? "Mo" : "মাস"}{" "}
              {countdown.extraDaysLeft} {isEn ? "Days" : "দিন"}
            </div>
            <div className="text-[10px] text-[#52525B]">
              ({countdown.weeksLeft} {isEn ? "weeks" : "সপ্তাহ"} · {countdown.totalDaysLeft}d)
            </div>
          </div>

          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="text-[10px] font-bold text-[#52525B]">
              {isEn ? "10-MONTH CAMPAIGN DAY" : "১০ মাসের ক্যাম্পেইন দিন"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#111111] mt-0.5">
              {countdown.isPreCampaign
                ? `Step 0`
                : `Day ${countdown.campaignDay}`}
              <span className="text-xs text-[#52525B]">
                /{countdown.totalCampaignDays}
              </span>
            </div>
            <div className="text-[10px] text-[#52525B]">
              {isEn ? "Target:" : "টার্গেট:"} {countdown.targetEndDateIso}
            </div>
          </div>

          <div className="p-3 bg-[#F0F9FF] border border-[#0284C7]">
            <div className="text-[10px] font-bold text-[#0369A1]">
              {isEn ? "TODAY'S SMART PLAN" : "আজকের স্মার্ট বাজেট"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#111111] mt-0.5">
              {plan.isGlobalMvdActive
                ? `~${plan.mvdTotalMins}m`
                : formatHoursLabel(plan.trackASustainableMins)}
            </div>
            <div className="text-[10px] text-[#0369A1]">
              {plan.isGlobalMvdActive
                ? isEn
                  ? "Easy Mode active today"
                  : "আজ সহজ মোড চালু"
                : isEn
                ? `Saves ${plan.minutesSavedBySynergy}m vs studying twice`
                : `আলাদা পড়ার চেয়ে ${plan.minutesSavedBySynergy} মি. সাশ্রয়`}
            </div>
          </div>

          <div className="p-3 bg-[#FAF5FF] border border-[#7C3AED]">
            <div className="text-[10px] font-bold text-[#6D28D9]">
              {isEn ? "DUE FLASHCARDS TODAY" : "আজকের বাকি রিভিশন কার্ড"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#111111] mt-0.5">
              {plan.totalDueItemsCount}
            </div>
            <div className="text-[10px] text-[#6D28D9]">
              {isEn
                ? "Across all 7 BCS modules"
                : "সব ৭টি মডিউলের মোট ডিউ কার্ড"}
            </div>
          </div>
        </div>

        {/* 10–12 Month Colorful Journey Roadmap */}
        <BcsJourneyRoadmap
          milestones={plan.journeyMilestones}
          countdown={countdown}
          isEn={isEn}
        />

        {/* Plain-Language Easy Mode Toggle Box (No Jargon!) */}
        <div
          className={`p-4 border-2 border-[#111111] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
            plan.isGlobalMvdActive ? "bg-[#FEF9C3]" : "bg-[#FFFBEB]"
          }`}
        >
          <div className="space-y-1 font-bangla">
            <div className="text-xs font-mono font-extrabold text-[#111111] flex items-center gap-1.5">
              <BatteryCharging className="w-4 h-4 text-[#D97706]" />
              <span>
                {isEn
                  ? "BUSY OR TIRED TODAY? USE 1-CLICK EASY DAY MODE (~1 HOUR ONLY)"
                  : "আজ অসুস্থ, ক্লান্ত বা খুব ব্যস্ত? এক ক্লিকে 'সহজ দিন মোড' (~১ ঘণ্টা) চালু করুন!"}
              </span>
            </div>
            <p className="text-xs text-[#3F3F46] max-w-3xl leading-relaxed">
              {isEn
                ? "What is this? Normally you follow the full ~6h Smart Routine. On days you feel sick, busy, or overwhelmed, click this button to pause ALL new lessons & new cards across all 7 modules — you only do ~67 minutes of quick revision so your memory and streak stay 100% safe without burnout."
                : "এটা কী? সাধারণ দিনে আপনি পুরো স্মার্ট রুটিন (~৬ ঘণ্টা) অনুসরণ করবেন। কিন্তু কোনো দিন অসুস্থ থাকলে বা কাজের চাপে পড়তে না পারলে এই বাটনে ক্লিক করুন — আজকের জন্য সব নতুন পড়া ও নতুন কার্ড বন্ধ হয়ে যাবে, শুধু ~১ ঘণ্টা সহজ রিভিশন করলেই আপনার পড়াশোনার ধারাবাহিকতা (Streak) ও মেমোরি টিকে থাকবে!"}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleToggleEasyMode(!plan.isGlobalMvdActive)}
            className={`px-4 py-2.5 text-xs font-bold border-2 border-[#111111] shadow-[3px_3px_0px_#111111] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer font-bangla ${
              plan.isGlobalMvdActive
                ? "bg-[#16A34A] text-white hover:bg-[#15803D]"
                : "bg-[#FACC15] text-[#111111] hover:bg-[#FDE047]"
            }`}
          >
            {busy ? (
              <AlMuflihSpinner size="xs" invert={plan.isGlobalMvdActive} />
            ) : (
              <BatteryCharging className="w-4 h-4" />
            )}
            <span>
              {plan.isGlobalMvdActive
                ? isEn
                  ? "Easy Mode ON ✓ (Back to Full Routine)"
                  : "সহজ মোড চালু আছে ✓ (স্বাভাবিক রুটিনে ফিরুন)"
                : isEn
                ? `Sick / Busy Day? Easy Mode (~${plan.mvdTotalMins}m Only)`
                : `অসুস্থ বা ব্যস্ত দিন? সহজ মোড (~১ ঘণ্টা)`}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626] text-xs font-mono text-[#B91C1C]">
            {errorMsg}
          </div>
        )}

        {/* Dual Colorful Progress Bottles */}
        <BcsDualProgressBottles
          todayDoneCount={todayDoneCount}
          todayTotalCount={todayTotalCount}
          todayDoneMins={todayDoneMins}
          todayTotalMins={todayTotalMins}
          overallBottle={plan.overallBottle}
          isEn={isEn}
        />

        {/* Interactive "When to Do What" Smart Routine Checklist */}
        <div className="p-4 sm:p-5 bg-[#FBFBF8] border-2 border-[#111111] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-[#D4D4CE]">
            <div>
              <span className="text-[10px] font-mono font-extrabold uppercase text-[#15803D] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {plan.isGlobalMvdActive
                  ? isEn
                    ? "EASY DAY CHECKLIST (~67 MIN TOTAL)"
                    : "সহজ দিনের চেকলিস্ট (মোট ~৬৭ মিনিট)"
                  : plan.isFriday
                  ? isEn
                    ? "FRIDAY MOCK & REVISION CHECKLIST"
                    : "শুক্রবারের মক ও ভুল সংশোধন রুটিন"
                  : isEn
                  ? "WHEN TO DO WHAT • STEP-BY-STEP SMART ROUTINE"
                  : "স্মার্ট রুটিন — কখন কোনটা করবেন (সকাল থেকে রাত)"}
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla mt-0.5">
                {isEn
                  ? `Today's Ordered Checklist (${todayDoneCount}/${todayTotalCount} Complete)`
                  : `আজকের কাজের ক্রম-তালিকা (${todayDoneCount}/${todayTotalCount} শেষ)`}
              </h3>
            </div>

            {/* Clock Schedule Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {
                    id: "fajr_5am" as const,
                    labelEn: "5 AM Start",
                    labelBn: "ভোর ৫টা শুরু",
                    icon: Sunrise,
                  },
                  {
                    id: "early_bird" as const,
                    labelEn: "6 AM Start",
                    labelBn: "ভোর ৬টা শুরু",
                    icon: Sunrise,
                  },
                  {
                    id: "flexible_day" as const,
                    labelEn: "8 AM Start",
                    labelBn: "সকাল ৮টা শুরু",
                    icon: Sun,
                  },
                  {
                    id: "ramadan" as const,
                    labelEn: "Ramadan",
                    labelBn: "রমজান সময়",
                    icon: MoonStar,
                  },
                ] as const
              ).map((p) => {
                const Icon = p.icon;
                const active = clockPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectClockPreset(p.id)}
                    className={`px-2.5 py-1.5 text-[11px] font-bold border border-[#111111] inline-flex items-center gap-1 cursor-pointer font-bangla ${
                      active
                        ? "bg-[#111111] text-[#4ADE80]"
                        : "bg-white text-[#111111] hover:bg-[#ECFDF3]"
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{isEn ? p.labelEn : p.labelBn}</span>
                  </button>
                );
              })}

              {hasManualOverrides && (
                <button
                  type="button"
                  onClick={handleResetManualChecks}
                  className="px-2 py-1.5 text-[11px] font-mono border border-[#D4D4CE] bg-white text-[#52525B] hover:text-[#111111] inline-flex items-center gap-1 cursor-pointer"
                  title="Sync checkboxes back with live module completion"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isEn ? "Auto-Sync" : "রিসেট"}</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {slotStates.map(({ slot, checked }) => (
              <div
                key={slot.id}
                className={`p-3 sm:p-3.5 border-2 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  checked
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : "bg-white border-[#111111]"
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleSlot(slot.id, checked)}
                    aria-label={
                      isEn ? slot.titleEn : slot.titleBn
                    }
                    className={`mt-0.5 w-6 h-6 shrink-0 border-2 border-[#111111] flex items-center justify-center cursor-pointer transition-colors ${
                      checked
                        ? "bg-[#16A34A] text-white"
                        : "bg-white hover:bg-[#F0FDF4]"
                    }`}
                  >
                    {checked && <Check className="w-4 h-4 stroke-[3]" />}
                  </button>

                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono font-bold">
                      <span className="px-2 py-0.5 bg-[#111111] text-white">
                        #{slot.stepNumber} • {slot.timeWindows[clockPreset]}
                      </span>
                      <span className="px-2 py-0.5 bg-[#F4F4F0] border border-[#111111] text-[#111111]">
                        {slot.durationMins} min
                      </span>
                      <span
                        className="px-2 py-0.5 text-white border border-[#111111]"
                        style={{ backgroundColor: slot.colorHex }}
                      >
                        {slot.moduleCode}
                      </span>
                      <span className="px-2 py-0.5 bg-white border border-[#D4D4CE] text-[#52525B]">
                        {slot.progressBadge}
                      </span>
                    </div>

                    <div
                      className={`text-sm font-extrabold font-bangla ${
                        checked
                          ? "line-through text-[#15803D]"
                          : "text-[#111111]"
                      }`}
                    >
                      {isEn ? slot.titleEn : slot.titleBn}
                    </div>
                    <p className="text-xs text-[#52525B] font-bangla leading-snug">
                      {isEn ? slot.whenWhyEn : slot.whenWhyBn}
                    </p>
                  </div>
                </div>

                <Link
                  href={slot.href}
                  className="btn-secondary px-3.5 py-2 text-xs shrink-0 self-start sm:self-center"
                >
                  <span>{isEn ? "Open" : "শুরু করুন"}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#16A34A]" />
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Today's Smart Time-Saving Shortcuts (Plain Language) */}
        <div className="space-y-2">
          <div className="text-[10px] font-mono font-extrabold uppercase text-[#52525B] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {isEn
                ? `TODAY'S SMART TIME-SAVING SHORTCUTS (${plan.activeSynergyRules.length})`
                : `আজকের সময় বাঁচানোর স্মার্ট নিয়ম (${plan.activeSynergyRules.length})`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {plan.activeSynergyRules.map((rule) => (
              <div
                key={rule.id}
                className="p-3 bg-[#FBFBF8] border border-[#111111] space-y-1 text-xs font-bangla"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#111111] text-[#4ADE80]">
                    {rule.badge}
                  </span>
                  {rule.savedMins > 0 && (
                    <span className="text-[10px] font-mono font-bold text-[#15803D] inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />−{rule.savedMins} min
                    </span>
                  )}
                </div>
                <div className="font-bold text-[#111111]">
                  {isEn ? rule.titleEn : rule.titleBn}
                </div>
                <p className="text-[#52525B] leading-snug">
                  {isEn ? rule.detailEn : rule.detailBn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Codeforces-Style Daily Study Activity Heatmap */}
        {heatmap && (
          <BcsCodeforcesHeatmap heatmap={heatmap} isEn={isEn} />
        )}

        <GlobalResetControl variant="compact" />
      </div>
    </section>
  );
}
