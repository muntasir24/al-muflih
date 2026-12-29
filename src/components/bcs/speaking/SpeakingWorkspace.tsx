"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BatteryLow,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  HelpCircle,
  Mic,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  INTROVERT_RUNGS,
  type SpeakingDailyLogDTO,
  type SpeakingSessionMode,
  type SpeakingWorkspacePayload,
} from "@/lib/bcs/speaking-types";
import { DailySpeakingCockpit } from "./DailySpeakingCockpit";
import { VivaIdentityAndErrorVaultTab } from "./VivaIdentityAndErrorVaultTab";
import { MonthlyBenchmarkAndSitTab } from "./MonthlyBenchmarkAndSitTab";
import { SpeakingRulebookTab } from "./SpeakingRulebookTab";

export type SpeakingTabKey = "cockpit" | "vault" | "benchmark" | "rulebook";

interface SpeakingWorkspaceProps {
  initialData: SpeakingWorkspacePayload;
  initialTab?: SpeakingTabKey;
}

export function SpeakingWorkspace({
  initialData,
  initialTab = "cockpit",
}: SpeakingWorkspaceProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [data, setData] = useState<SpeakingWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<SpeakingTabKey>(initialTab);
  const [showFlowBanner, setShowFlowBanner] = useState(true);

  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<SpeakingDailyLogDTO> | null>(
    null
  );
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/speaking/workspace", {
      cache: "no-store",
    });
    if (res.ok) {
      const next = (await res.json()) as SpeakingWorkspacePayload;
      setData(next);
    }
  }, []);

  const flushDailyLog = useCallback(
    async (useKeepalive = false) => {
      if (dailyTimerRef.current) {
        clearTimeout(dailyTimerRef.current);
        dailyTimerRef.current = null;
      }
      const patch = pendingDailyPatchRef.current;
      if (!patch) return;
      pendingDailyPatchRef.current = null;

      await fetch("/api/bcs/speaking/daily-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: data.todayLogical,
          ...patch,
        }),
        keepalive: useKeepalive,
      }).catch(() => {});
    },
    [data.todayLogical]
  );

  const patchDailyLog = useCallback(
    (patch: Partial<SpeakingDailyLogDTO>) => {
      setData((prev) => ({
        ...prev,
        dailyLog: { ...prev.dailyLog, ...patch },
      }));
      pendingDailyPatchRef.current = {
        ...(pendingDailyPatchRef.current ?? {}),
        ...patch,
      };
      if (dailyTimerRef.current) clearTimeout(dailyTimerRef.current);
      dailyTimerRef.current = setTimeout(() => {
        void flushDailyLog(false);
      }, 220);
    },
    [flushDailyLog]
  );

  useEffect(() => {
    function onHide() {
      if (
        document.visibilityState === "hidden" &&
        pendingDailyPatchRef.current
      ) {
        void flushDailyLog(true);
      }
    }
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if (dailyTimerRef.current) clearTimeout(dailyTimerRef.current);
    };
  }, [flushDailyLog]);

  async function handleReset(scope: "today" | "all") {
    setResettingScope(scope);
    setResetFeedback(null);
    if (dailyTimerRef.current) {
      clearTimeout(dailyTimerRef.current);
      dailyTimerRef.current = null;
    }
    pendingDailyPatchRef.current = null;

    try {
      const payload =
        scope === "today"
          ? { scope: "today", logDate: data.todayLogical }
          : { scope: "all" };

      const res = await fetch("/api/bcs/speaking/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Reset failed.");
      }

      await refreshAll();
      if (scope === "today") {
        setResetFeedback(
          `Cleared today's (${data.todayLogical}) 30-min Speaking & Viva log.`
        );
      } else {
        setResetPanelOpen(false);
        setResetFeedback(
          "All Speaking & Viva logs, spaced slips, STAR scripts & benchmarks reset to Day 0 (Vocab & Newspaper untouched)."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats } = data;
  const phase = campaign.phase;
  const activeRung =
    INTROVERT_RUNGS.find((r) => r.rung === dailyLog.comfortRung) ??
    INTROVERT_RUNGS[0];

  function toggleMode(mode: SpeakingSessionMode) {
    patchDailyLog({
      sessionMode: dailyLog.sessionMode === mode ? "weekday_30m" : mode,
    });
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b-2 border-[#111111] pb-4">
        <div>
          <Link
            href="/bcs"
            className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#52525B] hover:text-[#111111]"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>53RD BCS HUB</span>
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
              {campaign.isPreCampaign
                ? `STEP 0 • ${campaign.daysUntilStart}D UNTIL JAN 1`
                : `DAY ${campaign.campaignDay} / 300 • ${phase.shortTitle.toUpperCase()}`}
            </span>
            <span
              title={isEn ? activeRung.descEn : activeRung.descBn}
              className="px-2.5 py-0.5 bg-[#FFFDF0] border border-[#111111] text-[10px] font-mono font-bold text-[#111111]"
            >
              RUNG {activeRung.rung}/5 •{" "}
              {isEn ? activeRung.titleEn.split("•")[1]?.trim() : activeRung.monthsLabel}
            </span>
            <span className="text-[11px] font-mono font-bold text-[#52525B]">
              25–30M/DAY · GEMINI LIVE + NEON
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-1">
            53rd BCS English Speaking &amp; Viva (Introvert-Safe)
          </h1>
        </div>

        {/* Day Mode Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleMode("mvd_5m")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "mvd_5m"
                ? "bg-[#FACC15] text-[#111111] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <BatteryLow className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "mvd_5m"
                ? "5m Easy Survival: ON"
                : "5m Easy Survival"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleMode("day6_audio_lab")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "day6_audio_lab"
                ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "day6_audio_lab"
                ? "Fri: Audio Lab ON"
                : "Fri: Audio Lab"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleMode("day7_interleaved")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              dailyLog.sessionMode === "day7_interleaved"
                ? "bg-[#111111] text-[#FACC15] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>
              {dailyLog.sessionMode === "day7_interleaved"
                ? "Sat: Rapid-Fire + 60s ON"
                : "Sat: Rapid-Fire + 60s"}
            </span>
          </button>
        </div>
      </section>

      {/* Big-Picture Friendly Daily Instructions Banner */}
      <section className="card-crisp bg-[#FFFDF0] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span className="text-xs font-mono font-extrabold uppercase text-[#111111]">
              {isEn
                ? "HOW TODAY'S 28-MINUTE INTROVERT-SAFE VIVA PRACTICE WORKS"
                : "প্রতিদিন ২৮ মিনিটের সহজ ও লাজুক-বান্ধব ইংরেজি ভাইভা প্র্যাকটিস"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowFlowBanner((v) => !v)}
            className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
          >
            {showFlowBanner ? "Hide Guide" : "Show Guide"}
          </button>
        </div>

        {showFlowBanner && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-bangla">
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#15803D]">
                {isEn
                  ? "1. Warm Up Alone Here (Min 0–7)"
                  : "১. একা মুখের জড়তা কাটান (০–৭ মি)"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Read today's due Officer sentences aloud 3× privately + echo 4–5 passes of a short audio clip. Zero eyes, zero stress."
                  : "কারো সামনে নয়—একা ঘরে আগের ঠিক করা বাক্য ৩ বার পড়ুন এবং ৪ মিনিট ছোট অডিও শুনে মুখে রিপিট করুন।"}
              </p>
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#111111]">
                {isEn
                  ? "2. Speak With Earphones (Min 7–22)"
                  : "২. ইয়ারফোনে ভয়েস প্র্যাকটিস (৭–২২ মি)"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Jot ONLY 3 short noun hints, hide them, open Gemini Live (phone M1–5) or AI Studio Webcam (M6–10), and speak smoothly without stopping."
                  : "মাত্র ৩টি ছোট শব্দ হিন্টস লিখে লুকিয়ে ফেলুন। এরপর Gemini Live-এ থামা ছাড়া ৩/২/১ বা ভাইভা প্রশ্নোত্তর বলুন।"}
              </p>
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#111111]">
                {isEn
                  ? "3. 1-Pass Self-Repair on Neon (Min 22–28)"
                  : "৩. Gemini Neon-এ ১-পাস সেলফ-রিপেয়ার (২২–২৮ মি)"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Run /bcs-neon-auditor once: fix the 3 quoted slips yourself from hints first, say each Officer upgrade aloud 3×, and 1-paste into Al-Muflih."
                  : "Live শেষে /bcs-neon-auditor চালিয়ে আগে হিন্টস দেখে নিজে ঠিক করার চেষ্টা করুন, তারপর শুদ্ধ বাক্য ৩ বার পড়ে এখানে পেস্ট করুন।"}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 4-Block Progress Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          {
            label: `01 Mouth Warm-Up (${phase.minutesSplit.warmup}m)`,
            done: dailyLog.warmupDone,
            sub: `${data.dueErrors.length} due · ${dailyLog.spacedErrorsReviewed} done`,
          },
          {
            label: `02 Rhythm Shadow (${phase.minutesSplit.shadow}m)`,
            done: dailyLog.shadowingDone,
            sub: `${dailyLog.shadowingPasses}/5 passes capped`,
          },
          {
            label: `03 Live Speaking (${phase.minutesSplit.live}m)`,
            done:
              dailyLog.speakingDone ||
              dailyLog.monologue321Done ||
              dailyLog.liveVivaQaDone,
            sub:
              dailyLog.engineSurface === "ai_studio_live_webcam"
                ? "AI Studio Webcam"
                : "Mobile Gemini Live",
          },
          {
            label: `04 1-Pass Repair (${phase.minutesSplit.neon}m)`,
            done: dailyLog.neonAuditDone && dailyLog.spokenRepairs3xDone,
            sub: dailyLog.spokenRepairs3xDone
              ? "Spoke 3× Aloud ✓"
              : "Audit + 3× aloud",
          },
        ].map((st) => (
          <div
            key={st.label}
            className={`px-3 py-2 border-1.5 flex items-center justify-between gap-2 ${
              st.done
                ? "bg-[#ECFDF3] border-[#16A34A]"
                : "bg-white border-[#E4E4DF]"
            }`}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold text-[#111111] truncate">
                {st.label}
              </div>
              <div className="text-[10px] font-mono text-[#52525B] truncate">
                {st.sub}
              </div>
            </div>
            {st.done && (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            )}
          </div>
        ))}
      </section>

      {/* 4 Clean Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {(
          [
            { key: "cockpit", label: "01 • Daily 30m Cockpit" },
            {
              key: "vault",
              label: `02 • Viva Profile, 15-STAR & Errors (${stats.totalActiveErrors})`,
            },
            {
              key: "benchmark",
              label: "03 • Monthly 2m Test & Comfort Ladder",
            },
            { key: "rulebook", label: "04 • Easy Rulebook & Neon Skills" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-xs font-mono font-bold border-2 cursor-pointer transition-colors ${
              activeTab === tab.key
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
            }`}
          >
            {tab.key === "rulebook" && (
              <BookOpen className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5 text-[#16A34A]" />
            )}
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Tab Content */}
      {activeTab === "cockpit" && (
        <DailySpeakingCockpit
          todayLogical={data.todayLogical}
          campaign={campaign}
          vivaProfile={data.vivaProfile}
          weeklySuggestion={data.weeklySuggestion}
          rescueFrameOfDay={data.rescueFrameOfDay}
          dailyLog={dailyLog}
          dueErrors={data.dueErrors}
          newspaperTopics={data.newspaperTopics}
          constitutionTopics={data.constitutionTopics}
          topicAutoFilledFromNewspaper={data.topicAutoFilledFromNewspaper}
          todayNewspaperTitle={data.todayNewspaperTitle}
          todayActiveVocabWords={data.todayActiveVocabWords}
          onPatchDailyLog={patchDailyLog}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "vault" && (
        <VivaIdentityAndErrorVaultTab
          todayLogical={data.todayLogical}
          vivaProfile={data.vivaProfile}
          scripts={data.scripts}
          allErrors={data.allErrors}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "benchmark" && (
        <MonthlyBenchmarkAndSitTab
          todayLogical={data.todayLogical}
          campaign={campaign}
          comfortRung={dailyLog.comfortRung}
          stats={stats}
          benchmarks={data.benchmarks}
          onUpdateRung={(rung) => patchDailyLog({ comfortRung: rung })}
          onRefresh={refreshAll}
        />
      )}

      {activeTab === "rulebook" && (
        <SpeakingRulebookTab
          vivaProfile={data.vivaProfile}
          dailyLog={dailyLog}
        />
      )}

      {/* Testing & Database Reset Controls */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • TESTING CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s 30-min Speaking log or wipe Speaking logs,
              spaced errors, STAR cards &amp; benchmarks back to Day 0.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => void handleReset("today")}
              className="btn-outline-ink px-3 py-1.5 text-xs disabled:opacity-50"
            >
              {resettingScope === "today" ? (
                <AlMuflihSpinner size="xs" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>Reset Today&apos;s Log</span>
            </button>

            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => setResetPanelOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-[#DC2626] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All Speaking (Day 0)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This permanently deletes all Speaking daily logs, spaced error
              items, STAR scripts, and monthly benchmarks in Neon Postgres
              (Vocab &amp; Newspaper stay safe).
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResetPanelOpen(false)}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resettingScope !== null}
                onClick={() => void handleReset("all")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-[#DC2626] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer disabled:opacity-60"
              >
                {resettingScope === "all" ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Wipe All</span>
              </button>
            </div>
          </div>
        )}

        {resetFeedback && (
          <p className="mt-3 text-xs font-mono font-bold text-[#15803D]">
            ✓ {resetFeedback}
          </p>
        )}
      </section>
    </main>
  );
}
