"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Trash2,
  Plus,
} from "lucide-react";
import { SURAHS } from "@/lib/ibadah/surahs";
import type {
  ActivityScoreDTO,
  IbadahSettingsSnapshot,
  QuranLogDTO,
} from "@/lib/ibadah/types";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface QuranVerse {
  verseNumber: number;
  verseKey: string;
  arabic: string;
  bangla: string;
  english: string;
}

interface QuranReaderSectionProps {
  settings: IbadahSettingsSnapshot;
  activeDate: string;
  initialLogs: QuranLogDTO[];
  surah: number;
  page: number;
  onChangeSurahPage: (nextSurah: number, nextPage: number) => void;
  onScoreUpdated: (score: ActivityScoreDTO) => void;
}

const PER_PAGE = 10;

interface LoadedVersesState {
  key: string;
  verses: QuranVerse[];
  totalPages: number;
  error: string | null;
}

export function QuranReaderSection({
  settings,
  activeDate,
  initialLogs,
  surah,
  page,
  onChangeSurahPage,
  onScoreUpdated,
}: QuranReaderSectionProps) {
  const { lang } = useUiLanguage();

  const [bookmarkSurah, setBookmarkSurah] = useState<number>(
    settings.quranBookmarkSurah || 1
  );
  const [bookmarkAyah, setBookmarkAyah] = useState<number>(
    settings.quranBookmarkAyah || 1
  );

  const [showBn, setShowBn] = useState(true);
  const [showEn, setShowEn] = useState(true);

  const requestKey = `${surah}:${page}:${settings.quranTranslationBnId}:${settings.quranTranslationEnId}`;
  const [loaded, setLoaded] = useState<LoadedVersesState>({
    key: "",
    verses: [],
    totalPages: 1,
    error: null,
  });
  const [bookmarkSavedMsg, setBookmarkSavedMsg] = useState<string | null>(null);

  // Reflection log state
  const [logs, setLogs] = useState<QuranLogDTO[]>(initialLogs);
  const [ayahFromOverride, setAyahFromOverride] = useState<{
    key: string;
    value: number;
  } | null>(null);
  const [ayahToOverride, setAyahToOverride] = useState<{
    key: string;
    value: number;
  } | null>(null);
  const [reflectionLine, setReflectionLine] = useState("");
  const [savingLog, setSavingLog] = useState(false);
  const [logFeedback, setLogFeedback] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch(
      `/api/ibadah/quran?surah=${surah}&page=${page}&perPage=${PER_PAGE}&bnId=${settings.quranTranslationBnId}&enId=${settings.quranTranslationEnId}`,
      { signal: controller.signal }
    )
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Could not fetch Quran verses.");
        }
        return (await res.json()) as {
          verses: QuranVerse[];
          pagination: { total_pages: number };
        };
      })
      .then((data) => {
        setLoaded({
          key: requestKey,
          verses: data.verses ?? [],
          totalPages: Math.max(1, data.pagination?.total_pages ?? 1),
          error: null,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoaded({
          key: requestKey,
          verses: [],
          totalPages: 1,
          error: err instanceof Error ? err.message : "Failed to load Surah.",
        });
      });

    return () => {
      controller.abort();
    };
  }, [
    surah,
    page,
    requestKey,
    settings.quranTranslationBnId,
    settings.quranTranslationEnId,
  ]);

  const loadingVerses = loaded.key !== requestKey;
  const verses = loadingVerses ? [] : loaded.verses;
  const totalPages = loaded.totalPages;
  const readerError = loadingVerses ? null : loaded.error;

  const defaultFrom = verses[0]?.verseNumber ?? (page - 1) * PER_PAGE + 1;
  const defaultTo =
    verses[verses.length - 1]?.verseNumber ?? defaultFrom + PER_PAGE - 1;
  const ayahFrom =
    ayahFromOverride?.key === requestKey ? ayahFromOverride.value : defaultFrom;
  const ayahTo =
    ayahToOverride?.key === requestKey ? ayahToOverride.value : defaultTo;

  async function saveBookmark(surahNum: number, ayahNum: number) {
    setBookmarkSurah(surahNum);
    setBookmarkAyah(ayahNum);
    setBookmarkSavedMsg(null);
    try {
      const res = await fetch("/api/ibadah/quran-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surahNumber: surahNum, ayahNumber: ayahNum }),
      });
      if (res.ok) {
        setBookmarkSavedMsg(`Bookmarked ${surahNum}:${ayahNum}`);
        setTimeout(() => setBookmarkSavedMsg(null), 2500);
      }
    } catch {
      // ignore transient error
    }
  }

  async function handleSaveReflection(e: FormEvent) {
    e.preventDefault();
    setSavingLog(true);
    setLogFeedback(null);
    try {
      const res = await fetch("/api/ibadah/quran-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: activeDate,
          surahNumber: surah,
          ayahFrom,
          ayahTo,
          readWithMeaning: showBn || showEn,
          reflectionLine,
          updateBookmark: true,
        }),
      });
      if (!res.ok) throw new Error("Could not save reflection.");
      const data = (await res.json()) as {
        quranLog: QuranLogDTO;
        activityScore?: ActivityScoreDTO;
      };
      setLogs((prev) => [data.quranLog, ...prev]);
      setBookmarkSurah(surah);
      setBookmarkAyah(ayahTo);
      setReflectionLine("");
      setLogFeedback(
        lang === "en"
          ? "Reflection logged (+10 Bonus pts) & bookmark updated!"
          : "রিফ্লেকশন সেভ হয়েছে (+১০ বোনাস পয়েন্ট) এবং বুকমার্ক আপডেট হয়েছে!"
      );
      if (data.activityScore) {
        onScoreUpdated(data.activityScore);
      }
    } catch (err) {
      setLogFeedback(
        err instanceof Error ? err.message : "Failed to save Quran log."
      );
    } finally {
      setSavingLog(false);
    }
  }

  async function handleDeleteLog(id: string) {
    setLogs((prev) => prev.filter((item) => item.id !== id));
    await fetch(`/api/ibadah/quran-log?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  const currentSurahMeta = SURAHS.find((s) => s.number === surah) ?? SURAHS[0];

  return (
    <div className="space-y-6">
      {/* Reader Header Controls */}
      <div className="card-crisp p-5 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#16A34A]" />
            <div>
              <h3 className="text-base font-extrabold text-[#111111]">
                {lang === "en"
                  ? "Quran with Meaning (Quran.com v4)"
                  : "অর্থসহ কুরআন তিলাওয়াত"}
              </h3>
              <p className="text-[11px] font-mono text-[#52525B]">
                Bookmark: Surah {bookmarkSurah}:{bookmarkAyah}
                {bookmarkSavedMsg ? ` · ${bookmarkSavedMsg}` : ""}
              </p>
            </div>
          </div>

          {/* Quick Jump Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              {
                label: "Bookmark",
                s: bookmarkSurah,
                p: Math.max(1, Math.ceil(bookmarkAyah / PER_PAGE)),
              },
              { label: "Al-Mulk (67)", s: 67, p: 1 },
              { label: "Al-Mu'minun (23)", s: 23, p: 1 },
              { label: "Baqarah Last 2", s: 2, p: 29 },
              { label: "Al-Kahf (18)", s: 18, p: 1 },
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => onChangeSurahPage(q.s, q.p)}
                className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-[#FBFBF8] hover:bg-[#ECFDF3] hover:border-[#16A34A] cursor-pointer transition-colors"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* Surah Selector + Translation Toggles */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <select
              value={surah}
              onChange={(e) => onChangeSurahPage(Number(e.target.value), 1)}
              className="input-minimal font-mono text-xs max-w-xs"
            >
              {SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.nameEn} ({s.nameAr}) — {s.ayahs} ayahs
                </option>
              ))}
            </select>
            <span className="font-arabic text-xl text-[#111111] hidden sm:inline">
              {currentSurahMeta.nameAr}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <label className="inline-flex items-center gap-1.5 cursor-pointer px-2.5 py-1 border border-[#E4E4DF] bg-[#FBFBF8]">
              <input
                type="checkbox"
                checked={showBn}
                onChange={(e) => setShowBn(e.target.checked)}
                className="accent-[#16A34A]"
              />
              <span>বাংলা (Taisirul)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer px-2.5 py-1 border border-[#E4E4DF] bg-[#FBFBF8]">
              <input
                type="checkbox"
                checked={showEn}
                onChange={(e) => setShowEn(e.target.checked)}
                className="accent-[#16A34A]"
              />
              <span>EN (Saheeh)</span>
            </label>
          </div>
        </div>

        {/* Verses List */}
        <div className="mt-5">
          {loadingVerses ? (
            <div className="py-12 flex justify-center">
              <AlMuflihSpinner
                size="md"
                label={`Loading Surah ${currentSurahMeta.nameEn}...`}
              />
            </div>
          ) : readerError ? (
            <div className="p-4 bg-[#FEF2F2] border border-[#DC2626] text-xs text-[#B91C1C]">
              {readerError}
            </div>
          ) : (
            <div className="divide-y divide-[#E4E4DF] border-t border-b border-[#E4E4DF]">
              {verses.map((v) => {
                const isBookmarked =
                  bookmarkSurah === surah && bookmarkAyah === v.verseNumber;
                return (
                  <div key={v.verseKey} className="py-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#FBFBF8] border border-[#111111]">
                        {v.verseKey}
                      </span>
                      <button
                        type="button"
                        onClick={() => void saveBookmark(surah, v.verseNumber)}
                        className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 border cursor-pointer transition-colors ${
                          isBookmarked
                            ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                            : "bg-white border-[#E4E4DF] text-[#52525B] hover:border-[#111111] hover:text-[#111111]"
                        }`}
                      >
                        <Bookmark className="w-3 h-3" />
                        {isBookmarked ? "Bookmarked" : "Bookmark"}
                      </button>
                    </div>

                    <p
                      dir="rtl"
                      className="font-arabic text-2xl sm:text-[28px] leading-[2.1] text-right text-[#111111]"
                    >
                      {v.arabic}
                    </p>

                    {showBn && v.bangla && (
                      <p className="font-bangla text-sm text-[#111111] leading-relaxed bg-[#FBFBF8] px-3 py-2 border-l-2 border-[#16A34A]">
                        {v.bangla}
                      </p>
                    )}

                    {showEn && v.english && (
                      <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                        {v.english}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              disabled={page <= 1 || loadingVerses}
              onClick={() => onChangeSurahPage(surah, Math.max(1, page - 1))}
              className="btn-outline-ink px-3 py-1.5 text-xs disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="font-mono text-xs text-[#52525B]">
              Page <strong className="text-[#111111]">{page}</strong> of{" "}
              {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loadingVerses}
              onClick={() =>
                onChangeSurahPage(surah, Math.min(totalPages, page + 1))
              }
              className="btn-outline-ink px-3 py-1.5 text-xs disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 1-Line Daily Reflection Logger */}
      <div className="card-crisp p-5 bg-white">
        <h4 className="text-sm font-extrabold text-[#111111]">
          {lang === "en"
            ? "Log Today's Quran Reading & 1-Line Reflection"
            : "আজকের কুরআন তিলাওয়াত ও ১-লাইনের রিফ্লেকশন"}
        </h4>
        <form onSubmit={handleSaveReflection} className="mt-3 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Ayah From
              </label>
              <input
                type="number"
                min={1}
                max={currentSurahMeta.ayahs}
                value={ayahFrom}
                onChange={(e) =>
                  setAyahFromOverride({
                    key: requestKey,
                    value: Number(e.target.value) || 1,
                  })
                }
                className="input-minimal font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                Ayah To
              </label>
              <input
                type="number"
                min={1}
                max={currentSurahMeta.ayahs}
                value={ayahTo}
                onChange={(e) =>
                  setAyahToOverride({
                    key: requestKey,
                    value: Number(e.target.value) || 1,
                  })
                }
                className="input-minimal font-mono text-xs"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
                1-Line Reflection (Optional)
              </label>
              <input
                type="text"
                value={reflectionLine}
                onChange={(e) => setReflectionLine(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "What ayah touched your heart today?"
                    : "কোন আয়াতটি আজ মনে দাগ কাটল?"
                }
                className="input-minimal text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="submit"
              disabled={savingLog}
              className="btn-primary px-4 py-2 text-xs disabled:opacity-60"
            >
              {savingLog ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>
                {savingLog ? "Saving..." : "Log Reading & Reflection (+10 pts)"}
              </span>
            </button>
            {logFeedback && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {logFeedback}
              </span>
            )}
          </div>
        </form>

        {logs.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#E4E4DF] space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
              Recent Reflections ({logs.length})
            </div>
            {logs.slice(0, 6).map((item) => {
              const sm = SURAHS.find((s) => s.number === item.surahNumber);
              return (
                <div
                  key={item.id}
                  className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-mono font-bold text-[#111111]">
                      {item.logDate} · Surah {sm?.nameEn ?? item.surahNumber} (
                      {item.surahNumber}:{item.ayahFrom}–{item.ayahTo})
                    </div>
                    {item.reflectionLine && (
                      <p className="text-xs text-[#52525B] mt-1 font-bangla">
                        {item.reflectionLine}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteLog(item.id)}
                    title="Delete entry"
                    className="text-[#52525B] hover:text-[#DC2626] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
