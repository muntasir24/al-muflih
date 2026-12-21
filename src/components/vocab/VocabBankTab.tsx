"use client";

import { useMemo, useRef, useState } from "react";
import {
  Camera,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type { EnrichedVocabDraft } from "@/lib/vocab/gemini-vocab";
import type { VocabCardDTO, VocabCategory } from "@/lib/vocab/types";

interface VocabBankTabProps {
  cards: VocabCardDTO[];
  pendingAiCount: number;
  freeAiConfigured: boolean;
  onRefresh: () => Promise<void>;
}

async function fileToBase64(file: File): Promise<{ mimeType: string; base64Data: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve({
        mimeType: file.type || "image/jpeg",
        base64Data: comma >= 0 ? result.slice(comma + 1) : result,
      });
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export function VocabBankTab({
  cards,
  pendingAiCount,
  freeAiConfigured,
  onRefresh,
}: VocabBankTabProps) {
  // Single quick add
  const [singleTerm, setSingleTerm] = useState("");
  const [singleMeaning, setSingleMeaning] = useState("");
  const [singleCategory, setSingleCategory] = useState<VocabCategory>("word");
  const [addingSingle, setAddingSingle] = useState(false);

  // Bulk paste
  const [bulkText, setBulkText] = useState("");
  const [bulkCategory, setBulkCategory] = useState<VocabCategory>("word");
  const [addingBulk, setAddingBulk] = useState(false);
  const [enriching, setEnriching] = useState(false);

  // Book page OCR
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [scanningOcr, setScanningOcr] = useState(false);
  const [ocrDrafts, setOcrDrafts] = useState<EnrichedVocabDraft[]>([]);
  const [savingOcr, setSavingOcr] = useState(false);

  // Bank filter
  const [filterCat, setFilterCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (filterCat === "uploads" && c.sourcePriority !== 1) return false;
      if (filterCat === "mature" && c.fsrsStability < 7) return false;
      if (filterCat === "weapons" && c.productiveUsesCount < 2) return false;
      if (filterCat === "leech" && c.fsrsLapses < 3) return false;
      if (filterCat === "tier1" && c.tier !== 1) return false;
      if (filterCat === "tier2" && c.tier !== 2) return false;
      if (
        filterCat !== "all" &&
        filterCat !== "uploads" &&
        filterCat !== "mature" &&
        filterCat !== "weapons" &&
        filterCat !== "leech" &&
        filterCat !== "tier1" &&
        filterCat !== "tier2" &&
        c.category !== filterCat
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.term.toLowerCase().includes(q) ||
        c.meaningBn.toLowerCase().includes(q) ||
        (c.examTag ?? "").toLowerCase().includes(q)
      );
    });
  }, [cards, filterCat, search]);

  const handleSingleAdd = async (useAi: boolean) => {
    if (!singleTerm.trim() || addingSingle) return;
    setAddingSingle(true);
    setNotice(null);
    try {
      const res = await fetch("/api/vocab/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          term: singleTerm,
          meaningBn: singleMeaning,
          category: singleCategory,
          useAi,
        }),
      });
      const data = (await res.json()) as {
        inserted?: number;
        duplicate?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setNotice(data.error ?? "Failed to add word.");
        return;
      }
      if (data.duplicate) {
        setNotice(`"${singleTerm}" is already in your deck.`);
      } else {
        setNotice(`Added "${singleTerm}" to Priority-1 Anti-Interference Queue.`);
        setSingleTerm("");
        setSingleMeaning("");
        await onRefresh();
      }
    } finally {
      setAddingSingle(false);
    }
  };

  const handleBulkImport = async () => {
    if (!bulkText.trim() || addingBulk) return;
    setAddingBulk(true);
    setNotice(null);
    try {
      const res = await fetch("/api/vocab/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "bulk",
          rawText: bulkText,
          category: bulkCategory,
        }),
      });
      const data = (await res.json()) as {
        inserted?: number;
        skipped?: number;
        error?: string;
      };
      if (!res.ok) {
        setNotice(data.error ?? "Bulk import failed.");
        return;
      }
      setNotice(
        `Queued ${data.inserted ?? 0} new items (${data.skipped ?? 0} duplicates skipped) in Priority-1 Drip Buffer.`
      );
      setBulkText("");
      await onRefresh();
    } finally {
      setAddingBulk(false);
    }
  };

  const handleEnrichPending = async () => {
    if (enriching) return;
    setEnriching(true);
    setNotice(null);
    try {
      const res = await fetch("/api/vocab/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "pending" }),
      });
      const data = (await res.json()) as {
        enriched?: number;
        remaining?: number;
        error?: string;
      };
      if (!res.ok) {
        setNotice(data.error ?? "Enrichment failed.");
        return;
      }
      setNotice(
        `Enriched ${data.enriched ?? 0} cards with Free Gemini AI (${data.remaining ?? 0} pending remaining).`
      );
      await onRefresh();
    } finally {
      setEnriching(false);
    }
  };

  const handleScanBookPages = async (files: FileList | null) => {
    if (!files || files.length === 0 || scanningOcr) return;
    setScanningOcr(true);
    setNotice(null);
    try {
      const images = await Promise.all(
        Array.from(files).slice(0, 3).map(fileToBase64)
      );
      const res = await fetch("/api/vocab/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "ocr", images }),
      });
      const data = (await res.json()) as {
        drafts?: EnrichedVocabDraft[];
        error?: string;
      };
      if (!res.ok) {
        setNotice(data.error ?? "Book page scan failed.");
        return;
      }
      setOcrDrafts(data.drafts ?? []);
      setNotice(`Extracted ${(data.drafts ?? []).length} vocab items from page photo(s). Review & save below.`);
    } finally {
      setScanningOcr(false);
    }
  };

  return (
    <div className="space-y-5">
      {notice && (
        <div className="border-2 border-[#16A34A] bg-[#ECFDF3] px-4 py-2.5 text-xs font-bold text-[#14532D] flex justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Upload / Scan Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Single Quick-Add + Digest Page Scanner */}
        <section className="card-crisp bg-white p-4 space-y-4">
          <div className="font-mono text-xs font-bold uppercase text-[#111111]">
            1. Quick-Add Single Word / Idiom / Preposition
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={singleTerm}
              onChange={(e) => setSingleTerm(e.target.value)}
              placeholder="Term (e.g. abide by)"
              className="input-minimal sm:col-span-2"
            />
            <select
              value={singleCategory}
              onChange={(e) => setSingleCategory(e.target.value as VocabCategory)}
              className="input-minimal font-mono text-xs"
            >
              <option value="word">Word</option>
              <option value="preposition">Preposition</option>
              <option value="idiom">Idiom</option>
              <option value="spelling">Spelling</option>
              <option value="group_verb">Group Verb</option>
              <option value="one_word">One-Word</option>
              <option value="analogy">Analogy (Bank)</option>
            </select>
          </div>
          <input
            type="text"
            value={singleMeaning}
            onChange={(e) => setSingleMeaning(e.target.value)}
            placeholder="Bangla meaning / hint (optional if using Free AI)"
            className="input-minimal font-bangla"
          />
          <div className="flex flex-wrap gap-2">
            {freeAiConfigured && (
              <button
                type="button"
                disabled={addingSingle || !singleTerm.trim()}
                onClick={() => void handleSingleAdd(true)}
                className="btn-primary px-3.5 py-2 text-xs disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Add with Free AI Cloze</span>
              </button>
            )}
            <button
              type="button"
              disabled={addingSingle || !singleTerm.trim()}
              onClick={() => void handleSingleAdd(false)}
              className="btn-outline-ink px-3.5 py-2 text-xs disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add (0 API)</span>
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => void handleScanBookPages(e.target.files)}
            />
            {freeAiConfigured && (
              <button
                type="button"
                disabled={scanningOcr}
                onClick={() => fileRef.current?.click()}
                className="btn-secondary px-3.5 py-2 text-xs ml-auto"
              >
                {scanningOcr ? (
                  <AlMuflihSpinner size="xs" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-[#16A34A]" />
                )}
                <span>Scan Digest Vocab Page</span>
              </button>
            )}
          </div>

          {ocrDrafts.length > 0 && (
            <div className="border-t border-[#E4E4DF] pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#15803D]">
                  {ocrDrafts.length} Scanned Drafts Ready
                </span>
                <button
                  type="button"
                  disabled={savingOcr}
                  onClick={async () => {
                    setSavingOcr(true);
                    try {
                      const res = await fetch("/api/vocab/cards", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          mode: "drafts",
                          sourceType: "digest_scan",
                          items: ocrDrafts,
                        }),
                      });
                      const d = (await res.json()) as { inserted?: number; skipped?: number };
                      setNotice(`Saved ${d.inserted ?? 0} scanned vocab cards (${d.skipped ?? 0} duplicates skipped).`);
                      setOcrDrafts([]);
                      await onRefresh();
                    } finally {
                      setSavingOcr(false);
                    }
                  }}
                  className="btn-emerald-flat px-3 py-1.5 text-xs"
                >
                  Save All to Priority Queue
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 text-xs">
                {ocrDrafts.map((d, i) => (
                  <div key={i} className="border border-[#E4E4DF] px-2 py-1 bg-[#FBFBF8]">
                    <strong>{d.term}</strong> — {d.meaningBn}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Bulk Paste / CSV Importer */}
        <section className="card-crisp bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase text-[#111111]">
              2. Bulk Paste / CSV Drip Buffer
            </span>
            <select
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value as VocabCategory)}
              className="border border-[#111111] bg-white px-2 py-1 font-mono text-[11px] font-bold"
            >
              <option value="word">Words</option>
              <option value="preposition">Prepositions</option>
              <option value="idiom">Idioms</option>
              <option value="spelling">Spellings</option>
              <option value="group_verb">Group Verbs</option>
              <option value="analogy">Analogies (Bank)</option>
            </select>
          </div>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Paste 10–300 words (one per line, comma-separated, or 'word - বাংলা অর্থ'). Synonyms & look-alikes are auto-spaced across weeks!"
            className="input-minimal font-mono text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={addingBulk || !bulkText.trim()}
              onClick={() => void handleBulkImport()}
              className="btn-outline-ink px-3.5 py-2 text-xs disabled:opacity-40"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Queue Bulk List</span>
            </button>

            {pendingAiCount > 0 && freeAiConfigured && (
              <button
                type="button"
                disabled={enriching}
                onClick={() => void handleEnrichPending()}
                className="btn-emerald-flat px-3.5 py-2 text-xs"
              >
                {enriching ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Enrich 15 Pending ({pendingAiCount} left)</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Word Bank Table */}
      <section className="card-crisp bg-white p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: `All (${cards.length})` },
              { id: "uploads", label: "My Uploads" },
              { id: "word", label: "Words" },
              { id: "preposition", label: "Prepositions" },
              { id: "idiom", label: "Idioms" },
              { id: "spelling", label: "Spellings" },
              { id: "group_verb", label: "Group Verbs" },
              { id: "analogy", label: "Analogies" },
              { id: "tier1", label: "Tier 1 (BCS+AWL)" },
              { id: "tier2", label: "Tier 2 (GRE/Bank)" },
              { id: "mature", label: "Mature 7d+" },
              { id: "weapons", label: "★ Written Weapons" },
              { id: "leech", label: "⚠ Leeches" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterCat(f.id)}
                className={`border px-2 py-1 font-mono text-[10px] font-bold cursor-pointer ${
                  filterCat === f.id
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search term or Bangla..."
              className="input-minimal pl-8 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="divide-y divide-[#E4E4DF] max-h-[520px] overflow-y-auto">
          {filteredCards.slice(0, 80).map((c) => (
            <div
              key={c.id}
              className="py-2.5 flex items-start justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong className="text-sm text-[#111111]">{c.term}</strong>
                  <span className="font-mono text-[10px] text-[#52525B]">
                    ({c.partOfSpeech})
                  </span>
                  <span className="border border-[#D4D4CE] bg-[#FBFBF8] px-1.5 py-0.5 font-mono text-[9px] uppercase">
                    {c.category}
                  </span>
                  {c.fsrsState > 0 && (
                    <span className="border border-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#14532D]">
                      S:{c.fsrsStability.toFixed(1)}d
                    </span>
                  )}
                  {c.productiveUsesCount >= 2 && (
                    <span className="border border-[#111111] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[9px] font-bold">
                      ★ WEAPON
                    </span>
                  )}
                  {c.enrichmentStatus === "pending_ai" && (
                    <span className="border border-[#D97706] bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-[9px] font-bold">
                      PENDING AI
                    </span>
                  )}
                </div>
                <div className="text-[#15803D] font-semibold font-bangla">
                  {c.meaningBn}
                </div>
                <div className="text-[#52525B] truncate">{c.contextSentence}</div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/vocab/cards/${c.id}`, { method: "DELETE" });
                  await onRefresh();
                }}
                className="text-[#71717A] hover:text-[#DC2626] p-1 cursor-pointer shrink-0"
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
