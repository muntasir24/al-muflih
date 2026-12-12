"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCheck,
  Eye,
  EyeOff,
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
import { McqExplanationCard } from "./McqExplanationCard";

interface MistakeBoxTabProps {
  nodes: ExamTreeNodeDTO[];
  mcqs: SyllabusMcqDTO[];
  weakTopics: WeakTopicSummaryDTO[];
  explainModel: GeminiModelId;
  onRefresh: () => Promise<void>;
  onStartDrill: (
    nodeId: string | null,
    mode: "mistakes" | "smart_mix" | "all",
    mcqIds?: string[]
  ) => void;
}

type VaultFilter = "due" | "all" | MistakeReason;

function formatDueBadge(nextReviewAt: string | null, mistakeWeight: number): {
  label: string;
  isDue: boolean;
} {
  if (isDueForReview(nextReviewAt, mistakeWeight)) {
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
  onRefresh,
  onStartDrill,
}: MistakeBoxTabProps) {
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>("all");
  const [topicFilterId, setTopicFilterId] = useState<string>("all");
  const [flashcardMode, setFlashcardMode] = useState<boolean>(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [fixNotice, setFixNotice] = useState<Record<string, string>>({});

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const activeMistakes = useMemo(
    () =>
      mcqs
        .filter((m) => m.mistakeWeight > 0)
        .sort((a, b) => {
          const aDue = isDueForReview(a.nextReviewAt, a.mistakeWeight) ? 1 : 0;
          const bDue = isDueForReview(b.nextReviewAt, b.mistakeWeight) ? 1 : 0;
          return bDue - aDue || b.mistakeWeight - a.mistakeWeight;
        }),
    [mcqs]
  );

  const dueTodayList = useMemo(
    () =>
      activeMistakes.filter((m) =>
        isDueForReview(m.nextReviewAt, m.mistakeWeight)
      ),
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
    return activeMistakes.filter((m) => {
      if (topicFilterId !== "all" && m.nodeId !== topicFilterId) return false;
      if (vaultFilter === "due") {
        return isDueForReview(m.nextReviewAt, m.mistakeWeight);
      }
      if (vaultFilter !== "all") {
        return m.mistakeReason === vaultFilter;
      }
      return true;
    });
  }, [activeMistakes, topicFilterId, vaultFilter]);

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
              No active weak topics yet. Take an exam to start tracking mistakes.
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
            Spaced Repetition &amp; Flashcard Mode
          </h3>
          <p className="mt-1.5 text-xs text-[#555555]">
            Wrong answers schedule review in <strong>1d → 3d → 7d → 21d</strong>.
            Hide answers to drill rapid recall before revealing.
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

      {/* Right Column: Filter Bar + Mistake Cards */}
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
            All Active ({activeMistakes.length})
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
            No mistakes in this filter. You&apos;re all caught up!
          </div>
        ) : (
          <div className="space-y-3">
            {visibleMistakes.map((mcq) => {
              const isRevealed = !flashcardMode || revealedIds.has(mcq.id);
              const isBusy = busyId === mcq.id;
              const dueInfo = formatDueBadge(mcq.nextReviewAt, mcq.mistakeWeight);
              const nodeTitle = nodeMap.get(mcq.nodeId)?.title ?? "Syllabus Topic";

              return (
                <div
                  key={mcq.id}
                  className="border-2 border-[#111111] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span className="border border-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 font-bold text-[#991B1B]">
                        Weight +{mcq.mistakeWeight} • {mcq.timesWrong}× missed
                      </span>
                      <span
                        className={`border px-1.5 py-0.5 font-bold ${
                          dueInfo.isDue
                            ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                            : "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                        }`}
                      >
                        {dueInfo.label}
                      </span>
                      <span className="border border-[#D4D4CE] bg-[#FBFBF8] px-1.5 py-0.5 font-semibold text-[#111111]">
                        {nodeTitle}
                      </span>
                      {mcq.sourceType === "ai_generated" && (
                        <span className="border border-[#111111] bg-[#FACC15] px-1.5 py-0.5 font-extrabold text-[#111111]">
                          AI-GEN
                        </span>
                      )}
                      {mcq.examTag && (
                        <span className="border border-[#111111] bg-[#FEF9C3] px-1.5 py-0.5 font-bold text-[#111111]">
                          {mcq.examTag}
                        </span>
                      )}
                      {mcq.referenceSource && (
                        <span className="border border-[#B45309] bg-[#FFFBEB] px-1.5 py-0.5 font-bold text-[#9A3412]">
                          {mcq.referenceSource}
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
                        title="Clear from Mistake Vault"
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

                  {flashcardMode && !isRevealed && (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => new Set(prev).add(mcq.id))
                      }
                      className="mt-2.5 border border-[#111111] bg-[#111111] px-3 py-1.5 font-mono text-xs font-bold text-white"
                    >
                      Reveal Answer &amp; Explanation
                    </button>
                  )}

                  {/* 1-Tap Mistake Root-Cause Selector */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#ECECE6] pt-2.5">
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
                        onUpgradeVisual={() => handleExplain(mcq.id, true)}
                        upgrading={busyId === mcq.id}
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
  );
}
