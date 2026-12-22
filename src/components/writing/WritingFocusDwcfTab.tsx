"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCopy,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { GENRE_BLUEPRINTS } from "@/lib/writing/blueprint-data";
import {
  countWords,
  DWCF_ERROR_CODES,
  type DwcfErrorCode,
  type WritingDraftDTO,
  type WritingGenre,
  type WritingSelfAuditDTO,
  type WritingWorkspacePayload,
} from "@/lib/writing/types";

interface Props {
  data: WritingWorkspacePayload;
  launchConfig: { genre: WritingGenre; baseline?: boolean } | null;
  onRefresh: () => Promise<void>;
}

const PESTEL_KEYS = [
  ["P", "Political / Governance"],
  ["E", "Economic / Fiscal"],
  ["S", "Social / Human Capital"],
  ["T", "Technological / Digital"],
  ["Env", "Environmental (Art. 18A)"],
  ["L", "Legal / Constitutional"],
] as const;

export function WritingFocusDwcfTab({
  data,
  launchConfig,
  onRefresh,
}: Props) {
  const initialGenreId: WritingGenre = launchConfig?.genre ?? "focus_250";
  const initialGenreMeta =
    GENRE_BLUEPRINTS.find((g) => g.id === initialGenreId) ??
    GENRE_BLUEPRINTS[0];

  const [genre, setGenre] = useState<WritingGenre>(initialGenreMeta.id);
  const activeGenre =
    GENRE_BLUEPRINTS.find((g) => g.id === genre) ?? GENRE_BLUEPRINTS[0];

  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [promptTitle, setPromptTitle] = useState(initialGenreMeta.prompts[0]);
  const [isBaseline, setIsBaseline] = useState(
    Boolean(launchConfig?.baseline)
  );
  const [outlineText, setOutlineText] = useState("");
  const [pestel, setPestel] = useState<Record<string, string>>({});
  const [showPestel, setShowPestel] = useState(true);
  const [draftText, setDraftText] = useState("");
  const [revisedText, setRevisedText] = useState("");

  // Optional non-punitive stopwatch
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(false);

  // 4-Domain Self Audit Gate
  const [selfAudit, setSelfAudit] = useState<WritingSelfAuditDTO>({
    taskResponse: 7,
    coherence: 7,
    lexis: 6,
    grammar: 7,
    checklistDone: false,
  });

  // Manual / AI DWCF state
  const [saving, setSaving] = useState(false);
  const [dwcfLoading, setDwcfLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Quick Error Logger from DWCF step
  const [errCode, setErrCode] = useState<DwcfErrorCode>("SVA");
  const [errFaulty, setErrFaulty] = useState("");
  const [errFixed, setErrFixed] = useState("");

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const currentDraftObj = activeDraftId
    ? data.drafts.find((d) => d.id === activeDraftId) ?? null
    : null;

  const words = countWords(draftText);
  const liveWpm =
    elapsedSec >= 15 ? Number(((words / elapsedSec) * 60).toFixed(1)) : 0;
  const inWordZone =
    words >= activeGenre.wordMin && words <= activeGenre.wordMax;

  const loadDraft = (d: WritingDraftDTO) => {
    setActiveDraftId(d.id);
    setGenre(d.genre);
    setPromptTitle(d.promptTitle);
    setIsBaseline(d.isBaseline);
    setOutlineText(d.outlineText ?? "");
    setPestel(d.pestelJson ?? {});
    setDraftText(d.draftText);
    setRevisedText(d.revisedText ?? "");
    setElapsedSec(d.durationSeconds);
    setRunning(false);
    if (d.selfAudit) setSelfAudit(d.selfAudit);
  };

  const handleSaveDraft = async (overrideAudit?: WritingSelfAuditDTO) => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/writing/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeDraftId ?? undefined,
          genre,
          subjectCode: activeGenre.subjectCode,
          promptTitle,
          outlineText,
          pestelJson: pestel,
          draftText,
          revisedText: revisedText || undefined,
          durationSeconds: elapsedSec,
          isBaseline,
          selfAuditJson: overrideAudit ?? selfAudit,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { draft: WritingDraftDTO };
        setActiveDraftId(json.draft.id);
        setStatusMsg("Draft saved.");
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRunDwcf = async (action: "code" | "reformulate") => {
    if (!activeDraftId) {
      setStatusMsg("Save your draft & Self-Audit first.");
      return;
    }
    setDwcfLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/writing/drafts/${activeDraftId}/dwcf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMsg(json.error ?? "DWCF request failed.");
      } else {
        setStatusMsg(
          action === "code"
            ? "Indirect DWCF codes ready. Self-correct below!"
            : "Model editorial reformulation unlocked."
        );
        await onRefresh();
      }
    } finally {
      setDwcfLoading(false);
    }
  };

  const handleCopyPrompt = async () => {
    const strictPrompt = `Act as a strict BCS Written English examiner applying Dynamic Written Corrective Feedback (DWCF). Do NOT rewrite my draft yet. First, flag every sentence containing rule-based errors using ONLY these indirect codes without giving the fix: [SVA] Subject-Verb Agreement, [TNS] Tense, [FRAG] Fragment/Run-on, [WO] Word Order, [ART] Article, [SP/PUNC] Spelling/Punctuation. Second, give direct corrections ONLY for untreatable lexical, prepositional, or idiomatic errors ([PREP], [COL], [LIT] literal Bangla calque) with a 1-line contrastive explanation. Third, score my draft out of 10 across Task Response, Coherence, Lexis, and Grammar.\n\nPrompt: ${promptTitle}\n\nDraft:\n${draftText}`;
    await navigator.clipboard.writeText(strictPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleLogError = async () => {
    if (!errFaulty.trim() || !errFixed.trim()) return;
    const res = await fetch("/api/writing/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        draftId: activeDraftId,
        errorCode: errCode,
        faultySentence: errFaulty.trim(),
        correctedSentence: errFixed.trim(),
      }),
    });
    if (res.ok) {
      setErrFaulty("");
      setErrFixed("");
      setStatusMsg(`Logged [${errCode}] error to Error Context Notebook.`);
      await onRefresh();
    }
  };

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const secs = String(elapsedSec % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      {/* Genre Selector */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {GENRE_BLUEPRINTS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setGenre(g.id);
                setPromptTitle(g.prompts[0]);
                setActiveDraftId(null);
              }}
              className={`px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
                genre === g.id
                  ? "border-[#111111] bg-[#16A34A] text-white"
                  : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111] hover:border-[#111111]"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FBFBF8] border border-[#111111] p-3 text-xs">
          <div>
            <span className="font-mono font-bold bg-[#FACC15] px-1.5 py-0.5 border border-[#111111] mr-2">
              CODE {activeGenre.subjectCode} · {activeGenre.marks}m ·{" "}
              {activeGenre.timeBudgetMin}m
            </span>
            <span className="font-bold text-[#111111]">
              {activeGenre.workflowLabel}
            </span>
          </div>

          {/* Non-punitive Stopwatch */}
          <div className="flex items-center gap-2 font-mono">
            <span className="font-extrabold text-sm">
              {mins}:{secs}
            </span>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="border border-[#111111] bg-white px-2 py-1 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
            >
              {running ? (
                <>
                  <Pause className="w-3 h-3" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" /> Start
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setElapsedSec(0);
              }}
              className="border border-[#111111] bg-white p-1 cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Prompt Picker + Baseline Checkbox */}
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {activeGenre.prompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPromptTitle(p)}
                className={`text-left px-2.5 py-1 text-[11px] border cursor-pointer ${
                  promptTitle === p
                    ? "border-[#111111] bg-[#ECFDF3] font-bold text-[#14532D]"
                    : "border-[#E4E4DF] bg-white text-[#52525B]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <input
              type="text"
              value={promptTitle}
              onChange={(e) => setPromptTitle(e.target.value)}
              className="input-minimal text-xs font-bold flex-1"
            />
            <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isBaseline}
                onChange={(e) => setIsBaseline(e.target.checked)}
              />
              Mark as Day-1 Baseline
            </label>
          </div>
        </div>

        {/* Stage 1: Outline & PESTEL-C */}
        <div className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#111111]">
              Stage 1 (Min 1–4): Outline &amp; PESTEL-C Brainstorm (Protects
              Working Memory)
            </span>
            <button
              type="button"
              onClick={() => setShowPestel((v) => !v)}
              className="font-mono text-[11px] underline cursor-pointer"
            >
              {showPestel ? "Collapse PESTEL-C" : "Expand PESTEL-C"}
            </button>
          </div>

          {showPestel && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PESTEL_KEYS.map(([k, lbl]) => (
                <input
                  key={k}
                  type="text"
                  value={pestel[k] ?? ""}
                  onChange={(e) =>
                    setPestel((prev) => ({ ...prev, [k]: e.target.value }))
                  }
                  placeholder={lbl}
                  className="input-minimal text-xs"
                />
              ))}
            </div>
          )}

          <textarea
            rows={2}
            value={outlineText}
            onChange={(e) => setOutlineText(e.target.value)}
            placeholder="5-line skeleton: Thesis + 3 Toulmin body claims (Claim → Verified Grounds → Warrant → Qualifier) + Policy Verdict..."
            className="input-minimal text-xs"
          />
        </div>

        {/* Stage 2: Uninterrupted Drafting */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-[#111111]">
              Stage 2: Uninterrupted Freehand Draft
            </span>
            <div className="flex items-center gap-3 font-mono">
              <span
                className={`px-2 py-0.5 border font-bold ${
                  inWordZone
                    ? "border-[#16A34A] bg-[#ECFDF3] text-[#15803D]"
                    : "border-[#111111] bg-white text-[#111111]"
                }`}
              >
                {words} / {activeGenre.wordMin}–{activeGenre.wordMax}w
              </span>
              {liveWpm > 0 && (
                <span
                  className={`font-bold ${
                    liveWpm >= 21.7 ? "text-[#16A34A]" : "text-[#52525B]"
                  }`}
                >
                  {liveWpm} WPM (target ≥21.7)
                </span>
              )}
            </div>
          </div>

          <textarea
            rows={9}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Write continuously without pausing to hunt for ornate synonyms..."
            className={`input-minimal text-sm leading-relaxed ${
              activeGenre.subjectCode === "002" ? "font-bangla" : ""
            }`}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving || words < 10}
              onClick={() => void handleSaveDraft()}
              className="btn-outline-ink px-4 py-2 text-xs"
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>
            {statusMsg && (
              <span className="text-xs font-mono font-bold text-[#16A34A]">
                {statusMsg}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Stage 3: Mandatory 4-Domain Self-Audit Gate */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#111111]">
            Stage 3: Pre-AI 4-Domain Self-Audit Gate (Prevents Metacognitive
            Laziness)
          </h3>
          {selfAudit.checklistDone && (
            <span className="badge-emerald text-[10px] px-2 py-0.5">
              ✓ SELF-AUDIT COMPLETE
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {(
            [
              ["taskResponse", "Task Response", "Answered prompt + verified data?"],
              ["coherence", "Coherence & Cohesion", "1 clear claim per paragraph?"],
              ["lexis", "Lexical Resource", "Replaced vague words with verbs?"],
              ["grammar", "Grammar & Accuracy", "Checked SVA, Tense, Articles?"],
            ] as const
          ).map(([field, title, q]) => (
            <div
              key={field}
              className="border border-[#D4D4CE] bg-[#FBFBF8] p-3 space-y-1.5"
            >
              <div className="font-bold text-[#111111]">{title}</div>
              <div className="text-[11px] text-[#52525B]">{q}</div>
              <div className="flex items-center justify-between font-mono pt-1">
                <span>Score: {selfAudit[field]}/10</span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={selfAudit[field]}
                  onChange={(e) =>
                    setSelfAudit((prev) => ({
                      ...prev,
                      [field]: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving || words < 10}
            onClick={() => {
              const next = { ...selfAudit, checklistDone: true };
              setSelfAudit(next);
              void handleSaveDraft(next);
            }}
            className="btn-emerald-flat px-4 py-2 text-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Complete Self-Audit &amp; Unlock DWCF Feedback
          </button>

          <button
            type="button"
            onClick={() => void handleCopyPrompt()}
            className="btn-outline-ink px-3 py-2 text-xs"
          >
            <ClipboardCopy className="w-3.5 h-3.5" />
            {copiedPrompt ? "Copied Strict DWCF Prompt!" : "Copy Strict DWCF Prompt"}
          </button>
        </div>
      </section>

      {/* Stage 4: Hybrid DWCF Feedback & Self-Correction */}
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#111111]">
            Stage 4: Hybrid Indirect DWCF &amp; Self-Correction Loop
          </h3>
          {data.freeAiConfigured && (
            <button
              type="button"
              disabled={dwcfLoading || !selfAudit.checklistDone || !activeDraftId}
              onClick={() => void handleRunDwcf("code")}
              className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {dwcfLoading ? "Analyzing..." : "Run AI Indirect DWCF Coder"}
            </button>
          )}
        </div>

        {currentDraftObj?.aiDwcf && (
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap gap-3 font-mono font-bold">
              <span>Task: {currentDraftObj.aiDwcf.scores.taskResponse}/10</span>
              <span>Coherence: {currentDraftObj.aiDwcf.scores.coherence}/10</span>
              <span>Lexis: {currentDraftObj.aiDwcf.scores.lexis}/10</span>
              <span>Grammar: {currentDraftObj.aiDwcf.scores.grammar}/10</span>
            </div>
            <p className="text-[#111111]">{currentDraftObj.aiDwcf.summaryNote}</p>

            {currentDraftObj.aiDwcf.indirectFlags.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold text-[#991B1B]">
                  Indirect Flags (Fix These Yourself First):
                </div>
                {currentDraftObj.aiDwcf.indirectFlags.map((f, i) => (
                  <div
                    key={i}
                    className="border border-[#DC2626] bg-white p-2 space-y-0.5"
                  >
                    <div className="font-mono text-[11px] font-bold text-[#DC2626]">
                      {f.codes.map((c) => `[${c}]`).join(" ")} — {f.hint}
                    </div>
                    <div className="text-[#52525B] italic">&ldquo;{f.sentence}&rdquo;</div>
                  </div>
                ))}
              </div>
            )}

            {currentDraftObj.aiDwcf.directFixes.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold text-[#15803D]">
                  Direct Untreatable Fixes ([PREP] / [COL] / [LIT]):
                </div>
                {currentDraftObj.aiDwcf.directFixes.map((d, i) => (
                  <div
                    key={i}
                    className="border border-[#16A34A] bg-[#ECFDF3] p-2 space-y-0.5"
                  >
                    <div>
                      <span className="font-mono font-bold">[{d.code}]</span>{" "}
                      <span className="line-through text-[#991B1B]">
                        {d.original}
                      </span>{" "}
                      → <strong className="text-[#14532D]">{d.fix}</strong>
                    </div>
                    <div className="text-[#52525B]">{d.contrastiveNote}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Self-Correction Box */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#111111]">
            Your Self-Corrected Revision (Required before Model Reformulation)
          </label>
          <textarea
            rows={5}
            value={revisedText}
            onChange={(e) => setRevisedText(e.target.value)}
            placeholder="Paste/rewrite your corrected version fixing all [SVA]/[TNS]/[FRAG]/[WO]/[ART] errors..."
            className="input-minimal text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving || !activeDraftId}
              onClick={() => void handleSaveDraft()}
              className="btn-outline-ink px-4 py-1.5 text-xs"
            >
              Save Self-Correction
            </button>
            {data.freeAiConfigured && (
              <button
                type="button"
                disabled={
                  dwcfLoading || !activeDraftId || revisedText.trim().length < 20
                }
                onClick={() => void handleRunDwcf("reformulate")}
                className="btn-emerald-flat px-4 py-1.5 text-xs disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Unlock Model Editorial Reformulation
              </button>
            )}
          </div>
        </div>

        {currentDraftObj?.modelReformulation && (
          <div className="border-2 border-[#16A34A] bg-[#ECFDF3] p-4 text-xs whitespace-pre-wrap leading-relaxed text-[#14532D]">
            <div className="font-extrabold mb-1">
              MODEL EDITORIAL REFORMULATION &amp; COLLOCATIONS:
            </div>
            {currentDraftObj.modelReformulation}
          </div>
        )}

        {/* Log Error Pair to Notebook */}
        <div className="border-t border-[#E4E4DF] pt-3 space-y-2">
          <div className="text-xs font-bold text-[#111111]">
            + Log Faulty → Corrected Sentence into Error Context Notebook
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <select
              value={errCode}
              onChange={(e) => setErrCode(e.target.value as DwcfErrorCode)}
              className="input-minimal text-xs font-mono"
            >
              {DWCF_ERROR_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={errFaulty}
              onChange={(e) => setErrFaulty(e.target.value)}
              placeholder="Faulty sentence"
              className="input-minimal text-xs"
            />
            <input
              type="text"
              value={errFixed}
              onChange={(e) => setErrFixed(e.target.value)}
              placeholder="Corrected sentence"
              className="input-minimal text-xs"
            />
            <button
              type="button"
              onClick={() => void handleLogError()}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Error
            </button>
          </div>
        </div>
      </section>

      {/* Recent Drafts History */}
      {data.drafts.length > 0 && (
        <section className="card-crisp bg-white p-4 space-y-2">
          <div className="font-mono text-[11px] font-bold text-[#52525B]">
            RECENT DRAFTS ({data.drafts.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data.drafts.slice(0, 6).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => loadDraft(d)}
                className="border border-[#D4D4CE] bg-[#FBFBF8] p-2.5 text-left text-xs hover:border-[#111111] cursor-pointer"
              >
                <div className="font-bold text-[#111111] truncate">
                  {d.isBaseline && (
                    <span className="bg-[#FACC15] border border-[#111111] px-1 mr-1.5 text-[10px] font-mono">
                      BASELINE
                    </span>
                  )}
                  {d.promptTitle}
                </div>
                <div className="font-mono text-[10px] text-[#52525B] mt-0.5">
                  {d.logDate} · {d.wordCount}w · {d.wpm > 0 ? `${d.wpm} WPM` : "untimed"}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
