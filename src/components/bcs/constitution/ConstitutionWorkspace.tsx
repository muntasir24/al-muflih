"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BatteryLow,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  HelpCircle,
  RotateCcw,
  Scale,
  Table2,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type {
  ConstitutionDailyLogDTO,
  ConstitutionWorkspacePayload,
  ConstSessionMode,
} from "@/lib/bcs/constitution-types";
import { DailyConstitutionCockpit } from "./DailyConstitutionCockpit";
import { BilingualExplorerTab } from "./BilingualExplorerTab";
import { MatricesAndLivingLawTab } from "./MatricesAndLivingLawTab";
import { WrittenAndMocksTab } from "./WrittenAndMocksTab";
import { ConstitutionRulebookTab } from "./ConstitutionRulebookTab";

export type ConstitutionTabKey =
  | "cockpit"
  | "explorer"
  | "matrices"
  | "written"
  | "rulebook";

interface ConstitutionWorkspaceProps {
  initialData: ConstitutionWorkspacePayload;
  initialTab?: ConstitutionTabKey;
}

const SESSION_MODES: readonly {
  mode: ConstSessionMode;
  labelEn: string;
  labelBn: string;
}[] = [
  {
    mode: "regular_45m",
    labelEn: "D1–5 Build 45m",
    labelBn: "নিয়মিত ৪৫মি (বিল্ড)",
  },
  {
    mode: "production_essay_45m",
    labelEn: "M7+ Production 45m",
    labelBn: "প্রোডাকশন ৪৫মি (লিখিত)",
  },
  {
    mode: "day6_synthesis_45m",
    labelEn: "Day 6 Matrix + Written",
    labelBn: "দিন ৬ ছক + লিখিত",
  },
  {
    mode: "day7_audit_45m",
    labelEn: "Day 7 Leech + 15-MCQ",
    labelBn: "দিন ৭ লিচ + পরীক্ষা",
  },
  {
    mode: "prelim_sprint_45m",
    labelEn: "🎯 Prelim Sprint",
    labelBn: "🎯 প্রিলি স্প্রিন্ট",
  },
  {
    mode: "mvd_12m",
    labelEn: "⚡ 12m Survival Floor",
    labelBn: "⚡ ১২মি জরুরি ফ্লোর",
  },
];

export function ConstitutionWorkspace({
  initialData,
  initialTab = "cockpit",
}: ConstitutionWorkspaceProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [data, setData] = useState<ConstitutionWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<ConstitutionTabKey>(initialTab);
  const [showBeginnerGuide, setShowBeginnerGuide] = useState(true);
  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resettingScope, setResettingScope] = useState<"today" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const pendingDailyPatchRef = useRef<Partial<ConstitutionDailyLogDTO> | null>(
    null
  );
  const dailyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeSwitchSeqRef = useRef(0);

  const refreshAll = useCallback(async () => {
    const res = await fetch("/api/bcs/constitution/workspace", {
      cache: "no-store",
    });
    if (res.ok) {
      const next = (await res.json()) as ConstitutionWorkspacePayload;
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

      await fetch("/api/bcs/constitution/daily-log", {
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
    (patch: Partial<ConstitutionDailyLogDTO>) => {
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

  async function handleSwitchSessionMode(nextMode: ConstSessionMode) {
    const seq = ++modeSwitchSeqRef.current;
    setData((prev) => ({
      ...prev,
      dailyLog: { ...prev.dailyLog, sessionMode: nextMode },
    }));
    if (dailyTimerRef.current) {
      clearTimeout(dailyTimerRef.current);
      dailyTimerRef.current = null;
    }
    const mergedPatch: Partial<ConstitutionDailyLogDTO> = {
      ...(pendingDailyPatchRef.current ?? {}),
      sessionMode: nextMode,
    };
    pendingDailyPatchRef.current = null;

    await fetch("/api/bcs/constitution/daily-log", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        logDate: data.todayLogical,
        ...mergedPatch,
      }),
    }).catch(() => {});

    const res = await fetch("/api/bcs/constitution/workspace", {
      cache: "no-store",
    });
    if (res.ok && seq === modeSwitchSeqRef.current) {
      const next = (await res.json()) as ConstitutionWorkspacePayload;
      setData(next);
    }
  }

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

  async function handleEnableBacklogRecovery() {
    await fetch("/api/bcs/constitution/preset", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        backlogRecoveryMode: !data.preset.backlogRecoveryMode,
      }),
    });
    await refreshAll();
  }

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

      const res = await fetch("/api/bcs/constitution/reset", {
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
          `Cleared today's (${data.todayLogical}) Constitution 3-block checklist.`
        );
      } else {
        setResetPanelOpen(false);
        setResetFeedback(
          "Reset all Constitution cards (back to 0 unlocked), revlogs, 150-unit progress, daily logs & written logs to Day 0 (Vocab, Newspaper, Speaking & Math untouched)."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

  const { campaign, dailyLog, stats, preset } = data;
  const blocksDoneCount =
    dailyLog.sessionMode === "mvd_12m"
      ? [dailyLog.mvd10mFsrsDone, dailyLog.mvd2mOralArticleReciteDone].filter(
          Boolean
        ).length
      : [dailyLog.block1Done, dailyLog.block2Done, dailyLog.block3Done].filter(
          Boolean
        ).length;
  const blocksTotalCount = dailyLog.sessionMode === "mvd_12m" ? 2 : 3;

  const isBacklogTriggered =
    stats.queueCounts.totalOverdueReviews > 90 || preset.backlogRecoveryMode;

  const MODE_HELP_MAP: Record<
    ConstSessionMode,
    { titleBn: string; descBn: string; descEn: string; steps: Array<{ mins: string; bn: string; en: string; done: boolean }> }
  > = {
    regular_45m: {
      titleBn: "নিয়মিত ৪৫ মিনিট (বিল্ড মোড — নতুনদের জন্য মূল রুটিন)",
      descBn:
        "শূন্য থেকে শুরু করলে রবি–বৃহঃ শুধু এই মোডেই থাকুন! প্রতিদিন ১টি ইউনিট (বাংলা+ইংরেজি) বুঝে পড়া ও ৬টি কার্ড আনলক।",
      descEn:
        "Beginner Core (Sun–Thu, Months 1–6): Stay on THIS mode! Decode 1 bilingual unit + unlock up to 6 FSRS-6 cards.",
      steps: [
        { mins: "Min 00–15", bn: "FSRS কার্ড রিভিশন (Day 1 = ০টি, নিচে যান!)", en: "FSRS Review (0 on Day 1)", done: dailyLog.block1Done },
        { mins: "Min 15–33", bn: "সহজ বাংলা পড়া + ভাঁজ + Unlock বাটন", en: "Decode Unit & Unlock Cards", done: dailyLog.block2Done },
        { mins: "Min 33–45", bn: "ফাঁদ + 'কেন?' + ৫টি MCQ (Skip নিয়ম)", en: "Trap + Why? + 5 MCQs", done: dailyLog.block3Done },
      ],
    },
    production_essay_45m: {
      titleBn: "প্রোডাকশন ৪৫ মিনিট (মাস ৭–১০ লিখিত রচনা মোড)",
      descBn:
        "১৫০টি ইউনিট পড়া শেষ হলে মাস ৭–১০-এ এই মোডে আসুন। ২৩ মিনিটে ১টি পূর্ণ ২০ নম্বরের IRAC-BD উত্তর লেখা ও নিজে নম্বর দেওয়া।",
      descEn:
        "Months 7–10 (after finishing Units 1–150): Fast 6m FSRS maintenance -> 23m full 20-mark essay -> self-grade 5 sliders.",
      steps: [
        { mins: "Min 00–06", bn: "দ্রুত ডিউ কার্ড রিভিউ (নতুন ০)", en: "Fast FSRS Queue (0 New)", done: dailyLog.block1Done },
        { mins: "Min 06–29", bn: "২৩ মিনিটের টাইমার দিয়ে লিখিত উত্তর", en: "23m Timed IRAC-BD Answer", done: dailyLog.day6Timed20mWrittenDone },
        { mins: "Min 29–45", bn: "৫টি স্লাইডার দিয়ে নিজেকে ২০-এ নম্বর", en: "Score Yourself (/20 Rubric)", done: dailyLog.block3Done },
      ],
    },
    day6_synthesis_45m: {
      titleBn: "দিন ৬ (শুক্রবার): সাপ্তাহিক ছক ও ছোট লিখিত উত্তর",
      descBn:
        "সপ্তাহের ৫ম দিন পর শুক্রবার নতুন কোনো ইউনিট নয়—পুরনো কার্ড রিভিশন + না দেখে ১টি ছক আঁকা + ১টি ছোট লিখিত উত্তর।",
      descEn:
        "Friday weekly synthesis (0 new cards): clear due reviews -> rebuild 1 matrix from memory -> 20m written note.",
      steps: [
        { mins: "Min 00–12", bn: "ডিউ FSRS রিভিউ (নতুন কার্ড ০)", en: "Due FSRS Only (0 New)", done: dailyLog.block1Done },
        { mins: "Min 12–22", bn: "বই বন্ধ করে ১টি তুলনামূলক ছক আঁকা", en: "Blank-Sheet Matrix Rebuild", done: dailyLog.day6MatrixRebuiltFromMemory },
        { mins: "Min 22–45", bn: "লিখিত উত্তর + স্লাইডারে নিজে নম্বর", en: "Timed Written + /20 Rubric", done: dailyLog.day6Timed20mWrittenDone },
      ],
    },
    day7_audit_45m: {
      titleBn: "দিন ৭ (শনিবার): কঠিন কার্ড মেরামত ও ১৫-MCQ পরীক্ষা",
      descBn:
        "শনিবার নতুন কার্ড ০। যেসব কার্ড ৩ বার ভুল হয়েছে (Leech) সেগুলো ঠিক করা ও ১৫টি প্রশ্নে -০.৫০ নেগেটিভ মার্কিং পরীক্ষা।",
      descEn:
        "Saturday audit (0 new cards): clear FSRS queue -> fix 3-lapse leech traps -> timed 15-MCQ (-0.50) test.",
      steps: [
        { mins: "Min 00–15", bn: "ডিউ FSRS রিভিউ (নতুন কার্ড ০)", en: "Due FSRS Only (0 New)", done: dailyLog.block1Done },
        { mins: "Min 15–30", bn: "৩ বার ভুল হওয়া কার্ডে মনে রাখার সূত্র লেখা", en: "Repair 3-Lapse Leeches", done: dailyLog.day7LeechesRepairedCount > 0 },
        { mins: "Min 30–45", bn: "১৫টি MCQ (-০.৫০) মিনি-টেস্ট", en: "15-MCQ (-0.50) Mini-Test", done: dailyLog.block3Done },
      ],
    },
    prelim_sprint_45m: {
      titleBn: "প্রিলি স্প্রিন্ট মোড (প্রিলিমিনারি পরীক্ষার ৪ সপ্তাহ আগে)",
      descBn:
        "বিসিএস প্রিলি সার্কুলার চলে এলে বড় লিখিত সাময়িক বন্ধ রেখে ৬ মি FSRS + ৩৯ মি দ্রুত -০.৫০ MCQ অনুশীলন।",
      descEn:
        "4 weeks before Preliminary exam: keep 6m FSRS streak unbroken -> spend 39m on rapid -0.50 MCQs.",
      steps: [
        { mins: "Min 00–06", bn: "দৈনিক FSRS স্ট্রিক রক্ষা (নতুন ০)", en: "6m FSRS Streak (0 New)", done: dailyLog.block1Done },
        { mins: "Min 06–45", bn: "১৫+ বিশ্লেষণী MCQ + Skip অনুশীলন", en: "Timed -0.50 MCQ Sprint", done: dailyLog.block3Done },
      ],
    },
    mvd_12m: {
      titleBn: "১২ মিনিটের জরুরি ফ্লোর (ব্যস্ত, অসুস্থ বা রোজার দিনের জন্য)",
      descBn:
        "একদম সময় না থাকলে ভয় পাবেন না! মাত্র ১২ মিনিট দিন: ১০ মি শুধু ডিউ রিভিশন + ২ মি ১টি অনুচ্ছেদ মুখে বলুন।",
      descEn:
        "Crisis / low-energy day floor: clear due FSRS cards (10m, 0 new) + recite 1 Tier-A Article aloud (2m).",
      steps: [
        { mins: "Min 00–10", bn: "শুধু ডিউ রিভিউ (নতুন কার্ড ০)", en: "Clear Due FSRS (0 New)", done: dailyLog.mvd10mFsrsDone },
        { mins: "Min 10–12", bn: "১টি মূল অনুচ্ছেদ বাংলা+ইংরেজিতে বলা", en: "2m Oral Article Recite", done: dailyLog.mvd2mOralArticleReciteDone },
      ],
    },
  };

  const activeModeGuide = MODE_HELP_MAP[dailyLog.sessionMode];
  const firstPendingIdx = activeModeGuide.steps.findIndex((s) => !s.done);

  const tabs: Array<{
    id: ConstitutionTabKey;
    labelEn: string;
    labelBn: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "cockpit",
      labelEn: "45m Daily Cockpit",
      labelBn: "দৈনিক ৪৫মি ককপিট",
      icon: <Flame className="w-3.5 h-3.5" />,
    },
    {
      id: "explorer",
      labelEn: "Split Bilingual Explorer",
      labelBn: "সংবিধান এক্সপ্লোরার",
      icon: <BookOpen className="w-3.5 h-3.5" />,
    },
    {
      id: "matrices",
      labelEn: "Matrices, Shadhu & Cases",
      labelBn: "ছক, সাধু শব্দ ও মামলা",
      icon: <Table2 className="w-3.5 h-3.5" />,
    },
    {
      id: "written",
      labelEn: "IRAC Written, Mocks & FSRS",
      labelBn: "লিখিত, মক ও FSRS-6",
      icon: <Scale className="w-3.5 h-3.5" />,
    },
    {
      id: "rulebook",
      labelEn: "Survival Rulebook",
      labelBn: "বিস্তারিত রুলবুক",
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <section className="card-featured p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/bcs"
                className="btn-outline-ink px-2.5 py-1 text-[11px]"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>53rd BCS Hub</span>
              </Link>
              <span className="badge-emerald">
                MODULE 05 • NATIVE FSRS-6 (DR {Math.round(preset.desiredRetention * 100)}%)
              </span>
              <span className="badge-black">
                {campaign.isPreCampaign
                  ? `T-${campaign.daysUntilStart}d Pre-Campaign`
                  : `Month ${campaign.campaignMonth}/10 • Day ${campaign.campaignDay}/300`}
              </span>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111111] mt-2">
              {isEn
                ? "Bangladesh Constitution Mastery (Bangla + English)"
                : "বাংলাদেশের সংবিধান মাস্টারি ইঞ্জিন (বাংলা ও ইংরেজি)"}
            </h1>
            <p className="text-xs text-[#52525B] font-bangla">
              {isEn
                ? `Phase ${campaign.phase.phaseNumber}: ${campaign.phase.titleEn} • Decode -> 2-Col Fold -> Unlock 6 Atomic Cards -> 5+1+1 Retention`
                : `ধাপ ${campaign.phase.phaseNumber}: ${campaign.phase.titleBn} • আগে পাঠ ও ভাঁজ পরীক্ষা -> ৬টি কার্ড আনলক -> ৫+১+১ চক্র`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <div className="px-3 py-2 border-2 border-[#111111] bg-[#ECFDF3]">
              <span className="text-[10px] text-[#52525B] block">
                ACTIVE UNIT
              </span>
              <span className="font-bold text-[#15803D]">
                Unit #{dailyLog.activeUnitNumber}/150
              </span>
            </div>
            <div className="px-3 py-2 border-2 border-[#111111] bg-white">
              <span className="text-[10px] text-[#52525B] block">
                TODAY&apos;S BLOCKS
              </span>
              <span className="font-bold text-[#111111]">
                {blocksDoneCount}/{blocksTotalCount} DONE
              </span>
            </div>
            <div className="px-3 py-2 border-2 border-[#111111] bg-white">
              <span className="text-[10px] text-[#52525B] block">
                DUE QUEUE
              </span>
              <span className="font-bold text-[#1D4ED8]">
                {stats.queueCounts.learningDue + stats.queueCounts.reviewDue}{" "}
                rev + {stats.queueCounts.newAvailable} new
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switcher + Weekly Cadence Strip */}
        <div className="pt-3 border-t border-[#E4E4DF] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {SESSION_MODES.map((m) => {
                const active = dailyLog.sessionMode === m.mode;
                const isRec = campaign.recommendedMode === m.mode;
                return (
                  <button
                    key={m.mode}
                    type="button"
                    onClick={() => void handleSwitchSessionMode(m.mode)}
                    className={`px-2.5 py-1.5 text-[11px] font-mono font-bold border-2 transition-all cursor-pointer ${
                      active
                        ? m.mode === "mvd_12m"
                          ? "bg-[#D97706] text-white border-[#111111]"
                          : "bg-[#111111] text-[#4ADE80] border-[#111111] shadow-[2px_2px_0px_#16A34A]"
                        : "bg-white text-[#111111] border-[#D4D4CE] hover:border-[#111111]"
                    }`}
                  >
                    {isEn ? m.labelEn : m.labelBn}
                    {isRec ? " ★" : ""}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#52525B]">
              <CalendarClock className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>
                Written:{" "}
                <strong className="text-[#111111]">
                  {campaign.recommendedWrittenLang === "bn"
                    ? "Odd Wk = বাংলা"
                    : "Even Wk = EN"}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setShowBeginnerGuide((v) => !v)}
                className="px-2.5 py-1 border border-[#111111] bg-[#FBFBF8] hover:bg-[#ECFDF3] font-bold text-[#111111] cursor-pointer"
              >
                {showBeginnerGuide
                  ? "Hide Beginner Flow • গাইড লুকান"
                  : "Show Beginner Flow • সহজ গাইড"}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#52525B] font-bangla">
            <strong className="text-[#15803D]">
              ★ {activeModeGuide.titleBn}:
            </strong>{" "}
            {activeModeGuide.descBn}{" "}
            <span className="text-[#111111]">({activeModeGuide.descEn})</span>
          </p>
        </div>
      </section>

      {/* Reassurance Notice if Beginner Opens M7+ Production Early */}
      {dailyLog.sessionMode === "production_essay_45m" &&
        stats.unitsDecodedCount < 10 && (
          <section className="card-crisp p-4 bg-[#ECFDF3] border-2 border-[#16A34A] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 font-bangla">
              <p className="font-extrabold text-[#15803D]">
                ভয় পাবেন না! আপনি এখন &ldquo;M7+ Production Mode&rdquo;-এ আছেন (যা মাস ৭–১০-এ ১৫০টি ইউনিট পড়ার পরে ব্যবহার করার জন্য)।
              </p>
              <p className="text-[#111111]">
                Don&apos;t worry — if you are starting from zero today, switch back to{" "}
                <strong>D1–5 Build 45m</strong> so you read 1 easy Unit at a time first!
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSwitchSessionMode("regular_45m")}
              className="btn-primary text-xs px-4 py-2 shrink-0"
            >
              ← Return to Beginner Build Mode (D1–5 45m)
            </button>
          </section>
        )}

      {/* Collapsible Live 45-Minute Beginner Flowchart (Start to End) */}
      {showBeginnerGuide && activeTab === "cockpit" && (
        <section className="card-crisp p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono font-extrabold text-[#16A34A] uppercase">
                START-TO-END 45-MIN FLOWCHART • ভয় নয়, শুধু ধাপ ১ → ২ → ৩ অনুসরণ করুন
              </span>
              <p className="text-xs text-[#111111] font-bangla font-bold mt-0.5">
                আজ শুধু নিচের সবুজ/হলুদ চিহ্নিত ধাপগুলো ক্রমানুসারে শেষ করুন — সবকিছু একা একাই হয়ে যাবে!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("rulebook")}
              className="text-[11px] font-mono font-bold underline text-[#15803D] cursor-pointer"
            >
              Full Day 1–7 Manual →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {activeModeGuide.steps.map((st, idx) => {
              const isNow = idx === firstPendingIdx;
              return (
                <div
                  key={st.mins}
                  className={`p-3 border-2 text-xs font-bangla flex flex-col justify-between gap-1 ${
                    st.done
                      ? "bg-[#ECFDF3] border-[#16A34A]"
                      : isNow
                        ? "bg-[#FFFDF0] border-[#D97706] shadow-[2px_2px_0px_#111111]"
                        : "bg-white border-[#D4D4CE]"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                    <span className="text-[#111111]">
                      STEP {idx + 1} • {st.mins}
                    </span>
                    <span
                      className={
                        st.done
                          ? "text-[#15803D]"
                          : isNow
                            ? "text-[#B45309]"
                            : "text-[#52525B]"
                      }
                    >
                      {st.done ? "DONE ✓" : isNow ? "DO THIS NOW ↓" : "NEXT"}
                    </span>
                  </div>
                  <p className="font-bold text-[#111111]">{st.bn}</p>
                  <p className="text-[11px] text-[#52525B]">{st.en}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Backlog Recovery Banner if > 90 overdue or active */}
      {isBacklogTriggered && (
        <section className="card-crisp p-4 bg-[#FFFBEB] border-2 border-[#D97706] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-[#92400E]">
                {preset.backlogRecoveryMode
                  ? "Backlog Recovery Mode Active — New Cards Paused (0/day)"
                  : `Overdue Queue Notice: ${stats.queueCounts.totalOverdueReviews} reviews due`}
              </p>
              <p className="text-[#78350F]">
                Clear overdue FSRS-6 reviews in 25–30/day batches with 0 new
                cards before decoding new units.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleEnableBacklogRecovery()}
            className="btn-outline-ink text-xs px-3 py-1.5 bg-white"
          >
            <BatteryLow className="w-3.5 h-3.5 text-[#D97706]" />
            <span>
              {preset.backlogRecoveryMode
                ? "Exit Backlog Recovery Mode"
                : "Pause New Cards (Recovery Mode)"}
            </span>
          </button>
        </section>
      )}

      {/* 5 Primary Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 border-b-2 border-[#111111] pb-3">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-2 transition-all cursor-pointer ${
                active
                  ? "bg-[#111111] text-white border-[#111111] shadow-[3px_3px_0px_#16A34A]"
                  : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
              }`}
            >
              {tab.icon}
              <span>{isEn ? tab.labelEn : tab.labelBn}</span>
              {tab.id === "cockpit" && blocksDoneCount === blocksTotalCount && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Body */}
      {activeTab === "cockpit" && (
        <DailyConstitutionCockpit
          data={data}
          onPatchDailyLog={patchDailyLog}
          onReplaceWorkspace={(ws) => setData(ws)}
          onOpenTab={(t) => setActiveTab(t)}
        />
      )}

      {activeTab === "explorer" && (
        <BilingualExplorerTab
          articleIndex={data.articleIndex}
          unitProgressMap={data.unitProgressMap}
          initialArticles={data.activeUnitArticles}
          onRefreshWorkspace={refreshAll}
        />
      )}

      {activeTab === "matrices" && (
        <MatricesAndLivingLawTab
          articleIndex={data.articleIndex}
          activeCardsSample={data.activeCardsSample}
          leechCards={data.leechCards}
          onRefreshWorkspace={refreshAll}
        />
      )}

      {activeTab === "written" && (
        <WrittenAndMocksTab
          todayLogical={data.todayLogical}
          campaign={data.campaign}
          preset={data.preset}
          stats={data.stats}
          writtenLogs={data.writtenLogs}
          onRefreshWorkspace={refreshAll}
        />
      )}

      {activeTab === "rulebook" && (
        <ConstitutionRulebookTab
          dailyLog={data.dailyLog}
          onJumpToCockpit={() => setActiveTab("cockpit")}
        />
      )}

      {/* Isolated Database Reset Controls */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • ISOLATED CONSTITUTION CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s 3-block Constitution checklist or wipe all
              Constitution FSRS-6 revlogs, 150-unit locks & written logs back to
              Day 0 (Vocab, Newspaper, Speaking & Math stay untouched).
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
              <span>Reset All Constitution (Day 0)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <p className="text-xs font-bold text-[#B91C1C]">
              This permanently clears all Constitution daily logs, FSRS-6
              revlogs, 150-unit unlock records & written logs, and restores the
              842 seeded cards to Day 0 locked state. Other BCS modules stay
              intact.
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
