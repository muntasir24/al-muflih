"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Flag,
  GitBranch,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  MISTAKE_REASON_OPTIONS,
  OPTION_KEYS,
  formatOptionLabel,
  toBanglaDigits,
  type ExamAttemptDTO,
  type ExamMode,
  type ExamTreeNodeDTO,
  type GeminiModelId,
  type McqExplanationDTO,
  type MistakeReason,
  type OptionKey,
  type SyllabusMcqDTO,
} from "@/lib/exams/types";
import { ExamTreePicker } from "./ExamTreePicker";
import { McqExplanationCard } from "./McqExplanationCard";

interface TakeExamTabProps {
  nodes: ExamTreeNodeDTO[];
  mcqs: SyllabusMcqDTO[];
  attempts: ExamAttemptDTO[];
  todayLogical: string;
  explainModel: GeminiModelId;
  drillTarget: {
    nodeId: string | null;
    mode: "mistakes" | "smart_mix" | "all";
    mcqIds?: string[];
    label?: string;
    nonce: number;
  } | null;
  onRefresh: () => Promise<void>;
  onOpenMistakeBox: () => void;
}

const DHAKA_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
});

function getDhakaDateFromIso(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return DHAKA_DATE_FMT.format(d);
}

function shiftLogicalDate(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Daily Retention Mix (50% Due Mistakes / 30% Older Scanned Chapters >=3d / 20% Recent New Pages).
 */
function buildRetentionMixPool(
  allMcqs: SyllabusMcqDTO[],
  todayLogical: string,
  targetCount: number
): SyllabusMcqDTO[] {
  if (allMcqs.length === 0) return [];
  const cutoffOld = shiftLogicalDate(todayLogical, -3);
  const nowMs = Date.now();

  const bucketMistakes = [...allMcqs]
    .filter((m) => m.mistakeWeight > 0)
    .sort((a, b) => {
      const aDue = a.nextReviewAt ? Date.parse(a.nextReviewAt) <= nowMs : true;
      const bDue = b.nextReviewAt ? Date.parse(b.nextReviewAt) <= nowMs : true;
      if (aDue !== bDue) return aDue ? -1 : 1;
      return b.mistakeWeight - a.mistakeWeight;
    });

  const used = new Set<string>();
  const picked: SyllabusMcqDTO[] = [];

  const takeFrom = (list: SyllabusMcqDTO[], quota: number) => {
    let taken = 0;
    for (const m of list) {
      if (taken >= quota || picked.length >= targetCount) break;
      if (used.has(m.id)) continue;
      used.add(m.id);
      picked.push(m);
      taken += 1;
    }
  };

  takeFrom(bucketMistakes, Math.ceil(targetCount * 0.5));

  const bucketOlder = shuffleArray(
    allMcqs.filter((m) => {
      if (used.has(m.id)) return false;
      const dt = getDhakaDateFromIso(m.createdAt);
      return dt !== "" && dt <= cutoffOld;
    })
  );
  takeFrom(bucketOlder, Math.ceil(targetCount * 0.3));

  const bucketRecent = shuffleArray(allMcqs.filter((m) => !used.has(m.id)));
  takeFrom(bucketRecent, targetCount - picked.length);

  return shuffleArray(picked);
}

interface ActiveQuestion {
  mcq: SyllabusMcqDTO;
  optionOrder: OptionKey[];
}

interface GradedItem {
  mcqId: string;
  selectedOption: OptionKey | null;
  correctOption: OptionKey;
  isCorrect: boolean;
  newWeight: number;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildInitialDrillQuestions(
  drillTarget: TakeExamTabProps["drillTarget"],
  mcqs: SyllabusMcqDTO[]
): ActiveQuestion[] {
  if (!drillTarget?.mcqIds || drillTarget.mcqIds.length === 0) return [];
  const idSet = new Set(drillTarget.mcqIds);
  return mcqs
    .filter((m) => idSet.has(m.id))
    .sort((a, b) => b.mistakeWeight - a.mistakeWeight)
    .map((mcq) => ({
      mcq,
      optionOrder: [...OPTION_KEYS],
    }));
}

export function TakeExamTab({
  nodes,
  mcqs,
  attempts,
  todayLogical,
  explainModel,
  drillTarget,
  onRefresh,
  onOpenMistakeBox,
}: TakeExamTabProps) {
  const [initialDrillQuestions] = useState<ActiveQuestion[]>(() =>
    buildInitialDrillQuestions(drillTarget, mcqs)
  );

  // Exam setup state
  const [scopeNodeId, setScopeNodeId] = useState<string | null>(
    () => drillTarget?.nodeId ?? null
  );
  const [mode, setMode] = useState<ExamMode>(
    () => drillTarget?.mode ?? "smart_mix"
  );
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [marksPerQuestion, setMarksPerQuestion] = useState<number>(1);
  const [negativeMark, setNegativeMark] = useState<number>(0.5);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number>(36);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);
  const [autoExplainWrong, setAutoExplainWrong] = useState<boolean>(true);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // Per-run effective parameters (so 1-click presets apply immediately without stale closures)
  const [runMarksPerQuestion, setRunMarksPerQuestion] = useState<number>(1);
  const [runNegativeMark, setRunNegativeMark] = useState<number>(0.5);
  const [runSecondsPerQuestion, setRunSecondsPerQuestion] = useState<number>(36);
  const [runScopeLabel, setRunScopeLabel] = useState<string | null>(
    () => drillTarget?.label ?? null
  );
  const [runMode, setRunMode] = useState<ExamMode>(
    () => drillTarget?.mode ?? "smart_mix"
  );

  // Active exam state
  const [stage, setStage] = useState<"setup" | "running" | "review">(() =>
    initialDrillQuestions.length > 0 ? "running" : "setup"
  );
  const [activeQuestions, setActiveQuestions] = useState<ActiveQuestion[]>(
    () => initialDrillQuestions
  );
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
  const [guessedIds, setGuessedIds] = useState<Set<string>>(new Set());
  const startedAtMsRef = useRef<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Review state
  const [gradedItems, setGradedItems] = useState<GradedItem[]>([]);
  const [lastScore, setLastScore] = useState<{
    score: number;
    maxScore: number;
    correct: number;
    wrong: number;
    skipped: number;
  } | null>(null);
  const [explanations, setExplanations] = useState<
    Record<string, McqExplanationDTO>
  >({});
  const [explainingIds, setExplainingIds] = useState<Set<string>>(new Set());
  const [taggedReasons, setTaggedReasons] = useState<
    Record<string, MistakeReason>
  >({});
  const [rescuedGuessIds, setRescuedGuessIds] = useState<Set<string>>(new Set());
  const [parallelBusyIds, setParallelBusyIds] = useState<Set<string>>(new Set());
  const [parallelAddedMap, setParallelAddedMap] = useState<Record<string, number>>(
    {}
  );
  const [batchExpandingWrong, setBatchExpandingWrong] = useState(false);
  const [batchExpandProgress, setBatchExpandProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  // Descendant node lookup for syllabus scope filtering
  const descendantIdsByNode = useMemo(() => {
    const children = new Map<string, string[]>();
    for (const n of nodes) {
      if (n.parentId) {
        const list = children.get(n.parentId) ?? [];
        list.push(n.id);
        children.set(n.parentId, list);
      }
    }
    const collect = (id: string): Set<string> => {
      const set = new Set<string>([id]);
      const stack = [id];
      while (stack.length > 0) {
        const cur = stack.pop()!;
        for (const c of children.get(cur) ?? []) {
          if (!set.has(c)) {
            set.add(c);
            stack.push(c);
          }
        }
      }
      return set;
    };
    const map = new Map<string, Set<string>>();
    for (const n of nodes) {
      map.set(n.id, collect(n.id));
    }
    return map;
  }, [nodes]);

  const scopedPool = useMemo(() => {
    const allowedNodes = scopeNodeId
      ? descendantIdsByNode.get(scopeNodeId) ?? new Set([scopeNodeId])
      : null;
    return mcqs.filter((m) => {
      if (allowedNodes && !allowedNodes.has(m.nodeId)) return false;
      if (mode === "mistakes") return m.mistakeWeight > 0;
      return true;
    });
  }, [mcqs, scopeNodeId, mode, descendantIdsByNode]);

  const todaysMcqs = useMemo(
    () => mcqs.filter((m) => getDhakaDateFromIso(m.createdAt) === todayLogical),
    [mcqs, todayLogical]
  );

  const departmentalRootId = useMemo(
    () =>
      nodes.find((n) => n.depth === 0 && n.subjectCode === "departmental")?.id ??
      null,
    [nodes]
  );

  const launchExamWithPool = useCallback(
    (
      pool: SyllabusMcqDTO[],
      countOverride?: number,
      opts?: {
        negativeOverride?: number;
        marksOverride?: number;
        timerOverride?: number;
        labelOverride?: string | null;
        modeOverride?: ExamMode;
        preserveOrder?: boolean;
      }
    ) => {
      if (pool.length === 0) {
        setErrorMsg("No MCQs match this topic/mode. Upload pages or pick All Topics.");
        return;
      }
      setErrorMsg(null);

      const effMode = opts?.modeOverride ?? mode;
      const effMarks = opts?.marksOverride ?? marksPerQuestion;
      const effNeg = opts?.negativeOverride ?? negativeMark;
      const effSecPerQ = opts?.timerOverride ?? secondsPerQuestion;
      const effTarget = Math.min(countOverride ?? questionCount, pool.length);

      let ordered = [...pool];
      if (!opts?.preserveOrder) {
        if (effMode === "smart_mix") {
          ordered.sort((a, b) => b.mistakeWeight - a.mistakeWeight);
          const mistakesPart = ordered.filter((m) => m.mistakeWeight > 0);
          const freshPart = shuffleArray(ordered.filter((m) => m.mistakeWeight === 0));
          ordered = [...mistakesPart, ...freshPart].slice(0, effTarget);
          if (shuffleQuestions) ordered = shuffleArray(ordered);
        } else {
          if (shuffleQuestions) ordered = shuffleArray(ordered);
          ordered = ordered.slice(0, effTarget);
        }
      } else {
        ordered = ordered.slice(0, effTarget);
      }

      const built: ActiveQuestion[] = ordered.map((mcq) => ({
        mcq,
        optionOrder: shuffleOptions ? shuffleArray(OPTION_KEYS) : [...OPTION_KEYS],
      }));

      setRunMarksPerQuestion(effMarks);
      setRunNegativeMark(effNeg);
      setRunSecondsPerQuestion(effSecPerQ);
      setRunScopeLabel(opts?.labelOverride ?? null);
      setRunMode(effMode);

      setActiveQuestions(built);
      setAnswers({});
      setFlaggedIds(new Set());
      setGuessedIds(new Set());
      setRescuedGuessIds(new Set());
      setParallelAddedMap({});
      setGradedItems([]);
      setLastScore(null);
      startedAtMsRef.current = Date.now();
      setRemainingSeconds(effSecPerQ > 0 ? built.length * effSecPerQ : 0);
      setStage("running");
    },
    [
      mode,
      marksPerQuestion,
      negativeMark,
      questionCount,
      shuffleQuestions,
      shuffleOptions,
      secondsPerQuestion,
    ]
  );

  // Record start timestamp when mounted directly into a running drill
  useEffect(() => {
    if (stage === "running" && startedAtMsRef.current === 0) {
      startedAtMsRef.current = Date.now();
    }
  }, [stage]);

  const explainSingleMcq = useCallback(
    async (mcqId: string) => {
      setExplainingIds((prev) => new Set(prev).add(mcqId));
      try {
        const res = await fetch(`/api/exams/mcqs/${mcqId}/explain`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: explainModel }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          explanation?: McqExplanationDTO;
        };
        if (res.ok && data.ok && data.explanation) {
          setExplanations((prev) => ({
            ...prev,
            [mcqId]: data.explanation!,
          }));
        }
      } finally {
        setExplainingIds((prev) => {
          const next = new Set(prev);
          next.delete(mcqId);
          return next;
        });
      }
    },
    [explainModel]
  );

  const handleSubmitExam = useCallback(async () => {
    if (submitting || activeQuestions.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const startMs = startedAtMsRef.current || Date.now();
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startMs) / 1000)
      );
      const scopeLabel =
        runScopeLabel ||
        (scopeNodeId
          ? nodes.find((n) => n.id === scopeNodeId)?.title ?? "Selected Topic"
          : "All Syllabus Topics");

      const res = await fetch("/api/exams/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: scopeNodeId,
          scopeLabel,
          mode: runMode,
          marksPerQuestion: runMarksPerQuestion,
          negativeMark: runNegativeMark,
          durationSeconds,
          answers: activeQuestions.map((q) => ({
            mcqId: q.mcq.id,
            selectedOption: answers[q.mcq.id] ?? null,
            guessed: guessedIds.has(q.mcq.id),
          })),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        attempt?: {
          score: number;
          maxScore: number;
          correctCount: number;
          wrongCount: number;
          skippedCount: number;
        };
        gradedItems?: GradedItem[];
      };

      if (!res.ok || !data.ok || !data.attempt) {
        throw new Error(data.error ?? "Failed to submit exam.");
      }

      const graded = data.gradedItems ?? [];
      setGradedItems(graded);
      setLastScore({
        score: data.attempt.score,
        maxScore: data.attempt.maxScore,
        correct: data.attempt.correctCount,
        wrong: data.attempt.wrongCount,
        skipped: data.attempt.skippedCount,
      });

      // Seed existing cached explanations
      const cached: Record<string, McqExplanationDTO> = {};
      for (const q of activeQuestions) {
        if (q.mcq.explanation) cached[q.mcq.id] = q.mcq.explanation;
      }
      setExplanations(cached);
      setStage("review");
      await onRefresh();

      // Auto-Explain Wrong Answers sequentially with Free-tier pacing
      if (autoExplainWrong) {
        const wrongToExplain = graded
          .filter((g) => !g.isCorrect && g.selectedOption !== null && !cached[g.mcqId])
          .slice(0, 6);
        void (async () => {
          for (let i = 0; i < wrongToExplain.length; i++) {
            await explainSingleMcq(wrongToExplain[i].mcqId);
            if (i + 1 < wrongToExplain.length) {
              await new Promise((r) => setTimeout(r, 1200));
            }
          }
        })();
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to grade exam.");
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    activeQuestions,
    runScopeLabel,
    scopeNodeId,
    nodes,
    runMode,
    runMarksPerQuestion,
    runNegativeMark,
    answers,
    guessedIds,
    onRefresh,
    autoExplainWrong,
    explainSingleMcq,
  ]);

  const handleSubmitExamRef = useRef(handleSubmitExam);
  useEffect(() => {
    handleSubmitExamRef.current = handleSubmitExam;
  }, [handleSubmitExam]);

  // Countdown timer when speed timer is enabled (single interval for the whole run)
  useEffect(() => {
    if (stage !== "running" || runSecondsPerQuestion <= 0) return;
    const id = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          queueMicrotask(() => {
            void handleSubmitExamRef.current();
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [stage, runSecondsPerQuestion]);

  const handleTagReason = async (mcqId: string, reason: MistakeReason) => {
    setTaggedReasons((prev) => ({ ...prev, [mcqId]: reason }));
    await fetch(`/api/exams/mcqs/${mcqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mistakeReason: reason }),
    });
    await onRefresh();
  };

  const handleRescueLuckyGuess = async (mcqId: string) => {
    const res = await fetch(`/api/exams/mcqs/${mcqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sendToMistakeVault: true,
        mistakeReason: "confused_options",
      }),
    });
    if (res.ok) {
      setRescuedGuessIds((prev) => new Set(prev).add(mcqId));
      await onRefresh();
    }
  };

  const handleExpandParallelSingle = async (mcqId: string) => {
    setParallelBusyIds((prev) => new Set(prev).add(mcqId));
    try {
      const res = await fetch(`/api/exams/mcqs/${mcqId}/parallel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: explainModel }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        insertedParallelCount?: number;
        coreExplanation?: McqExplanationDTO;
        error?: string;
      };
      if (res.ok && data.ok) {
        setParallelAddedMap((prev) => ({
          ...prev,
          [mcqId]: data.insertedParallelCount ?? 0,
        }));
        if (data.coreExplanation) {
          setExplanations((prev) => ({
            ...prev,
            [mcqId]: data.coreExplanation!,
          }));
        }
        await onRefresh();
      } else {
        setErrorMsg(data.error ?? "Could not generate Parallel Universe MCQs.");
      }
    } finally {
      setParallelBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(mcqId);
        return next;
      });
    }
  };

  const handleBatchExpandWrong = async (wrongMcqs: SyllabusMcqDTO[]) => {
    const targets = wrongMcqs
      .filter((m) => parallelAddedMap[m.id] === undefined)
      .slice(0, 5);
    if (targets.length === 0 || batchExpandingWrong) return;
    setBatchExpandingWrong(true);
    setBatchExpandProgress({ done: 0, total: targets.length });
    try {
      for (let i = 0; i < targets.length; i++) {
        await handleExpandParallelSingle(targets[i].id);
        setBatchExpandProgress({ done: i + 1, total: targets.length });
        if (i + 1 < targets.length) {
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
    } finally {
      setBatchExpandingWrong(false);
      setBatchExpandProgress(null);
    }
  };

  const guessStats = useMemo(() => {
    if (guessedIds.size === 0) return null;
    let right = 0;
    let wrong = 0;
    for (const id of guessedIds) {
      const g = gradedItems.find((item) => item.mcqId === id);
      if (!g || g.selectedOption === null) continue;
      if (g.isCorrect) right += 1;
      else wrong += 1;
    }
    const netImpact =
      Math.round(
        (right * runMarksPerQuestion - wrong * runNegativeMark) * 100
      ) / 100;
    return { right, wrong, netImpact };
  }, [guessedIds, gradedItems, runMarksPerQuestion, runNegativeMark]);

  // ===================== STAGE 1: SETUP =====================
  if (stage === "setup") {
    return (
      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <div>
          <ExamTreePicker
            nodes={nodes}
            selectedNodeId={scopeNodeId}
            onSelect={setScopeNodeId}
            allowAllOption
          />
        </div>

        <div className="space-y-4">
          {/* 1-Click Smart Exam Presets Bar */}
          <section className="rounded-xl border-2 border-[#1E296B] bg-[#FAF9F5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1E296B]">
                1-Click Exam Presets (BCS Preli &amp; MSc CSE)
              </span>
              <span className="font-mono text-[10px] text-[#555555]">
                Tap Today&apos;s Pages or Retention Mix to start immediately
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={todaysMcqs.length === 0}
                onClick={() =>
                  launchExamWithPool(todaysMcqs, todaysMcqs.length, {
                    marksOverride: 1,
                    negativeOverride: 0.5,
                    timerOverride: 0,
                    labelOverride: "Today's Scanned Pages",
                    modeOverride: "all",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#16A34A] bg-[#16A34A] px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-[#15803D] disabled:opacity-40"
              >
                <Play className="h-3 w-3" />
                Today&apos;s Pages ({todaysMcqs.length})
              </button>

              <button
                type="button"
                disabled={mcqs.length === 0}
                onClick={() => {
                  const mix = buildRetentionMixPool(mcqs, todayLogical, 20);
                  launchExamWithPool(mix, mix.length, {
                    marksOverride: 1,
                    negativeOverride: 0.5,
                    timerOverride: 36,
                    labelOverride: "Daily Retention Mix (50/30/20)",
                    modeOverride: "smart_mix",
                    preserveOrder: true,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E296B] bg-[#1E296B] px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-[#172054] disabled:opacity-40"
              >
                <Sparkles className="h-3 w-3 text-[#FACC15]" />
                Daily Retention Mix ★
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("uttoron_daily");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(20);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.5);
                  setSecondsPerQuestion(36);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "uttoron_daily"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                Uttoron Daily (20Q · 12m · -0.50)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("uttoron_weekly");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(50);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.5);
                  setSecondsPerQuestion(30);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "uttoron_weekly"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                Uttoron Weekly (50Q · 25m · -0.50)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("uttoron_monthly");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(100);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.5);
                  setSecondsPerQuestion(36);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "uttoron_monthly"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                Uttoron Monthly (100Q · 60m · -0.50)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("bcs");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(25);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.5);
                  setSecondsPerQuestion(36);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "bcs"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                BCS Preli (-0.50 • 36s)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("bcs_full");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(200);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.5);
                  setSecondsPerQuestion(36);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "bcs_full"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                BCS Full 200Q (120m · -0.50)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("psc_non_cadre");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(100);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.5);
                  setSecondsPerQuestion(36);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "psc_non_cadre"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                PSC Non-Cadre (100Q · 60m · -0.50)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("bank_ad");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(100);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.25);
                  setSecondsPerQuestion(36);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "bank_ad"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                Bank AD (100Q · 60m · -0.25)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("primary_dpe");
                  setScopeNodeId(null);
                  setMode("smart_mix");
                  setQuestionCount(90);
                  setMarksPerQuestion(1);
                  setNegativeMark(0.25);
                  setSecondsPerQuestion(60);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "primary_dpe"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                Primary DPE (90Q · 90m · -0.25)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId("msc");
                  setScopeNodeId(departmentalRootId);
                  setMode("all");
                  setQuestionCount(20);
                  setMarksPerQuestion(1);
                  setNegativeMark(0);
                  setSecondsPerQuestion(60);
                }}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                  activePresetId === "msc"
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#111111] bg-white text-[#111111] hover:bg-[#FEF9C3]"
                }`}
              >
                MSc CSE (0 Neg • 60s)
              </button>
            </div>
          </section>

          <section className="border-2 border-[#111111] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111] pb-3">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
                  Configure Mock Exam
                </h2>
                <p className="font-mono text-[11px] text-[#555555]">
                  {scopedPool.length} matching MCQ{scopedPool.length === 1 ? "" : "s"} available • Feeds Study Heatmap
                </p>
              </div>
              <span className="border border-[#111111] bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#14532D]">
                OMR + Keyboard Ready
              </span>
            </div>

            {/* Mode Selector */}
            <div className="mt-4">
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#555555]">
                Question Selection Mode
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "smart_mix", label: "Smart Weighted Mix" },
                    { id: "all", label: "All MCQs" },
                    { id: "mistakes", label: "Mistakes Only" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`border px-2.5 py-2 text-xs font-bold ${
                      mode === m.id
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111] hover:border-[#111111]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Numeric Controls */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-[#555555]">
                  Questions
                </label>
                <div className="mt-1 flex gap-1">
                  {[5, 10, 20].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setQuestionCount(n)}
                      className={`flex-1 border py-1.5 font-mono text-xs font-bold ${
                        questionCount === n
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#D4D4CE] bg-white text-[#111111]"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={questionCount}
                    onChange={(e) =>
                      setQuestionCount(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-14 border border-[#111111] bg-white px-1.5 py-1 text-center font-mono text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-[#555555]">
                  Marks / Question
                </label>
                <select
                  value={marksPerQuestion}
                  onChange={(e) => setMarksPerQuestion(Number(e.target.value))}
                  className="mt-1 w-full border border-[#111111] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                >
                  <option value={1}>1.0 mark</option>
                  <option value={2}>2.0 marks</option>
                  <option value={0.5}>0.5 mark</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-[#555555]">
                  Negative Mark
                </label>
                <select
                  value={negativeMark}
                  onChange={(e) => setNegativeMark(Number(e.target.value))}
                  className="mt-1 w-full border border-[#111111] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                >
                  <option value={0}>0 (None)</option>
                  <option value={0.25}>-0.25</option>
                  <option value={0.5}>-0.50 (BCS)</option>
                  <option value={1}>-1.00</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-[#555555]">
                  Speed Timer
                </label>
                <select
                  value={secondsPerQuestion}
                  onChange={(e) => setSecondsPerQuestion(Number(e.target.value))}
                  className="mt-1 w-full border border-[#111111] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                >
                  <option value={0}>Untimed</option>
                  <option value={30}>30s / Q</option>
                  <option value={36}>36s / Q (BCS)</option>
                  <option value={40}>40s / Q</option>
                  <option value={45}>45s / Q</option>
                  <option value={60}>60s / Q</option>
                </select>
              </div>
            </div>

            {/* Toggles */}
            <div className="mt-4 flex flex-wrap gap-3 border-t border-[#ECECE6] pt-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111111]">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="h-4 w-4 accent-[#111111]"
                />
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle Questions
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111111]">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="h-4 w-4 accent-[#111111]"
                />
                Shuffle Options (ক-ঘ / A-D Sync)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111111]">
                <input
                  type="checkbox"
                  checked={autoExplainWrong}
                  onChange={(e) => setAutoExplainWrong(e.target.checked)}
                  className="h-4 w-4 accent-[#111111]"
                />
                <Sparkles className="h-3.5 w-3.5 text-[#16A34A]" />
                Auto-Explain Wrong Answers
              </label>
            </div>

            {errorMsg && (
              <div className="mt-3 border border-[#DC2626] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={() => launchExamWithPool(scopedPool)}
              disabled={scopedPool.length === 0}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 border-2 border-[#111111] bg-[#16A34A] py-3 text-sm font-bold text-white hover:bg-[#15803D] disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Start Exam ({Math.min(questionCount, scopedPool.length)} Questions)
            </button>
          </section>

          {/* Recent Exam Attempts History */}
          {attempts.length > 0 && (
            <section className="border-2 border-[#111111] bg-white p-4">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                Recent Exam History
              </h3>
              <div className="mt-2.5 divide-y divide-[#ECECE6]">
                {attempts.slice(0, 6).map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#111111]">
                        {a.scopeLabel}
                      </span>
                      <span className="ml-2 font-mono text-[10px] text-[#666666]">
                        {a.attemptDate} • {a.correctCount}✓ {a.wrongCount}✗{" "}
                        {a.skippedCount}–
                      </span>
                    </div>
                    <span className="border border-[#111111] bg-[#FBFBF8] px-2 py-0.5 font-mono text-xs font-bold">
                      {a.score} / {a.maxScore}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // ===================== STAGE 2: SINGLE-PAGE REAL BCS PAPER SHEET + OMR =====================
  if (stage === "running") {
    const answeredCount = Object.keys(answers).length;
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    const totalPossibleMarks =
      Math.round(activeQuestions.length * runMarksPerQuestion * 100) / 100;
    const isMostlyBangla =
      activeQuestions.filter((q) => q.mcq.language === "bn").length >=
      Math.ceil(activeQuestions.length / 2);
    const paperScopeTitle =
      runScopeLabel ||
      (scopeNodeId
        ? nodes.find((n) => n.id === scopeNodeId)?.title ?? "Selected Topic"
        : "All Syllabus Topics");
    const totalTimeMinutes =
      runSecondsPerQuestion > 0
        ? Math.max(
            1,
            Math.round((activeQuestions.length * runSecondsPerQuestion) / 60)
          )
        : null;

    return (
      <div className="space-y-4 pb-20 md:pb-8">
        {/* Sticky Live Exam Bar */}
        <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-[#111111] bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold text-[#111111]">
            <span className="rounded border border-[#111111] bg-[#FACC15] px-2 py-0.5 text-[10px] font-extrabold uppercase">
              BCS OMR Sheet
            </span>
            <span>
              Answered {answeredCount}/{activeQuestions.length}
            </span>
            {flaggedIds.size > 0 && (
              <span className="text-[#B45309]">• {flaggedIds.size} Flagged</span>
            )}
            {guessedIds.size > 0 && (
              <span className="text-[#6D28D9]">• {guessedIds.size} Guessed</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {runSecondsPerQuestion > 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-xs font-bold ${
                  remainingSeconds <= 30
                    ? "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
                    : "border-[#111111] bg-[#FBFBF8] text-[#111111]"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
              </span>
            )}
            <button
              type="button"
              onClick={handleSubmitExam}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded border border-[#111111] bg-[#16A34A] px-3.5 py-1.5 font-mono text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit OMR Sheet
            </button>
          </div>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[1fr_250px]">
          {/* Authentic Printed BCS Preliminary Question Paper Sheet */}
          <div className="overflow-hidden rounded-sm border-2 border-[#111111] bg-[#FFFEFA] shadow-sm">
            {/* Official BPSC Header Block */}
            <header className="border-b-4 border-double border-[#111111] bg-[#FAF9F2] px-4 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold text-[#111111]">
                <span className="border-2 border-[#111111] bg-white px-2.5 py-0.5">
                  {isMostlyBangla ? "সেট কোড: ক (SET A)" : "SET CODE: A"}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    {isMostlyBangla
                      ? `পূর্ণমান: ${toBanglaDigits(totalPossibleMarks)}`
                      : `Full Marks: ${totalPossibleMarks}`}
                  </span>
                  <span>•</span>
                  <span>
                    {totalTimeMinutes
                      ? isMostlyBangla
                        ? `সময়: ${toBanglaDigits(totalTimeMinutes)} মিনিট`
                        : `Time: ${totalTimeMinutes} min`
                      : isMostlyBangla
                        ? "সময়: উন্মুক্ত"
                        : "Time: Untimed"}
                  </span>
                </div>
              </div>

              <div className="mt-3 text-center">
                <h2 className="font-bangla text-lg font-extrabold tracking-wide text-[#111111] sm:text-xl">
                  বাংলাদেশ সরকারি কর্ম কমিশন
                </h2>
                <div className="mt-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#3F3F46]">
                  BCS PRELIMINARY QUESTION PAPER — MCQ TEST
                </div>
                <div className="mt-1.5 inline-block rounded border border-[#111111]/30 bg-white px-3 py-0.5 font-mono text-[11px] font-semibold text-[#1E296B]">
                  {paperScopeTitle} ({activeQuestions.length} Questions)
                </div>
              </div>

              <div className="mt-3 border-t border-[#111111]/40 pt-2 text-center font-bangla text-[11.5px] font-medium text-[#3F3F46]">
                নির্দেশনা: প্রতিটি সঠিক উত্তরের জন্য +{runMarksPerQuestion} এবং ভুল উত্তরের জন্য{" "}
                {runNegativeMark > 0 ? `-${runNegativeMark}` : "০"} নম্বর কাটা যাবে। সঠিক বৃত্তটি ক্লিক করে কালো করুন (পুনরায় ক্লিক করলে মুছে যাবে)।
              </div>
            </header>

            {/* 2-Column Printed Booklet Body (1-Col on Mobile, 2-Col on Desktop) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 lg:[&>*:nth-child(odd)]:border-r lg:[&>*:nth-child(odd)]:border-[#D6D4C8]">
              {activeQuestions.map((q, idx) => {
                const selectedOpt = answers[q.mcq.id] ?? null;
                const isFlagged = flaggedIds.has(q.mcq.id);
                const isGuessed = guessedIds.has(q.mcq.id);
                const isBn = q.mcq.language === "bn";
                const qNumLabel = isBn
                  ? `${toBanglaDigits(idx + 1)}।`
                  : `${idx + 1}.`;

                return (
                  <article
                    key={q.mcq.id}
                    id={`bcs-q-${idx}`}
                    className={`scroll-mt-24 border-b border-[#E5E3D8] p-4 sm:p-5 transition-colors ${
                      isFlagged
                        ? "bg-[#FEFCE8]/70"
                        : selectedOpt
                          ? "bg-[#FAF9F3]/60"
                          : "bg-[#FFFEFA]"
                    }`}
                  >
                    {/* Question Header Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                        <span className="text-xs font-extrabold text-[#1E296B]">
                          {qNumLabel}
                        </span>
                        {q.mcq.sourceType === "ai_generated" && (
                          <span className="border border-[#111111]/40 bg-[#FEF9C3] px-1.5 py-0.5 font-bold text-[#92400E]">
                            AI-GEN
                          </span>
                        )}
                        {q.mcq.examTag && (
                          <span className="border border-[#B45309]/40 bg-[#FFFBEB] px-1.5 py-0.5 font-bold text-[#9A3412] font-bangla">
                            {q.mcq.examTag}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setGuessedIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(q.mcq.id)) next.delete(q.mcq.id);
                              else next.add(q.mcq.id);
                              return next;
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                            isGuessed
                              ? "border-[#6D28D9] bg-[#EDE9FE] text-[#5B21B6]"
                              : "border-[#D4D4CE] bg-white text-[#666666] hover:border-[#6D28D9]"
                          }`}
                        >
                          <HelpCircle className="h-3 w-3" />
                          Guess
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFlaggedIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(q.mcq.id)) next.delete(q.mcq.id);
                              else next.add(q.mcq.id);
                              return next;
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                            isFlagged
                              ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                              : "border-[#D4D4CE] bg-white text-[#666666] hover:border-[#111111]"
                          }`}
                        >
                          <Flag className="h-3 w-3" />
                          Flag
                        </button>
                      </div>
                    </div>

                    {/* Question Stem */}
                    <p
                      className={`mt-2 text-[14.5px] sm:text-[15.5px] font-bold leading-relaxed text-[#111111] ${
                        isBn ? "font-bangla" : ""
                      }`}
                    >
                      {q.mcq.questionText}
                    </p>

                    {/* 4 Circular OMR Ink-Fill Options */}
                    <div
                      className={`mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 ${
                        isBn ? "font-bangla" : ""
                      }`}
                    >
                      {q.optionOrder.map((origKey, displayIdx) => {
                        const displayKey = OPTION_KEYS[displayIdx];
                        const isSelected = selectedOpt === origKey;
                        return (
                          <button
                            key={origKey}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => {
                                const next = { ...prev };
                                if (next[q.mcq.id] === origKey) {
                                  delete next[q.mcq.id];
                                } else {
                                  next[q.mcq.id] = origKey;
                                }
                                return next;
                              })
                            }
                            className={`flex items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left text-[13px] sm:text-[13.5px] leading-snug transition cursor-pointer ${
                              isSelected
                                ? "border-[#111111] bg-[#F3F2EA] font-bold text-[#111111]"
                                : "border-[#E5E3D8] bg-white text-[#1F2937] hover:border-[#111111]/60 hover:bg-[#FAF9F2]"
                            }`}
                          >
                            <span
                              className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] font-mono text-[10px] font-bold transition ${
                                isSelected
                                  ? "border-[#111111] bg-[#111111] text-white ring-2 ring-[#111111]/20"
                                  : "border-[#111111] bg-white text-[#111111]"
                              }`}
                            >
                              {formatOptionLabel(displayKey, q.mcq.language)}
                            </span>
                            <span className="leading-snug">{q.mcq.options[origKey]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Paper Sheet Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F2] px-4 py-4 sm:px-6">
              <div className="font-mono text-xs font-semibold text-[#555555]">
                Answered {answeredCount} of {activeQuestions.length} • Unanswered{" "}
                {activeQuestions.length - answeredCount}
              </div>
              <button
                type="button"
                onClick={handleSubmitExam}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded border-2 border-[#111111] bg-[#16A34A] px-5 py-2.5 font-mono text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit OMR Sheet &amp; Grade Exam
              </button>
            </footer>
          </div>

          {/* Sticky OMR Jump Palette Sidebar */}
          <aside className="rounded-lg border-2 border-[#111111] bg-white p-4 lg:sticky lg:top-20">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
              OMR Jump Sheet
            </h3>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {activeQuestions.map((q, idx) => {
                const isAns = Boolean(answers[q.mcq.id]);
                const isFlag = flaggedIds.has(q.mcq.id);
                const isGuess = guessedIds.has(q.mcq.id);
                let cls = "border-[#D4D4CE] bg-white text-[#111111]";
                if (isFlag) cls = "border-[#111111] bg-[#FACC15] text-[#111111]";
                else if (isGuess) cls = "border-[#6D28D9] bg-[#EDE9FE] text-[#5B21B6]";
                else if (isAns) cls = "border-[#111111] bg-[#111111] text-white";
                return (
                  <button
                    key={q.mcq.id}
                    type="button"
                    onClick={() =>
                      document
                        .getElementById(`bcs-q-${idx}`)
                        ?.scrollIntoView({ behavior: "smooth", block: "center" })
                    }
                    className={`rounded border py-1.5 font-mono text-xs font-bold ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-[#ECECE6] pt-3 font-mono text-[10px] text-[#555555]">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border border-[#111111] bg-[#111111]" />
                Filled / Answered ({answeredCount})
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border border-[#6D28D9] bg-[#EDE9FE]" />
                50/50 Guesses ({guessedIds.size})
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border border-[#111111] bg-[#FACC15]" />
                Flagged ({flaggedIds.size})
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border border-[#D4D4CE] bg-white" />
                Unanswered ({activeQuestions.length - answeredCount})
              </div>
            </div>
            <button
              type="button"
              onClick={handleSubmitExam}
              disabled={submitting}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded border border-[#111111] bg-[#16A34A] py-2 font-mono text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit OMR Sheet
            </button>
          </aside>
        </div>

        {/* Sticky Mobile Bottom Bar */}
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-2 border-t-2 border-[#111111] bg-white px-3 py-2 md:hidden">
          <div className="font-mono text-xs font-bold text-[#111111]">
            {answeredCount}/{activeQuestions.length} Filled
            {runSecondsPerQuestion > 0
              ? ` • ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
              : ""}
          </div>
          <button
            type="button"
            onClick={handleSubmitExam}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded border border-[#111111] bg-[#16A34A] px-4 py-2 font-mono text-xs font-bold text-white disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Submit OMR Sheet
          </button>
        </div>
      </div>
    );
  }

  // ===================== STAGE 3: REVIEW + 1-TAP ROOT CAUSE TAG =====================
  const gradedMap = new Map(gradedItems.map((g) => [g.mcqId, g]));
  const wrongPool = activeQuestions
    .filter((q) => {
      const g = gradedMap.get(q.mcq.id);
      return g && !g.isCorrect;
    })
    .map((q) => q.mcq);

  return (
    <div className="space-y-4">
      {lastScore && (
        <section className="border-2 border-[#111111] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase text-[#16A34A]">
                Exam Graded • Synced to Study Heatmap &amp; Spaced Repetition
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-[#111111]">
                {lastScore.score} / {lastScore.maxScore}{" "}
                <span className="text-sm font-normal text-[#555555]">
                  ({lastScore.correct} Correct • {lastScore.wrong} Wrong •{" "}
                  {lastScore.skipped} Skipped)
                </span>
              </div>
              {guessStats && (guessStats.right > 0 || guessStats.wrong > 0) && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-[#6D28D9] bg-[#EDE9FE] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#5B21B6]">
                  <HelpCircle className="h-3.5 w-3.5" />
                  50/50 Guesses: {guessStats.right}✓ / {guessStats.wrong}✗ • Net{" "}
                  {guessStats.netImpact >= 0 ? "+" : ""}
                  {guessStats.netImpact} marks
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {wrongPool.length > 0 && (
                <button
                  type="button"
                  disabled={batchExpandingWrong}
                  onClick={() => handleBatchExpandWrong(wrongPool)}
                  className="inline-flex items-center gap-1.5 border border-[#1E296B] bg-[#1E296B] px-3 py-2 font-mono text-xs font-bold text-white hover:bg-[#172054] disabled:opacity-60"
                >
                  {batchExpandingWrong ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FACC15]" />
                  ) : (
                    <GitBranch className="h-3.5 w-3.5 text-[#FACC15]" />
                  )}
                  {batchExpandingWrong && batchExpandProgress
                    ? `Expanding ${batchExpandProgress.done}/${batchExpandProgress.total}...`
                    : `Expand Wrong → প্যারালাল (${Math.min(wrongPool.length, 5)})`}
                </button>
              )}
              {wrongPool.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    launchExamWithPool(wrongPool, wrongPool.length, {
                      labelOverride: "Re-Test Wrong Questions",
                    })
                  }
                  className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#FACC15] px-3 py-2 font-mono text-xs font-bold text-[#111111]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Re-Test {wrongPool.length} Wrong Only
                </button>
              )}
              <button
                type="button"
                onClick={onOpenMistakeBox}
                className="border border-[#111111] bg-[#111111] px-3 py-2 font-mono text-xs font-bold text-white"
              >
                Open Mistake Vault
              </button>
              <button
                type="button"
                onClick={() => setStage("setup")}
                className="border border-[#111111] bg-white px-3 py-2 font-mono text-xs font-bold text-[#111111]"
              >
                New Exam
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="space-y-3">
        {activeQuestions.map((q, idx) => {
          const g = gradedMap.get(q.mcq.id);
          const isCorrect = g?.isCorrect ?? false;
          const isSkipped = g?.selectedOption === null;
          const exp = explanations[q.mcq.id] ?? q.mcq.explanation;
          const isExplaining = explainingIds.has(q.mcq.id);
          const activeReason = taggedReasons[q.mcq.id] ?? q.mcq.mistakeReason;

          return (
            <div
              key={q.mcq.id}
              className={`border-2 bg-white p-4 ${
                isCorrect
                  ? "border-[#16A34A]"
                  : isSkipped
                    ? "border-[#D4D4CE]"
                    : "border-[#DC2626]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold">
                  {isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#DC2626]" />
                  )}
                  <span>Q{idx + 1}</span>
                  {!isCorrect && !isSkipped && (
                    <span className="border border-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] text-[#991B1B]">
                      Mistake Weight +{g?.newWeight ?? 3} • Review in 1d
                    </span>
                  )}
                  {isCorrect && guessedIds.has(q.mcq.id) && (
                    <span className="border border-[#6D28D9] bg-[#EDE9FE] px-1.5 py-0.5 text-[10px] text-[#5B21B6]">
                      Lucky Guess
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {isCorrect && guessedIds.has(q.mcq.id) && (
                    <button
                      type="button"
                      disabled={rescuedGuessIds.has(q.mcq.id)}
                      onClick={() => handleRescueLuckyGuess(q.mcq.id)}
                      className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] font-bold ${
                        rescuedGuessIds.has(q.mcq.id)
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                          : "border-[#6D28D9] bg-[#EDE9FE] text-[#5B21B6] hover:bg-[#DDD6FE]"
                      }`}
                    >
                      <ShieldAlert className="h-3 w-3" />
                      {rescuedGuessIds.has(q.mcq.id)
                        ? "Saved to Vault ✓"
                        : "Send to Mistake Vault"}
                    </button>
                  )}

                  {!isCorrect && (
                    <button
                      type="button"
                      disabled={
                        parallelBusyIds.has(q.mcq.id) ||
                        parallelAddedMap[q.mcq.id] !== undefined
                      }
                      onClick={() => handleExpandParallelSingle(q.mcq.id)}
                      className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] font-bold ${
                        parallelAddedMap[q.mcq.id] !== undefined
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                          : "border-[#1E296B] bg-[#1E296B] text-white hover:bg-[#172054]"
                      } disabled:opacity-60`}
                    >
                      {parallelBusyIds.has(q.mcq.id) ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <GitBranch className="h-3 w-3 text-[#FACC15]" />
                      )}
                      {parallelAddedMap[q.mcq.id] !== undefined
                        ? `✓ +${parallelAddedMap[q.mcq.id]} প্যারালাল`
                        : "+ প্যারালাল (৩–৫টি)"}
                    </button>
                  )}

                  {!exp && (
                    <button
                      type="button"
                      disabled={isExplaining}
                      onClick={() => explainSingleMcq(q.mcq.id)}
                      className="inline-flex items-center gap-1 border border-[#111111] bg-[#FEF9C3] px-2.5 py-1 font-mono text-[11px] font-bold text-[#111111]"
                    >
                      {isExplaining ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      Explain with Web Search
                    </button>
                  )}
                </div>
              </div>

              <p
                className={`mt-2 text-sm font-bold text-[#111111] ${
                  q.mcq.language === "bn" ? "font-bangla" : ""
                }`}
              >
                {q.mcq.questionText}
              </p>

              <div
                className={`mt-2.5 grid gap-1.5 sm:grid-cols-2 ${
                  q.mcq.language === "bn" ? "font-bangla" : ""
                }`}
              >
                {OPTION_KEYS.map((k) => {
                  const isRight = q.mcq.correctOption === k;
                  const isPicked = g?.selectedOption === k;
                  let cls = "border-[#E5E5E0] bg-[#FBFBF8] text-[#111111]";
                  if (isRight) cls = "border-[#16A34A] bg-[#DCFCE7] font-bold text-[#14532D]";
                  else if (isPicked) cls = "border-[#DC2626] bg-[#FEF2F2] font-bold text-[#991B1B]";
                  return (
                    <div
                      key={k}
                      className={`flex items-start gap-2 border px-2.5 py-1.5 text-xs ${cls}`}
                    >
                      <span className="border border-current px-1.5 font-mono text-[10px] font-bold">
                        {formatOptionLabel(k, q.mcq.language)}
                      </span>
                      <span>
                        {q.mcq.options[k]}
                        {isRight ? " ✓" : isPicked ? " (Your pick)" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* 1-Tap Mistake Root-Cause Tagging on Wrong Answers */}
              {!isCorrect && !isSkipped && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#ECECE6] pt-2.5">
                  <span className="font-mono text-[10px] font-bold uppercase text-[#555555]">
                    Why missed:
                  </span>
                  {MISTAKE_REASON_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleTagReason(q.mcq.id, opt.value)}
                      className={`border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        activeReason === opt.value
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#D4D4CE] bg-white text-[#111111] hover:border-[#111111]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {exp && (
                <div className="mt-3">
                  <McqExplanationCard
                    explanation={exp}
                    correctOption={q.mcq.correctOption}
                    options={q.mcq.options}
                    language={q.mcq.language}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
