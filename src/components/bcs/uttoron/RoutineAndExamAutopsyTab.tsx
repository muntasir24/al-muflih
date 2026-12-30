"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Filter,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { computeBpscNetScore } from "@/lib/bcs/uttoron-fsrs";
import { buildNeonProRoutinePrompt } from "@/lib/bcs/uttoron-parser";
import type {
  UttoronParsedRoutineRowDraft,
  UttoronRoutineEventDTO,
  UttoronWorkspacePayload,
} from "@/lib/bcs/uttoron-types";
import { SectionGuideBanner } from "./SectionGuideBanner";

interface RoutineAndExamAutopsyTabProps {
  data: UttoronWorkspacePayload;
  onReplaceWorkspace: (ws: UttoronWorkspacePayload) => void;
  onRefresh: () => Promise<void>;
  onLaunchPreExamRefresh: (scopeCodes: string[], title: string) => void;
}

async function fileToBase64(file: File): Promise<{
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
      const maxDim = 1800;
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
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      resolve({
        base64: dataUrl.split(",")[1] ?? "",
        mimeType: "image/jpeg",
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to read image"));
    };
    img.src = url;
  });
}

export function RoutineAndExamAutopsyTab({
  data,
  onReplaceWorkspace,
  onRefresh,
  onLaunchPreExamRefresh,
}: RoutineAndExamAutopsyTabProps) {
  // Part-02+ Auto-Adjust Routine Uploader
  const [partHint, setPartHint] = useState("Part-02");
  const [routineRawText, setRoutineRawText] = useState("");
  const [routineFile, setRoutineFile] = useState<{
    name: string;
    base64: string;
    mimeType: string;
  } | null>(null);
  const [parsingRoutine, setParsingRoutine] = useState(false);
  const [previewDrafts, setPreviewDrafts] = useState<
    UttoronParsedRoutineRowDraft[]
  >([]);
  const [committingRoutine, setCommittingRoutine] = useState(false);
  const [copiedRoutinePrompt, setCopiedRoutinePrompt] = useState(false);
  const [routineMsg, setRoutineMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Timeline filters
  const [partFilter, setPartFilter] = useState<string>("all");
  const [eventFilter, setEventFilter] = useState<
    "all" | "exams_only" | "pending"
  >("all");
  const [togglingEventId, setTogglingEventId] = useState<string | null>(null);

  // -0.50 Exam Autopsy Logger
  const [selectedExamEventId, setSelectedExamEventId] = useState<string>("");
  const [examTitle, setExamTitle] = useState("");
  const [examKind, setExamKind] = useState<
    | "daily_live_exam"
    | "weekly_exam"
    | "monthly_exam"
    | "fortnightly_written"
    | "book_practice_exam"
    | "full_mock_200"
  >("daily_live_exam");
  const [totalQ, setTotalQ] = useState("30");
  const [sureAtt, setSureAtt] = useState("20");
  const [sureCor, setSureCor] = useState("18");
  const [fiftyAtt, setFiftyAtt] = useState("5");
  const [fiftyCor, setFiftyCor] = useState("3");
  const [oneAtt, setOneAtt] = useState("0");
  const [oneCor, setOneCor] = useState("0");
  const [blindAtt, setBlindAtt] = useState("0");
  const [blindCor, setBlindCor] = useState("0");
  const [optConfCount, setOptConfCount] = useState("3");
  const [unseenCount, setUnseenCount] = useState("2");
  const [misreadCount, setMisreadCount] = useState("1");
  const [cardsCreatedCount, setCardsCreatedCount] = useState("5");
  const [examNote, setExamNote] = useState("");
  const [savingExam, setSavingExam] = useState(false);

  const uniqueParts = useMemo(() => {
    const set = new Set(data.routineEvents.map((e) => e.routinePart));
    return Array.from(set);
  }, [data.routineEvents]);

  const filteredEvents = useMemo(() => {
    return data.routineEvents.filter((ev) => {
      if (partFilter !== "all" && ev.routinePart !== partFilter) return false;
      if (eventFilter === "pending" && ev.isCompleted) return false;
      if (
        eventFilter === "exams_only" &&
        !["daily_exam", "weekly_exam", "fortnightly_written", "monthly_exam"].includes(
          ev.eventType
        )
      ) {
        return false;
      }
      return true;
    });
  }, [data.routineEvents, partFilter, eventFilter]);

  const examEventsForSelect = useMemo(
    () =>
      data.routineEvents.filter((e) =>
        [
          "daily_exam",
          "weekly_exam",
          "monthly_exam",
          "fortnightly_written",
        ].includes(e.eventType)
      ),
    [data.routineEvents]
  );

  async function handleRoutineFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const f = e.target.files?.[0];
    if (!f) return;
    setRoutineMsg(null);
    if (f.size > 6 * 1024 * 1024 && f.type === "application/pdf") {
      setRoutineMsg({
        ok: false,
        text: "PDF exceeds 6 MB. Compress or upload screenshots of pages.",
      });
      return;
    }
    try {
      const payload = await fileToBase64(f);
      setRoutineFile({ name: f.name, ...payload });
    } catch (err) {
      setRoutineMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not read file.",
      });
    }
  }

  async function handleCopyRoutinePrompt() {
    try {
      await navigator.clipboard.writeText(
        buildNeonProRoutinePrompt(partHint.trim() || "Part-02")
      );
      setCopiedRoutinePrompt(true);
      setTimeout(() => setCopiedRoutinePrompt(false), 1800);
    } catch {
      // ignore clipboard error
    }
  }

  async function handleParsePartRoutine(e: React.FormEvent) {
    e.preventDefault();
    if ((!routineRawText.trim() && !routineFile) || parsingRoutine) return;
    setParsingRoutine(true);
    setRoutineMsg(null);

    try {
      const res = await fetch("/api/bcs/uttoron/routine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "parse_upload",
          routinePartHint: partHint.trim() || "Part-02",
          rawText: routineRawText.trim() || undefined,
          fileBase64: routineFile?.base64,
          fileMimeType: routineFile?.mimeType,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        routinePart?: string;
        events?: UttoronParsedRoutineRowDraft[];
        modelUsed?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Could not parse routine.");
      setPreviewDrafts(json.events ?? []);
      setRoutineMsg({
        ok: true,
        text: `Gemini (${json.modelUsed}) parsed ${
          json.events?.length ?? 0
        } events for ${json.routinePart}. Review the Diff-Preview below and click Commit to Auto-Adjust!`,
      });
    } catch (err) {
      setRoutineMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Parse failed.",
      });
    } finally {
      setParsingRoutine(false);
    }
  }

  async function handleCommitParsedRoutine() {
    if (previewDrafts.length === 0 || committingRoutine) return;
    setCommittingRoutine(true);
    setRoutineMsg(null);
    try {
      const res = await fetch("/api/bcs/uttoron/routine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "commit_part",
          events: previewDrafts,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        committedCount?: number;
        workspace?: UttoronWorkspacePayload;
      };
      if (!res.ok) throw new Error(json.error ?? "Commit failed.");
      setPreviewDrafts([]);
      setRoutineRawText("");
      setRoutineFile(null);
      setRoutineMsg({
        ok: true,
        text: `Auto-Adjusted! Committed ${json.committedCount} routine events + Easy-Day exam shields + Pre-Exam scopes.`,
      });
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } catch (err) {
      setRoutineMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Commit failed.",
      });
    } finally {
      setCommittingRoutine(false);
    }
  }

  async function handleToggleComplete(ev: UttoronRoutineEventDTO) {
    setTogglingEventId(ev.id);
    try {
      const res = await fetch("/api/bcs/uttoron/routine", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: ev.id,
          isCompleted: !ev.isCompleted,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        workspace?: UttoronWorkspacePayload;
      };
      if (json.workspace) onReplaceWorkspace(json.workspace);
      else await onRefresh();
    } finally {
      setTogglingEventId(null);
    }
  }

  async function handleSubmitExamAutopsy(e: React.FormEvent) {
    e.preventDefault();
    if (!examTitle.trim() || savingExam) return;
    setSavingExam(true);
    try {
      const res = await fetch("/api/bcs/uttoron/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routineEventId: selectedExamEventId || null,
          examTitle: examTitle.trim(),
          examKind,
          totalQuestions: Number(totalQ) || 30,
          sureAttempted: Number(sureAtt) || 0,
          sureCorrect: Number(sureCor) || 0,
          fiftyFiftyAttempted: Number(fiftyAtt) || 0,
          fiftyFiftyCorrect: Number(fiftyCor) || 0,
          oneElimAttempted: Number(oneAtt) || 0,
          oneElimCorrect: Number(oneCor) || 0,
          blindGuessAttempted: Number(blindAtt) || 0,
          blindGuessCorrect: Number(blindCor) || 0,
          optionConfusionCount: Number(optConfCount) || 0,
          unseenQuestionCount: Number(unseenCount) || 0,
          sillyMisreadCount: Number(misreadCount) || 0,
          confusionCardsCreated: Number(cardsCreatedCount) || 0,
          reflectionNote: examNote.trim() || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        workspace?: UttoronWorkspacePayload;
      };
      if (res.ok) {
        setExamTitle("");
        setExamNote("");
        if (json.workspace) onReplaceWorkspace(json.workspace);
        else await onRefresh();
      }
    } finally {
      setSavingExam(false);
    }
  }

  const livePreviewCorrect =
    (Number(sureCor) || 0) +
    (Number(fiftyCor) || 0) +
    (Number(oneCor) || 0) +
    (Number(blindCor) || 0);
  const livePreviewAttempted =
    (Number(sureAtt) || 0) +
    (Number(fiftyAtt) || 0) +
    (Number(oneAtt) || 0) +
    (Number(blindAtt) || 0);
  const livePreviewWrong = Math.max(0, livePreviewAttempted - livePreviewCorrect);
  const livePreviewNet = computeBpscNetScore(
    livePreviewCorrect,
    livePreviewWrong
  );

  const evCal = data.stats.evCalibration;

  return (
    <div className="space-y-6">
      <SectionGuideBanner
        badgeText="PART-02+ AUTO-ADJUST & -0.50 AUTOPSY"
        titleBn="উত্তরণের পার্ট-০২/০৩ PDF আপলোড করলেই রুটিন ও FSRS পরীক্ষার ঢাল অটো-অ্যাডজাস্ট হবে; আর প্রতি এক্সামে ৫০/৫০ একুরেসি ট্র্যাক করুন"
        titleEn="Upload Part-02/03+ PDFs to auto-extend your routine & FSRS Easy-Day shields, launch Pre-Exam Weakest Refresh, and audit -0.50 EV"
        steps={[
          {
            step: "১. পার্ট-০২+ PDF / ছবি আপলোড",
            bn: "ভবিষ্যতে পার্ট-০২ রুটিন দিলে এখানে PDF বা ছবি দিন → Preview দেখে Commit চাপলেই সব ক্লাস ও পরীক্ষার তারিখ সেট হবে!",
            en: "Upload Part-02+ PDF/image -> inspect Diff-Preview -> Commit to auto-wire classes, exams & Easy-Day weights.",
          },
          {
            step: "২. পরীক্ষার আগে ১-ক্লিক রিফ্রেশ",
            bn: "যেকোনো Weekly/Monthly পরীক্ষার পাশে 'Pre-Exam Refresh' চাপলে FSRS না নষ্ট করেই ওই পরীক্ষার দুর্বল কার্ড সামনে আসবে।",
            en: "Click 'Pre-Exam Refresh' on any exam row to drill that exam's weakest cards without mutating FSRS schedules.",
          },
          {
            step: "৩. -০.৫০ নেগেটিভ মার্কিং ক্যালিব্রেশন",
            bn: "৫০/৫০ অনুমানে ৪৫%+ সঠিক না হলে নেগেটিভ মার্কে নম্বর কমে! নিচে প্রতি পরীক্ষার পর আপনার হিট রেট যাচাই করুন।",
            en: "Under -0.50 penalty, 50/50 attempts only profit above 33.3% (target >=45%). Track your empirical hit rate below.",
          },
        ]}
      />

      {/* PART-02+ AUTO-ADJUST ROUTINE IMPORTER */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold text-[#111111]">
              AUTO-ADJUST ROUTINE IMPORTER (UPLOAD PART-02 / PART-03+ PDF OR TEXT)
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold text-[#15803D]">
            PART-01 ALREADY PRE-SEEDED (62 EVENTS)
          </span>
        </div>

        <div className="p-3 bg-[#F0FDF4] border border-[#16A34A] text-xs font-bangla text-[#111111]">
          <strong>Gemini 4 Neon Pro দিয়ে Part-02+ অটো-অ্যাডজাস্ট (Recommended):</strong>{" "}
          ১) নিচের <strong>Copy Prompt for Gemini 4 Neon Pro</strong> বাটনে ক্লিক করে উত্তরণ Part-02+ PDF-সহ Gemini 4 Neon Pro-তে দিন →
          ২) আউটপুট (<code>---AL-MUFLIH-UTTORON-ROUTINE---</code>) নিচের টেক্সটবক্সে পেস্ট করুন →
          ৩) বাটনে চাপ দিলেই ০ মিলিসেকেন্ডে প্রিভিউ ও অটো-রুটিন তৈরি হবে! (অথবা সরাসরি PDF আপলোড করেও Free API দিয়ে পার্স করতে পারবেন।)
        </div>

        <form
          onSubmit={(e) => void handleParsePartRoutine(e)}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={partHint}
              onChange={(e) => setPartHint(e.target.value)}
              placeholder="Part-02"
              className="input-minimal w-32 text-xs font-mono font-bold"
            />
            <button
              type="button"
              onClick={() => void handleCopyRoutinePrompt()}
              className="btn-primary px-3 py-2 text-xs"
            >
              {copiedRoutinePrompt ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied Neon Pro Prompt!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Prompt for Gemini 4 Neon Pro</span>
                </>
              )}
            </button>
            <label className="btn-outline-ink px-3 py-2 text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Or Upload Part-02+ PDF / Image (Free API)</span>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) => void handleRoutineFileChange(e)}
                className="hidden"
              />
            </label>
            {routineFile && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#ECFDF3] border border-[#16A34A] text-xs font-mono">
                {routineFile.name}
                <button
                  type="button"
                  onClick={() => setRoutineFile(null)}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          <textarea
            rows={3}
            value={routineRawText}
            onChange={(e) => setRoutineRawText(e.target.value)}
            placeholder="Gemini 4 Neon Pro-এর ---AL-MUFLIH-UTTORON-ROUTINE--- আউটপুট এখানে পেস্ট করুন (০ মিলিসেকেন্ডে পার্স হবে), অথবা Part-02 রুটিনের কাঁচা টেক্সট দিন..."
            className="input-minimal text-xs font-bangla"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={
                parsingRoutine || (!routineRawText.trim() && !routineFile)
              }
              className="btn-primary px-5 py-2 text-xs disabled:opacity-50"
            >
              {parsingRoutine ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Parse &amp; Preview Auto-Adjustments</span>
            </button>
          </div>
        </form>

        {routineMsg && (
          <div
            className={`p-3 border-2 text-xs font-bold font-bangla ${
              routineMsg.ok
                ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
            }`}
          >
            {routineMsg.text}
          </div>
        )}

        {/* Diff Preview Table */}
        {previewDrafts.length > 0 && (
          <div className="p-4 bg-[#FFFDF0] border-2 border-[#111111] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-extrabold">
                INTERACTIVE DIFF-PREVIEW ({previewDrafts.length} EVENTS)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDrafts([])}
                  className="btn-outline-ink px-3 py-1.5 text-xs"
                >
                  Discard
                </button>
                <button
                  type="button"
                  disabled={committingRoutine}
                  onClick={() => void handleCommitParsedRoutine()}
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  {committingRoutine ? (
                    <AlMuflihSpinner size="xs" invert />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Commit &amp; Auto-Adjust Routine + FSRS Shields</span>
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-1.5 text-xs">
              {previewDrafts.map((ev, i) => (
                <div
                  key={ev.seedKey}
                  className="p-2 bg-white border border-[#111111] grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={ev.eventDate}
                    onChange={(e) => {
                      const next = [...previewDrafts];
                      next[i] = { ...ev, eventDate: e.target.value };
                      setPreviewDrafts(next);
                    }}
                    className="input-minimal py-1 text-[11px] font-mono md:col-span-2"
                  />
                  <span className="font-mono text-[10px] font-bold md:col-span-2">
                    {ev.eventType}
                    {ev.loadWeightOverride ? ` (wt=${ev.loadWeightOverride})` : ""}
                  </span>
                  <input
                    type="text"
                    value={ev.titleBn}
                    onChange={(e) => {
                      const next = [...previewDrafts];
                      next[i] = { ...ev, titleBn: e.target.value };
                      setPreviewDrafts(next);
                    }}
                    className="input-minimal py-1 text-xs font-bangla md:col-span-5"
                  />
                  <input
                    type="text"
                    value={ev.scopeLectureCodes.join(", ")}
                    onChange={(e) => {
                      const next = [...previewDrafts];
                      next[i] = {
                        ...ev,
                        scopeLectureCodes: e.target.value
                          .split(/[,\s]+/)
                          .filter(Boolean),
                      };
                      setPreviewDrafts(next);
                    }}
                    placeholder="Scope codes"
                    className="input-minimal py-1 text-[11px] font-mono md:col-span-3"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ROUTINE TIMELINE */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold text-[#111111]">
              UTTORON ROUTINE TIMELINE ({filteredEvents.length} EVENTS)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
              className="input-minimal py-1 text-xs font-mono w-32"
            >
              <option value="all">All Parts</option>
              {uniqueParts.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={eventFilter}
              onChange={(e) =>
                setEventFilter(
                  e.target.value as "all" | "exams_only" | "pending"
                )
              }
              className="input-minimal py-1 text-xs font-mono w-36"
            >
              <option value="all">All Events</option>
              <option value="exams_only">Exams Only</option>
              <option value="pending">Pending Only</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {filteredEvents.map((ev) => {
            const isExam = [
              "daily_exam",
              "weekly_exam",
              "fortnightly_written",
              "monthly_exam",
            ].includes(ev.eventType);
            const isDoubleSpike = ev.eventDate === "2027-01-29";

            return (
              <div
                key={ev.id}
                className={`p-3 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                  ev.isCompleted
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : isDoubleSpike
                    ? "bg-[#FEF2F2] border-[#DC2626]"
                    : isExam
                    ? "bg-[#FFFDF0] border-[#D97706]"
                    : "bg-[#FBFBF8] border-[#111111]"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                    <span className="px-1.5 py-0.5 bg-[#111111] text-[#4ADE80] font-bold">
                      {ev.eventDate} ({ev.dayLabelBn ?? ""})
                    </span>
                    <span className="px-1.5 py-0.5 bg-white border border-[#111111] font-bold">
                      {ev.routinePart} • {ev.eventType}
                    </span>
                    {ev.ramadanShifted && (
                      <span className="px-1.5 py-0.5 bg-[#EFF6FF] border border-[#2563EB] text-[#1D4ED8] font-bold">
                        RAMADAN {ev.startTimeDhaka}
                      </span>
                    )}
                    {ev.windowHours && (
                      <span className="px-1.5 py-0.5 bg-white border border-[#D97706] text-[#92400E] font-bold">
                        {ev.windowHours}h Window
                      </span>
                    )}
                    {ev.loadWeightOverride !== null && (
                      <span className="px-1.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-bold">
                        FSRS Shield {ev.loadWeightOverride}
                      </span>
                    )}
                  </div>

                  <p className="font-bold text-[#111111] font-bangla">
                    {ev.titleBn}
                  </p>
                  <p className="text-[11px] text-[#52525B]">
                    {ev.titleEn}
                    {ev.scopeLectureCodes.length > 0 &&
                      ` • Scope: ${ev.scopeLectureCodes.join(", ")}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isExam && ev.scopeLectureCodes.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchPreExamRefresh(ev.scopeLectureCodes, ev.titleEn)
                      }
                      className="btn-outline-ink px-2.5 py-1 text-[11px] bg-white border-[#2563EB] text-[#1D4ED8]"
                    >
                      <Filter className="w-3 h-3" />
                      <span>Pre-Exam Refresh</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={togglingEventId === ev.id}
                    onClick={() => void handleToggleComplete(ev)}
                    className={`px-3 py-1 text-[11px] font-bold border-2 cursor-pointer ${
                      ev.isCompleted
                        ? "bg-[#16A34A] text-white border-[#111111]"
                        : "bg-white text-[#111111] border-[#111111]"
                    }`}
                  >
                    {ev.isCompleted ? "Done ✓" : "Mark Done"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* -0.50 NEGATIVE MARKING EXAM AUTOPSY & CONFIDENCE CALIBRATOR */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold text-[#111111]">
              -0.50 NEGATIVE MARKING CALIBRATOR &amp; CONFUSION AUTOPSY
            </span>
          </div>
          <span className="font-mono text-xs font-bold text-[#15803D]">
            {evCal.examsLogged} EXAMS LOGGED • AVG NET: {evCal.avgNetScore}
          </span>
        </div>

        {/* Calibration Summary Meters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 bg-[#ECFDF3] border border-[#16A34A]">
            <div className="text-[10px] text-[#15803D]">SURE ACCURACY</div>
            <div className="text-lg font-extrabold text-[#111111]">
              {evCal.sureAccuracyPct !== null
                ? `${evCal.sureAccuracyPct}%`
                : "—"}
            </div>
          </div>
          <div
            className={`p-3 border ${
              evCal.overconfidenceAlert
                ? "bg-[#FEF2F2] border-[#DC2626]"
                : "bg-[#FFFBEB] border-[#D97706]"
            }`}
          >
            <div className="text-[10px] text-[#92400E]">
              50/50 HIT RATE (NEED &ge;45%)
            </div>
            <div className="text-lg font-extrabold text-[#111111]">
              {evCal.fiftyFiftyAccuracyPct !== null
                ? `${evCal.fiftyFiftyAccuracyPct}%`
                : "—"}
            </div>
            {evCal.fiftyFiftyEvPerQ !== null && (
              <div className="text-[10px] font-bold">
                EV: {evCal.fiftyFiftyEvPerQ >= 0 ? "+" : ""}
                {evCal.fiftyFiftyEvPerQ}/Q
              </div>
            )}
          </div>
          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="text-[10px] text-[#52525B]">OPTION CONFUSIONS</div>
            <div className="text-lg font-extrabold text-[#111111]">
              {evCal.totalOptionConfusions}
            </div>
          </div>
          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="text-[10px] text-[#52525B]">UNSEEN QUESTIONS</div>
            <div className="text-lg font-extrabold text-[#111111]">
              {evCal.totalUnseenQuestions}
            </div>
          </div>
        </div>

        {evCal.overconfidenceAlert && (
          <div className="p-3 bg-[#FEF2F2] border-2 border-[#DC2626] text-xs font-bold text-[#B91C1C] font-bangla flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              সতর্কতা: আপনার 50/50 হিট-রেট ৪২%-এর নিচে! কেবল যেগুলোতে স্পষ্ট ২টি অপশন বাদ দিতে পারেন সেগুলোই দাগান।
            </span>
          </div>
        )}

        {/* Log Exam Form */}
        <form
          onSubmit={(e) => void handleSubmitExamAutopsy(e)}
          className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-bold">
              LOG UTTORON / PRACTICE BOOK EXAM AUTOPSY
            </span>
            <span className="font-mono text-xs font-extrabold text-[#16A34A]">
              LIVE PREVIEW NET: {livePreviewNet} ({livePreviewCorrect}✓ /{" "}
              {livePreviewWrong}✗)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <select
              value={selectedExamEventId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedExamEventId(id);
                const found = examEventsForSelect.find((x) => x.id === id);
                if (found) {
                  setExamTitle(found.titleEn);
                  if (found.mcqCount) setTotalQ(String(found.mcqCount));
                  if (
                    found.eventType === "weekly_exam" ||
                    found.eventType === "monthly_exam" ||
                    found.eventType === "fortnightly_written"
                  ) {
                    setExamKind(found.eventType);
                  } else {
                    setExamKind("daily_live_exam");
                  }
                }
              }}
              className="input-minimal text-xs font-bangla"
            >
              <option value="">Link Routine Exam (Optional)...</option>
              {examEventsForSelect.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.eventDate} • {ev.titleBn}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="Exam title (e.g. Daily Exam BLIT-01)"
              className="input-minimal text-xs font-bangla md:col-span-2"
              required
            />

            <input
              type="number"
              value={totalQ}
              onChange={(e) => setTotalQ(e.target.value)}
              placeholder="Total Qs"
              className="input-minimal text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2 bg-white border border-[#111111] space-y-1">
              <div className="font-mono text-[10px] font-bold text-[#15803D]">
                SURE (Att / Correct)
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={sureAtt}
                  onChange={(e) => setSureAtt(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={sureCor}
                  onChange={(e) => setSureCor(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
              </div>
            </div>

            <div className="p-2 bg-white border border-[#111111] space-y-1">
              <div className="font-mono text-[10px] font-bold text-[#D97706]">
                50/50 (Att / Correct)
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={fiftyAtt}
                  onChange={(e) => setFiftyAtt(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={fiftyCor}
                  onChange={(e) => setFiftyCor(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
              </div>
            </div>

            <div className="p-2 bg-white border border-[#111111] space-y-1">
              <div className="font-mono text-[10px] font-bold text-[#52525B]">
                1-Elim (Att / Correct)
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={oneAtt}
                  onChange={(e) => setOneAtt(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={oneCor}
                  onChange={(e) => setOneCor(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
              </div>
            </div>

            <div className="p-2 bg-white border border-[#111111] space-y-1">
              <div className="font-mono text-[10px] font-bold text-[#DC2626]">
                Blind Guess (Att / Cor)
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={blindAtt}
                  onChange={(e) => setBlindAtt(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={blindCor}
                  onChange={(e) => setBlindCor(e.target.value)}
                  className="input-minimal py-1 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] font-mono text-[#52525B]">
                Option Confusions
              </span>
              <input
                type="number"
                min={0}
                value={optConfCount}
                onChange={(e) => setOptConfCount(e.target.value)}
                className="input-minimal py-1 text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono text-[#52525B]">
                Unseen Questions
              </span>
              <input
                type="number"
                min={0}
                value={unseenCount}
                onChange={(e) => setUnseenCount(e.target.value)}
                className="input-minimal py-1 text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono text-[#52525B]">
                Silly Misreads
              </span>
              <input
                type="number"
                min={0}
                value={misreadCount}
                onChange={(e) => setMisreadCount(e.target.value)}
                className="input-minimal py-1 text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono text-[#52525B]">
                Khata Cards Added
              </span>
              <input
                type="number"
                min={0}
                value={cardsCreatedCount}
                onChange={(e) => setCardsCreatedCount(e.target.value)}
                className="input-minimal py-1 text-xs font-mono"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={examNote}
              onChange={(e) => setExamNote(e.target.value)}
              placeholder="Takeaway note (e.g. Missed 2 Charyapada poet dates -> added to Confusion Khata)"
              className="input-minimal flex-1 min-w-[240px] text-xs font-bangla"
            />
            <button
              type="submit"
              disabled={savingExam}
              className="btn-primary px-5 py-2 text-xs"
            >
              {savingExam ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>Save Exam Autopsy</span>
            </button>
          </div>
        </form>

        {data.examLogs.length > 0 && (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {data.examLogs.map((ex) => (
              <div
                key={ex.id}
                className="p-2.5 border border-[#111111] bg-[#FBFBF8] flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono text-[10px] font-bold text-[#52525B] mr-2">
                    {ex.examDate}
                  </span>
                  <strong className="font-bangla">{ex.examTitle}</strong>
                </div>
                <div className="font-mono text-[11px] flex flex-wrap gap-3">
                  <span className="font-extrabold text-[#16A34A]">
                    Net: {ex.netScore}/{ex.totalQuestions}
                  </span>
                  <span>
                    50/50: {ex.fiftyFiftyCorrect}/{ex.fiftyFiftyAttempted}
                  </span>
                  <span>
                    Conf: {ex.optionConfusionCount} · Unseen:{" "}
                    {ex.unseenQuestionCount}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
