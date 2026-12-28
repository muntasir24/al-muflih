"use client";

import { useMemo, useState } from "react";
import {
  PenLine,
  Copy,
  Check,
  CheckCircle2,
  Eye,
  NotebookPen,
} from "lucide-react";
import {
  buildDailySentenceAuditPrompt,
  buildWeekendWrittenDrillPrompt,
  L1_INTERFERENCE_CHECKS,
  type BcsPhaseSpec,
  type DailyVocabLogDTO,
  type MfoSentenceItem,
  type SentenceTargetNoteDTO,
  type VocabNoteDTO,
} from "@/lib/bcs/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface FourStrandsRoutineProps {
  phase: BcsPhaseSpec;
  dailyLog: DailyVocabLogDTO;
  todayLogical: string;
  allNotes: VocabNoteDTO[];
  todayUploadedNotes: SentenceTargetNoteDTO[];
  todayActiveNotes: SentenceTargetNoteDTO[];
  onPatchDailyLog: (patch: Partial<DailyVocabLogDTO>) => void;
}

export function FourStrandsRoutine({
  phase,
  dailyLog,
  todayLogical,
  allNotes,
  todayUploadedNotes,
  todayActiveNotes,
  onPatchDailyLog,
}: FourStrandsRoutineProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const [copiedPrompt, setCopiedPrompt] = useState<string | null>(null);
  const [l1Checked, setL1Checked] = useState<Record<string, boolean>>({});
  const [revealedDrillIds, setRevealedDrillIds] = useState<
    Record<string, boolean>
  >({});

  // Strand 3 state: Active 4 (15-18m Strategy) vs All Today's Words + Antonym Mode
  const [sentenceScope, setSentenceScope] = useState<"active" | "all_today">(
    "active"
  );
  const [antonymMode, setAntonymMode] = useState(false);

  // Build live target note list for Strand 3 so newly uploaded words appear immediately
  const targetSlots = Math.max(1, Math.min(4, phase.dailyActiveWords || 4));

  const targetNotes = useMemo<SentenceTargetNoteDTO[]>(() => {
    if (sentenceScope === "all_today" && todayUploadedNotes.length > 0) {
      return todayUploadedNotes;
    }

    const picked: SentenceTargetNoteDTO[] = [];
    const seenIds = new Set<string>();

    // 1. Prioritize today's uploaded Active words
    for (const n of todayUploadedNotes) {
      if (n.tier === "active" && !seenIds.has(n.id)) {
        seenIds.add(n.id);
        picked.push(n);
      }
    }
    // 2. Fill up to targetSlots (4) from recent Active words
    for (const n of todayActiveNotes) {
      if (picked.length >= targetSlots) break;
      if (!seenIds.has(n.id)) {
        seenIds.add(n.id);
        picked.push(n);
      }
    }
    // 3. Fallback to today's Receptive words if fewer than targetSlots Active words exist
    for (const n of todayUploadedNotes) {
      if (picked.length >= targetSlots) break;
      if (!seenIds.has(n.id)) {
        seenIds.add(n.id);
        picked.push(n);
      }
    }
    return picked;
  }, [sentenceScope, todayUploadedNotes, todayActiveNotes, targetSlots]);

  const sentenceRows = useMemo(() => {
    const saved = dailyLog.mfoSentences.filter(
      (s) => !(/^Word \d+$/i.test(s.headword) && !s.draftSentence.trim())
    );

    if (targetNotes.length === 0) {
      return Array.from({ length: targetSlots }, (_, i) => {
        const existing = saved[i];
        return {
          noteId: existing?.noteId,
          headword: existing?.headword ?? `Word ${i + 1}`,
          collocationUsed: existing?.collocationUsed ?? "",
          draftSentence: existing?.draftSentence ?? "",
          correctedSentence: existing?.correctedSentence ?? "",
          feedbackNote: existing?.feedbackNote ?? "",
          l1AuditPassed: existing?.l1AuditPassed ?? false,
          meta: null as SentenceTargetNoteDTO | null,
        };
      });
    }

    return targetNotes.map((note) => {
      const existing = saved.find(
        (s) =>
          (s.noteId && s.noteId === note.id) ||
          s.headword.trim().toLowerCase() === note.headword.trim().toLowerCase()
      );
      return {
        noteId: note.id,
        headword: note.headword,
        collocationUsed:
          existing?.collocationUsed || note.collocations[0] || "",
        draftSentence: existing?.draftSentence ?? "",
        correctedSentence: existing?.correctedSentence ?? "",
        feedbackNote: existing?.feedbackNote ?? "",
        l1AuditPassed: existing?.l1AuditPassed ?? false,
        meta: note,
      };
    });
  }, [targetNotes, dailyLog.mfoSentences, targetSlots]);

  function commitMergedSentences(updatedSubset: MfoSentenceItem[]) {
    const cleanedExisting = dailyLog.mfoSentences.filter(
      (s) => !(/^Word \d+$/i.test(s.headword) && !s.draftSentence.trim())
    );
    const merged = [...cleanedExisting];

    for (const item of updatedSubset) {
      const idx = merged.findIndex(
        (m) =>
          (item.noteId && m.noteId === item.noteId) ||
          m.headword.trim().toLowerCase() === item.headword.trim().toLowerCase()
      );
      if (idx >= 0) {
        merged[idx] = item;
      } else {
        merged.push(item);
      }
    }
    onPatchDailyLog({ mfoSentences: merged });
  }

  function updateSentenceRow(idx: number, patch: Partial<MfoSentenceItem>) {
    const current = sentenceRows[idx];
    if (!current) return;
    const nextItem: MfoSentenceItem = {
      noteId: current.noteId,
      headword: patch.headword ?? current.headword,
      collocationUsed: patch.collocationUsed ?? current.collocationUsed,
      draftSentence: patch.draftSentence ?? current.draftSentence,
      correctedSentence: patch.correctedSentence ?? current.correctedSentence,
      feedbackNote: patch.feedbackNote ?? current.feedbackNote,
      l1AuditPassed: patch.l1AuditPassed ?? current.l1AuditPassed,
    };
    commitMergedSentences([nextItem]);
  }

  const todayKhataNotes = useMemo(
    () => allNotes.filter((n) => n.createdLogDate === todayLogical),
    [allNotes, todayLogical]
  );

  const matureSynAntNotes = useMemo(
    () =>
      allNotes
        .filter(
          (n) =>
            n.minStability !== null &&
            n.minStability >= 14 &&
            Boolean(n.anchorSynonym || n.anchorAntonym)
        )
        .slice(0, 6),
    [allNotes]
  );

  const drillNotes =
    matureSynAntNotes.length > 0 ? matureSynAntNotes : todayKhataNotes.slice(0, 6);
  const isMatureDrill = matureSynAntNotes.length > 0;

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPrompt(key);
      setTimeout(() => setCopiedPrompt(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  if (dailyLog.neverMissZeroMode) {
    return (
      <section className="card-crisp bg-[#FFFDF0] p-5 text-center space-y-2">
        <span className="badge-yellow text-[10px] font-mono px-2.5 py-0.5 border border-[#111111]">
          10-MIN &ldquo;NEVER MISS ZERO&rdquo; MODE ACTIVE
        </span>
        <p className="text-xs sm:text-sm text-[#111111] font-semibold">
          Blocks 2–3 are paused today so you can protect your streak with just
          your due FSRS-6 reviews!
        </p>
      </section>
    );
  }

  if (dailyLog.isWeekendSwap) {
    return (
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <PenLine className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold uppercase">
              WEEKEND WRITTEN CONSOLIDATION • 25–30M BCS WRITTEN DRILL
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.weekendWrittenDrillDone}
              onChange={() =>
                onPatchDailyLog({
                  weekendWrittenDrillDone: !dailyLog.weekendWrittenDrillDone,
                })
              }
              className="w-4 h-4 accent-[#16A34A]"
            />
            <span>Mark Written Drill Done</span>
          </label>
        </div>

        <div className="p-3 bg-[#FFFDF0] border border-[#111111] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bangla">
          <div>
            <strong>{isEn ? "Step 1:" : "ধাপ ১:"}</strong>{" "}
            {isEn
              ? "Pick 100w Summary, 150w Paragraph, or 5-Line Translation below."
              : "নিচে থেকে ১০০ শব্দের সামারি, ১৫০ শব্দের প্যারাগ্রাফ বা ৫ লাইন অনুবাদ বাছাই করুন।"}
          </div>
          <div>
            <strong>{isEn ? "Step 2:" : "ধাপ ২:"}</strong>{" "}
            {isEn
              ? "Write your draft using this week's active words (on paper or below)."
              : "এই সপ্তাহের শেখা শব্দ ব্যবহার করে খাতায় বা নিচের বক্সে লিখুন।"}
          </div>
          <div>
            <strong>{isEn ? "Step 3:" : "ধাপ ৩:"}</strong>{" "}
            {isEn
              ? "Click Copy AI Written Check Prompt to get BPSC examiner feedback."
              : "Copy AI Written Check Prompt চেপে Gemini থেকে মূল্যায়ন নিন।"}
          </div>
        </div>

        <select
          value={dailyLog.weekendDrillType ?? "100w_summary"}
          onChange={(e) =>
            onPatchDailyLog({ weekendDrillType: e.target.value })
          }
          className="input-minimal text-xs font-mono"
        >
          <option value="100w_summary">100-Word Passage Summary</option>
          <option value="150w_paragraph">
            150-Word Paragraph (using 5 active words)
          </option>
          <option value="5line_translation">
            5-Sentence Bangla → English Editorial Translation
          </option>
        </select>

        <textarea
          rows={5}
          value={dailyLog.weekendDrillText ?? ""}
          onChange={(e) =>
            onPatchDailyLog({ weekendDrillText: e.target.value })
          }
          placeholder="Write your timed BCS Written summary, paragraph, or translation here (or note 'Completed in Khata')..."
          className="input-minimal text-xs leading-relaxed"
        />

        <button
          type="button"
          onClick={() =>
            void copyText(
              "weekendWritten",
              buildWeekendWrittenDrillPrompt(
                dailyLog.weekendDrillType,
                dailyLog.weekendDrillText,
                todayActiveNotes.map((n) => n.headword)
              )
            )
          }
          className="btn-primary px-5 py-2 text-xs"
        >
          {copiedPrompt === "weekendWritten" ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>
            {copiedPrompt === "weekendWritten"
              ? "Copied Written Check Prompt!"
              : "Copy AI Written Drill Check Prompt"}
          </span>
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* BLOCK 2: Note Khata Writing, Word Families & 14d+ Syn/Ant Strengthening */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E4E4DF]">
          <div>
            <div className="flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-[#16A34A]" />
              <span className="text-xs font-mono font-extrabold uppercase">
                BLOCK 2 • NOTE KHATA WRITING, WORD FAMILIES &amp; 14D+ SYN/ANT (
                {phase.minutesSplit.mfi} MIN)
              </span>
            </div>
            <p className="text-[11px] text-[#52525B] mt-0.5 font-bangla">
              {isEn
                ? `Step 1: Hand-copy today's words, collocations & Noun/Verb/Adj grids into your physical Note Khata. Step 2: Tap words on the right to self-test Word Families & 14d+ Synonyms/Antonyms.`
                : `ধাপ ১: বাম পাশ দেখে আজকের শব্দ, কলোকেশন ও Noun/Verb/Adj ছক নোট খাতায় লিখুন। ধাপ ২: ডান পাশে ট্যাপ করে Word Family ও ১৪ দিন+ Syn/Ant নিজে যাচাই করুন।`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="text-[#52525B]">Min:</span>
              <input
                type="number"
                min={0}
                max={120}
                value={dailyLog.mfiMinutes}
                onChange={(e) =>
                  onPatchDailyLog({
                    mfiMinutes: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="input-minimal font-mono text-xs w-16 py-1 px-2"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.mfiDone}
                onChange={() => {
                  const nextDone = !dailyLog.mfiDone;
                  onPatchDailyLog({
                    mfiDone: nextDone,
                    mfiMinutes:
                      nextDone && dailyLog.mfiMinutes === 0
                        ? phase.minutesSplit.mfi
                        : dailyLog.mfiMinutes,
                  });
                }}
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>Mark Complete</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Sub-panel A: Physical Note Khata Copy Sheet */}
          <div className="lg:col-span-7 p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#111111]">
                1. Physical Note Khata Copy Sheet ({todayKhataNotes.length}{" "}
                today)
              </span>
              <span className="text-[10px] font-mono text-[#15803D] font-bold">
                COL + N/V/ADJ + BD SCENE
              </span>
            </div>

            {todayKhataNotes.length === 0 ? (
              <p className="text-xs text-[#52525B] py-2">
                Upload today&apos;s words above — their Bangla meaning,
                collocations, word family grid, and Bangladesh mental scene will
                appear here cleanly so you can write them in your Note Khata.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {todayKhataNotes.map((n) => {
                  const wf = n.wordFamily;
                  const wfStr = [
                    wf.noun && `N:${wf.noun}`,
                    wf.verb && `V:${wf.verb}`,
                    wf.adj && `Adj:${wf.adj}`,
                    wf.adv && `Adv:${wf.adv}`,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <div
                      key={n.id}
                      className="p-2.5 bg-white border border-[#E4E4DF] text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-extrabold text-[#111111]">
                          {n.headword}{" "}
                          <span className="font-mono text-[10px] text-[#52525B]">
                            ({n.partOfSpeech})
                          </span>
                        </span>
                        <span className="font-bangla font-bold text-[#15803D]">
                          {n.banglaMeaning}
                        </span>
                      </div>
                      {n.collocations.length > 0 && (
                        <div className="text-[11px] font-mono text-[#111111]">
                          Col: {n.collocations.slice(0, 2).join(" · ")}
                        </div>
                      )}
                      {wfStr && (
                        <div className="text-[10px] font-mono text-[#52525B]">
                          Family: {wfStr}
                        </div>
                      )}
                      {n.mentalSceneBd && (
                        <div className="text-[10px] text-[#52525B]">
                          Scene: {n.mentalSceneBd}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sub-panel B: 14d+ Syn/Ant & Word-Family Recall Drill */}
          <div className="lg:col-span-5 p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#111111]">
                {isMatureDrill
                  ? "2. 14d+ Syn / Ant & Family Drill"
                  : "2. Word-Family Self-Test (Tap to Reveal)"}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-bold">
                {isMatureDrill
                  ? `${matureSynAntNotes.length} UNLOCKED`
                  : "S < 14D SAFE"}
              </span>
            </div>

            {!isMatureDrill && (
              <p className="text-[11px] text-[#52525B] leading-snug">
                No words at 14d+ stability yet (synonyms unlock at 14d to avoid
                confusion). Tap today&apos;s words below to test their
                Noun/Verb/Adj forms:
              </p>
            )}

            {drillNotes.length === 0 ? (
              <p className="text-xs text-[#52525B] py-2">
                Add words above to practice Word-Family conversion &amp; mature
                Synonyms/Antonyms here.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {drillNotes.map((n) => {
                  const open = Boolean(revealedDrillIds[n.id]);
                  const wf = n.wordFamily;
                  const wfStr = [
                    wf.noun && `N:${wf.noun}`,
                    wf.verb && `V:${wf.verb}`,
                    wf.adj && `Adj:${wf.adj}`,
                    wf.adv && `Adv:${wf.adv}`,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() =>
                        setRevealedDrillIds((p) => ({
                          ...p,
                          [n.id]: !p[n.id],
                        }))
                      }
                      className="w-full text-left p-2 bg-white border border-[#E4E4DF] hover:border-[#111111] cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#111111]">
                          {n.headword}
                        </span>
                        <span className="text-[10px] font-mono text-[#16A34A] inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          <span>{open ? "Hide" : "Reveal"}</span>
                        </span>
                      </div>

                      {open && (
                        <div className="pt-1 border-t border-[#E4E4DF] text-[10px] font-mono space-y-0.5">
                          {isMatureDrill && n.anchorSynonym && (
                            <div className="text-[#15803D]">
                              Syn: {n.anchorSynonym}
                            </div>
                          )}
                          {isMatureDrill && n.anchorAntonym && (
                            <div className="text-[#B91C1C]">
                              Ant: {n.anchorAntonym}
                            </div>
                          )}
                          <div className="text-[#52525B]">
                            {wfStr || `Bangla: ${n.banglaMeaning}`}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BLOCK 3: Original BCS Sentence Builder */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-[#E4E4DF]">
          <div>
            <div className="flex items-center gap-2">
              <PenLine className="w-4 h-4 text-[#16A34A]" />
              <span className="text-xs font-mono font-extrabold uppercase">
                BLOCK 3 • {sentenceRows.length} ORIGINAL BCS SENTENCES (
                {phase.minutesSplit.mfo} MIN)
              </span>
            </div>
            <p className="text-[11px] text-[#52525B] mt-0.5 font-bangla">
              {isEn
                ? "Step 1: Write 1 realistic Bangladesh sentence per word. Step 2: Click Copy AI Prompt & check in Gemini chat. Step 3: Paste the corrected line below & handwrite it once in your Note Khata."
                : "ধাপ ১: প্রতিটি শব্দের জন্য ১টি বাস্তব বাংলাদেশ-ভিত্তিক বাক্য লিখুন। ধাপ ২: Copy AI Prompt চেপে Gemini চ্যাটে ভুল দেখুন। ধাপ ৩: শুদ্ধ বাক্যটি নিচে সেভ করে নোট খাতায় একবার লিখুন।"}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              void copyText(
                "audit",
                buildDailySentenceAuditPrompt(
                  sentenceRows.map((r) => ({
                    headword: r.headword,
                    draftSentence: r.draftSentence,
                    targetAntonym: r.meta?.anchorAntonym ?? null,
                  })),
                  antonymMode
                )
              )
            }
            className="btn-primary px-4 py-2 text-xs shrink-0"
          >
            {copiedPrompt === "audit" ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>
              {copiedPrompt === "audit"
                ? "Copied AI Prompt!"
                : "Copy AI Sentence Check Prompt"}
            </span>
          </button>
        </div>

        {/* Scope & BCS Written Antonym Mode Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex border border-[#111111] text-[11px] font-mono font-bold">
            <button
              type="button"
              onClick={() => setSentenceScope("active")}
              className={`px-3 py-1 cursor-pointer ${
                sentenceScope === "active"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              Active Words (4 — Strategy Plan)
            </button>
            <button
              type="button"
              disabled={todayUploadedNotes.length === 0}
              onClick={() => setSentenceScope("all_today")}
              className={`px-3 py-1 cursor-pointer disabled:opacity-40 ${
                sentenceScope === "all_today"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              All Uploaded Today ({todayUploadedNotes.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAntonymMode((v) => !v)}
            className={`px-3 py-1 text-[11px] font-mono font-bold border cursor-pointer ${
              antonymMode
                ? "bg-[#FEF9C3] border-[#111111] text-[#111111]"
                : "bg-white border-[#E4E4DF] text-[#52525B] hover:border-[#111111]"
            }`}
          >
            {antonymMode
              ? "✓ BCS Written Antonym+Sentence Mode"
              : "BCS Written Antonym Mode"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sentenceRows.map((row, idx) => (
            <div
              key={row.noteId ?? idx}
              className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-extrabold text-xs bg-white border border-[#111111] px-2 py-0.5">
                    {row.headword}
                  </span>
                  {row.meta && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#F4F4F0] border border-[#E4E4DF]">
                      {row.meta.tier === "active" ? "Active" : "Exam MCQ"}
                    </span>
                  )}
                  {row.meta?.banglaMeaning && (
                    <span className="text-[11px] font-bangla text-[#52525B]">
                      {row.meta.banglaMeaning}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {row.collocationUsed && (
                    <span className="text-[10px] font-mono text-[#15803D] bg-[#ECFDF3] px-2 py-0.5 border border-[#16A34A] truncate max-w-[160px]">
                      {row.collocationUsed}
                    </span>
                  )}
                  {row.meta?.anchorAntonym && (
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 border ${
                        antonymMode
                          ? "bg-[#FEF9C3] border-[#111111] text-[#111111] font-bold"
                          : "bg-white border-[#E4E4DF] text-[#52525B]"
                      }`}
                    >
                      Ant: {row.meta.anchorAntonym}
                    </span>
                  )}
                </div>
              </div>

              <input
                value={row.draftSentence}
                onChange={(e) =>
                  updateSentenceRow(idx, { draftSentence: e.target.value })
                }
                placeholder={
                  antonymMode && row.meta?.anchorAntonym
                    ? `Write 1 BCS sentence using antonym "${row.meta.anchorAntonym}"...`
                    : `Write 1 concrete Bangladesh sentence using "${row.headword}"...`
                }
                className="input-minimal text-xs py-1.5"
              />

              <input
                value={row.correctedSentence ?? ""}
                onChange={(e) =>
                  updateSentenceRow(idx, {
                    correctedSentence: e.target.value,
                    l1AuditPassed: e.target.value.trim().length > 0,
                  })
                }
                placeholder="AI-corrected line (also hand-write once in Note Khata)"
                className="input-minimal text-xs py-1.5 bg-[#ECFDF3]/40"
              />

              {row.feedbackNote && (
                <div className="text-[11px] flex items-start gap-1.5 text-[#15803D] bg-[#ECFDF3] px-2 py-1 border border-[#16A34A]/40">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{row.feedbackNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 6-Point Bangla L1 Interference Self-Check */}
        <div className="pt-2 border-t border-[#E4E4DF]">
          <div className="text-[10px] font-mono uppercase text-[#52525B] mb-1.5">
            Bangla L1 Trap Quick Self-Check:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {L1_INTERFERENCE_CHECKS.map((chk) => {
              const on = Boolean(l1Checked[chk.id]);
              return (
                <button
                  key={chk.id}
                  type="button"
                  title={chk.tip}
                  onClick={() =>
                    setL1Checked((p) => ({ ...p, [chk.id]: !p[chk.id] }))
                  }
                  className={`px-2 py-1 text-[10px] font-mono border cursor-pointer ${
                    on
                      ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D] font-bold"
                      : "bg-white border-[#E4E4DF] text-[#52525B]"
                  }`}
                >
                  {on ? "✓ " : ""}
                  {chk.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
