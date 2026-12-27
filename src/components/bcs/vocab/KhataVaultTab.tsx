"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Trash2,
  Wrench,
  Volume2,
  Check,
  X,
} from "lucide-react";
import { BCS_VOCAB_TAGS, type VocabNoteDTO } from "@/lib/bcs/types";

interface KhataVaultTabProps {
  notes: VocabNoteDTO[];
  onRefresh: () => Promise<void>;
}

function speakWord(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  window.speechSynthesis.speak(u);
}

export function KhataVaultTab({ notes, onRefresh }: KhataVaultTabProps) {
  const [query, setQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<
    "all" | "active" | "receptive" | "syn_ready" | "leech"
  >("all");
  const [tagFilter, setTagFilter] = useState<string>("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCardMode, setEditCardMode] = useState<
    "active" | "context" | "spelling_type" | "preposition_cloze"
  >("active");
  const [editBangla, setEditBangla] = useState("");
  const [editSentence, setEditSentence] = useState("");
  const [editCollocations, setEditCollocations] = useState("");
  const [editScene, setEditScene] = useState("");
  const [editKhataNote, setEditKhataNote] = useState("");
  const [editSyn, setEditSyn] = useState("");
  const [editAnt, setEditAnt] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (tierFilter === "active" && n.tier !== "active") return false;
      if (tierFilter === "receptive" && n.tier !== "receptive") return false;
      if (
        tierFilter === "syn_ready" &&
        (n.minStability === null || n.minStability < 14)
      ) {
        return false;
      }
      if (tierFilter === "leech" && !n.needsLeechSurgery) return false;
      if (tagFilter !== "all" && !n.tags.includes(tagFilter)) return false;
      if (
        q &&
        !n.headword.toLowerCase().includes(q) &&
        !n.banglaMeaning.toLowerCase().includes(q) &&
        !(n.anchorSynonym ?? "").toLowerCase().includes(q) &&
        !(n.anchorAntonym ?? "").toLowerCase().includes(q) &&
        !(n.khataNote ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, query, tierFilter, tagFilter]);

  function startEdit(note: VocabNoteDTO) {
    setEditingId(note.id);
    setEditCardMode(
      note.tier === "active" ? "active" : note.receptiveMode
    );
    setEditBangla(note.banglaMeaning);
    setEditSentence(note.contextSentence);
    setEditCollocations(note.collocations.join(", "));
    setEditScene(note.mentalSceneBd ?? "");
    setEditKhataNote(note.khataNote ?? "");
    setEditSyn(note.anchorSynonym ?? "");
    setEditAnt(note.anchorAntonym ?? "");
  }

  async function saveEdit(noteId: string) {
    setSaving(true);
    try {
      const nextTier = editCardMode === "active" ? "active" : "receptive";
      const nextReceptiveMode =
        editCardMode === "active" ? "context" : editCardMode;
      const collocations = editCollocations
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);

      const res = await fetch(`/api/bcs/vocab/notes/${noteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tier: nextTier,
          receptiveMode: nextReceptiveMode,
          banglaMeaning: editBangla.trim(),
          contextSentence: editSentence.trim(),
          collocations,
          mentalSceneBd: editScene.trim() || null,
          khataNote: editKhataNote.trim() || null,
          anchorSynonym: editSyn.trim() || null,
          anchorAntonym: editAnt.trim() || null,
          clearLeechSurgery: true,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(note: VocabNoteDTO) {
    if (!window.confirm(`Delete "${note.headword}" and its FSRS cards?`)) return;
    const res = await fetch(`/api/bcs/vocab/notes/${note.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await onRefresh();
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <section className="card-crisp bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-2.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search word, Bangla meaning, or Khata note..."
              className="input-minimal pl-9 text-xs"
            />
          </div>

          <div className="sm:col-span-4 flex flex-wrap gap-1.5">
            {(
              [
                { k: "all", label: `All (${notes.length})` },
                { k: "active", label: "Active (2c)" },
                { k: "receptive", label: "Exam MCQ (1c)" },
                { k: "syn_ready", label: "Syn/Ant 14d+" },
                { k: "leech", label: "Leech" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.k}
                type="button"
                onClick={() => setTierFilter(btn.k)}
                className={`px-2.5 py-1.5 text-[11px] font-mono font-bold border cursor-pointer ${
                  tierFilter === btn.k
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#E4E4DF]"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="sm:col-span-3">
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="input-minimal text-xs font-mono"
            >
              <option value="all">All Tags</option>
              {BCS_VOCAB_TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Vault List */}
      {filtered.length === 0 ? (
        <div className="card-minimal bg-white p-8 text-center text-xs text-[#52525B]">
          No Khata notes match this filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((note) => {
            const isEditing = editingId === note.id;
            const wf = note.wordFamily;
            return (
              <div
                key={note.id}
                className={`card-crisp bg-white p-4 space-y-2.5 ${
                  note.needsLeechSurgery ? "border-[#CA8A04] bg-[#FFFDF0]" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-[#111111]">
                        {note.headword}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#FBFBF8] border border-[#111111]">
                        {note.partOfSpeech}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 border ${
                          note.tier === "active"
                            ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                            : "bg-[#F4F4F0] border-[#111111]"
                        }`}
                      >
                        {note.tier === "active" ? "Active 2c" : note.receptiveMode}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakWord(note.headword)}
                        className="p-1 border border-[#E4E4DF] hover:border-[#111111] cursor-pointer"
                        title="Listen"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-xs font-bold text-[#15803D] font-bangla mt-1">
                      {note.banglaMeaning}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(note)}
                      title="Edit / Leech Surgery"
                      className="p-1.5 border border-[#E4E4DF] hover:border-[#111111] cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteNote(note)}
                      title="Delete"
                      className="p-1.5 border border-[#E4E4DF] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2 pt-2 border-t border-[#E4E4DF]">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-0.5">
                        Card Tier &amp; Prompt Mode (Syncs FSRS-6 Cards)
                      </label>
                      <select
                        value={editCardMode}
                        onChange={(e) =>
                          setEditCardMode(
                            e.target.value as
                              | "active"
                              | "context"
                              | "spelling_type"
                              | "preposition_cloze"
                          )
                        }
                        className="input-minimal text-xs font-mono py-1"
                      >
                        <option value="active">
                          Tier A: Active (2 Cards — Cloze + Collocation)
                        </option>
                        <option value="context">
                          Tier B: Exam MCQ (1 Card — Context Recognition)
                        </option>
                        <option value="spelling_type">
                          Tier B: Spelling Trap (1 Card — Type-In Spelling)
                        </option>
                        <option value="preposition_cloze">
                          Tier B: Preposition Trap (1 Card — Prep Cloze)
                        </option>
                      </select>
                    </div>
                    <input
                      value={editBangla}
                      onChange={(e) => setEditBangla(e.target.value)}
                      className="input-minimal text-xs font-bangla py-1"
                      placeholder="Bangla meaning"
                    />
                    <input
                      value={editSentence}
                      onChange={(e) => setEditSentence(e.target.value)}
                      className="input-minimal text-xs py-1"
                      placeholder="Context sentence"
                    />
                    <input
                      value={editCollocations}
                      onChange={(e) => setEditCollocations(e.target.value)}
                      className="input-minimal text-xs font-mono py-1"
                      placeholder="Collocations (comma-separated, e.g. mitigate risks)"
                    />
                    <input
                      value={editScene}
                      onChange={(e) => setEditScene(e.target.value)}
                      className="input-minimal text-xs py-1"
                      placeholder="BD Mental Scene"
                    />
                    <input
                      value={editKhataNote}
                      onChange={(e) => setEditKhataNote(e.target.value)}
                      className="input-minimal text-xs py-1"
                      placeholder="Khata note"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={editSyn}
                        onChange={(e) => setEditSyn(e.target.value)}
                        className="input-minimal text-xs py-1"
                        placeholder="Synonyms (e.g. alleviate, ease)"
                      />
                      <input
                        value={editAnt}
                        onChange={(e) => setEditAnt(e.target.value)}
                        className="input-minimal text-xs py-1"
                        placeholder="Antonyms (e.g. exacerbate)"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void saveEdit(note.id)}
                        className="btn-primary px-3 py-1 text-xs"
                      >
                        <Check className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="btn-outline-ink px-3 py-1 text-xs"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-[#111111] bg-[#FBFBF8] p-2 border border-[#E4E4DF]">
                      {note.contextSentence}
                    </p>

                    {(note.collocations.length > 0 ||
                      wf.noun ||
                      wf.verb ||
                      wf.adj) && (
                      <div className="text-[11px] font-mono text-[#52525B] space-y-0.5">
                        {note.collocations.length > 0 && (
                          <div>Collocations: {note.collocations.join(" · ")}</div>
                        )}
                        {(wf.noun || wf.verb || wf.adj || wf.adv) && (
                          <div>
                            Family:{" "}
                            {[
                              wf.noun && `N:${wf.noun}`,
                              wf.verb && `V:${wf.verb}`,
                              wf.adj && `Adj:${wf.adj}`,
                              wf.adv && `Adv:${wf.adv}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        )}
                      </div>
                    )}

                    {(note.anchorSynonym || note.anchorAntonym) && (
                      <div className="p-2 bg-[#FBFBF8] border border-[#E4E4DF] text-[11px] font-mono flex flex-wrap items-center justify-between gap-2">
                        <div className="space-x-3">
                          {note.anchorSynonym && (
                            <span>
                              <strong className="text-[#15803D]">Syn:</strong>{" "}
                              {note.anchorSynonym}
                            </span>
                          )}
                          {note.anchorAntonym && (
                            <span>
                              <strong className="text-[#B91C1C]">Ant:</strong>{" "}
                              {note.anchorAntonym}
                            </span>
                          )}
                        </div>
                        {note.minStability !== null && note.minStability >= 14 && (
                          <span className="px-1.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[9px] text-[#15803D] font-bold">
                            14d+ READY
                          </span>
                        )}
                      </div>
                    )}

                    {(note.mentalSceneBd || note.khataNote) && (
                      <div className="text-[11px] text-[#52525B]">
                        {note.mentalSceneBd && (
                          <div>Scene: {note.mentalSceneBd}</div>
                        )}
                        {note.khataNote && <div>Note: {note.khataNote}</div>}
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#52525B]">
                      <span>
                        {note.minStability !== null
                          ? `Stability: ${note.minStability.toFixed(1)}d`
                          : "New"}{" "}
                        · Lapses: {note.maxLapses}
                        {note.avgRetrievability !== null
                          ? ` · Recall: ${Math.round(
                              note.avgRetrievability * 100
                            )}%`
                          : ""}
                      </span>
                      <span>Added {note.createdLogDate}</span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
