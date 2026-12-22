"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  EyeOff,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  FIVE_PROMITO_RULES,
  SENTENCE_COMBINING_DRILLS,
  SIX_DIVERGENCE_TRAPS,
  STARTER_TRANSLATION_PASSAGES,
} from "@/lib/writing/blueprint-data";
import {
  checkBanglaPromito,
  computeWordDiff,
  countWords,
  type BackTranslationMode,
  type BackTranslationStatus,
  type WritingBackTranslationDTO,
  type WritingWorkspacePayload,
} from "@/lib/writing/types";

interface Props {
  data: WritingWorkspacePayload;
  onRefresh: () => Promise<void>;
}

type SubMode = "back_translation" | "direct" | "combining" | "guide";

export function WritingTranslationTab({ data, onRefresh }: Props) {
  const [subMode, setSubMode] = useState<SubMode>("back_translation");

  // Active 4-Stage Back-Translation state
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState(STARTER_TRANSLATION_PASSAGES[0].title);
  const [register, setRegister] = useState(
    STARTER_TRANSLATION_PASSAGES[0].register
  );
  const [sourceEnglish, setSourceEnglish] = useState(
    STARTER_TRANSLATION_PASSAGES[0].sourceEnglish
  );
  const [banglaDraft, setBanglaDraft] = useState("");
  const [backTranslatedEnglish, setBackTranslatedEnglish] = useState("");
  const [stage, setStage] = useState<BackTranslationStatus>("stage1_read");
  const [auditNotes, setAuditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Quick Collocation Extraction inside Stage 4
  const [extBn, setExtBn] = useState("");
  const [extEn, setExtEn] = useState("");
  const [extTrap, setExtTrap] = useState("");
  const [extMsg, setExtMsg] = useState<string | null>(null);

  // Direct B->E / E->B state
  const [directMode, setDirectMode] = useState<"b_to_e" | "e_to_b">("b_to_e");
  const [directSource, setDirectSource] = useState("");
  const [directAttempt, setDirectAttempt] = useState("");
  const [directAiResult, setDirectAiResult] = useState<{
    score: number;
    literalCalques: string[];
    suggestedCollocations: string[];
    improvedVersion: string;
    promitoTip: string;
  } | null>(null);

  // Sentence combining state
  const [combiningAnswers, setCombiningAnswers] = useState<
    Record<string, string>
  >({});
  const [combiningRevealed, setCombiningRevealed] = useState<
    Record<string, boolean>
  >({});

  const pendingBlind = data.backTranslations.filter(
    (b) => b.status === "stage3_waiting"
  );
  const livePromitoWarnings = checkBanglaPromito(
    subMode === "direct" && directMode === "e_to_b"
      ? directAttempt
      : banglaDraft
  );

  const loadStarterPassage = (idx: number) => {
    const p = STARTER_TRANSLATION_PASSAGES[idx];
    if (!p) return;
    setActiveId(null);
    setTitle(p.title);
    setRegister(p.register);
    setSourceEnglish(p.sourceEnglish);
    setBanglaDraft("");
    setBackTranslatedEnglish("");
    setAuditNotes("");
    setStage("stage1_read");
  };

  const loadExistingEntry = (item: WritingBackTranslationDTO) => {
    setActiveId(item.id);
    setTitle(item.title);
    setRegister(item.register);
    setSourceEnglish(item.sourceEnglish);
    setBanglaDraft(item.banglaDraft);
    setBackTranslatedEnglish(item.backTranslatedEnglish);
    setAuditNotes(item.auditNotes ?? "");
    setStage(item.status);
    setSubMode("back_translation");
  };

  const saveBackTranslation = async (nextStatus: BackTranslationStatus) => {
    setSaving(true);
    try {
      const res = await fetch("/api/writing/back-translation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeId ?? undefined,
          mode: "back_translation" as BackTranslationMode,
          register,
          title,
          sourceEnglish,
          banglaDraft,
          backTranslatedEnglish,
          status: nextStatus,
          auditNotes,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          item: WritingBackTranslationDTO;
        };
        setActiveId(json.item.id);
        setStage(json.item.status);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExtractCollocation = async () => {
    if (!extBn.trim() || !extEn.trim()) return;
    const res = await fetch("/api/writing/collocations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        banglaCue: extBn.trim(),
        englishTarget: extEn.trim(),
        literalTrap: extTrap.trim() || null,
        domain: register,
        sourceType: "back_translation",
      }),
    });
    if (res.ok) {
      setExtBn("");
      setExtEn("");
      setExtTrap("");
      setExtMsg("Saved to FSRS-6 Collocation Deck!");
      await onRefresh();
    }
  };

  const handleDirectSave = async (useAiAudit: boolean) => {
    if (!directSource.trim() || !directAttempt.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/writing/back-translation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: directMode,
          register: directMode === "b_to_e" ? "BCS B→E" : "BCS E→B",
          title: `${directMode === "b_to_e" ? "B→E" : "E→B"} Practice (${data.todayLogical})`,
          sourceEnglish: directMode === "e_to_b" ? directSource : "",
          banglaDraft:
            directMode === "b_to_e" ? directSource : directAttempt,
          backTranslatedEnglish:
            directMode === "b_to_e" ? directAttempt : "",
          status: "stage4_audited",
          useAiAudit,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          aiEvaluation?: typeof directAiResult;
        };
        if (json.aiEvaluation) setDirectAiResult(json.aiEvaluation);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    await fetch(`/api/writing/back-translation/${id}`, { method: "DELETE" });
    if (activeId === id) setActiveId(null);
    await onRefresh();
  };

  const diffTokens =
    stage === "stage4_audited"
      ? computeWordDiff(sourceEnglish, backTranslatedEnglish)
      : [];

  return (
    <div className="space-y-6">
      {/* Sub-mode Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["back_translation", "4-Stage Back-Translation"],
            ["direct", "Direct B→E / E→B + Promito"],
            ["combining", "5-Min Sentence Combining"],
            ["guide", "6 Divergence Traps & Promito Rules"],
          ] as Array<[SubMode, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubMode(key)}
            className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              subMode === key
                ? "border-[#111111] bg-[#16A34A] text-white"
                : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Pending Delayed Blind Recall Queue */}
      {pendingBlind.length > 0 && subMode === "back_translation" && (
        <section className="border-2 border-[#111111] bg-[#FEF3C7] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#92400E]">
            <Clock className="w-4 h-4" />
            Ready for Stage 3 Blind B→E Recall ({pendingBlind.length} Queued)
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingBlind.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => loadExistingEntry(p)}
                className="border border-[#111111] bg-white px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#ECFDF3] cursor-pointer"
              >
                Resume: {p.title} ({p.logDate})
              </button>
            ))}
          </div>
        </section>
      )}

      {/* SUBMODE 1: 4-Stage Back-Translation */}
      {subMode === "back_translation" && (
        <section className="card-crisp bg-white p-4 sm:p-6 space-y-5">
          {/* Starter Passage Picker */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-[#52525B]">
                STARTER PASSAGES:
              </span>
              {STARTER_TRANSLATION_PASSAGES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => loadStarterPassage(idx)}
                  className={`px-2 py-1 text-[11px] font-bold border cursor-pointer ${
                    title === p.title
                      ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                      : "border-[#D4D4CE] bg-[#FBFBF8] text-[#52525B] hover:border-[#111111]"
                  }`}
                >
                  {p.register}
                </button>
              ))}
            </div>
          </div>

          {/* 4-Stage Progress Stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            {(
              [
                ["stage1_read", "1. Read & Map (3m)"],
                ["stage2_bn", "2. E→B Cholito (7m)"],
                ["stage3_waiting", "3. Blind B→E (9m)"],
                ["stage4_audited", "4. Contrastive Audit (6m)"],
              ] as Array<[BackTranslationStatus, string]>
            ).map(([st, lbl]) => (
              <button
                key={st}
                type="button"
                onClick={() => setStage(st)}
                className={`p-2 border text-left font-bold cursor-pointer ${
                  stage === st
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-[#FBFBF8] text-[#52525B]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Stage 1 & 2: Source English Visible */}
          {(stage === "stage1_read" || stage === "stage2_bn") && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Passage Title"
                  className="input-minimal text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={register}
                  onChange={(e) => setRegister(e.target.value)}
                  placeholder="Register"
                  className="input-minimal text-xs"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Authentic English Source (120–150w)</span>
                  <span className="font-mono text-[#52525B]">
                    {countWords(sourceEnglish)} words
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={sourceEnglish}
                  onChange={(e) => setSourceEnglish(e.target.value)}
                  className="input-minimal text-sm leading-relaxed"
                />
              </div>

              {stage === "stage1_read" ? (
                <button
                  type="button"
                  onClick={() => setStage("stage2_bn")}
                  className="btn-emerald-flat px-4 py-2 text-xs"
                >
                  Mapped Thesis &amp; Clause Joints → Start Stage 2 (E→B)
                </button>
              ) : (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span>Your Natural Cholito Bangla Draft</span>
                      <span className="font-mono text-[#52525B]">
                        {countWords(banglaDraft)} words
                      </span>
                    </div>
                    <textarea
                      rows={5}
                      value={banglaDraft}
                      onChange={(e) => setBanglaDraft(e.target.value)}
                      placeholder="ইংরেজি বাক্যের গঠন অনুকরণ না করে স্বাভাবিক চলিত বাংলায় অনুবাদ করুন..."
                      className="input-minimal text-sm font-bangla leading-relaxed"
                    />
                  </div>

                  {livePromitoWarnings.length > 0 && (
                    <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 space-y-1">
                      <div className="text-xs font-bold text-[#991B1B] flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Promito / গুরুচণ্ডালী Guardrail:
                      </div>
                      <ul className="list-disc pl-5 text-xs font-bangla text-[#991B1B]">
                        {livePromitoWarnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving || !banglaDraft.trim()}
                      onClick={() => void saveBackTranslation("stage3_waiting")}
                      className="btn-outline-ink px-4 py-2 text-xs"
                    >
                      Save &amp; Queue for Delayed Recall (15m / Next Morning)
                    </button>
                    <button
                      type="button"
                      disabled={saving || !banglaDraft.trim()}
                      onClick={() => setStage("stage3_waiting")}
                      className="btn-emerald-flat px-4 py-2 text-xs"
                    >
                      Hide Original &amp; Start Blind B→E Now
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Stage 3: Blind B->E (Source Strictly Hidden) */}
          {stage === "stage3_waiting" && (
            <div className="space-y-4">
              <div className="border-2 border-[#111111] bg-[#ECFDF3] p-3 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#14532D] flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4" />
                  BLIND RECALL MODE — Original English is hidden. Translate your
                  Bangla back into academic English.
                </span>
              </div>

              <div className="border border-[#D4D4CE] bg-[#FBFBF8] p-4">
                <div className="text-[11px] font-mono font-bold text-[#52525B] mb-1">
                  YOUR BANGLA DRAFT:
                </div>
                <p className="text-sm font-bangla leading-relaxed text-[#111111] whitespace-pre-wrap">
                  {banglaDraft}
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Your Blind English Back-Translation</span>
                  <span className="font-mono text-[#52525B]">
                    {countWords(backTranslatedEnglish)} words
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={backTranslatedEnglish}
                  onChange={(e) => setBackTranslatedEnglish(e.target.value)}
                  placeholder="Translate your Bangla paragraph back into formal academic English without peeking..."
                  className="input-minimal text-sm leading-relaxed"
                />
              </div>

              <button
                type="button"
                disabled={saving || !backTranslatedEnglish.trim()}
                onClick={() => void saveBackTranslation("stage4_audited")}
                className="btn-primary px-5 py-2 text-xs"
              >
                Reveal Original &amp; Run Contrastive Diff Audit
              </button>
            </div>
          )}

          {/* Stage 4: Side-by-Side Contrastive Diff + Collocation Extraction */}
          {stage === "stage4_audited" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4">
                  <div className="font-mono text-[11px] font-bold text-[#16A34A] mb-1.5">
                    AUTHENTIC ORIGINAL ({countWords(sourceEnglish)}w)
                  </div>
                  <p className="text-sm leading-relaxed text-[#111111]">
                    {sourceEnglish}
                  </p>
                </div>

                <div className="border-2 border-[#111111] bg-white p-4">
                  <div className="font-mono text-[11px] font-bold text-[#111111] mb-1.5">
                    YOUR BACK-TRANSLATION CONTRASTIVE DIFF
                  </div>
                  <p className="text-sm leading-relaxed flex flex-wrap gap-1">
                    {diffTokens.map((tok, i) =>
                      tok.type === "same" ? (
                        <span key={i}>{tok.word}</span>
                      ) : tok.type === "missing" ? (
                        <span
                          key={i}
                          className="bg-[#DCFCE7] text-[#14532D] px-1 underline decoration-[#16A34A]"
                          title="Original had this word"
                        >
                          +{tok.word}
                        </span>
                      ) : (
                        <span
                          key={i}
                          className="bg-[#FEE2E2] text-[#991B1B] px-1 line-through"
                          title="Your extra/different word"
                        >
                          {tok.word}
                        </span>
                      )
                    )}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Contrastive Audit Notes (Collocation &amp; Verb Upgrades)
                </label>
                <textarea
                  rows={2}
                  value={auditNotes}
                  onChange={(e) => setAuditNotes(e.target.value)}
                  placeholder="e.g. I wrote 'long problem' vs original 'protracted predicament'; 'made worse' vs 'compounded by'..."
                  className="input-minimal text-xs"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveBackTranslation("stage4_audited")}
                  className="mt-2 btn-outline-ink px-3 py-1 text-xs"
                >
                  Save Audit Notes
                </button>
              </div>

              {/* Inline 1-Click Extract Collocation to FSRS */}
              <div className="border-2 border-[#16A34A] bg-[#ECFDF3] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#14532D]">
                    Extract 3–5 Contrastive Pairs into FSRS-6 Deck
                  </span>
                  {extMsg && (
                    <span className="font-mono text-[11px] font-bold text-[#15803D]">
                      {extMsg}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={extBn}
                    onChange={(e) => setExtBn(e.target.value)}
                    placeholder="Bangla cue"
                    className="input-minimal text-xs font-bangla"
                  />
                  <input
                    type="text"
                    value={extEn}
                    onChange={(e) => setExtEn(e.target.value)}
                    placeholder="Original English collocation"
                    className="input-minimal text-xs"
                  />
                  <input
                    type="text"
                    value={extTrap}
                    onChange={(e) => setExtTrap(e.target.value)}
                    placeholder="Your literal trap (optional)"
                    className="input-minimal text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleExtractCollocation()}
                  className="btn-emerald-flat px-3 py-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Pair to FSRS-6 Deck
                </button>
              </div>
            </div>
          )}

          {/* Recent Back-Translation History */}
          {data.backTranslations.length > 0 && (
            <div className="pt-3 border-t border-[#E4E4DF] space-y-2">
              <div className="font-mono text-[11px] font-bold text-[#52525B]">
                RECENT TRANSLATION LOGS ({data.backTranslations.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.backTranslations.slice(0, 6).map((b) => (
                  <div
                    key={b.id}
                    className="border border-[#D4D4CE] bg-[#FBFBF8] p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => loadExistingEntry(b)}
                      className="text-left font-bold text-[#111111] hover:underline cursor-pointer truncate"
                    >
                      {b.title}{" "}
                      <span className="font-mono text-[10px] text-[#52525B]">
                        ({b.status} · {b.wordCount}w)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteEntry(b.id)}
                      className="text-[#52525B] hover:text-[#DC2626] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* SUBMODE 2: Direct B->E / E->B */}
      {subMode === "direct" && (
        <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex border-2 border-[#111111]">
              <button
                type="button"
                onClick={() => setDirectMode("b_to_e")}
                className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  directMode === "b_to_e"
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                Bangla → English (25m)
              </button>
              <button
                type="button"
                onClick={() => setDirectMode("e_to_b")}
                className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  directMode === "e_to_b"
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                English → Bangla (25m + 15m)
              </button>
            </div>
            <span className="font-mono text-xs text-[#52525B]">
              Attempt: {countWords(directAttempt)} words
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">
                {directMode === "b_to_e"
                  ? "Source Bangla Passage (Prothom Alo / Banglapedia / Past BCS)"
                  : "Source English Passage (Daily Star / Economist / Past BCS)"}
              </label>
              <textarea
                rows={7}
                value={directSource}
                onChange={(e) => setDirectSource(e.target.value)}
                className={`input-minimal text-sm ${
                  directMode === "b_to_e" ? "font-bangla" : ""
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {directMode === "b_to_e"
                  ? "Your English Translation (Use Break–Translate–Rearrange)"
                  : "Your Cholito Bangla Translation (Promito Checked Live)"}
              </label>
              <textarea
                rows={7}
                value={directAttempt}
                onChange={(e) => setDirectAttempt(e.target.value)}
                className={`input-minimal text-sm ${
                  directMode === "e_to_b" ? "font-bangla" : ""
                }`}
              />
            </div>
          </div>

          {directMode === "e_to_b" && livePromitoWarnings.length > 0 && (
            <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 text-xs font-bangla text-[#991B1B] space-y-1">
              {livePromitoWarnings.map((w, i) => (
                <div key={i}>• {w}</div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving || !directSource.trim() || !directAttempt.trim()}
              onClick={() => void handleDirectSave(false)}
              className="btn-outline-ink px-4 py-2 text-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              Save Translation
            </button>
            {data.freeAiConfigured && (
              <button
                type="button"
                disabled={
                  saving || !directSource.trim() || !directAttempt.trim()
                }
                onClick={() => void handleDirectSave(true)}
                className="btn-primary px-4 py-2 text-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Save &amp; Run Free AI Contrastive Audit
              </button>
            )}
          </div>

          {directAiResult && (
            <div className="border-2 border-[#111111] bg-[#ECFDF3] p-4 space-y-2 text-xs">
              <div className="font-extrabold text-[#14532D]">
                AI Examiner Score: {directAiResult.score}/25
              </div>
              {directAiResult.literalCalques.length > 0 && (
                <div>
                  <strong>Literal Calques:</strong>{" "}
                  {directAiResult.literalCalques.join(" · ")}
                </div>
              )}
              {directAiResult.suggestedCollocations.length > 0 && (
                <div>
                  <strong>Collocation Upgrades:</strong>{" "}
                  {directAiResult.suggestedCollocations.join(" · ")}
                </div>
              )}
              <div className="bg-white border border-[#16A34A] p-2.5">
                <strong>Model Version:</strong> {directAiResult.improvedVersion}
              </div>
              <div className="font-bangla text-[#15803D]">
                <strong>Tip:</strong> {directAiResult.promitoTip}
              </div>
            </div>
          )}
        </section>
      )}

      {/* SUBMODE 3: 5-Min Sentence Combining */}
      {subMode === "combining" && (
        <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#111111]">
              5-Minute Sentence Combining Drills (ES = +0.50, Graham &amp; Perin)
            </h3>
            <p className="text-xs text-[#52525B]">
              Merge 3 choppy simple sentences into one crisp relative,
              participial, or concessive sentence.
            </p>
          </div>
          <div className="space-y-4">
            {SENTENCE_COMBINING_DRILLS.map((d) => (
              <div
                key={d.id}
                className="border border-[#111111] bg-[#FBFBF8] p-4 space-y-2.5"
              >
                <span className="font-mono text-[10px] font-bold bg-[#FACC15] border border-[#111111] px-2 py-0.5">
                  TARGET: {d.technique}
                </span>
                <ul className="list-disc pl-5 text-xs text-[#111111] space-y-0.5">
                  {d.choppy.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
                <textarea
                  rows={2}
                  value={combiningAnswers[d.id] ?? ""}
                  onChange={(e) =>
                    setCombiningAnswers((prev) => ({
                      ...prev,
                      [d.id]: e.target.value,
                    }))
                  }
                  placeholder="Combine into one high-register BCS sentence..."
                  className="input-minimal text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setCombiningRevealed((prev) => ({
                      ...prev,
                      [d.id]: !prev[d.id],
                    }))
                  }
                  className="btn-outline-ink px-3 py-1 text-xs"
                >
                  {combiningRevealed[d.id] ? "Hide Model" : "Compare Model Frame"}
                </button>
                {combiningRevealed[d.id] && (
                  <div className="border border-[#16A34A] bg-[#ECFDF3] p-2.5 text-xs text-[#14532D]">
                    <strong>Model:</strong> {d.model}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SUBMODE 4: 6 Divergence Traps & Promito Guide */}
      {subMode === "guide" && (
        <section className="space-y-5">
          <div className="card-crisp bg-white p-4 sm:p-6 space-y-3">
            <h3 className="text-base font-extrabold text-[#111111] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#16A34A]" />
              Six Bengali–English Divergence Traps (Dash 2013 &amp; Vinay–Darbelnet)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SIX_DIVERGENCE_TRAPS.map((t) => (
                <div
                  key={t.id}
                  className="border border-[#111111] bg-[#FBFBF8] p-3.5 space-y-1.5 text-xs"
                >
                  <div className="font-extrabold text-[#111111]">
                    {t.id}. {t.title}
                  </div>
                  <div className="text-[#991B1B]">
                    <strong>Literal Trap:</strong> {t.trap}
                  </div>
                  <div className="text-[#15803D]">
                    <strong>Oblique Fix:</strong> {t.fix}
                  </div>
                  <div className="font-bangla bg-white border border-[#E4E4DF] p-2 text-[11px]">
                    {t.example}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-crisp bg-white p-4 sm:p-6 space-y-3">
            <h3 className="text-base font-extrabold text-[#111111]">
              5 Bangla Academy Promito Spelling Rules (Safeguarding 40 E→B Marks)
            </h3>
            <div className="space-y-2">
              {FIVE_PROMITO_RULES.map((r, i) => (
                <div
                  key={i}
                  className="border border-[#D4D4CE] bg-[#FBFBF8] p-3 text-xs font-bangla space-y-1"
                >
                  <div className="font-extrabold text-[#111111]">{r.rule}</div>
                  <div className="text-[#52525B]">{r.detail}</div>
                  <div className="flex flex-wrap gap-4 pt-1">
                    <span className="text-[#DC2626]">✗ {r.wrong}</span>
                    <span className="text-[#16A34A] font-bold">✓ {r.right}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
