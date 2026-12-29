"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  HelpCircle,
  Languages,
  NotebookPen,
  Pause,
  PenLine,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { parseNeonTriagePaste } from "@/lib/bcs/newspaper-parser";
import {
  buildDailyTriageRunPrompt,
  buildFridayZeroAiGuide,
  buildSentenceBuilderRunPrompt,
  buildTranslatorRunPrompt,
  buildWritingCoachRunPrompt,
} from "@/lib/bcs/newspaper-prompts";
import {
  getThematicTabById,
  THEMATIC_TABS,
  type NewspaperCampaignInfo,
  type NewspaperCollocationItem,
  type NewspaperDailyLogDTO,
  type ParsedTriageImport,
} from "@/lib/bcs/newspaper-types";

interface DailyNewspaperCockpitProps {
  todayLogical: string;
  campaign: NewspaperCampaignInfo;
  dailyLog: NewspaperDailyLogDTO;
  onPatchDailyLog: (patch: Partial<NewspaperDailyLogDTO>) => void;
  onRefresh: () => Promise<void>;
}

function fmtClock(secs: number): string {
  const clamped = Math.max(0, Math.floor(secs));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function DailyNewspaperCockpit({
  todayLogical,
  campaign,
  dailyLog,
  onPatchDailyLog,
  onRefresh,
}: DailyNewspaperCockpitProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const [showStepGuides, setShowStepGuides] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Block 1 (Min 0-30): Neon Triage 1-Paste Importer
  const [importerOpen, setImporterOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [parsedPreview, setParsedPreview] = useState<ParsedTriageImport | null>(
    null
  );
  const [parseError, setParseError] = useState<string | null>(null);
  const [extractingTriage, setExtractingTriage] = useState(false);
  const [extractSourceNote, setExtractSourceNote] = useState<string | null>(
    null
  );
  const [importingTriage, setImportingTriage] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  // Block 1: Pass-1 WPM Stopwatch
  const [wpmRunning, setWpmRunning] = useState(false);
  const [wpmElapsed, setWpmElapsed] = useState(0);

  // Block 2 (Min 30-60): Collocations, Mentor Sentences, Vocab Bridge & 12m Translation Timer
  const [newChunkEn, setNewChunkEn] = useState("");
  const [newMeaningBn, setNewMeaningBn] = useState("");
  const [newMentorSentence, setNewMentorSentence] = useState("");
  const [sendingVocabIdx, setSendingVocabIdx] = useState<number | null>(null);
  const [vocabToast, setVocabToast] = useState<string | null>(null);
  const [trRunning, setTrRunning] = useState(false);
  const [trSecs, setTrSecs] = useState(720); // 12 min pen translation

  // Block 3 (Min 60-90): 15m Phone-Down Timer & Physical 10-Tab Khata Pointer
  const [wrRunning, setWrRunning] = useState(false);
  const [wrSecs, setWrSecs] = useState(900); // 15 min phone-down handwritten draft

  // Friday 50m Zero-AI Exam Timer
  const [fridayRunning, setFridayRunning] = useState(false);
  const [fridaySecs, setFridaySecs] = useState(3000); // 50 min

  // Timers
  useEffect(() => {
    if (!wpmRunning) return;
    const id = setInterval(() => setWpmElapsed((p) => p + 1), 1000);
    return () => clearInterval(id);
  }, [wpmRunning]);

  useEffect(() => {
    if (!trRunning) return;
    const id = setInterval(() => {
      setTrSecs((p) => {
        if (p <= 1) {
          setTrRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [trRunning]);

  useEffect(() => {
    if (!wrRunning) return;
    const id = setInterval(() => {
      setWrSecs((p) => {
        if (p <= 1) {
          setWrRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [wrRunning]);

  useEffect(() => {
    if (!fridayRunning) return;
    const id = setInterval(() => {
      setFridaySecs((p) => {
        if (p <= 1) {
          setFridayRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [fridayRunning]);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  function handleStopWpmStopwatch() {
    setWpmRunning(false);
    const secs = Math.max(10, wpmElapsed);
    const words = dailyLog.englishWordCount || 850;
    const wpm = Math.max(20, Math.min(500, Math.round((words / secs) * 60)));
    onPatchDailyLog({
      pass1ReadSecs: secs,
      readingWpm: wpm,
      pass1Done: true,
    });
  }

  async function handleParseNeonPaste() {
    setParseError(null);
    setExtractSourceNote(null);
    setImportSuccess(null);
    const localRes = parseNeonTriagePaste(pasteText);
    if (localRes.ok) {
      setParsedPreview(localRes.data);
      return;
    }

    if (pasteText.trim().length < 15) {
      setParsedPreview(null);
      setParseError(localRes.error);
      return;
    }

    setExtractingTriage(true);
    try {
      const res = await fetch("/api/bcs/newspaper/smart-extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: pasteText }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        data?: ParsedTriageImport;
        usedAi?: boolean;
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error ?? localRes.error);
      }
      setParsedPreview(json.data);
      if (json.usedAi) {
        setExtractSourceNote(
          "Smart-Extracted from raw Neon reply via Free Gemini API (Gemini 4 Neon Pro did all triage)."
        );
      }
    } catch (err) {
      setParsedPreview(null);
      setParseError(err instanceof Error ? err.message : localRes.error);
    } finally {
      setExtractingTriage(false);
    }
  }

  async function handleConfirmNeonImport() {
    if (!parsedPreview || importingTriage) return;
    setImportingTriage(true);
    setParseError(null);

    try {
      onPatchDailyLog({
        englishTitle: parsedPreview.englishTitle || dailyLog.englishTitle,
        englishSource: parsedPreview.englishSource || dailyLog.englishSource,
        englishPage: parsedPreview.englishPage || dailyLog.englishPage,
        englishThemeTab:
          parsedPreview.englishThemeTab || dailyLog.englishThemeTab,
        englishWordCount:
          parsedPreview.englishWordCount || dailyLog.englishWordCount,
        banglaTitle: parsedPreview.banglaTitle || dailyLog.banglaTitle,
        banglaSource: parsedPreview.banglaSource || dailyLog.banglaSource,
        banglaPage: parsedPreview.banglaPage || dailyLog.banglaPage,
        banglaThemeTab:
          parsedPreview.banglaThemeTab || dailyLog.banglaThemeTab,
        skipSummary: parsedPreview.skipSummary || dailyLog.skipSummary,
        collocations:
          parsedPreview.collocations.length > 0
            ? parsedPreview.collocations
            : dailyLog.collocations,
        mentorSentences:
          parsedPreview.mentorSentences.length > 0
            ? parsedPreview.mentorSentences
            : dailyLog.mentorSentences,
        khataNoteSummary:
          parsedPreview.evergreenKhataPointer || dailyLog.khataNoteSummary,
      });

      setImportSuccess(
        `Imported Top-2 Editorials, ${parsedPreview.collocations.length} collocations, ${parsedPreview.mentorSentences.length} mentor sentences & Physical Khata pointer!`
      );
      setPasteText("");
      setParsedPreview(null);
      setImporterOpen(false);
      await onRefresh();
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Could not import triage data."
      );
    } finally {
      setImportingTriage(false);
    }
  }

  function handleAddCollocation() {
    const chunk = newChunkEn.trim();
    if (!chunk) return;
    const next: NewspaperCollocationItem[] = [
      ...dailyLog.collocations,
      {
        chunkEn: chunk,
        meaningBn: newMeaningBn.trim() || "প্রাসঙ্গিক ব্যবহার",
      },
    ];
    onPatchDailyLog({ collocations: next });
    setNewChunkEn("");
    setNewMeaningBn("");
  }

  async function handleSendCollocationToVocab(idx: number) {
    const col = dailyLog.collocations[idx];
    if (!col || sendingVocabIdx !== null) return;
    setSendingVocabIdx(idx);
    setVocabToast(null);

    try {
      const sentence =
        col.sourceSentence?.trim() ||
        `In ${
          dailyLog.englishSource || "today's editorial"
        }, policymakers must ${col.chunkEn} effectively.`;

      const res = await fetch("/api/bcs/vocab/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headword: col.chunkEn,
          tier: "active",
          receptiveMode: "context",
          corpusTier: "editorial_idiom",
          partOfSpeech: col.chunkEn.includes(" ") ? "phr.v." : "v.",
          isUncountable: false,
          banglaMeaning: col.meaningBn || "সম্পাদকীয় শব্দগুচ্ছ",
          contextSentence: sentence,
          collocations: [col.chunkEn],
          khataNote: `From Newspaper: ${
            dailyLog.englishTitle || todayLogical
          }`,
          tags: ["#DailyStar"],
        }),
      });

      if (res.status === 409) {
        const updated = dailyLog.collocations.map((c, i) =>
          i === idx ? { ...c, vocabNoteId: c.vocabNoteId || "existing" } : c
        );
        onPatchDailyLog({ collocations: updated });
        setVocabToast(`"${col.chunkEn}" is already in your Vocab Vault ✓`);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        notes?: Array<{ id: string }>;
        interferenceWarnings?: string[];
      };

      if (!res.ok) {
        throw new Error(data.error ?? "Could not send to Vocab Vault.");
      }

      const createdId = data.notes?.[0]?.id ?? "saved";
      const updated = dailyLog.collocations.map((c, i) =>
        i === idx ? { ...c, vocabNoteId: createdId } : c
      );
      onPatchDailyLog({ collocations: updated });

      const warnText = data.interferenceWarnings?.[0]
        ? ` (Note: ${data.interferenceWarnings[0]})`
        : "";
      setVocabToast(
        `Sent "${col.chunkEn}" to Module 01 Vocab FSRS-6 (+2 cards)${warnText}`
      );
    } catch (err) {
      setVocabToast(
        err instanceof Error ? err.message : "Vocab bridge error."
      );
    } finally {
      setSendingVocabIdx(null);
    }
  }

  function handleAddMentorSentence() {
    const trimmed = newMentorSentence.trim();
    if (!trimmed) return;
    onPatchDailyLog({
      mentorSentences: [...dailyLog.mentorSentences, trimmed],
    });
    setNewMentorSentence("");
  }

  // Day-of-week thematic label for triage prompt
  const dayNames = [
    "Sunday (Constitution / Governance / Ethics)",
    "Monday (Climate / Forests / Energy)",
    "Tuesday (Foreign Policy / South Asia)",
    "Wednesday (Global Geopolitics / AI & Tech)",
    "Thursday (Agriculture / Trade / LDC 2029 / SDGs)",
    "Friday (Consolidation & Zero-AI Test)",
    "Saturday (Economy / Banking / Inflation)",
  ];
  const [yy, mm, dd] = todayLogical.split("-").map(Number);
  const dow = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay();
  const dayFocusLabel = dayNames[dow] ?? dayNames[6];

  const isPeakGkPhase =
    campaign.campaignDay >= 181 || campaign.phase.phaseNumber >= 3;

  const activeTopic =
    dailyLog.englishTitle?.trim() ||
    dailyLog.banglaTitle?.trim() ||
    "Bangladesh's economic & governance priorities";

  // ---------------------------------------------------------------------------
  // MODE A: 10-MIN ZERO-DAY SURVIVAL MODE
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "zero_day_10m") {
    return (
      <div className="space-y-5">
        <section className="card-crisp bg-[#FFFDF0] p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="badge-yellow text-[10px] font-mono px-2.5 py-0.5 border border-[#111111]">
              10-MIN NEWSPAPER ZERO-DAY SURVIVAL MODE ACTIVE
            </span>
            <span className="text-[11px] font-mono text-[#52525B]">
              Heavy translation &amp; essay writing paused guilt-free
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-bangla pt-1">
            <div className="p-2.5 bg-white border border-[#111111]">
              <strong>{isEn ? "Step 1 (5m):" : "ধাপ ১ (৫ মি):"}</strong>{" "}
              {isEn
                ? "Read 1 Daily Star editorial straight through without a dictionary so your reading speed stays sharp."
                : "ডিকশনারি ছাড়া ১টি ইংরেজি সম্পাদকীয় টানা ৫ মিনিট পড়ে ফেলুন।"}
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <strong>{isEn ? "Step 2 (5m):" : "ধাপ ২ (৫ মি):"}</strong>{" "}
              {isEn
                ? "Jot 1 evergreen fact or 2 natural collocations in your physical 10-Tab Khata & tick below."
                : "ফিজিক্যাল ১০-ট্যাব খাতায় ১টি স্থায়ী তথ্য বা ২টি কলোকেশন লিখে নিচে টিক দিন।"}
            </div>
          </div>
        </section>

        <section className="card-crisp bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#16A34A]" />
              <span className="text-xs font-mono font-extrabold uppercase">
                5-MIN EDITORIAL GIST READ • {fmtClock(wpmElapsed)}
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.pass1Done}
                onChange={() =>
                  onPatchDailyLog({ pass1Done: !dailyLog.pass1Done })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>5m Read Done</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              value={dailyLog.englishTitle ?? ""}
              onChange={(e) =>
                onPatchDailyLog({ englishTitle: e.target.value })
              }
              placeholder="Today's 1 English editorial headline..."
              className="input-minimal text-xs font-bold py-1.5 flex-1 min-w-[220px]"
            />
            {!wpmRunning ? (
              <button
                type="button"
                onClick={() => {
                  setWpmElapsed(0);
                  setWpmRunning(true);
                }}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start WPM</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopWpmStopwatch}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Stop &amp; Save WPM</span>
              </button>
            )}
          </div>
        </section>

        <section className="card-crisp bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
            <div className="flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-[#16A34A]" />
              <span className="text-xs font-mono font-extrabold uppercase">
                5-MIN PHYSICAL 10-TAB KHATA / COLLOCATION CHECK
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={dailyLog.khataLoggedDone}
                onChange={() =>
                  onPatchDailyLog({
                    khataLoggedDone: !dailyLog.khataLoggedDone,
                  })
                }
                className="w-4 h-4 accent-[#16A34A]"
              />
              <span>Done</span>
            </label>
          </div>

          <input
            value={dailyLog.khataNoteSummary ?? ""}
            onChange={(e) =>
              onPatchDailyLog({ khataNoteSummary: e.target.value })
            }
            placeholder="Quick note of 1 evergreen law/fact or 2 collocations logged today..."
            className="input-minimal text-xs py-1.5 w-full"
          />
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MODE B: FRIDAY 95-MIN CONSOLIDATION & ZERO-AI TEST MODE
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "friday_simulation") {
    return (
      <div className="space-y-5">
        <section className="card-featured bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4DF]">
            <div>
              <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                FRIDAY MODE • NO NEW NEWSPAPER PDF (95 MIN WRITTEN + KHATA)
              </span>
              <h3 className="text-lg font-extrabold text-[#111111] mt-1.5">
                Zero-AI Handwritten Exam, Physical 10-Tab Khata &amp; Collocation Repair
              </h3>
            </div>
            <div className="text-right font-mono">
              <div className="text-xl font-extrabold text-[#16A34A]">
                {fmtClock(fridaySecs)}
              </div>
              <div className="text-[10px] text-[#52525B]">50M EXAM CLOCK</div>
            </div>
          </div>

          <div className="p-3 bg-[#FFFDF0] border border-[#111111] text-xs font-bangla grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <strong>{isEn ? "Step 1 (50m):" : "ধাপ ১ (৫০ মি):"}</strong>{" "}
              {isEn
                ? "Phone OFF. Handwrite timed BCS Written test on paper."
                : "ফোন বন্ধ রেখে কাগজে ঘড়ি ধরে লিখিত পরীক্ষা দিন।"}
            </div>
            <div>
              <strong>{isEn ? "Step 2 (25m):" : "ধাপ ২ (২৫ মি):"}</strong>{" "}
              {isEn
                ? "Review Sat–Thu evergreen facts & 'Why?' lines in your physical 10-Tab Khata."
                : "সারা সপ্তাহের ১০-ট্যাব খাতার স্থায়ী আইন/তথ্যগুলো একবার রিভাইজ করুন।"}
            </div>
            <div>
              <strong>{isEn ? "Step 3 (20m):" : "ধাপ ৩ (২০ মি):"}</strong>{" "}
              {isEn
                ? "Rewrite 5 weak sentences from Sat–Thu using this week's collocations."
                : "সারা সপ্তাহের ৫টি দুর্বল ইংরেজি বাক্য কলোকেশন দিয়ে শুদ্ধ করে লিখুন।"}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#FBFBF8] border-1.5 border-[#111111] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-extrabold">
                  1. 50M TIMED ZERO-AI TEST
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.fridayTimedWriteDone}
                    onChange={() =>
                      onPatchDailyLog({
                        fridayTimedWriteDone: !dailyLog.fridayTimedWriteDone,
                      })
                    }
                    className="w-4 h-4 accent-[#16A34A]"
                  />
                  <span>Done</span>
                </label>
              </div>
              <p className="text-xs text-[#111111] font-semibold">
                {buildFridayZeroAiGuide(campaign.phase.phaseNumber)}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFridayRunning((r) => !r)}
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  {fridayRunning ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{fridayRunning ? "Pause 50m" : "Start 50m Test"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFridayRunning(false);
                    setFridaySecs(3000);
                  }}
                  className="p-1.5 border border-[#111111] bg-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-[#FBFBF8] border-1.5 border-[#111111] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-extrabold">
                  2. 25M PHYSICAL 10-TAB KHATA
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.fridayKhataAuditDone}
                    onChange={() =>
                      onPatchDailyLog({
                        fridayKhataAuditDone: !dailyLog.fridayKhataAuditDone,
                      })
                    }
                    className="w-4 h-4 accent-[#16A34A]"
                  />
                  <span>Done</span>
                </label>
              </div>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Open your physical 10-Tab ring binder, read aloud Sat–Thu&apos;s
                evergreen laws/articles &amp; causal &ldquo;Why?&rdquo; lines,
                and cover the page to recall 2 facts unaided.
              </p>
            </div>

            <div className="p-4 bg-[#FBFBF8] border-1.5 border-[#111111] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-extrabold">
                  3. 20M SENTENCE REPAIR
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.fridayCollocationRepairDone}
                    onChange={() =>
                      onPatchDailyLog({
                        fridayCollocationRepairDone:
                          !dailyLog.fridayCollocationRepairDone,
                      })
                    }
                    className="w-4 h-4 accent-[#16A34A]"
                  />
                  <span>Done</span>
                </label>
              </div>
              <p className="text-xs text-[#52525B]">
                Pick your 5 weakest handwritten sentences from this week and
                rewrite each cleanly on paper using your logged collocations.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MODE C: WEEKDAY 3 x 30M PROTOCOL (MINUTES 0–90 = 1.5 HOURS)
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Beginner Quick-Flow Guide */}
      <section className="card-crisp bg-[#FFFDF0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span className="text-xs font-mono font-extrabold uppercase text-[#111111]">
              {isEn
                ? "HOW YOUR 90-MINUTE (3×30M) DAILY WORKFLOW WORKS"
                : "প্রতিদিন ৯০ মিনিটের (৩×৩০ মি) সহজ রুটিন"}
            </span>
            <Link
              href="/bcs/speaking"
              className="px-2.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[10px] font-mono font-bold text-[#15803D] hover:bg-[#16A34A] hover:text-white transition-colors"
            >
              Speaking &amp; Viva moved to Module 03 (/bcs/speaking) →
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowStepGuides((v) => !v)}
              className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
            >
              {showStepGuides ? "Hide Step Guides" : "Show Step Guides"}
            </button>
          </div>
        </div>

        {showStepGuides && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-bangla">
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#15803D]">
                {isEn
                  ? "1. Gemini 4 Neon — Thread 1 (Min 0–30)"
                  : "১. Gemini 4 Neon — থ্রেড ১ (০–৩০ মি)"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Upload ~70 MB PDF to Gemini Pro, run /bcs-news-triage once, 1-paste below, and read ONLY Top-1 English (18m) + Top-1 Bangla (7m)."
                  : "৭০ MB PDF-টি Gemini Pro-তে দিয়ে /bcs-news-triage চালান, নিচে পেস্ট করুন এবং সেরা ১টি ইংরেজি (১৮ মি) ও ১টি বাংলা (৭ মি) আর্টিকেল পড়ুন।"}
              </p>
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#111111]">
                {isEn
                  ? "2. Collocations & B↔E Translation (Min 30–60)"
                  : "২. কলোকেশন ও অনুবাদ — থ্রেড ২ (৩০–৬০ মি)"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Send best collocations to Vocab FSRS-6, combine 2–3 sentences, and handwrite 12m B↔E translation before snapping a photo to Thread 2."
                  : "সেরা কলোকেশনগুলো Vocab-এ পাঠান, ২–৩টি বাক্য জুড়ে লিখুন এবং আগে খাতায় ১২ মি অনুবাদ লিখে ছবি Thread 2-এ দিন।"}
              </p>
            </div>
            <div className="p-2.5 bg-white border border-[#111111]">
              <div className="font-extrabold text-[#111111]">
                {isEn
                  ? "3. Phone-Down Draft & 10-Tab Khata (Min 60–90)"
                  : "৩. ফোন উল্টে লেখা ও ১০-ট্যাব খাতা (৬০–৯০ মি)"}
              </div>
              <p className="text-[#52525B] mt-0.5 leading-snug">
                {isEn
                  ? "Flip phone face down, handwrite 15m nonstop, get 2-error hints from Thread 2, and jot 1–2 evergreen facts in your physical 10-Tab Khata."
                  : "ফোন উল্টে রেখে ১৫ মি টানা হাতে লিখুন, Thread 2 থেকে ২টি ভুলের হিন্টস নিন এবং খাতায় ১–২টি স্থায়ী তথ্য লিখুন।"}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* BLOCK 1 (Min 0–30): Meaning-Focused Input (Neon Triage + Top 2)     */}
      {/* =================================================================== */}
      <section className="card-featured bg-white overflow-hidden">
        <div className="bg-[#16A34A] text-white px-4 sm:px-5 py-2.5 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold">
            <BookOpen className="w-4 h-4" />
            <span>BLOCK 1 (MIN 0–30) • GEMINI NEON TRIAGE &amp; TOP-2 READ</span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer bg-[#111111] px-3 py-1 border border-white/25">
            <input
              type="checkbox"
              checked={dailyLog.block1Done}
              onChange={() =>
                onPatchDailyLog({ block1Done: !dailyLog.block1Done })
              }
              className="w-3.5 h-3.5 accent-[#4ADE80]"
            />
            <span>Block 1 Done</span>
          </label>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {showStepGuides && (
            <div className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] font-bangla leading-snug">
              <div>
                <strong className="text-[#15803D]">
                  {isEn ? "Step 1 (0–5m):" : "ধাপ ১ (০–৫ মি):"}
                </strong>{" "}
                {isEn
                  ? "Copy /bcs-news-triage, run on PDF in Neon Thread 1, then paste reply here."
                  : "/bcs-news-triage কপি করে Neon Thread 1-এ PDF সহ চালিয়ে উত্তর এখানে পেস্ট করুন।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 2 (5–10m):" : "ধাপ ২ (৫–১০ মি):"}
                </strong>{" "}
                {isEn
                  ? "Hit Start WPM & read #1 English once straight without a dictionary."
                  : "Start WPM চেপে ডিকশনারি ছাড়া #১ ইংরেজি লেখাটি একবার পড়ে ফেলুন।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 3 (10–23m):" : "ধাপ ৩ (১০–২৩ মি):"}
                </strong>{" "}
                {isEn
                  ? "Pass 2 (8m, max 6–8 lookups) + Pass 3 (5m, underline 5 collocations & 2 sentences)."
                  : "Pass 2 (সর্বোচ্চ ৬–৮ শব্দ দেখা) ও Pass 3 (৫টি কলোকেশন ও ২টি বাক্য দাগান)।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 4 (23–30m):" : "ধাপ ৪ (২৩–৩০ মি):"}
                </strong>{" "}
                {isEn
                  ? "Read #1 Bangla Op-Ed in 7m for BD policy framing & formal Bangla register."
                  : "নীতি বিশ্লেষণ ও বাংলা পরিভাষার জন্য ৭ মিনিটে #১ বাংলা কলামটি পড়ে নিন।"}
              </div>
            </div>
          )}

          {/* Step 1A: Thread 1 Gemini Neon Triage Action Strip */}
          <div className="p-3.5 bg-[#ECFDF3]/55 border-2 border-[#16A34A] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase text-[#15803D]">
                  STEP 1A (0–5M) • THREAD 1 IN GEMINI 4 NEON (ZERO PDF UPLOAD TO AL-MUFLIH)
                </div>
                <p className="text-xs text-[#111111] mt-0.5">
                  Attach your ~70 MB newspaper PDF in{" "}
                  <strong>gemini.google.com (Neon Pro)</strong>, copy &amp; run{" "}
                  <code className="font-mono font-bold">/bcs-news-triage</code>,
                  then paste the reply here once.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      "triageRun",
                      buildDailyTriageRunPrompt(
                        todayLogical,
                        dayFocusLabel,
                        isPeakGkPhase
                      )
                    )
                  }
                  className="btn-primary px-3.5 py-1.5 text-xs"
                >
                  {copiedKey === "triageRun" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === "triageRun"
                      ? "Copied /bcs-news-triage!"
                      : "Copy /bcs-news-triage Prompt"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setImporterOpen((v) => !v)}
                  className="btn-secondary px-3.5 py-1.5 text-xs"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-[#16A34A]" />
                  <span>
                    {importerOpen ? "Hide Paste Box" : "1-Paste Neon Output"}
                  </span>
                </button>
              </div>
            </div>

            {importerOpen && (
              <div className="p-3.5 bg-white border-2 border-[#111111] space-y-3">
                <textarea
                  rows={5}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste Gemini 4 Neon's reply here (with ---AL-MUFLIH-IMPORT--- JSON OR raw plain triage text — Smart AI Extractor handles both!)"
                  className="input-minimal font-mono text-xs"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!pasteText.trim() || extractingTriage}
                    onClick={() => void handleParseNeonPaste()}
                    className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
                  >
                    {extractingTriage ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {extractingTriage
                        ? "Smart-Extracting Neon Reply..."
                        : "Preview Parsed Mission"}
                    </span>
                  </button>
                  {parseError && (
                    <span className="text-xs font-bold text-[#DC2626]">
                      {parseError}
                    </span>
                  )}
                </div>

                {parsedPreview && (
                  <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-3 text-xs">
                    {extractSourceNote && (
                      <div className="text-[11px] font-mono font-bold text-[#15803D]">
                        ✓ {extractSourceNote}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-2.5 bg-white border border-[#16A34A]">
                        <div className="text-[10px] font-mono text-[#15803D] font-bold">
                          #1 ENGLISH ANCHOR ({parsedPreview.englishSource})
                        </div>
                        <div className="font-extrabold text-[#111111] mt-0.5">
                          {parsedPreview.englishTitle || "Untitled"}
                        </div>
                      </div>
                      <div className="p-2.5 bg-white border border-[#111111]">
                        <div className="text-[10px] font-mono text-[#52525B] font-bold">
                          #1 BANGLA COMPLEMENT ({parsedPreview.banglaSource})
                        </div>
                        <div className="font-extrabold font-bangla text-[#111111] mt-0.5">
                          {parsedPreview.banglaTitle || "Untitled"}
                        </div>
                      </div>
                    </div>

                    {parsedPreview.evergreenKhataPointer && (
                      <div className="p-2.5 bg-white border border-[#E4E4DF] text-[11px]">
                        <strong className="font-mono text-[#15803D]">
                          EVERGREEN PHYSICAL KHATA POINTER:
                        </strong>{" "}
                        {parsedPreview.evergreenKhataPointer}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={importingTriage}
                      onClick={() => void handleConfirmNeonImport()}
                      className="btn-primary px-5 py-2 text-xs"
                    >
                      {importingTriage ? (
                        <AlMuflihSpinner size="xs" invert />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        Import Today&apos;s Top-2 + 5 Collocations + Khata Pointer
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {importSuccess && (
              <div className="p-2.5 bg-white border border-[#16A34A] text-xs font-bold text-[#15803D]">
                ✓ {importSuccess}
              </div>
            )}
          </div>

          {/* Top 2 Selected Articles */}
          {dailyLog.skipSummary && (
            <div className="px-3 py-2 bg-[#FBFBF8] border border-[#E4E4DF] text-[11px] font-mono text-[#52525B] flex flex-wrap items-center gap-2">
              <span className="px-1.5 py-0.5 bg-[#111111] text-[#FACC15] font-bold text-[10px]">
                NOISE SKIPPED
              </span>
              <span>{dailyLog.skipSummary}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#15803D]">
                <span>#1 ENGLISH ANCHOR EDITORIAL (18 MIN)</span>
                <div className="flex items-center gap-2">
                  <span>
                    {dailyLog.englishThemeTab
                      ? getThematicTabById(dailyLog.englishThemeTab).shortEn
                      : "Tab 1"}
                  </span>
                  {(dailyLog.englishThemeTab === 2 ||
                    dailyLog.englishThemeTab === 10 ||
                    dailyLog.banglaThemeTab === 2 ||
                    dailyLog.banglaThemeTab === 10) && (
                    <Link
                      href="/bcs/constitution?tab=explorer"
                      className="px-1.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] hover:bg-[#16A34A] hover:text-white"
                    >
                      Open Constitution Explorer →
                    </Link>
                  )}
                </div>
              </div>
              <input
                value={dailyLog.englishTitle ?? ""}
                onChange={(e) =>
                  onPatchDailyLog({ englishTitle: e.target.value })
                }
                placeholder="Paste or type #1 English editorial headline..."
                className="input-minimal text-xs font-bold py-1.5"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={dailyLog.englishSource ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({ englishSource: e.target.value })
                  }
                  placeholder="Daily Star"
                  className="input-minimal text-[11px] py-1"
                />
                <input
                  value={dailyLog.englishPage ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({ englishPage: e.target.value })
                  }
                  placeholder="Page (p. 10)"
                  className="input-minimal text-[11px] font-mono py-1"
                />
                <input
                  type="number"
                  min={100}
                  max={5000}
                  value={dailyLog.englishWordCount ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({
                      englishWordCount: Number(e.target.value) || null,
                    })
                  }
                  placeholder="Words (850)"
                  className="input-minimal text-[11px] font-mono py-1"
                />
              </div>
            </div>

            <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#52525B]">
                <span>#1 BANGLA COMPLEMENT OP-ED (7 MIN)</span>
                <label className="inline-flex items-center gap-1 text-[#111111] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.banglaReadDone}
                    onChange={() =>
                      onPatchDailyLog({
                        banglaReadDone: !dailyLog.banglaReadDone,
                      })
                    }
                    className="accent-[#16A34A]"
                  />
                  <span>Read ✓</span>
                </label>
              </div>
              <input
                value={dailyLog.banglaTitle ?? ""}
                onChange={(e) =>
                  onPatchDailyLog({ banglaTitle: e.target.value })
                }
                placeholder="Paste or type #1 Bangla policy op-ed title..."
                className="input-minimal text-xs font-bold font-bangla py-1.5"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={dailyLog.banglaSource ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({ banglaSource: e.target.value })
                  }
                  placeholder="Prothom Alo"
                  className="input-minimal text-[11px] py-1"
                />
                <input
                  value={dailyLog.banglaPage ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({ banglaPage: e.target.value })
                  }
                  placeholder="Page (p. 8)"
                  className="input-minimal text-[11px] font-mono py-1"
                />
                <select
                  value={dailyLog.banglaThemeTab ?? 1}
                  onChange={(e) =>
                    onPatchDailyLog({
                      banglaThemeTab: Number(e.target.value),
                    })
                  }
                  className="input-minimal text-[11px] font-mono py-1"
                >
                  {THEMATIC_TABS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.shortEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 3-Pass Reading Checklist + Pass-1 WPM Stopwatch */}
          <div className="p-3.5 bg-white border border-[#E4E4DF] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              {(
                [
                  {
                    key: "pass1Done",
                    label: "Pass 1 (5m): Straight read, no dictionary",
                  },
                  {
                    key: "pass2Done",
                    label:
                      "Pass 2 (8m): Max 6–8 lookups (Guided Learning <=2 concepts)",
                  },
                  {
                    key: "pass3Done",
                    label: "Pass 3 (5m): Hunt 5 collocations + 2 sentences",
                  },
                ] as const
              ).map((p) => {
                const checked = dailyLog[p.key];
                return (
                  <label
                    key={p.key}
                    className={`px-2.5 py-1.5 border inline-flex items-center gap-1.5 cursor-pointer font-semibold ${
                      checked
                        ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                        : "bg-[#FBFBF8] border-[#E4E4DF]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onPatchDailyLog({ [p.key]: !checked })}
                      className="accent-[#16A34A]"
                    />
                    <span>{p.label}</span>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
              <span className="font-bold text-[#111111]">
                Pass-1 WPM: {fmtClock(wpmElapsed)}
              </span>
              {!wpmRunning ? (
                <button
                  type="button"
                  onClick={() => {
                    setWpmElapsed(0);
                    setWpmRunning(true);
                  }}
                  className="btn-outline-ink px-2.5 py-1 text-[11px]"
                >
                  <Play className="w-3 h-3" />
                  <span>Start WPM</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopWpmStopwatch}
                  className="btn-primary px-2.5 py-1 text-[11px]"
                >
                  <Pause className="w-3 h-3" />
                  <span>Stop &amp; Save WPM</span>
                </button>
              )}
              {dailyLog.readingWpm && (
                <span className="px-2 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-extrabold">
                  {dailyLog.readingWpm} wpm
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOCK 2 (Min 30–60): Collocations, Combining & B<->E Translation    */}
      {/* =================================================================== */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold">
            <Languages className="w-4 h-4 text-[#4ADE80]" />
            <span>
              BLOCK 2 (MIN 30–60) • COLLOCATIONS, SENTENCE COMBINING &amp;
              TRANSLATION
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.block2Done}
              onChange={() =>
                onPatchDailyLog({ block2Done: !dailyLog.block2Done })
              }
              className="w-3.5 h-3.5 accent-[#4ADE80]"
            />
            <span>Block 2 Done</span>
          </label>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {showStepGuides && (
            <div className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bangla leading-snug">
              <div>
                <strong className="text-[#15803D]">
                  {isEn ? "Step 1 (30–36m):" : "ধাপ ১ (৩০–৩৬ মি):"}
                </strong>{" "}
                {isEn
                  ? "Copy 5 collocation chunks + 2 mentor sentences into your notebook (send best ones to Module 01 Vocab FSRS-6)."
                  : "খাতায় ৫টি কলোকেশন ও ২টি মডেল বাক্য তুলুন (দরকারিগুলো +Send to Vocab-এ পাঠান)।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 2 (36–42m):" : "ধাপ ২ (৩৬–৪২ মি):"}
                </strong>{" "}
                {isEn
                  ? "Copy /bcs-sentence-builder into Neon Thread 2 & merge 2–3 news pairs by hand."
                  : "Neon Thread 2-এ /bcs-sentence-builder চালিয়ে হাতে ২–৩টি জটিল বাক্য জুড়ে লিখুন।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 3 (42–60m):" : "ধাপ ৩ (৪২–৬০ মি):"}
                </strong>{" "}
                {isEn
                  ? "Hit Start 12m Pen, handwrite B<->E translation first, then upload photo to /bcs-translator-mentor for Pass 1 hints -> /25 score."
                  : "Start 12m Pen চেপে আগে খাতায় অনুবাদ লিখুন, তারপর ছবি তুলে /bcs-translator-mentor থেকে হিন্টস ও /২৫ নম্বর নিন।"}
              </div>
            </div>
          )}

          {/* Step 2A: 5 Bilingual Collocations + Vocab Bridge */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase text-[#52525B]">
                STEP 2A (6M) • 5 BILINGUAL COLLOCATIONS (NEVER ISOLATED WORDS)
              </span>
              {vocabToast && (
                <span className="text-[11px] font-mono font-bold text-[#15803D]">
                  {vocabToast}
                </span>
              )}
            </div>

            {dailyLog.collocations.length > 0 && (
              <div className="space-y-1.5">
                {dailyLog.collocations.map((col, idx) => (
                  <div
                    key={`${col.chunkEn}-${idx}`}
                    className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-mono text-[10px] text-[#52525B]">
                        0{idx + 1}
                      </span>
                      <span className="font-extrabold text-[#111111]">
                        {col.chunkEn}
                      </span>
                      <span className="text-[#52525B]">↔</span>
                      <span className="font-bangla font-bold text-[#15803D]">
                        {col.meaningBn}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {col.vocabNoteId ? (
                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#ECFDF3] border border-[#16A34A] text-[#15803D]">
                          ✓ In Vocab FSRS-6
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={sendingVocabIdx !== null}
                          onClick={() => void handleSendCollocationToVocab(idx)}
                          className="px-2.5 py-1 text-[10px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#16A34A] hover:text-white cursor-pointer"
                        >
                          {sendingVocabIdx === idx
                            ? "Sending..."
                            : "+ Send to Vocab"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onPatchDailyLog({
                            collocations: dailyLog.collocations.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="p-1 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                value={newChunkEn}
                onChange={(e) => setNewChunkEn(e.target.value)}
                placeholder="English chunk (e.g. curb inflationary pressures)"
                className="sm:col-span-5 input-minimal text-xs py-1.5"
              />
              <input
                value={newMeaningBn}
                onChange={(e) => setNewMeaningBn(e.target.value)}
                placeholder="Natural Bangla meaning"
                className="sm:col-span-5 input-minimal font-bangla text-xs py-1.5"
              />
              <button
                type="button"
                disabled={!newChunkEn.trim()}
                onClick={handleAddCollocation}
                className="sm:col-span-2 btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {/* 2 Mentor Sentence Skeletons */}
            <div className="pt-2 space-y-1.5">
              <div className="text-[10px] font-mono font-bold uppercase text-[#52525B]">
                2 MENTOR SENTENCES FROM TODAY&apos;S ENGLISH ANCHOR (SYNTAX MODELS)
              </div>
              {dailyLog.mentorSentences.length > 0 && (
                <div className="space-y-1.5">
                  {dailyLog.mentorSentences.map((sent, idx) => (
                    <div
                      key={`${sent.slice(0, 24)}-${idx}`}
                      className="p-2.5 bg-[#ECFDF3]/40 border border-[#16A34A] flex items-start justify-between gap-2 text-xs"
                    >
                      <span className="text-[#111111] leading-snug">
                        <strong className="font-mono text-[10px] text-[#15803D] mr-1.5">
                          M{idx + 1}:
                        </strong>
                        {sent}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onPatchDailyLog({
                            mentorSentences: dailyLog.mentorSentences.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="p-1 text-[#52525B] hover:text-[#DC2626] cursor-pointer shrink-0"
                        title="Remove mentor sentence"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  value={newMentorSentence}
                  onChange={(e) => setNewMentorSentence(e.target.value)}
                  placeholder="Optional: paste a crisp Daily Star mentor sentence to copy its structure..."
                  className="input-minimal text-xs py-1 flex-1"
                />
                <button
                  type="button"
                  disabled={!newMentorSentence.trim()}
                  onClick={handleAddMentorSentence}
                  className="btn-outline-ink px-3 py-1 text-xs disabled:opacity-40"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Model</span>
                </button>
              </div>
            </div>
          </div>

          {/* Step 2B + 2C: Sentence Combining & Contrastive B<->E Translation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-[#E4E4DF]">
            <div className="lg:col-span-5 p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-extrabold">
                  STEP 2B (6M) • SENTENCE COMBINING (+0.50 ES)
                </span>
                <label className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.sentenceCombiningDone}
                    onChange={() =>
                      onPatchDailyLog({
                        sentenceCombiningDone: !dailyLog.sentenceCombiningDone,
                      })
                    }
                    className="accent-[#16A34A]"
                  />
                  <span>Done</span>
                </label>
              </div>
              <p className="text-[11px] text-[#52525B]">
                Combine 2–3 simple news pairs by hand using relative clauses,
                participles, or concession (eliminates run-ons).
              </p>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "sentenceBuilder",
                    buildSentenceBuilderRunPrompt(
                      dailyLog.collocations,
                      dailyLog.mentorSentences
                    )
                  )
                }
                className="w-full btn-outline-ink py-1.5 px-3 text-[11px]"
              >
                {copiedKey === "sentenceBuilder" ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedKey === "sentenceBuilder"
                    ? "Copied /bcs-sentence-builder!"
                    : "Copy /bcs-sentence-builder Prompt"}
                </span>
              </button>
            </div>

            <div className="lg:col-span-7 p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-extrabold">
                  STEP 2C (18M) • CONTRASTIVE B↔E TRANSLATION (65 MARKS)
                </span>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="font-extrabold text-[#16A34A]">
                    {fmtClock(trSecs)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTrRunning((r) => !r)}
                    className="px-2 py-0.5 border border-[#111111] bg-white text-[10px] font-bold cursor-pointer"
                  >
                    {trRunning ? "Pause" : "Start 12m Pen"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrRunning(false);
                      setTrSecs(720);
                    }}
                    className="p-1 border border-[#E4E4DF] bg-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#52525B]">
                Handwrite {campaign.phase.dailyTranslationTask} first, then
                upload photo to <strong>Thread 2</strong> in Gemini Neon:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      "translator",
                      buildTranslatorRunPrompt(
                        dailyLog.englishTitle,
                        dailyLog.banglaTitle
                      )
                    )
                  }
                  className="sm:col-span-5 btn-primary py-1.5 px-3 text-[11px]"
                >
                  {copiedKey === "translator" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === "translator"
                      ? "Copied /bcs-translator-mentor!"
                      : "Copy /bcs-translator-mentor"}
                  </span>
                </button>

                <input
                  type="number"
                  min={0}
                  max={25}
                  value={dailyLog.translationScore25 ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({
                      translationScore25: Number(e.target.value) || null,
                      translationDone: true,
                    })
                  }
                  placeholder="Score /25"
                  className="sm:col-span-2 input-minimal font-mono text-xs py-1.5"
                />

                <input
                  value={dailyLog.translationTrapsNote ?? ""}
                  onChange={(e) =>
                    onPatchDailyLog({ translationTrapsNote: e.target.value })
                  }
                  placeholder="1-line L1 trap caught (e.g. SOV order, prep)"
                  className="sm:col-span-5 input-minimal text-xs py-1.5"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOCK 3 (Min 60–90): Brain-First Writing + Physical 10-Tab Khata    */}
      {/* =================================================================== */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold">
            <PenLine className="w-4 h-4 text-[#4ADE80]" />
            <span>
              BLOCK 3 (MIN 60–90) • BRAIN-FIRST WRITING &amp; PHYSICAL 10-TAB
              KHATA
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.block3Done}
              onChange={() =>
                onPatchDailyLog({ block3Done: !dailyLog.block3Done })
              }
              className="w-3.5 h-3.5 accent-[#4ADE80]"
            />
            <span>Block 3 Done</span>
          </label>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {showStepGuides && (
            <div className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] font-bangla leading-snug">
              <div>
                <strong className="text-[#15803D]">
                  {isEn ? "Step 1 (60–63m):" : "ধাপ ১ (৬০–৬৩ মি):"}
                </strong>{" "}
                {isEn
                  ? "Jot a 4-line outline on paper (Thesis, 2 Data Points, Counterargument, Policy)."
                  : "কাগজে ৪ লাইনের কাঠামো লিখুন (মূল মত, ২টি তথ্য, পাল্টা যুক্তি, সমাধান)।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 2 (63–78m):" : "ধাপ ২ (৬৩–৭৮ মি):"}
                </strong>{" "}
                {isEn
                  ? "Put phone face down, hit Start 15m Phone-Down, and handwrite nonstop."
                  : "ফোন উল্টে রেখে Start 15m চেপে টানা ১৫ মিনিট হাতে লিখুন।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 3 (78–85m):" : "ধাপ ৩ (৭৮–৮৫ মি):"}
                </strong>{" "}
                {isEn
                  ? "Upload photo to Thread 2 with /bcs-writing-coach (checks ONLY your 2 weekly errors -> self-fix -> /10 score)."
                  : "ছবি তুলে Thread 2-এ /bcs-writing-coach দিন (সপ্তাহের ২টি ভুল নিজে শুধরে /১০ নম্বর নিন)।"}
              </div>
              <div>
                <strong className="text-[#111111]">
                  {isEn ? "Step 4 (85–90m):" : "ধাপ ৪ (৮৫–৯০ মি):"}
                </strong>{" "}
                {isEn
                  ? "Jot ONLY 1–2 evergreen laws/facts + 'Why?' line in your physical 10-Tab Khata & tick below."
                  : "১০-ট্যাব খাতায় কেবল ১–২টি স্থায়ী আইন/তথ্য ও 'কেন/প্রভাব' লাইন লিখে নিচে টিক দিন।"}
              </div>
            </div>
          )}

          {/* Auto Weekly Grammar Focus (Read-only indicator synced with /bcs-writing-coach) */}
          <div className="px-3 py-2 bg-[#FFFDF0] border border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 bg-[#111111] text-[#FACC15] text-[10px] font-mono font-bold uppercase">
                {isEn
                  ? "This Week's Auto Grammar Focus"
                  : "এই সপ্তাহের অটো গ্রামার ফোকাস"}
              </span>
              <span className="font-bold text-[#111111]">
                {dailyLog.focusErrors.join(" + ")}
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#52525B]">
              {isEn
                ? "Auto-sent to /bcs-writing-coach"
                : "/bcs-writing-coach প্রম্পটে অটো-যুক্ত"}
            </span>
          </div>

          {/* Step 3A–3C: 3m Blueprint + 15m Phone-Down Draft + 2-Pass Writing Coach */}
          <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase text-[#15803D]">
                  {campaign.phase.shortTitle} DAILY WRITING TASK
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-[#111111] font-bangla">
                  {isEn
                    ? campaign.phase.dailyWritingTask
                    : campaign.phase.dailyWritingTaskBn}
                </p>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-lg font-extrabold text-[#16A34A]">
                  {fmtClock(wrSecs)}
                </span>
                <button
                  type="button"
                  onClick={() => setWrRunning((r) => !r)}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  {wrRunning ? "Pause" : "Start 15m Phone-Down"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWrRunning(false);
                    setWrSecs(900);
                  }}
                  className="p-1.5 border border-[#111111] bg-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <label className="px-2.5 py-1 bg-white border border-[#E4E4DF] inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={dailyLog.outlineDone}
                  onChange={() =>
                    onPatchDailyLog({ outlineDone: !dailyLog.outlineDone })
                  }
                  className="accent-[#16A34A]"
                />
                <span>
                  3m Blueprint (Thesis · 2 Data · Counterargument · Policy)
                </span>
              </label>

              <label className="px-2.5 py-1 bg-white border border-[#E4E4DF] inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={dailyLog.handwrittenDone}
                  onChange={() =>
                    onPatchDailyLog({
                      handwrittenDone: !dailyLog.handwrittenDone,
                    })
                  }
                  className="accent-[#16A34A]"
                />
                <span>15m Handwritten Draft Done (Pen on Paper)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "writingCoach",
                    buildWritingCoachRunPrompt({
                      topic: activeTopic,
                      phaseTask: campaign.phase.dailyWritingTask,
                      focusErrors: dailyLog.focusErrors,
                    })
                  )
                }
                className="sm:col-span-5 btn-secondary py-1.5 px-3 text-[11px]"
              >
                {copiedKey === "writingCoach" ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedKey === "writingCoach"
                    ? "Copied /bcs-writing-coach!"
                    : "Copy /bcs-writing-coach (Pass 1)"}
                </span>
              </button>

              <input
                type="number"
                step="0.5"
                min={0}
                max={10}
                value={dailyLog.writingScore10 ?? ""}
                onChange={(e) =>
                  onPatchDailyLog({
                    writingScore10: e.target.value
                      ? Number(e.target.value)
                      : null,
                  })
                }
                placeholder="Score /10"
                className="sm:col-span-2 input-minimal font-mono text-xs py-1.5"
              />

              <input
                type="number"
                min={0}
                max={2000}
                value={dailyLog.handwrittenWordsEst ?? ""}
                onChange={(e) =>
                  onPatchDailyLog({
                    handwrittenWordsEst: e.target.value
                      ? Number(e.target.value)
                      : null,
                  })
                }
                placeholder="Est. words (150)"
                className="sm:col-span-2 input-minimal font-mono text-xs py-1.5"
              />

              <input
                value={dailyLog.weakestSentencesNote ?? ""}
                onChange={(e) =>
                  onPatchDailyLog({ weakestSentencesNote: e.target.value })
                }
                placeholder="2 upgraded topper sentences note"
                className="sm:col-span-3 input-minimal text-xs py-1.5"
              />
            </div>
          </div>

          {/* Step 3D: 5m Physical 10-Tab Binder Khata Check */}
          <div className="p-4 bg-[#ECFDF3]/45 border-2 border-[#16A34A] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <NotebookPen className="w-4 h-4 text-[#15803D]" />
                <span className="text-[11px] font-mono font-extrabold uppercase text-[#111111]">
                  STEP 3D (5M) • PHYSICAL 10-TAB BINDER KHATA CHECK
                </span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer bg-white px-2.5 py-1 border border-[#16A34A]">
                <input
                  type="checkbox"
                  checked={dailyLog.khataLoggedDone}
                  onChange={() =>
                    onPatchDailyLog({
                      khataLoggedDone: !dailyLog.khataLoggedDone,
                    })
                  }
                  className="accent-[#16A34A]"
                />
                <span>Physical 10-Tab Khata Updated ✓</span>
              </label>
            </div>

            <p className="text-xs text-[#15803D] font-bangla font-semibold">
              {isEn ? campaign.phase.gkRuleEn : campaign.phase.gkRuleBn}
            </p>

            <input
              value={dailyLog.khataNoteSummary ?? ""}
              onChange={(e) =>
                onPatchDailyLog({ khataNoteSummary: e.target.value })
              }
              placeholder={
                isEn
                  ? "Optional 1-line note of what you wrote in your physical 10-Tab Khata (e.g. Tab 07: LDC Nov 24, 2029)..."
                  : "ঐচ্ছিক ১-লাইন নোট: ফিজিক্যাল ১০-ট্যাব খাতায় আজ কী লিখলেন (যেমন: Tab 07: LDC ২০২৯)..."
              }
              className="input-minimal text-xs py-1.5 bg-white w-full"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
