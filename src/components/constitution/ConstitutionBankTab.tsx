"use client";

import { useMemo, useRef, useState } from "react";
import { Camera, Plus, Search, Sparkles, Trash2, Upload } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { CONSTITUTION_TOPIC_SLICES } from "@/lib/constitution/blueprint-data";
import type { EnrichedConstitutionDraft } from "@/lib/constitution/gemini-constitution";
import type { ConstitutionCardDTO } from "@/lib/constitution/types";

interface ConstitutionBankTabProps {
  cards: ConstitutionCardDTO[];
  freeAiConfigured: boolean;
  onRefresh: () => Promise<void>;
}

async function fileToBase64(
  file: File
): Promise<{ mimeType: string; base64Data: string }> {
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

export function ConstitutionBankTab({
  cards,
  freeAiConfigured,
  onRefresh,
}: ConstitutionBankTabProps) {
  const [articleRef, setArticleRef] = useState("");
  const [backAnswer, setBackAnswer] = useState("");
  const [sliceKey, setSliceKey] = useState("S09");
  const [addingSingle, setAddingSingle] = useState(false);

  const [bulkText, setBulkText] = useState("");
  const [addingBulk, setAddingBulk] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [scanningOcr, setScanningOcr] = useState(false);
  const [ocrDrafts, setOcrDrafts] = useState<EnrichedConstitutionDraft[]>([]);
  const [savingOcr, setSavingOcr] = useState(false);

  const [filterMode, setFilterMode] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (filterMode === "custom" && c.sourcePriority !== 1) return false;
      if (filterMode === "block1" && c.blockNumber !== 1) return false;
      if (filterMode === "block2" && c.blockNumber !== 2) return false;
      if (filterMode === "block3" && c.blockNumber !== 3) return false;
      if (filterMode === "block4" && c.blockNumber !== 4) return false;
      if (filterMode === "cloze" && c.templateType !== "cloze") return false;
      if (filterMode === "scenario" && c.templateType !== "scenario") return false;
      if (filterMode === "shifts2026" && !c.judicialStatus2026) return false;
      if (filterMode === "mature" && c.fsrsStability < 7) return false;
      if (filterMode === "leech" && c.fsrsLapses < 3) return false;
      if (!q) return true;
      return (
        c.articleRef.toLowerCase().includes(q) ||
        c.frontPrompt.toLowerCase().includes(q) ||
        c.backAnswer.toLowerCase().includes(q) ||
        (c.examTag ?? "").toLowerCase().includes(q)
      );
    });
  }, [cards, filterMode, search]);

  const handleSingleAdd = async (useAi: boolean) => {
    if (!articleRef.trim() || addingSingle) return;
    setAddingSingle(true);
    setNotice(null);
    try {
      const res = await fetch("/api/constitution/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          articleRef,
          backAnswer,
          sliceKey,
          useAi,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setNotice(data.error ?? "Failed to add card.");
        return;
      }
      setNotice(`Added "${articleRef}" to Priority-1 Constitution Queue.`);
      setArticleRef("");
      setBackAnswer("");
      await onRefresh();
    } finally {
      setAddingSingle(false);
    }
  };

  const handleBulkImport = async () => {
    if (!bulkText.trim() || addingBulk) return;
    setAddingBulk(true);
    setNotice(null);
    try {
      const res = await fetch("/api/constitution/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "bulk",
          rawText: bulkText,
          sliceKey,
        }),
      });
      const data = (await res.json()) as { inserted?: number; error?: string };
      if (!res.ok) {
        setNotice(data.error ?? "Bulk import failed.");
        return;
      }
      setNotice(`Queued ${data.inserted ?? 0} custom Constitution cards.`);
      setBulkText("");
      await onRefresh();
    } finally {
      setAddingBulk(false);
    }
  };

  const handleScanPages = async (files: FileList | null) => {
    if (!files || files.length === 0 || scanningOcr) return;
    setScanningOcr(true);
    setNotice(null);
    try {
      const images = await Promise.all(
        Array.from(files).slice(0, 3).map(fileToBase64)
      );
      const res = await fetch("/api/constitution/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      });
      const data = (await res.json()) as {
        drafts?: EnrichedConstitutionDraft[];
        error?: string;
      };
      if (!res.ok) {
        setNotice(data.error ?? "Scan failed.");
        return;
      }
      setOcrDrafts(data.drafts ?? []);
      setNotice(
        `Extracted ${(data.drafts ?? []).length} Constitution cards from Digest page(s). Review & save below.`
      );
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

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Quick Add + Digest Scan */}
        <section className="card-crisp bg-white p-4 space-y-3">
          <div className="font-mono text-xs font-bold uppercase text-[#111111]">
            1. Quick-Add Article / PYQ-Miss Card &amp; Digest Scan (pp. 443–452)
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={articleRef}
              onChange={(e) => setArticleRef(e.target.value)}
              placeholder="e.g. Art. 109 or 14th Amend"
              className="input-minimal sm:col-span-2"
            />
            <select
              value={sliceKey}
              onChange={(e) => setSliceKey(e.target.value)}
              className="input-minimal font-mono text-xs"
            >
              {CONSTITUTION_TOPIC_SLICES.map((s) => (
                <option key={s.sliceKey} value={s.sliceKey}>
                  {s.sliceKey}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={backAnswer}
            onChange={(e) => setBackAnswer(e.target.value)}
            placeholder="Rule / Bangla-English note (optional if using Free AI)"
            className="input-minimal font-bangla"
          />
          <div className="flex flex-wrap gap-2">
            {freeAiConfigured && (
              <button
                type="button"
                disabled={addingSingle || !articleRef.trim()}
                onClick={() => void handleSingleAdd(true)}
                className="btn-primary px-3.5 py-2 text-xs disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Add with Free AI</span>
              </button>
            )}
            <button
              type="button"
              disabled={addingSingle || !articleRef.trim()}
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
              onChange={(e) => void handleScanPages(e.target.files)}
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
                <span>Scan Digest pp. 443–452</span>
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
                      const res = await fetch("/api/constitution/cards", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          mode: "drafts",
                          sourceType: "digest_scan",
                          items: ocrDrafts,
                        }),
                      });
                      const d = (await res.json()) as { inserted?: number };
                      setNotice(
                        `Saved ${d.inserted ?? 0} scanned Constitution cards.`
                      );
                      setOcrDrafts([]);
                      await onRefresh();
                    } finally {
                      setSavingOcr(false);
                    }
                  }}
                  className="btn-emerald-flat px-3 py-1.5 text-xs"
                >
                  Save All to Queue
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 text-xs">
                {ocrDrafts.map((d, i) => (
                  <div
                    key={i}
                    className="border border-[#E4E4DF] px-2 py-1 bg-[#FBFBF8]"
                  >
                    <strong>{d.articleRef}</strong> — {d.backAnswer}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Bulk Paste */}
        <section className="card-crisp bg-white p-4 space-y-3">
          <div className="font-mono text-xs font-bold uppercase text-[#111111]">
            2. Bulk Paste Custom Clauses / #PYQ-Miss (0 API)
          </div>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={
              "One per line, e.g.:\nArt. 109 - অধস্তন আদালতের উপর হাইকোর্টের তত্ত্বাবধান\nArt. 112 - সুপ্রিম কোর্টের সহায়তা"
            }
            className="input-minimal font-mono text-xs"
          />
          <button
            type="button"
            disabled={addingBulk || !bulkText.trim()}
            onClick={() => void handleBulkImport()}
            className="btn-outline-ink px-3.5 py-2 text-xs disabled:opacity-40"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Queue Bulk Clauses</span>
          </button>
        </section>
      </div>

      {/* Card Bank */}
      <section className="card-crisp bg-white p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: `All (${cards.length})` },
              { id: "custom", label: "My Custom/Scans" },
              { id: "block1", label: "Block 1" },
              { id: "block2", label: "Block 2" },
              { id: "block3", label: "Block 3" },
              { id: "block4", label: "Block 4" },
              { id: "cloze", label: "Cloze" },
              { id: "scenario", label: "Scenario" },
              { id: "shifts2026", label: "⚖ 2024–2026 Shifts" },
              { id: "mature", label: "Mature 7d+" },
              { id: "leech", label: "⚠ Leeches" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`border px-2 py-1 font-mono text-[10px] font-bold cursor-pointer ${
                  filterMode === f.id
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
              placeholder="Search article or keyword..."
              className="input-minimal pl-8 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="divide-y divide-[#E4E4DF] max-h-[520px] overflow-y-auto">
          {filteredCards.slice(0, 100).map((c) => (
            <div
              key={c.id}
              className="py-2.5 flex items-start justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong className="text-sm text-[#111111]">
                    {c.articleRef}
                  </strong>
                  <span className="border border-[#D4D4CE] bg-[#FBFBF8] px-1.5 py-0.5 font-mono text-[9px] uppercase">
                    B{c.blockNumber} · {c.sliceKey} · {c.templateType}
                  </span>
                  {c.fsrsState > 0 && (
                    <span className="border border-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#14532D]">
                      S:{c.fsrsStability.toFixed(1)}d
                    </span>
                  )}
                  {c.judicialStatus2026 && (
                    <span className="border border-[#DC2626] bg-[#FEE2E2] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#991B1B]">
                      ⚖ {c.judicialStatus2026.badge}
                    </span>
                  )}
                </div>
                <div className="text-[#111111] font-bangla">
                  {c.frontPrompt}
                </div>
                <div className="text-[#15803D] font-semibold font-bangla">
                  {c.backAnswer}
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/constitution/cards/${c.id}`, {
                    method: "DELETE",
                  });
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
