"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  GitBranch,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  OPTION_KEYS,
  formatOptionLabel,
  toBanglaDigits,
  type OptionKey,
  type SyllabusMcqDTO,
} from "@/lib/exams/types";
import { McqVisualStage } from "./McqVisualStage";

function cleanOptionHeading(text: string): string {
  return text.trim().replace(/[.:।\s]+$/, "");
}

export interface InlineMcqEditPayload {
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  examTag: string;
  referenceSource: string;
}

interface ParallelMcqGroupCardProps {
  core: SyllabusMcqDTO;
  parallels: SyllabusMcqDTO[];
  coreIndex: number;
  nodeBreadcrumb: string;
  hideAnswers: boolean;
  busyMcqId: string | null;
  parallelBusyId: string | null;
  aiFixNotice: Record<string, string>;
  onSaveEdit: (id: string, payload: InlineMcqEditPayload) => Promise<void>;
  onAiFix: (id: string) => Promise<void>;
  onExplain: (id: string, force?: boolean) => Promise<void>;
  onGenerateParallel: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ParallelMcqGroupCard({
  core,
  parallels,
  coreIndex,
  nodeBreadcrumb,
  hideAnswers,
  busyMcqId,
  parallelBusyId,
  aiFixNotice,
  onSaveEdit,
  onAiFix,
  onExplain,
  onGenerateParallel,
  onDelete,
}: ParallelMcqGroupCardProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<InlineMcqEditPayload | null>(null);
  const [localReveal, setLocalReveal] = useState(false);
  const [showWrongDissection, setShowWrongDissection] = useState(true);
  const [practicePicks, setPracticePicks] = useState<Record<string, OptionKey>>({});

  const answersVisible = !hideAnswers || localReveal;
  const hasAnyPracticePick = Object.keys(practicePicks).length > 0;
  const isBangla = core.language === "bn";
  const coreNumLabel = isBangla
    ? `মূল প্রশ্ন ${toBanglaDigits(coreIndex + 1)}`
    : `CORE Q${coreIndex + 1}`;

  const startEdit = (mcq: SyllabusMcqDTO) => {
    setEditingId(mcq.id);
    setEditForm({
      questionText: mcq.questionText,
      options: { ...mcq.options },
      correctOption: mcq.correctOption,
      examTag: mcq.examTag ?? "",
      referenceSource: mcq.referenceSource ?? "",
    });
  };

  const commitEdit = async (id: string) => {
    if (!editForm) return;
    await onSaveEdit(id, editForm);
    setEditingId(null);
    setEditForm(null);
  };

  const renderInlineEditor = (mcq: SyllabusMcqDTO) => {
    if (!editForm) return null;
    const isBusy = busyMcqId === mcq.id;
    return (
      <div className="mt-2.5 space-y-2 rounded-lg border border-[#1E296B] bg-[#FAF9F5] p-3">
        <textarea
          value={editForm.questionText}
          onChange={(e) =>
            setEditForm({ ...editForm, questionText: e.target.value })
          }
          rows={2}
          className="w-full border border-[#111111] bg-white p-2 text-xs text-[#111111]"
        />
        <div className="grid gap-1.5 sm:grid-cols-2">
          {OPTION_KEYS.map((k) => (
            <div key={k} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditForm({ ...editForm, correctOption: k })}
                className={`border px-2 py-1 font-mono text-[11px] font-bold ${
                  editForm.correctOption === k
                    ? "border-[#16A34A] bg-[#16A34A] text-white"
                    : "border-[#111111] bg-white text-[#111111]"
                }`}
              >
                {formatOptionLabel(k, mcq.language)}
              </button>
              <input
                type="text"
                value={editForm.options[k]}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    options: { ...editForm.options, [k]: e.target.value },
                  })
                }
                className="w-full border border-[#111111] bg-white px-2 py-1 text-xs text-[#111111]"
              />
            </div>
          ))}
        </div>
        <div className="grid gap-1.5 sm:grid-cols-2">
          <input
            type="text"
            value={editForm.examTag}
            onChange={(e) =>
              setEditForm({ ...editForm, examTag: e.target.value })
            }
            placeholder="Exam tag (e.g. ৪৩ ও ৪৫তম বিসিএস)"
            className="border border-[#D4D4CE] bg-white px-2 py-1 text-xs text-[#111111]"
          />
          <input
            type="text"
            value={editForm.referenceSource}
            onChange={(e) =>
              setEditForm({ ...editForm, referenceSource: e.target.value })
            }
            placeholder="Reference (e.g. বিসিএস প্রিলি ডাইজেস্ট • পৃ. ৪৮৯)"
            className="border border-[#D4D4CE] bg-white px-2 py-1 text-xs text-[#111111]"
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setEditForm(null);
            }}
            className="border border-[#111111] bg-white px-2.5 py-1 font-mono text-[11px] font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void commitEdit(mcq.id)}
            className="inline-flex items-center gap-1 border border-[#111111] bg-[#16A34A] px-3 py-1 font-mono text-[11px] font-bold text-white"
          >
            <Check className="h-3 w-3" />
            Save
          </button>
        </div>
      </div>
    );
  };

  const allInGroup = [
    {
      label: isBangla
        ? `মূল প্রশ্ন-${toBanglaDigits(coreIndex + 1)}`
        : `Core Q${coreIndex + 1}`,
      mcq: core,
      isCore: true,
    },
    ...parallels.map((p, idx) => ({
      label: isBangla ? `Q-${toBanglaDigits(idx + 1)}` : `Q-${idx + 1}`,
      mcq: p,
      isCore: false,
    })),
  ];

  const verificationMode = core.explanation?.verificationMode;
  const verificationBadge =
    verificationMode === "google_search"
      ? "Google Search Verified"
      : verificationMode === "wikipedia_ai"
        ? "Wikipedia + AI Verified"
        : verificationMode === "book_ai"
          ? "Book + AI Verified"
          : null;

  const coreBusy = busyMcqId === core.id || parallelBusyId === core.id;

  return (
    <article className="space-y-4 rounded-2xl border border-[#DFDDD2] bg-[#FAF9F5] p-4 sm:p-6 shadow-sm">
      {/* Breadcrumb + Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5 font-mono">
          <span className="rounded-md border border-[#D4D4CE] bg-white px-2.5 py-1 font-semibold text-[#3F3F46] break-words">
            {nodeBreadcrumb}
          </span>
          {core.yieldTier === "must_know" ? (
            <span className="rounded-md border border-[#B45309] bg-[#FEF3C7] px-2 py-1 text-[10px] font-bold text-[#92400E]">
              MUST-KNOW
            </span>
          ) : (
            <span className="rounded-md border border-[#16A34A] bg-[#DCFCE7] px-2 py-1 text-[10px] font-bold text-[#14532D]">
              HIGH-YIELD
            </span>
          )}
          {core.mistakeWeight > 0 && (
            <span className="rounded-md border border-[#DC2626] bg-[#FEF2F2] px-2 py-1 text-[10px] font-bold text-[#991B1B]">
              Mistake +{core.mistakeWeight}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono">
          {hasAnyPracticePick && (
            <button
              type="button"
              onClick={() => setPracticePicks({})}
              className="inline-flex items-center gap-1 rounded-lg border border-[#111111] bg-[#FACC15] px-2.5 py-1.5 text-[11px] font-bold text-[#111111] hover:bg-[#FDE047]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Picks
            </button>
          )}
          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onGenerateParallel(core.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E296B] bg-[#1E296B] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#172054] disabled:opacity-55"
            title="Generate 3-5 Parallel Universe follow-up MCQs & Google Search ব্যাখ্যা"
          >
            {parallelBusyId === core.id ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <GitBranch className="h-3.5 w-3.5 text-[#FACC15]" />
            )}
            <span>
              {parallels.length > 0
                ? `+ আরও প্যারালাল (${parallels.length})`
                : "+ প্যারালাল (৩–৫টি)"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => startEdit(core)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D4D4CE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111111] hover:border-[#111111]"
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>

          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onAiFix(core.id)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#B45309] bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-bold text-[#9A3412] hover:bg-[#FEF3C7] disabled:opacity-50"
          >
            <Wand2 className="h-3 w-3" />
            AI Fix
          </button>

          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onExplain(core.id, Boolean(core.explanation))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D4D4CE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3 text-[#16A34A]" />
            {core.explanation?.visual ? "Refresh" : "Visual + Web"}
          </button>

          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onDelete(core.id)}
            className="rounded-lg border border-[#D4D4CE] bg-white p-1.5 text-[#71717A] hover:border-[#DC2626] hover:text-[#DC2626]"
            title="Delete core MCQ & attached parallel questions"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 1. CORE QUESTION CARD (মূল প্রশ্ন — Deep Navy Rounded Frame) */}
      <div className="rounded-xl border-2 border-[#1E296B] bg-white p-4 sm:p-5 shadow-[0_2px_0_rgba(30,41,107,0.08)]">
        {editingId === core.id ? (
          renderInlineEditor(core)
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
              <div className="flex flex-1 flex-wrap items-baseline gap-2.5 min-w-0">
                <span className="inline-flex shrink-0 items-center rounded-full bg-[#1E296B] px-3 py-1 text-[11px] font-bold text-white font-bangla">
                  {coreNumLabel}
                </span>
                <h4
                  className={`text-[15px] sm:text-[17px] font-bold text-[#111111] leading-relaxed ${
                    isBangla ? "font-bangla" : ""
                  }`}
                >
                  {core.questionText}
                </h4>
              </div>

              {(core.examTag || core.referenceSource) && (
                <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-[#B45309] bg-[#FFFBEB] px-3 py-1 text-[11px] font-bold text-[#9A3412] font-bangla">
                  {core.examTag || core.referenceSource}
                </span>
              )}
            </div>

            {aiFixNotice[core.id] && (
              <div className="mt-3 rounded-lg border border-[#16A34A] bg-[#DCFCE7] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#14532D]">
                AI Fix: {aiFixNotice[core.id]}
              </div>
            )}

            <div
              className={`mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
                isBangla ? "font-bangla" : ""
              }`}
            >
              {OPTION_KEYS.map((k) => {
                const picked = practicePicks[core.id];
                const isPickedMode = picked !== undefined;
                const isRightOption = core.correctOption === k;
                const isPickedWrong = isPickedMode && picked === k && !isRightOption;
                const showGreen = isPickedMode
                  ? isRightOption
                  : answersVisible && isRightOption;

                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() =>
                      setPracticePicks((prev) => ({ ...prev, [core.id]: k }))
                    }
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] sm:text-sm leading-snug transition cursor-pointer ${
                      showGreen
                        ? "border-[#16A34A] bg-[#DCFCE7] font-bold text-[#14532D]"
                        : isPickedWrong
                          ? "border-[#DC2626] bg-[#FEF2F2] font-bold text-[#991B1B]"
                          : isPickedMode
                            ? "border-[#E5E5E0] bg-[#FAF9F5] text-[#6B7280]"
                            : "border-[#E5E5E0] bg-[#FAF9F5] text-[#1F2937] hover:border-[#1E296B] hover:bg-[#F3F4F6]"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                          showGreen
                            ? "border-[#16A34A] bg-[#16A34A] text-white"
                            : isPickedWrong
                              ? "border-[#DC2626] bg-[#DC2626] text-white"
                              : "border-[#1E296B] bg-white text-[#1E296B]"
                        }`}
                      >
                        {formatOptionLabel(k, core.language)}
                      </span>
                      <span className="leading-snug">{core.options[k]}</span>
                    </span>
                    {isPickedMode && isRightOption && (
                      <span className="shrink-0 font-mono text-xs font-extrabold text-[#16A34A]">
                        ✓
                      </span>
                    )}
                    {isPickedWrong && (
                      <span className="shrink-0 font-mono text-xs font-extrabold text-[#DC2626]">
                        ✗
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {practicePicks[core.id] !== undefined && (
              <div
                className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  practicePicks[core.id] === core.correctOption
                    ? "border-[#16A34A]/50 bg-[#ECFDF3] text-[#14532D]"
                    : "border-[#DC2626]/50 bg-[#FEF2F2] text-[#991B1B]"
                } ${isBangla ? "font-bangla" : ""}`}
              >
                <span>
                  {practicePicks[core.id] === core.correctOption
                    ? isBangla
                      ? "✓ সঠিক উত্তর!"
                      : "✓ Correct!"
                    : `${isBangla ? "✗ ভুল — সঠিক উত্তর:" : "✗ Wrong — Correct:"} ${formatOptionLabel(
                        core.correctOption,
                        core.language
                      )}) ${core.options[core.correctOption]}`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPracticePicks((prev) => {
                      const next = { ...prev };
                      delete next[core.id];
                      return next;
                    })
                  }
                  className="font-mono text-[10px] underline hover:opacity-80"
                >
                  Clear
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* 2. PARALLEL UNIVERSE RELEVANT QUESTIONS (Q-১..Q-৫ 2-Col Grid) */}
      {parallels.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {parallels.map((p, idx) => {
            const pBangla = p.language === "bn";
            const qLabel = pBangla
              ? `Q-${toBanglaDigits(idx + 1)}`
              : `Q-${idx + 1}`;
            const isOddLast =
              parallels.length % 2 === 1 && idx === parallels.length - 1;
            const pBusy = busyMcqId === p.id;

            return (
              <div
                key={p.id}
                className={`rounded-xl border border-[#DFDDD2] bg-white p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                  isOddLast ? "md:col-span-2" : ""
                }`}
              >
                {editingId === p.id ? (
                  renderInlineEditor(p)
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-[13.5px] sm:text-sm font-bold text-[#111111] leading-relaxed ${
                          pBangla ? "font-bangla" : ""
                        }`}
                      >
                        <span className="mr-1.5 font-extrabold text-[#9A3412]">
                          {qLabel}
                        </span>
                        {p.questionText}
                        {p.examTag && (
                          <span className="ml-2 inline-block rounded-full bg-[#9A3412] px-2 py-0.5 text-[10px] font-bold text-white align-middle">
                            {p.examTag}
                          </span>
                        )}
                      </p>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="rounded p-1.5 text-[#71717A] hover:bg-[#F4F4F0] hover:text-[#111111]"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={pBusy}
                          onClick={() => void onAiFix(p.id)}
                          className="rounded p-1.5 text-[#9A3412] hover:bg-[#FFFBEB] hover:text-[#111111]"
                          title="AI Verify/Fix"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={pBusy}
                          onClick={() => void onDelete(p.id)}
                          className="rounded p-1.5 text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {aiFixNotice[p.id] && (
                      <div className="mt-2 rounded-md border border-[#16A34A] bg-[#DCFCE7] px-2.5 py-1 font-mono text-[11px] text-[#14532D]">
                        {aiFixNotice[p.id]}
                      </div>
                    )}

                    <div
                      className={`mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 ${
                        pBangla ? "font-bangla" : ""
                      }`}
                    >
                      {OPTION_KEYS.map((k) => {
                        const picked = practicePicks[p.id];
                        const isPickedMode = picked !== undefined;
                        const isRightOption = p.correctOption === k;
                        const isPickedWrong = isPickedMode && picked === k && !isRightOption;
                        const showGreen = isPickedMode
                          ? isRightOption
                          : answersVisible && isRightOption;
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() =>
                              setPracticePicks((prev) => ({ ...prev, [p.id]: k }))
                            }
                            className={`flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left text-[13px] leading-relaxed transition cursor-pointer ${
                              showGreen
                                ? "bg-[#DCFCE7] font-bold text-[#15803D] ring-1 ring-[#16A34A]/50"
                                : isPickedWrong
                                  ? "bg-[#FEF2F2] font-bold text-[#991B1B] ring-1 ring-[#DC2626]/50"
                                  : isPickedMode
                                    ? "text-[#6B7280]"
                                    : "text-[#374151] hover:bg-[#F3F4F6]"
                            }`}
                          >
                            <span>
                              <span className="mr-1.5 font-bold">
                                {formatOptionLabel(k, p.language)})
                              </span>
                              <span>{p.options[k]}</span>
                            </span>
                            {isPickedMode && isRightOption && (
                              <span className="shrink-0 font-mono text-[11px] font-extrabold text-[#16A34A]">
                                ✓
                              </span>
                            )}
                            {isPickedWrong && (
                              <span className="shrink-0 font-mono text-[11px] font-extrabold text-[#DC2626]">
                                ✗
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {practicePicks[p.id] !== undefined && (
                      <div
                        className={`mt-2 flex items-center justify-between gap-2 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                          practicePicks[p.id] === p.correctOption
                            ? "border-[#16A34A]/40 bg-[#ECFDF3] text-[#14532D]"
                            : "border-[#DC2626]/40 bg-[#FEF2F2] text-[#991B1B]"
                        } ${pBangla ? "font-bangla" : ""}`}
                      >
                        <span>
                          {practicePicks[p.id] === p.correctOption
                            ? pBangla
                              ? "✓ সঠিক!"
                              : "✓ Correct!"
                            : `${pBangla ? "✗ সঠিক:" : "✗ Ans:"} ${formatOptionLabel(
                                p.correctOption,
                                p.language
                              )}) ${p.options[p.correctOption]}`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPracticePicks((prev) => {
                              const next = { ...prev };
                              delete next[p.id];
                              return next;
                            })
                          }
                          className="font-mono text-[10px] underline hover:opacity-80"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 3. সমাধান ও ব্যাখ্যা PANEL (Active Recall Hideable; auto-reveals once self-test option is clicked) */}
      {!(answersVisible || hasAnyPracticePick) ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DFDDD2] bg-[#F3F2EC] p-4 text-xs sm:text-sm">
          <span className="font-bangla font-semibold text-[#52525B]">
            Active Recall চলছে — আগে নিজে উত্তর ভাবুন, তারপর সমাধান দেখুন।
          </span>
          <button
            type="button"
            onClick={() => setLocalReveal(true)}
            className="rounded-lg border border-[#111111] bg-[#1E296B] px-3.5 py-1.5 font-mono text-xs font-bold text-white"
          >
            সমাধান দেখুন
          </button>
        </div>
      ) : (
        <div className="space-y-3.5 rounded-xl border border-[#DFDDD2] bg-[#F3F2EC] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFDDD2] pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bangla text-sm font-extrabold text-[#9A3412]">
                সমাধান ও ব্যাখ্যা
              </span>
              {verificationBadge && (
                <span className="rounded-md border border-[#16A34A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#14532D]">
                  {verificationBadge}
                </span>
              )}
              {hideAnswers && localReveal && (
                <button
                  type="button"
                  onClick={() => setLocalReveal(false)}
                  className="rounded-md border border-[#D4D4CE] bg-white px-2.5 py-1 font-mono text-[10px] font-semibold text-[#52525B]"
                >
                  আবার লুকান
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowWrongDissection((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-[#D4D4CE] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#111111] hover:border-[#111111]"
            >
              {showWrongDissection ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  বাকি উত্তর বিশ্লেষণ লুকান
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  কেন বাকি উত্তরগুলো হলো না
                </>
              )}
            </button>
          </div>

          <div className="space-y-3 text-[13px] sm:text-[14px] leading-[1.7] font-bangla">
            {allInGroup.map(({ label, mcq, isCore }) => {
              const ansLabel = formatOptionLabel(mcq.correctOption, mcq.language);
              const ansText = mcq.options[mcq.correctOption];
              const wrongKeys = OPTION_KEYS.filter(
                (k) => k !== mcq.correctOption
              );
              const exp = mcq.explanation;

              return (
                <div
                  key={`sol-${mcq.id}`}
                  className={`rounded-xl border p-3.5 sm:p-4 space-y-2.5 ${
                    isCore
                      ? "border-[#D5D2C5] border-l-4 border-l-[#16A34A] bg-white"
                      : "border-[#E6E4DA] bg-[#FAF9F5]"
                  }`}
                >
                  <p className="text-[#1F2937]">
                    <span className="font-extrabold text-[#111111]">
                      {label}:{" "}
                    </span>
                    <span className="font-extrabold text-[#15803D]">
                      {ansLabel}) {ansText}
                    </span>
                    {" — "}
                    <span>
                      {exp?.concept ||
                        mcq.bookSolutionMd ||
                        exp?.whyCorrect ||
                        "তথ্যসূত্র থেকে যাচাইকৃত সঠিক উত্তর।"}
                    </span>
                    {exp?.whyCorrect && exp.concept && exp.whyCorrect !== exp.concept && (
                      <span className="text-[#4B5563]"> ({exp.whyCorrect})</span>
                    )}
                  </p>

                  {/* Proper Reference + Memory Hook */}
                  {(mcq.referenceSource || mcq.bookSolutionMd || exp?.memoryHook) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                      {(mcq.referenceSource || mcq.bookSolutionMd) && (
                        <span className="inline-flex items-center rounded-md border border-[#E2D9C8] bg-[#FFFBEB] px-2.5 py-1 font-semibold text-[#9A3412]">
                          রেফারেন্স: {mcq.referenceSource || mcq.bookSolutionMd}
                        </span>
                      )}
                      {exp?.memoryHook && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#EAB308] bg-[#FEF9C3] px-2.5 py-1 font-semibold text-[#854D0E]">
                          <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                          {exp.memoryHook}
                        </span>
                      )}
                    </div>
                  )}

                  {/* All 3 Wrong Options Dissection */}
                  {showWrongDissection && exp?.whyOthersWrong && (
                    <div className="mt-2.5 grid grid-cols-1 md:grid-cols-3 gap-2.5 border-t border-[#E6E4DA] pt-3">
                      {wrongKeys.map((wk) => {
                        const reason = exp.whyOthersWrong?.[wk];
                        if (!reason) return null;
                        return (
                          <div
                            key={`${mcq.id}-${wk}`}
                            className="rounded-lg border border-[#FECACA]/70 bg-[#FFFBFB] px-3 py-2.5 text-xs leading-relaxed text-[#374151]"
                          >
                            <span className="font-bold text-[#B91C1C]">
                              {formatOptionLabel(wk, mcq.language)}){" "}
                              {cleanOptionHeading(mcq.options[wk])}:{" "}
                            </span>
                            <span>{reason}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Core MCQ Visual Deep-Study Stage (Map / Timeline / Flow / Compare) */}
          {core.explanation?.visual && core.explanation.visual.type !== "none" && (
            <McqVisualStage visual={core.explanation.visual} />
          )}

          {/* Grounded Web Sources */}
          {core.explanation?.sources && core.explanation.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[#DFDDD2] pt-3">
              <span className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                Sources:
              </span>
              {core.explanation.sources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#111111] bg-white px-2.5 py-1 font-mono text-[10px] text-[#111111] hover:bg-[#ECFDF3]"
                >
                  <span className="max-w-[180px] truncate">{s.title}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
