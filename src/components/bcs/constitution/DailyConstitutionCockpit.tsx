"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Flame,
  Hammer,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Undo2,
  Volume2,
  X,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { computeBpscMcqNet } from "@/lib/bcs/constitution-fsrs";
import {
  parseNeonConstitutionAuditPaste,
  parseNeonWhyCheckPaste,
  type ParsedConstWhyCheck,
} from "@/lib/bcs/constitution-parser";
import {
  buildConstitutionDecodePrompt,
  buildConstitutionWhyCheckPrompt,
  buildConstitutionWrittenAuditPrompt,
} from "@/lib/bcs/constitution-prompts";
import { WRITTEN_12_THEMES_AND_5_TENSIONS } from "@/lib/bcs/constitution/jurisprudence-and-matrices";
import { getUnitSpec } from "@/lib/bcs/constitution/curriculum-150-units";
import {
  CardState,
  Rating,
  type RatingValue,
} from "@/lib/bcs/fsrs6";
import type {
  ArticleFullDetailDTO,
  ConstitutionCardDTO,
  ConstitutionDailyLogDTO,
  ConstitutionWorkspacePayload,
  ConstMcqQuestion,
} from "@/lib/bcs/constitution-types";
import {
  SplitBilingualReader,
  type FoldMode,
} from "./SplitBilingualReader";

interface DailyConstitutionCockpitProps {
  data: ConstitutionWorkspacePayload;
  onPatchDailyLog: (patch: Partial<ConstitutionDailyLogDTO>) => void;
  onReplaceWorkspace: (ws: ConstitutionWorkspacePayload) => void;
  onOpenTab: (
    tab: "cockpit" | "explorer" | "matrices" | "written" | "rulebook"
  ) => void;
}

function fmtClock(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(
    s % 60
  ).padStart(2, "0")}`;
}

function speakEnglish(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

const STATE_LABEL: Record<number, { label: string; cls: string }> = {
  [CardState.New]: {
    label: "NEW",
    cls: "bg-[#EFF6FF] text-[#1D4ED8] border-[#2563EB]",
  },
  [CardState.Learning]: {
    label: "LEARNING",
    cls: "bg-[#FFF7ED] text-[#C2410C] border-[#EA580C]",
  },
  [CardState.Review]: {
    label: "REVIEW",
    cls: "bg-[#ECFDF3] text-[#15803D] border-[#16A34A]",
  },
  [CardState.Relearning]: {
    label: "RELEARNING",
    cls: "bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]",
  },
};

export function DailyConstitutionCockpit({
  data,
  onPatchDailyLog,
  onReplaceWorkspace,
  onOpenTab,
}: DailyConstitutionCockpitProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const { dailyLog, queue, leechCards, unitProgressMap, campaign } = data;

  // FSRS-6 Flashcard State
  const [revealed, setRevealed] = useState(false);
  const [hideIntervals, setHideIntervals] = useState(false);
  const [cardShownAt, setCardShownAt] = useState<number>(() => Date.now());
  const [gradingBusy, setGradingBusy] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [fsrsMsg, setFsrsMsg] = useState<string | null>(null);
  const [peekArticle, setPeekArticle] = useState<ArticleFullDetailDTO | null>(
    null
  );
  const [peekBusy, setPeekBusy] = useState(false);

  // Timers
  const [fsrsSecs, setFsrsSecs] = useState(
    dailyLog.sessionMode === "production_essay_45m" ||
      dailyLog.sessionMode === "prelim_sprint_45m"
      ? 360
      : dailyLog.sessionMode === "mvd_12m"
      ? 600
      : 900
  );
  const [fsrsRunning, setFsrsRunning] = useState(false);
  const [essaySecs, setEssaySecs] = useState(23 * 60);
  const [essayRunning, setEssayRunning] = useState(false);

  // Block 2 Parallel Reader & Unit-Scoped Quiz State
  const [fetchedUnitArticles, setFetchedUnitArticles] = useState<{
    unitNumber: number;
    articles: ArticleFullDetailDTO[];
    mcqs?: ConstMcqQuestion[];
  } | null>(null);
  const unitArticles =
    fetchedUnitArticles &&
    fetchedUnitArticles.unitNumber === dailyLog.activeUnitNumber
      ? fetchedUnitArticles.articles
      : data.activeUnitArticles;
  const [loadingUnit, setLoadingUnit] = useState(false);
  const [foldMode, setFoldMode] = useState<FoldMode>("split");
  const [khataDraftByUnit, setKhataDraftByUnit] = useState<
    Record<number, string>
  >({});
  const khataNoteDraft =
    khataDraftByUnit[dailyLog.activeUnitNumber] ??
    unitProgressMap[dailyLog.activeUnitNumber]?.personalKhataNote ??
    "";
  function setKhataNoteDraft(val: string) {
    setKhataDraftByUnit((prev) => ({
      ...prev,
      [dailyLog.activeUnitNumber]: val,
    }));
  }
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Block 3 & Day 7 MCQ Drill State
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number | "skip">>(
    {}
  );
  const [showWhyModel, setShowWhyModel] = useState(false);
  const [whyNeonPaste, setWhyNeonPaste] = useState("");
  const [whyNeonResult, setWhyNeonResult] =
    useState<ParsedConstWhyCheck | null>(null);
  const [whyNeonErr, setWhyNeonErr] = useState<string | null>(null);

  // Day 7 / Inline Leech Surgery State
  const [leechCues, setLeechCues] = useState<Record<string, string>>({});
  const [savingLeechId, setSavingLeechId] = useState<string | null>(null);

  // Production / Day 6 Inline IRAC-BD Quick Logger
  const [iracTitle, setIracTitle] = useState<string>(
    WRITTEN_12_THEMES_AND_5_TENSIONS[0].titleEn
  );
  const [iracLang, setIracLang] = useState<"bn" | "en">(
    campaign.recommendedWrittenLang
  );
  const [iracDraft, setIracDraft] = useState("");
  const [iracScores, setIracScores] = useState([3, 3, 3, 3, 3]);
  const [neonPasteDraft, setNeonPasteDraft] = useState("");
  const [neonParseMsg, setNeonParseMsg] = useState<string | null>(null);
  const [neonParseErr, setNeonParseErr] = useState<string | null>(null);
  const [savingIrac, setSavingIrac] = useState(false);
  const [iracSavedMsg, setIracSavedMsg] = useState<string | null>(null);

  const topItem = queue[0] ?? null;
  const activeSpec = getUnitSpec(dailyLog.activeUnitNumber);
  const isUnitAlreadyUnlocked = Boolean(
    unitProgressMap[dailyLog.activeUnitNumber]?.cardsUnlocked
  );

  useEffect(() => {
    if (!fsrsRunning) return;
    const t = setInterval(() => {
      setFsrsSecs((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [fsrsRunning]);

  useEffect(() => {
    if (!essayRunning) return;
    const t = setInterval(() => {
      setEssaySecs((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [essayRunning]);

  // Keyboard shortcuts for FSRS Stage (Space to reveal, 1-4 to grade)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!topItem || gradingBusy) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        void handleGradeCard(Number(e.key) as RatingValue);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function handleSwitchUnit(nextUnit: number) {
    const clamped = Math.min(150, Math.max(1, nextUnit));
    onPatchDailyLog({ activeUnitNumber: clamped });
    setLoadingUnit(true);
    setUnlockNotice(null);
    setMcqAnswers({});
    setShowWhyModel(false);
    setWhyNeonPaste("");
    setWhyNeonResult(null);
    setWhyNeonErr(null);
    try {
      const res = await fetch(`/api/bcs/constitution/article?unit=${clamped}`);
      if (res.ok) {
        const json = (await res.json()) as {
          articles: ArticleFullDetailDTO[];
          mcqs?: ConstMcqQuestion[];
        };
        setFetchedUnitArticles({
          unitNumber: clamped,
          articles: json.articles,
          mcqs: json.mcqs,
        });
      }
    } finally {
      setLoadingUnit(false);
    }
  }

  async function handleGradeCard(rating: RatingValue) {
    if (!topItem || gradingBusy) return;
    setGradingBusy(true);
    setFsrsMsg(null);
    const durationMs = Math.min(120_000, Math.max(500, Date.now() - cardShownAt));
    try {
      const res = await fetch("/api/bcs/constitution/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: topItem.card.id,
          rating,
          durationMs,
          expectedReps: topItem.card.reps,
          reviewedAtClient: new Date().toISOString(),
        }),
      });
      if (res.status === 409) {
        setRevealed(false);
        setCardShownAt(Date.now());
        const wsRes = await fetch("/api/bcs/constitution/workspace");
        if (wsRes.ok) onReplaceWorkspace(await wsRes.json());
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setFsrsMsg(json.error || "Review failed.");
      } else {
        setRevealed(false);
        setCardShownAt(Date.now());
        if (json.outcome?.needsLeechRepair) {
          setFsrsMsg(
            "3-Lapse Leech Flagged! Saved to Day-7 Leech Surgery (card NOT suspended)."
          );
        }
        onReplaceWorkspace(json.workspace);
      }
    } finally {
      setGradingBusy(false);
    }
  }

  async function handleUndo() {
    if (undoBusy || !data.canUndoToday) return;
    setUndoBusy(true);
    setFsrsMsg(null);
    try {
      const res = await fetch("/api/bcs/constitution/review/undo", {
        method: "POST",
      });
      const json = await res.json();
      if (res.ok && json.workspace) {
        setRevealed(false);
        setCardShownAt(Date.now());
        onReplaceWorkspace(json.workspace);
      } else {
        setFsrsMsg(json.error || "Nothing to undo.");
      }
    } finally {
      setUndoBusy(false);
    }
  }

  async function handlePeekArticle(articleKey: string) {
    setPeekBusy(true);
    try {
      const res = await fetch(
        `/api/bcs/constitution/article?key=${encodeURIComponent(articleKey)}`
      );
      if (res.ok) {
        const json = (await res.json()) as { article: ArticleFullDetailDTO };
        setPeekArticle(json.article);
      }
    } finally {
      setPeekBusy(false);
    }
  }

  async function handleUnlockUnit() {
    if (unlockBusy) return;
    setUnlockBusy(true);
    setUnlockNotice(null);
    try {
      const res = await fetch("/api/bcs/constitution/unlock-unit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitNumber: dailyLog.activeUnitNumber,
          logDate: dailyLog.logDate,
          personalKhataNote: khataNoteDraft,
          confidence: 2,
          foldBnToEnDone: true,
          foldEnToBnDone: true,
          redPenLivingLawChecked: true,
          marginSummaryHandwritten: dailyLog.handwrittenMarginLineDone || true,
        }),
      });
      const json = await res.json();
      if (res.ok && json.workspace) {
        onReplaceWorkspace(json.workspace);
        setUnlockNotice(
          `✓ Unit ${dailyLog.activeUnitNumber} decoded! ${json.unlockedCount} new atomic FSRS-6 cards unlocked (up to 6/day enter your review queue).`
        );
      }
    } finally {
      setUnlockBusy(false);
    }
  }

  async function handleSaveLeechRepair(card: ConstitutionCardDTO) {
    const cue = (leechCues[card.id] ?? card.personalMemoryCue ?? "").trim();
    if (!cue) return;
    setSavingLeechId(card.id);
    try {
      const res = await fetch(`/api/bcs/constitution/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personalMemoryCue: cue,
          clearLeechRepair: true,
        }),
      });
      if (res.ok) {
        onPatchDailyLog({
          day7LeechesRepairedCount: dailyLog.day7LeechesRepairedCount + 1,
        });
        const wsRes = await fetch("/api/bcs/constitution/workspace");
        if (wsRes.ok) {
          onReplaceWorkspace(await wsRes.json());
        }
      }
    } finally {
      setSavingLeechId(null);
    }
  }

  async function copyText(key: string, txt: string) {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  }

  // Study-aligned MCQs (strictly from Today's Unit + Previously Studied Units)
  const activeMcqs = useMemo(() => {
    const allowedUnits = new Set<number>([dailyLog.activeUnitNumber]);
    for (const [uStr, row] of Object.entries(unitProgressMap)) {
      if (row?.cardsUnlocked) {
        allowedUnits.add(Number(uStr));
      }
    }
    const allowedArticles = new Set<string>();
    for (const u of allowedUnits) {
      for (const k of getUnitSpec(u).articleKeys) {
        allowedArticles.add(k);
      }
    }

    if (dailyLog.sessionMode === "regular_45m") {
      if (
        fetchedUnitArticles &&
        fetchedUnitArticles.unitNumber === dailyLog.activeUnitNumber &&
        fetchedUnitArticles.mcqs &&
        fetchedUnitArticles.mcqs.length > 0
      ) {
        return fetchedUnitArticles.mcqs.slice(0, 5);
      }
      return data.dailyMcqs
        .filter(
          (q) =>
            allowedUnits.has(q.unitNumber) ||
            allowedArticles.has(q.articleKey)
        )
        .slice(0, 5);
    }

    if (dailyLog.sessionMode === "day7_audit_45m") {
      return data.dailyMcqs.filter(
        (q) =>
          allowedUnits.has(q.unitNumber) || allowedArticles.has(q.articleKey)
      );
    }

    return data.dailyMcqs;
  }, [
    data.dailyMcqs,
    dailyLog.activeUnitNumber,
    dailyLog.sessionMode,
    fetchedUnitArticles,
    unitProgressMap,
  ]);

  function handleImportNeonGrade() {
    setNeonParseMsg(null);
    setNeonParseErr(null);
    try {
      const parsed = parseNeonConstitutionAuditPaste(neonPasteDraft);
      setIracScores([...parsed.scores]);
      if (parsed.feedbackSummary && !iracDraft.includes("[Neon Pro Audit]")) {
        setIracDraft((prev) =>
          prev.trim()
            ? `${prev}\n\n[Neon Pro Audit]: ${parsed.feedbackSummary}`
            : `[Neon Pro Audit]: ${parsed.feedbackSummary}`
        );
      }
      setNeonParseMsg(
        `✓ Neon Pro-এর নম্বর (${parsed.totalOutOf20}/20) অটো-সেট হয়েছে (${parsed.parseSource})! নিচে যাচাই করে Save চাপুন।`
      );
      setNeonPasteDraft("");
    } catch (err) {
      setNeonParseErr(
        err instanceof Error ? err.message : "Could not parse Neon Pro output."
      );
    }
  }

  function handleImportWhyNeonResult() {
    setWhyNeonErr(null);
    try {
      const parsed = parseNeonWhyCheckPaste(whyNeonPaste);
      setWhyNeonResult(parsed);
      setWhyNeonPaste("");

      const baseAnswer = (dailyLog.whyElaborationNote ?? "")
        .split("\n\n[Neon Pro Why Check")[0]
        .trim();
      const scoreBadge =
        parsed.scoreOutOf5 !== null ? `${parsed.scoreOutOf5}/5` : "Checked";
      const summaryParts = [
        `[Neon Pro Why Check: ${scoreBadge} • ${parsed.verdict}]`,
        parsed.praiseBn ? `ভালো দিক: ${parsed.praiseBn}` : "",
        parsed.upgradeBn ? `উন্নতি: ${parsed.upgradeBn}` : "",
        !parsed.praiseBn && !parsed.upgradeBn && parsed.rawSummary
          ? parsed.rawSummary
          : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const merged = baseAnswer
        ? `${baseAnswer}\n\n${summaryParts}`
        : summaryParts;
      onPatchDailyLog({
        whyElaborationNote: merged.slice(0, 3800),
      });
    } catch (err) {
      setWhyNeonErr(
        err instanceof Error ? err.message : "Could not parse Neon Pro result."
      );
    }
  }

  const mcqScoreSummary = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    for (const q of activeMcqs) {
      const ans = mcqAnswers[q.id];
      if (ans === undefined) continue;
      if (ans === "skip") skipped += 1;
      else if (ans === q.correctIndex) correct += 1;
      else wrong += 1;
    }
    return {
      attempted: correct + wrong,
      correct,
      wrong,
      skipped,
      net: computeBpscMcqNet(correct, wrong),
    };
  }, [activeMcqs, mcqAnswers]);

  async function handleSaveInlineIrac() {
    if (savingIrac) return;
    setSavingIrac(true);
    setIracSavedMsg(null);
    try {
      const res = await fetch("/api/bcs/constitution/written-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: dailyLog.logDate,
          entryKind:
            dailyLog.sessionMode === "day6_synthesis_45m"
              ? "day6_short_note"
              : "irac_20m_essay",
          languageUsed: iracLang,
          promptTitle: iracTitle,
          clusterTheme: iracTitle,
          citedArticles: activeSpec.articleKeys,
          scorePromptAlignment4: iracScores[0],
          scoreBlueInkCitations4: iracScores[1],
          scoreCaseAndLivingLaw4: iracScores[2],
          scoreTableDiagramNeutral4: iracScores[3],
          scorePacing23Min4: iracScores[4],
          durationMins: 23,
          notesOrOutline: iracDraft,
        }),
      });
      if (res.ok) {
        onPatchDailyLog({
          day6Timed20mWrittenDone: true,
          block3Done: true,
        });
        setIracSavedMsg("Saved IRAC-BD answer & /20 rubric!");
        const wsRes = await fetch("/api/bcs/constitution/workspace");
        if (wsRes.ok) onReplaceWorkspace(await wsRes.json());
      }
    } finally {
      setSavingIrac(false);
    }
  }

  // ---------------------------------------------------------------------------
  // RENDER: SHARED BLOCK 01 (FSRS-6 PRECISION STAGE)
  // ---------------------------------------------------------------------------
  const renderFsrsStage = (labelMinutes: string, zeroNewNotice?: string) => (
    <section className="card-featured bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4DF]">
        <div>
          <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
            BLOCK 01 • {labelMinutes} • FSRS-6 (DR {Math.round(data.preset.desiredRetention * 100)}% • LEECH {data.preset.leechThreshold})
          </span>
          <h3 className="text-lg font-extrabold text-[#111111] mt-1.5">
            {isEn
              ? "In-App FSRS-6 Active Retrieval Queue"
              : "দৈনিক FSRS-6 সক্রিয় স্মরণ (Active Retrieval)"}
          </h3>
          {zeroNewNotice && (
            <p className="text-[11px] font-mono font-bold text-[#15803D] mt-0.5">
              {zeroNewNotice}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-2.5 py-1 bg-[#FBFBF8] border border-[#111111] font-mono text-xs font-extrabold">
            {fmtClock(fsrsSecs)}
          </div>
          <button
            type="button"
            onClick={() => setFsrsRunning((r) => !r)}
            className="btn-secondary px-2.5 py-1 text-xs"
          >
            {fsrsRunning ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={!data.canUndoToday || undoBusy}
            className="btn-outline-ink px-2.5 py-1 text-xs disabled:opacity-40"
            title="Undo last review"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
        </div>
      </div>

      {/* Queue Metrics Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono bg-[#FBFBF8] px-3 py-2 border border-[#E4E4DF]">
        <div className="flex flex-wrap gap-3">
          <span>
            Learn:{" "}
            <strong className="text-[#C2410C]">
              {data.stats.queueCounts.learningDue}
            </strong>
          </span>
          <span>
            Review:{" "}
            <strong className="text-[#16A34A]">
              {data.stats.queueCounts.reviewDue}
            </strong>
          </span>
          <span>
            New Cap:{" "}
            <strong className="text-[#1D4ED8]">
              {data.stats.queueCounts.newAvailable}
            </strong>
            <span className="text-[#52525B]">
              /{data.stats.queueCounts.dailyNewCapEffective} left
            </span>
          </span>
          <span>
            Done Today:{" "}
            <strong>{dailyLog.reviewsCompleted}</strong>
          </span>
        </div>
        <span className="text-[11px] text-[#52525B]">
          Unlocked: {data.stats.unlockedCardsCount}/{data.stats.totalSeededCards}
        </span>
      </div>

      {/* Plain Beginner Guide for Block 01 */}
      <div className="p-3 bg-[#F0FDF4] border border-[#86EFAC] text-xs space-y-1 font-bangla">
        <p className="text-[#111111]">
          <strong>কীভাবে ব্যবহার করবেন:</strong> (১) কার্ডের প্রশ্ন পড়ে মনে মনে উত্তর ভাবুন → (২){" "}
          <code>Show Answer</code> চাপুন → (৩) নিচের ৪ বাটনে সৎভাবে চাপ দিন (<code>1 Again</code> = ভুলে গেছি,{" "}
          <code>2 Hard</code> = কষ্টে পেরেছি, <code>3 Good</code> = ঠিক পেরেছি, <code>4 Easy</code> = খুব সহজ)।{" "}
          <span className="text-[#15803D] font-bold">প্রথম দিন ০ কার্ড থাকবে — সরাসরি নিচে Block 02-এ চলে যান!</span>
        </p>
        <p className="text-[#52525B]">
          <strong>How to use:</strong> Read prompt → recall mentally → click{" "}
          <code>Show Answer</code> → grade honestly (1 Forgot / 2 Hard / 3 Good / 4 Easy).
        </p>
      </div>

      {fsrsMsg && (
        <div className="p-2.5 bg-[#FFFDF0] border border-[#CA8A04] text-xs font-bold text-[#854D0E]">
          {fsrsMsg}
        </div>
      )}

      {!topItem ? (
        <div className="p-6 bg-[#ECFDF3] border-2 border-[#16A34A] text-center space-y-2.5">
          {data.stats.unlockedCardsCount === 0 ? (
            <>
              <div className="text-sm font-extrabold text-[#111111]">
                Bismillah! Day 1 Rule: Read &amp; Decode Before Memorizing
              </div>
              <p className="text-xs text-[#52525B] max-w-xl mx-auto">
                0 flashcards are unlocked yet so you never memorize blind. Scroll
                straight to <strong>Block 02 below (18 min)</strong>, read{" "}
                <strong>Unit #{dailyLog.activeUnitNumber}</strong> in Bangla +
                English, and click{" "}
                <strong>&ldquo;Complete Unit &amp; Unlock Cards&rdquo;</strong>{" "}
                to release your first 6 FSRS-6 cards!
              </p>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  All Due Constitution Cards Cleared ({dailyLog.reviewsCompleted}{" "}
                  reviews today)!
                </span>
              </div>
              <p className="text-xs text-[#52525B]">
                Proceed cleanly to Block 02 / Block 03 below. Your memory stays
                at ~{data.stats.averagePredictedRecall || 90}% predicted recall.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 sm:p-5 space-y-4">
          {/* Card Top Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`px-2 py-0.5 border ${
                  STATE_LABEL[topItem.card.state]?.cls ?? ""
                }`}
              >
                {STATE_LABEL[topItem.card.state]?.label ?? "CARD"}
              </span>
              <span className="px-2 py-0.5 bg-[#111111] text-[#FACC15]">
                [{topItem.card.cardTag}]
              </span>
              <span className="px-2 py-0.5 bg-white border border-[#111111]">
                {topItem.card.articleKey.toUpperCase()} • TIER {topItem.card.tier}
              </span>
              {topItem.card.livingLawBadge && (
                <span className="px-2 py-0.5 bg-[#FEF2F2] text-[#B91C1C] border border-[#DC2626]">
                  {topItem.card.livingLawBadge}
                </span>
              )}
              {topItem.card.needsLeechRepair && (
                <span className="px-2 py-0.5 bg-[#FEF9C3] text-[#854D0E] border border-[#CA8A04]">
                  LEECH ({topItem.card.lapses} LAPSES)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[#52525B]">
              <span>
                S:{topItem.card.stability ? `${topItem.card.stability.toFixed(1)}d` : "—"} ·
                D:{topItem.card.difficulty ? topItem.card.difficulty.toFixed(1) : "—"} ·
                R:{Math.round(topItem.card.retrievability * 100)}%
              </span>
              <button
                type="button"
                onClick={() => void handlePeekArticle(topItem.card.articleKey)}
                disabled={peekBusy}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#111111] text-[#111111] hover:bg-[#ECFDF3] cursor-pointer"
              >
                <BookOpen className="w-3 h-3 text-[#16A34A]" />
                <span>Peek Article</span>
              </button>
            </div>
          </div>

          {/* Front Prompt */}
          <div className="bg-white border border-[#111111] p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-base sm:text-lg font-extrabold font-bangla text-[#111111]">
                {topItem.card.frontPromptBn}
              </p>
              <button
                type="button"
                onClick={() => speakEnglish(topItem.card.frontPromptEn)}
                title="Listen English prompt"
                className="p-1.5 border border-[#E4E4DF] hover:border-[#111111] shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#16A34A]" />
              </button>
            </div>
            <p className="text-sm font-semibold text-[#52525B]">
              {topItem.card.frontPromptEn}
            </p>
            {topItem.card.personalMemoryCue && (
              <div className="text-xs font-mono text-[#15803D] bg-[#ECFDF3] px-2.5 py-1 border border-[#16A34A]">
                Your Leech Cue: {topItem.card.personalMemoryCue}
              </div>
            )}
          </div>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="btn-primary w-full py-3 text-sm"
            >
              <span>Show Answer (Space)</span>
            </button>
          ) : (
            <div className="space-y-3">
              {/* Atomic Back Answer */}
              <div className="bg-[#ECFDF3] border-2 border-[#16A34A] p-4 space-y-2">
                <p className="text-base font-extrabold font-bangla text-[#111111]">
                  {topItem.card.backAnswerBn}
                </p>
                <p className="text-sm font-bold text-[#15803D]">
                  {topItem.card.backAnswerEn}
                </p>
                {topItem.card.elaborationWhyHook && (
                  <p className="text-xs text-[#111111] pt-1 border-t border-[#86EFAC]">
                    <strong>Why / Exam Hook:</strong>{" "}
                    {topItem.card.elaborationWhyHook}
                  </p>
                )}
                {topItem.card.trapContrastNote && (
                  <p className="text-xs text-[#9A3412]">
                    <strong>Trap Contrast:</strong>{" "}
                    {topItem.card.trapContrastNote}
                  </p>
                )}
              </div>

              {/* 4 Honest FSRS-6 Grade Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#52525B]">
                <span>
                  Honest FSRS-6: Grade <strong>1 Again</strong> if forgotten —
                  never press Hard when wrong.
                </span>
                <button
                  type="button"
                  onClick={() => setHideIntervals((v) => !v)}
                  className="px-2 py-0.5 border border-[#111111] bg-white text-[#111111] text-[10px] font-bold hover:bg-[#FBFBF8] cursor-pointer"
                >
                  {hideIntervals ? "Show Intervals" : "Hide Intervals"}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    {
                      r: Rating.Again,
                      cls: "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C] hover:bg-[#FEE2E2]",
                      hint: "1 • ভুলে গেছি / Forgot",
                    },
                    {
                      r: Rating.Hard,
                      cls: "bg-[#FFF7ED] border-[#EA580C] text-[#C2410C] hover:bg-[#FFEDD5]",
                      hint: "2 • কষ্টে পেরেছি / Hard (Recalled)",
                    },
                    {
                      r: Rating.Good,
                      cls: "bg-[#ECFDF3] border-[#16A34A] text-[#15803D] hover:bg-[#DCFCE7]",
                      hint: "3 • ঠিক পেরেছি / Good",
                    },
                    {
                      r: Rating.Easy,
                      cls: "bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] hover:bg-[#DBEAFE]",
                      hint: "4 • খুব সহজ / Easy",
                    },
                  ] as const
                ).map((b) => {
                  const pv = topItem.previews[b.r];
                  return (
                    <button
                      key={b.r}
                      type="button"
                      disabled={gradingBusy}
                      onClick={() => void handleGradeCard(b.r)}
                      className={`border-2 p-2.5 text-center transition-colors cursor-pointer disabled:opacity-50 ${b.cls}`}
                    >
                      <div className="text-xs font-extrabold">{pv.label}</div>
                      <div className="text-[11px] font-mono font-bold mt-0.5">
                        {hideIntervals ? "—" : pv.intervalText}
                      </div>
                      <div className="text-[9px] font-mono opacity-80">
                        {b.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Peek Full Article Modal */}
      {peekArticle && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-2 border-[#111111] max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-[#111111] text-white px-4 py-2.5 flex items-center justify-between text-xs font-mono font-bold">
              <span>ARTICLE CONTEXT PEEK • {peekArticle.numberEn}</span>
              <button
                type="button"
                onClick={() => setPeekArticle(null)}
                className="p-1 hover:text-[#FACC15] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <SplitBilingualReader
                article={peekArticle}
                foldMode="split"
                showFoldControls={false}
                isEn={isEn}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );

  // ---------------------------------------------------------------------------
  // RENDER: MODE 1 — ⚡ 12-MIN SURVIVAL FLOOR (MVD)
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "mvd_12m") {
    return (
      <div className="space-y-5">
        <div className="p-4 bg-[#FFFDF0] border-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-mono font-extrabold text-[#B45309]">
              ⚡ 12-MIN SURVIVAL FLOOR (MVD) — ZERO NEW CARDS, ZERO BACKLOG
            </span>
            <p className="text-[#52525B] mt-0.5">
              Low energy, Ramadan, or exam crunch? Clear 10m of due reviews +
              recite 1 Tier-A Article aloud for 2 minutes. FSRS-6 adjusts cleanly!
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer bg-white px-3 py-1.5 border border-[#111111]">
            <input
              type="checkbox"
              checked={dailyLog.mvd10mFsrsDone}
              onChange={() =>
                onPatchDailyLog({ mvd10mFsrsDone: !dailyLog.mvd10mFsrsDone })
              }
              className="accent-[#16A34A]"
            />
            <span>10m Due FSRS Done ✓</span>
          </label>
        </div>

        {renderFsrsStage("10 MIN", "0 New Cards in 12m MVD Mode")}

        <section className="card-crisp bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Step 2 (2 Min): Oral Article Anchor Recital (BN + EN)
            </h3>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.mvd2mOralArticleReciteDone}
                onChange={() =>
                  onPatchDailyLog({
                    mvd2mOralArticleReciteDone:
                      !dailyLog.mvd2mOralArticleReciteDone,
                  })
                }
                className="accent-[#16A34A]"
              />
              <span>Recited 1 Tier-A Article Aloud ✓</span>
            </label>
          </div>
          <p className="text-xs text-[#52525B]">
            Close your eyes and explain today&apos;s anchor (
            <strong>{activeSpec.titleEn}</strong>) aloud in 4 sentences: 2 in
            Bangla, 2 in English.
          </p>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // RENDER: MODE 2 — DAY 7 ZERO-NEW-CARD AUDIT & LEECH SURGERY (45M)
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "day7_audit_45m") {
    return (
      <div className="space-y-6">
        {renderFsrsStage(
          "MIN 00–15",
          "Day 7 Cadence: 0 New Cards · Audit & Repair Only"
        )}

        <div className="p-3 bg-[#FFFBEB] border border-[#D97706] text-xs font-bangla space-y-1">
          <p className="font-bold text-[#92400E]">
            শনিবার (Day 7) ৪৫ মিনিটের সহজ নিয়ম:
          </p>
          <p className="text-[#111111]">
            <strong>(১) Min 00–15:</strong> উপরের বাকি থাকা কার্ডগুলো রিভিশন দিন (নতুন কার্ড ০) →{" "}
            <strong>(২) Min 15–30:</strong> নিচের Leech বক্সে যে কার্ড ৩+ বার ভুল হয়েছে সেটির পাশে ১ লাইনের সহজ সূত্র লিখে{" "}
            <code>Save Cue</code> দিন → <strong>(৩) Min 30–45:</strong> ১৫-MCQ পরীক্ষা দিন (না জানলে <code>Skip</code> চাপুন!)।
          </p>
        </div>

        {/* Block 2: 3-Lapse Leech Surgery Workbench */}
        <section className="card-crisp bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
            <div>
              <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                MIN 15–30 • 3-LAPSE LEECH SURGERY ({leechCards.length} FLAGGED)
              </span>
              <h3 className="text-base font-extrabold text-[#111111] mt-1 flex items-center gap-1.5">
                <Hammer className="w-4 h-4 text-[#EA580C]" />
                <span>Side-by-Side Confusion Repair (Never Auto-Suspended)</span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab("matrices")}
              className="btn-outline-ink px-3 py-1 text-xs"
            >
              Open 7 Matrices →
            </button>
          </div>

          {leechCards.length === 0 ? (
            <div className="p-4 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bold text-[#15803D]">
              ✓ Zero active 3-lapse leeches! Your constitutional recall is crisp.
            </div>
          ) : (
            <div className="space-y-3">
              {leechCards.map((lc) => (
                <div
                  key={lc.id}
                  className="p-3.5 bg-[#FFF7ED] border-2 border-[#EA580C] space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold text-[#9A3412]">
                    <span>
                      [{lc.cardTag}] {lc.articleKey.toUpperCase()} •{" "}
                      {lc.lapses} LAPSES
                    </span>
                    <button
                      type="button"
                      onClick={() => void handlePeekArticle(lc.articleKey)}
                      className="underline cursor-pointer"
                    >
                      Inspect Full Article
                    </button>
                  </div>
                  <div className="font-bold text-[#111111]">
                    {lc.frontPromptBn} ·{" "}
                    <span className="text-[#52525B]">{lc.frontPromptEn}</span>
                  </div>
                  <div className="text-[#15803D] font-semibold">
                    Answer: {lc.backAnswerBn} | {lc.backAnswerEn}
                  </div>
                  {lc.trapContrastNote && (
                    <div className="text-[#9A3412]">
                      Twin Contrast: {lc.trapContrastNote}
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      value={leechCues[lc.id] ?? lc.personalMemoryCue ?? ""}
                      onChange={(e) =>
                        setLeechCues((p) => ({ ...p, [lc.id]: e.target.value }))
                      }
                      placeholder="Write a 1-line contrast peg (e.g. 'Art 52 = Misconduct Impeach vs Art 53 = Medical Board')..."
                      className="input-minimal text-xs py-1.5 flex-1"
                    />
                    <button
                      type="button"
                      disabled={savingLeechId === lc.id}
                      onClick={() => void handleSaveLeechRepair(lc)}
                      className="btn-primary px-4 py-1.5 text-xs shrink-0"
                    >
                      {savingLeechId === lc.id
                        ? "Saving..."
                        : "Save Cue & Clear Leech ✓"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Block 3: 15-MCQ (-0.50) Weekly Mini-Test */}
        {renderMcqDrillSection(
          `MIN 30–45 • TIMED ${activeMcqs.length}-MCQ (-0.50) WEEKLY TEST`,
          true
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // RENDER: MODE 3 — DAY 6 SYNTHESIS / PRODUCTION ESSAY (45M)
  // ---------------------------------------------------------------------------
  if (
    dailyLog.sessionMode === "day6_synthesis_45m" ||
    dailyLog.sessionMode === "production_essay_45m"
  ) {
    const isDay6 = dailyLog.sessionMode === "day6_synthesis_45m";
    return (
      <div className="space-y-6">
        {renderFsrsStage(
          isDay6 ? "MIN 00–12" : "MIN 00–06",
          isDay6
            ? "Day 6 Weekly Synthesis: 0 New Cards"
            : "Production Mode (M7–10): Fast FSRS Maintenance -> 23m IRAC-BD Essay!"
        )}

        <section className="card-crisp bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
            <div>
              <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                {isDay6
                  ? "MIN 12–22 • BLANK-SHEET MATRIX & MIND MAP"
                  : "MIN 06–30 • 23-MIN TIMED 20-MARK IRAC-BD SPRINT"}
              </span>
              <h3 className="text-base font-extrabold text-[#111111] mt-1">
                {iracLang === "bn"
                  ? "Odd Week Medium: বাংলা (Subject Code 005)"
                  : "Even Week Medium: English Essay / Constitutional Analysis"}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <div className="px-2.5 py-1 bg-[#FFFDF0] border border-[#111111] font-mono text-sm font-extrabold">
                {fmtClock(essaySecs)}
              </div>
              <button
                type="button"
                onClick={() => setEssayRunning((r) => !r)}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                {essayRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{essayRunning ? "Pause" : "Start 23m"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEssayRunning(false);
                  setEssaySecs(23 * 60);
                }}
                className="p-1.5 border border-[#111111] bg-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {isDay6 && (
            <div className="p-3 bg-[#ECFDF3] border border-[#16A34A] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                <strong>Step 2 (10m):</strong> Close books and rebuild 1
                Comparison Matrix or Part web on blank A4 paper from memory.
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenTab("matrices")}
                  className="underline font-bold text-[#15803D] cursor-pointer"
                >
                  Open Blank-Cell Matrices
                </button>
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.day6MatrixRebuiltFromMemory}
                    onChange={() =>
                      onPatchDailyLog({
                        day6MatrixRebuiltFromMemory:
                          !dailyLog.day6MatrixRebuiltFromMemory,
                        block2Done: !dailyLog.day6MatrixRebuiltFromMemory,
                      })
                    }
                    className="accent-[#16A34A]"
                  />
                  <span>Matrix Rebuilt ✓</span>
                </label>
              </div>
            </div>
          )}

          {/* Step-by-Step Beginner Guide for This Exact IRAC-BD Screen */}
          <div className="p-3.5 bg-[#F0FDF4] border-2 border-[#16A34A] text-xs font-bangla space-y-1.5">
            <div className="font-mono text-[10px] font-extrabold text-[#15803D] uppercase">
              এই অংশটি কীভাবে ব্যবহার করবেন • HOW TO USE THIS SCREEN (STEP A → E)
            </div>
            <p className="text-[#111111]">
              <strong>ধাপ A (উপরের ড্রপডাউন ও ভাষা বাটন):</strong> বাম দিকের লম্বা বক্স থেকে বিসিএস লিখিত পরীক্ষার ১২টি টপিকের যেকোনো ১টি বেছে নিন। ডানে <code>বাংলা (005)</code> অথবা <code>English</code> বাটনে চাপুন (নিয়ম: বিজোড় সপ্তাহে বাংলা, জোড় সপ্তাহে ইংরেজি)।
            </p>
            <p className="text-[#111111]">
              <strong>ধাপ B (২৩:০০ ঘড়ি):</strong> খাতায় বা নিচের বড় বক্সে লিখতে শুরু করার সময় <code>Start 23m</code> চাপুন (২০ নম্বরের একটি প্রশ্নে পরীক্ষা হলে ২৩ মিনিট পাওয়া যায়)।
            </p>
            <p className="text-[#111111]">
              <strong>ধাপ C (লেখার ৫টি অংশ):</strong> নিচের বড় বক্সে মুখস্থ রচনা নয়, বরং ৫ ধাপে লিখুন: ① ২ লাইনে মূল সমস্যা → ② ৪–৬টি অনুচ্ছেদ নম্বর → ③ ১–২টি মামলা ও ২-কলাম ছক → ④ বাস্তব বাধা/তথ্য → ⑤ ৩ লাইনের নিরপেক্ষ সমাধান।
            </p>
            <p className="text-[#111111]">
              <strong>ধাপ D (নিচের ৫টি সবুজ স্লাইডার — নিজে নম্বর দেওয়া):</strong> লেখা শেষ হলে প্রতিটি সবুজ স্লাইডার <strong>বাম (০ = পারিনি) থেকে ডান (৪ = খুব ভালো হয়েছে)</strong> দিকে টেনে নিজেকে সৎভাবে নম্বর দিন। ৫টি মিলে মোট <strong>২০ নম্বর</strong>। শুরুতে ৮–১২ পেলেও একদমই ভয় পাবেন না!
            </p>
            <p className="text-[#52525B]">
              <strong>How to use in English:</strong> (A) Pick topic in dropdown + BN/EN toggle → (B) Click <code>Start 23m</code> → (C) Draft 5-Part IRAC-BD outline or write on paper → (D) Drag the 5 green sliders (0=Missing to 4=Excellent) to self-score /20 → (E) Click green <code>Save</code>!
            </p>
          </div>

          {/* 5-Part IRAC-BD Guided Form */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 space-y-1">
                <label className="block text-[11px] font-mono font-bold text-[#111111]">
                  STEP A1 • প্রশ্নের টপিক বাছাই করুন / Select Written Topic (1 of 12 Exam Themes):
                </label>
                <select
                  value={iracTitle}
                  onChange={(e) => setIracTitle(e.target.value)}
                  className="input-minimal text-xs font-bold w-full"
                >
                  {WRITTEN_12_THEMES_AND_5_TENSIONS.map((t) => (
                    <option key={t.id} value={t.titleEn}>
                      {t.titleEn} ({t.articles})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-[#111111]">
                  STEP A2 • ভাষা বাছাই / Language:
                </label>
                <div className="flex border-2 border-[#111111] text-xs font-mono font-bold">
                  <button
                    type="button"
                    onClick={() => setIracLang("bn")}
                    className={`flex-1 py-1.5 cursor-pointer ${
                      iracLang === "bn" ? "bg-[#111111] text-white" : "bg-white"
                    }`}
                  >
                    বাংলা (005)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIracLang("en")}
                    className={`flex-1 py-1.5 cursor-pointer ${
                      iracLang === "en" ? "bg-[#111111] text-white" : "bg-white"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Mini 5-Part Cheat Sheet */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5 text-[11px] font-bangla bg-[#FFFDF0] p-2.5 border border-[#CA8A04]">
            <div><strong>① Issue (২ লাইন):</strong> মূল প্রশ্ন লিখুন</div>
            <div><strong>② Rule (অনুচ্ছেদ):</strong> ৪–৬টি অনুচ্ছেদ দিন</div>
            <div><strong>③ Case + ছক:</strong> মামলা ও ছোট টেবিল</div>
            <div><strong>④ বাস্তব বাধা:</strong> ৪৬–৪৮ লক্ষ মামলাজট</div>
            <div><strong>⑤ সমাধান (৩ লাইন):</strong> নিরপেক্ষ উপসংহার</div>
          </div>

          <textarea
            rows={5}
            value={iracDraft}
            onChange={(e) => setIracDraft(e.target.value)}
            placeholder="এখানে আপনার উত্তর বা ৫টি বুলেট পয়েন্ট লিখুন (অথবা কাগজে লিখে নিচে নিজেকে নম্বর দিন)..."
            className="input-minimal text-xs font-bangla"
          />

          {/* 20-Point (5x4) Self-Grading Rubric */}
          <div className="p-3.5 bg-[#FBFBF8] border-2 border-[#111111] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
              <span>STEP D • নিজে নম্বর দিন (০ থেকে ৪ স্লাইডার) / 20-POINT SELF-RUBRIC (TARGET &gt;= 14–15)</span>
              <span className="text-[#16A34A] text-sm">
                {iracScores.reduce((a, b) => a + b, 0)} / 20
              </span>
            </div>
            <p className="text-[11px] text-[#52525B] font-bangla">
              নিজে টানতে হবে না — নিচের নীল <strong>Gemini Neon Pro</strong> বক্সে পেস্ট করলেই এই ৫টি স্লাইডার অটো-সেট হয়ে যাবে! (অফলাইনে থাকলে নিজের হাতে ০ থেকে ৪ টেনে নম্বর দিন: ০ = লিখিনি · ১ = দুর্বল · ২ = চলনসই · ৩ = ভালো · ৪ = চমৎকার)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-[11px] font-bangla">
              {[
                { lbl: "1. মূল প্রসঙ্গ / Prompt Align", hint: "অপ্রাসঙ্গিক ভূমিকা ছাড়া সরাসরি উত্তর?" },
                { lbl: "2. অনুচ্ছেদ / Blue-Ink Arts", hint: "সঠিক অনুচ্ছেদ ও আইনি শব্দ দিয়েছেন?" },
                { lbl: "3. মামলা ও ২০২৬ / Cases & Law", hint: "সুপ্রিম কোর্ট মামলা ও ২০২৬ অবস্থান?" },
                { lbl: "4. ছক ও ভাষা / Table & Tone", hint: "ছোট ছক এঁকে নিরপেক্ষ লিখেছেন?" },
                { lbl: "5. সময় জ্ঞান / 23m Pacing", hint: "২৩ মিনিটের মধ্যে লেখা শেষ হয়েছে?" },
              ].map((item, idx) => (
                <div key={item.lbl} className="bg-white p-2.5 border border-[#111111] space-y-1">
                  <div className="font-bold text-[#111111]">{item.lbl}</div>
                  <div className="text-[10px] text-[#52525B]">{item.hint}</div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    value={iracScores[idx]}
                    onChange={(e) => {
                      const next = [...iracScores];
                      next[idx] = Number(e.target.value);
                      setIracScores(next);
                    }}
                    className="w-full accent-[#16A34A] mt-1 cursor-pointer"
                  />
                  <div className="font-mono font-bold text-right text-[#15803D]">
                    {iracScores[idx]} / 4
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Zero-API Gemini Neon Pro Photo Grading -> Paste-Back Box */}
          <div className="p-3.5 bg-[#EFF6FF] border-2 border-[#2563EB] space-y-2.5 text-xs font-bangla">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8] uppercase">
                  🤖 GEMINI NEON PRO দিয়ে খাতা চেক করান (PHOTO UPLOAD → COPY → PASTE HERE)
                </span>
                <p className="text-[#111111] mt-0.5">
                  <strong>সহজ ৩ ধাপ:</strong> ① খাতায় উত্তর লিখে ছবি তুলুন এবং নিচের{" "}
                  <code>Copy /bcs-const-written-auditor</code> চাপুন → ②{" "}
                  <strong>Gemini Neon Pro</strong>-তে ছবি আপলোড করে পেস্ট করুন → ③ Neon Pro যে উত্তর ও{" "}
                  <code>---AL-MUFLIH-CONST-AUDIT---</code> ব্লক দেবে তা নিচে পেস্ট করলে <strong>৫টি স্লাইডার নিজেই বসে যাবে!</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "writtenAudit",
                    buildConstitutionWrittenAuditPrompt({
                      promptTitle: iracTitle,
                      language: iracLang,
                      draftText: iracDraft,
                    })
                  )
                }
                className="btn-secondary px-3 py-1.5 text-xs shrink-0"
              >
                {copiedKey === "writtenAudit" ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Copy /bcs-const-written-auditor</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                rows={2}
                value={neonPasteDraft}
                onChange={(e) => setNeonPasteDraft(e.target.value)}
                placeholder="Gemini Neon Pro-এর পুরো উত্তর (---AL-MUFLIH-CONST-AUDIT--- সহ) এখানে পেস্ট করুন..."
                className="input-minimal text-xs font-mono flex-1 bg-white"
              />
              <button
                type="button"
                onClick={handleImportNeonGrade}
                className="btn-primary px-4 py-2 text-xs shrink-0 self-start sm:self-stretch"
              >
                Auto-Fill 5 Sliders ✓
              </button>
            </div>

            {neonParseMsg && (
              <p className="text-xs font-bold text-[#15803D]">{neonParseMsg}</p>
            )}
            {neonParseErr && (
              <p className="text-xs font-bold text-[#B91C1C]">{neonParseErr}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={savingIrac}
              onClick={() => void handleSaveInlineIrac()}
              className="btn-primary px-5 py-2 text-xs"
            >
              {savingIrac ? "Saving..." : "Save IRAC-BD Answer & Score ✓"}
            </button>
          </div>
          <p className="text-[11px] text-[#52525B] font-bangla">
            <strong>টিপস:</strong> Neon Pro দিয়ে অটো-স্কোর আনুন অথবা স্লাইডার নিজে টেনে ডানের সবুজ{" "}
            <code>Save IRAC-BD Answer &amp; Score ✓</code> চাপুন।
          </p>
          {iracSavedMsg && (
            <div className="text-xs font-bold text-[#15803D]">
              {iracSavedMsg}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // RENDER: MODE 4 — 🎯 PRELIM SPRINT OVERRIDE (45M)
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "prelim_sprint_45m") {
    return (
      <div className="space-y-6">
        {renderFsrsStage(
          "MIN 00–06",
          "🎯 Prelim Sprint Override: Keep daily FSRS streak unbroken (0 new) -> 39m -0.50 MCQs"
        )}
        {renderMcqDrillSection(
          "MIN 06–45 • TIMED -0.50 ANALYTICAL PRELIM SPRINT (15 MCQS)",
          true
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // HELPER: INTERACTIVE -0.50 MCQ DRILL SECTION
  // ---------------------------------------------------------------------------
  function renderMcqDrillSection(badgeTitle: string, isLarge: boolean) {
    return (
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div>
            <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
              {badgeTitle}
            </span>
            <h3 className="text-base font-extrabold text-[#111111] mt-1">
              {isEn
                ? "BPSC -0.50 Negative-Marking Micro-Drill (Practice Strategic Skip!)"
                : "নেগেটিভ মার্কিং (-০.৫০) সহ বিসিএস MCQ অনুশীলন (অনিশ্চিত হলে Skip করুন!)"}
            </h3>
            <p className="text-[11px] font-bangla font-semibold text-[#15803D] mt-0.5">
              {dailyLog.sessionMode === "prelim_sprint_45m"
                ? "🎯 পূর্ণ সিলেবাস প্রিলি মক স্প্রিন্ট (Full-Syllabus Prelim Sprint)"
                : dailyLog.sessionMode === "day7_audit_45m"
                  ? activeMcqs.length < 15
                    ? `✓ এখন পর্যন্ত আপনার পড়া ইউনিট থেকেই ${activeMcqs.length}টি রিভিশন MCQ তৈরি হয়েছে (না পড়া কোনো অনুচ্ছেদ নেই — সপ্তাহে আরও ইউনিট পড়লে শনিবার পূর্ণ ১৫টি প্রশ্ন হবে!)`
                    : "✓ আপনি এখন পর্যন্ত যেসব ইউনিট পড়েছেন শুধু সেখান থেকেই ১৫টি রিভিশন MCQ তৈরি হয়েছে!"
                  : `✓ ১০০% আজকের Unit #${activeSpec.unitNumber} ও আগের পড়া পাঠ থেকে তৈরি (আজ না পড়া কোনো অধ্যায় থেকে প্রশ্ন নেই!)`}
            </p>
          </div>
          <div className="px-3 py-1 bg-[#ECFDF3] border border-[#16A34A] font-mono text-xs font-extrabold text-[#15803D]">
            NET: {mcqScoreSummary.net} / {activeMcqs.length} ({mcqScoreSummary.correct}✓ ·{" "}
            {mcqScoreSummary.wrong}✕ · {mcqScoreSummary.skipped} Skip)
          </div>
        </div>

        <div className="space-y-3">
          {activeMcqs.map((q, idx) => {
            const chosen = mcqAnswers[q.id];
            const answered = chosen !== undefined;
            return (
              <div
                key={q.id}
                className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="font-bold text-[#111111]">
                    <span className="font-mono text-[#16A34A] mr-1.5">
                      Q{idx + 1}.
                    </span>
                    {isEn ? q.questionEn : q.questionBn}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMcqAnswers((p) => ({ ...p, [q.id]: "skip" }))
                    }
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold border shrink-0 cursor-pointer ${
                      chosen === "skip"
                        ? "bg-[#111111] text-[#FACC15] border-[#111111]"
                        : "bg-white border-[#111111] hover:bg-[#FFFDF0]"
                    }`}
                  >
                    Skip (0.00 EV)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt, oIdx) => {
                    const isCorrect = oIdx === q.correctIndex;
                    const isSelected = chosen === oIdx;
                    let cls =
                      "bg-white border-[#E4E4DF] hover:border-[#111111]";
                    if (answered) {
                      if (isCorrect) {
                        cls = "bg-[#ECFDF3] border-[#16A34A] font-bold text-[#15803D]";
                      } else if (isSelected && !isCorrect) {
                        cls = "bg-[#FEF2F2] border-[#DC2626] font-bold text-[#B91C1C]";
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() =>
                          setMcqAnswers((p) => ({ ...p, [q.id]: oIdx }))
                        }
                        className={`text-left px-3 py-1.5 border text-xs cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span className="font-mono font-bold mr-1.5">
                          {String.fromCharCode(65 + oIdx)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="p-2 bg-white border border-[#E4E4DF] text-[11px] space-y-0.5">
                    <div className="text-[#111111]">
                      <strong>Explanation:</strong>{" "}
                      {isEn ? q.explanationEn : q.explanationBn}
                    </div>
                    {q.trapWarning && (
                      <div className="text-[#B45309] font-semibold">
                        ⚠ Trap: {q.trapWarning}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onPatchDailyLog({
                mcqAttempted: mcqScoreSummary.attempted,
                mcqCorrect: mcqScoreSummary.correct,
                mcqWrong: mcqScoreSummary.wrong,
                mcqNetScore: mcqScoreSummary.net,
                ...(isLarge
                  ? { day7MiniTest15Net: mcqScoreSummary.net }
                  : {}),
                block3Done: true,
              });
            }}
            className="btn-primary px-4 py-2 text-xs"
          >
            <span>
              Save Score ({mcqScoreSummary.net}/{activeMcqs.length}) &amp; Mark Block 3 Done ✓
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMcqAnswers({})}
            className="btn-outline-ink px-3 py-1.5 text-xs"
          >
            Reset Quiz
          </button>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // RENDER: MODE 5 — REGULAR 45M BUILD MODE (DAYS 1–5)
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* BLOCK 1: MIN 00-15 FSRS-6 */}
      {renderFsrsStage("MIN 00–15")}

      {/* BLOCK 2: MIN 15-33 PARALLEL BILINGUAL DECODE & FOLD */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E4DF]">
          <div>
            <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
              BLOCK 02 • MIN 15–33 (18 MIN) • PARALLEL BILINGUAL DECODE
            </span>
            <h3 className="text-lg font-extrabold text-[#111111] mt-1.5">
              Unit #{activeSpec.unitNumber}/150: {activeSpec.titleEn}
            </h3>
            <p className="text-xs font-bold font-bangla text-[#52525B]">
              {activeSpec.titleBn} · Week {activeSpec.weekNumber}/30 · Phase{" "}
              {activeSpec.phaseNumber}
            </p>
          </div>

          {/* Unit Navigator */}
          <div className="space-y-1">
            <span className="block text-[10px] font-mono font-bold text-[#52525B]">
              পাঠ পরিবর্তন করুন / SELECT UNIT (Day 1 = Unit 001):
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={dailyLog.activeUnitNumber <= 1 || loadingUnit}
                onClick={() =>
                  void handleSwitchUnit(dailyLog.activeUnitNumber - 1)
                }
                className="p-1.5 border border-[#111111] bg-white hover:bg-[#F4F4F0] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                value={dailyLog.activeUnitNumber}
                onChange={(e) => void handleSwitchUnit(Number(e.target.value))}
                className="input-minimal text-xs font-mono font-bold py-1 w-40"
              >
                {Array.from({ length: 150 }, (_, i) => i + 1).map((u) => (
                  <option key={u} value={u}>
                    Unit {String(u).padStart(3, "0")}{" "}
                    {unitProgressMap[u]?.cardsUnlocked ? "✓" : ""}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={dailyLog.activeUnitNumber >= 150 || loadingUnit}
                onClick={() =>
                  void handleSwitchUnit(dailyLog.activeUnitNumber + 1)
                }
                className="p-1.5 border border-[#111111] bg-white hover:bg-[#F4F4F0] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Step-by-Step 18m Mini-Flowchart for Block 02 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-bangla bg-[#F0FDF4] p-2.5 border border-[#86EFAC]">
          <div><strong>① Min 15–17:</strong> নিচের হলুদ বক্সে সহজ সারমর্ম পড়ুন</div>
          <div><strong>② Min 17–25:</strong> বাংলা ↔ ইংরেজি পড়ুন (সবুজ শব্দে ক্লিক করুন)</div>
          <div><strong>③ Min 25–30:</strong> <code>Fold EN / BN</code> চেপে না দেখে বলুন</div>
          <div><strong>④ Min 30–33:</strong> খাতায় ১ লাইন লিখে <code>Unlock</code> চাপুন!</div>
        </div>

        {/* Beginner Plain Briefing */}
        <div className="p-3.5 bg-[#FFFDF0] border border-[#111111] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="font-mono text-[10px] font-extrabold text-[#B45309]">
              ১ম ধাপ (২ মি) — শূন্য থেকে সহজ বাংলায় বুঝুন:
            </span>
            <p className="font-bangla text-[#111111] mt-1 font-medium">
              {activeSpec.beginnerBriefBn}
            </p>
          </div>
          <div>
            <span className="font-mono text-[10px] font-extrabold text-[#111111]">
              STEP 1 (2M) — BIG PICTURE FIRST:
            </span>
            <p className="text-[#111111] mt-1">{activeSpec.beginnerBriefEn}</p>
          </div>
        </div>

        {loadingUnit ? (
          <div className="py-12 flex justify-center">
            <AlMuflihSpinner label="Loading bilingual articles..." />
          </div>
        ) : (
          <div className="space-y-4">
            {unitArticles.map((art) => (
              <SplitBilingualReader
                key={art.articleKey}
                article={art}
                foldMode={foldMode}
                onChangeFoldMode={setFoldMode}
                onInspectShadhuTerm={() =>
                  onPatchDailyLog({
                    shadhuTermsChecked: dailyLog.shadhuTermsChecked + 1,
                  })
                }
                isEn={isEn}
              />
            ))}
          </div>
        )}

        {/* Physical Margin Khata + Gemini Decoder Prompt + Unlock CTA */}
        <div className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.handwrittenMarginLineDone}
                onChange={() =>
                  onPatchDailyLog({
                    handwrittenMarginLineDone:
                      !dailyLog.handwrittenMarginLineDone,
                  })
                }
                className="accent-[#16A34A]"
              />
              <span>
                Wrote 1-line Bangla/English summary in my physical Khata (Min
                30–33)
              </span>
            </label>

            {unitArticles[0] && (
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "decoder",
                    buildConstitutionDecodePrompt({
                      unitNumber: activeSpec.unitNumber,
                      titleEn: activeSpec.titleEn,
                      articleNumbers: unitArticles
                        .map((a) => a.numberEn)
                        .join(", "),
                      printedSnippetEn: unitArticles[0].printedTextEn,
                      printedSnippetBn: unitArticles[0].printedTextBn,
                    })
                  )
                }
                className="btn-outline-ink px-3 py-1 text-[11px]"
              >
                {copiedKey === "decoder" ? (
                  <Check className="w-3 h-3 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>Copy /bcs-const-decoder (Optional)</span>
              </button>
            )}
          </div>

          <input
            value={khataNoteDraft}
            onChange={(e) => setKhataNoteDraft(e.target.value)}
            placeholder="Optional personal margin note / mnemonic peg for this Unit (saved to Red-Pen Notebook export)..."
            className="input-minimal text-xs font-bangla"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={unlockBusy}
              onClick={() => void handleUnlockUnit()}
              className="btn-primary px-5 py-2.5 text-xs sm:text-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {unlockBusy
                  ? "Unlocking..."
                  : isUnitAlreadyUnlocked
                  ? `Re-Save Unit #${activeSpec.unitNumber} (Cards Unlocked ✓)`
                  : `Complete Unit #${activeSpec.unitNumber} & Unlock Its FSRS-6 Cards`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {isUnitAlreadyUnlocked && activeSpec.unitNumber < 150 && (
              <button
                type="button"
                onClick={() => void handleSwitchUnit(activeSpec.unitNumber + 1)}
                className="btn-secondary px-4 py-2 text-xs"
              >
                <span>Load Next Unit (#{activeSpec.unitNumber + 1}) →</span>
              </button>
            )}
          </div>

          {unlockNotice && (
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bold text-[#15803D]">
              {unlockNotice}
            </div>
          )}
        </div>
      </section>

      {/* BLOCK 3: MIN 33-45 ELABORATION, MINIMAL-PAIR TRAP & -0.50 MCQ */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div>
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
              BLOCK 03 • MIN 33–45 (12 MIN) • ELABORATION &amp; CONFUSION TRAP
            </span>
            <h3 className="text-base font-extrabold text-[#111111] mt-1">
              Elaborative &ldquo;Why?&rdquo; + Minimal-Pair Trap + 5-MCQ Drill
            </h3>
          </div>
          {dailyLog.block3Done && (
            <span className="text-xs font-mono font-bold text-[#16A34A]">
              ✓ BLOCK 3 COMPLETE
            </span>
          )}
        </div>

        <div className="p-3 bg-[#F0FDF4] border border-[#86EFAC] text-xs font-bangla text-[#111111]">
          <strong>শেষ ১২ মিনিটের ব্যবহার:</strong> (১) লাল বক্সের <strong>ফাঁদ/পার্থক্য</strong> পড়ুন → (২) <strong>&ldquo;কেন?&rdquo;</strong> প্রশ্নের উত্তর ১ লাইনে লিখুন (বাংলা বা ইংরেজি চলবে) → (৩) নিচের ৫টি MCQ-তে না জানলে <code>Skip (0.00 EV)</code> চাপুন কারণ ভুল করলে <code>-0.50</code> কাটা যায়!
        </div>

        {/* Minimal-Pair Confusion Trap Box */}
        <div className="p-3.5 bg-[#FEF2F2] border border-[#DC2626] text-xs space-y-1">
          <div className="font-mono text-[10px] font-extrabold text-[#B91C1C] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            MINIMAL-PAIR EXAM TRAP: {activeSpec.confusionPairTitle}
          </div>
          <p className="text-[#111111] font-semibold">
            {activeSpec.confusionPairContrast}
          </p>
        </div>

        {/* Elaborative Interrogation Prompt */}
        <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2.5 text-xs">
          <div className="space-y-0.5">
            <div className="font-bold text-[#111111]">
              <Flame className="w-3.5 h-3.5 inline text-[#EA580C] mr-1" />
              {isEn ? activeSpec.whyQuestionEn : activeSpec.whyQuestionBn}
            </div>
            <p className="text-[11px] font-bangla text-[#52525B]">
              {isEn ? activeSpec.whyQuestionBn : activeSpec.whyQuestionEn}
            </p>
          </div>

          <textarea
            rows={2}
            value={dailyLog.whyElaborationNote ?? ""}
            onChange={(e) =>
              onPatchDailyLog({ whyElaborationNote: e.target.value })
            }
            placeholder="এখানে ১–২ লাইনে নিজের উত্তর লিখুন (বাংলা বা ইংরেজি চলবে) — অথবা খাতায় লিখে Gemini Neon Pro-তে ছবি আপলোড করে নিচে পেস্ট করুন..."
            className="input-minimal text-xs font-bangla bg-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowWhyModel((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#16A34A] underline cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>
                {showWhyModel ? "Hide Model Reasoning" : "Compare Model Reasoning"}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                void copyText(
                  "whyCheck",
                  buildConstitutionWhyCheckPrompt({
                    unitNumber: activeSpec.unitNumber,
                    unitTitleEn: activeSpec.titleEn,
                    questionEn: activeSpec.whyQuestionEn,
                    questionBn: activeSpec.whyQuestionBn,
                    modelAnswer: activeSpec.whyModelAnswer,
                    userAnswer: (dailyLog.whyElaborationNote ?? "")
                      .split("\n\n[Neon Pro Why Check")[0]
                      .trim(),
                  })
                )
              }
              className="btn-secondary px-3 py-1 text-[11px]"
            >
              {copiedKey === "whyCheck" ? (
                <Check className="w-3 h-3 text-[#16A34A]" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>Copy Prompt for Gemini Neon Pro</span>
            </button>
          </div>

          {showWhyModel && (
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-[#111111]">
              <strong>Model Reasoning:</strong> {activeSpec.whyModelAnswer}
            </div>
          )}

          {/* Zero-API Gemini Neon Pro Paste-Back Box for "Why?" */}
          <div className="p-3 bg-[#EFF6FF] border border-[#2563EB] space-y-2 text-xs font-bangla">
            <div className="font-mono text-[10px] font-extrabold text-[#1D4ED8] uppercase">
              🤖 GEMINI NEON PRO দিয়ে উত্তর চেক করান (TYPED OR PHOTO → COPY → PASTE RESULT)
            </div>
            <p className="text-[11px] text-[#111111]">
              ① উপরের <code>Copy Prompt for Gemini Neon Pro</code> চাপুন → ②{" "}
              <strong>Gemini Neon Pro</strong>-তে (চাইলে খাতার ছবিসহ) পেস্ট করুন → ③ Neon Pro-এর পুরো উত্তর নিচে পেস্ট করে{" "}
              <code>Save Neon Pro Result ✓</code> চাপুন!
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                rows={2}
                value={whyNeonPaste}
                onChange={(e) => setWhyNeonPaste(e.target.value)}
                placeholder="Gemini Neon Pro-এর উত্তর (---AL-MUFLIH-WHY-CHECK--- সহ বা সাধারণ উত্তর) এখানে পেস্ট করুন..."
                className="input-minimal text-xs font-mono flex-1 bg-white"
              />
              <button
                type="button"
                onClick={handleImportWhyNeonResult}
                className="btn-primary px-4 py-2 text-xs shrink-0 self-start sm:self-stretch"
              >
                Save Neon Pro Result ✓
              </button>
            </div>

            {whyNeonErr && (
              <p className="text-[11px] font-bold text-[#B91C1C]">{whyNeonErr}</p>
            )}

            {whyNeonResult && (
              <div className="p-2.5 bg-white border border-[#16A34A] space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-extrabold text-[#15803D]">
                  <span>
                    ✓ SAVED TO LOG:{" "}
                    {whyNeonResult.scoreOutOf5 !== null
                      ? `${whyNeonResult.scoreOutOf5} / 5`
                      : "Checked"}{" "}
                    • {whyNeonResult.verdict}
                  </span>
                  <span className="text-[10px] text-[#52525B]">
                    ({whyNeonResult.parseSource})
                  </span>
                </div>
                {whyNeonResult.praiseBn && (
                  <p className="text-[#111111]">
                    <strong>ভালো দিক:</strong> {whyNeonResult.praiseBn}
                  </p>
                )}
                {whyNeonResult.upgradeBn && (
                  <p className="text-[#B45309]">
                    <strong>উন্নতি করুন:</strong> {whyNeonResult.upgradeBn}
                  </p>
                )}
                {whyNeonResult.modelOneLiner && (
                  <p className="text-[#15803D]">
                    <strong>আদর্শ ১ লাইন:</strong> {whyNeonResult.modelOneLiner}
                  </p>
                )}
                {!whyNeonResult.praiseBn &&
                  !whyNeonResult.upgradeBn &&
                  whyNeonResult.rawSummary && (
                    <p className="text-[#111111] whitespace-pre-line">
                      {whyNeonResult.rawSummary}
                    </p>
                  )}
              </div>
            )}
          </div>
        </div>

        {/* 5-MCQ (-0.50) Micro-Drill */}
        {renderMcqDrillSection("MIN 39–45 • 5-MCQ (-0.50) MICRO-DRILL", false)}
      </section>
    </div>
  );
}
