"use client";

import { useCallback, useMemo, useState, useEffect } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Eye,
  RotateCcw,
  Scale,
  Sparkles,
} from "lucide-react";
import {
  hydrateFsrsState,
  previewFsrsIntervals,
  type FsrsRating,
} from "@/lib/exams/fsrs";
import { CONSTITUTION_TOPIC_SLICES } from "@/lib/constitution/blueprint-data";
import {
  matchesConstitutionTarget,
  type ConstitutionCardDTO,
  type ConstitutionSettingsDTO,
  type ConstitutionSliceProgressDTO,
} from "@/lib/constitution/types";

interface ConstitutionPlayerTabProps {
  cards: ConstitutionCardDTO[];
  dueCardIds: string[];
  dailyDripCardIds: string[];
  sliceProgress: Record<string, ConstitutionSliceProgressDTO>;
  settings: ConstitutionSettingsDTO;
  onRefresh: () => Promise<void>;
}

type PlayerMode = "daily" | "slice_focus" | "leech";

function renderClozeFront(prompt: string): string {
  return prompt.replace(/\{\{c\d+::([^}]+)\}\}/g, " [ ________ ] ");
}

export function ConstitutionPlayerTab({
  cards,
  dueCardIds,
  dailyDripCardIds,
  sliceProgress,
  settings,
  onRefresh,
}: ConstitutionPlayerTabProps) {
  const [mode, setMode] = useState<PlayerMode>("daily");
  const [focusSliceKey, setFocusSliceKey] = useState<string>("S01");
  const [slicesExpanded, setSlicesExpanded] = useState<boolean>(true);
  const [flipped, setFlipped] = useState(false);
  const [targetInput, setTargetInput] = useState("");
  const [targetChecked, setTargetChecked] = useState<boolean | null>(null);
  const [requeuedIds, setRequeuedIds] = useState<string[]>([]);
  const [completedSessionIds, setCompletedSessionIds] = useState<Set<string>>(
    new Set()
  );
  const [busy, setBusy] = useState(false);
  const [busySliceKey, setBusySliceKey] = useState<string | null>(null);
  const [leechDraft, setLeechDraft] = useState("");
  const [savingHook, setSavingHook] = useState(false);

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const baseQueueIds = useMemo(() => {
    if (mode === "leech") {
      return cards.filter((c) => c.fsrsLapses >= 3).map((c) => c.id);
    }
    if (mode === "slice_focus") {
      return cards
        .filter((c) => c.sliceKey === focusSliceKey)
        .map((c) => c.id);
    }
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const id of [...dueCardIds, ...dailyDripCardIds]) {
      if (!seen.has(id)) {
        seen.add(id);
        merged.push(id);
      }
    }
    return merged;
  }, [mode, focusSliceKey, dueCardIds, dailyDripCardIds, cards]);

  const activeQueue = useMemo(() => {
    const remaining = baseQueueIds.filter(
      (id) => !completedSessionIds.has(id) && !requeuedIds.includes(id)
    );
    const tail = requeuedIds.filter((id) => !completedSessionIds.has(id));
    return [...remaining, ...tail]
      .map((id) => cardMap.get(id))
      .filter((c): c is ConstitutionCardDTO => Boolean(c));
  }, [baseQueueIds, completedSessionIds, requeuedIds, cardMap]);

  const currentCard = activeQueue[0] ?? null;

  const handleGrade = useCallback(
    async (rating: FsrsRating) => {
      if (!currentCard || busy) return;
      setBusy(true);
      try {
        const res = await fetch("/api/constitution/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: currentCard.id,
            rating,
            reviewKind: "fsrs",
          }),
        });
        if (res.ok) {
          if (rating === "again" && activeQueue.length > 1) {
            setRequeuedIds((prev) => [
              ...prev.filter((id) => id !== currentCard.id),
              currentCard.id,
            ]);
          } else {
            setCompletedSessionIds((prev) =>
              new Set(prev).add(currentCard.id)
            );
          }
          setFlipped(false);
          setTargetInput("");
          setTargetChecked(null);
          setLeechDraft("");
          await onRefresh();
        }
      } finally {
        setBusy(false);
      }
    },
    [currentCard, busy, activeQueue.length, onRefresh]
  );

  // Keyboard shortcuts: Space to flip, 1-4 to grade
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (!currentCard) return;

      if (e.code === "Space" && !flipped) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped) {
        if (e.key === "1") void handleGrade("again");
        else if (e.key === "2") void handleGrade("hard");
        else if (e.key === "3") void handleGrade("good");
        else if (e.key === "4") void handleGrade("easy");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentCard, flipped, handleGrade]);

  const handleToggleSliceDeliverable = async (
    sliceKey: string,
    field:
      | "bareTextRead"
      | "cardsEncoded"
      | "mcqVerified"
      | "writtenBridgeDone",
    nextVal: boolean
  ) => {
    setBusySliceKey(sliceKey);
    try {
      await fetch("/api/constitution/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sliceKey, [field]: nextVal }),
      });
      await onRefresh();
    } finally {
      setBusySliceKey(null);
    }
  };

  const leechTotal = cards.filter((c) => c.fsrsLapses >= 3).length;

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#111111] bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("daily");
              setFlipped(false);
              setCompletedSessionIds(new Set());
              setRequeuedIds([]);
            }}
            className={`border px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
              mode === "daily"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
            }`}
          >
            Daily Queue ({dueCardIds.length} Due + {dailyDripCardIds.length} Drip)
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("slice_focus");
              setFlipped(false);
              setCompletedSessionIds(new Set());
              setRequeuedIds([]);
            }}
            className={`border px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
              mode === "slice_focus"
                ? "border-[#111111] bg-[#16A34A] text-white"
                : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
            }`}
          >
            Slice Focus ({focusSliceKey})
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("leech");
              setFlipped(false);
              setCompletedSessionIds(new Set());
              setRequeuedIds([]);
            }}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
              mode === "leech"
                ? "border-[#DC2626] bg-[#DC2626] text-white"
                : "border-[#D4D4CE] bg-[#FBFBF8] text-[#991B1B]"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Leech Clinic ({leechTotal})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setCompletedSessionIds(new Set());
            setRequeuedIds([]);
            setFlipped(false);
          }}
          className="inline-flex items-center gap-1 border border-[#111111] bg-white px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer hover:bg-[#F4F4F0]"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Queue
        </button>
      </div>

      {/* Active Flashcard Player */}
      {!currentCard ? (
        <div className="card-featured bg-white p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
          <h3 className="text-lg font-extrabold text-[#111111]">
            {mode === "daily"
              ? "Constitution FSRS-6 Zero-Inbox Achieved!"
              : mode === "leech"
                ? "No Constitution Leeches to Repair!"
                : `Slice ${focusSliceKey} Session Complete!`}
          </h3>
          <p className="text-xs text-[#52525B] max-w-md mx-auto">
            {mode === "daily"
              ? "You cleared all due FSRS reviews and today's anti-interference new-card drip. Try a -0.50 Trap Drill or write a 3-sentence Why? outline!"
              : "Switch back to Daily Queue or pick another Topic Slice below."}
          </p>
        </div>
      ) : (
        (() => {
          const fsrsCard = hydrateFsrsState(currentCard);
          const previews = previewFsrsIntervals(
            fsrsCard,
            settings.desiredRetention
          );
          const isNew = currentCard.fsrsState === 0;
          const displayPrompt =
            currentCard.templateType === "cloze"
              ? renderClozeFront(currentCard.frontPrompt)
              : currentCard.frontPrompt;

          return (
            <section className="card-ink bg-white p-5 sm:p-7 space-y-5">
              {/* Card Metadata Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <span
                    className={`border px-2 py-0.5 font-extrabold ${
                      isNew
                        ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                        : "border-[#111111] bg-[#FACC15] text-[#111111]"
                    }`}
                  >
                    {isNew
                      ? "NEW DRIP"
                      : `FSRS S:${fsrsCard.stability.toFixed(1)}d`}
                  </span>
                  <span className="border border-[#111111] bg-[#111111] px-2 py-0.5 font-bold text-white uppercase">
                    Block {currentCard.blockNumber} · {currentCard.sliceKey}
                  </span>
                  <span className="border border-[#D4D4CE] bg-[#FBFBF8] px-2 py-0.5 font-bold text-[#111111] uppercase">
                    {currentCard.templateType} · Tier {currentCard.tier}
                  </span>
                  {currentCard.examTag && (
                    <span className="border border-[#111111] bg-[#FEF9C3] px-2 py-0.5 font-bold">
                      {currentCard.examTag}
                    </span>
                  )}
                  {currentCard.judicialStatus2026 && (
                    <span className="border border-[#DC2626] bg-[#FEE2E2] px-2 py-0.5 font-extrabold text-[#991B1B]">
                      ⚖ {currentCard.judicialStatus2026.badge}
                    </span>
                  )}
                  {currentCard.fsrsLapses >= 3 && (
                    <span className="border border-[#DC2626] bg-[#FEE2E2] px-2 py-0.5 font-extrabold text-[#991B1B]">
                      LEECH ({currentCard.fsrsLapses}×)
                    </span>
                  )}
                </div>

                <span className="font-mono text-xs text-[#52525B]">
                  {activeQueue.length} left
                </span>
              </div>

              {/* Card Front */}
              <div className="space-y-3">
                <div className="font-mono text-[11px] font-bold text-[#15803D]">
                  {currentCard.partLabel}
                </div>
                <p className="text-base sm:text-lg font-bold text-[#111111] leading-relaxed bg-[#FBFBF8] border border-[#E4E4DF] p-4 font-bangla">
                  {displayPrompt}
                </p>

                {!flipped && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={targetInput}
                      onChange={(e) => {
                        setTargetInput(e.target.value);
                        setTargetChecked(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          const ok = matchesConstitutionTarget(
                            targetInput,
                            currentCard.targetExact
                          );
                          setTargetChecked(ok);
                          setFlipped(true);
                        }
                      }}
                      placeholder="Optional: type Article/Schedule/Year (BN or EN digits, Enter to check)..."
                      className="input-minimal font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const ok = matchesConstitutionTarget(
                          targetInput,
                          currentCard.targetExact
                        );
                        setTargetChecked(ok);
                        setFlipped(true);
                      }}
                      className="btn-outline-ink px-4 py-2 text-xs shrink-0"
                    >
                      Check Target
                    </button>
                  </div>
                )}
              </div>

              {/* Reveal or Answer */}
              {!flipped ? (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="btn-primary w-full py-3 text-sm"
                >
                  <Eye className="w-4 h-4" />
                  <span>Reveal Answer (Space)</span>
                </button>
              ) : (
                <div className="space-y-4 border-t-2 border-[#111111] pt-4">
                  {targetChecked !== null && (
                    <div
                      className={`border px-3 py-2 font-mono text-xs font-bold ${
                        targetChecked
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                          : "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                      }`}
                    >
                      {targetChecked
                        ? `✓ Exact match: "${currentCard.targetExact}"`
                        : `✗ You typed "${targetInput || "—"}" → Target: "${currentCard.targetExact}"`}
                    </div>
                  )}

                  <div className="border border-[#111111] bg-[#ECFDF3] p-4 space-y-1.5">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#15803D]">
                      Target Answer ({currentCard.articleRef})
                    </div>
                    <p className="text-sm sm:text-base font-bold text-[#111111] font-bangla leading-relaxed">
                      {currentCard.backAnswer}
                    </p>
                  </div>

                  {currentCard.memoryHook && (
                    <div className="border border-[#111111] bg-[#FBFBF8] p-3 text-xs">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#16A34A] mr-1.5">
                        Memory Palace / Peg:
                      </span>
                      <span className="text-[#111111]">
                        {currentCard.memoryHook}
                      </span>
                    </div>
                  )}

                  {currentCard.judicialStatus2026 && (
                    <div className="border-2 border-[#DC2626] bg-[#FEF2F2] p-3.5 space-y-1.5 text-xs">
                      <div className="font-mono text-[10px] font-extrabold text-[#991B1B] uppercase flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5" />
                        Dual-Status Dec 2026 Judicial Alert:{" "}
                        {currentCard.judicialStatus2026.badge}
                      </div>
                      <div>
                        <strong>Printed bdlaws text:</strong>{" "}
                        {currentCard.judicialStatus2026.printedTextRule}
                      </div>
                      <div>
                        <strong>Operative 2024–2026 SC Status:</strong>{" "}
                        {currentCard.judicialStatus2026.operativeRule2026}
                      </div>
                      <div className="font-semibold text-[#7F1D1D]">
                        <strong>Exam-Hall Rule:</strong>{" "}
                        {currentCard.judicialStatus2026.examTip}
                      </div>
                    </div>
                  )}

                  {(currentCard.fsrsLapses >= 3 || currentCard.leechHookMd) && (
                    <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 space-y-2">
                      <div className="font-mono text-[10px] font-extrabold text-[#991B1B] uppercase flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Leech Contrast / Palace Hook
                      </div>
                      {currentCard.leechHookMd && (
                        <p className="text-xs font-semibold text-[#111111]">
                          Saved Hook: {currentCard.leechHookMd}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={leechDraft}
                          onChange={(e) => setLeechDraft(e.target.value)}
                          placeholder="Add vivid Palace scene or contrast cue..."
                          className="input-minimal text-xs"
                        />
                        <button
                          type="button"
                          disabled={savingHook || !leechDraft.trim()}
                          onClick={async () => {
                            setSavingHook(true);
                            try {
                              await fetch(
                                `/api/constitution/cards/${currentCard.id}`,
                                {
                                  method: "PATCH",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    leechHookMd: leechDraft,
                                  }),
                                }
                              );
                              setLeechDraft("");
                              await onRefresh();
                            } finally {
                              setSavingHook(false);
                            }
                          }}
                          className="btn-outline-ink px-3 py-1.5 text-xs shrink-0"
                        >
                          Save Hook
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 4 Honest FSRS-6 Buttons */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {(
                      [
                        {
                          rating: "again" as FsrsRating,
                          label: "1 · Again (Forgot)",
                          sub: `${previews.again}d · Re-queue`,
                          cls: "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA]",
                        },
                        {
                          rating: "hard" as FsrsRating,
                          label: "2 · Hard (Struggled)",
                          sub: `${previews.hard}d`,
                          cls: "border-[#D97706] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]",
                        },
                        {
                          rating: "good" as FsrsRating,
                          label: "3 · Good (Clean)",
                          sub: `${previews.good}d`,
                          cls: "border-[#16A34A] bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]",
                        },
                        {
                          rating: "easy" as FsrsRating,
                          label: "4 · Easy (Instant)",
                          sub: `${previews.easy}d`,
                          cls: "border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A] hover:bg-[#DBEAFE]",
                        },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGrade(btn.rating)}
                        className={`border-2 p-2.5 text-left transition-colors cursor-pointer ${btn.cls}`}
                      >
                        <div className="font-mono text-xs font-extrabold">
                          {btn.label}
                        </div>
                        <div className="font-mono text-[10px] mt-0.5 opacity-80">
                          {btn.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })()
      )}

      {/* 14-Slice "Topic Matters Only" Checklist */}
      <section className="card-crisp bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setSlicesExpanded((prev) => !prev)}
          className="w-full px-5 py-3.5 bg-[#111111] text-white flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2 font-mono text-xs font-bold">
            {slicesExpanded ? (
              <ChevronDown className="w-4 h-4 text-[#16A34A]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#16A34A]" />
            )}
            <span>
              14 CONSTITUTION TOPIC SLICES (TOPIC MATTERS ONLY — NO RIGID TIMERS)
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#FACC15]">
            1. Bare Text · 2. Cards · 3. MCQs · 4. Why?
          </span>
        </button>

        {slicesExpanded && (
          <div className="divide-y divide-[#E4E4DF]">
            {CONSTITUTION_TOPIC_SLICES.map((sl) => {
              const prog = sliceProgress[sl.sliceKey];
              const isBusy = busySliceKey === sl.sliceKey;
              const allDone =
                prog?.bareTextRead &&
                prog?.cardsEncoded &&
                prog?.mcqVerified &&
                prog?.writtenBridgeDone;

              return (
                <div
                  key={sl.sliceKey}
                  className={`p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 ${
                    allDone ? "bg-[#ECFDF3]/50" : "bg-white"
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-extrabold bg-[#111111] text-white px-2 py-0.5">
                        {sl.sliceKey}
                      </span>
                      <span className="font-mono text-[10px] font-bold border border-[#111111] bg-[#FBFBF8] px-1.5 py-0.5">
                        Block {sl.blockNumber} · Digest pp. {sl.digestPages}
                      </span>
                      <strong className="text-sm text-[#111111]">
                        {sl.title}
                      </strong>
                    </div>
                    <p className="text-xs text-[#52525B] font-bangla">
                      {sl.coverageSummary}
                    </p>
                    <p className="text-[11px] text-[#15803D] font-semibold">
                      Criterion: {sl.verificationCriterion}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(
                      [
                        {
                          key: "bareTextRead",
                          label: "1. Bare Text",
                          val: Boolean(prog?.bareTextRead),
                        },
                        {
                          key: "cardsEncoded",
                          label: "2. Cards",
                          val: Boolean(prog?.cardsEncoded),
                        },
                        {
                          key: "mcqVerified",
                          label: "3. MCQs",
                          val: Boolean(prog?.mcqVerified),
                        },
                        {
                          key: "writtenBridgeDone",
                          label: "4. Why?",
                          val: Boolean(prog?.writtenBridgeDone),
                        },
                      ] as const
                    ).map((step) => (
                      <button
                        key={step.key}
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleToggleSliceDeliverable(
                            sl.sliceKey,
                            step.key,
                            !step.val
                          )
                        }
                        className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold cursor-pointer ${
                          step.val
                            ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                            : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
                        }`}
                      >
                        {step.val ? (
                          <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />
                        ) : (
                          <Circle className="w-3 h-3 text-[#71717A]" />
                        )}
                        <span>{step.label}</span>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setFocusSliceKey(sl.sliceKey);
                        setMode("slice_focus");
                        setFlipped(false);
                        setCompletedSessionIds(new Set());
                        setRequeuedIds([]);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="border border-[#111111] bg-[#FACC15] px-2.5 py-1 font-mono text-[10px] font-extrabold text-[#111111] cursor-pointer hover:bg-[#FDE047]"
                    >
                      Drill Cards ↑
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
