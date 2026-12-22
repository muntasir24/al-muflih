"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  hydrateFsrsState,
  previewFsrsIntervals,
  type FsrsRating,
} from "@/lib/exams/fsrs";
import {
  DWCF_ERROR_CODES,
  type DwcfErrorCode,
  type WritingWorkspacePayload,
} from "@/lib/writing/types";

interface Props {
  data: WritingWorkspacePayload;
  onRefresh: () => Promise<void>;
}

type ErrorFilter = "all" | "spaced_due" | "treatable" | "untreatable";

export function WritingCollocationsAndErrorsTab({ data, onRefresh }: Props) {
  // FSRS Collocation Player state
  const dueCards = data.dueCollocationIds
    .map((id) => data.collocations.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const currentCard = dueCards[0] ?? null;
  const [attemptInput, setAttemptInput] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);

  // Add Custom Collocation state
  const [showAddCol, setShowAddCol] = useState(false);
  const [colSearch, setColSearch] = useState("");
  const [newBn, setNewBn] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newTrap, setNewTrap] = useState("");
  const [newCtx, setNewCtx] = useState("");
  const [newDomain, setNewDomain] = useState("Policy & Economy");

  // Error Context Notebook state
  const [errFilter, setErrFilter] = useState<ErrorFilter>("all");
  const [errCode, setErrCode] = useState<DwcfErrorCode>("SVA");
  const [errFaulty, setErrFaulty] = useState("");
  const [errFixed, setErrFixed] = useState("");
  const [errNote, setErrNote] = useState("");

  const handleRateCard = async (rating: FsrsRating) => {
    if (!currentCard) return;
    setRatingBusy(true);
    try {
      const res = await fetch("/api/writing/collocations/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardId: currentCard.id, rating }),
      });
      if (res.ok) {
        setAttemptInput("");
        setRevealed(false);
        await onRefresh();
      }
    } finally {
      setRatingBusy(false);
    }
  };

  const handleAddCollocation = async () => {
    if (!newBn.trim() || !newEn.trim()) return;
    const res = await fetch("/api/writing/collocations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        banglaCue: newBn.trim(),
        englishTarget: newEn.trim(),
        literalTrap: newTrap.trim() || null,
        contextSentence: newCtx.trim() || undefined,
        domain: newDomain,
      }),
    });
    if (res.ok) {
      setNewBn("");
      setNewEn("");
      setNewTrap("");
      setNewCtx("");
      setShowAddCol(false);
      await onRefresh();
    }
  };

  const handleAddError = async () => {
    if (!errFaulty.trim() || !errFixed.trim()) return;
    const res = await fetch("/api/writing/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        errorCode: errCode,
        faultySentence: errFaulty.trim(),
        correctedSentence: errFixed.trim(),
        ruleNote: errNote.trim() || null,
      }),
    });
    if (res.ok) {
      setErrFaulty("");
      setErrFixed("");
      setErrNote("");
      await onRefresh();
    }
  };

  const handleToggleSpacedError = async (
    id: string,
    field: "reviewedDay7" | "reviewedDay21",
    val: boolean
  ) => {
    await fetch(`/api/writing/errors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: val }),
    });
    await onRefresh();
  };

  const handleDeleteError = async (id: string) => {
    await fetch(`/api/writing/errors/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  const intervals = currentCard
    ? previewFsrsIntervals(
        hydrateFsrsState(currentCard),
        data.settings.desiredRetention
      )
    : null;

  const filteredCols = data.collocations.filter((c) => {
    if (!colSearch.trim()) return true;
    const q = colSearch.toLowerCase();
    return (
      c.banglaCue.toLowerCase().includes(q) ||
      c.englishTarget.toLowerCase().includes(q) ||
      c.domain.toLowerCase().includes(q)
    );
  });

  const sortedTally = DWCF_ERROR_CODES.map((c) => ({
    ...c,
    count: data.errorTallyByCode[c.code] ?? 0,
  })).sort((a, b) => b.count - a.count);
  const maxErrCount = Math.max(1, sortedTally[0]?.count ?? 1);

  const filteredErrors = data.errorLogs.filter((e) => {
    if (errFilter === "treatable") return e.isTreatable;
    if (errFilter === "untreatable") return !e.isTreatable;
    if (errFilter === "spaced_due") return !e.reviewedDay7 || !e.reviewedDay21;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* TOP HALF: Productive L1 -> L2 FSRS-6 Collocation Player */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="badge-emerald text-[10px] font-mono px-2 py-0.5">
              PRODUCTIVE L1 → L2 COLLOCATIONS • FSRS-6 ({Math.round(data.settings.desiredRetention * 100)}% DR)
            </span>
            <h2 className="mt-1 text-base font-extrabold text-[#111111]">
              5-Minute Contrastive Collocation Recall ({dueCards.length} Due)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAddCol((v) => !v)}
            className="btn-outline-ink px-3 py-1.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Custom Collocation
          </button>
        </div>

        {showAddCol && (
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newBn}
                onChange={(e) => setNewBn(e.target.value)}
                placeholder="Bangla cue (e.g. জনআস্থা ক্ষয় করা)"
                className="input-minimal text-xs font-bangla"
              />
              <input
                type="text"
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder="Target English (e.g. erode public trust)"
                className="input-minimal text-xs"
              />
              <input
                type="text"
                value={newTrap}
                onChange={(e) => setNewTrap(e.target.value)}
                placeholder="Literal Banglish trap (optional)"
                className="input-minimal text-xs"
              />
              <input
                type="text"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                placeholder="Domain"
                className="input-minimal text-xs"
              />
            </div>
            <input
              type="text"
              value={newCtx}
              onChange={(e) => setNewCtx(e.target.value)}
              placeholder="Context sentence (optional)"
              className="input-minimal text-xs"
            />
            <button
              type="button"
              onClick={() => void handleAddCollocation()}
              className="btn-emerald-flat px-4 py-1.5 text-xs"
            >
              Save Collocation Card
            </button>
          </div>
        )}

        {currentCard ? (
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="bg-[#FACC15] border border-[#111111] px-2 py-0.5 font-bold">
                {currentCard.domain}
              </span>
              {currentCard.divergenceTrap && (
                <span className="text-[#52525B]">
                  Trap: {currentCard.divergenceTrap}
                </span>
              )}
              {currentCard.examTag && (
                <span className="text-[#15803D] font-bold">
                  {currentCard.examTag}
                </span>
              )}
            </div>

            <div className="text-xl sm:text-2xl font-extrabold font-bangla text-[#111111]">
              {currentCard.banglaCue}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={attemptInput}
                onChange={(e) => setAttemptInput(e.target.value)}
                placeholder="Type the exact idiomatic English collocation from memory..."
                className="input-minimal text-sm flex-1"
              />
              {!revealed && (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="btn-primary px-4 py-2 text-xs shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Reveal &amp; Grade
                </button>
              )}
            </div>

            {revealed && (
              <div className="space-y-3 pt-2 border-t border-[#D4D4CE]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="border border-[#16A34A] bg-[#ECFDF3] p-3">
                    <div className="font-mono text-[10px] font-bold text-[#15803D]">
                      TARGET ACADEMIC COLLOCATION
                    </div>
                    <div className="text-base font-extrabold text-[#14532D] mt-0.5">
                      {currentCard.englishTarget}
                    </div>
                  </div>
                  {currentCard.literalTrap && (
                    <div className="border border-[#DC2626] bg-[#FEF2F2] p-3">
                      <div className="font-mono text-[10px] font-bold text-[#991B1B]">
                        AVOID LITERAL BANGLISH TRAP
                      </div>
                      <div className="text-sm font-bold text-[#991B1B] line-through mt-0.5">
                        {currentCard.literalTrap}
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[#111111] bg-white border border-[#E4E4DF] p-2.5">
                  <strong>Context:</strong> {currentCard.contextSentence}
                </p>

                {intervals && (
                  <div className="grid grid-cols-4 gap-2 font-mono text-xs">
                    {(
                      [
                        ["again", "Again", "bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]"],
                        ["hard", "Hard", "bg-[#FEF3C7] text-[#92400E] border-[#D97706]"],
                        ["good", "Good", "bg-[#ECFDF3] text-[#14532D] border-[#16A34A]"],
                        ["easy", "Easy", "bg-[#111111] text-white border-[#111111]"],
                      ] as Array<[FsrsRating, string, string]>
                    ).map(([rating, lbl, cls]) => (
                      <button
                        key={rating}
                        type="button"
                        disabled={ratingBusy}
                        onClick={() => void handleRateCard(rating)}
                        className={`border-2 py-2 font-bold cursor-pointer ${cls}`}
                      >
                        {lbl} ({intervals[rating]}d)
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="border border-[#16A34A] bg-[#ECFDF3] p-4 text-xs font-bold text-[#14532D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            All due L1→L2 collocations cleared for today! Add new ones from
            editorial mining or browse the deck below.
          </div>
        )}

        {/* Searchable Collocation Deck */}
        <div className="pt-2 space-y-2">
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#52525B]" />
            <input
              type="text"
              value={colSearch}
              onChange={(e) => setColSearch(e.target.value)}
              placeholder={`Search ${data.collocations.length} collocations...`}
              className="input-minimal text-xs"
            />
          </div>
          <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
            {filteredCols.slice(0, 20).map((c) => (
              <div
                key={c.id}
                className="border border-[#E4E4DF] bg-[#FBFBF8] p-2 text-xs flex justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bangla font-bold text-[#111111] truncate">
                    {c.banglaCue}
                  </div>
                  <div className="text-[#15803D] font-semibold truncate">
                    → {c.englishTarget}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#52525B] shrink-0">
                  {c.srIntervalDays > 0 ? `${c.srIntervalDays}d` : "New"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BOTTOM HALF: Error Context Notebook & Personal Top 5 Tally */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              Error Context Notebook &amp; Personal Top-5 Sweep Tally
            </h2>
            <p className="text-xs text-[#52525B]">
              Scan your Top 5 recurring codes during Minutes 28–30 of every
              essay. Review logged errors at Day 7 &amp; Day 21.
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[#D97706]">
            {data.dueSpacedErrorsCount} Due 7d/21d Review
          </span>
        </div>

        {/* Tally Bar Chart */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
          {sortedTally.slice(0, 5).map((item, idx) => (
            <div
              key={item.code}
              className="border border-[#111111] bg-[#FBFBF8] p-2.5 space-y-1"
            >
              <div className="flex justify-between font-bold">
                <span>
                  #{idx + 1} [{item.code}]
                </span>
                <span>{item.count}</span>
              </div>
              <div className="w-full h-1.5 bg-[#E4E4DF]">
                <div
                  className={`h-full ${
                    item.isTreatable ? "bg-[#DC2626]" : "bg-[#16A34A]"
                  }`}
                  style={{
                    width: `${Math.round((item.count / maxErrCount) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Add Error Form */}
        <div className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-2">
          <div className="text-xs font-bold text-[#111111]">
            + Log Faulty → Corrected Sentence
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={errNote}
              onChange={(e) => setErrNote(e.target.value)}
              placeholder="Contrastive rule note (optional)"
              className="input-minimal text-xs flex-1"
            />
            <button
              type="button"
              onClick={() => void handleAddError()}
              className="btn-outline-ink px-4 py-1.5 text-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Error Entry
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", `All (${data.errorLogs.length})`],
              ["spaced_due", `Spaced Review (${data.dueSpacedErrorsCount})`],
              ["treatable", "Treatable Rules"],
              ["untreatable", "Untreatable Lexical/Prep"],
            ] as Array<[ErrorFilter, string]>
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setErrFilter(k)}
              className={`px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                errFilter === k
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4CE] bg-white text-[#52525B]"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Error List */}
        <div className="space-y-2">
          {filteredErrors.length === 0 ? (
            <p className="text-xs text-[#52525B]">
              No error entries in this filter yet.
            </p>
          ) : (
            filteredErrors.slice(0, 20).map((e) => (
              <div
                key={e.id}
                className="border border-[#D4D4CE] bg-[#FBFBF8] p-3 text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="bg-[#111111] text-white px-1.5 py-0.5 text-[10px] font-bold">
                      [{e.errorCode}]
                    </span>
                    <span className="text-[10px] text-[#52525B]">
                      {e.logDate} · {e.isTreatable ? "Treatable" : "Lexical/Prep"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        void handleToggleSpacedError(
                          e.id,
                          "reviewedDay7",
                          !e.reviewedDay7
                        )
                      }
                      className={`px-2 py-0.5 border cursor-pointer ${
                        e.reviewedDay7
                          ? "border-[#16A34A] bg-[#ECFDF3] text-[#15803D] font-bold"
                          : "border-[#D4D4CE] bg-white text-[#52525B]"
                      }`}
                    >
                      {e.reviewedDay7 ? "✓ 7d" : "Mark 7d"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleToggleSpacedError(
                          e.id,
                          "reviewedDay21",
                          !e.reviewedDay21
                        )
                      }
                      className={`px-2 py-0.5 border cursor-pointer ${
                        e.reviewedDay21
                          ? "border-[#16A34A] bg-[#ECFDF3] text-[#15803D] font-bold"
                          : "border-[#D4D4CE] bg-white text-[#52525B]"
                      }`}
                    >
                      {e.reviewedDay21 ? "✓ 21d" : "Mark 21d"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteError(e.id)}
                      className="text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-[#991B1B] line-through">
                  {e.faultySentence}
                </div>
                <div className="text-[#14532D] font-semibold">
                  → {e.correctedSentence}
                </div>
                {e.ruleNote && (
                  <div className="text-[#52525B] italic">{e.ruleNote}</div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
