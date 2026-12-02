"use client";

import { useState, type FormEvent } from "react";
import { Pin, Plus, Trash2, Edit3, X, Check } from "lucide-react";
import type { DuaDTO } from "@/lib/ibadah/types";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface DuaVaultSectionProps {
  initialDuas: DuaDTO[];
}

const CATEGORIES = ["all", "exam", "ibadah", "protection", "gratitude", "general"];

export function DuaVaultSection({ initialDuas }: DuaVaultSectionProps) {
  const { lang } = useUiLanguage();
  const [duas, setDuas] = useState<DuaDTO[]>(initialDuas);
  const [filterCat, setFilterCat] = useState<string>("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [arabicText, setArabicText] = useState("");
  const [transliteration, setTransliteration] = useState("");
  const [meaningBn, setMeaningBn] = useState("");
  const [meaningEn, setMeaningEn] = useState("");
  const [category, setCategory] = useState("exam");
  const [isPinned, setIsPinned] = useState(false);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setArabicText("");
    setTransliteration("");
    setMeaningBn("");
    setMeaningEn("");
    setCategory("exam");
    setIsPinned(false);
    setShowForm(false);
  }

  function startEdit(dua: DuaDTO) {
    setEditingId(dua.id);
    setTitle(dua.title);
    setArabicText(dua.arabicText ?? "");
    setTransliteration(dua.transliteration ?? "");
    setMeaningBn(dua.meaningBn ?? "");
    setMeaningEn(dua.meaningEn ?? "");
    setCategory(dua.category || "general");
    setIsPinned(dua.isPinned);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);

    try {
      const payload = {
        title: title.trim(),
        arabicText: arabicText.trim() || null,
        transliteration: transliteration.trim() || null,
        meaningBn: meaningBn.trim() || null,
        meaningEn: meaningEn.trim() || null,
        category,
        isPinned,
      };

      if (editingId) {
        const res = await fetch(`/api/ibadah/duas/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as { dua: DuaDTO };
          setDuas((prev) =>
            prev
              .map((d) => (d.id === editingId ? data.dua : d))
              .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
          );
          resetForm();
        }
      } else {
        const res = await fetch("/api/ibadah/duas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as { dua: DuaDTO };
          setDuas((prev) =>
            [data.dua, ...prev].sort(
              (a, b) => Number(b.isPinned) - Number(a.isPinned)
            )
          );
          resetForm();
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePin(dua: DuaDTO) {
    const nextPinned = !dua.isPinned;
    setDuas((prev) =>
      prev
        .map((d) => (d.id === dua.id ? { ...d, isPinned: nextPinned } : d))
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
    );
    await fetch(`/api/ibadah/duas/${dua.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: nextPinned }),
    });
  }

  async function deleteDua(id: string) {
    setDuas((prev) => prev.filter((d) => d.id !== id));
    await fetch(`/api/ibadah/duas/${id}`, { method: "DELETE" });
  }

  const visibleDuas =
    filterCat === "all"
      ? duas
      : duas.filter((d) => d.category.toLowerCase() === filterCat);

  return (
    <div className="card-crisp p-5 bg-white space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
        <div>
          <h3 className="text-base font-extrabold text-[#111111]">
            {lang === "en" ? "Personal Dua Vault" : "ব্যক্তিগত দোয়া ভল্ট"}
          </h3>
          <p className="text-xs text-[#52525B]">
            {lang === "en"
              ? "Pin essential Duas for exams, tahajjud, and daily protection."
              : "পরীক্ষা, তাহাজ্জুদ ও দৈনন্দিন নিরাপত্তার গুরুত্বপূর্ণ দোয়াগুলো সংরক্ষণ করুন।"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
          className="btn-primary px-4 py-2 text-xs"
        >
          {showForm ? (
            <>
              <X className="w-3.5 h-3.5" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              Add Dua
            </>
          )}
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Dua Title *
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Dua for Focus & Memory"
                className="input-minimal text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-minimal text-xs"
              >
                {CATEGORIES.filter((c) => c !== "all").map((c) => (
                  <option key={c} value={c}>
                    {c.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Arabic Text
            </label>
            <textarea
              dir="rtl"
              rows={2}
              value={arabicText}
              onChange={(e) => setArabicText(e.target.value)}
              placeholder="رَبِّ زِدْنِي عِلْمًا"
              className="input-minimal font-arabic text-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Transliteration
              </label>
              <input
                value={transliteration}
                onChange={(e) => setTransliteration(e.target.value)}
                placeholder="Rabbi zidni 'ilma"
                className="input-minimal text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Bangla Meaning
              </label>
              <input
                value={meaningBn}
                onChange={(e) => setMeaningBn(e.target.value)}
                placeholder="হে আমার রব, আমার জ্ঞান বৃদ্ধি করুন।"
                className="input-minimal text-xs font-bangla"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                English Meaning
              </label>
              <input
                value={meaningEn}
                onChange={(e) => setMeaningEn(e.target.value)}
                placeholder="My Lord, increase me in knowledge."
                className="input-minimal text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="accent-[#16A34A]"
              />
              <span>Pin to top</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-4 py-1.5 text-xs disabled:opacity-60"
              >
                {saving ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>{editingId ? "Update Dua" : "Save Dua"}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilterCat(c)}
            className={`px-2.5 py-1 text-[11px] font-mono font-bold uppercase border cursor-pointer transition-colors ${
              filterCat === c
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white text-[#52525B] border-[#E4E4DF] hover:border-[#111111]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Duas Grid */}
      {visibleDuas.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#52525B] border border-dashed border-[#E4E4DF]">
          No Duas in this category yet. Click <strong>Add Dua</strong> to save your first one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleDuas.map((dua) => (
            <div
              key={dua.id}
              className={`p-4 flex flex-col justify-between ${
                dua.isPinned
                  ? "border-2 border-[#111111] bg-[#FBFBF8] shadow-[3px_3px_0px_#16A34A]"
                  : "border border-[#E4E4DF] bg-white"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-white border border-[#E4E4DF] text-[#52525B]">
                      {dua.category}
                    </span>
                    <h4 className="text-sm font-extrabold text-[#111111] mt-1.5">
                      {dua.title}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void togglePin(dua)}
                      title={dua.isPinned ? "Unpin" : "Pin"}
                      className={`p-1.5 border cursor-pointer ${
                        dua.isPinned
                          ? "bg-[#FACC15] border-[#111111] text-[#111111]"
                          : "bg-white border-[#E4E4DF] text-[#52525B] hover:border-[#111111]"
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(dua)}
                      title="Edit"
                      className="p-1.5 bg-white border border-[#E4E4DF] text-[#52525B] hover:border-[#111111] hover:text-[#111111] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteDua(dua.id)}
                      title="Delete"
                      className="p-1.5 bg-white border border-[#E4E4DF] text-[#52525B] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {dua.arabicText && (
                  <p
                    dir="rtl"
                    className="font-arabic text-2xl leading-loose text-right text-[#111111] mt-3"
                  >
                    {dua.arabicText}
                  </p>
                )}

                {dua.transliteration && (
                  <p className="text-xs italic text-[#52525B] mt-2">
                    {dua.transliteration}
                  </p>
                )}

                {dua.meaningBn && (
                  <p className="text-xs font-bangla text-[#111111] mt-2">
                    {dua.meaningBn}
                  </p>
                )}

                {dua.meaningEn && (
                  <p className="text-xs text-[#52525B] mt-1">{dua.meaningEn}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
