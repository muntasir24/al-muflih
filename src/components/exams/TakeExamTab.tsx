"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Keyboard,
  Loader2,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  MISTAKE_REASON_OPTIONS,
  OPTION_KEYS,
  formatOptionLabel,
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
  explainModel: GeminiModelId;
  drillTarget: {
    nodeId: string | null;
    mode: "mistakes" | "smart_mix" | "all";
    mcqIds?: string[];
    nonce: number;
  } | null;
  onRefresh: () => Promise<void>;
  onOpenMistakeBox: () => void;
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
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [marksPerQuestion, setMarksPerQuestion] = useState<number>(1);
  const [negativeMark, setNegativeMark] = useState<number>(0.25);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number>(0);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);
  const [autoExplainWrong, setAutoExplainWrong] = useState<boolean>(true);

  // Active exam state
  const [stage, setStage] = useState<"setup" | "running" | "review">(() =>
    initialDrillQuestions.length > 0 ? "running" : "setup"
  );
  const [activeQuestions, setActiveQuestions] = useState<ActiveQuestion[]>(
    () => initialDrillQuestions
  );
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());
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

  const launchExamWithPool = useCallback(
    (pool: SyllabusMcqDTO[], countOverride?: number) => {
      if (pool.length === 0) {
        setErrorMsg("No MCQs match this topic/mode. Upload pages or pick All Topics.");
        return;
      }
      setErrorMsg(null);

      let ordered = [...pool];
      if (mode === "smart_mix") {
        // Prioritize highest mistakeWeight first, then shuffle within tiers
        ordered.sort((a, b) => b.mistakeWeight - a.mistakeWeight);
        const target = Math.min(countOverride ?? questionCount, ordered.length);
        const mistakesPart = ordered.filter((m) => m.mistakeWeight > 0);
        const freshPart = shuffleArray(ordered.filter((m) => m.mistakeWeight === 0));
        ordered = [...mistakesPart, ...freshPart].slice(0, target);
        if (shuffleQuestions) ordered = shuffleArray(ordered);
      } else {
        if (shuffleQuestions) ordered = shuffleArray(ordered);
        ordered = ordered.slice(0, Math.min(countOverride ?? questionCount, ordered.length));
      }

      const built: ActiveQuestion[] = ordered.map((mcq) => ({
        mcq,
        optionOrder: shuffleOptions ? shuffleArray(OPTION_KEYS) : [...OPTION_KEYS],
      }));

      setActiveQuestions(built);
      setCurrentIdx(0);
      setAnswers({});
      setFlaggedIds(new Set());
      setGradedItems([]);
      setLastScore(null);
      startedAtMsRef.current = Date.now();
      setRemainingSeconds(
        secondsPerQuestion > 0 ? built.length * secondsPerQuestion : 0
      );
      setStage("running");
    },
    [mode, questionCount, shuffleQuestions, shuffleOptions, secondsPerQuestion]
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
      const scopeLabel = scopeNodeId
        ? nodes.find((n) => n.id === scopeNodeId)?.title ?? "Selected Topic"
        : "All Syllabus Topics";

      const res = await fetch("/api/exams/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: scopeNodeId,
          scopeLabel,
          mode,
          marksPerQuestion,
          negativeMark,
          durationSeconds,
          answers: activeQuestions.map((q) => ({
            mcqId: q.mcq.id,
            selectedOption: answers[q.mcq.id] ?? null,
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
    scopeNodeId,
    nodes,
    mode,
    marksPerQuestion,
    negativeMark,
    answers,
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
    if (stage !== "running" || secondsPerQuestion <= 0) return;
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
  }, [stage, secondsPerQuestion]);

  // Keyboard shortcuts during live exam (A/B/C/D or 1-4, F to flag, Left/Right/Enter to navigate)
  useEffect(() => {
    if (stage !== "running" || activeQuestions.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      const cur = activeQuestions[currentIdx];
      if (!cur) return;

      const key = e.key.toLowerCase();
      const idxMap: Record<string, number> = {
        a: 0,
        "1": 0,
        b: 1,
        "2": 1,
        c: 2,
        "3": 2,
        d: 3,
        "4": 3,
      };
      if (key in idxMap) {
        e.preventDefault();
        const optKey = cur.optionOrder[idxMap[key]];
        if (optKey) {
          setAnswers((prev) => ({ ...prev, [cur.mcq.id]: optKey }));
        }
        return;
      }
      if (key === "f") {
        e.preventDefault();
        setFlaggedIds((prev) => {
          const next = new Set(prev);
          if (next.has(cur.mcq.id)) next.delete(cur.mcq.id);
          else next.add(cur.mcq.id);
          return next;
        });
        return;
      }
      if (e.key === "ArrowRight" || e.key === "Enter") {
        if (currentIdx < activeQuestions.length - 1) {
          e.preventDefault();
          setCurrentIdx((i) => i + 1);
        }
        return;
      }
      if (e.key === "ArrowLeft") {
        if (currentIdx > 0) {
          e.preventDefault();
          setCurrentIdx((i) => i - 1);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, activeQuestions, currentIdx]);

  const handleTagReason = async (mcqId: string, reason: MistakeReason) => {
    setTaggedReasons((prev) => ({ ...prev, [mcqId]: reason }));
    await fetch(`/api/exams/mcqs/${mcqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mistakeReason: reason }),
    });
    await onRefresh();
  };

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
                  <option value={0.25}>-0.25 (Bank)</option>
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

  // ===================== STAGE 2: LIVE EXAM + OMR PALETTE =====================
  if (stage === "running") {
    const cur = activeQuestions[currentIdx];
    const selectedOpt = cur ? answers[cur.mcq.id] ?? null : null;
    const isFlagged = cur ? flaggedIds.has(cur.mcq.id) : false;
    const answeredCount = Object.keys(answers).length;
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;

    return (
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        {/* Active Question Card */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#111111] bg-white px-4 py-3">
            <div className="font-mono text-xs font-bold text-[#111111]">
              Q{currentIdx + 1} / {activeQuestions.length} • Answered{" "}
              {answeredCount}/{activeQuestions.length}
              {flaggedIds.size > 0 ? ` • ${flaggedIds.size} Flagged` : ""}
            </div>
            <div className="flex items-center gap-2">
              {secondsPerQuestion > 0 && (
                <span
                  className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-xs font-bold ${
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
                className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#16A34A] px-3 py-1.5 font-mono text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Exam
              </button>
            </div>
          </div>

          {cur && (
            <div className="border-2 border-[#111111] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="border border-[#111111] bg-[#FBFBF8] px-2 py-0.5 font-bold">
                    {cur.mcq.language === "bn" ? "ক/খ/গ/ঘ Sync" : "A/B/C/D Sync"}
                  </span>
                  {cur.mcq.sourceType === "ai_generated" && (
                    <span className="border border-[#111111] bg-[#FACC15] px-1.5 py-0.5 font-extrabold">
                      AI-GEN
                    </span>
                  )}
                  {cur.mcq.examTag && (
                    <span className="border border-[#111111] bg-[#FEF9C3] px-2 py-0.5 font-bold">
                      {cur.mcq.examTag}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setFlaggedIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(cur.mcq.id)) next.delete(cur.mcq.id);
                      else next.add(cur.mcq.id);
                      return next;
                    })
                  }
                  className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] font-bold ${
                    isFlagged
                      ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                      : "border-[#D4D4CE] bg-white text-[#555555] hover:border-[#111111]"
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {isFlagged ? "Flagged" : "Flag (F)"}
                </button>
              </div>

              <p
                className={`mt-4 text-base font-bold leading-relaxed text-[#111111] sm:text-lg ${
                  cur.mcq.language === "bn" ? "font-bangla" : ""
                }`}
              >
                {cur.mcq.questionText}
              </p>

              <div
                className={`mt-4 grid gap-2.5 sm:grid-cols-2 ${
                  cur.mcq.language === "bn" ? "font-bangla" : ""
                }`}
              >
                {cur.optionOrder.map((origKey, displayIdx) => {
                  const displayKey = OPTION_KEYS[displayIdx];
                  const isSelected = selectedOpt === origKey;
                  return (
                    <button
                      key={origKey}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [cur.mcq.id]: origKey,
                        }))
                      }
                      className={`flex items-start gap-2.5 border-2 p-3 text-left text-sm transition ${
                        isSelected
                          ? "border-[#111111] bg-[#111111] font-bold text-white"
                          : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111] hover:border-[#111111]"
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center border font-mono text-xs font-bold ${
                          isSelected
                            ? "border-white bg-white text-[#111111]"
                            : "border-[#111111] bg-white text-[#111111]"
                        }`}
                      >
                        {formatOptionLabel(displayKey, cur.mcq.language)}
                      </span>
                      <span className="pt-0.5">{cur.mcq.options[origKey]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop Navigation + Shortcut Hint */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECECE6] pt-4">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 border border-[#111111] bg-white px-3 py-1.5 font-mono text-xs font-bold disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <span className="hidden items-center gap-1.5 font-mono text-[10px] text-[#666666] sm:inline-flex">
                  <Keyboard className="h-3.5 w-3.5" />
                  Keys: A–D / 1–4 pick • F flag • ←/→/Enter move
                </span>

                <button
                  type="button"
                  disabled={currentIdx >= activeQuestions.length - 1}
                  onClick={() =>
                    setCurrentIdx((i) =>
                      Math.min(activeQuestions.length - 1, i + 1)
                    )
                  }
                  className="inline-flex items-center gap-1 border border-[#111111] bg-[#111111] px-3 py-1.5 font-mono text-xs font-bold text-white disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* OMR Question Palette Sidebar */}
        <aside className="border-2 border-[#111111] bg-white p-4">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
            OMR Question Palette
          </h3>
          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {activeQuestions.map((q, idx) => {
              const isCurrent = idx === currentIdx;
              const isAns = Boolean(answers[q.mcq.id]);
              const isFlag = flaggedIds.has(q.mcq.id);
              let cls = "border-[#D4D4CE] bg-white text-[#111111]";
              if (isFlag) cls = "border-[#111111] bg-[#FACC15] text-[#111111]";
              else if (isAns) cls = "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]";
              if (isCurrent) cls += " ring-2 ring-[#111111]";
              return (
                <button
                  key={q.mcq.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`border py-1.5 font-mono text-xs font-bold ${cls}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 space-y-1.5 border-t border-[#ECECE6] pt-3 font-mono text-[10px] text-[#555555]">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 border border-[#16A34A] bg-[#DCFCE7]" />
              Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 border border-[#111111] bg-[#FACC15]" />
              Flagged for Review ({flaggedIds.size})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 border border-[#D4D4CE] bg-white" />
              Unanswered ({activeQuestions.length - answeredCount})
            </div>
          </div>
        </aside>

        {/* Sticky Mobile Bottom Bar during Exam */}
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-1.5 border-t-2 border-[#111111] bg-white px-3 py-2 md:hidden">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="border border-[#111111] bg-white px-3 py-2 font-mono text-xs font-bold disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => {
              if (!cur) return;
              setFlaggedIds((prev) => {
                const next = new Set(prev);
                if (next.has(cur.mcq.id)) next.delete(cur.mcq.id);
                else next.add(cur.mcq.id);
                return next;
              });
            }}
            className={`border border-[#111111] px-3 py-2 font-mono text-xs font-bold ${
              isFlagged ? "bg-[#FACC15]" : "bg-white"
            }`}
          >
            Flag
          </button>
          {currentIdx < activeQuestions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => i + 1)}
              className="flex-1 border border-[#111111] bg-[#111111] py-2 font-mono text-xs font-bold text-white"
            >
              Next ({currentIdx + 2}/{activeQuestions.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmitExam}
              disabled={submitting}
              className="flex-1 border border-[#111111] bg-[#16A34A] py-2 font-mono text-xs font-bold text-white"
            >
              Submit Exam
            </button>
          )}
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
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {wrongPool.length > 0 && (
                <button
                  type="button"
                  onClick={() => launchExamWithPool(wrongPool, wrongPool.length)}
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
                <div className="flex items-center gap-2 font-mono text-xs font-bold">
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
                </div>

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
