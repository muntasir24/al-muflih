"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BatteryLow,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  Mic,
  Newspaper,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { parseNeonSpeakingAuditPaste } from "@/lib/bcs/speaking-parser";
import {
  buildAiStudioBoardInstruction,
  buildAudioProsodyRunPrompt,
  buildDay7RapidFirePrompt,
  buildMobileLiveKickoffCue,
  buildNeonAuditorRunPrompt,
} from "@/lib/bcs/speaking-prompts";
import {
  ERROR_CATEGORY_LABELS,
  OFFICER_RESCUE_FRAMES,
  SPACED_INTERVAL_DAYS,
  VIVA_DOMAIN_LABELS,
  type NewspaperSpeakingCandidate,
  type OfficerRescueFrame,
  type ParsedSpeakingAuditImport,
  type SpeakingCampaignInfo,
  type SpeakingDailyLogDTO,
  type SpeakingErrorCategory,
  type SpeakingErrorItemDTO,
  type VivaDomainKey,
  type VivaPersonalProfile,
  type WeeklyRotationItem,
} from "@/lib/bcs/speaking-types";

interface DailySpeakingCockpitProps {
  todayLogical: string;
  campaign: SpeakingCampaignInfo;
  vivaProfile: VivaPersonalProfile;
  weeklySuggestion: WeeklyRotationItem;
  rescueFrameOfDay: OfficerRescueFrame;
  dailyLog: SpeakingDailyLogDTO;
  dueErrors: SpeakingErrorItemDTO[];
  newspaperTopics: NewspaperSpeakingCandidate[];
  constitutionTopics?: Array<{
    unitNumber: number;
    titleEn: string;
    articleKeys: string[];
    summaryEn: string;
  }>;
  topicAutoFilledFromNewspaper: boolean;
  todayNewspaperTitle: string | null;
  todayActiveVocabWords: string[];
  onPatchDailyLog: (patch: Partial<SpeakingDailyLogDTO>) => void;
  onRefresh: () => Promise<void>;
}

function fmtClock(secs: number): string {
  const clamped = Math.max(0, Math.floor(secs));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function speakEnglish(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

const MONO_321_STAGES = [
  {
    label: "Round 1 • 3:00",
    shortLabel: "Round 1 (3:00)",
    roundName: "Round 1",
    secs: 180,
  },
  {
    label: "Rest • 0:30",
    shortLabel: "0:30 Rest",
    roundName: "Breath Rest",
    secs: 30,
  },
  {
    label: "Round 2 • 2:00",
    shortLabel: "Round 2 (2:00)",
    roundName: "Round 2",
    secs: 120,
  },
  {
    label: "Round 3 • 1:00",
    shortLabel: "Round 3 (1:00)",
    roundName: "Round 3",
    secs: 60,
  },
] as const;

function computeSpeakingDurationSecs(params: {
  monoDone: boolean;
  monoStageIdx: number;
  monoSecs: number;
  qaDone: boolean;
  qaSecs: number;
}): number {
  const stageMax = MONO_321_STAGES[params.monoStageIdx]?.secs ?? 180;
  const monoSpent = params.monoDone
    ? params.monoStageIdx === MONO_321_STAGES.length - 1 && params.monoSecs === 0
      ? 360
      : params.monoSecs < stageMax
        ? Math.max(120, 360 - params.monoSecs)
        : 360
    : 0;
  const qaSpent = params.qaDone
    ? params.qaSecs < 720
      ? Math.max(180, 720 - params.qaSecs)
      : 660
    : 0;
  return Math.max(60, Math.min(1800, monoSpent + qaSpent));
}

export function DailySpeakingCockpit({
  todayLogical,
  campaign,
  vivaProfile,
  weeklySuggestion,
  rescueFrameOfDay,
  dailyLog,
  dueErrors,
  newspaperTopics,
  constitutionTopics = [],
  topicAutoFilledFromNewspaper,
  todayActiveVocabWords,
  onPatchDailyLog,
  onRefresh,
}: DailySpeakingCockpitProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Block 0: Self-repair reveal state per due error item
  const [revealedDueIds, setRevealedDueIds] = useState<Record<string, boolean>>(
    {}
  );
  const [busyErrorId, setBusyErrorId] = useState<string | null>(null);

  // Block 1: Capped 4-5 Pass Shadowing Timer
  const defaultShadowSecs = campaign.phase.minutesSplit.shadow * 60;
  const [shadowSecs, setShadowSecs] = useState(defaultShadowSecs);
  const [shadowRunning, setShadowRunning] = useState(false);

  // Block 2: 2m 3-Bullet Cue Buffer + Hide Toggle + Rescue Strip + Live Timers
  const [bufferSecs, setBufferSecs] = useState(120);
  const [bufferRunning, setBufferRunning] = useState(false);
  const [cuesHidden, setCuesHidden] = useState(false);
  const [showRescueStrip, setShowRescueStrip] = useState(true);

  const [monoStageIdx, setMonoStageIdx] = useState(0);
  const [monoSecs, setMonoSecs] = useState<number>(MONO_321_STAGES[0].secs);
  const [monoRunning, setMonoRunning] = useState(false);

  const [qaSecs, setQaSecs] = useState(720); // 12m (safe <15m Live cutoff)
  const [qaRunning, setQaRunning] = useState(false);
  const [clilBriefingFirst, setClilBriefingFirst] = useState(
    () => campaign.phase.phaseNumber >= 2
  );
  const [showAdvancedExtras, setShowAdvancedExtras] = useState(
    () =>
      dailyLog.comfortRung >= 4 ||
      dailyLog.engineSurface === "ai_studio_live_webcam" ||
      campaign.phase.phaseNumber >= 3
  );

  // Free Gemini API: Pre-Speaking Topic Picker + 3-Hint + Viva Question Helper
  const [showDomainOverride, setShowDomainOverride] = useState(false);
  const [generatingHints, setGeneratingHints] = useState(false);
  const [hintsError, setHintsError] = useState<string | null>(null);
  const [generatedVivaQ, setGeneratedVivaQ] = useState<string | null>(null);
  const [hintsModelUsed, setHintsModelUsed] = useState<string | null>(null);

  // Special Modes Timers (MVD, Day 6 90s Memo, Day 7 60s Standing Speech)
  const [mvdSecs, setMvdSecs] = useState(120);
  const [mvdRunning, setMvdRunning] = useState(false);
  const [memo90Secs, setMemo90Secs] = useState(90);
  const [memo90Running, setMemo90Running] = useState(false);
  const [stand60Secs, setStand60Secs] = useState(60);
  const [stand60Running, setStand60Running] = useState(false);

  // Block 3: 1-Pass Neon Importer (+ Smart Extractor Fallback) + Manual Quick Slip
  const [importerOpen, setImporterOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [parsedAudit, setParsedAudit] =
    useState<ParsedSpeakingAuditImport | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [extractingAudit, setExtractingAudit] = useState(false);
  const [extractSourceNote, setExtractSourceNote] = useState<string | null>(
    null
  );
  const [savingAudit, setSavingAudit] = useState(false);
  const [auditToast, setAuditToast] = useState<string | null>(null);
  const [revealedImportIdx, setRevealedImportIdx] = useState<
    Record<number, boolean>
  >({});

  const [manualCategory, setManualCategory] =
    useState<SpeakingErrorCategory>("sva_3rd_person");
  const [manualSlip, setManualSlip] = useState("");
  const [manualUpgrade, setManualUpgrade] = useState("");
  const [manualWhy, setManualWhy] = useState("");
  const [savingManual, setSavingManual] = useState(false);

  // Timers
  useEffect(() => {
    if (!shadowRunning) return;
    const id = setInterval(() => {
      setShadowSecs((p) => {
        if (p <= 1) {
          setShadowRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [shadowRunning]);

  useEffect(() => {
    if (!bufferRunning) return;
    const id = setInterval(() => {
      setBufferSecs((p) => {
        if (p <= 1) {
          setBufferRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [bufferRunning]);

  useEffect(() => {
    if (!monoRunning) return;
    const id = setTimeout(() => {
      if (monoSecs <= 1) {
        setMonoRunning(false);
        if (monoStageIdx < MONO_321_STAGES.length - 1) {
          const nextIdx = monoStageIdx + 1;
          setMonoStageIdx(nextIdx);
          setMonoSecs(MONO_321_STAGES[nextIdx].secs);
        } else {
          setMonoSecs(0);
          onPatchDailyLog({
            monologue321Done: true,
            speakingDurationSecs: computeSpeakingDurationSecs({
              monoDone: true,
              monoStageIdx: MONO_321_STAGES.length - 1,
              monoSecs: 0,
              qaDone: dailyLog.liveVivaQaDone,
              qaSecs,
            }),
          });
        }
      } else {
        setMonoSecs((p) => p - 1);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [
    monoRunning,
    monoSecs,
    monoStageIdx,
    dailyLog.liveVivaQaDone,
    qaSecs,
    onPatchDailyLog,
  ]);

  useEffect(() => {
    if (!qaRunning) return;
    const id = setInterval(() => {
      setQaSecs((p) => {
        if (p <= 1) {
          setQaRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [qaRunning]);

  useEffect(() => {
    if (!mvdRunning) return;
    const id = setInterval(() => {
      setMvdSecs((p) => {
        if (p <= 1) {
          setMvdRunning(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mvdRunning]);

  useEffect(() => {
    if (!memo90Running) return;
    const id = setInterval(() => {
      setMemo90Secs((p) => {
        if (p <= 1) {
          setMemo90Running(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [memo90Running]);

  useEffect(() => {
    if (!stand60Running) return;
    const id = setInterval(() => {
      setStand60Secs((p) => {
        if (p <= 1) {
          setStand60Running(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [stand60Running]);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handlePracticeError(
    errorId: string,
    action: "spoke_3x" | "reset_1d"
  ) {
    setBusyErrorId(errorId);
    try {
      const res = await fetch(`/api/bcs/speaking/errors/${errorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        if (action === "spoke_3x") {
          onPatchDailyLog({
            spacedErrorsReviewed: dailyLog.spacedErrorsReviewed + 1,
            warmupDone: true,
          });
        }
        await onRefresh();
      }
    } finally {
      setBusyErrorId(null);
    }
  }

  async function handleParseAudit() {
    setParseError(null);
    setExtractSourceNote(null);
    setAuditToast(null);
    const localRes = parseNeonSpeakingAuditPaste(pasteText);
    if (localRes.ok) {
      setParsedAudit(localRes.data);
      setRevealedImportIdx({});
      setExtractSourceNote("Parsed instantly from Neon JSON markers.");
      return;
    }

    if (pasteText.trim().length < 15) {
      setParsedAudit(null);
      setParseError(localRes.error);
      return;
    }

    setExtractingAudit(true);
    try {
      const res = await fetch("/api/bcs/speaking/smart-extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: pasteText }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        data?: ParsedSpeakingAuditImport;
        usedAi?: boolean;
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error ?? localRes.error);
      }
      setParsedAudit(json.data);
      setRevealedImportIdx({});
      if (json.usedAi) {
        setExtractSourceNote(
          "Smart-Extracted from raw Neon text via Free Gemini API (Gemini 4 Neon Pro did all coaching)."
        );
      }
    } catch (err) {
      setParsedAudit(null);
      setParseError(err instanceof Error ? err.message : localRes.error);
    } finally {
      setExtractingAudit(false);
    }
  }

  async function handleAutoGenerateHints() {
    if (generatingHints) return;
    setGeneratingHints(true);
    setHintsError(null);

    const matchedNews = newspaperTopics.find(
      (n) => n.title.trim().toLowerCase() === activeTopic.trim().toLowerCase()
    );

    try {
      const res = await fetch("/api/bcs/speaking/assist-hints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicTitle: activeTopic,
          vivaDomain: dailyLog.vivaDomain,
          khataNoteSummary: matchedNews?.khataNoteSummary ?? null,
          collocations: matchedNews?.collocations.length
            ? matchedNews.collocations
            : todayActiveVocabWords,
          vivaProfile,
          editorialCandidates: newspaperTopics.slice(0, 4).map((n) => ({
            label: n.label,
            lang: n.lang,
            title: n.title,
            khataNoteSummary: n.khataNoteSummary,
            collocations: n.collocations,
          })),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        pickedTopic?: string;
        vivaDomain?: VivaDomainKey;
        vivaQuestion?: string;
        hints?: [string, string, string];
        modelUsed?: string;
      };
      if (!res.ok || !json.hints) {
        throw new Error(json.error ?? "Could not generate hints.");
      }

      onPatchDailyLog({
        topicTitle: json.pickedTopic || activeTopic,
        vivaDomain: json.vivaDomain || dailyLog.vivaDomain,
        threeBulletCues: [...json.hints],
      });
      setCuesHidden(false);
      setGeneratedVivaQ(json.vivaQuestion ?? null);
      setHintsModelUsed(json.modelUsed ?? null);
    } catch (err) {
      setHintsError(
        err instanceof Error ? err.message : "Could not generate hints."
      );
    } finally {
      setGeneratingHints(false);
    }
  }

  async function handleSaveParsedAudit() {
    if (!parsedAudit || savingAudit) return;
    setSavingAudit(true);
    setParseError(null);

    try {
      if (parsedAudit.errors.length > 0) {
        const res = await fetch("/api/bcs/speaking/errors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: parsedAudit.errors }),
        });
        if (!res.ok) {
          throw new Error("Could not save spoken slips to vault.");
        }
      }

      onPatchDailyLog({
        neonAuditDone: true,
        vivaSubstanceNote:
          parsedAudit.vivaSubstanceNote || dailyLog.vivaSubstanceNote,
      });

      setAuditToast(
        `Saved ${parsedAudit.errors.length} Officer Upgrades to your +1d -> +60d Spoken Vault! Remember to tick 'Spoke 3× Aloud' below.`
      );
      setPasteText("");
      setParsedAudit(null);
      setImporterOpen(false);
      await onRefresh();
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Could not save Neon audit."
      );
    } finally {
      setSavingAudit(false);
    }
  }

  async function handleAddManualError(e: React.FormEvent) {
    e.preventDefault();
    if (!manualSlip.trim() || !manualUpgrade.trim() || savingManual) return;
    setSavingManual(true);
    setAuditToast(null);
    try {
      const res = await fetch("/api/bcs/speaking/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          errorCategory: manualCategory,
          originalSlip: manualSlip.trim(),
          officerUpgrade: manualUpgrade.trim(),
          whyReason: manualWhy.trim(),
        }),
      });
      if (res.ok) {
        setManualSlip("");
        setManualUpgrade("");
        setManualWhy("");
        onPatchDailyLog({ neonAuditDone: true });
        setAuditToast("Added 1 Officer Upgrade to your +1d spaced queue!");
        await onRefresh();
      }
    } finally {
      setSavingManual(false);
    }
  }

  const activeTopic =
    dailyLog.topicTitle?.trim() || weeklySuggestion.suggestedTopicEn;
  const matchedNewsTopic = useMemo(
    () =>
      newspaperTopics.find(
        (n) =>
          n.title.trim().toLowerCase() === activeTopic.trim().toLowerCase()
      ) ?? null,
    [newspaperTopics, activeTopic]
  );
  const currentMonoStage = MONO_321_STAGES[monoStageIdx];
  const monoAtFull = monoSecs === currentMonoStage.secs;
  const qaAtFull = qaSecs === 720;
  const isAiStudioPhase =
    dailyLog.engineSurface === "ai_studio_live_webcam" ||
    campaign.phase.phaseNumber >= 3;

  const mobileKickoffCue = useMemo(
    () =>
      buildMobileLiveKickoffCue(activeTopic, vivaProfile, clilBriefingFirst),
    [activeTopic, vivaProfile, clilBriefingFirst]
  );
  const aiStudioInstruction = useMemo(
    () => buildAiStudioBoardInstruction(activeTopic, vivaProfile),
    [activeTopic, vivaProfile]
  );

  // ---------------------------------------------------------------------------
  // MODE A: 5-MIN EASY SURVIVAL MODE (MVD)
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "mvd_5m") {
    return (
      <div className="space-y-5">
        <section className="card-crisp bg-[#FFFDF0] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="badge-yellow text-[10px] font-mono px-2.5 py-0.5 border border-[#111111]">
              <BatteryLow className="w-3 h-3" />
              5-MIN EASY SURVIVAL MODE (MVD)
            </span>
            <span className="text-[11px] font-mono text-[#52525B]">
              Zero AI needed today · Streak safe!
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#111111] font-bangla">
            {isEn
              ? "Exhausted or busy with Prelims/Written exams? Just do these 2 tiny steps in 5 minutes—zero guilt, zero lost fluency."
              : "পরীক্ষা বা ক্লান্তির দিনে মাত্র ৫ মিনিটে নিচের ২টি কাজ শেষ করুন—আপনার ধারাবাহিকতা অক্ষুণ্ণ থাকবে।"}
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="card-crisp bg-white p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E4DF]">
              <span className="text-xs font-mono font-extrabold">
                STEP 1 (3M) • SOLO 2M + 1M TALK • {fmtClock(mvdSecs)}
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.speakingDone}
                  onChange={() =>
                    onPatchDailyLog({ speakingDone: !dailyLog.speakingDone })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>Done</span>
              </label>
            </div>
            <p className="text-xs text-[#52525B]">
              Speak aloud for 2 minutes on anything you read today, then repeat
              the exact same point cleaner in 1 minute.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setMvdSecs(120);
                  setMvdRunning(true);
                }}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                Start 2:00
              </button>
              <button
                type="button"
                onClick={() => {
                  setMvdSecs(60);
                  setMvdRunning(true);
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Start 1:00
              </button>
              <button
                type="button"
                onClick={() => setMvdRunning((r) => !r)}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                {mvdRunning ? "Pause" : "Resume"}
              </button>
            </div>
          </section>

          <section className="card-crisp bg-white p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E4DF]">
              <span className="text-xs font-mono font-extrabold">
                STEP 2 (2M) • READ 3 OFFICER UPGRADES ALOUD
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={dailyLog.warmupDone}
                  onChange={() =>
                    onPatchDailyLog({ warmupDone: !dailyLog.warmupDone })
                  }
                  className="w-4 h-4 accent-[#16A34A]"
                />
                <span>Done</span>
              </label>
            </div>
            {dueErrors.length === 0 ? (
              <p className="text-xs text-[#52525B]">
                Read today&apos;s Officer Rescue Phrase aloud twice:{" "}
                <strong className="text-[#111111]">
                  &ldquo;{rescueFrameOfDay.frameText}&rdquo;
                </strong>
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {dueErrors.slice(0, 3).map((e) => (
                  <li
                    key={e.id}
                    className="p-2 bg-[#ECFDF3] border border-[#16A34A] font-semibold text-[#111111]"
                  >
                    {e.officerUpgrade}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MODE B: FRIDAY — DAY 6 RAW-AUDIO PROSODY & MOUTH-CUE LAB (25M)
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "day6_audio_lab") {
    return (
      <div className="space-y-5">
        <section className="card-featured bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4DF]">
            <div>
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                FRIDAY • DAY 6 RAW-AUDIO PROSODY &amp; CLARITY LAB (25 MIN)
              </span>
              <h3 className="text-lg font-extrabold text-[#111111] mt-1.5">
                Fix /f, v, z, th/ &amp; Word Stress Using Your Real Voice (.m4a)
              </h3>
            </div>
            <div className="font-mono text-xl font-extrabold text-[#16A34A]">
              {fmtClock(memo90Secs)}
            </div>
          </div>

          <div className="p-3 bg-[#FFFDF0] border border-[#111111] grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-bangla">
            <div>
              <strong>{isEn ? "Step 1 (3m):" : "ধাপ ১ (৩ মি):"}</strong>{" "}
              {isEn
                ? "Open phone voice recorder, hit Start 90s below, and speak unscripted on your Home District or 1 STAR story. Save as week01.m4a."
                : "ফোনে ভয়েস রেকর্ডার চালু করে নিচের Start 90s চেপে না দেখে নিজের জেলা বা ১টি STAR গল্প ৯০ সেকেন্ড বলুন।"}
            </div>
            <div>
              <strong>{isEn ? "Step 2 (10m):" : "ধাপ ২ (১০ মি):"}</strong>{" "}
              {isEn
                ? "Open a FRESH +New Chat in Gemini 4 Neon Pro, attach week01.m4a (keep filename short!), and paste /bcs-viva-audio-coach."
                : "Gemini 4 Neon Pro-তে একদম নতুন +New Chat খুলে ছোট নামে সেভ করা week01.m4a দিন এবং /bcs-viva-audio-coach পেস্ট করুন।"}
            </div>
            <div>
              <strong>{isEn ? "Step 3 (12m):" : "ধাপ ৩ (১২ মি):"}</strong>{" "}
              {isEn
                ? "Drill Neon's 3 mouth/breath exercises aloud (/f, v, z, th/ lip-teeth + /p, t, k/ breath-puff on 'policy, tax, cadre') + test tricky words on Voice-to-Text."
                : "Neon দেওয়া ৩টি ঠোঁট-জিহ্বা ও বাতাসের ড্রিল (/f, v, z, th/ এবং 'policy, tax, cadre'-এ /p, t, k/ শ্বাস) জোরে প্র্যাকটিস করুন।"}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3">
              <div className="flex items-center justify-between text-xs font-mono font-extrabold">
                <span>1. RECORD 90S UNSCRIPTED VOICE MEMO</span>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.rawAudioUploadedDone}
                    onChange={() =>
                      onPatchDailyLog({
                        rawAudioUploadedDone: !dailyLog.rawAudioUploadedDone,
                      })
                    }
                    className="accent-[#16A34A]"
                  />
                  <span>Uploaded .m4a</span>
                </label>
              </div>
              <input
                value={dailyLog.topicTitle ?? ""}
                onChange={(e) =>
                  onPatchDailyLog({ topicTitle: e.target.value })
                }
                placeholder="90s memo topic (e.g. My home district challenges)..."
                className="input-minimal text-xs py-1.5"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMemo90Running((r) => !r)}
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  {memo90Running ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{memo90Running ? "Pause" : "Start 90s"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMemo90Running(false);
                    setMemo90Secs(90);
                  }}
                  className="p-1.5 border border-[#111111] bg-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      "audioCoach",
                      buildAudioProsodyRunPrompt(activeTopic)
                    )
                  }
                  className="btn-secondary px-3 py-1.5 text-xs ml-auto"
                >
                  {copiedKey === "audioCoach" ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === "audioCoach"
                      ? "Copied /bcs-viva-audio-coach!"
                      : "Copy /bcs-viva-audio-coach"}
                  </span>
                </button>
              </div>
            </div>

            <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono font-extrabold">
                <span>2. PHYSICAL MOUTH &amp; ASR CLARITY CHECK</span>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.asrMismatchCheckDone}
                    onChange={() => {
                      const next = !dailyLog.asrMismatchCheckDone;
                      onPatchDailyLog({
                        asrMismatchCheckDone: next,
                        speakingDone: next,
                        neonAuditDone: next,
                      });
                    }}
                    className="accent-[#16A34A]"
                  />
                  <span>Drills Done</span>
                </label>
              </div>
              <textarea
                rows={3}
                value={dailyLog.prosodyStressNotes ?? ""}
                onChange={(e) =>
                  onPatchDailyLog({ prosodyStressNotes: e.target.value })
                }
                placeholder="Note your 3 target words & mouth cues (e.g. 'very vs berry', 'policy/tax/cadre' /p,t,k/ breath puff, 'de-VEL-op-ment')..."
                className="input-minimal text-xs"
              />
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MODE C: SATURDAY — DAY 7 INTERLEAVED RAPID-FIRE + 60S STANDING SPEECH
  // ---------------------------------------------------------------------------
  if (dailyLog.sessionMode === "day7_interleaved") {
    return (
      <div className="space-y-5">
        <section className="card-featured bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4DF]">
            <div>
              <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                SATURDAY • DAY 7 INTERLEAVED REVISION + 60S STANDING SPEECH
              </span>
              <h3 className="text-lg font-extrabold text-[#111111] mt-1.5">
                Mix Past Topics + Practice Standing Impromptu Speech (47th BCS Style)
              </h3>
            </div>
            <div className="font-mono text-xl font-extrabold text-[#16A34A]">
              {fmtClock(stand60Secs)}
            </div>
          </div>

          <div className="p-3 bg-[#FFFDF0] border border-[#111111] grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-bangla">
            <div>
              <strong>{isEn ? "Step 1 (5m):" : "ধাপ ১ (৫ মি):"}</strong>{" "}
              {isEn
                ? "Speak your due +3d / +7d / +21d Officer Upgrades aloud below first."
                : "নিচের বকেয়া +৩/+৭/+২১ দিনের শুদ্ধ বাক্যগুলো ৩ বার করে জোরে পড়ুন।"}
            </div>
            <div>
              <strong>{isEn ? "Step 2 (12m):" : "ধাপ ২ (১২ মি):"}</strong>{" "}
              {isEn
                ? "Run the 5-topic Interleaved Rapid-Fire prompt in Gemini Live."
                : "Gemini Live-এ ৫টি মিশ্র টপিকের র‍্যাপিড-ফায়ার প্রশ্নোত্তর দিন।"}
            </div>
            <div>
              <strong>{isEn ? "Step 3 (8m):" : "ধাপ ৩ (৮ মি):"}</strong>{" "}
              {isEn
                ? "Physically STAND UP in your room and deliver a 60s English speech on your Honors subject or today's top issue!"
                : "ঘরে দাঁড়িয়ে আপনার অনার্স বিষয় বা জাতীয় ইস্যুতে ৬০ সেকেন্ডের তাৎক্ষণিক বক্তৃতা দিন!"}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3">
              <div className="flex items-center justify-between text-xs font-mono font-extrabold">
                <span>1. 10M INTERLEAVED RAPID-FIRE (GEMINI LIVE)</span>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.liveVivaQaDone}
                    onChange={() =>
                      onPatchDailyLog({
                        liveVivaQaDone: !dailyLog.liveVivaQaDone,
                        speakingDone: !dailyLog.liveVivaQaDone,
                      })
                    }
                    className="accent-[#16A34A]"
                  />
                  <span>Done</span>
                </label>
              </div>
              <p className="text-xs text-[#52525B]">
                Mixes Personal/Cadre, STAR, Constitution, Economy &amp; Ethics
                unpredictably so your brain switches fast without freezing.
              </p>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    "day7Rapid",
                    buildDay7RapidFirePrompt(dueErrors, vivaProfile)
                  )
                }
                className="btn-primary px-4 py-2 text-xs"
              >
                {copiedKey === "day7Rapid" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedKey === "day7Rapid"
                    ? "Copied Rapid-Fire Cue!"
                    : "Copy Rapid-Fire Mixed Viva Prompt"}
                </span>
              </button>
            </div>

            <div className="p-4 bg-[#ECFDF3]/55 border-2 border-[#16A34A] space-y-3">
              <div className="flex items-center justify-between text-xs font-mono font-extrabold">
                <span>2. 60-SECOND STANDING IMPROMPTU SPEECH</span>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dailyLog.standingImpromptu60sDone}
                    onChange={() =>
                      onPatchDailyLog({
                        standingImpromptu60sDone:
                          !dailyLog.standingImpromptu60sDone,
                      })
                    }
                    className="accent-[#16A34A]"
                  />
                  <span>Stood &amp; Spoke ✓</span>
                </label>
              </div>
              <p className="text-xs text-[#111111]">
                Real 47th BCS boards asked candidates to stand up in the center
                and speak 1 minute in English on{" "}
                <strong>
                  {vivaProfile.honorsSubject || "their Honors discipline"}
                </strong>
                . Stand up, hit Start 60s, and use a 3-step frame!
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStand60Running((r) => !r)}
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  {stand60Running ? "Pause" : "Start 60s Standing"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStand60Running(false);
                    setStand60Secs(60);
                  }}
                  className="p-1.5 border border-[#111111] bg-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // MODE D: WEEKDAY 25–30M DUAL-ENGINE PROTOCOL (BLOCKS 0 -> 3)
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* BLOCK 0 (Min 0–3): Mouth Warm-Up & Spaced Officer Lines             */}
      {/* =================================================================== */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold">
            <Flame className="w-4 h-4 text-[#FACC15]" />
            <span>BLOCK 0 (MIN 0–3) • MOUTH WARM-UP &amp; DUE OFFICER LINES</span>
            <span className="px-2 py-0.5 bg-white/15 text-[10px]">
              WHERE: ALONE IN AL-MUFLIH
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.warmupDone}
              onChange={() =>
                onPatchDailyLog({ warmupDone: !dailyLog.warmupDone })
              }
              className="w-3.5 h-3.5 accent-[#4ADE80]"
            />
            <span>Warm-Up Done</span>
          </label>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bangla">
            <div>
              <strong className="text-[#15803D]">
                {isEn ? "Step 1 (2m):" : "ধাপ ১ (২ মি):"}
              </strong>{" "}
              {isEn
                ? "For each due slip below, try saying the cleaner sentence from the hint FIRST, click Reveal, then say the Officer Upgrade aloud 3 times."
                : "নিচের প্রতিটি ভুলের হিন্ট দেখে আগে নিজে ঠিক করে বলুন, তারপর Reveal চেপে শুদ্ধ বাক্যটি ৩ বার জোরে পড়ুন।"}
            </div>
            <div>
              <strong className="text-[#111111]">
                {isEn ? "Step 2 (1m):" : "ধাপ ২ (১ মি):"}
              </strong>{" "}
              {isEn
                ? "Read today's 1 Rescue Phrase below aloud twice so it sits ready on your tongue before Live starts."
                : "আজকের ১টি অফিসার রেসকিউ ফ্রেজ ২ বার জোরে পড়ে নিন যাতে ভয়েস কলে আটকে গেলে সাথে সাথে কাজে লাগে।"}
            </div>
          </div>

          {/* Rescue Phrase of the Day */}
          <div className="p-3.5 bg-[#ECFDF3]/60 border-2 border-[#16A34A] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[10px] font-mono font-extrabold text-[#15803D]">
                TODAY&apos;S RESCUE PHRASE TO USE ONCE IN LIVE •{" "}
                {isEn
                  ? rescueFrameOfDay.functionTitleEn
                  : rescueFrameOfDay.functionTitleBn}
              </div>
              <div className="text-sm font-extrabold text-[#111111]">
                &ldquo;{rescueFrameOfDay.frameText}&rdquo;
              </div>
              <div className="text-[11px] text-[#52525B]">
                {rescueFrameOfDay.whenToUseEn}
              </div>
            </div>
            <button
              type="button"
              onClick={() => speakEnglish(rescueFrameOfDay.frameText)}
              className="btn-secondary px-3 py-1.5 text-xs shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Listen</span>
            </button>
          </div>

          {/* Due Spaced Error Cards (+1d -> +3d -> +7d -> +21d -> +60d) */}
          {dueErrors.length === 0 ? (
            <div className="p-3.5 bg-[#FBFBF8] border border-[#E4E4DF] text-xs text-[#52525B]">
              No past spoken slips are due today ({todayLogical}). Once you run
              your Block 3 Neon Audit, your top 3 fixes will schedule here
              automatically at <strong>+1d → +3d → +7d → +21d → +60d</strong>!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dueErrors.slice(0, 6).map((err) => {
                const isRevealed = Boolean(revealedDueIds[err.id]);
                const intervalLabel =
                  err.intervalStage === 0
                    ? "+1d"
                    : `+${SPACED_INTERVAL_DAYS[err.intervalStage] ?? 60}d`;
                return (
                  <div
                    key={err.id}
                    className="p-3.5 bg-[#FBFBF8] border-1.5 border-[#111111] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="px-1.5 py-0.5 bg-[#FFFDF0] border border-[#111111] font-bold">
                        {ERROR_CATEGORY_LABELS[err.errorCategory]?.labelEn ??
                          err.errorCategory}
                      </span>
                      <span className="text-[#15803D] font-bold">
                        Stage {err.intervalStage + 1}/5 ({intervalLabel})
                      </span>
                    </div>

                    <div className="text-xs text-[#B91C1C]">
                      <span className="font-mono text-[10px]">SLIP:</span>{" "}
                      <span className="line-through">{err.originalSlip}</span>
                    </div>

                    {err.selfRepairHint && (
                      <div className="text-[11px] text-[#52525B] italic">
                        Hint: {err.selfRepairHint}
                      </div>
                    )}

                    {!isRevealed ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedDueIds((p) => ({ ...p, [err.id]: true }))
                        }
                        className="btn-outline-ink px-3 py-1 text-[11px]"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Try Fix Aloud, Then Reveal Officer Line</span>
                      </button>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-extrabold text-[#111111] flex items-start justify-between gap-2">
                          <span>{err.officerUpgrade}</span>
                          <button
                            type="button"
                            onClick={() => speakEnglish(err.officerUpgrade)}
                            className="p-1 bg-white border border-[#111111] cursor-pointer shrink-0"
                            title="Listen"
                          >
                            <Volume2 className="w-3 h-3" />
                          </button>
                        </div>
                        {err.whyReason && (
                          <div className="text-[11px] text-[#52525B]">
                            Rule: {err.whyReason}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busyErrorId === err.id}
                            onClick={() =>
                              void handlePracticeError(err.id, "spoke_3x")
                            }
                            className="btn-primary px-3 py-1 text-[11px]"
                          >
                            <Check className="w-3 h-3" />
                            <span>✓ Spoke 3× Aloud (Advance)</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyErrorId === err.id}
                            onClick={() =>
                              void handlePracticeError(err.id, "reset_1d")
                            }
                            className="btn-outline-ink px-2.5 py-1 text-[11px]"
                          >
                            Still Tricky (+1d)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOCK 1 (Min 3–7): Capped Rhythm & Stress Shadowing (4–5 Passes)    */}
      {/* =================================================================== */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold">
            <Volume2 className="w-4 h-4 text-[#4ADE80]" />
            <span>
              BLOCK 1 (MIN 3–7) • CAPPED RHYTHM SHADOWING (
              {campaign.phase.minutesSplit.shadow} MIN)
            </span>
            <span className="px-2 py-0.5 bg-white/15 text-[10px]">
              WHERE: BBC / NOTEBOOKLM + TIMER
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.shadowingDone}
              onChange={() =>
                onPatchDailyLog({ shadowingDone: !dailyLog.shadowingDone })
              }
              className="w-3.5 h-3.5 accent-[#4ADE80]"
            />
            <span>Shadowing Done</span>
          </label>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <div className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bangla">
            <div>
              <strong>{isEn ? "Step 1:" : "ধাপ ১:"}</strong>{" "}
              {isEn
                ? "Pick a 45–60s clip (BBC 6 Min, Daily Star, or your BCS notes inside Gemini Notebook Audio Overview)."
                : "৪৫–৬০ সেকেন্ডের একটি অডিও ক্লিপ নিন (BBC বা নিজের BCS নোটের NotebookLM অডিও)।"}
            </div>
            <div>
              <strong>{isEn ? "Step 2:" : "ধাপ ২:"}</strong>{" "}
              {isEn
                ? "Listen once to understand 100%, then hit Start & echo 0.5s behind copying key word stress."
                : "প্রথমে ১ বার শুনে অর্থ বুঝুন, তারপর বক্তার ০.৫ সেকেন্ড পরপরই জোর দিয়ে রিপিট করুন।"}
            </div>
            <div>
              <strong>{isEn ? "Step 3:" : "ধাপ ৩:"}</strong>{" "}
              {isEn
                ? "Tap Pass 1 -> Pass 5 and STOP at 5 passes (never waste time chasing fake accents!)."
                : "Pass 1 থেকে Pass 5 পর্যন্ত ট্যাপ করে থামুন—বিদেশি অ্যাক্সেন্ট নকল করার দরকার নেই!"}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-lg font-extrabold text-[#16A34A]">
                {fmtClock(shadowSecs)}
              </span>
              <button
                type="button"
                onClick={() => setShadowRunning((r) => !r)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {shadowRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>
                  {shadowRunning
                    ? "Pause"
                    : `Start ${campaign.phase.minutesSplit.shadow}m`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShadowRunning(false);
                  setShadowSecs(defaultShadowSecs);
                }}
                className="p-1.5 border border-[#111111] bg-white cursor-pointer"
                aria-label="Reset shadowing timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
              {[1, 2, 3, 4, 5].map((pass) => {
                const active = dailyLog.shadowingPasses >= pass;
                return (
                  <button
                    key={pass}
                    type="button"
                    onClick={() =>
                      onPatchDailyLog({
                        shadowingPasses: pass,
                        shadowingDone: pass >= 4 ? true : dailyLog.shadowingDone,
                      })
                    }
                    className={`px-2.5 py-1 border cursor-pointer ${
                      active
                        ? "bg-[#16A34A] text-white border-[#111111] font-bold"
                        : "bg-white text-[#52525B] border-[#E4E4DF]"
                    }`}
                  >
                    Pass {pass}
                    {pass === 5 ? " (Cap)" : ""}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 text-[11px] font-mono">
              <a
                href="https://notebooklm.google.com/"
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 border border-[#111111] bg-[#FBFBF8] font-bold hover:bg-[#16A34A] hover:text-white"
              >
                NotebookLM ↗
              </a>
              <a
                href="https://www.bbc.co.uk/learningenglish/english/features/6-minute-english"
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 border border-[#111111] bg-[#FBFBF8] font-bold hover:bg-[#16A34A] hover:text-white"
              >
                BBC 6m ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOCK 2 (Min 7–22): 3-Word Hints + Uninterrupted Live Speaking      */}
      {/* =================================================================== */}
      <section className="card-featured bg-white overflow-hidden">
        <div className="bg-[#16A34A] text-white px-4 sm:px-5 py-2.5 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold">
            <Mic className="w-4 h-4" />
            <span>
              BLOCK 2 (MIN 7–22) • 3-HINT BUFFER &amp; UNINTERRUPTED VOICE
            </span>
            <span className="px-2 py-0.5 bg-[#111111] text-[#FACC15] text-[10px]">
              {isAiStudioPhase
                ? "WHERE: DESKTOP AI STUDIO LIVE + WEBCAM"
                : "WHERE: PHONE GEMINI APP → LIVE WAVE ICON"}
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer bg-[#111111] px-3 py-1 border border-white/25">
            <input
              type="checkbox"
              checked={dailyLog.speakingDone}
              onChange={() =>
                onPatchDailyLog({ speakingDone: !dailyLog.speakingDone })
              }
              className="w-3.5 h-3.5 accent-[#4ADE80]"
            />
            <span>Live Speaking Done</span>
          </label>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Clear 4-Step Instruction Strip */}
          <div className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] font-bangla">
            <div>
              <strong className="text-[#15803D]">
                {isEn
                  ? "Step 1 (Study -> Close Book):"
                  : "ধাপ ১ (পড়ে বই বন্ধ করুন):"}
              </strong>{" "}
              {isEn
                ? "Read the chapter/editorial first, CLOSE the book/PDF, then explain it aloud in English (Protégé Effect)."
                : "আগে বই বা পত্রিকা পড়ে বুঝুন, তারপর বই বন্ধ করে না দেখে ইংরেজিতে মূল কথাটি বলুন।"}
            </div>
            <div>
              <strong className="text-[#111111]">
                {isEn ? "Step 2 (2m Buffer):" : "ধাপ ২ (২ মি হিন্টস):"}
              </strong>{" "}
              {isEn
                ? "Jot max 3 short noun hints (2–4 words each, never full sentences!), then click Hide Hints."
                : "মাত্র ৩টি ২–৪ শব্দের ছোট হিন্ট লিখে Hide Hints চাপুন (পুরো বাক্য লিখবেন না)।"}
            </div>
            <div>
              <strong className="text-[#111111]">
                {isEn ? "Step 3 (Start Voice AI):" : "ধাপ ৩ (ভয়েস শুরু):"}
              </strong>{" "}
              {isEn
                ? isAiStudioPhase
                  ? "Paste the 3-Member Board instruction at aistudio.google.com/live with Webcam ON."
                  : "Put on earphones, tap Live in phone Gemini app & read the 20s Setup Box aloud."
                : "ইয়ারফোনে Gemini Live খুলে নিচের ২০ সেকেন্ডের সেটআপ বাক্যটি পড়ে নিন।"}
            </div>
            <div>
              <strong className="text-[#111111]">
                {isEn ? "Step 4 (Never Stop):" : "ধাপ ৪ (থামবেন না):"}
              </strong>{" "}
              {isEn
                ? "Keep talking under 13m. Never restart mid-clause! If stuck, glance at the Rescue Phrases."
                : "১৩ মি-এর আগেই শেষ করুন। মাঝপথে গ্রামার ঠিক করতে থামবেন না—আটকালে রেসকিউ ফ্রেজ দেখুন।"}
            </div>
          </div>

          {/* Simplified Topic Card (Auto-Synced + Optional Hidden Category) */}
          <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-[#52525B]">
                  {isEn ? "Today's Speaking Topic" : "আজকের স্পিকিং টপিক"}
                </label>
                {(topicAutoFilledFromNewspaper || matchedNewsTopic) && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[10px] font-mono font-bold text-[#15803D]">
                    <Newspaper className="w-3 h-3" />
                    <span>
                      ✓{" "}
                      {isEn
                        ? "Auto-Synced from Module 02"
                        : "Module 02 পত্রিকা থেকে অটো-যুক্ত"}
                    </span>
                  </span>
                )}
                <span className="px-2 py-0.5 bg-white border border-[#E4E4DF] text-[10px] font-mono text-[#52525B]">
                  {isEn
                    ? VIVA_DOMAIN_LABELS[dailyLog.vivaDomain]?.labelEn
                    : VIVA_DOMAIN_LABELS[dailyLog.vivaDomain]?.labelBn}
                </span>
                <button
                  type="button"
                  onClick={() => setShowDomainOverride((v) => !v)}
                  className="text-[10px] font-mono font-bold text-[#52525B] hover:text-[#111111] underline cursor-pointer"
                >
                  {showDomainOverride
                    ? isEn
                      ? "Hide category"
                      : "বন্ধ করুন"
                    : isEn
                      ? "Change"
                      : "বদলান"}
                </button>
              </div>

              <button
                type="button"
                disabled={generatingHints}
                onClick={() => void handleAutoGenerateHints()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono font-bold border border-[#111111] bg-[#ECFDF3] text-[#15803D] hover:bg-[#16A34A] hover:text-white cursor-pointer disabled:opacity-50"
              >
                {generatingHints ? (
                  <AlMuflihSpinner size="xs" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {generatingHints
                    ? "Auto-Picking Topic & Hints..."
                    : newspaperTopics.length > 0
                      ? isEn
                        ? "Auto-Pick from Editorial + 3 Hints (Free AI)"
                        : "পত্রিকা থেকে টপিক ও ৩ হিন্টস তৈরি (ফ্রি AI)"
                      : isEn
                        ? "Auto-Fill 3 Hints + Viva Q (Free AI)"
                        : "৩ হিন্টস ও প্রশ্ন তৈরি (ফ্রি AI)"}
                </span>
              </button>
            </div>

            <input
              value={dailyLog.topicTitle ?? ""}
              onChange={(e) => {
                setGeneratedVivaQ(null);
                onPatchDailyLog({ topicTitle: e.target.value });
              }}
              placeholder={weeklySuggestion.suggestedTopicEn}
              className="input-minimal text-xs font-bold py-2 bg-white"
            />

            {showDomainOverride && (
              <div className="p-2.5 bg-white border border-[#E4E4DF] flex flex-wrap items-center gap-2">
                <label className="text-[10px] font-mono font-bold uppercase text-[#52525B]">
                  {isEn ? "Category Override:" : "ক্যাটাগরি পরিবর্তন:"}
                </label>
                <select
                  value={dailyLog.vivaDomain}
                  onChange={(e) => {
                    onPatchDailyLog({
                      vivaDomain: e.target.value as VivaDomainKey,
                    });
                    setShowDomainOverride(false);
                  }}
                  className="input-minimal text-xs font-mono py-1 w-auto flex-1 max-w-sm"
                >
                  {Object.entries(VIVA_DOMAIN_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {isEn ? v.labelEn : v.labelBn}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Compact 1-Line Source Switcher Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold uppercase text-[#52525B]">
                {isEn ? "Source:" : "উৎস:"}
              </span>
              {newspaperTopics.map((cand) => {
                const isSelected =
                  activeTopic.trim().toLowerCase() ===
                  cand.title.trim().toLowerCase();
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => {
                      setGeneratedVivaQ(null);
                      onPatchDailyLog({
                        topicTitle: cand.title,
                        vivaDomain: cand.suggestedDomain,
                      });
                    }}
                    title={cand.title}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border cursor-pointer ${
                      isSelected
                        ? "bg-[#16A34A] text-white border-[#111111] font-bold"
                        : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                    }`}
                  >
                    <Newspaper className="w-3 h-3 shrink-0" />
                    <span>{cand.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setGeneratedVivaQ(null);
                  onPatchDailyLog({
                    topicTitle: weeklySuggestion.suggestedTopicEn,
                    vivaDomain: weeklySuggestion.vivaDomain,
                  });
                }}
                title={weeklySuggestion.suggestedTopicEn}
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border cursor-pointer ${
                  activeTopic.trim().toLowerCase() ===
                  weeklySuggestion.suggestedTopicEn.trim().toLowerCase()
                    ? "bg-[#111111] text-[#FACC15] border-[#111111] font-bold"
                    : "bg-white text-[#52525B] border-[#E4E4DF] hover:border-[#111111]"
                }`}
              >
                <span>📅 Weekly Default ({weeklySuggestion.dayName})</span>
              </button>
              {newspaperTopics.length === 0 && (
                <Link
                  href="/bcs/newspaper"
                  className="text-[10px] font-mono font-bold text-[#16A34A] hover:underline ml-1"
                >
                  + Add an editorial in Module 02 → auto-appears here
                </Link>
              )}
              {(dailyLog.vivaDomain === "constitution_liberation" ||
                weeklySuggestion.vivaDomain === "constitution_liberation") &&
                constitutionTopics.map((ct) => (
                  <button
                    key={`const_${ct.unitNumber}`}
                    type="button"
                    onClick={() => {
                      setGeneratedVivaQ(null);
                      onPatchDailyLog({
                        topicTitle: `Constitution Unit ${ct.unitNumber}: ${ct.titleEn}`,
                        vivaDomain: "constitution_liberation",
                        threeBulletCues: [
                          ct.articleKeys.slice(0, 3).join(", ").toUpperCase(),
                          ct.summaryEn.slice(0, 42),
                          "1972 -> 2024-26 -> Reform",
                        ],
                      });
                    }}
                    title={ct.summaryEn}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border border-[#111111] bg-[#ECFDF3] text-[#15803D] font-bold hover:bg-[#16A34A] hover:text-white cursor-pointer"
                  >
                    <span>⚖️ Const U{ct.unitNumber}</span>
                  </button>
                ))}
            </div>

            {todayActiveVocabWords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[#52525B]">
                <span>Optional Vocab &amp; Editorial Chunks:</span>
                {todayActiveVocabWords.map((w) => (
                  <span
                    key={w}
                    className="px-2 py-0.5 bg-white border border-[#E4E4DF] text-[#111111] font-semibold"
                  >
                    {w}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 2-Min Introvert 3-Bullet Cue Buffer */}
          <div className="p-3.5 bg-[#FFFDF0] border border-[#111111] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-extrabold text-[#111111]">
                2-MIN CALM 3-HINT BUFFER • {fmtClock(bufferSecs)}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBufferRunning((r) => !r)}
                  className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white cursor-pointer"
                >
                  {bufferRunning ? "Pause 2m" : "Start 2m Prep"}
                </button>
                <button
                  type="button"
                  onClick={() => setCuesHidden((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold bg-[#111111] text-[#FACC15] cursor-pointer"
                >
                  {cuesHidden ? (
                    <Eye className="w-3 h-3" />
                  ) : (
                    <EyeOff className="w-3 h-3" />
                  )}
                  <span>
                    {cuesHidden ? "Show Hints" : "Hide Hints & Speak"}
                  </span>
                </button>
              </div>
            </div>

            {hintsError && (
              <div className="text-[11px] font-bold text-[#DC2626]">
                {hintsError}
              </div>
            )}

            {generatedVivaQ && (
              <div className="p-2.5 bg-white border-1.5 border-[#16A34A] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-[10px] font-extrabold text-[#15803D] uppercase">
                    🎯 BPSC VIVA QUESTION TO ANSWER
                    {hintsModelUsed ? ` (${hintsModelUsed})` : ""}:
                  </span>
                  <div className="font-bold text-[#111111] mt-0.5">
                    &ldquo;{generatedVivaQ}&rdquo;
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakEnglish(generatedVivaQ)}
                  className="btn-secondary px-2.5 py-1 text-[11px] shrink-0"
                >
                  <Volume2 className="w-3 h-3 text-[#16A34A]" />
                  <span>Listen</span>
                </button>
              </div>
            )}

            {!cuesHidden ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[0, 1, 2].map((idx) => (
                  <input
                    key={idx}
                    maxLength={45}
                    value={dailyLog.threeBulletCues[idx] ?? ""}
                    onChange={(e) => {
                      const next = [...dailyLog.threeBulletCues];
                      next[idx] = e.target.value;
                      onPatchDailyLog({ threeBulletCues: next });
                    }}
                    placeholder={
                      idx === 0
                        ? "Hint 1: Core definition / point"
                        : idx === 1
                        ? "Hint 2: 1 real BD example"
                        : "Hint 3: Balanced solution"
                    }
                    className="input-minimal text-xs py-1.5 bg-white"
                  />
                ))}
              </div>
            ) : (
              <div className="p-2.5 bg-white border border-[#16A34A] text-xs font-semibold text-[#15803D]">
                ✓ Hints folded! Speak closed-book from memory using simple
                sentences.
              </div>
            )}
          </div>

          {/* Collapsible Emergency Anti-Freeze Rescue Strip */}
          <div className="border border-[#E4E4DF] bg-white">
            <button
              type="button"
              onClick={() => setShowRescueStrip((v) => !v)}
              className="w-full px-3.5 py-2 bg-[#FBFBF8] flex items-center justify-between text-[11px] font-mono font-bold text-[#111111] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>
                  EMERGENCY ANTI-FREEZE: 5 OFFICER RESCUE PHRASES (GLANCE IF
                  STUCK)
                </span>
              </span>
              <span>{showRescueStrip ? "Hide" : "Show"}</span>
            </button>
            {showRescueStrip && (
              <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                {OFFICER_RESCUE_FRAMES.map((f) => (
                  <div
                    key={f.id}
                    className="p-2 bg-[#FBFBF8] border border-[#E4E4DF]"
                  >
                    <div className="font-bold text-[#15803D]">
                      {isEn ? f.functionTitleEn : f.functionTitleBn}
                    </div>
                    <div className="text-[#111111] font-medium">
                      &ldquo;{f.frameText}&rdquo;
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Engine A Kickoff Prompt + Dual Timers (3/2/1 + 12m Live Q&A) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 p-4 bg-[#ECFDF3]/45 border-1.5 border-[#16A34A] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-extrabold text-[#15803D]">
                  {isAiStudioPhase
                    ? "DESKTOP AI STUDIO LIVE (WEBCAM + 3-MEMBER BOARD)"
                    : "PHONE GEMINI LIVE (READ THIS 20S SETUP ALOUD)"}
                </span>
                <select
                  value={dailyLog.engineSurface}
                  onChange={(e) =>
                    onPatchDailyLog({ engineSurface: e.target.value })
                  }
                  className="input-minimal text-[10px] font-mono py-0.5 px-2 w-auto"
                >
                  <option value="gemini_live_mobile">
                    Mobile Gemini Live (M1–5)
                  </option>
                  <option value="ai_studio_live_webcam">
                    Desktop AI Studio Webcam (M6–10)
                  </option>
                </select>
              </div>

              {!isAiStudioPhase ? (
                <label className="flex items-center gap-2 text-[11px] font-bold text-[#15803D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clilBriefingFirst}
                    onChange={() => setClilBriefingFirst((v) => !v)}
                    className="accent-[#16A34A]"
                  />
                  <span>
                    {isEn
                      ? "CLIL Mode: Give 90s closed-book briefing BEFORE follow-up Q&A (Phase 2+)"
                      : "CLIL মোড: আগে ৯০ সে. না দেখে ব্রিফিং দিন, তারপর প্রশ্নোত্তর (মাস ৩+)"}
                  </span>
                </label>
              ) : (
                <div className="px-2.5 py-1.5 bg-[#FFFDF0] border border-[#111111] text-[10px] font-semibold text-[#111111]">
                  <strong>Privacy Note:</strong> Free-tier AI Studio Live
                  sessions may be reviewed by Google — keep real NID numbers,
                  BPSC roll numbers &amp; certificates off webcam and prompts.
                </div>
              )}

              <p className="text-xs text-[#111111] bg-white p-2.5 border border-[#E4E4DF] leading-relaxed max-h-32 overflow-y-auto">
                {isAiStudioPhase ? aiStudioInstruction : mobileKickoffCue}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      "engineA",
                      isAiStudioPhase ? aiStudioInstruction : mobileKickoffCue
                    )
                  }
                  className="btn-primary px-3.5 py-1.5 text-xs"
                >
                  {copiedKey === "engineA" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === "engineA"
                      ? "Copied Live Setup!"
                      : isAiStudioPhase
                      ? "Copy 3-Member Board Prompt"
                      : "Copy 20s Mobile Kickoff Cue"}
                  </span>
                </button>
                {isAiStudioPhase && (
                  <a
                    href="https://aistudio.google.com/live"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline-ink px-3 py-1.5 text-xs"
                  >
                    Open AI Studio Live ↗
                  </a>
                )}
              </div>
            </div>

            {/* Simplified 2-Step Speaking Action Cards */}
            <div className="lg:col-span-6 space-y-3">
              {/* STEP 2A: SOLO 3-2-1 WARM-UP */}
              <div className="p-4 bg-[#FBFBF8] border-1.5 border-[#111111] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono font-extrabold text-[#111111]">
                      STEP 2A • SOLO 3-2-1 WARM-UP (6.5M • ALONE, NO AI)
                    </div>
                    <p className="text-[11px] text-[#52525B] font-bangla mt-0.5 leading-snug">
                      {isEn
                        ? "Speak ALONE (before Gemini Live) 3 times on today's topic: 3m -> 2m -> 1m. Say the same ideas faster each round. (Optional on busy days)."
                        : "Gemini Live শুরুর আগে একা ৩ বার বলুন: ৩ মি -> ২ মি -> ১ মি। প্রতি রাউন্ডে একই কথা আরও পরিষ্কার ও দ্রুত বলুন। (ব্যস্ত থাকলে সরাসরি ২বি-তে যান)।"}
                    </p>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <div className="text-lg font-extrabold text-[#16A34A]">
                      {fmtClock(monoSecs)}
                    </div>
                    <div className="text-[10px] font-bold text-[#52525B]">
                      {currentMonoStage.roundName}
                    </div>
                  </div>
                </div>

                {/* 3 Visual Round Pills */}
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
                  {[
                    { idx: 0, title: "Round 1 (3m)" },
                    { idx: 2, title: "Round 2 (2m)" },
                    { idx: 3, title: "Round 3 (1m)" },
                  ].map((r) => {
                    const isCurrent = monoStageIdx === r.idx;
                    const isPassed = monoStageIdx > r.idx;
                    return (
                      <button
                        key={r.idx}
                        type="button"
                        onClick={() => {
                          setMonoStageIdx(r.idx);
                          setMonoSecs(MONO_321_STAGES[r.idx].secs);
                          setMonoRunning(true);
                        }}
                        className={`px-2 py-1.5 font-bold border text-center cursor-pointer ${
                          isCurrent
                            ? "bg-[#111111] text-[#FACC15] border-[#111111]"
                            : isPassed
                              ? "bg-[#ECFDF3] text-[#15803D] border-[#16A34A]"
                              : "bg-white text-[#52525B] border-[#E4E4DF]"
                        }`}
                      >
                        {isPassed ? "✓ " : ""}
                        {r.title}
                      </button>
                    );
                  })}
                </div>

                {monoStageIdx === 1 && (
                  <div className="p-2 bg-[#FFFDF0] border border-[#111111] text-[11px] font-semibold text-[#111111]">
                    ✓ Round 1 finished! Catch a quick 30s calm breath, or skip
                    straight to Round 2 (2:00).
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!monoRunning && monoSecs === 0) {
                        setMonoStageIdx(0);
                        setMonoSecs(MONO_321_STAGES[0].secs);
                        setMonoRunning(true);
                      } else {
                        setMonoRunning((r) => !r);
                      }
                    }}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    {monoRunning ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {monoRunning
                        ? "Pause"
                        : monoSecs === 0
                          ? "Restart 3/2/1"
                          : monoAtFull
                            ? `Start ${currentMonoStage.shortLabel}`
                            : "Resume"}
                    </span>
                  </button>

                  {monoStageIdx < MONO_321_STAGES.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = monoStageIdx === 0 ? 2 : monoStageIdx + 1;
                        setMonoRunning(false);
                        setMonoStageIdx(nextIdx);
                        setMonoSecs(MONO_321_STAGES[nextIdx].secs);
                      }}
                      className="btn-outline-ink px-2.5 py-1.5 text-[11px]"
                    >
                      Skip →
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMonoRunning(false);
                      setMonoStageIdx(0);
                      setMonoSecs(MONO_321_STAGES[0].secs);
                    }}
                    className="p-1.5 border border-[#111111] bg-white cursor-pointer"
                    aria-label="Reset 3/2/1 timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dailyLog.monologue321Done}
                      onChange={() => {
                        const next = !dailyLog.monologue321Done;
                        onPatchDailyLog({
                          monologue321Done: next,
                          speakingDurationSecs: computeSpeakingDurationSecs({
                            monoDone: next,
                            monoStageIdx,
                            monoSecs,
                            qaDone: dailyLog.liveVivaQaDone,
                            qaSecs,
                          }),
                        });
                      }}
                      className="w-4 h-4 accent-[#16A34A]"
                    />
                    <span>Step 2A Done</span>
                  </label>
                </div>
              </div>

              {/* STEP 2B: GEMINI LIVE VOICE PRACTICE */}
              <div className="p-4 bg-white border-1.5 border-[#111111] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-mono font-extrabold text-[#111111]">
                    STEP 2B • GEMINI LIVE VOICE (10–12M • WITH AI)
                  </div>
                  <div className="font-mono text-lg font-extrabold text-[#111111]">
                    {fmtClock(qaSecs)}
                  </div>
                </div>

                <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF] text-[11px] font-bangla text-[#52525B] space-y-0.5 leading-snug">
                  <div>
                    <strong className="text-[#111111]">1.</strong>{" "}
                    {isEn
                      ? "Copy the green Setup Box on the left & open Gemini Live (earphones on)."
                      : "বাঁ পাশের সবুজ সেটআপ বক্স কপি করে ইয়ারফোনে Gemini Live খুলুন।"}
                  </div>
                  <div>
                    <strong className="text-[#111111]">2.</strong>{" "}
                    {isEn
                      ? "Tap Start 12m Timer so you end safely before Gemini Live's 15-min cutoff."
                      : "Start 12m Timer চাপুন—১৫ মি-এ কল কাটার আগেই ভদ্রভাবে শেষ করতে।"}
                  </div>
                  <div>
                    <strong className="text-[#111111]">3.</strong>{" "}
                    {isEn
                      ? "Speak nonstop (read today's 20s cue aloud first), then tick Done."
                      : "না থেমে কথা বলে শেষ করে Step 2B Done টিক দিন।"}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!qaRunning && qaSecs === 0) {
                        setQaSecs(720);
                        setQaRunning(true);
                      } else {
                        setQaRunning((r) => !r);
                      }
                    }}
                    className="btn-secondary px-3.5 py-1.5 text-xs"
                  >
                    {qaRunning ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-[#16A34A]" />
                    )}
                    <span>
                      {qaRunning
                        ? "Pause"
                        : qaAtFull
                          ? "Start 12m Timer"
                          : qaSecs === 0
                            ? "Restart 12m"
                            : "Resume"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQaRunning(false);
                      setQaSecs(720);
                    }}
                    className="p-1.5 border border-[#111111] bg-white cursor-pointer"
                    aria-label="Reset 12m Live timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dailyLog.liveVivaQaDone}
                      onChange={() => {
                        const next = !dailyLog.liveVivaQaDone;
                        onPatchDailyLog({
                          liveVivaQaDone: next,
                          ...(next ? { speakingDone: true } : {}),
                          speakingDurationSecs: computeSpeakingDurationSecs({
                            monoDone: dailyLog.monologue321Done,
                            monoStageIdx,
                            monoSecs,
                            qaDone: next,
                            qaSecs,
                          }),
                        });
                      }}
                      className="w-4 h-4 accent-[#16A34A]"
                    />
                    <span>Step 2B Done</span>
                  </label>
                </div>

                {/* Collapsible Month 6+ Extras */}
                <div className="pt-1 border-t border-[#E4E4DF]">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedExtras((v) => !v)}
                    className="text-[10px] font-mono font-bold text-[#52525B] hover:text-[#111111] cursor-pointer"
                  >
                    {showAdvancedExtras ? "▾" : "▸"} Month 6+ / Rung 4+ Extras
                    (Webcam &amp; Bangla Switch)
                  </button>
                  {showAdvancedExtras && (
                    <div className="flex flex-wrap gap-3 pt-2 text-[11px] font-semibold text-[#52525B]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dailyLog.webcamPostureActive}
                          onChange={() =>
                            onPatchDailyLog({
                              webcamPostureActive:
                                !dailyLog.webcamPostureActive,
                            })
                          }
                          className="accent-[#16A34A]"
                        />
                        <span>Webcam Eye-Contact ON</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dailyLog.banglaSwitchHandled}
                          onChange={() =>
                            onPatchDailyLog({
                              banglaSwitchHandled:
                                !dailyLog.banglaSwitchHandled,
                            })
                          }
                          className="accent-[#16A34A]"
                        />
                        <span>Handled Bangla↔English Switch</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOCK 3 (Min 22–28): 1-Pass Self-Repair Audit & 3x Aloud Motor Lock */}
      {/* =================================================================== */}
      <section className="card-crisp bg-white overflow-hidden">
        <div className="bg-[#111111] text-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold">
            <Sparkles className="w-4 h-4 text-[#4ADE80]" />
            <span>
              BLOCK 3 (MIN 22–28) • 1-PASS SELF-REPAIR AUDIT &amp; 3× ALOUD
            </span>
            <span className="px-2 py-0.5 bg-white/15 text-[10px]">
              WHERE: GEMINI 4 NEON PRO → PASTE HERE
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={dailyLog.spokenRepairs3xDone}
              onChange={() =>
                onPatchDailyLog({
                  spokenRepairs3xDone: !dailyLog.spokenRepairs3xDone,
                  neonAuditDone: true,
                })
              }
              className="w-3.5 h-3.5 accent-[#4ADE80]"
            />
            <span>Spoke Fixes 3× Aloud ✓</span>
          </label>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bangla">
            <div>
              <strong className="text-[#15803D]">
                {isEn ? "Step 1:" : "ধাপ ১:"}
              </strong>{" "}
              {isEn
                ? "Tap End in Live, copy /bcs-neon-auditor (1-Pass) below & send in that chat."
                : "Live কল End করে নিচের /bcs-neon-auditor কপি করে ঐ চ্যাটে দিন।"}
            </div>
            <div>
              <strong className="text-[#111111]">
                {isEn ? "Step 2 (1-Pass Self-Repair):" : "ধাপ ২ (সেলফ-রিপেয়ার):"}
              </strong>{" "}
              {isEn
                ? "Pause 15s on Neon's Part 1 hints & try fixing aloud yourself BEFORE checking Part 2 upgrades!"
                : "উত্তরের Part 1 হিন্ট দেখে ১৫ সেকেন্ড নিজে শুদ্ধ করে বলুন, তারপর Part 2 মিলিয়ে ৩ বার পড়ুন!"}
            </div>
            <div>
              <strong className="text-[#111111]">
                {isEn ? "Step 3:" : "ধাপ ৩:"}
              </strong>{" "}
              {isEn
                ? "1-Paste Neon's JSON block below to schedule those 3 lines into your +1d → +60d vault."
                : "Neon-এর উত্তরটি নিচে পেস্ট করলে ৩টি বাক্য স্বয়ংক্রিয়ভাবে +১→+৬০ দিনের রিভিশনে যোগ হবে।"}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                void copyText(
                  "neonAudit",
                  buildNeonAuditorRunPrompt(activeTopic, vivaProfile)
                )
              }
              className="btn-primary px-4 py-2 text-xs"
            >
              {copiedKey === "neonAudit" ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedKey === "neonAudit"
                  ? "Copied /bcs-neon-auditor!"
                  : "Copy /bcs-neon-auditor (1-Pass Prompt)"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setImporterOpen((v) => !v)}
              className="btn-secondary px-4 py-2 text-xs"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>
                {importerOpen ? "Hide Paste Box" : "1-Paste Neon Audit Output"}
              </span>
            </button>

            <a
              href="https://gemini.google.com/"
              target="_blank"
              rel="noreferrer"
              className="btn-outline-ink px-3 py-2 text-xs"
            >
              Open Gemini Neon ↗
            </a>
          </div>

          {importerOpen && (
            <div className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-3">
              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste Gemini 4 Neon's reply here (with ---AL-MUFLIH-SPEAKING-IMPORT--- JSON OR raw plain feedback text — Smart AI Extractor works for both!)"
                className="input-minimal font-mono text-xs bg-white"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!pasteText.trim() || extractingAudit}
                  onClick={() => void handleParseAudit()}
                  className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
                >
                  {extractingAudit ? (
                    <AlMuflihSpinner size="xs" invert />
                  ) : (
                    <HelpCircle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {extractingAudit
                      ? "Smart-Extracting Neon Reply..."
                      : "Preview 1-Pass Self-Repair Cards"}
                  </span>
                </button>
                {parseError && (
                  <span className="text-xs font-bold text-[#DC2626]">
                    {parseError}
                  </span>
                )}
              </div>

              {parsedAudit && (
                <div className="space-y-3 pt-2 border-t border-[#E4E4DF]">
                  {extractSourceNote && (
                    <div className="text-[11px] font-mono font-bold text-[#15803D]">
                      ✓ {extractSourceNote}
                    </div>
                  )}
                  {parsedAudit.vivaSubstanceNote && (
                    <div className="p-2.5 bg-[#FFFDF0] border border-[#111111] text-xs">
                      <strong className="font-mono text-[10px] uppercase text-[#15803D]">
                        VIVA SUBSTANCE NOTE:
                      </strong>{" "}
                      {parsedAudit.vivaSubstanceNote}
                    </div>
                  )}

                  {parsedAudit.errors.map((err, idx) => {
                    const shown = Boolean(revealedImportIdx[idx]);
                    return (
                      <div
                        key={idx}
                        className="p-3 bg-white border border-[#111111] space-y-1.5 text-xs"
                      >
                        <div className="text-[#B91C1C]">
                          <strong>Slip {idx + 1}:</strong>{" "}
                          <span className="line-through">
                            {err.originalSlip}
                          </span>
                        </div>
                        <div className="text-[#52525B] italic">
                          Self-Repair Hint: {err.selfRepairHint}
                        </div>
                        {!shown ? (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedImportIdx((p) => ({
                                ...p,
                                [idx]: true,
                              }))
                            }
                            className="btn-outline-ink px-2.5 py-1 text-[11px]"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Reveal Officer Upgrade (Say 3× Aloud!)</span>
                          </button>
                        ) : (
                          <div className="p-2 bg-[#ECFDF3] border border-[#16A34A] text-[#111111] font-bold">
                            ✓ Officer Upgrade: {err.officerUpgrade}
                            {err.whyReason && (
                              <div className="text-[11px] font-normal text-[#52525B] mt-0.5">
                                {err.whyReason}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    disabled={savingAudit}
                    onClick={() => void handleSaveParsedAudit()}
                    className="btn-primary px-5 py-2 text-xs"
                  >
                    {savingAudit ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      Save {parsedAudit.errors.length} Fixes to +1d → +60d Vault
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {auditToast && (
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bold text-[#15803D]">
              ✓ {auditToast}
            </div>
          )}

          {/* Quick Manual Add Slip Fallback */}
          <form
            onSubmit={handleAddManualError}
            className="p-3.5 bg-[#FBFBF8] border border-[#E4E4DF] space-y-2"
          >
            <div className="text-[10px] font-mono font-bold uppercase text-[#52525B]">
              OR QUICK-ADD 1 SPOKEN SLIP MANUALLY (+1D SPACED VAULT)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <select
                value={manualCategory}
                onChange={(e) =>
                  setManualCategory(e.target.value as SpeakingErrorCategory)
                }
                className="sm:col-span-3 input-minimal text-[11px] font-mono py-1.5"
              >
                {Object.entries(ERROR_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.labelEn}
                  </option>
                ))}
              </select>
              <input
                value={manualSlip}
                onChange={(e) => setManualSlip(e.target.value)}
                placeholder="My spoken slip (e.g. He give many example)"
                className="sm:col-span-3 input-minimal text-xs py-1.5"
              />
              <input
                value={manualUpgrade}
                onChange={(e) => setManualUpgrade(e.target.value)}
                placeholder="Officer upgrade (e.g. He cites several examples)"
                className="sm:col-span-4 input-minimal text-xs py-1.5"
              />
              <button
                type="submit"
                disabled={
                  savingManual || !manualSlip.trim() || !manualUpgrade.trim()
                }
                className="sm:col-span-2 btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Fix</span>
              </button>
            </div>
            <input
              value={manualWhy}
              onChange={(e) => setManualWhy(e.target.value)}
              placeholder="Optional 1-line rule (e.g. 3rd-person singular -s + plural after 'several')"
              className="input-minimal text-[11px] py-1"
            />
          </form>

          {dailyLog.vivaSubstanceNote && (
            <div className="p-3 bg-[#FFFDF0] border border-[#E4E4DF] text-xs">
              <strong className="font-mono text-[10px] uppercase text-[#52525B]">
                TODAY&apos;S VIVA SUBSTANCE NOTE:
              </strong>{" "}
              {dailyLog.vivaSubstanceNote}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
