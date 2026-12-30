"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  NotebookPen,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { buildBanglaSearchKey } from "@/lib/bcs/uttoron-bangla";
import {
  buildNeonProKhataPrompt,
  isNeonProCardsOutput,
} from "@/lib/bcs/uttoron-parser";
import {
  UTTORON_ALL_LECTURES,
  UTTORON_LECTURE_MAP,
  UTTORON_MENTOR_PROMPTS,
} from "@/lib/bcs/uttoron-syllabus";
import type {
  UttoronCardCategory,
  UttoronStagingCardDTO,
  UttoronWorkspacePayload,
} from "@/lib/bcs/uttoron-types";
import { FsrsHowItWorksCard } from "./FsrsHowItWorksCard";
import { SectionGuideBanner } from "./SectionGuideBanner";

interface ConfusionKhataStudioTabProps {
  data: UttoronWorkspacePayload;
  onReplaceWorkspace: (ws: UttoronWorkspacePayload) => void;
  onRefresh: () => Promise<void>;
}

async function compressImageToBase64(file: File): Promise<{
  base64: string;
  mimeType: string;
}> {
  if (file.type === "application/pdf") {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return { base64: btoa(binary), mimeType: "application/pdf" };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      const base64 = dataUrl.split(",")[1] ?? "";
      resolve({ base64, mimeType: "image/jpeg" });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

export function ConfusionKhataStudioTab({
  data,
  onReplaceWorkspace,
  onRefresh,
}: ConfusionKhataStudioTabProps) {
  const [lectureCode, setLectureCode] = useState(
    data.dailyLog.activeLectureCode || "BLIT-01"
  );
  const [category, setCategory] =
    useState<UttoronCardCategory>("confusion_option");

  // Quick 15-sec Manual Form
  const [frontPrompt, setFrontPrompt] = useState("");
  const [backAnswer, setBackAnswer] = useState("");
  const [optionContrast, setOptionContrast] = useState("");
  const [memoryHook, setMemoryHook] = useState("");
  const [savingSingle, setSavingSingle] = useState(false);

  // Gemini 4 Neon Pro + Free API Extractor -> Direct FSRS-6 or Staging Inbox
  const [aiRawText, setAiRawText] = useState("");
  const [neonDestination, setNeonDestination] = useState<
    "direct_fsrs" | "staging"
  >("direct_fsrs");
  const [copiedPromptType, setCopiedPromptType] = useState<
    "prompt" | "skill" | null
  >(null);
  const [importingNeon, setImportingNeon] = useState(false);
  const [aiFileLabel, setAiFileLabel] = useState<string | null>(null);
  const [aiFilePayload, setAiFilePayload] = useState<{
    base64: string;
    mimeType: string;
  } | null>(null);
  const [extractingAi, setExtractingAi] = useState(false);

  // Offline Pipe Bulk Paste
  const [bulkModeOpen, setBulkModeOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [savingBulk, setSavingBulk] = useState(false);

  // Staging Inbox Edits
  const [stagingEdits, setStagingEdits] = useState<
    Record<
      string,
      {
        frontPrompt: string;
        backAnswer: string;
        optionAContrast: string;
        distinguishingHook: string;
        humanVerified: boolean;
      }
    >
  >({});
  const [decidingId, setDecidingId] = useState<string | null>(null);

  // Vault Search
  const [vaultQuery, setVaultQuery] = useState("");
  const [vaultFilter, setVaultFilter] = useState<
    "all" | "confusion_90" | "core_88"
  >("all");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const lectureSpec = UTTORON_LECTURE_MAP[lectureCode];
  const coreCountForLecture = useMemo(() => {
    return data.activeCards.filter(
      (c) =>
        c.lectureCode === lectureCode &&
        (c.cardCategory === "lecture_fact" || c.cardCategory === "cloze_fact")
    ).length;
  }, [data.activeCards, lectureCode]);

  const filteredVault = useMemo(() => {
    const key = buildBanglaSearchKey(vaultQuery);
    return data.activeCards.filter((c) => {
      if (vaultFilter !== "all" && c.presetTier !== vaultFilter) return false;
      if (!key) return true;
      const hay = buildBanglaSearchKey(
        `${c.lectureCode} ${c.frontPrompt} ${c.backAnswer} ${
          c.optionAContrast ?? ""
        } ${c.distinguishingHook ?? ""}`
      );
      return hay.includes(key);
    });
  }, [data.activeCards, vaultQuery, vaultFilter]);

  async function handleSaveSingle(e: React.FormEvent) {
    e.preventDefault();
    if (!frontPrompt.trim() || !backAnswer.trim() || savingSingle) return;
    setSavingSingle(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/bcs/uttoron/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_single",
          lectureCode,
          cardCategory: category,
          frontPrompt: frontPrompt.trim(),
          backAnswer: backAnswer.trim(),
          optionAContrast: optionContrast.trim() || undefined,
          distinguishingHook: memoryHook.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "Failed to save card.");
      setFrontPrompt("");
      setBackAnswer("");
      setOptionContrast("");
      setMemoryHook("");
      setFeedback({
        ok: true,
        text: `Saved card to ${lectureCode} (${
          category === "confusion_option" || category === "unseen_question"
            ? "90% Confusion Khata"
            : "88% Core"
        })!`,
      });
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Could not save card.",
      });
    } finally {
      setSavingSingle(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    if (file.size > 6 * 1024 * 1024 && file.type === "application/pdf") {
      setFeedback({
        ok: false,
        text: "PDF must be <= 6 MB for Gemini Free API extraction.",
      });
      return;
    }
    try {
      const compressed = await compressImageToBase64(file);
      setAiFilePayload(compressed);
      setAiFileLabel(file.name);
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to load file.",
      });
    }
  }

  async function handleCopyNeon(kind: "prompt" | "skill") {
    const khataSkill = UTTORON_MENTOR_PROMPTS.find(
      (p) => p.id === "uttoron-khata-extractor"
    );
    const textToCopy =
      kind === "skill"
        ? khataSkill?.promptText ?? ""
        : buildNeonProKhataPrompt({
            lectureCode,
            lectureTitleBn: lectureSpec?.titleBn ?? lectureCode,
            topicsBn: lectureSpec?.topicsBn ?? "",
            preferredCategory: category,
            extraNotes:
              aiRawText.trim() && !isNeonProCardsOutput(aiRawText)
                ? aiRawText.trim()
                : undefined,
          });
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedPromptType(kind);
      setFeedback({
        ok: true,
        text:
          kind === "skill"
            ? "Copied /bcs-uttoron-khata-extractor Skill! Install or paste in Gemini 4 Neon Pro."
            : `Copied Prompt for ${lectureCode}! Open Gemini 4 Neon Pro, attach your Khata/Digest photo (if any), and paste its full reply back into this box.`,
      });
      setTimeout(() => setCopiedPromptType(null), 2000);
    } catch {
      setFeedback({ ok: false, text: "Clipboard copy blocked by browser." });
    }
  }

  async function handleImportNeonPaste() {
    if (!aiRawText.trim() || importingNeon) return;
    setImportingNeon(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/bcs/uttoron/staging", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "import_neon_paste",
          lectureCode,
          preferredCategory: category,
          rawText: aiRawText,
          destination: neonDestination,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        importedCount?: number;
        destination?: "direct_fsrs" | "staging";
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "Neon Pro import failed.");
      setAiRawText("");
      setFeedback({
        ok: true,
        text:
          json.destination === "direct_fsrs"
            ? `Imported ${json.importedCount} cards from Gemini 4 Neon Pro directly into your FSRS-6 deck!`
            : `Imported ${json.importedCount} cards from Gemini 4 Neon Pro into Staging Inbox below.`,
      });
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Neon Pro import failed.",
      });
    } finally {
      setImportingNeon(false);
    }
  }

  async function handleExtractAi(e: React.FormEvent) {
    e.preventDefault();
    if (aiRawText.trim() && isNeonProCardsOutput(aiRawText) && !aiFilePayload) {
      await handleImportNeonPaste();
      return;
    }
    if ((!aiRawText.trim() && !aiFilePayload) || extractingAi) return;
    setExtractingAi(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/bcs/uttoron/staging", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "extract_ai",
          lectureCode,
          preferredCategory: category,
          rawText: aiRawText.trim() || undefined,
          fileBase64: aiFilePayload?.base64,
          fileMimeType: aiFilePayload?.mimeType,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        extractedCount?: number;
        modelUsed?: string;
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "AI extraction failed.");

      setAiRawText("");
      setAiFilePayload(null);
      setAiFileLabel(null);
      setFeedback({
        ok: true,
        text: `Gemini (${json.modelUsed}) drafted ${json.extractedCount} cards into Staging Inbox below. Verify & approve them!`,
      });
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "AI extraction failed.",
      });
    } finally {
      setExtractingAi(false);
    }
  }

  async function handleBulkPipeSave(e: React.FormEvent) {
    e.preventDefault();
    if (!bulkText.trim() || savingBulk) return;
    setSavingBulk(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/bcs/uttoron/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_pipe",
          lectureCode,
          cardCategory: category,
          rawText: bulkText,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        createdCount?: number;
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "Bulk import failed.");
      setBulkText("");
      setFeedback({
        ok: true,
        text: `Imported ${json.createdCount} cards into ${lectureCode}!`,
      });
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Bulk import failed.",
      });
    } finally {
      setSavingBulk(false);
    }
  }

  function getStagingDraft(s: UttoronStagingCardDTO) {
    return (
      stagingEdits[s.id] ?? {
        frontPrompt: s.frontPrompt,
        backAnswer: s.backAnswer,
        optionAContrast: s.optionAContrast ?? "",
        distinguishingHook: s.distinguishingHook ?? "",
        humanVerified: s.humanVerified,
      }
    );
  }

  async function handleDecideStaging(
    s: UttoronStagingCardDTO,
    decision: "approve" | "reject",
    bypassQuota = false
  ) {
    setDecidingId(s.id);
    setFeedback(null);
    const edit = getStagingDraft(s);
    try {
      const res = await fetch("/api/bcs/uttoron/staging", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "decide",
          stagingId: s.id,
          decision,
          frontPrompt: edit.frontPrompt,
          backAnswer: edit.backAnswer,
          optionAContrast: edit.optionAContrast || null,
          distinguishingHook: edit.distinguishingHook || null,
          humanVerified: edit.humanVerified,
          bypassQuota,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "Staging decision failed.");
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : "Staging decision failed.",
      });
    } finally {
      setDecidingId(null);
    }
  }

  async function handleDeleteCard(cardId: string) {
    await fetch(`/api/bcs/uttoron/cards/${cardId}`, { method: "DELETE" });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <SectionGuideBanner
        badgeText="CONFUSION KHATA + AI"
        titleBn="পরীক্ষার সময় যে অপশনে কনফিউশন হয়েছে বা যে প্রশ্ন অদেখা ছিল—এখানে লিখুন বা খাতার ছবি তুলে Gemini দিয়ে কার্ড বানান"
        titleEn="Turn your physical Confusion Khata (Option Confusions & Unseen Exam Traps) into 90%-retention FSRS-6 cards"
        defaultOpen
        steps={[
          {
            step: "ক. অপশন কনফিউশন (Option A vs B)",
            bn: "২টি কাছাকাছি অপশনে গুলিয়ে ফেললে দুটিই Contrast ঘরে লিখে ১ লাইনের মনে রাখার সূত্র দিন।",
            en: "Write both confused options in Contrast + a 1-line distinguishing hook so you never swap them again.",
          },
          {
            step: "খ. অদেখা প্রশ্ন (Unseen Exam Q)",
            bn: "উত্তরণ বা প্র্যাকটিস বইয়ে একদম নতুন প্রশ্ন পেলে ছোট নোটটি লিখে 90% Error Vault-এ পাঠান।",
            en: "Never-seen exam questions get a concise atomic card at 90% DR so FSRS repeats them until locked.",
          },
          {
            step: "গ. Gemini 4 Neon Pro (Prompt -> Paste)",
            bn: "'Copy Prompt' চাপুন → Gemini 4 Neon Pro-তে ছবি/নোট দিন → আউটপুট নিচের বক্সে পেস্ট করলেই সাথে সাথে FSRS-6 কার্ড যোগ হবে!",
            en: "Copy Prompt -> run in Gemini 4 Neon Pro with your Khata/Digest photo -> paste output back here to auto-add to FSRS-6!",
          },
        ]}
      />

      <FsrsHowItWorksCard />

      {feedback && (
        <div
          className={`p-3 border-2 text-xs font-bold font-bangla ${
            feedback.ok
              ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
              : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Lecture & Category Selector Bar */}
      <section className="card-crisp bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[10px] font-mono font-bold text-[#52525B] uppercase mb-1">
              Target Lecture
            </label>
            <select
              value={lectureCode}
              onChange={(e) => setLectureCode(e.target.value)}
              className="input-minimal text-xs font-mono"
            >
              {UTTORON_ALL_LECTURES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code} — {l.titleBn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono font-bold text-[#52525B] uppercase mb-1">
              Card Category (ক্যাটাগরি)
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as UttoronCardCategory)
              }
              className="input-minimal text-xs font-bangla"
            >
              <option value="confusion_option">
                অপশন কনফিউশন (A vs B) • 90% DR
              </option>
              <option value="unseen_question">
                অদেখা/নতুন প্রশ্ন (Unseen Exam Q) • 90% DR
              </option>
              <option value="lecture_fact">
                লেকচার মূল তথ্য (Core Fact) • 88% DR
              </option>
              <option value="cloze_fact">
                Cloze শূন্যস্থান (&#123;&#123;c1::...&#125;&#125;) • 88% DR
              </option>
              <option value="homework_item">
                উত্তরণ বাড়ির কাজ (HW Track) • 88% DR
              </option>
              <option value="written_ammo">
                লিখিত অ্যামো (Written Citation) • 88% DR
              </option>
            </select>
          </div>
        </div>

        <div className="text-xs font-mono px-3 py-2 bg-[#FBFBF8] border border-[#111111]">
          Lecture Core Quota:{" "}
          <strong
            className={
              coreCountForLecture >= (lectureSpec?.maxCardQuota ?? 35)
                ? "text-[#DC2626]"
                : "text-[#16A34A]"
            }
          >
            {coreCountForLecture}/{lectureSpec?.maxCardQuota ?? 35}
          </strong>{" "}
          <span className="text-[10px] text-[#52525B]">
            (Confusion Khata exempt!)
          </span>
        </div>
      </section>

      {/* Two-Column Creation: Manual 15s Form + Gemini Free AI Photo/Note Extractor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Quick 15s Confusion Khata Form */}
        <form
          onSubmit={(e) => void handleSaveSingle(e)}
          className="card-featured bg-white p-5 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-[#E4E4DF] pb-2">
            <span className="text-xs font-mono font-extrabold text-[#111111] flex items-center gap-1.5">
              <NotebookPen className="w-4 h-4 text-[#16A34A]" />
              <span>15-SECOND QUICK CONFUSION KHATA ENTRY</span>
            </span>
            <span className="text-[10px] font-mono text-[#15803D] font-bold">
              DIRECT TO FSRS-6
            </span>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-[#52525B] uppercase mb-1">
              Question / Trap Prompt (বাংলা বা English) *
            </label>
            <textarea
              rows={2}
              value={frontPrompt}
              onChange={(e) => setFrontPrompt(e.target.value)}
              placeholder="উদা: হরপ্রসাদ শাস্ত্রী চর্যাপদ আবিষ্কার করেন কবে বনাম প্রকাশ করেন কবে?"
              className="input-minimal text-xs font-bangla"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-[#52525B] uppercase mb-1">
              Atomic Answer (সর্বোচ্চ ১৮ শব্দ) *
            </label>
            <input
              type="text"
              value={backAnswer}
              onChange={(e) => setBackAnswer(e.target.value)}
              placeholder="আবিষ্কার ১৯০৭; প্রকাশ ১৯১৬ (বঙ্গীয় সাহিত্য পরিষদ)"
              className="input-minimal text-xs font-bangla"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] uppercase mb-1">
                Confused Options (A vs B)
              </label>
              <input
                type="text"
                value={optionContrast}
                onChange={(e) => setOptionContrast(e.target.value)}
                placeholder="১৯০৭ vs ১৯১৬"
                className="input-minimal text-xs font-bangla"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] uppercase mb-1">
                1-Line Memory Hook (মনে রাখার সূত্র)
              </label>
              <input
                type="text"
                value={memoryHook}
                onChange={(e) => setMemoryHook(e.target.value)}
                placeholder="আবিষ্কার আগে (০৭), প্রকাশ ৯ বছর পরে (১৬)"
                className="input-minimal text-xs font-bangla"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setBulkModeOpen((v) => !v)}
              className="text-[11px] font-mono underline text-[#52525B] cursor-pointer"
            >
              {bulkModeOpen ? "Hide Offline Bulk Paste" : "Offline Bulk Paste (`|`) →"}
            </button>
            <button
              type="submit"
              disabled={savingSingle}
              className="btn-primary px-5 py-2 text-xs"
            >
              {savingSingle ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>Save Card to FSRS-6</span>
            </button>
          </div>
        </form>

        {/* 2. Gemini 4 Neon Pro Copy-Paste Studio + Optional Free API Extractor */}
        <form
          onSubmit={(e) => void handleExtractAi(e)}
          className="card-crisp bg-white p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-2">
            <span className="text-xs font-mono font-extrabold text-[#111111] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#16A34A]" />
              <span>GEMINI 4 NEON PRO • COPY PROMPT → PASTE OUTPUT</span>
            </span>
            <span className="text-[10px] font-mono text-[#15803D] font-bold">
              0MS AUTO-IMPORT
            </span>
          </div>

          <p className="text-[11px] text-[#52525B] font-bangla leading-snug">
            <strong>সহজ ৩ ধাপ (Neon Pro):</strong> ১) <code>Copy Prompt</code> চেপে Gemini 4 Neon Pro-তে আপনার কনফিউশন খাতা / প্রিলি ডাইজেস্টের ছবি বা নোট দিন → ২) Neon Pro-এর পুরো উত্তর কপি করে নিচের বক্সে পেস্ট করুন → ৩) <code>Import Neon Pro Output</code> চাপলেই কার্ড অটো যোগ হবে!
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyNeon("prompt")}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              {copiedPromptType === "prompt" ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copy Prompt for Neon Pro ({lectureCode})</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyNeon("skill")}
              className="btn-outline-ink px-3 py-1.5 text-xs"
              title="Copy /bcs-uttoron-khata-extractor SKILL.md"
            >
              {copiedPromptType === "skill" ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copy Neon Skill</span>
            </button>

            <label className="btn-outline-ink px-3 py-1.5 text-xs cursor-pointer">
              <Camera className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Free API Photo/PDF</span>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => void handleFileSelect(e)}
                className="hidden"
              />
            </label>

            {aiFileLabel && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#ECFDF3] border border-[#16A34A] text-[11px] font-mono">
                <FileText className="w-3 h-3" />
                {aiFileLabel}
                <button
                  type="button"
                  onClick={() => {
                    setAiFilePayload(null);
                    setAiFileLabel(null);
                  }}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          <textarea
            rows={4}
            value={aiRawText}
            onChange={(e) => setAiRawText(e.target.value)}
            placeholder="Gemini 4 Neon Pro-এর আউটপুট (---AL-MUFLIH-UTTORON-CARDS--- সহ) এখানে পেস্ট করুন... অথবা Free API দিয়ে ড্রাফট বানাতে খাতার নোট লিখুন।"
            className="input-minimal text-xs font-bangla"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="inline-flex border border-[#111111] text-[11px] font-mono font-bold">
              <button
                type="button"
                onClick={() => setNeonDestination("direct_fsrs")}
                className={`px-2.5 py-1 cursor-pointer ${
                  neonDestination === "direct_fsrs"
                    ? "bg-[#16A34A] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                ⚡ Direct to FSRS-6
              </button>
              <button
                type="button"
                onClick={() => setNeonDestination("staging")}
                className={`px-2.5 py-1 cursor-pointer ${
                  neonDestination === "staging"
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                📥 To Staging
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={importingNeon || !aiRawText.trim()}
                onClick={() => void handleImportNeonPaste()}
                className="btn-primary px-4 py-2 text-xs disabled:opacity-45"
              >
                {importingNeon ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Import Neon Pro Output</span>
              </button>

              <button
                type="submit"
                disabled={extractingAi || (!aiRawText.trim() && !aiFilePayload)}
                className="btn-secondary px-3 py-2 text-xs border-2 border-[#111111] disabled:opacity-45"
                title="Optional: Use GEMINI_API_KEY_FREE to draft raw notes or uploaded photo into Staging Inbox"
              >
                {extractingAi ? (
                  <AlMuflihSpinner size="xs" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
                )}
                <span>Free API → Staging</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Offline Bulk Pipe Paste Drawer */}
      {bulkModeOpen && (
        <form
          onSubmit={(e) => void handleBulkPipeSave(e)}
          className="card-crisp bg-[#FBFBF8] p-4 space-y-2.5"
        >
          <div className="text-xs font-mono font-bold">
            OFFLINE BULK IMPORT (Format: Prompt | Answer | A vs B Contrast | Memory Hook)
          </div>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="চর্যাপদে সর্বাধিক পদ কার? | কাহ্নপা (১৩টি) | কাহ্নপা vs লুইপা | বেশি কাহিনী = কাহ্নপা"
            className="input-minimal text-xs font-bangla"
          />
          <button
            type="submit"
            disabled={savingBulk}
            className="btn-primary px-4 py-1.5 text-xs"
          >
            {savingBulk ? "Importing..." : "Import Lines"}
          </button>
        </form>
      )}

      {/* HUMAN-GATE STAGING INBOX */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div>
            <span className="badge-black text-[10px] font-mono px-2 py-0.5">
              HUMAN-GATE STAGING INBOX ({data.stagingCards.length} PENDING)
            </span>
            <p className="text-xs text-[#52525B] font-bangla mt-1">
              AI কার্ড সরাসরি ডেকে ঢুকবে না—এখানে উত্তর সংক্ষিপ্ত করুন, C1/C2 ফ্যাক্ট টিক দিন এবং নিজের মনে রাখার সূত্র যোগ করে Approve করুন।
            </p>
          </div>
        </div>

        {data.stagingCards.length === 0 ? (
          <p className="text-xs text-[#52525B] py-4 text-center">
            No pending AI drafts right now. Upload a Confusion Khata photo or raw notes above whenever needed.
          </p>
        ) : (
          <div className="space-y-3">
            {data.stagingCards.map((s) => {
              const draft = getStagingDraft(s);
              return (
                <div
                  key={s.id}
                  className="p-4 border-2 border-[#111111] bg-[#FBFBF8] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-bold">
                        {s.lectureCode}
                      </span>
                      <span className="px-2 py-0.5 bg-white border border-[#111111]">
                        {s.cardCategory} ({s.targetPreset})
                      </span>
                      {s.culturalRiskBand !== "C0" && (
                        <span className="px-2 py-0.5 bg-[#FFFBEB] border border-[#D97706] text-[#92400E] font-bold">
                          <AlertTriangle className="w-3 h-3 inline mr-1" />
                          {s.culturalRiskBand} CHECK SOURCE
                        </span>
                      )}
                      {s.wordCountWarning && (
                        <span className="px-2 py-0.5 bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C] font-bold">
                          &gt;18 WORDS — TRIM!
                        </span>
                      )}
                    </div>
                    {s.sourceQuote && (
                      <span className="text-[10px] text-[#52525B] italic max-w-md truncate">
                        Quote: &ldquo;{s.sourceQuote}&rdquo;
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={draft.frontPrompt}
                      onChange={(e) =>
                        setStagingEdits((prev) => ({
                          ...prev,
                          [s.id]: { ...draft, frontPrompt: e.target.value },
                        }))
                      }
                      className="input-minimal text-xs font-bangla"
                      placeholder="Prompt"
                    />
                    <input
                      type="text"
                      value={draft.backAnswer}
                      onChange={(e) =>
                        setStagingEdits((prev) => ({
                          ...prev,
                          [s.id]: { ...draft, backAnswer: e.target.value },
                        }))
                      }
                      className="input-minimal text-xs font-bangla"
                      placeholder="Atomic Answer"
                    />
                    <input
                      type="text"
                      value={draft.optionAContrast}
                      onChange={(e) =>
                        setStagingEdits((prev) => ({
                          ...prev,
                          [s.id]: {
                            ...draft,
                            optionAContrast: e.target.value,
                          },
                        }))
                      }
                      className="input-minimal text-xs font-bangla"
                      placeholder="Option A vs Option B (optional)"
                    />
                    <input
                      type="text"
                      value={draft.distinguishingHook}
                      onChange={(e) =>
                        setStagingEdits((prev) => ({
                          ...prev,
                          [s.id]: {
                            ...draft,
                            distinguishingHook: e.target.value,
                          },
                        }))
                      }
                      className="input-minimal text-xs font-bangla"
                      placeholder="Personal Memory Hook (Paraphrase Lock)"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer font-bangla">
                      <input
                        type="checkbox"
                        checked={draft.humanVerified}
                        onChange={(e) =>
                          setStagingEdits((prev) => ({
                            ...prev,
                            [s.id]: {
                              ...draft,
                              humanVerified: e.target.checked,
                            },
                          }))
                        }
                        className="w-4 h-4 accent-[#16A34A]"
                      />
                      <span>
                        Verified against my Khata / Uttoron Preli Digest / 2026 source (Paraphrase Lock)
                      </span>
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={decidingId === s.id}
                        onClick={() => void handleDecideStaging(s, "reject")}
                        className="btn-outline-ink px-3 py-1.5 text-xs border-[#DC2626] text-[#B91C1C]"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={decidingId === s.id}
                        onClick={() => void handleDecideStaging(s, "approve")}
                        className="btn-primary px-4 py-1.5 text-xs"
                      >
                        {decidingId === s.id ? (
                          <AlMuflihSpinner size="xs" invert />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Approve to FSRS-6</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ACTIVE CONFUSION KHATA & CARD VAULT */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold">
              ACTIVE CONFUSION KHATA &amp; CARD VAULT ({filteredVault.length} /{" "}
              {data.activeCards.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#52525B] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={vaultQuery}
                onChange={(e) => setVaultQuery(e.target.value)}
                placeholder="Search Bangla/EN/code..."
                className="input-minimal pl-8 py-1.5 text-xs w-52 font-bangla"
              />
            </div>

            <select
              value={vaultFilter}
              onChange={(e) =>
                setVaultFilter(
                  e.target.value as "all" | "confusion_90" | "core_88"
                )
              }
              className="input-minimal py-1.5 text-xs font-mono w-44"
            >
              <option value="all">All Cards</option>
              <option value="confusion_90">Confusion Khata (90%)</option>
              <option value="core_88">Core Cards (88%)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {filteredVault.slice(0, 60).map((c) => (
            <div
              key={c.id}
              className="p-3 border border-[#111111] bg-[#FBFBF8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <span className="px-1.5 py-0.5 bg-[#111111] text-[#4ADE80] font-bold">
                    {c.lectureCode}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 font-bold ${
                      c.presetTier === "confusion_90"
                        ? "bg-[#FEF2F2] text-[#B91C1C]"
                        : "bg-[#ECFDF3] text-[#15803D]"
                    }`}
                  >
                    {c.cardCategory}
                  </span>
                  {c.stability !== null && (
                    <span className="text-[#52525B]">
                      S={c.stability.toFixed(1)}d · R={Math.round(c.retrievability * 100)}%
                    </span>
                  )}
                </div>
                <p className="font-bold text-[#111111] font-bangla">
                  {c.frontPrompt}
                </p>
                <p className="text-[#15803D] font-bangla">{c.backAnswer}</p>
                {c.distinguishingHook && (
                  <p className="text-[11px] text-[#52525B] font-bangla">
                    Hook: {c.distinguishingHook}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleDeleteCard(c.id)}
                className="self-start sm:self-center p-1.5 border border-[#DC2626] text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                title="Delete card"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
