"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from "lucide-react";
import type { VivaDossierEntryDTO, VivaWorkspacePayload } from "@/lib/viva/types";

interface Props {
  data: VivaWorkspacePayload;
  onRefresh: () => Promise<void>;
}

const PILLARS = [
  { id: 0, label: "All Pillars" },
  { id: 1, label: "1. Identity & District" },
  { id: 2, label: "2. Major & Cadres" },
  { id: 3, label: "3. History & Constitution" },
  { id: 4, label: "4. Late-2026 Governance" },
];

export function VivaDossierTab({ data, onRefresh }: Props) {
  const [pillarFilter, setPillarFilter] = useState(0);
  const [blurMode, setBlurMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editEn, setEditEn] = useState("");
  const [editBn, setEditBn] = useState("");

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [newPillar, setNewPillar] = useState<1 | 2 | 3 | 4>(1);
  const [newTitle, setNewTitle] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newBn, setNewBn] = useState("");

  const visible = data.dossier.filter(
    (d) => pillarFilter === 0 || d.pillar === pillarFilter
  );

  const startEdit = (d: VivaDossierEntryDTO) => {
    setEditingId(d.id);
    setEditTitle(d.title);
    setEditEn(d.bulletsEn);
    setEditBn(d.bulletsBn);
  };

  const saveEdit = async (id: string) => {
    await fetch(`/api/viva/dossier/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editTitle,
        bulletsEn: editEn,
        bulletsBn: editBn,
      }),
    });
    setEditingId(null);
    await onRefresh();
  };

  const markRehearsed = async (id: string) => {
    await fetch(`/api/viva/dossier/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markRehearsed: true }),
    });
    await onRefresh();
  };

  const deleteEntry = async (id: string) => {
    await fetch(`/api/viva/dossier/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    const res = await fetch("/api/viva/dossier", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pillar: newPillar,
        title: newTitle.trim(),
        bulletsEn: newEn.trim(),
        bulletsBn: newBn.trim(),
      }),
    });
    if (res.ok) {
      setNewTitle("");
      setNewEn("");
      setNewBn("");
      setShowAdd(false);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-5">
      <section className="card-crisp bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              Four-Pillar Bilingual Keyword Dossier (Never Memorize Paragraphs)
            </h2>
            <p className="text-xs text-[#52525B]">
              Keep concise bullet points only — memorized paragraphs flatten
              vocal pitch into monotony. Rehearse aloud in both English &amp;
              Bangla.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setBlurMode((v) => !v);
                setRevealedIds({});
              }}
              className={`border-2 border-[#111111] px-3 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                blurMode ? "bg-[#FACC15]" : "bg-white"
              }`}
            >
              {blurMode ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> Recall Blur ON
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" /> Aloud Recall Mode
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Add Dossier Topic
            </button>
          </div>
        </div>

        {showAdd && (
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={newPillar}
                onChange={(e) =>
                  setNewPillar(Number(e.target.value) as 1 | 2 | 3 | 4)
                }
                className="input-minimal text-xs"
              >
                <option value={1}>Pillar 1: Identity &amp; District</option>
                <option value={2}>Pillar 2: Major &amp; Cadres</option>
                <option value={3}>Pillar 3: History &amp; Constitution</option>
                <option value={4}>Pillar 4: Late-2026 Governance</option>
              </select>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Topic title"
                className="input-minimal text-xs sm:col-span-2"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <textarea
                rows={3}
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder="English keyword bullets..."
                className="input-minimal text-xs"
              />
              <textarea
                rows={3}
                value={newBn}
                onChange={(e) => setNewBn(e.target.value)}
                placeholder="বাংলা কীওয়ার্ড বুলেট..."
                className="input-minimal text-xs font-bangla"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleAdd()}
              className="btn-emerald-flat px-4 py-1.5 text-xs"
            >
              Save Dossier Topic
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {PILLARS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPillarFilter(p.id)}
              className={`px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                pillarFilter === p.id
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4CE] bg-white text-[#52525B]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((d) => {
            const isEditing = editingId === d.id;
            const isBlurred = blurMode && !revealedIds[d.id];
            return (
              <div
                key={d.id}
                className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] px-1.5 py-0.5">
                      PILLAR {d.pillar}
                    </span>
                    <h3 className="mt-1 font-extrabold text-sm text-[#111111]">
                      {d.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? setEditingId(null) : startEdit(d)
                      }
                      className="text-[#52525B] hover:text-[#111111] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteEntry(d.id)}
                      className="text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="input-minimal text-xs font-bold"
                    />
                    <textarea
                      rows={3}
                      value={editEn}
                      onChange={(e) => setEditEn(e.target.value)}
                      className="input-minimal text-xs"
                    />
                    <textarea
                      rows={3}
                      value={editBn}
                      onChange={(e) => setEditBn(e.target.value)}
                      className="input-minimal text-xs font-bangla"
                    />
                    <button
                      type="button"
                      onClick={() => void saveEdit(d.id)}
                      className="btn-emerald-flat px-3 py-1 text-xs"
                    >
                      Save Bullets
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() =>
                      blurMode &&
                      setRevealedIds((p) => ({ ...p, [d.id]: !p[d.id] }))
                    }
                    className={`space-y-2 ${
                      isBlurred ? "blur-sm select-none cursor-pointer" : ""
                    }`}
                  >
                    <div className="bg-white border border-[#E4E4DF] p-2.5 whitespace-pre-wrap leading-relaxed">
                      {d.bulletsEn}
                    </div>
                    {d.bulletsBn && (
                      <div className="bg-white border border-[#E4E4DF] p-2.5 font-bangla whitespace-pre-wrap leading-relaxed text-[#14532D]">
                        {d.bulletsBn}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-[10px] text-[#52525B]">
                    Rehearsed aloud {d.rehearsedCount}×{" "}
                    {d.lastRehearsedDate ? `(${d.lastRehearsedDate})` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => void markRehearsed(d.id)}
                    className="border border-[#16A34A] bg-white px-2.5 py-1 text-[11px] font-bold text-[#15803D] hover:bg-[#ECFDF3] cursor-pointer inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Rehearsed Aloud
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
