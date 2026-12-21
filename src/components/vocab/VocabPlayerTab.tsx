"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  MoonStar,
  RotateCcw,
  Sparkles,
  Volume2,
} from "lucide-react";
import {
  hydrateFsrsState,
  previewFsrsIntervals,
  type FsrsRating,
} from "@/lib/exams/fsrs";
import {
  detectCardStage,
  isContrastUnlocked,
  normalizeVocabTerm,
  type VocabCardDTO,
  type VocabSettingsDTO,
} from "@/lib/vocab/types";

interface VocabPlayerTabProps {
  cards: VocabCardDTO[];
  dueCardIds: string[];
  dailyDripCardIds: string[];
  preSleepCardIds: string[];
  settings: VocabSettingsDTO;
  onRefresh: () => Promise<void>;
}

type PlayerMode = "daily" | "pre_sleep" | "leech";

function renderClozeFront(clozeSentence: string): string {
  return clozeSentence.replace(/\{\{c1::([^}]+)\}\}/g, " [ ________ ] ");
}

function renderContextBold(sentence: string, term: string): React.ReactNode {
  const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return sentence;
  const parts = sentence.split(new RegExp(`(\\b${escaped}\\b)`, "gi"));
  return parts.map((part, idx) =>
    part.toLowerCase() === term.toLowerCase() ? (
      <mark
        key={idx}
        className="bg-[#FEF08A] px-1 font-extrabold text-[#111111] border-b-2 border-[#111111]"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function VocabPlayerTab({
  cards,
  dueCardIds,
  dailyDripCardIds,
  preSleepCardIds,
  settings,
  onRefresh,
}: VocabPlayerTabProps) {
  const [mode, setMode] = useState<PlayerMode>("daily");
  const [flipped, setFlipped] = useState(false);
  const [spellingInput, setSpellingInput] = useState("");
  const [spellingChecked, setSpellingChecked] = useState<boolean | null>(null);
  const [requeuedIds, setRequeuedIds] = useState<string[]>([]);
  const [completedSessionIds, setCompletedSessionIds] = useState<Set<string>>(
    new Set()
  );
  const [busy, setBusy] = useState(false);
  const [leechDraft, setLeechDraft] = useState("");
  const [savingHook, setSavingHook] = useState(false);

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const baseQueueIds = useMemo(() => {
    if (mode === "pre_sleep") return preSleepCardIds;
    if (mode === "leech") {
      return cards.filter((c) => c.fsrsLapses >= 3).map((c) => c.id);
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
  }, [mode, dueCardIds, dailyDripCardIds, preSleepCardIds, cards]);

  const activeQueue = useMemo(() => {
    const remaining = baseQueueIds.filter(
      (id) => !completedSessionIds.has(id) && !requeuedIds.includes(id)
    );
    const tail = requeuedIds.filter((id) => !completedSessionIds.has(id));
    return [...remaining, ...tail]
      .map((id) => cardMap.get(id))
      .filter((c): c is VocabCardDTO => Boolean(c));
  }, [baseQueueIds, completedSessionIds, requeuedIds, cardMap]);

  const currentCard = activeQueue[0] ?? null;

  const speakTerm = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-US";
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech errors
    }
  }, []);

  useEffect(() => {
    if (!currentCard || !settings.autoPronounce) return;
    const stage = detectCardStage(currentCard);
    if (stage === "receptive" || flipped) {
      speakTerm(currentCard.term);
    }
  }, [currentCard, flipped, settings.autoPronounce, speakTerm]);

  const handleGrade = useCallback(
    async (rating: FsrsRating) => {
      if (!currentCard || busy) return;
      setBusy(true);
      try {
        const res = await fetch("/api/vocab/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: currentCard.id,
            rating,
            reviewKind: mode === "pre_sleep" ? "pre_sleep" : "fsrs",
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
          setSpellingInput("");
          setSpellingChecked(null);
          setLeechDraft("");
          await onRefresh();
        }
      } finally {
        setBusy(false);
      }
    },
    [currentCard, busy, mode, activeQueue.length, onRefresh]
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

  const leechTotal = cards.filter((c) => c.fsrsLapses >= 3).length;

  return (
    <div className="space-y-4">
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
              setMode("pre_sleep");
              setFlipped(false);
              setCompletedSessionIds(new Set());
              setRequeuedIds([]);
            }}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
              mode === "pre_sleep"
                ? "border-[#111111] bg-[#1E293B] text-white"
                : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
            }`}
          >
            <MoonStar className="w-3.5 h-3.5 text-[#FACC15]" />
            Pre-Sleep Pass ({preSleepCardIds.length})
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

      {/* Active Flashcard */}
      {!currentCard ? (
        <div className="card-featured bg-white p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
          <h3 className="text-lg font-extrabold text-[#111111]">
            {mode === "daily"
              ? "FSRS-6 Zero-Inbox Achieved!"
              : mode === "pre_sleep"
                ? "Pre-Sleep Sleep-Sandwich Complete!"
                : "No Leeches to Repair!"}
          </h3>
          <p className="text-xs text-[#52525B] max-w-md mx-auto">
            {mode === "daily"
              ? "You cleared all due FSRS reviews and today's anti-interference new-word drip. Head to Written Output Lab (7d+) or call it a day!"
              : mode === "pre_sleep"
                ? "Today's new and missed words are primed for overnight NREM sleep-spindle consolidation."
                : "Every card in your deck is below the 3-lapse leech threshold."}
          </p>
        </div>
      ) : (
        (() => {
          const stage = detectCardStage(currentCard);
          const contrastOpen = isContrastUnlocked(currentCard);
          const fsrsCard = hydrateFsrsState(currentCard);
          const previews = previewFsrsIntervals(
            fsrsCard,
            settings.desiredRetention
          );
          const isNew = currentCard.fsrsState === 0;

          return (
            <section className="card-ink bg-white p-5 sm:p-7 space-y-5">
              {/* Top Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <span
                    className={`border px-2 py-0.5 font-extrabold ${
                      isNew
                        ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                        : "border-[#111111] bg-[#FACC15] text-[#111111]"
                    }`}
                  >
                    {isNew ? "NEW DRIP" : `FSRS S:${fsrsCard.stability.toFixed(1)}d`}
                  </span>
                  <span className="border border-[#111111] bg-[#111111] px-2 py-0.5 font-bold text-white uppercase">
                    {stage === "receptive"
                      ? "Stage 1: Receptive (Days 1–3)"
                      : "Stage 2: Productive Cloze"}
                  </span>
                  <span className="border border-[#D4D4CE] bg-[#FBFBF8] px-2 py-0.5 font-bold text-[#111111] uppercase">
                    {currentCard.category} · {currentCard.partOfSpeech}
                  </span>
                  {currentCard.examTag && (
                    <span className="border border-[#111111] bg-[#FEF9C3] px-2 py-0.5 font-bold">
                      {currentCard.examTag}
                    </span>
                  )}
                  {currentCard.fsrsLapses >= 3 && (
                    <span className="border border-[#DC2626] bg-[#FEE2E2] px-2 py-0.5 font-extrabold text-[#991B1B]">
                      LEECH ({currentCard.fsrsLapses}×)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 font-mono text-xs text-[#52525B]">
                  <button
                    type="button"
                    onClick={() => speakTerm(currentCard.term)}
                    className="inline-flex items-center gap-1 border border-[#111111] bg-white px-2 py-1 text-[11px] font-bold text-[#111111] cursor-pointer hover:bg-[#F4F4F0]"
                    title="Pronounce aloud (Phonological loop)"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#16A34A]" />
                    Speak
                  </button>
                  <span>{activeQueue.length} left</span>
                </div>
              </div>

              {/* Card Front */}
              {stage === "receptive" ? (
                <div className="space-y-3">
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
                    {currentCard.term}
                  </div>
                  <p className="text-sm sm:text-base text-[#111111] leading-relaxed bg-[#FBFBF8] border border-[#E4E4DF] p-4">
                    {renderContextBold(
                      currentCard.contextSentence,
                      currentCard.term
                    )}
                  </p>
                  {!flipped && (
                    <p className="text-xs font-mono text-[#52525B]">
                      Say the English word + recall its Bangla meaning aloud before flipping (Retrieval Priming).
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="border border-[#111111] bg-[#ECFDF3] px-3 py-2 text-xs font-bangla">
                    <span className="font-mono font-bold text-[#15803D] mr-2">
                      CUE:
                    </span>
                    <strong className="text-sm text-[#111111]">
                      {currentCard.meaningBn}
                    </strong>
                    <span className="ml-2 text-[#52525B]">
                      ({currentCard.partOfSpeech})
                    </span>
                  </div>
                  <p className="text-base sm:text-lg font-semibold text-[#111111] leading-relaxed bg-[#FBFBF8] border border-[#E4E4DF] p-4">
                    {renderClozeFront(currentCard.clozeSentence)}
                  </p>

                  {!flipped && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={spellingInput}
                        onChange={(e) => {
                          setSpellingInput(e.target.value);
                          setSpellingChecked(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const ok =
                              normalizeVocabTerm(spellingInput) ===
                              currentCard.termNormalized;
                            setSpellingChecked(ok);
                            setFlipped(true);
                          }
                        }}
                        placeholder="Type exact English word / spelling (Enter to check)..."
                        className="input-minimal font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const ok =
                            normalizeVocabTerm(spellingInput) ===
                            currentCard.termNormalized;
                          setSpellingChecked(ok);
                          setFlipped(true);
                        }}
                        className="btn-outline-ink px-4 py-2 text-xs shrink-0"
                      >
                        Check Spelling
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Flip Button or Answer Reveal */}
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
                  {spellingChecked !== null && (
                    <div
                      className={`border px-3 py-2 font-mono text-xs font-bold ${
                        spellingChecked
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                          : "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                      }`}
                    >
                      {spellingChecked
                        ? `✓ Exact spelling matched: "${currentCard.term}"`
                        : `✗ You typed "${spellingInput || "—"}" → Exact: "${currentCard.term}"`}
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="border border-[#111111] bg-[#ECFDF3] p-3.5">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#15803D]">
                        Target &amp; Bangla Meaning
                      </div>
                      <div className="mt-1 text-lg font-extrabold text-[#111111]">
                        {currentCard.term}
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-[#14532D] font-bangla">
                        {currentCard.meaningBn}
                      </div>
                      <p className="mt-1.5 text-xs text-[#3F3F46]">
                        {currentCard.nuanceEn}
                      </p>
                    </div>

                    <div className="border border-[#111111] bg-[#FBFBF8] p-3.5 space-y-2">
                      <div>
                        <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                          Collocation Chunks
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {currentCard.collocations.length > 0 ? (
                            currentCard.collocations.map((col, i) => (
                              <span
                                key={i}
                                className="border border-[#111111] bg-white px-2 py-0.5 font-mono text-[10px] font-bold"
                              >
                                {col}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-[#71717A]">
                              Use in a formal BCS sentence
                            </span>
                          )}
                        </div>
                      </div>

                      {currentCard.morphologyNote && (
                        <div className="text-xs text-[#111111]">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#16A34A]">
                            Morphology:{" "}
                          </span>
                          {currentCard.morphologyNote}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 7-Day Synonym & Synform Lock */}
                  {currentCard.contrast && (
                    <div
                      className={`border p-3 text-xs ${
                        contrastOpen
                          ? "border-[#2563EB] bg-[#EFF6FF]"
                          : "border-[#D4D4CE] bg-[#F4F4F0] text-[#52525B]"
                      }`}
                    >
                      {contrastOpen ? (
                        <div className="space-y-1">
                          <div className="font-mono text-[10px] font-bold uppercase text-[#1E3A8A]">
                            ★ Mature Contrast Unlocked (Stability ≥ 7d)
                          </div>
                          {currentCard.contrast.synonyms.length > 0 && (
                            <div>
                              <strong>Synonyms:</strong>{" "}
                              {currentCard.contrast.synonyms.join(", ")}
                            </div>
                          )}
                          {currentCard.contrast.antonyms.length > 0 && (
                            <div>
                              <strong>Antonyms:</strong>{" "}
                              {currentCard.contrast.antonyms.join(", ")}
                            </div>
                          )}
                          {currentCard.contrast.synformWarning && (
                            <div className="font-mono text-[11px] font-bold text-[#B91C1C]">
                              ⚠ Synform Trap: {currentCard.contrast.synformWarning}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="font-mono text-[11px]">
                          🔒 Synonym/Antonym Contrast locked until Stability ≥ 7d (prevents semantic-cluster interference).
                        </div>
                      )}
                    </div>
                  )}

                  {/* Leech Hook Editor (3+ lapses) */}
                  {(currentCard.fsrsLapses >= 3 || currentCard.leechHookMd) && (
                    <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 space-y-2">
                      <div className="font-mono text-[10px] font-extrabold text-[#991B1B] uppercase flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Leech Dual-Coding / Keyword Hook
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
                          placeholder="Add vivid mental image or contrast hook..."
                          className="input-minimal text-xs"
                        />
                        <button
                          type="button"
                          disabled={savingHook || !leechDraft.trim()}
                          onClick={async () => {
                            setSavingHook(true);
                            try {
                              await fetch(`/api/vocab/cards/${currentCard.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ leechHookMd: leechDraft }),
                              });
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
                          sub: mode === "pre_sleep" ? "Re-queue" : `${previews.again}d · Re-queue`,
                          cls: "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA]",
                        },
                        {
                          rating: "hard" as FsrsRating,
                          label: "2 · Hard (Struggled)",
                          sub: mode === "pre_sleep" ? "Log" : `${previews.hard}d`,
                          cls: "border-[#D97706] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]",
                        },
                        {
                          rating: "good" as FsrsRating,
                          label: "3 · Good (Clean)",
                          sub: mode === "pre_sleep" ? "Done" : `${previews.good}d`,
                          cls: "border-[#16A34A] bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]",
                        },
                        {
                          rating: "easy" as FsrsRating,
                          label: "4 · Easy (Instant)",
                          sub: mode === "pre_sleep" ? "Done" : `${previews.easy}d`,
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
    </div>
  );
}
