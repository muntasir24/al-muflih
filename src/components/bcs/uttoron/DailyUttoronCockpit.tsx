"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  Filter,
  NotebookPen,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Wrench,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type { RatingValue } from "@/lib/bcs/fsrs6";
import { buildNonDestructivePreExamQueue } from "@/lib/bcs/uttoron-fsrs";
import {
  SUBJECT_TRACK_MAP,
  UTTORON_ALL_LECTURES,
  UTTORON_LECTURE_MAP,
} from "@/lib/bcs/uttoron-syllabus";
import type {
  UttoronCardDTO,
  UttoronDailyLogDTO,
  UttoronLectureProgressDTO,
  UttoronQueueItemDTO,
  UttoronTrafficLight,
  UttoronWorkspacePayload,
} from "@/lib/bcs/uttoron-types";
import { FsrsHowItWorksCard } from "./FsrsHowItWorksCard";
import { SectionGuideBanner } from "./SectionGuideBanner";

export type CockpitQueueMode = "main" | "confusion_only" | "pre_exam_refresh";

interface DailyUttoronCockpitProps {
  data: UttoronWorkspacePayload;
  queueMode: CockpitQueueMode;
  preExamScopeCodes: string[];
  preExamTitle: string | null;
  onChangeQueueMode: (mode: CockpitQueueMode) => void;
  onPatchDailyLog: (patch: Partial<UttoronDailyLogDTO>) => void;
  onReplaceWorkspace: (ws: UttoronWorkspacePayload) => void;
  onRefresh: () => Promise<void>;
  onOpenTab: (
    tab: "cockpit" | "confusion" | "syllabus" | "routine" | "analytics" | "rulebook"
  ) => void;
}

function renderClozeFront(text: string, revealed: boolean): string {
  if (!text.includes("{{c")) return text;
  if (revealed) {
    return text.replace(/\{\{c\d+::([^}]+)\}\}/g, "[$1]");
  }
  return text.replace(/\{\{c\d+::([^}]+)\}\}/g, "[ ______ ]");
}

export function DailyUttoronCockpit({
  data,
  queueMode,
  preExamScopeCodes,
  preExamTitle,
  onChangeQueueMode,
  onPatchDailyLog,
  onReplaceWorkspace,
  onRefresh,
  onOpenTab,
}: DailyUttoronCockpitProps) {
  const { dailyLog, queue, activeCards, lectureProgressMap, stats, canUndoToday } =
    data;

  const [revealed, setRevealed] = useState(false);
  const [hideIntervals, setHideIntervals] = useState(false);
  const [grading, setGrading] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [seedingStarter, setSeedingStarter] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Non-destructive Pre-Exam Refresh local deck pointer (never writes revlogs!)
  const [preExamScopeOverride, setPreExamScopeOverride] = useState<{
    key: string;
    value: string;
  } | null>(null);
  const preExamKey = preExamScopeCodes.join(",");
  const preExamScopeInput =
    preExamScopeOverride?.key === preExamKey
      ? preExamScopeOverride.value
      : preExamScopeCodes.join(", ");
  const [preExamIdx, setPreExamIdx] = useState(0);
  const [preExamReviewedCount, setPreExamReviewedCount] = useState(0);
  const [demotingId, setDemotingId] = useState<string | null>(null);

  // Inline Leech Repair Drawer
  const [repairOpen, setRepairOpen] = useState(false);
  const [repairPrompt, setRepairPrompt] = useState("");
  const [repairAnswer, setRepairAnswer] = useState("");
  const [repairHook, setRepairHook] = useState("");
  const [savingRepair, setSavingRepair] = useState(false);

  // Active Lecture Pipeline local fields
  const activeLectureCode = dailyLog.activeLectureCode || "BLIT-01";
  const activeLectureSpec =
    UTTORON_LECTURE_MAP[activeLectureCode] ?? UTTORON_ALL_LECTURES[0];
  const activeTrack = SUBJECT_TRACK_MAP[activeLectureSpec.subjectTrack];
  const lectureProg: UttoronLectureProgressDTO = lectureProgressMap[
    activeLectureCode
  ] ?? {
    lectureCode: activeLectureCode,
    subjectTrack: activeLectureSpec.subjectTrack,
    step1VideoWatched: false,
    step2ResearchDone: false,
    step3BookPracticeDone: false,
    step4NotesAndHwDone: false,
    step5UttoronExamDone: false,
    step6ConfusionKhataDone: false,
    step7FsrsApproved: false,
    trafficLight: "unstarted",
    foundationVideosUsed: 0,
    practiceMcqSolved: 0,
    researchLinksNote: null,
    feynmanOutlineMd: null,
    lastStudiedLogDate: null,
    completedLogDate: null,
  };

  const [researchDraftByCode, setResearchDraftByCode] = useState<
    Record<string, string>
  >({});
  const [practiceDraftByCode, setPracticeDraftByCode] = useState<
    Record<string, string>
  >({});
  const researchNoteDraft =
    researchDraftByCode[activeLectureCode] ??
    (lectureProg.researchLinksNote ?? "");
  const practiceCountDraft =
    practiceDraftByCode[activeLectureCode] ??
    String(lectureProg.practiceMcqSolved || 0);
  const [savingLecture, setSavingLecture] = useState(false);
  const [lectureFeedback, setLectureFeedback] = useState<string | null>(null);

  const effectiveScopeCodes = useMemo(() => {
    return preExamScopeInput
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
  }, [preExamScopeInput]);

  const preExamDeck: UttoronCardDTO[] = useMemo(() => {
    if (queueMode !== "pre_exam_refresh") return [];
    return buildNonDestructivePreExamQueue(
      activeCards,
      effectiveScopeCodes.length > 0 ? effectiveScopeCodes : [activeLectureCode],
      0.92
    );
  }, [queueMode, activeCards, effectiveScopeCodes, activeLectureCode]);

  const activeFsrsQueue: UttoronQueueItemDTO[] = useMemo(() => {
    if (queueMode === "confusion_only") {
      return queue.filter((c) => c.presetTier === "confusion_90");
    }
    return queue;
  }, [queueMode, queue]);

  const topFsrsCard =
    queueMode === "pre_exam_refresh" ? null : activeFsrsQueue[0] ?? null;
  const topPreExamCard =
    queueMode === "pre_exam_refresh"
      ? preExamDeck[preExamIdx % Math.max(1, preExamDeck.length)] ?? null
      : null;

  const cardShownAtRef = useRef<number>(0);
  useEffect(() => {
    cardShownAtRef.current = Date.now();
  }, [topFsrsCard?.id, topPreExamCard?.id]);

  const handleGrade = useCallback(
    async (rating: RatingValue) => {
      if (!topFsrsCard || grading) return;
      setGrading(true);
      setErrorMsg(null);
      const durationMs = Math.min(
        60000,
        Math.max(0, Date.now() - cardShownAtRef.current)
      );

      try {
        const res = await fetch("/api/bcs/uttoron/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: topFsrsCard.id,
            rating,
            durationMs,
            expectedReps: topFsrsCard.reps,
            reviewedAtClient: new Date().toISOString(),
          }),
        });
        if (res.status === 409) {
          setRevealed(false);
          setRepairOpen(false);
          await onRefresh();
          return;
        }
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          workspace?: UttoronWorkspacePayload;
        };
        if (!res.ok) {
          throw new Error(json.error ?? "Failed to record FSRS-6 review.");
        }
        setRevealed(false);
        setRepairOpen(false);
        if (json.workspace) onReplaceWorkspace(json.workspace);
        else await onRefresh();
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to save review."
        );
      } finally {
        setGrading(false);
      }
    },
    [topFsrsCard, grading, onReplaceWorkspace, onRefresh]
  );

  const handleUndo = useCallback(async () => {
    if (!canUndoToday || undoing) return;
    setUndoing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bcs/uttoron/review/undo", {
        method: "POST",
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "Undo failed.");
      setRevealed(false);
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Undo failed.");
    } finally {
      setUndoing(false);
    }
  }, [canUndoToday, undoing, onReplaceWorkspace, onRefresh]);

  async function handleSeedStarter() {
    setSeedingStarter(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bcs/uttoron/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_starter" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "Could not seed starter pack.");
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Starter seed failed."
      );
    } finally {
      setSeedingStarter(false);
    }
  }

  async function handleSaveRepair(e: React.FormEvent) {
    e.preventDefault();
    if (!topFsrsCard || savingRepair) return;
    setSavingRepair(true);
    try {
      const res = await fetch(`/api/bcs/uttoron/cards/${topFsrsCard.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          frontPrompt: repairPrompt.trim() || topFsrsCard.frontPrompt,
          backAnswer: repairAnswer.trim() || topFsrsCard.backAnswer,
          distinguishingHook: repairHook.trim() || null,
          clearLeechRepair: true,
        }),
      });
      if (res.ok) {
        setRepairOpen(false);
        await onRefresh();
      }
    } finally {
      setSavingRepair(false);
    }
  }

  async function handleDemotePreExamLapse(cardId: string) {
    setDemotingId(cardId);
    try {
      await fetch(`/api/bcs/uttoron/cards/${cardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoteLapseToToday: true }),
      });
      await onRefresh();
      setRevealed(false);
      setPreExamIdx((i) => i + 1);
      setPreExamReviewedCount((c) => c + 1);
    } finally {
      setDemotingId(null);
    }
  }

  async function updateLectureProgress(
    patch: Partial<{
      step1VideoWatched: boolean;
      step2ResearchDone: boolean;
      step3BookPracticeDone: boolean;
      step4NotesAndHwDone: boolean;
      step5UttoronExamDone: boolean;
      step6ConfusionKhataDone: boolean;
      step7FsrsApproved: boolean;
      trafficLight: UttoronTrafficLight;
      foundationVideosUsed: number;
      practiceMcqSolved: number;
      researchLinksNote: string | null;
      markCompleted: boolean;
    }>
  ) {
    setSavingLecture(true);
    setLectureFeedback(null);
    try {
      const res = await fetch("/api/bcs/uttoron/lecture-progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lectureCode: activeLectureCode,
          ...patch,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLectureFeedback(json.error ?? "Update failed.");
        return;
      }
      await onRefresh();
      setLectureFeedback("Saved to Neon PostgreSQL ✓");
    } finally {
      setSavingLecture(false);
    }
  }

  // Keyboard shortcuts for FSRS queue (Space = Reveal, 1..4 = Rate)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const active = document.activeElement;
      if (
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          (active as HTMLElement).isContentEditable)
      ) {
        return;
      }
      if (repairOpen) return;

      if (e.code === "Space" && !revealed && (topFsrsCard || topPreExamCard)) {
        e.preventDefault();
        setRevealed(true);
        return;
      }
      if (revealed && topFsrsCard && !grading) {
        if (e.key === "1") void handleGrade(1);
        else if (e.key === "2") void handleGrade(2);
        else if (e.key === "3") void handleGrade(3);
        else if (e.key === "4") void handleGrade(4);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revealed, topFsrsCard, topPreExamCard, grading, repairOpen, handleGrade]);

  const pipelineSteps: Array<{
    key: keyof Pick<
      UttoronLectureProgressDTO,
      | "step1VideoWatched"
      | "step2ResearchDone"
      | "step3BookPracticeDone"
      | "step4NotesAndHwDone"
      | "step5UttoronExamDone"
      | "step6ConfusionKhataDone"
      | "step7FsrsApproved"
    >;
    num: string;
    bn: string;
    en: string;
    tipBn: string;
  }> = [
    {
      key: "step1VideoWatched",
      num: "01",
      bn: "রেকর্ডেড / ফাউন্ডেশন / লাইভ ভিডিও ক্লাস দেখা",
      en: "Watch Recorded + Foundation Video Classes (self-paced, no slide-copying!)",
      tipBn: "ক্লাসের আগে ৫টি প্রি-কোয়েশ্চেন দেখে তারপর মন দিয়ে কনসেপ্ট বুঝে নিন।",
    },
    {
      key: "step2ResearchDone",
      num: "02",
      bn: "YouTube / Google / উত্তরণ প্রিলি বই ও ডাইজেস্ট সার্চ",
      en: "Search YT / Google + Uttoron Preli Books & Digest -> Set Traffic Light",
      tipBn: "যেখানে কনফিউশন আছে, গুগল/ইউটিউব ও প্রিলি ডাইজেস্ট পড়ে ক্লিয়ার করুন এবং লাল/হলুদ/সবুজ মার্ক দিন।",
    },
    {
      key: "step3BookPracticeDone",
      num: "03",
      bn: "উত্তরণ প্রিলি বই / ডাইজেস্ট থেকে প্র্যাকটিস পরীক্ষা",
      en: "Solve Practice MCQs from Uttoron Preli Book & Digest BEFORE Heavy Notes",
      tipBn: "নোট লেখার আগেই প্র্যাকটিস বই থেকে ৩০–৫০টি MCQ দিয়ে নিজের গ্যাপ ধরুন।",
    },
    {
      key: "step4NotesAndHwDone",
      num: "04",
      bn: "সংক্ষিপ্ত কনসেপচুয়াল নোট + বাড়ির কাজ",
      en: "Take Lean Conceptual Notes + Complete Embedded Homework Track",
      tipBn: "পুরো ডাইজেস্ট তুলবেন না—শুধু মনে না থাকা লজিক, শর্টকাট ও বাড়ির কাজ লিখুন।",
    },
    {
      key: "step5UttoronExamDone",
      num: "05",
      bn: "উত্তরণ ডেইলি/উইকলি এক্সাম দেওয়া (-০.৫০ শৃঙ্খলা)",
      en: "Sit Uttoron Exam (32h Window / Archive) with -0.50 EV Discipline",
      tipBn: "নিশ্চিত ও ৫০/৫০ ছাড়া অন্ধ অনুমান বাদ দিন (Skip = ০.০০ মার্ক)।",
    },
    {
      key: "step6ConfusionKhataDone",
      num: "06",
      bn: "কনফিউশন খাতায় অপশন A vs B ও অদেখা প্রশ্ন তোলা",
      en: "Log Option Confusions (A vs B) & Unseen Questions in Confusion Khata",
      tipBn: "পরীক্ষার সময় যেসব অপশনে দ্বিধা হয়েছে বা যে প্রশ্ন অদেখা ছিল, খাতায় লিখে Neon Pro / ফর্মে দিন।",
    },
    {
      key: "step7FsrsApproved",
      num: "07",
      bn: "FSRS-6-এ কার্ড সেভ করা (৯০% কনফিউশন + ৮৮% মূল)",
      en: "Save Atomic Cards into FSRS-6 (88% Core / 90% Confusion Khata)",
      tipBn: "দিনে ~৩০ নতুন কার্ডে সীমাবদ্ধ রাখুন যাতে ১০–১২ মাস ধরে স্মৃতি অটুট থাকে।",
    },
  ];

  const completedLectureSteps = pipelineSteps.filter(
    (s) => lectureProg[s.key]
  ).length;

  return (
    <div className="space-y-6">
      <SectionGuideBanner
        badgeText="STEP 1–3 DAILY FLOW"
        titleBn="প্রতিদিন প্রথমে পুরনো কার্ড রিভিউ করুন → তারপর যেকোনো ১টি রেকর্ডেড লেকচারের ৭ ধাপ করুন → শেষে কনফিউশন খাতা তুলুন"
        titleEn="Start: Clear due FSRS cards -> Work through 7 steps on 1 Recorded Lecture (Uttoron Preli Book + Digest + Foundation + YT/Google) -> Harvest Confusion Khata"
        defaultOpen={activeCards.length === 0}
        steps={[
          {
            step: "১. আগে রিভিউ (Clear FSRS)",
            bn: "নিচের FSRS কার্ডে উত্তর ভেবে Space বা Show Answer চাপুন। ভুলে গেলে 1 (Again), হেজিটেশনে 2 (Hard), পারলে 3 (Good) দিন।",
            en: "Think of the answer -> Show Answer -> Grade honestly (1=Again, 2=Hard, 3=Good, 4=Easy).",
          },
          {
            step: "২. পরীক্ষার আগে নন-ডেস্ট্রাক্টিভ রিফ্রেশ",
            bn: "Weekly বা Monthly পরীক্ষার আগে 'Pre-Exam Refresh' মোড অন করলে FSRS সিডিউল নষ্ট না করেই দুর্বল কার্ড ঝালাই হবে।",
            en: "Use 'Pre-Exam Refresh (reschedule=false)' before Weekly/Monthly exams to drill weak cards without distorting FSRS.",
          },
          {
            step: "৩. রেকর্ডেড ৭ ধাপ ও কনফিউশন খাতা",
            bn: "উত্তরণ প্রিলি বই + ডাইজেস্ট + ফাউন্ডেশন ক্লাস + Google/YT দিয়ে ৭ ধাপ শেষ করুন এবং Neon Pro দিয়ে কনফিউশন খাতা তুলুন।",
            en: "Follow the 7-step Recorded Pipeline with Uttoron Books/Digest/Foundation & harvest traps in Confusion Khata.",
          },
        ]}
      />

      <FsrsHowItWorksCard defaultOpen={activeCards.length === 0} />

      {/* Queue Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 card-crisp p-3.5 bg-white">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onChangeQueueMode("main");
              setRevealed(false);
            }}
            className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer transition-all ${
              queueMode === "main"
                ? "bg-[#111111] text-[#4ADE80] border-[#111111] shadow-[2px_2px_0px_#16A34A]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#FBFBF8]"
            }`}
          >
            Main FSRS-6 Due ({queue.length})
          </button>

          <button
            type="button"
            onClick={() => {
              onChangeQueueMode("confusion_only");
              setRevealed(false);
            }}
            className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer transition-all ${
              queueMode === "confusion_only"
                ? "bg-[#DC2626] text-white border-[#111111] shadow-[2px_2px_0px_#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#FEF2F2]"
            }`}
          >
            কনফিউশন খাতা Only (90% DR • {stats.queueCounts.confusionDue})
          </button>

          <button
            type="button"
            onClick={() => {
              onChangeQueueMode("pre_exam_refresh");
              setRevealed(false);
              setPreExamIdx(0);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer transition-all ${
              queueMode === "pre_exam_refresh"
                ? "bg-[#2563EB] text-white border-[#111111] shadow-[2px_2px_0px_#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#EFF6FF]"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Pre-Exam Refresh (reschedule=false)</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          {canUndoToday && queueMode !== "pre_exam_refresh" && (
            <button
              type="button"
              disabled={undoing}
              onClick={() => void handleUndo()}
              className="btn-outline-ink px-2.5 py-1 text-[11px]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Undo Last</span>
            </button>
          )}
          <span className="text-[#52525B]">
            Today: <strong className="text-[#111111]">{dailyLog.reviewsCompleted}</strong> rev ·{" "}
            <strong className="text-[#16A34A]">{dailyLog.newCardsLearned}</strong> new
          </span>
        </div>
      </div>

      {/* NON-DESTRUCTIVE PRE-EXAM FILTERED PRACTICE MODE */}
      {queueMode === "pre_exam_refresh" && (
        <section className="card-crisp bg-white border-2 border-[#2563EB] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4DF]">
            <div>
              <span className="px-2 py-0.5 text-[10px] font-mono font-extrabold bg-[#2563EB] text-white">
                NON-DESTRUCTIVE PRE-EXAM MODE • reschedule = false • revlogs untouched
              </span>
              <h3 className="font-serif text-lg font-bold text-[#111111] mt-1">
                {preExamTitle
                  ? `Pre-Exam Weakest Cards: ${preExamTitle}`
                  : "Pre-Exam Filtered Refresh (Ascending Retrievability)"}
              </h3>
            </div>
            <span className="font-mono text-xs text-[#1D4ED8] font-bold">
              {preExamDeck.length} weak/unseen cards · {preExamReviewedCount} checked
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-mono font-bold text-[#52525B]">
              Scope Lecture Codes:
            </label>
            <input
              type="text"
              value={preExamScopeInput}
              onChange={(e) => {
                setPreExamScopeOverride({
                  key: preExamKey,
                  value: e.target.value,
                });
                setPreExamIdx(0);
              }}
              placeholder="e.g. BLIT-01, GSCI-01, INTA-01"
              className="input-minimal flex-1 min-w-[220px] font-mono text-xs"
            />
          </div>

          {topPreExamCard ? (
            <div className="border-2 border-[#111111] p-5 bg-[#FBFBF8] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-bold">
                  {topPreExamCard.lectureCode} • {topPreExamCard.cardCategory}
                </span>
                <span className="text-[#1D4ED8] font-bold">
                  Predicted Recall R ={" "}
                  {topPreExamCard.state === 0
                    ? "NEW"
                    : `${Math.round(topPreExamCard.retrievability * 100)}%`}
                </span>
              </div>

              <div className="text-base sm:text-lg font-bold text-[#111111] font-bangla leading-relaxed">
                {renderClozeFront(topPreExamCard.frontPrompt, revealed)}
              </div>

              {topPreExamCard.optionAContrast && (
                <div className="px-3 py-1.5 bg-[#FFFBEB] border border-[#D97706] text-xs font-bangla text-[#92400E]">
                  <strong>Option Contrast:</strong> {topPreExamCard.optionAContrast}
                </div>
              )}

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="btn-primary px-6 py-2.5 text-xs"
                >
                  Show Answer (Space)
                </button>
              ) : (
                <div className="space-y-3 pt-3 border-t-2 border-[#111111]">
                  <div className="p-3.5 bg-white border border-[#111111] text-sm font-bold text-[#15803D] font-bangla">
                    {topPreExamCard.backAnswer}
                  </div>
                  {topPreExamCard.distinguishingHook && (
                    <p className="text-xs font-bangla text-[#52525B]">
                      <strong>Memory Hook:</strong> {topPreExamCard.distinguishingHook}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRevealed(false);
                        setPreExamIdx((i) => i + 1);
                        setPreExamReviewedCount((c) => c + 1);
                      }}
                      className="btn-primary px-4 py-2 text-xs"
                    >
                      ✓ Remembered (Keep FSRS Intact → Next)
                    </button>
                    <button
                      type="button"
                      disabled={demotingId === topPreExamCard.id}
                      onClick={() => void handleDemotePreExamLapse(topPreExamCard.id)}
                      className="btn-outline-ink px-4 py-2 text-xs border-[#DC2626] text-[#B91C1C]"
                    >
                      {demotingId === topPreExamCard.id ? (
                        <AlMuflihSpinner size="xs" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      <span>Missed! Demote to Today&apos;s 90% Queue</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 text-center bg-[#FBFBF8] border border-[#E4E4DF] space-y-2">
              <p className="text-sm font-bold text-[#111111]">
                No weak cards (R &lt; 92%) found for scope:{" "}
                <code>
                  {effectiveScopeCodes.join(", ") || activeLectureCode}
                </code>
              </p>
              <p className="text-xs text-[#52525B] font-bangla">
                এই লেকচারগুলোর কার্ড এখনও তৈরি না হয়ে থাকলে নিচে Confusion Khata বা Starter Seed Pack লোড করুন।
              </p>
            </div>
          )}
        </section>
      )}

      {/* STANDARD FSRS-6 / CONFUSION KHATA FLASHCARD STAGE */}
      {queueMode !== "pre_exam_refresh" && (
        <>
          {!topFsrsCard ? (
            <section className="card-featured bg-white p-6 sm:p-8 text-center space-y-4">
              <div className="w-12 h-12 mx-auto border-2 border-[#111111] bg-[#ECFDF3] flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
              </div>
              <div className="space-y-1">
                <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                  {activeCards.length === 0
                    ? "WELCOME • DAY 1 READY"
                    : "FSRS-6 QUEUE CLEAR"}
                </span>
                <h2 className="text-xl font-extrabold text-[#111111] mt-2 font-bangla">
                  {activeCards.length === 0
                    ? "বিসমিল্লাহ! আপনার প্রথম কার্ড লোড করুন বা ১ম রেকর্ডেড লেকচার শুরু করুন"
                    : "আজকের সব ডিউ কার্ড রিভিউ শেষ!"}
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] max-w-xl mx-auto font-bangla">
                  {activeCards.length === 0
                    ? "চাইলে নিচের বোতামে ১৬টি যাচাইকৃত Starter BCS কার্ড (BLIT-01, GSCI-01, RPO-2025, সংবিধান ও LDC-2029 কনফিউশন কার্ড) লোড করে এখনই FSRS-6 পরীক্ষা করতে পারেন, অথবা নিচে লেকচার পাইপলাইন শুরু করুন।"
                    : "এখন নিচের ৭-ধাপের রেকর্ডেড লেকচার পাইপলাইন এগিয়ে নিন, অথবা কনফিউশন খাতা স্টুডিওতে নতুন ভুল/অদেখা প্রশ্ন যোগ করুন।"}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={seedingStarter}
                  onClick={() => void handleSeedStarter()}
                  className="btn-primary px-5 py-2.5 text-xs"
                >
                  {seedingStarter ? (
                    <AlMuflihSpinner size="xs" invert />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Load 16 Verified Starter &amp; 2026 Living-Law Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTab("confusion")}
                  className="btn-secondary px-4 py-2.5 text-xs"
                >
                  <NotebookPen className="w-4 h-4 text-[#16A34A]" />
                  <span>Open Confusion Khata Studio</span>
                </button>
              </div>
            </section>
          ) : (
            <section className="card-featured bg-white p-5 sm:p-6 space-y-4">
              {/* Top metadata strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4DF]">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span
                    className={`px-2 py-0.5 font-extrabold border ${
                      topFsrsCard.presetTier === "confusion_90"
                        ? "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
                        : "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                    }`}
                  >
                    {topFsrsCard.presetTier === "confusion_90"
                      ? "CONFUSION KHATA (90% DR)"
                      : "CORE FSRS-6 (88% DR)"}
                  </span>
                  <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-bold">
                    {topFsrsCard.lectureCode}
                  </span>
                  <span className="px-2 py-0.5 bg-[#FBFBF8] border border-[#111111] text-[#111111] font-bold">
                    {topFsrsCard.cardCategory}
                  </span>
                  {topFsrsCard.culturalRiskBand !== "C0" && (
                    <span className="px-2 py-0.5 bg-[#FFFBEB] border border-[#D97706] text-[#92400E] font-bold">
                      {topFsrsCard.culturalRiskBand} VERIFIED
                    </span>
                  )}
                  {topFsrsCard.needsLeechRepair && (
                    <span className="px-2 py-0.5 bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C] font-bold">
                      LEECH ({topFsrsCard.lapses} lapses)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] font-mono text-[#52525B]">
                  <span>
                    {topFsrsCard.state === 0
                      ? "NEW"
                      : `S=${topFsrsCard.stability?.toFixed(1) ?? "?"}d · D=${
                          topFsrsCard.difficulty?.toFixed(1) ?? "?"
                        }`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRepairPrompt(topFsrsCard.frontPrompt);
                      setRepairAnswer(topFsrsCard.backAnswer);
                      setRepairHook(topFsrsCard.distinguishingHook ?? "");
                      setRepairOpen((v) => !v);
                    }}
                    className="btn-outline-ink px-2 py-1 text-[10px]"
                    title="Edit or repair leech card"
                  >
                    <Wrench className="w-3 h-3" />
                    <span>Edit / Hook</span>
                  </button>
                </div>
              </div>

              {/* Prompt */}
              <div className="space-y-2 py-2">
                <p className="text-base sm:text-xl font-bold text-[#111111] font-bangla leading-relaxed">
                  {renderClozeFront(topFsrsCard.frontPrompt, revealed)}
                </p>

                {topFsrsCard.optionAContrast && (
                  <div className="inline-block px-3 py-1 bg-[#FFFDF0] border border-[#D97706] text-xs font-bangla text-[#92400E]">
                    <strong>Trap Options:</strong> {topFsrsCard.optionAContrast}
                  </div>
                )}
              </div>

              {/* Reveal or Answer + 4 FSRS-6 Rating Buttons */}
              {!revealed ? (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="btn-primary w-full sm:w-auto px-8 py-3 text-sm"
                  >
                    Show Answer / উত্তর দেখুন (Space)
                  </button>
                </div>
              ) : (
                <div className="space-y-4 pt-3 border-t-2 border-[#111111]">
                  <div className="p-4 bg-[#ECFDF3] border-2 border-[#16A34A] space-y-2">
                    <div className="text-[10px] font-mono font-extrabold text-[#15803D] uppercase">
                      ANSWER / সঠিক উত্তর
                    </div>
                    <p className="text-sm sm:text-base font-bold text-[#111111] font-bangla leading-relaxed">
                      {topFsrsCard.backAnswer}
                    </p>
                    {topFsrsCard.distinguishingHook && (
                      <p className="text-xs text-[#15803D] font-bangla border-t border-[#16A34A]/30 pt-2">
                        <strong>মনে রাখার সূত্র (Hook):</strong>{" "}
                        {topFsrsCard.distinguishingHook}
                      </p>
                    )}
                    {topFsrsCard.sourceRef && (
                      <p className="text-[10px] font-mono text-[#52525B]">
                        Source: {topFsrsCard.sourceRef}
                      </p>
                    )}
                  </div>

                  {/* 4 Anki-Parity FSRS-6 Grading Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#52525B]">
                    <span>
                      Honest FSRS-6: Press <strong>1 Again</strong> if
                      forgotten — never press Hard when wrong!
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideIntervals((v) => !v)}
                      className="px-2 py-0.5 border border-[#111111] bg-white text-[#111111] text-[10px] font-bold hover:bg-[#FBFBF8] cursor-pointer"
                    >
                      {hideIntervals ? "Show Intervals" : "Hide Intervals"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        {
                          r: 1 as RatingValue,
                          titleBn: "1 • ভুল / Again",
                          sub: "Forgot or confused",
                          cls: "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C] hover:bg-[#FEE2E2]",
                        },
                        {
                          r: 2 as RatingValue,
                          titleBn: "2 • কষ্টে / Hard",
                          sub: "Recalled (effortful)",
                          cls: "bg-[#FFFBEB] border-[#D97706] text-[#92400E] hover:bg-[#FEF3C7]",
                        },
                        {
                          r: 3 as RatingValue,
                          titleBn: "3 • ঠিক / Good",
                          sub: "Standard recall",
                          cls: "bg-[#ECFDF3] border-[#16A34A] text-[#15803D] hover:bg-[#DCFCE7]",
                        },
                        {
                          r: 4 as RatingValue,
                          titleBn: "4 • সহজ / Easy",
                          sub: "Instant (<3s)",
                          cls: "bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] hover:bg-[#DBEAFE]",
                        },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.r}
                        type="button"
                        disabled={grading}
                        onClick={() => void handleGrade(btn.r)}
                        className={`p-3 border-2 text-left transition-all cursor-pointer disabled:opacity-50 ${btn.cls}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold font-bangla">
                            {btn.titleBn}
                          </span>
                          <span className="font-mono text-xs font-extrabold">
                            {hideIntervals
                              ? "—"
                              : topFsrsCard.previews[btn.r].intervalText}
                          </span>
                        </div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          {btn.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Inline Leech / Hook Repair Drawer */}
              {repairOpen && (
                <form
                  onSubmit={(e) => void handleSaveRepair(e)}
                  className="p-4 bg-[#FFFDF0] border-2 border-[#111111] space-y-3"
                >
                  <div className="text-xs font-mono font-extrabold text-[#111111]">
                    REPAIR CARD / ADD DISTINGUISHING HOOK
                  </div>
                  <input
                    type="text"
                    value={repairPrompt}
                    onChange={(e) => setRepairPrompt(e.target.value)}
                    placeholder="Front prompt"
                    className="input-minimal text-xs font-bangla"
                  />
                  <input
                    type="text"
                    value={repairAnswer}
                    onChange={(e) => setRepairAnswer(e.target.value)}
                    placeholder="Concise atomic answer (<= 18 words)"
                    className="input-minimal text-xs font-bangla"
                  />
                  <input
                    type="text"
                    value={repairHook}
                    onChange={(e) => setRepairHook(e.target.value)}
                    placeholder="1-line memory hook / A-vs-B distinction"
                    className="input-minimal text-xs font-bangla"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingRepair}
                      className="btn-primary px-4 py-1.5 text-xs"
                    >
                      Save Repair
                    </button>
                    <button
                      type="button"
                      onClick={() => setRepairOpen(false)}
                      className="btn-outline-ink px-3 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {errorMsg && (
                <p className="text-xs font-bold text-[#DC2626]">{errorMsg}</p>
              )}
            </section>
          )}
        </>
      )}

      {/* ACTIVE RECORDED LECTURE 7-STEP PIPELINE */}
      <section className="card-crisp bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b-2 border-[#111111]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                RECORDED-FIRST 7-STEP PIPELINE • নিজের গতিতে পড়ুন
              </span>
              <span className="font-mono text-xs font-bold text-[#16A34A]">
                {completedLectureSteps}/7 STEPS DONE
              </span>
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111111] font-bangla">
              {activeLectureSpec.code} — {activeLectureSpec.titleBn} (
              {activeLectureSpec.titleEn})
            </h3>
            <p className="text-xs text-[#52525B] font-bangla">
              <strong>সিলেবাস টপিক:</strong> {activeLectureSpec.topicsBn}
            </p>
            {activeLectureSpec.homeworkTrackBn && (
              <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#D97706] px-2.5 py-1 inline-block font-bangla">
                <strong>{activeLectureSpec.homeworkTrackBn}</strong> (
                {activeLectureSpec.homeworkTrackEn})
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <select
              value={activeLectureCode}
              onChange={(e) =>
                onPatchDailyLog({ activeLectureCode: e.target.value })
              }
              className="input-minimal text-xs font-mono max-w-[260px]"
              aria-label="Select active Uttoron lecture"
            >
              {UTTORON_ALL_LECTURES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code} — {l.titleBn}
                </option>
              ))}
            </select>

            {activeTrack?.synergyRoute && (
              <Link
                href={activeTrack.synergyRoute}
                className="btn-outline-ink px-3 py-2 text-xs whitespace-nowrap"
              >
                <span>{activeTrack.synergyLabelEn}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#16A34A]" />
              </Link>
            )}
          </div>
        </div>

        {/* Traffic Light + Unrestricted 347 Foundation Video Tracker */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2">
            <div className="text-[11px] font-mono font-bold text-[#111111]">
              MACRO-SRS TRAFFIC LIGHT (বোঝার অবস্থা):
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  {
                    val: "red" as UttoronTrafficLight,
                    label: "🔴 লাল (কঠিন / ঘন ঘন রিভিশন)",
                    cls: "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]",
                  },
                  {
                    val: "yellow" as UttoronTrafficLight,
                    label: "🟡 হলুদ (মাঝারি / ৭–১৪ দিনে রিভিশন)",
                    cls: "bg-[#FFFBEB] border-[#D97706] text-[#92400E]",
                  },
                  {
                    val: "green" as UttoronTrafficLight,
                    label: "🟢 সবুজ (ক্লিয়ার / ২৫–৩০ দিনে রিভিশন)",
                    cls: "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]",
                  },
                ] as const
              ).map((tl) => (
                <button
                  key={tl.val}
                  type="button"
                  disabled={savingLecture}
                  onClick={() =>
                    void updateLectureProgress({ trafficLight: tl.val })
                  }
                  className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer font-bangla ${
                    lectureProg.trafficLight === tl.val
                      ? `${tl.cls} shadow-[2px_2px_0px_#111111]`
                      : "bg-white border-[#D4D4CE] text-[#52525B]"
                  }`}
                >
                  {tl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 bg-[#ECFDF3] border border-[#16A34A] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs font-bangla">
              <div className="font-mono text-[11px] font-bold text-[#15803D] flex items-center gap-1.5">
                <PlayCircle className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>347 FOUNDATION CLASSES TRACKER (UNLOCKED IN SHA ALLAH)</span>
              </div>
              <p className="text-[#111111]">
                এই লেকচারে:{" "}
                <strong className="text-[#15803D]">
                  {lectureProg.foundationVideosUsed}
                </strong>{" "}
                টি • মোট শেষ:{" "}
                <strong className="text-[#111111]">
                  {stats.totalFoundationVideosCleared}/347
                </strong>{" "}
                (ইনশাআল্লাহ সব ক্লিয়ার!)
              </p>
              <p className="text-[11px] text-[#15803D]">
                যেকোনো টপিকে প্রয়োজনমতো ফাউন্ডেশন ক্লাস দেখুন — কোনো সাপ্তাহিক
                সীমা নেই (Watch anytime you need concept clarity — no weekly
                limit).
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={savingLecture || lectureProg.foundationVideosUsed <= 0}
                onClick={() =>
                  void updateLectureProgress({
                    foundationVideosUsed: Math.max(
                      0,
                      lectureProg.foundationVideosUsed - 1
                    ),
                  })
                }
                className="btn-outline-ink px-2.5 py-1.5 text-xs bg-white disabled:opacity-40"
              >
                {savingLecture ? <AlMuflihSpinner size="xs" /> : "-1"}
              </button>
              <button
                type="button"
                disabled={savingLecture}
                onClick={() =>
                  void updateLectureProgress({
                    foundationVideosUsed: lectureProg.foundationVideosUsed + 1,
                  })
                }
                className="btn-primary px-3 py-1.5 text-xs"
              >
                {savingLecture ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <PlayCircle className="w-3.5 h-3.5" />
                )}
                <span>+1 Foundation Cleared</span>
              </button>
            </div>
          </div>
        </div>

        {/* 7-Step Checkboxes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {pipelineSteps.map((st) => {
            const checked = lectureProg[st.key];
            return (
              <label
                key={st.key}
                className={`p-3 border-2 flex items-start gap-3 cursor-pointer transition-colors ${
                  checked
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : "bg-white border-[#111111] hover:bg-[#FBFBF8]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={savingLecture}
                  onChange={(e) =>
                    void updateLectureProgress({ [st.key]: e.target.checked })
                  }
                  className="mt-1 w-4 h-4 accent-[#16A34A] shrink-0"
                />
                <div className="space-y-0.5 text-xs">
                  <div className="font-bold text-[#111111] font-bangla">
                    <span className="font-mono text-[#16A34A] mr-1.5">
                      {st.num}.
                    </span>
                    {st.bn}
                  </div>
                  <div className="text-[11px] text-[#52525B]">{st.en}</div>
                  <div className="text-[11px] text-[#15803D] font-bangla">
                    {st.tipBn}
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {/* Research links / book MCQ count + quick jump */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[#E4E4DF]">
          <div className="md:col-span-2 space-y-1">
            <label className="text-[10px] font-mono font-bold text-[#52525B] uppercase">
              YT / Google / Uttoron Digest &amp; Preli Book References
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={researchNoteDraft}
                onChange={(e) =>
                  setResearchDraftByCode((prev) => ({
                    ...prev,
                    [activeLectureCode]: e.target.value,
                  }))
                }
                placeholder="e.g. Uttoron Preli Digest p.42 + Preli Book + YT summary..."
                className="input-minimal text-xs font-bangla"
              />
              <input
                type="number"
                min={0}
                max={500}
                value={practiceCountDraft}
                onChange={(e) =>
                  setPracticeDraftByCode((prev) => ({
                    ...prev,
                    [activeLectureCode]: e.target.value,
                  }))
                }
                className="input-minimal text-xs font-mono w-24"
                title="Practice Book MCQs solved"
              />
              <button
                type="button"
                disabled={savingLecture}
                onClick={() =>
                  void updateLectureProgress({
                    researchLinksNote: researchNoteDraft.trim() || null,
                    practiceMcqSolved: Math.max(
                      0,
                      Number(practiceCountDraft) || 0
                    ),
                  })
                }
                className="btn-secondary px-4 py-1.5 text-xs shrink-0"
              >
                Save Note
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-end gap-2">
            <button
              type="button"
              onClick={() => onOpenTab("confusion")}
              className="btn-primary px-4 py-2 text-xs w-full sm:w-auto"
            >
              <FileWarning className="w-3.5 h-3.5" />
              <span>Add Confusion Khata for {activeLectureCode}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Daily 3-Step Summary Check */}
        <div className="p-3.5 bg-[#FBFBF8] border-2 border-[#111111] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-[11px] font-extrabold text-[#111111]">
              TODAY&apos;S 3 PILLARS:
            </span>
            <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.stepFsrsDone}
                onChange={(e) =>
                  onPatchDailyLog({ stepFsrsDone: e.target.checked })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>1. FSRS Reviews</span>
            </label>
            <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.stepLecturePipelineDone}
                onChange={(e) =>
                  onPatchDailyLog({ stepLecturePipelineDone: e.target.checked })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>2. Recorded Lecture Steps</span>
            </label>
            <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.stepConfusionHarvestDone}
                onChange={(e) =>
                  onPatchDailyLog({
                    stepConfusionHarvestDone: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>3. Confusion Khata Harvest</span>
            </label>
          </div>

          {lectureFeedback && (
            <span className="font-mono text-[11px] font-bold text-[#15803D]">
              {lectureFeedback}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
