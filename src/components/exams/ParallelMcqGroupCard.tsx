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

  const answersVisible = !hideAnswers || localReveal;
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
    <article className="space-y-2.5 rounded-2xl border border-[#E2E0D6] bg-[#FAF9F5] p-3.5 sm:p-4">
      {/* Breadcrumb + Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div className="flex flex-wrap items-center gap-1.5 font-mono">
          <span className="rounded border border-[#D4D4CE] bg-white px-2 py-0.5 font-semibold text-[#3F3F46]">
            {nodeBreadcrumb}
          </span>
          {core.yieldTier === "must_know" ? (
            <span className="rounded border border-[#B45309] bg-[#FEF3C7] px-1.5 py-0.5 font-bold text-[#92400E]">
              MUST-KNOW
            </span>
          ) : (
            <span className="rounded border border-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 font-bold text-[#14532D]">
              HIGH-YIELD
            </span>
          )}
          {core.mistakeWeight > 0 && (
            <span className="rounded border border-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 font-bold text-[#991B1B]">
              Mistake +{core.mistakeWeight}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 font-mono">
          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onGenerateParallel(core.id)}
            className="inline-flex items-center gap-1 rounded border border-[#1E296B] bg-[#1E296B] px-2 py-1 font-bold text-white hover:bg-[#172054] disabled:opacity-55"
            title="Generate 3-5 Parallel Universe follow-up MCQs & Google Search ব্যাখ্যা"
          >
            {parallelBusyId === core.id ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <GitBranch className="h-3 w-3 text-[#FACC15]" />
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
            className="inline-flex items-center gap-1 rounded border border-[#D4D4CE] bg-white px-2 py-1 font-semibold text-[#111111] hover:border-[#111111]"
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>

          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onAiFix(core.id)}
            className="inline-flex items-center gap-1 rounded border border-[#B45309] bg-[#FFFBEB] px-2 py-1 font-bold text-[#9A3412] hover:bg-[#FEF3C7] disabled:opacity-50"
          >
            <Wand2 className="h-3 w-3" />
            AI Fix
          </button>

          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onExplain(core.id, Boolean(core.explanation))}
            className="inline-flex items-center gap-1 rounded border border-[#D4D4CE] bg-white px-2 py-1 font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3 text-[#16A34A]" />
            {core.explanation?.visual ? "Refresh" : "Visual + Web"}
          </button>

          <button
            type="button"
            disabled={coreBusy}
            onClick={() => void onDelete(core.id)}
            className="rounded border border-[#D4D4CE] bg-white p-1 text-[#71717A] hover:border-[#DC2626] hover:text-[#DC2626]"
            title="Delete core MCQ & attached parallel questions"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* 1. CORE QUESTION CARD (মূল প্রশ্ন — Deep Navy Rounded Frame) */}
      <div className="rounded-xl border-2 border-[#1E296B] bg-white p-3.5 sm:p-4">
        {editingId === core.id ? (
          renderInlineEditor(core)
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
                <span className="inline-flex shrink-0 items-center rounded-full bg-[#1E296B] px-3 py-0.5 text-[11px] font-bold text-white font-bangla">
                  {coreNumLabel}
                </span>
                <h4
                  className={`text-sm sm:text-[15px] font-bold text-[#111111] leading-snug ${
                    isBangla ? "font-bangla" : ""
                  }`}
                >
                  {core.questionText}
                </h4>
              </div>

              {(core.examTag || core.referenceSource) && (
                <span className="inline-flex shrink-0 items-center rounded-full border border-[#B45309] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412] font-bangla">
                  {core.examTag || core.referenceSource}
                </span>
              )}
            </div>

            {aiFixNotice[core.id] && (
              <div className="mt-2 rounded border border-[#16A34A] bg-[#DCFCE7] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#14532D]">
                AI Fix: {aiFixNotice[core.id]}
              </div>
            )}

            <div
              className={`mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 ${
                isBangla ? "font-bangla" : ""
              }`}
            >
              {OPTION_KEYS.map((k) => {
                const isRight = answersVisible && core.correctOption === k;
                return (
                  <div
                    key={k}
                    className={`flex items-center gap-2 rounded-lg px-2 py-1 text-xs ${
                      isRight
                        ? "bg-[#ECFDF3] font-bold text-[#14532D] ring-1 ring-[#16A34A]"
                        : "text-[#1F2937]"
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                        isRight
                          ? "border-[#16A34A] bg-[#16A34A] text-white"
                          : "border-[#1E296B] bg-white text-[#1E296B]"
                      }`}
                    >
                      {formatOptionLabel(k, core.language)}
                    </span>
                    <span className="leading-snug">{core.options[k]}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 2. PARALLEL UNIVERSE RELEVANT QUESTIONS (Q-১..Q-৫ 2-Col Grid) */}
      {parallels.length > 0 && (
        <div className="grid gap-2.5 md:grid-cols-2">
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
                className={`rounded-xl border border-[#DFDDD2] bg-white p-3 ${
                  isOddLast ? "md:col-span-2" : ""
                }`}
              >
                {editingId === p.id ? (
                  renderInlineEditor(p)
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs sm:text-[13px] font-bold text-[#111111] leading-snug ${
                          pBangla ? "font-bangla" : ""
                        }`}
                      >
                        <span className="mr-1.5 font-extrabold text-[#9A3412]">
                          {qLabel}
                        </span>
                        {p.questionText}
                        {p.examTag && (
                          <span className="ml-1.5 inline-block rounded-full bg-[#9A3412] px-2 py-0.5 text-[10px] font-bold text-white align-middle">
                            {p.examTag}
                          </span>
                        )}
                      </p>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="p-0.5 text-[#71717A] hover:text-[#111111]"
                          title="Edit"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={pBusy}
                          onClick={() => void onAiFix(p.id)}
                          className="p-0.5 text-[#9A3412] hover:text-[#111111]"
                          title="AI Verify/Fix"
                        >
                          <Wand2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={pBusy}
                          onClick={() => void onDelete(p.id)}
                          className="p-0.5 text-[#71717A] hover:text-[#DC2626]"
                          title="Delete"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {aiFixNotice[p.id] && (
                      <div className="mt-1.5 rounded border border-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] text-[#14532D]">
                        {aiFixNotice[p.id]}
                      </div>
                    )}

                    <div
                      className={`mt-2 grid grid-cols-2 gap-x-3 gap-y-1 ${
                        pBangla ? "font-bangla" : ""
                      }`}
                    >
                      {OPTION_KEYS.map((k) => {
                        const isRight = answersVisible && p.correctOption === k;
                        return (
                          <div
                            key={k}
                            className={`text-xs leading-snug ${
                              isRight
                                ? "font-bold text-[#15803D]"
                                : "text-[#374151]"
                            }`}
                          >
                            <span className="mr-1 font-bold">
                              {formatOptionLabel(k, p.language)})
                            </span>
                            <span>{p.options[k]}</span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 3. সমাধান ও ব্যাখ্যা PANEL (Active Recall Hideable) */}
      {!answersVisible ? (
        <div className="flex items-center justify-between rounded-xl border border-[#E4E2D8] bg-[#F3F2EC] px-3.5 py-2.5 text-xs">
          <span className="font-bangla font-semibold text-[#52525B]">
            Active Recall চলছে — আগে নিজে উত্তর ভাবুন, তারপর সমাধান দেখুন।
          </span>
          <button
            type="button"
            onClick={() => setLocalReveal(true)}
            className="rounded border border-[#111111] bg-[#1E296B] px-3 py-1 font-mono text-[11px] font-bold text-white"
          >
            সমাধান দেখুন
          </button>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-[#E4E2D8] bg-[#F3F2EC] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFDDD2] pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bangla text-xs font-extrabold text-[#9A3412]">
                সমাধান ও ব্যাখ্যা
              </span>
              {verificationBadge && (
                <span className="rounded border border-[#16A34A] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#14532D]">
                  {verificationBadge}
                </span>
              )}
              {hideAnswers && localReveal && (
                <button
                  type="button"
                  onClick={() => setLocalReveal(false)}
                  className="rounded border border-[#D4D4CE] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52525B]"
                >
                  আবার লুকান
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowWrongDissection((v) => !v)}
              className="inline-flex items-center gap-1 rounded border border-[#D4D4CE] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#111111]"
            >
              {showWrongDissection ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  বাকি উত্তর বিশ্লেষণ লুকান
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  কেন বাকি উত্তরগুলো হলো না
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5 text-xs leading-relaxed font-bangla">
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
                  className={`rounded-lg border p-2.5 ${
                    isCore
                      ? "border-[#D5D2C5] bg-white"
                      : "border-[#E6E4DA] bg-[#FAF9F5]"
                  }`}
                >
                  <p className="text-[#111111]">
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
                      <span className="text-[#3F3F46]"> ({exp.whyCorrect})</span>
                    )}
                  </p>

                  {/* Proper Reference + Memory Hook */}
                  {(mcq.referenceSource || mcq.bookSolutionMd || exp?.memoryHook) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                      {(mcq.referenceSource || mcq.bookSolutionMd) && (
                        <span className="inline-flex items-center rounded border border-[#E2D9C8] bg-[#FFFBEB] px-2 py-0.5 font-semibold text-[#9A3412]">
                          রেফারেন্স: {mcq.referenceSource || mcq.bookSolutionMd}
                        </span>
                      )}
                      {exp?.memoryHook && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#EAB308] bg-[#FEF9C3] px-2 py-0.5 font-semibold text-[#854D0E]">
                          <Lightbulb className="h-3 w-3" />
                          {exp.memoryHook}
                        </span>
                      )}
                    </div>
                  )}

                  {/* All 3 Wrong Options Dissection */}
                  {showWrongDissection && exp?.whyOthersWrong && (
                    <div className="mt-2 grid gap-1 border-t border-[#ECEAE0] pt-1.5 sm:grid-cols-3">
                      {wrongKeys.map((wk) => {
                        const reason = exp.whyOthersWrong?.[wk];
                        if (!reason) return null;
                        return (
                          <div
                            key={`${mcq.id}-${wk}`}
                            className="rounded border border-[#ECEAE0] bg-white px-2 py-1 text-[11px] text-[#3F3F46]"
                          >
                            <span className="font-bold text-[#B91C1C]">
                              {formatOptionLabel(wk, mcq.language)}) {mcq.options[wk]}:{" "}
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
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DFDDD2] pt-2">
              <span className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                Sources:
              </span>
              {core.explanation.sources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-[#111111] bg-white px-2 py-0.5 font-mono text-[10px] text-[#111111] hover:bg-[#ECFDF3]"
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
