"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCheck,
  Eye,
  EyeOff,
  Gauge,
  Loader2,
  Play,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  MISTAKE_REASON_OPTIONS,
  OPTION_KEYS,
  formatOptionLabel,
  isDueForReview,
  type ExamTreeNodeDTO,
  type GeminiModelId,
  type MistakeReason,
  type SyllabusMcqDTO,
  type WeakTopicSummaryDTO,
} from "@/lib/exams/types";
import {
  computeRetrievability,
  hydrateFsrsState,
  previewFsrsIntervals,
  type DesiredRetention,
  type FsrsRating,
} from "@/lib/exams/fsrs";
import { McqExplanationCard } from "./McqExplanationCard";

interface MistakeBoxTabProps {
  nodes: ExamTreeNodeDTO[];
  mcqs: SyllabusMcqDTO[];
  weakTopics: WeakTopicSummaryDTO[];
  explainModel: GeminiModelId;
  fsrsDesiredRetention?: DesiredRetention;
  todayNewFsrsCount?: number;
  onRefresh: () => Promise<void>;
  onStartDrill: (
    nodeId: string | null,
    mode: "mistakes" | "smart_mix" | "all",
    mcqIds?: string[]
  ) => void;
}

type VaultFilter = "due" | "all" | "leech" | MistakeReason;

function formatDueBadge(
  nextReviewAt: string | null,
  mistakeWeight: number,
  fsrsState: number
): {
  label: string;
  isDue: boolean;
} {
  if (isDueForReview(nextReviewAt, mistakeWeight, Date.now(), fsrsState)) {
    return { label: "Due Today", isDue: true };
  }
  if (!nextReviewAt) return { label: "Due Today", isDue: true };
  const diffDays = Math.max(
    1,
    Math.ceil((Date.parse(nextReviewAt) - Date.now()) / (1000 * 60 * 60 * 24))
  );
  return { label: `Review in ${diffDays}d`, isDue: false };
}

export function MistakeBoxTab({
  nodes,
  mcqs,
  weakTopics,
  explainModel,
  fsrsDesiredRetention = 0.85,
  todayNewFsrsCount = 0,
  onRefresh,
  onStartDrill,
}: MistakeBoxTabProps) {
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>("due");
  const [topicFilterId, setTopicFilterId] = useState<string>("all");
  const [flashcardMode, setFlashcardMode] = useState<boolean>(true);
  const [recoveryCap, setRecoveryCap] = useState<number>(0); // 0 = All, 50, 100
  const [desiredRetention, setDesiredRetention] =
    useState<DesiredRetention>(fsrsDesiredRetention);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingDr, setSavingDr] = useState(false);
  const [fixNotice, setFixNotice] = useState<Record<string, string>>({});
  const [nowMs] = useState<number>(() => Date.now());

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const activeMistakes = useMemo(
    () =>
      mcqs
        .filter((m) => m.mistakeWeight > 0 || m.fsrsState > 0)
        .sort((a, b) => {
          const aDue = isDueForReview(
            a.nextReviewAt,
            a.mistakeWeight,
            nowMs,
            a.fsrsState
          )
            ? 1
            : 0;
          const bDue = isDueForReview(
            b.nextReviewAt,
            b.mistakeWeight,
            nowMs,
            b.fsrsState
          )
            ? 1
            : 0;
          if (bDue !== aDue) return bDue - aDue;
          // FSRS-6 Setup Rule #7: Ascending Retrievability (closest to forgetting first)
          const aState = hydrateFsrsState(a);
          const bState = hydrateFsrsState(b);
          const aR = computeRetrievability(aState.stability, aState.lastReviewAt, nowMs);
          const bR = computeRetrievability(bState.stability, bState.lastReviewAt, nowMs);
          if (aR !== bR) return aR - bR;
          return b.mistakeWeight - a.mistakeWeight;
        }),
    [mcqs, nowMs]
  );

  const dueTodayList = useMemo(
    () =>
      activeMistakes.filter((m) =>
        isDueForReview(m.nextReviewAt, m.mistakeWeight, nowMs, m.fsrsState)
      ),
    [activeMistakes, nowMs]
  );

  const leechList = useMemo(
    () => activeMistakes.filter((m) => (m.fsrsLapses || m.timesWrong) >= 4),
    [activeMistakes]
  );

  const reasonCounts = useMemo(() => {
    const counts: Record<MistakeReason, number> = {
      forgot_fact: 0,
      confused_options: 0,
      silly_misread: 0,
      book_typo: 0,
    };
    for (const m of activeMistakes) {
      if (m.mistakeReason && m.mistakeReason in counts) {
        counts[m.mistakeReason] += 1;
      }
    }
    return counts;
  }, [activeMistakes]);

  const visibleMistakes = useMemo(() => {
    const filtered = activeMistakes.filter((m) => {
      if (topicFilterId !== "all" && m.nodeId !== topicFilterId) return false;
      if (vaultFilter === "due") {
        return isDueForReview(
          m.nextReviewAt,
          m.mistakeWeight,
          nowMs,
          m.fsrsState
        );
      }
      if (vaultFilter === "leech") {
        return (m.fsrsLapses || m.timesWrong) >= 4;
      }
      if (vaultFilter !== "all") {
        return m.mistakeReason === vaultFilter;
      }
      return true;
    });
    if (recoveryCap > 0) {
      return filtered.slice(0, recoveryCap);
    }
    return filtered;
  }, [activeMistakes, topicFilterId, vaultFilter, recoveryCap, nowMs]);

  const handleUpdateDesiredRetention = async (nextDr: DesiredRetention) => {
    setDesiredRetention(nextDr);
    setSavingDr(true);
    try {
      await fetch("/api/exams/fsrs-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ desiredRetention: nextDr }),
      });
      await onRefresh();
    } finally {
      setSavingDr(false);
    }
  };

  const handleFsrsRate = async (id: string, rating: FsrsRating) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/exams/mcqs/${id}/fsrs-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating }),
      });
      if (res.ok) {
        setRevealedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleExplain = async (id: string, forceRefresh = false) => {
    setBusyId(id);
    try {
      await fetch(`/api/exams/mcqs/${id}/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: explainModel, force: forceRefresh }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleAiFix = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/exams/mcqs/${id}/ai-fix`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: explainModel }),
      });
      const data = (await res.json()) as { ok?: boolean; changeNote?: string };
      if (res.ok && data.ok) {
        setFixNotice((prev) => ({
          ...prev,
          [id]: data.changeNote ?? "Verified & fixed by Gemini.",
        }));
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSetReason = async (id: string, reason: MistakeReason) => {
    setBusyId(id);
    try {
      await fetch(`/api/exams/mcqs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mistakeReason: reason }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkMastered = async (id: string) => {
    setBusyId(id);
    try {
      await fetch(`/api/exams/mcqs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markMastered: true }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* FSRS-6 Control Bar */}
      <section className="border-2 border-[#111111] bg-white p-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#111111] px-2.5 py-1 font-mono text-[11px] font-bold text-white">
              <Gauge className="h-3.5 w-3.5 text-[#16A34A]" />
              FSRS-6 ENGINE
            </span>
            <span className="font-mono text-xs text-[#555555]">
              Desired Retention (DR):
            </span>
            {(
              [
                { dr: 0.85 as DesiredRetention, label: "85% Course (2027)" },
                { dr: 0.9 as DesiredRetention, label: "90% Pre-Preli (90d)" },
                { dr: 0.8 as DesiredRetention, label: "80% Written" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.dr}
                type="button"
                disabled={savingDr}
                onClick={() => void handleUpdateDesiredRetention(opt.dr)}
                className={`border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer ${
                  desiredRetention === opt.dr
                    ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                    : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111] hover:border-[#111111]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span
              className={`border px-2.5 py-1 font-bold ${
                todayNewFsrsCount > 25
                  ? "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                  : "border-[#16A34A] bg-[#ECFDF3] text-[#15803D]"
              }`}
            >
              New Today: {todayNewFsrsCount} / 25 Safe Cap
            </span>
            <span className="text-[#555555]">Recovery Cap:</span>
            {[
              { cap: 0, label: "All Due" },
              { cap: 50, label: "Cap 50" },
              { cap: 100, label: "Cap 100" },
              { cap: 200, label: "Cap 200" },
            ].map((c) => (
              <button
                key={c.cap}
                type="button"
                onClick={() => setRecoveryCap(c.cap)}
                className={`border px-2 py-1 font-bold cursor-pointer ${
                  recoveryCap === c.cap
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#D4D4CE] bg-white text-[#111111]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {(dueTodayList.length >= 220 || todayNewFsrsCount > 35) && (
          <div className="mt-3 border border-[#DC2626] bg-[#FEF2F2] px-3 py-2 font-mono text-[11px] font-bold text-[#991B1B]">
            ⚠ Card-Bloat Circuit Breaker: {dueTodayList.length} due / {todayNewFsrsCount} new today. Set new card intake to 0 and use Cap 200 (3-day recovery) until daily reviews settle.
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        {/* Left Column: Weakest Topics Priority Ranker + Flashcard Controls */}
        <div className="space-y-4">
          <section className="border-2 border-[#111111] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                Weakest Topics Ranker
              </h2>
              <span className="border border-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#991B1B]">
                PRIORITY
              </span>
            </div>

            {weakTopics.length === 0 ? (
              <p className="mt-3 font-mono text-xs text-[#666666]">
                No active weak topics yet. Take an exam or enroll Must-Knows in FSRS.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {weakTopics.slice(0, 8).map((wt, idx) => (
                  <div
                    key={wt.nodeId}
                    className={`border p-2.5 ${
                      idx === 0
                        ? "border-[#DC2626] bg-[#FEF2F2]"
                        : "border-[#111111] bg-[#FBFBF8]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setTopicFilterId(
                            topicFilterId === wt.nodeId ? "all" : wt.nodeId
                          )
                        }
                        className="text-left text-xs font-bold text-[#111111] hover:underline"
                      >
                        #{idx + 1} {wt.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartDrill(wt.nodeId, "mistakes")}
                        className="inline-flex shrink-0 items-center gap-1 border border-[#111111] bg-[#111111] px-2 py-0.5 font-mono text-[10px] font-bold text-white"
                      >
                        <Play className="h-2.5 w-2.5" />
                        Drill ({wt.mistakeMcqs})
                      </button>
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-[#555555]">
                      Weight {wt.totalMistakeWeight} • {wt.accuracyPercent}% accuracy
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Rapid Flashcard + Due Today Controls */}
          <section className="border-2 border-[#111111] bg-white p-4">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
              FSRS-6 Flashcard Recall
            </h3>
            <p className="mt-1.5 text-xs text-[#555555]">
              Power-law DSR scheduling at{" "}
              <strong>{Math.round(desiredRetention * 100)}% retention</strong>.
              Rate honestly: <strong>Again / Hard / Good / Easy</strong>.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setFlashcardMode((v) => !v);
                  setRevealedIds(new Set());
                }}
                className={`inline-flex items-center justify-center gap-1.5 border border-[#111111] py-2 font-mono text-xs font-bold ${
                  flashcardMode
                    ? "bg-[#FACC15] text-[#111111]"
                    : "bg-white text-[#111111]"
                }`}
              >
                {flashcardMode ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {flashcardMode ? "Answers Hidden" : "Hide Answers"}
              </button>

              <button
                type="button"
                disabled={dueTodayList.length === 0}
                onClick={() =>
                  onStartDrill(
                    null,
                    "mistakes",
                    dueTodayList.map((m) => m.id)
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 border border-[#111111] bg-[#16A34A] py-2 font-mono text-xs font-bold text-white disabled:opacity-40"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Drill Due ({dueTodayList.length})
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Filter Bar + FSRS Mistake Cards */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 border-2 border-[#111111] bg-white p-3">
            <button
              type="button"
              onClick={() => setVaultFilter("due")}
              className={`border px-2.5 py-1 font-mono text-[11px] font-bold ${
                vaultFilter === "due"
                  ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                  : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
              }`}
            >
              Due Today ({dueTodayList.length})
            </button>
            <button
              type="button"
              onClick={() => setVaultFilter("all")}
              className={`border px-2.5 py-1 font-mono text-[11px] font-bold ${
                vaultFilter === "all"
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
              }`}
            >
              All FSRS ({activeMistakes.length})
            </button>
            <button
              type="button"
              onClick={() => setVaultFilter("leech")}
              className={`border px-2.5 py-1 font-mono text-[11px] font-bold ${
                vaultFilter === "leech"
                  ? "border-[#DC2626] bg-[#DC2626] text-white"
                  : "border-[#D4D4CE] bg-white text-[#991B1B]"
              }`}
            >
              Leeches 4+ ({leechList.length})
            </button>
            {MISTAKE_REASON_OPTIONS.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setVaultFilter(r.value)}
                className={`border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                  vaultFilter === r.value
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-white text-[#555555] hover:border-[#111111]"
                }`}
              >
                {r.label} ({reasonCounts[r.value]})
              </button>
            ))}
            {topicFilterId !== "all" && (
              <button
                type="button"
                onClick={() => setTopicFilterId("all")}
                className="ml-auto border border-[#111111] bg-[#FEF9C3] px-2 py-1 font-mono text-[10px] font-bold"
              >
                Clear Topic Filter ×
              </button>
            )}
          </div>

          {visibleMistakes.length === 0 ? (
            <div className="border-2 border-[#111111] bg-white p-10 text-center font-mono text-xs text-[#555555]">
              <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-[#16A34A]" />
              No cards in this FSRS filter. You&apos;re all caught up!
            </div>
          ) : (
            <div className="space-y-3">
              {visibleMistakes.map((mcq) => {
                const isRevealed = !flashcardMode || revealedIds.has(mcq.id);
                const isBusy = busyId === mcq.id;
                const dueInfo = formatDueBadge(
                  mcq.nextReviewAt,
                  mcq.mistakeWeight,
                  mcq.fsrsState
                );
                const nodeTitle = nodeMap.get(mcq.nodeId)?.title ?? "Syllabus Topic";
                const fsrsCard = hydrateFsrsState(mcq);
                const retrievability = computeRetrievability(
                  fsrsCard.stability,
                  fsrsCard.lastReviewAt
                );
                const previews = previewFsrsIntervals(fsrsCard, desiredRetention);
                const isLeech = (mcq.fsrsLapses || mcq.timesWrong) >= 4;

                return (
                  <div
                    key={mcq.id}
                    className="border-2 border-[#111111] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                        <span
                          className={`border px-1.5 py-0.5 font-bold ${
                            dueInfo.isDue
                              ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                              : "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                          }`}
                        >
                          {dueInfo.label}
                        </span>
                        <span className="border border-[#111111] bg-[#F4F4F0] px-1.5 py-0.5 font-bold text-[#111111]">
                          S:{fsrsCard.stability.toFixed(1)}d • D:{fsrsCard.difficulty.toFixed(1)} • R:{retrievability}%
                        </span>
                        {isLeech && (
                          <span className="border border-[#DC2626] bg-[#FEE2E2] px-1.5 py-0.5 font-extrabold text-[#991B1B]">
                            LEECH ({mcq.fsrsLapses || mcq.timesWrong}×)
                          </span>
                        )}
                        <span className="border border-[#D4D4CE] bg-[#FBFBF8] px-1.5 py-0.5 font-semibold text-[#111111]">
                          {nodeTitle}
                        </span>
                        {mcq.examTag && (
                          <span className="border border-[#111111] bg-[#FEF9C3] px-1.5 py-0.5 font-bold text-[#111111]">
                            {mcq.examTag}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAiFix(mcq.id)}
                          className="inline-flex items-center gap-1 border border-[#111111] bg-[#FEF9C3] px-2 py-1 font-mono text-[10px] font-bold text-[#111111]"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Wand2 className="h-3 w-3" />
                          )}
                          AI Fix
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleExplain(mcq.id, Boolean(mcq.explanation))}
                          className="inline-flex items-center gap-1 border border-[#111111] bg-white px-2 py-1 font-mono text-[10px] font-bold text-[#111111]"
                        >
                          <Sparkles className="h-3 w-3" />
                          {mcq.explanation ? "Refresh Concept" : "Explain (Web)"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkMastered(mcq.id)}
                          className="inline-flex items-center gap-1 border border-[#16A34A] bg-[#DCFCE7] px-2 py-1 font-mono text-[10px] font-bold text-[#14532D]"
                          title="Suspend / Remove from FSRS"
                        >
                          <CheckCheck className="h-3 w-3" />
                          Mastered
                        </button>
                      </div>
                    </div>

                    {fixNotice[mcq.id] && (
                      <div className="mt-2 border border-[#16A34A] bg-[#DCFCE7] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#14532D]">
                        AI Fix: {fixNotice[mcq.id]}
                      </div>
                    )}

                    <p
                      className={`mt-2.5 text-sm font-bold text-[#111111] ${
                        mcq.language === "bn" ? "font-bangla" : ""
                      }`}
                    >
                      {mcq.questionText}
                    </p>

                    <div
                      className={`mt-2.5 grid gap-1.5 sm:grid-cols-2 ${
                        mcq.language === "bn" ? "font-bangla" : ""
                      }`}
                    >
                      {OPTION_KEYS.map((k) => {
                        const showRight = isRevealed && mcq.correctOption === k;
                        return (
                          <div
                            key={k}
                            className={`flex items-start gap-2 border px-2.5 py-1.5 text-xs ${
                              showRight
                                ? "border-[#16A34A] bg-[#DCFCE7] font-bold text-[#14532D]"
                                : "border-[#E5E5E0] bg-[#FBFBF8] text-[#111111]"
                            }`}
                          >
                            <span className="border border-current px-1.5 font-mono text-[10px] font-bold">
                              {formatOptionLabel(k, mcq.language)}
                            </span>
                            <span>
                              {mcq.options[k]}
                              {showRight ? " ✓" : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {flashcardMode && !isRevealed ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedIds((prev) => new Set(prev).add(mcq.id))
                        }
                        className="mt-3 border border-[#111111] bg-[#111111] px-3 py-1.5 font-mono text-xs font-bold text-white cursor-pointer"
                      >
                        Reveal Answer &amp; Grade FSRS
                      </button>
                    ) : (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#ECECE6] pt-3">
                        <span className="font-mono text-[10px] font-bold uppercase text-[#555555]">
                          FSRS-6 Grade:
                        </span>
                        {(
                          [
                            {
                              rating: "again" as FsrsRating,
                              label: `Again · ${previews.again}d`,
                              cls: "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA]",
                            },
                            {
                              rating: "hard" as FsrsRating,
                              label: `Hard · ${previews.hard}d`,
                              cls: "border-[#D97706] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]",
                            },
                            {
                              rating: "good" as FsrsRating,
                              label: `Good · ${previews.good}d`,
                              cls: "border-[#16A34A] bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]",
                            },
                            {
                              rating: "easy" as FsrsRating,
                              label: `Easy · ${previews.easy}d`,
                              cls: "border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A] hover:bg-[#DBEAFE]",
                            },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.rating}
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleFsrsRate(mcq.id, btn.rating)}
                            className={`border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer ${btn.cls}`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 1-Tap Mistake Root-Cause Selector */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#ECECE6] pt-2">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#555555]">
                        Root Cause:
                      </span>
                      {MISTAKE_REASON_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSetReason(mcq.id, opt.value)}
                          className={`border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            mcq.mistakeReason === opt.value
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-[#D4D4CE] bg-white text-[#555555] hover:border-[#111111]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {isRevealed && mcq.bookSolutionMd && (
                      <div
                        className={`mt-2.5 border-l-2 border-[#111111] bg-[#FBFBF8] px-2.5 py-1.5 text-xs text-[#333333] ${
                          mcq.language === "bn" ? "font-bangla" : ""
                        }`}
                      >
                        <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                          {mcq.sourceType === "ai_generated"
                            ? "Book Source Fact: "
                            : "Book Solution: "}
                        </span>
                        {mcq.bookSolutionMd}
                      </div>
                    )}

                    {isRevealed && mcq.explanation && (
                      <div className="mt-3">
                        <McqExplanationCard
                          explanation={mcq.explanation}
                          correctOption={mcq.correctOption}
                          options={mcq.options}
                          language={mcq.language}
                          referenceSource={mcq.referenceSource}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
