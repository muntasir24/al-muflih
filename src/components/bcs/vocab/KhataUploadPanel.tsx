"use client";

import { useMemo, useRef, useState } from "react";
import {
  Plus,
  FileSpreadsheet,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Camera,
  X,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  isPipeFormattedBulk,
  parseBulkKhataText,
  parsePlainWordList,
} from "@/lib/bcs/khata-parser";
import { detectSynonymInterference } from "@/lib/bcs/pedagogy";
import {
  BCS_VOCAB_TAGS,
  type BcsPhaseSpec,
  type CorpusTier,
  type KhataNoteInput,
  type ReceptiveMode,
  type VocabNoteDTO,
  type VocabTier,
} from "@/lib/bcs/types";

interface KhataUploadPanelProps {
  phase: BcsPhaseSpec;
  todayAddedActive: number;
  todayAddedReceptive: number;
  todayAddedCards: number;
  existingNotes: VocabNoteDTO[];
  onSaved: () => Promise<void>;
}

const PLAIN_BULK_PLACEHOLDER = `Just type or paste your words (one per line or comma-separated) — Gemini auto-fills Bangla meaning, collocations, BD sentence & FSRS-6 cards!

mitigate
pervasive
reminiscence
comply with
smell a rat`;

async function compressImageToBase64(
  file: File
): Promise<{ base64: string; mimeType: "image/jpeg" | "image/png" | "image/webp" }> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not read image.");
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  const base64 = dataUrl.split(",")[1] ?? "";
  return { base64, mimeType: "image/jpeg" };
}

export function KhataUploadPanel({
  phase,
  todayAddedActive,
  todayAddedReceptive,
  todayAddedCards,
  existingNotes,
  onSaved,
}: KhataUploadPanelProps) {
  const [mode, setMode] = useState<"quick" | "bulk">("quick");
  const [showManualDetails, setShowManualDetails] = useState(false);

  // Quick Word Form State
  const [headword, setHeadword] = useState("");
  const [preferredTier, setPreferredTier] = useState<"auto" | VocabTier>("auto");
  const [banglaMeaning, setBanglaMeaning] = useState("");
  const [englishMeaning, setEnglishMeaning] = useState("");
  const [tier, setTier] = useState<VocabTier>("active");
  const [receptiveMode, setReceptiveMode] = useState<ReceptiveMode>("context");
  const [corpusTier, setCorpusTier] = useState<CorpusTier>("ngsl");
  const [partOfSpeech, setPartOfSpeech] = useState("v.");
  const [isUncountable, setIsUncountable] = useState(false);
  const [contextSentence, setContextSentence] = useState("");
  const [collocationsRaw, setCollocationsRaw] = useState("");
  const [collocationPromptBn, setCollocationPromptBn] = useState("");
  const [wfNoun, setWfNoun] = useState("");
  const [wfVerb, setWfVerb] = useState("");
  const [wfAdj, setWfAdj] = useState("");
  const [wfAdv, setWfAdv] = useState("");
  const [mentalSceneBd, setMentalSceneBd] = useState("");
  const [khataNote, setKhataNote] = useState("");
  const [anchorSynonym, setAnchorSynonym] = useState("");
  const [anchorAntonym, setAnchorAntonym] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>(["#NGSL"]);

  // Bulk Paste & AI Preview State
  const [bulkText, setBulkText] = useState("");
  const [aiPreviewItems, setAiPreviewItems] = useState<KhataNoteInput[] | null>(
    null
  );
  const [aiSkippedDupes, setAiSkippedDupes] = useState<string[]>([]);
  const [aiModelLabel, setAiModelLabel] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    detail?: string;
    warnings?: string[];
  } | null>(null);

  const existingUnstable = useMemo(
    () =>
      existingNotes.map((n) => ({
        headword: n.headword,
        banglaMeaning: n.banglaMeaning,
        anchorSynonym: n.anchorSynonym,
        minStability: n.minStability,
      })),
    [existingNotes]
  );

  const liveQuickWarnings = useMemo(() => {
    if (!headword.trim() || !banglaMeaning.trim()) return [];
    return detectSynonymInterference(
      [{ headword, banglaMeaning, anchorSynonym }],
      existingUnstable
    );
  }, [headword, banglaMeaning, anchorSynonym, existingUnstable]);

  const isManualPipe = useMemo(
    () => isPipeFormattedBulk(bulkText),
    [bulkText]
  );
  const plainWords = useMemo(
    () => (isManualPipe ? [] : parsePlainWordList(bulkText)),
    [bulkText, isManualPipe]
  );
  const pipeParsed = useMemo(
    () =>
      isManualPipe
        ? parseBulkKhataText(bulkText)
        : { items: [], warnings: [] },
    [bulkText, isManualPipe]
  );

  const effectivePreviewItems = useMemo(
    () => aiPreviewItems ?? (isManualPipe ? pipeParsed.items : []),
    [aiPreviewItems, isManualPipe, pipeParsed.items]
  );
  const effectiveWarnings = useMemo(() => {
    if (effectivePreviewItems.length === 0) return [];
    return detectSynonymInterference(effectivePreviewItems, existingUnstable);
  }, [effectivePreviewItems, existingUnstable]);

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function resetQuickFields() {
    setHeadword("");
    setPreferredTier("auto");
    setBanglaMeaning("");
    setEnglishMeaning("");
    setContextSentence("");
    setCollocationsRaw("");
    setCollocationPromptBn("");
    setWfNoun("");
    setWfVerb("");
    setWfAdj("");
    setWfAdv("");
    setMentalSceneBd("");
    setKhataNote("");
    setAnchorSynonym("");
    setAnchorAntonym("");
    setIsUncountable(false);
  }

  function applyEnrichedToQuickForm(note: KhataNoteInput) {
    setHeadword(note.headword);
    setBanglaMeaning(note.banglaMeaning);
    setEnglishMeaning(note.englishMeaning ?? "");
    setTier(note.tier);
    setReceptiveMode(note.receptiveMode);
    setCorpusTier(note.corpusTier);
    setPartOfSpeech(note.partOfSpeech);
    setIsUncountable(note.isUncountable);
    setContextSentence(note.contextSentence);
    setCollocationsRaw(note.collocations.join(", "));
    setCollocationPromptBn(note.collocationPromptBn ?? "");
    setWfNoun(note.wordFamily?.noun ?? "");
    setWfVerb(note.wordFamily?.verb ?? "");
    setWfAdj(note.wordFamily?.adj ?? "");
    setWfAdv(note.wordFamily?.adv ?? "");
    setMentalSceneBd(note.mentalSceneBd ?? "");
    setKhataNote(note.khataNote ?? "");
    setAnchorSynonym(note.anchorSynonym ?? "");
    setAnchorAntonym(note.anchorAntonym ?? "");
    setSelectedTags(note.tags.length > 0 ? note.tags : ["#NGSL"]);
    setShowManualDetails(true);
  }

  async function handleQuickGemini(autoSave: boolean) {
    const cleaned = headword.trim();
    if (!cleaned || generating || submitting) return;
    setGenerating(true);
    setFeedback(null);

    try {
      const enrichRes = await fetch("/api/bcs/vocab/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          words: [{ word: cleaned, preferredTier }],
        }),
      });
      const enrichData = (await enrichRes.json().catch(() => ({}))) as {
        error?: string;
        items?: KhataNoteInput[];
        interferenceWarnings?: string[];
        modelUsed?: string;
      };
      if (!enrichRes.ok || !enrichData.items?.[0]) {
        throw new Error(enrichData.error ?? "Gemini could not generate this word.");
      }

      const generated = enrichData.items[0];
      if (!autoSave) {
        applyEnrichedToQuickForm(generated);
        setFeedback({
          ok: true,
          message: `Gemini filled "${generated.headword}" (${generated.banglaMeaning}). Review below & click Save!`,
          warnings: enrichData.interferenceWarnings,
        });
        return;
      }

      setSubmitting(true);
      const saveRes = await fetch("/api/bcs/vocab/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(generated),
      });
      const saveData = (await saveRes.json().catch(() => ({}))) as {
        error?: string;
        cardsCreated?: number;
        interferenceWarnings?: string[];
      };
      if (!saveRes.ok) {
        throw new Error(saveData.error ?? "Could not save generated word.");
      }

      setFeedback({
        ok: true,
        message: `Saved "${generated.headword}" (${generated.banglaMeaning}) · +${
          saveData.cardsCreated ?? 1
        } FSRS-6 ${saveData.cardsCreated === 2 ? "cards" : "card"}!`,
        detail: `${generated.contextSentence}${
          generated.collocations.length
            ? ` · Collocations: ${generated.collocations.join(", ")}`
            : ""
        }`,
        warnings: saveData.interferenceWarnings,
      });
      resetQuickFields();
      setShowManualDetails(false);
      await onSaved();
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Gemini request failed.",
      });
    } finally {
      setGenerating(false);
      setSubmitting(false);
    }
  }

  async function handleQuickManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!headword.trim() || !banglaMeaning.trim() || submitting) return;
    setSubmitting(true);
    setFeedback(null);

    const collocations = collocationsRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const fallbackSentence = collocations[0]
      ? `We must ${collocations[0]} effectively.`
      : `I noted ${headword.trim()} in my Khata today.`;

    try {
      const res = await fetch("/api/bcs/vocab/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headword: headword.trim(),
          tier,
          receptiveMode: tier === "receptive" ? receptiveMode : "context",
          corpusTier,
          partOfSpeech,
          isUncountable,
          banglaMeaning: banglaMeaning.trim(),
          englishMeaning: englishMeaning.trim() || undefined,
          contextSentence: contextSentence.trim() || fallbackSentence,
          collocations,
          collocationPromptBn: collocationPromptBn.trim() || undefined,
          wordFamily: {
            noun: wfNoun.trim() || undefined,
            verb: wfVerb.trim() || undefined,
            adj: wfAdj.trim() || undefined,
            adv: wfAdv.trim() || undefined,
          },
          mentalSceneBd: mentalSceneBd.trim() || undefined,
          khataNote: khataNote.trim() || undefined,
          anchorSynonym: anchorSynonym.trim() || undefined,
          anchorAntonym: anchorAntonym.trim() || undefined,
          tags: selectedTags,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        cardsCreated?: number;
        interferenceWarnings?: string[];
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save Khata word.");
      }

      setFeedback({
        ok: true,
        message: `Saved "${headword.trim()}" (+${data.cardsCreated ?? 1} FSRS-6 ${
          data.cardsCreated === 2 ? "cards" : "card"
        })!`,
        warnings: data.interferenceWarnings,
      });
      resetQuickFields();
      await onSaved();
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Could not save word.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBulkGenerateWithGemini() {
    if (plainWords.length === 0 || generating) return;
    setGenerating(true);
    setFeedback(null);
    setAiSkippedDupes([]);

    try {
      const res = await fetch("/api/bcs/vocab/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          words: plainWords.map((w) => ({ word: w, preferredTier: "auto" })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        items?: KhataNoteInput[];
        skippedDuplicates?: string[];
        interferenceWarnings?: string[];
        modelUsed?: string;
      };
      if (!res.ok || !data.items) {
        throw new Error(data.error ?? "Gemini bulk generation failed.");
      }
      setAiPreviewItems(data.items);
      setAiSkippedDupes(data.skippedDuplicates ?? []);
      setAiModelLabel(data.modelUsed ?? "gemini-2.5-flash");
      if (data.interferenceWarnings?.length) {
        setFeedback({
          ok: true,
          message: `Generated ${data.items.length} words! Check the synonym notice below before importing.`,
          warnings: data.interferenceWarnings,
        });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Gemini generation failed.",
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleKhataFilePicked(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFeedback(null);

    if (
      file.type === "text/plain" ||
      file.name.endsWith(".txt") ||
      file.name.endsWith(".csv")
    ) {
      const txt = await file.text();
      setBulkText(txt);
      setAiPreviewItems(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setFeedback({
        ok: false,
        message: "Please select a JPG/PNG/WebP Khata photo or a .txt/.csv file.",
      });
      return;
    }

    setGenerating(true);
    try {
      const { base64, mimeType } = await compressImageToBase64(file);
      const res = await fetch("/api/bcs/vocab/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        items?: KhataNoteInput[];
        skippedDuplicates?: string[];
        interferenceWarnings?: string[];
        modelUsed?: string;
      };
      if (!res.ok || !data.items) {
        throw new Error(
          data.error ?? "Could not extract words from that Khata photo."
        );
      }
      setAiPreviewItems(data.items);
      setAiSkippedDupes(data.skippedDuplicates ?? []);
      setAiModelLabel(data.modelUsed ?? "gemini-2.5-flash");
      setFeedback({
        ok: true,
        message: `Extracted & enriched ${data.items.length} words from your Khata photo! Review below and click Import.`,
        warnings: data.interferenceWarnings,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Could not read Khata photo.",
      });
    } finally {
      setGenerating(false);
    }
  }

  function updatePreviewItemMode(idx: number, val: string) {
    if (!aiPreviewItems) return;
    setAiPreviewItems((prev) =>
      (prev ?? []).map((it, i) => {
        if (i !== idx) return it;
        if (val === "active") {
          return { ...it, tier: "active", receptiveMode: "context" };
        }
        return {
          ...it,
          tier: "receptive",
          receptiveMode: val as ReceptiveMode,
        };
      })
    );
  }

  function removePreviewItem(idx: number) {
    if (!aiPreviewItems) return;
    setAiPreviewItems((prev) => (prev ?? []).filter((_, i) => i !== idx));
  }

  async function handleBulkImport() {
    if (effectivePreviewItems.length === 0 || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/bcs/vocab/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: effectivePreviewItems }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        createdCount?: number;
        cardsCreated?: number;
        skippedDuplicates?: number;
        interferenceWarnings?: string[];
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Bulk import failed.");
      }
      setFeedback({
        ok: true,
        message: `Imported ${data.createdCount ?? 0} Khata words (+${
          data.cardsCreated ?? 0
        } FSRS-6 cards)${
          data.skippedDuplicates
            ? `, skipped ${data.skippedDuplicates} duplicates`
            : ""
        }.`,
        warnings: data.interferenceWarnings,
      });
      setBulkText("");
      setAiPreviewItems(null);
      setAiSkippedDupes([]);
      await onSaved();
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Bulk import failed.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const lookupWord = headword.trim() || "mitigate";

  return (
    <section className="card-crisp bg-white overflow-hidden">
      {/* Header + Daily Phase Intake Meter */}
      <div className="bg-[#FBFBF8] border-b-2 border-[#111111] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#16A34A]">
            STRAND 1B • NOTE KHATA UPLOAD (1-CLICK GEMINI AI)
          </span>
          <h3 className="text-base font-extrabold text-[#111111]">
            Add Today&apos;s Note Khata Words
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-bold">
          <span className="px-2.5 py-1 bg-white border border-[#111111]">
            Active: {todayAddedActive}/{phase.dailyActiveWords}
          </span>
          <span className="px-2.5 py-1 bg-white border border-[#111111]">
            Exam MCQ: {todayAddedReceptive}/{phase.dailyReceptiveWords}
          </span>
          <span
            className={`px-2.5 py-1 border border-[#111111] ${
              todayAddedCards >= phase.dailyNewCards
                ? "bg-[#ECFDF3] text-[#15803D]"
                : "bg-[#FFFDF0] text-[#111111]"
            }`}
          >
            Cards: {todayAddedCards}/{phase.dailyNewCards}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Mode Switch + Lookup Links */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex border-2 border-[#111111] text-xs font-mono font-bold">
            <button
              type="button"
              onClick={() => setMode("quick")}
              className={`px-3.5 py-1.5 cursor-pointer inline-flex items-center gap-1.5 ${
                mode === "quick"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>Quick Word (AI)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("bulk")}
              className={`px-3.5 py-1.5 cursor-pointer inline-flex items-center gap-1.5 ${
                mode === "bulk"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Bulk Words / Khata Photo</span>
            </button>
          </div>

          {/* 1-Click Free Dictionary & Collocation Lookup Bar */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
            <span className="text-[#52525B]">Lookup:</span>
            <a
              href={`https://dictionary.cambridge.org/dictionary/english-bengali/${encodeURIComponent(
                lookupWord
              )}`}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-0.5 border border-[#E4E4DF] hover:border-[#111111] inline-flex items-center gap-1"
            >
              Cambridge BN <ExternalLink className="w-2.5 h-2.5" />
            </a>
            <a
              href={`https://ozdic.com/collocation/${encodeURIComponent(
                lookupWord
              )}`}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-0.5 border border-[#E4E4DF] hover:border-[#111111] inline-flex items-center gap-1"
            >
              OZDIC <ExternalLink className="w-2.5 h-2.5" />
            </a>
            <a
              href={`https://youglish.com/pronounce/${encodeURIComponent(
                lookupWord
              )}/english`}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-0.5 border border-[#E4E4DF] hover:border-[#111111] inline-flex items-center gap-1"
            >
              YouGlish <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>

        {mode === "quick" ? (
          <div className="space-y-4">
            {/* Effortless 1-Field Gemini Auto-Generate Bar */}
            <div className="p-3.5 bg-[#ECFDF3]/55 border-2 border-[#16A34A] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-mono font-bold uppercase text-[#15803D] mb-1">
                    Type Word, Idiom, or Preposition *
                  </label>
                  <input
                    value={headword}
                    onChange={(e) => setHeadword(e.target.value)}
                    placeholder="e.g. mitigate, reminiscence, comply with"
                    className="input-minimal font-bold text-sm"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                    Card Tier
                  </label>
                  <select
                    value={preferredTier}
                    onChange={(e) =>
                      setPreferredTier(e.target.value as "auto" | VocabTier)
                    }
                    className="input-minimal text-xs font-mono"
                  >
                    <option value="auto">Auto (Gemini Picks)</option>
                    <option value="active">Tier A: Active (2 Cards)</option>
                    <option value="receptive">Tier B: Exam MCQ (1 Card)</option>
                  </select>
                </div>

                <div className="sm:col-span-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!headword.trim() || generating || submitting}
                    onClick={() => void handleQuickGemini(true)}
                    className="btn-primary px-4 py-2.5 text-xs flex-1 disabled:opacity-50"
                  >
                    {generating ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {generating ? "Generating..." : "AI Generate & Save"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!headword.trim() || generating || submitting}
                    onClick={() => void handleQuickGemini(false)}
                    className="btn-secondary px-3 py-2.5 text-xs disabled:opacity-50"
                    title="Auto-fill form fields so you can edit before saving"
                  >
                    Auto-Fill
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#52525B]">
                Just type the word — Gemini generates Bangla meaning,
                collocations, Bangladesh context sentence, word family &amp;
                FSRS-6 cards automatically.
              </p>
            </div>

            {/* Toggle Manual / Review Details */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowManualDetails((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#52525B] hover:text-[#111111] cursor-pointer"
              >
                {showManualDetails ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                <span>
                  {showManualDetails
                    ? "Hide Manual / Review Fields"
                    : "+ Or Enter / Edit Meaning & Details Manually"}
                </span>
              </button>
            </div>

            {showManualDetails && (
              <form
                onSubmit={handleQuickManualSubmit}
                className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                      Bangla Core Meaning *
                    </label>
                    <input
                      value={banglaMeaning}
                      onChange={(e) => setBanglaMeaning(e.target.value)}
                      required
                      placeholder="e.g. প্রশমিত করা"
                      className="input-minimal font-bangla text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                      POS
                    </label>
                    <select
                      value={partOfSpeech}
                      onChange={(e) => setPartOfSpeech(e.target.value)}
                      className="input-minimal text-xs font-mono"
                    >
                      <option value="v.">v. (Verb)</option>
                      <option value="n.">n. (Noun)</option>
                      <option value="adj.">adj. (Adj)</option>
                      <option value="adv.">adv. (Adv)</option>
                      <option value="phr.v.">phr.v.</option>
                      <option value="idiom">idiom</option>
                    </select>
                  </div>

                  <div className="sm:col-span-4 flex items-end pb-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-mono cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isUncountable}
                        onChange={(e) => setIsUncountable(e.target.checked)}
                        className="w-4 h-4 accent-[#16A34A]"
                      />
                      <span>[U] Uncountable Noun</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-2.5 bg-white border border-[#E4E4DF] space-y-2">
                    <div className="text-[10px] font-mono uppercase text-[#52525B]">
                      Card Tier
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTier("active")}
                        className={`py-1.5 px-2 text-xs font-bold border cursor-pointer ${
                          tier === "active"
                            ? "bg-[#16A34A] text-white border-[#111111]"
                            : "bg-white text-[#111111] border-[#E4E4DF]"
                        }`}
                      >
                        Tier A: Active (2c)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTier("receptive")}
                        className={`py-1.5 px-2 text-xs font-bold border cursor-pointer ${
                          tier === "receptive"
                            ? "bg-[#111111] text-white border-[#111111]"
                            : "bg-white text-[#111111] border-[#E4E4DF]"
                        }`}
                      >
                        Tier B: Exam MCQ (1c)
                      </button>
                    </div>

                    {tier === "receptive" && (
                      <select
                        value={receptiveMode}
                        onChange={(e) =>
                          setReceptiveMode(e.target.value as ReceptiveMode)
                        }
                        className="input-minimal text-xs font-mono py-1"
                      >
                        <option value="context">
                          Context Recognition (Synonyms / Idioms)
                        </option>
                        <option value="spelling_type">
                          Spelling Trap (Type-in-the-Answer)
                        </option>
                        <option value="preposition_cloze">
                          Appropriate Preposition Cloze
                        </option>
                      </select>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                        Collocations (comma-separated)
                      </label>
                      <input
                        value={collocationsRaw}
                        onChange={(e) => setCollocationsRaw(e.target.value)}
                        placeholder="e.g. mitigate risks, mitigate the impact of"
                        className="input-minimal text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                        Context Sentence (BD / Editorial) *
                      </label>
                      <input
                        value={contextSentence}
                        onChange={(e) => setContextSentence(e.target.value)}
                        required
                        placeholder="e.g. Strict audits help mitigate default risks in banks."
                        className="input-minimal text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    value={wfNoun}
                    onChange={(e) => setWfNoun(e.target.value)}
                    placeholder="Noun (mitigation)"
                    className="input-minimal text-xs py-1.5"
                  />
                  <input
                    value={wfVerb}
                    onChange={(e) => setWfVerb(e.target.value)}
                    placeholder="Verb (mitigate)"
                    className="input-minimal text-xs py-1.5"
                  />
                  <input
                    value={wfAdj}
                    onChange={(e) => setWfAdj(e.target.value)}
                    placeholder="Adj (mitigating)"
                    className="input-minimal text-xs py-1.5"
                  />
                  <input
                    value={wfAdv}
                    onChange={(e) => setWfAdv(e.target.value)}
                    placeholder="Adv (if any)"
                    className="input-minimal text-xs py-1.5"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={mentalSceneBd}
                    onChange={(e) => setMentalSceneBd(e.target.value)}
                    placeholder="BD Mental Scene (e.g. Dhaka WASA water pumps)"
                    className="input-minimal text-xs"
                  />
                  <input
                    value={khataNote}
                    onChange={(e) => setKhataNote(e.target.value)}
                    placeholder="Khata Note / Root cue / Preposition tip"
                    className="input-minimal text-xs"
                  />
                  <input
                    value={englishMeaning}
                    onChange={(e) => setEnglishMeaning(e.target.value)}
                    placeholder="Short English gloss (optional)"
                    className="input-minimal text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={anchorSynonym}
                      onChange={(e) => setAnchorSynonym(e.target.value)}
                      placeholder="Syn Anchor (14d lock)"
                      className="input-minimal text-xs"
                    />
                    <input
                      value={anchorAntonym}
                      onChange={(e) => setAnchorAntonym(e.target.value)}
                      placeholder="Antonym"
                      className="input-minimal text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={corpusTier}
                    onChange={(e) =>
                      setCorpusTier(e.target.value as CorpusTier)
                    }
                    className="input-minimal text-xs font-mono py-1 w-auto"
                  >
                    <option value="ngsl">Tier 1: NGSL Core</option>
                    <option value="awl_nawl">Tier 2: AWL / NAWL</option>
                    <option value="editorial_idiom">
                      Tier 3: Daily Star / Idiom
                    </option>
                    <option value="bcs_pyq">Tier 4: BCS PYQ</option>
                  </select>

                  {BCS_VOCAB_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2 py-1 text-[10px] font-mono font-bold border cursor-pointer ${
                          active
                            ? "bg-[#111111] text-white border-[#111111]"
                            : "bg-white text-[#52525B] border-[#E4E4DF]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                {liveQuickWarnings.length > 0 && (
                  <div className="p-3 bg-[#FEF9C3] border border-[#111111] text-xs space-y-1">
                    {liveQuickWarnings.map((w, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#CA8A04] shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary px-6 py-2.5 text-xs sm:text-sm"
                  >
                    {submitting ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>
                      {submitting
                        ? "Saving to Vault..."
                        : `Save to Khata Vault (+${
                            tier === "active" ? 2 : 1
                          } FSRS-6 ${tier === "active" ? "Cards" : "Card"})`}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#52525B]">
                Write or paste plain words (one per line or comma-separated)
                and let Gemini build everything — or upload a{" "}
                <strong>Note Khata photo</strong>!
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.txt,.csv"
                onChange={(e) => void handleKhataFilePicked(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={generating}
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Camera className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Upload Khata Photo / .txt</span>
              </button>
            </div>

            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                setAiPreviewItems(null);
                setAiSkippedDupes([]);
              }}
              placeholder={PLAIN_BULK_PLACEHOLDER}
              className="input-minimal font-mono text-xs leading-relaxed"
            />

            {!isManualPipe && plainWords.length > 0 && !aiPreviewItems && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleBulkGenerateWithGemini()}
                  className="btn-primary px-5 py-2 text-xs sm:text-sm"
                >
                  {generating ? (
                    <AlMuflihSpinner size="xs" invert />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {generating
                      ? "Gemini Generating Meanings & Cards..."
                      : `Generate All with Gemini (${plainWords.length} ${
                          plainWords.length === 1 ? "word" : "words"
                        })`}
                  </span>
                </button>
                <span className="text-[11px] font-mono text-[#52525B]">
                  Batch up to 20 words in 1 free Gemini call
                </span>
              </div>
            )}

            {isManualPipe && pipeParsed.warnings.length > 0 && (
              <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626] text-xs text-[#B91C1C] space-y-0.5">
                {pipeParsed.warnings.map((w, i) => (
                  <div key={i}>{w}</div>
                ))}
              </div>
            )}

            {aiSkippedDupes.length > 0 && (
              <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF] text-xs text-[#52525B]">
                Skipped already-saved words:{" "}
                <strong className="text-[#111111]">
                  {aiSkippedDupes.join(", ")}
                </strong>
              </div>
            )}

            {effectiveWarnings.length > 0 && (
              <div className="p-2.5 bg-[#FEF9C3] border border-[#111111] text-xs space-y-1">
                {effectiveWarnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#CA8A04] shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {effectivePreviewItems.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#52525B]">
                  <span>
                    READY TO IMPORT: {effectivePreviewItems.length} WORDS
                    {aiModelLabel ? ` · Generated by ${aiModelLabel}` : ""}
                  </span>
                  {aiPreviewItems && (
                    <button
                      type="button"
                      onClick={() => setAiPreviewItems(null)}
                      className="text-[#DC2626] hover:underline cursor-pointer"
                    >
                      Clear Preview
                    </button>
                  )}
                </div>

                <div className="border-2 border-[#111111] overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FBFBF8] border-b-2 border-[#111111] font-mono text-[10px] uppercase">
                      <tr>
                        <th className="p-2.5">Word</th>
                        <th className="p-2.5">Bangla &amp; Collocations</th>
                        <th className="p-2.5">Tier / Mode</th>
                        <th className="p-2.5">Context Sentence &amp; Note</th>
                        <th className="p-2.5 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E4DF]">
                      {effectivePreviewItems.map((it, idx) => (
                        <tr key={`${it.headword}-${idx}`} className="align-top">
                          <td className="p-2.5">
                            <div className="font-extrabold text-[#111111]">
                              {it.headword}
                            </div>
                            <div className="text-[10px] font-mono text-[#52525B]">
                              {it.partOfSpeech}
                              {it.isUncountable ? " [U]" : ""}
                            </div>
                          </td>
                          <td className="p-2.5">
                            <div className="font-bangla font-bold text-[#15803D]">
                              {it.banglaMeaning}
                            </div>
                            {it.collocations.length > 0 && (
                              <div className="text-[10px] font-mono text-[#52525B] mt-0.5">
                                {it.collocations.join(" · ")}
                              </div>
                            )}
                            {(it.anchorSynonym || it.anchorAntonym) && (
                              <div className="text-[10px] font-mono text-[#111111] mt-0.5">
                                {it.anchorSynonym ? `Syn: ${it.anchorSynonym}` : ""}
                                {it.anchorSynonym && it.anchorAntonym ? " · " : ""}
                                {it.anchorAntonym ? `Ant: ${it.anchorAntonym}` : ""}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5">
                            {aiPreviewItems ? (
                              <select
                                value={
                                  it.tier === "active"
                                    ? "active"
                                    : it.receptiveMode
                                }
                                onChange={(e) =>
                                  updatePreviewItemMode(idx, e.target.value)
                                }
                                className="input-minimal text-[11px] font-mono py-1 px-1.5"
                              >
                                <option value="active">Active (2c)</option>
                                <option value="context">Exam MCQ (1c)</option>
                                <option value="spelling_type">
                                  Spelling Type-In
                                </option>
                                <option value="preposition_cloze">
                                  Prep Cloze
                                </option>
                              </select>
                            ) : (
                              <span className="font-mono text-[11px]">
                                {it.tier === "active"
                                  ? "Active (2c)"
                                  : it.receptiveMode}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5">
                            <div className="text-[#111111]">
                              {it.contextSentence}
                            </div>
                            {(it.mentalSceneBd || it.khataNote) && (
                              <div className="text-[10px] text-[#52525B] mt-0.5">
                                {it.mentalSceneBd
                                  ? `Scene: ${it.mentalSceneBd}`
                                  : ""}
                                {it.khataNote ? ` · ${it.khataNote}` : ""}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5">
                            {aiPreviewItems && (
                              <button
                                type="button"
                                onClick={() => removePreviewItem(idx)}
                                className="p-1 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                                title="Remove row"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleBulkImport()}
                  className="btn-primary px-6 py-2.5 text-xs sm:text-sm disabled:opacity-50"
                >
                  {submitting ? (
                    <AlMuflihSpinner size="xs" invert />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    Import {effectivePreviewItems.length} Enriched Khata Words
                    into FSRS-6
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {feedback && (
          <div
            className={`p-3 border text-xs space-y-1 ${
              feedback.ok
                ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
            }`}
          >
            <div className="font-bold flex items-center gap-2">
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            {feedback.detail && (
              <div className="text-[#111111] pl-6">{feedback.detail}</div>
            )}
            {feedback.warnings &&
              feedback.warnings.map((w, i) => (
                <div key={i} className="text-[#92400E] pl-6">
                  ⚠ {w}
                </div>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}
