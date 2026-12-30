"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Volume2,
  RotateCcw,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Wrench,
  Eye,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type { RatingValue } from "@/lib/bcs/fsrs6";
import type { StudyQueueItemDTO } from "@/lib/bcs/types";

interface FsrsFlashcardStageProps {
  queue: StudyQueueItemDTO[];
  queueCounts: {
    learningDue: number;
    reviewDue: number;
    newAvailable: number;
    totalOverdueReviews: number;
  };
  canUndoToday: boolean;
  onRefresh: () => Promise<void>;
  onSeedStarter: () => Promise<void>;
  seedingStarter: boolean;
}

function speakWord(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-GB";
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

export function FsrsFlashcardStage({
  queue,
  queueCounts,
  canUndoToday,
  onRefresh,
  onSeedStarter,
  seedingStarter,
}: FsrsFlashcardStageProps) {
  const topCard = queue[0] ?? null;
  const [revealed, setRevealed] = useState(false);
  const [hideIntervals, setHideIntervals] = useState(false);
  const [peekSynAnt, setPeekSynAnt] = useState(false);
  const [typedSpelling, setTypedSpelling] = useState("");
  const [grading, setGrading] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Leech surgery inline drawer
  const [surgeryOpen, setSurgeryOpen] = useState(false);
  const [surgeryScene, setSurgeryScene] = useState("");
  const [surgerySentence, setSurgerySentence] = useState("");
  const [surgeryNote, setSurgeryNote] = useState("");
  const [savingSurgery, setSavingSurgery] = useState(false);

  const cardShownAtRef = useRef<number>(0);

  useEffect(() => {
    cardShownAtRef.current = Date.now();
  }, [topCard?.cardId]);

  const handleGrade = useCallback(
    async (rating: RatingValue) => {
      if (!topCard || grading) return;
      setGrading(true);
      setErrorMsg(null);
      const durationMs = Math.min(
        60000,
        Math.max(0, Date.now() - cardShownAtRef.current)
      );

      try {
        const res = await fetch("/api/bcs/vocab/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: topCard.cardId,
            rating,
            durationMs,
            expectedReps: topCard.reps,
            reviewedAtClient: new Date().toISOString(),
          }),
        });
        if (res.status === 409) {
          setRevealed(false);
          setPeekSynAnt(false);
          setTypedSpelling("");
          setSurgeryOpen(false);
          await onRefresh();
          return;
        }
        if (!res.ok) {
          const d = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(d.error ?? "Could not save review.");
        }
        setRevealed(false);
        setPeekSynAnt(false);
        setTypedSpelling("");
        setSurgeryOpen(false);
        await onRefresh();
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to save review."
        );
      } finally {
        setGrading(false);
      }
    },
    [topCard, grading, onRefresh]
  );

  const handleUndo = useCallback(async () => {
    if (!canUndoToday || undoing) return;
    setUndoing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bcs/vocab/review/undo", { method: "POST" });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Could not undo.");
      }
      setRevealed(false);
      setPeekSynAnt(false);
      setTypedSpelling("");
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Undo failed.");
    } finally {
      setUndoing(false);
    }
  }, [canUndoToday, undoing, onRefresh]);

  // Keyboard shortcuts: Space to reveal, 1/2/3/4 to grade (safely ignored inside inputs!)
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
      if (!topCard || grading || surgeryOpen) return;

      if (e.code === "Space" && !revealed) {
        e.preventDefault();
        setRevealed(true);
        return;
      }
      if (revealed) {
        if (e.key === "1") void handleGrade(1);
        else if (e.key === "2") void handleGrade(2);
        else if (e.key === "3") void handleGrade(3);
        else if (e.key === "4") void handleGrade(4);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [topCard, revealed, grading, surgeryOpen, handleGrade]);

  async function handleSaveSurgery(e: React.FormEvent) {
    e.preventDefault();
    if (!topCard || savingSurgery) return;
    setSavingSurgery(true);
    try {
      const res = await fetch(`/api/bcs/vocab/notes/${topCard.noteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentalSceneBd: surgeryScene.trim() || null,
          contextSentence: surgerySentence.trim() || topCard.note.contextSentence,
          khataNote: surgeryNote.trim() || null,
          clearLeechSurgery: true,
        }),
      });
      if (res.ok) {
        setSurgeryOpen(false);
        await onRefresh();
      }
    } finally {
      setSavingSurgery(false);
    }
  }

  if (!topCard) {
    return (
      <section className="card-featured bg-white p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 mx-auto border-2 border-[#111111] bg-[#ECFDF3] flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
        </div>
        <div>
          <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
            FSRS-6 QUEUE CLEAR
          </span>
          <h2 className="text-xl font-extrabold text-[#111111] mt-2">
            All Due Flashcards Cleared!
          </h2>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-md mx-auto">
            Add today&apos;s words from your physical Note Khata below, or move
            on to Note Khata Strengthening, Original BCS Sentences, and 3/2/1
            Speaking.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {canUndoToday && (
            <button
              type="button"
              disabled={undoing}
              onClick={() => void handleUndo()}
              className="btn-secondary px-4 py-2 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo Last Review</span>
            </button>
          )}
          <button
            type="button"
            disabled={seedingStarter}
            onClick={() => void onSeedStarter()}
            className="btn-outline-ink px-4 py-2 text-xs"
          >
            {seedingStarter ? (
              <AlMuflihSpinner size="xs" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
            )}
            <span>Load 4 Sample BCS Words</span>
          </button>
        </div>
      </section>
    );
  }

  const isSpellingCard = topCard.cardKind === "receptive_type";
  const isCollocationCard = topCard.cardKind === "active_collocation";
  const isPrepositionCard =
    topCard.note.receptiveMode === "preposition_cloze" &&
    topCard.cardKind === "receptive_context";

  const synonymUnlocked =
    topCard.stability !== null && topCard.stability >= 14.0;

  const wf = topCard.note.wordFamily;
  const hasWordFamily = Boolean(wf.noun || wf.verb || wf.adj || wf.adv);

  const spellingMatch =
    typedSpelling.trim().toLowerCase() ===
    topCard.note.headword.trim().toLowerCase();

  const stateBadge =
    topCard.state === 0
      ? {
          label: "NEW",
          cls: "bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]",
        }
      : topCard.state === 1
      ? {
          label: `LEARNING (${topCard.step === 0 ? "1m" : "10m"})`,
          cls: "bg-[#FFFDF0] border-[#CA8A04] text-[#854D0E]",
        }
      : topCard.state === 3
      ? {
          label: "RELEARNING (10m)",
          cls: "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]",
        }
      : {
          label: "REVIEW",
          cls: "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]",
        };

  return (
    <section className="card-featured bg-white overflow-hidden">
      {/* Queue Status Header */}
      <div className="bg-[#111111] text-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-bold">
          <span className="px-2 py-0.5 bg-[#16A34A] text-white">
            FSRS-6 REVIEW
          </span>
          <span className="text-[#FACC15]">
            Learn: {queueCounts.learningDue}
          </span>
          <span>·</span>
          <span className="text-[#4ADE80]">Due: {queueCounts.reviewDue}</span>
          <span>·</span>
          <span>New: {queueCounts.newAvailable}</span>
        </div>

        <div className="flex items-center gap-2">
          {canUndoToday && (
            <button
              type="button"
              disabled={undoing}
              onClick={() => void handleUndo()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold border border-white/30 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Undo</span>
            </button>
          )}
        </div>
      </div>

      {/* Leech Surgery Warning Banner */}
      {topCard.needsLeechSurgery && (
        <div className="bg-[#FEF9C3] border-b-2 border-[#111111] px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#111111]">
            <AlertTriangle className="w-4 h-4 text-[#CA8A04] shrink-0" />
            <span>
              Leech Surgery Needed ({topCard.lapses} lapses) — Add a vivid
              Bangladesh scene &amp; rewrite the sentence!
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSurgeryScene(topCard.note.mentalSceneBd ?? "");
              setSurgerySentence(topCard.note.contextSentence);
              setSurgeryNote(topCard.note.khataNote ?? "");
              setSurgeryOpen((p) => !p);
            }}
            className="inline-flex items-center gap-1 px-3 py-1 bg-[#111111] text-[#FACC15] text-[11px] font-mono font-bold cursor-pointer"
          >
            <Wrench className="w-3 h-3" />
            <span>{surgeryOpen ? "Close Surgery" : "Repair Card"}</span>
          </button>
        </div>
      )}

      {surgeryOpen && (
        <form
          onSubmit={handleSaveSurgery}
          className="p-4 sm:p-5 bg-[#FFFDF0] border-b-2 border-[#111111] space-y-3"
        >
          <div className="text-xs font-mono font-extrabold uppercase text-[#111111]">
            Leech Surgery for &ldquo;{topCard.note.headword}&rdquo;
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Vivid Bangladesh Mental Scene
              </label>
              <input
                value={surgeryScene}
                onChange={(e) => setSurgeryScene(e.target.value)}
                placeholder="e.g. Dhaka drainage pumps clearing floodwater"
                className="input-minimal text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Personal Khata Tip
              </label>
              <input
                value={surgeryNote}
                onChange={(e) => setSurgeryNote(e.target.value)}
                placeholder="e.g. Preposition or root cue"
                className="input-minimal text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Clearer Context Sentence
            </label>
            <input
              value={surgerySentence}
              onChange={(e) => setSurgerySentence(e.target.value)}
              required
              className="input-minimal text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={savingSurgery}
            className="btn-primary px-4 py-1.5 text-xs"
          >
            {savingSurgery ? "Saving..." : "Save Repair & Clear Leech Flag"}
          </button>
        </form>
      )}

      {/* Card Body */}
      <div className="p-5 sm:p-7 space-y-5">
        {/* Card Meta Tags */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`px-2 py-0.5 text-[10px] font-mono font-bold border ${stateBadge.cls}`}
            >
              {stateBadge.label}
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FBFBF8] border border-[#111111]">
              {isCollocationCard
                ? "TIER A • COLLOCATION RECALL (2/2)"
                : topCard.cardKind === "active_cloze"
                ? "TIER A • ACTIVE CLOZE (1/2)"
                : isSpellingCard
                ? "TIER B • SPELLING TYPE-IN"
                : isPrepositionCard
                ? "TIER B • PREPOSITION CLOZE"
                : "TIER B • EXAM RECOGNITION"}
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#ECFDF3] border border-[#16A34A] text-[#15803D]">
              {topCard.note.partOfSpeech}
            </span>
            {topCard.note.isUncountable && (
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C]">
                [U] Uncountable
              </span>
            )}
            {topCard.note.tags.map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 text-[10px] font-mono text-[#52525B] bg-[#F4F4F0] border border-[#E4E4DF]"
              >
                {t}
              </span>
            ))}
          </div>

          {topCard.stability !== null && (
            <span className="text-[11px] font-mono text-[#52525B]">
              S: {topCard.stability.toFixed(1)}d · D:{" "}
              {(topCard.difficulty ?? 5).toFixed(1)} · R:{" "}
              {Math.round(topCard.retrievability * 100)}%
            </span>
          )}
        </div>

        {/* PROMPT VIEW */}
        <div className="p-5 sm:p-6 bg-[#FBFBF8] border-2 border-[#111111] space-y-3">
          {isCollocationCard ? (
            <>
              <div className="text-[11px] font-mono uppercase text-[#52525B]">
                Recall the English collocation chunk:
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-[#111111] font-bangla">
                {topCard.note.collocationPromptBn}
              </p>
            </>
          ) : isSpellingCard ? (
            <>
              <div className="text-[11px] font-mono uppercase text-[#52525B]">
                Type the exact English spelling:
              </div>
              <p className="text-lg sm:text-xl font-extrabold text-[#111111] font-bangla">
                {topCard.note.banglaMeaning}
              </p>
              {topCard.note.englishMeaning && (
                <p className="text-xs text-[#52525B]">
                  {topCard.note.englishMeaning}
                </p>
              )}
              <p className="text-sm text-[#111111] italic">
                &ldquo;{topCard.note.clozePromptSentence}&rdquo;
              </p>
              {!revealed && (
                <div className="pt-2 flex gap-2">
                  <input
                    type="text"
                    value={typedSpelling}
                    onChange={(e) => setTypedSpelling(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        setRevealed(true);
                      }
                    }}
                    placeholder="Type exact spelling and press Enter..."
                    autoFocus
                    className="input-minimal font-mono text-sm"
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <div className="text-[11px] font-mono uppercase text-[#52525B]">
                {topCard.note.tier === "active"
                  ? "Produce the missing word aloud:"
                  : isPrepositionCard
                  ? "Fill the exact preposition:"
                  : "Recall the meaning in context:"}
              </div>
              <p className="text-lg sm:text-xl font-bold text-[#111111] leading-relaxed">
                {topCard.note.tier === "active" || isPrepositionCard
                  ? topCard.note.clozePromptSentence
                  : topCard.note.contextSentence}
              </p>
              {(topCard.note.tier === "active" || isPrepositionCard) && (
                <p className="text-sm font-bold text-[#15803D] font-bangla">
                  Clue: [{topCard.note.banglaMeaning}]
                </p>
              )}
            </>
          )}
        </div>

        {/* REVEAL BUTTON OR ANSWER VIEW */}
        {!revealed ? (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="btn-primary w-full sm:w-auto px-10 py-3 text-sm"
            >
              <Eye className="w-4 h-4" />
              <span>Show Answer (Space)</span>
            </button>
            <span className="text-[11px] font-mono text-[#52525B]">
              Speak the English word &amp; sentence softly aloud before checking
            </span>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Answer Card */}
            <div className="p-5 bg-[#ECFDF3] border-2 border-[#16A34A] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-2xl font-extrabold text-[#111111]">
                      {topCard.note.headword}
                    </h3>
                    <button
                      type="button"
                      onClick={() => speakWord(topCard.note.headword)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#111111] text-xs font-mono font-bold hover:bg-[#111111] hover:text-white cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </button>
                    <a
                      href={`https://youglish.com/pronounce/${encodeURIComponent(
                        topCard.note.headword
                      )}/english`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#111111] text-xs font-mono font-bold hover:bg-[#16A34A] hover:text-white"
                    >
                      <span>YouGlish</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-sm font-bold text-[#15803D] font-bangla mt-1">
                    {topCard.note.banglaMeaning}
                    {topCard.note.englishMeaning
                      ? ` — ${topCard.note.englishMeaning}`
                      : ""}
                  </p>
                </div>
              </div>

              {isSpellingCard && typedSpelling.trim().length > 0 && (
                <div
                  className={`p-2.5 border text-xs font-mono font-bold ${
                    spellingMatch
                      ? "bg-white border-[#16A34A] text-[#15803D]"
                      : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
                  }`}
                >
                  You typed: &ldquo;{typedSpelling}&rdquo; →{" "}
                  {spellingMatch
                    ? "EXACT MATCH ✓"
                    : `Correct: "${topCard.note.headword}"`}
                </div>
              )}

              <p className="text-sm text-[#111111] bg-white p-3 border border-[#E4E4DF]">
                {topCard.note.contextSentence}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {topCard.note.collocations.length > 0 && (
                  <div className="bg-white p-3 border border-[#E4E4DF]">
                    <div className="font-mono text-[10px] uppercase text-[#52525B] mb-1">
                      Natural Collocations
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {topCard.note.collocations.map((col) => (
                        <span
                          key={col}
                          className="px-2 py-0.5 bg-[#FBFBF8] border border-[#111111] font-semibold"
                        >
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {hasWordFamily && (
                  <div className="bg-white p-3 border border-[#E4E4DF]">
                    <div className="font-mono text-[10px] uppercase text-[#52525B] mb-1">
                      Word Family (Written Grid)
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px]">
                      {wf.noun && <span>N: {wf.noun}</span>}
                      {wf.verb && <span>V: {wf.verb}</span>}
                      {wf.adj && <span>Adj: {wf.adj}</span>}
                      {wf.adv && <span>Adv: {wf.adv}</span>}
                    </div>
                  </div>
                )}
              </div>

              {(topCard.note.mentalSceneBd || topCard.note.khataNote) && (
                <div className="bg-[#FFFDF0] p-3 border border-[#111111] text-xs space-y-1">
                  {topCard.note.mentalSceneBd && (
                    <div>
                      <strong className="font-mono text-[10px] uppercase text-[#15803D]">
                        BD Mental Scene:{" "}
                      </strong>
                      <span>{topCard.note.mentalSceneBd}</span>
                    </div>
                  )}
                  {topCard.note.khataNote && (
                    <div>
                      <strong className="font-mono text-[10px] uppercase text-[#111111]">
                        Khata Note:{" "}
                      </strong>
                      <span>{topCard.note.khataNote}</span>
                    </div>
                  )}
                </div>
              )}

              {(topCard.note.anchorSynonym || topCard.note.anchorAntonym) && (
                <div className="p-3 bg-white border border-[#E4E4DF] text-[11px] font-mono space-y-1.5">
                  {synonymUnlocked || peekSynAnt ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-3 text-[#111111]">
                        {topCard.note.anchorSynonym && (
                          <span>
                            <strong className="text-[#15803D]">
                              BCS Syn:
                            </strong>{" "}
                            {topCard.note.anchorSynonym}
                          </span>
                        )}
                        {topCard.note.anchorAntonym && (
                          <span>
                            <strong className="text-[#B91C1C]">
                              BCS Ant:
                            </strong>{" "}
                            {topCard.note.anchorAntonym}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-[#15803D] font-bold">
                        {synonymUnlocked
                          ? "Unlocked (14d+ stability)"
                          : "Peeking for Khata"}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[#52525B]">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="w-3 h-3" />
                        <span>
                          Syn / Ant hidden until 14d stability (prevents
                          synonym-list confusion)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setPeekSynAnt(true)}
                        className="px-2 py-0.5 border border-[#111111] bg-[#FBFBF8] text-[#111111] font-bold hover:bg-[#111111] hover:text-white cursor-pointer"
                      >
                        Peek for Khata
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626] text-xs text-[#B91C1C]">
                {errorMsg}
              </div>
            )}

            {/* Honest Grading Reminder + 4 Honest FSRS-6 Grading Buttons */}
            <div className="text-[11px] font-mono text-[#52525B] flex flex-wrap items-center justify-between gap-2">
              <span>
                Honest FSRS-6 Rule: Forgot or wrong spelling/preposition? Press{" "}
                <strong className="text-[#B91C1C]">1 · Again</strong> — never
                press Hard when you forgot!
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHideIntervals((v) => !v)}
                  className="px-2 py-0.5 border border-[#111111] bg-white text-[#111111] text-[10px] font-bold hover:bg-[#FBFBF8] cursor-pointer"
                >
                  {hideIntervals ? "Show Intervals" : "Hide Intervals"}
                </button>
                <span className="text-[10px]">Keys: 1 / 2 / 3 / 4</span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  {
                    r: 1 as RatingValue,
                    title: "1 · Again",
                    sub: "Forgot",
                    cls: "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C] hover:bg-[#DC2626] hover:text-white",
                  },
                  {
                    r: 2 as RatingValue,
                    title: "2 · Hard",
                    sub: "Recalled (effortful)",
                    cls: "bg-[#FFFDF0] border-[#111111] text-[#111111] hover:bg-[#FACC15]",
                  },
                  {
                    r: 3 as RatingValue,
                    title: "3 · Good",
                    sub: "Normal recall",
                    cls: "bg-[#ECFDF3] border-[#16A34A] text-[#15803D] hover:bg-[#16A34A] hover:text-white",
                  },
                  {
                    r: 4 as RatingValue,
                    title: "4 · Easy",
                    sub: "Instant",
                    cls: "bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] hover:bg-[#2563EB] hover:text-white",
                  },
                ] as const
              ).map((btn) => {
                const p = topCard.previews[btn.r];
                return (
                  <button
                    key={btn.r}
                    type="button"
                    disabled={grading}
                    onClick={() => void handleGrade(btn.r)}
                    className={`p-3 border-2 text-center cursor-pointer transition-colors disabled:opacity-50 ${btn.cls}`}
                  >
                    <div className="text-xs font-mono font-extrabold">
                      {btn.title}
                    </div>
                    <div className="text-sm font-mono font-extrabold mt-0.5">
                      {hideIntervals ? "—" : p.intervalText}
                    </div>
                    <div className="text-[10px] opacity-80">{btn.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
