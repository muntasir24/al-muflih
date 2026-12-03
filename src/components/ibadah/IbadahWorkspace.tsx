"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  HeartHandshake,
  RotateCcw,
  Plus,
  Minus,
  AlertCircle,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import { computeIbadahScore, PRAYER_KEYS } from "@/lib/ibadah/scoring";
import { detectHijriPrompts } from "@/lib/ibadah/aladhan";
import { useIbadahSync } from "@/lib/ibadah/useIbadahSync";
import {
  createEmptyIbadahLog,
  type ActivityScoreDTO,
  AlAdhanDayData,
  DuaDTO,
  FastingType,
  IbadahLogDTO,
  IbadahSettingsSnapshot,
  PrayerKey,
  PrayerStatus,
  QuranLogDTO,
} from "@/lib/ibadah/types";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { PrayerTimesBanner } from "./PrayerTimesBanner";
import { IbadahHeatmap } from "./IbadahHeatmap";
import { QuranReaderSection } from "./QuranReaderSection";
import { DuaVaultSection } from "./DuaVaultSection";

interface IbadahWorkspaceProps {
  todayLogical: string;
  settings: IbadahSettingsSnapshot;
  initialLog: IbadahLogDTO;
  initialScores: ActivityScoreDTO[];
  initialQuranLogs: QuranLogDTO[];
  initialDuas: DuaDTO[];
  initialCalendarDays: Record<string, AlAdhanDayData> | null;
}

const PRAYER_LABELS: Record<PrayerKey, { en: string; bn: string }> = {
  fajr: { en: "Fajr", bn: "ফজর" },
  dhuhr: { en: "Dhuhr", bn: "যোহর" },
  asr: { en: "Asr", bn: "আসর" },
  maghrib: { en: "Maghrib", bn: "মাগরিব" },
  isha: { en: "Isha", bn: "ইশা" },
};

const STATUS_OPTIONS: Array<{
  value: Exclude<PrayerStatus, "none">;
  label: string;
  short: string;
  activeClass: string;
}> = [
  {
    value: "masjid",
    label: "Masjid",
    short: "Masjid",
    activeClass: "bg-[#16A34A] text-white border-[#111111]",
  },
  {
    value: "on_time",
    label: "On Time",
    short: "On Time",
    activeClass: "bg-[#111111] text-white border-[#111111]",
  },
  {
    value: "qada",
    label: "Qada",
    short: "Qada",
    activeClass: "bg-[#FACC15] text-[#111111] border-[#111111]",
  },
  {
    value: "missed",
    label: "Missed",
    short: "Missed",
    activeClass: "bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]",
  },
];

function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function IbadahWorkspace({
  todayLogical,
  settings,
  initialLog,
  initialScores,
  initialQuranLogs,
  initialDuas,
  initialCalendarDays,
}: IbadahWorkspaceProps) {
  const { lang } = useUiLanguage();

  // Heatmap scores map (live-updated on every save without reloading)
  const [scoresMap, setScoresMap] = useState<Record<string, ActivityScoreDTO>>(
    () => {
      const m: Record<string, ActivityScoreDTO> = {};
      for (const s of initialScores) {
        m[s.logDate] = s;
      }
      return m;
    }
  );

  const handleScoreUpdated = useCallback((score: ActivityScoreDTO) => {
    setScoresMap((prev) => ({
      ...prev,
      [score.logDate]: score,
    }));
  }, []);

  const {
    log,
    syncStatus,
    errorMessage,
    queuePatch,
    flushNow,
    replaceActiveLog,
  } = useIbadahSync({
    initialLog,
    onScoreUpdated: handleScoreUpdated,
  });

  const [selectedDate, setSelectedDate] = useState(todayLogical);
  const [loadingDate, setLoadingDate] = useState(false);
  const [sunnahExpanded, setSunnahExpanded] = useState(false);
  const [bottomTab, setBottomTab] = useState<"quran" | "duas">("quran");
  const [quranSurah, setQuranSurah] = useState<number>(
    settings.quranBookmarkSurah || 67
  );
  const [quranPage, setQuranPage] = useState<number>(() =>
    Math.max(1, Math.ceil((settings.quranBookmarkAyah || 1) / 10))
  );
  const bottomSectionRef = useRef<HTMLDivElement | null>(null);
  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [includeDuasInReset, setIncludeDuasInReset] = useState(false);
  const [resettingScope, setResettingScope] = useState<"day" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [resetGeneration, setResetGeneration] = useState(0);

  async function handleResetDb(scope: "day" | "all") {
    setResettingScope(scope);
    setResetFeedback(null);
    try {
      const payload =
        scope === "day"
          ? { scope: "day", logDate: selectedDate }
          : { scope: "all", includeDuas: includeDuasInReset };

      const res = await fetch("/api/ibadah/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error("Could not reset Ibadah data.");
      }

      if (scope === "day") {
        replaceActiveLog(createEmptyIbadahLog(selectedDate));
        setScoresMap((prev) => {
          const next = { ...prev };
          delete next[selectedDate];
          return next;
        });
        setResetFeedback(`Cleared ${selectedDate} from Neon PostgreSQL.`);
      } else {
        setSelectedDate(todayLogical);
        replaceActiveLog(createEmptyIbadahLog(todayLogical));
        setScoresMap({});
        setQuranSurah(1);
        setQuranPage(1);
        setResetGeneration((g) => g + 1);
        setResetPanelOpen(false);
        setResetFeedback(
          includeDuasInReset
            ? "All Ibadah logs, heatmap scores, Quran logs & Duas wiped from Neon DB."
            : "All Ibadah logs, heatmap scores & Quran logs wiped from Neon DB."
        );
      }
    } catch (err) {
      setResetFeedback(
        err instanceof Error ? err.message : "Reset failed."
      );
    } finally {
      setResettingScope(null);
    }
  }

  // AlAdhan monthly calendar state (with localStorage cache for 0ms repeat loads)
  const [calendarDays, setCalendarDays] = useState<
    Record<string, AlAdhanDayData>
  >(initialCalendarDays ?? {});
  const [failedMonths, setFailedMonths] = useState<Record<string, boolean>>({});

  const selectedMonthKey = selectedDate.slice(0, 7);
  const loadingTimes =
    !calendarDays[selectedDate] && !failedMonths[selectedMonthKey];

  useEffect(() => {
    if (calendarDays[selectedDate] || failedMonths[selectedMonthKey]) {
      return;
    }

    const [yStr, mStr] = selectedDate.split("-");
    const year = Number(yStr);
    const month = Number(mStr);
    const cacheKey = `al-muflih-aladhan-${year}-${month}-${settings.city}-${settings.madhab}-${settings.calculationMethod}`;

    let cancelled = false;

    async function loadMonth() {
      await Promise.resolve();
      if (cancelled) return;
      // Check browser localStorage cache first (0ms)
      try {
        const cached = window.localStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as Record<string, AlAdhanDayData>;
          if (parsed && parsed[selectedDate]) {
            if (!cancelled) {
              setCalendarDays((prev) => ({ ...prev, ...parsed }));
            }
            return;
          }
        }
      } catch {
        // ignore storage errors
      }

      try {
        const res = await fetch(
          `/api/ibadah/prayer-times?year=${year}&month=${month}&city=${encodeURIComponent(
            settings.city
          )}&country=${encodeURIComponent(settings.country)}&method=${
            settings.calculationMethod
          }&madhab=${settings.madhab}`
        );
        if (!res.ok) throw new Error("Prayer times fetch failed");
        const data = (await res.json()) as {
          days?: Record<string, AlAdhanDayData>;
        };
        if (cancelled) return;
        if (data?.days) {
          setCalendarDays((prev) => ({ ...prev, ...data.days }));
          try {
            window.localStorage.setItem(cacheKey, JSON.stringify(data.days));
          } catch {
            // ignore quota errors
          }
        } else {
          setFailedMonths((prev) => ({ ...prev, [selectedMonthKey]: true }));
        }
      } catch {
        if (!cancelled) {
          setFailedMonths((prev) => ({ ...prev, [selectedMonthKey]: true }));
        }
      }
    }

    void loadMonth();

    return () => {
      cancelled = true;
    };
  }, [
    selectedDate,
    selectedMonthKey,
    calendarDays,
    failedMonths,
    settings.city,
    settings.country,
    settings.calculationMethod,
    settings.madhab,
  ]);

  const activeDayPrayerData = calendarDays[selectedDate] ?? null;
  const todayPrayerData = calendarDays[todayLogical] ?? activeDayPrayerData;

  const hijriPrompts = useMemo(
    () =>
      detectHijriPrompts(
        activeDayPrayerData,
        settings.ramadanMode,
        selectedDate
      ),
    [activeDayPrayerData, settings.ramadanMode, selectedDate]
  );

  const hasQuranToday = useMemo(
    () => initialQuranLogs.some((q) => q.logDate === selectedDate),
    [initialQuranLogs, selectedDate]
  );

  const scoreBreakdown = useMemo(
    () =>
      computeIbadahScore(
        log,
        {
          istighfarTarget: settings.istighfarTarget,
          duroodTarget: settings.duroodTarget,
        },
        hasQuranToday
      ),
    [log, settings.istighfarTarget, settings.duroodTarget, hasQuranToday]
  );

  // Switch active date (for heatmap backfill or prev/next navigation)
  const handleSelectDate = useCallback(
    async (nextDate: string) => {
      if (nextDate === selectedDate || nextDate > todayLogical) return;
      setSelectedDate(nextDate);
      setLoadingDate(true);
      try {
        const res = await fetch(
          `/api/ibadah/log?date=${encodeURIComponent(nextDate)}`
        );
        if (res.ok) {
          const data = (await res.json()) as { log: IbadahLogDTO };
          replaceActiveLog(data.log);
        }
      } finally {
        setLoadingDate(false);
      }
    },
    [selectedDate, todayLogical, replaceActiveLog]
  );

  function jumpToSurah(surah: number, page = 1) {
    setBottomTab("quran");
    setQuranSurah(surah);
    setQuranPage(page);
    setTimeout(() => {
      bottomSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

  const istighfarPct = Math.min(
    100,
    Math.round((log.istighfarCount / Math.max(1, settings.istighfarTarget)) * 100)
  );
  const duroodPct = Math.min(
    100,
    Math.round((log.duroodCount / Math.max(1, settings.duroodTarget)) * 100)
  );

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Header + Date Switcher + Live Sync Pill */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="badge-emerald text-[11px] font-mono px-2.5 py-0.5">
            {lang === "en" ? "DAILY IBADAH • MODULE 01" : "দৈনিক ইবাদাহ • মডিউল ০১"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-2">
            {lang === "en"
              ? "Salah, Adhkar & Quran Tracker"
              : "সালাত, যিকির ও কুরআন ট্র্যাকার"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Switcher */}
          <div className="inline-flex items-center border-2 border-[#111111] bg-white">
            <button
              type="button"
              onClick={() => void handleSelectDate(addDaysIso(selectedDate, -1))}
              className="p-2 hover:bg-[#F4F4F0] cursor-pointer"
              title="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3 py-1.5 text-xs font-mono font-bold text-[#111111] border-x border-[#E4E4DF] flex items-center gap-2">
              {loadingDate && <AlMuflihSpinner size="xs" />}
              <span>{selectedDate}</span>
              {selectedDate === todayLogical && (
                <span className="text-[10px] text-[#16A34A]">TODAY</span>
              )}
            </div>
            <button
              type="button"
              disabled={selectedDate >= todayLogical}
              onClick={() => void handleSelectDate(addDaysIso(selectedDate, 1))}
              className="p-2 hover:bg-[#F4F4F0] disabled:opacity-30 cursor-pointer"
              title="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Real-time Sync Pill */}
          <div className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-mono font-bold border border-[#E4E4DF] bg-white min-w-[115px] justify-center">
            {syncStatus === "saving" || syncStatus === "pending" ? (
              <AlMuflihSpinner size="xs" label="Saving..." />
            ) : syncStatus === "error" ? (
              <button
                type="button"
                onClick={() => void flushNow(false)}
                className="inline-flex items-center gap-1 text-[#DC2626] cursor-pointer"
                title={errorMessage ?? "Click to retry"}
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Retry Save</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#15803D]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>{syncStatus === "saved" ? "Saved" : "Synced"}</span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Hijri Auto-Prompts (Jumu'ah, Ayyam al-Beed, Mon/Thu Fasting, Ramadan Mode) */}
      {(hijriPrompts.isFriday ||
        hijriPrompts.isAyyamAlBeed ||
        hijriPrompts.isMonOrThu ||
        hijriPrompts.isRamadan) && (
        <section className="card-crisp bg-[#FFFDF0] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {hijriPrompts.isRamadan && (
                <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                  ★ RAMADAN MODE ACTIVE
                </span>
              )}
              {hijriPrompts.isFriday && (
                <span className="badge-yellow text-[10px] font-mono px-2.5 py-0.5 border border-[#111111]">
                  JUMU&apos;AH MUBARAK
                </span>
              )}
              {hijriPrompts.isAyyamAlBeed && (
                <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                  AYYAM AL-BEED (WHITE DAYS)
                </span>
              )}
              {hijriPrompts.isMonOrThu && !hijriPrompts.isRamadan && (
                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 bg-white border border-[#111111]">
                  SUNNAH FASTING DAY (MON/THU)
                </span>
              )}
            </div>

            {(hijriPrompts.isRamadan ||
              hijriPrompts.isAyyamAlBeed ||
              hijriPrompts.isMonOrThu) && (
              <button
                type="button"
                onClick={() => {
                  const targetFast: FastingType = hijriPrompts.isRamadan
                    ? "ramadan"
                    : hijriPrompts.isAyyamAlBeed
                    ? "ayyam_al_beed"
                    : "mon_thu";
                  queuePatch({
                    fastingType:
                      log.fastingType === targetFast ? "none" : targetFast,
                  });
                }}
                className={`px-3 py-1 text-xs font-bold border-2 cursor-pointer transition-colors ${
                  log.fastingType !== "none"
                    ? "bg-[#16A34A] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                }`}
              >
                {log.fastingType !== "none"
                  ? `✓ Fasting Logged (${log.fastingType.replaceAll("_", " ")})`
                  : "+ Mark Fasting Today (+15 Bonus)"}
              </button>
            )}
          </div>

          {hijriPrompts.isFriday && (
            <div className="pt-2 border-t border-[#E4E4DF] grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { key: "ghusl", label: "Ghusl & Cleanliness" },
                  { key: "surahKahf", label: "Surah Al-Kahf" },
                  { key: "earlyMasjid", label: "Early to Masjid" },
                  { key: "extraDurood", label: "Extra Durood" },
                ] as const
              ).map((item) => {
                const checked = Boolean(log.jumuahChecklist?.[item.key]);
                return (
                  <label
                    key={item.key}
                    className={`flex items-center gap-2 px-3 py-2 border text-xs font-semibold cursor-pointer ${
                      checked
                        ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                        : "bg-white border-[#E4E4DF] text-[#111111]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        queuePatch({
                          jumuahChecklist: { [item.key]: !checked },
                        })
                      }
                      className="accent-[#16A34A]"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Live AlAdhan Prayer Times + Next Salah Focus Window + Last Third Tahajjud Countdown */}
      <PrayerTimesBanner
        todayData={todayPrayerData}
        loadingTimes={loadingTimes}
        settings={settings}
        tahajjudDone={log.tahajjudDone}
        onToggleTahajjud={() =>
          queuePatch({
            tahajjudDone: !log.tahajjudDone,
            hijriDate: activeDayPrayerData?.hijriFormatted ?? log.hijriDate,
          })
        }
      />

      {/* Main 2-Column Core Workspace: 5 Wakt Fast Logger + Surahs & Rapid-Tap Adhkar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT (7 cols): End-of-Day Fast 5 Wakt Namaz + Expandable Sunnah / Witr / Duha / Qada */}
        <div className="lg:col-span-7 card-crisp p-5 sm:p-6 bg-white space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
                {lang === "en" ? "5 WAKT FARD SALAH" : "৫ ওয়াক্ত ফরজ সালাত"}
              </span>
              <h2 className="text-xl font-extrabold text-[#111111] mt-0.5 flex items-center gap-2">
                <span>
                  {scoreBreakdown.fardCompletedCount}/5{" "}
                  {lang === "en" ? "Completed" : "সম্পন্ন"}
                </span>
                {scoreBreakdown.tierAchieved === "bonus" ? (
                  <span className="badge-emerald text-[10px] font-mono px-2 py-0.5">
                    ★ BONUS TIER
                  </span>
                ) : scoreBreakdown.tierAchieved === "base" ? (
                  <span className="badge-yellow text-[10px] font-mono px-2 py-0.5 border border-[#111111]">
                    BASE TIER ✓
                  </span>
                ) : null}
              </h2>
            </div>

            {/* Prominent 1-Tap End-of-Day Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  queuePatch(
                    {
                      markAllFiveStatus: "on_time",
                      hijriDate:
                        activeDayPrayerData?.hijriFormatted ?? log.hijriDate,
                    },
                    120
                  )
                }
                className="btn-primary px-4 py-2 text-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {lang === "en"
                    ? "Yes, Done All 5 Wakt"
                    : "হ্যাঁ, ৫ ওয়াক্ত সম্পন্ন"}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  queuePatch(
                    {
                      markAllFiveStatus: "masjid",
                      hijriDate:
                        activeDayPrayerData?.hijriFormatted ?? log.hijriDate,
                    },
                    120
                  )
                }
                className="btn-secondary px-3 py-2 text-xs"
                title="Mark all 5 Fard prayers in Masjid/Jama'at"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>All 5 Masjid</span>
              </button>
            </div>
          </div>

          {/* Per-Prayer Instant Toggles */}
          <div className="space-y-2.5">
            {PRAYER_KEYS.map((key) => {
              const current = log[key];
              const meta = PRAYER_LABELS[key];
              return (
                <div
                  key={key}
                  className="p-3 border border-[#E4E4DF] bg-[#FBFBF8] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2.5 h-2.5 border border-[#111111] ${
                        current === "masjid"
                          ? "bg-[#16A34A]"
                          : current === "on_time"
                          ? "bg-[#111111]"
                          : current === "qada"
                          ? "bg-[#FACC15]"
                          : current === "missed"
                          ? "bg-[#DC2626]"
                          : "bg-white"
                      }`}
                    />
                    <span className="text-sm font-extrabold text-[#111111] min-w-[76px]">
                      {lang === "en" ? meta.en : meta.bn}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 flex-1 sm:max-w-sm">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = current === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            queuePatch(
                              {
                                [key]: active ? "none" : opt.value,
                                hijriDate:
                                  activeDayPrayerData?.hijriFormatted ??
                                  log.hijriDate,
                              },
                              160
                            )
                          }
                          className={`py-1.5 px-2 text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
                            active
                              ? opt.activeClass
                              : "bg-white text-[#52525B] border-[#E4E4DF] hover:border-[#111111] hover:text-[#111111]"
                          }`}
                        >
                          {opt.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expandable Sunnah Rawatib, Witr, Duha, Fasting & Qada Counter */}
          <div className="border-t border-[#E4E4DF] pt-4">
            <button
              type="button"
              onClick={() => setSunnahExpanded((p) => !p)}
              className="w-full flex items-center justify-between text-xs font-mono font-bold text-[#111111] cursor-pointer py-1"
            >
              <span>
                {lang === "en"
                  ? `SUNNAH RAWATIB (${scoreBreakdown.sunnahCount}/5) · WITR · DUHA · QADA COUNTER`
                  : `সুন্নাহ রাওয়াতিব (${scoreBreakdown.sunnahCount}/৫) · বিতর · দুহা · কাযা কাউন্টার`}
              </span>
              {sunnahExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {sunnahExpanded && (
              <div className="mt-4 space-y-4">
                {/* Sunnah Rawatib */}
                <div>
                  <div className="text-[11px] font-mono uppercase text-[#52525B] mb-2">
                    Sunnah Rawatib (+2 bonus pts each)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { key: "fajrPre", label: "2 before Fajr" },
                        { key: "dhuhrPre", label: "4 before Dhuhr" },
                        { key: "dhuhrPost", label: "2 after Dhuhr" },
                        { key: "maghribPost", label: "2 after Maghrib" },
                        { key: "ishaPost", label: "2 after Isha" },
                      ] as const
                    ).map((s) => {
                      const active = Boolean(log.sunnahRawatib[s.key]);
                      return (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() =>
                            queuePatch({
                              sunnahRawatib: { [s.key]: !active },
                            })
                          }
                          className={`px-3 py-2 text-xs font-bold border text-left cursor-pointer transition-colors ${
                            active
                              ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                              : "bg-[#FBFBF8] border-[#E4E4DF] text-[#111111] hover:border-[#111111]"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Witr, Duha & Qada Counter */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => queuePatch({ witrDone: !log.witrDone })}
                    className={`p-3 border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      log.witrDone
                        ? "bg-[#ECFDF3] border-2 border-[#16A34A] text-[#15803D]"
                        : "bg-white border-[#111111] text-[#111111] hover:bg-[#FBFBF8]"
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>{log.witrDone ? "✓ Witr Done" : "Witr (+5)"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => queuePatch({ duhaDone: !log.duhaDone })}
                    className={`p-3 border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                      log.duhaDone
                        ? "bg-[#ECFDF3] border-2 border-[#16A34A] text-[#15803D]"
                        : "bg-white border-[#111111] text-[#111111] hover:bg-[#FBFBF8]"
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>{log.duhaDone ? "✓ Duha Done" : "Duha (+5)"}</span>
                  </button>

                  {/* Atomic Qada Completed Counter */}
                  <div className="p-2.5 border border-[#111111] bg-[#FBFBF8] flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-[#111111]">
                      QADA: {log.qadaCompletedCount}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => queuePatch({ qadaDelta: -1 }, 250)}
                        className="w-7 h-7 border border-[#111111] bg-white hover:bg-[#F4F4F0] flex items-center justify-center cursor-pointer"
                        aria-label="Decrease Qada count"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => queuePatch({ qadaDelta: 1 }, 250)}
                        className="w-7 h-7 border border-[#111111] bg-[#16A34A] text-white hover:bg-[#15803D] flex items-center justify-center cursor-pointer"
                        aria-label="Increase Qada count"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Fasting Selector */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E4DF]">
                  <span className="text-[11px] font-mono uppercase text-[#52525B]">
                    Fasting Log (+15 Bonus)
                  </span>
                  <select
                    value={log.fastingType}
                    onChange={(e) =>
                      queuePatch({
                        fastingType: e.target.value as FastingType,
                      })
                    }
                    className="input-minimal text-xs font-mono max-w-[200px] py-1.5"
                  >
                    <option value="none">Not Fasting</option>
                    <option value="ramadan">Ramadan Fast</option>
                    <option value="mon_thu">Mon / Thu Sunnah</option>
                    <option value="ayyam_al_beed">Ayyam al-Beed</option>
                    <option value="nafl">Nafl / Qada Fast</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT (5 cols): Must-Do Daily Surahs + 60fps Rapid-Tap Adhkar + Two-Tier Score Card */}
        <div className="lg:col-span-5 space-y-5">
          {/* Must-Do Daily Surahs */}
          <div className="card-crisp p-5 bg-white">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E4DF]">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
                  {lang === "en" ? "MUST-DO DAILY SURAHS" : "প্রতিদিনের জরুরি সূরা"}
                </span>
                <h3 className="text-base font-extrabold text-[#111111]">
                  {scoreBreakdown.surahCount}/3{" "}
                  {lang === "en" ? "Recited" : "তিলাওয়াত সম্পন্ন"}
                </h3>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {[
                {
                  key: "surahMulk" as const,
                  checked: log.surahMulk,
                  title: "Surah Al-Mulk",
                  sub: "Surah 67 · Protection in the grave",
                  surahNum: 67,
                  page: 1,
                },
                {
                  key: "surahMuminun" as const,
                  checked: log.surahMuminun,
                  title: "Surah Al-Mu'minun",
                  sub: "Surah 23 · The Successful Believers",
                  surahNum: 23,
                  page: 1,
                },
                {
                  key: "baqarahLast2" as const,
                  checked: log.baqarahLast2,
                  title: "Last 2 Ayahs of Al-Baqarah",
                  sub: "Surah 2:285–286 · Night sufficiency",
                  surahNum: 2,
                  page: 29,
                },
              ].map((s) => (
                <div
                  key={s.key}
                  className={`p-3 border flex items-center justify-between gap-2 transition-colors ${
                    s.checked
                      ? "bg-[#ECFDF3] border-[#16A34A]"
                      : "bg-[#FBFBF8] border-[#E4E4DF]"
                  }`}
                >
                  <label className="flex items-center gap-3 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={s.checked}
                      onChange={() =>
                        queuePatch({ [s.key]: !s.checked }, 160)
                      }
                      className="w-4 h-4 accent-[#16A34A] shrink-0"
                    />
                    <div>
                      <div className="text-xs font-extrabold text-[#111111]">
                        {s.title}
                      </div>
                      <div className="text-[11px] text-[#52525B]">{s.sub}</div>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => jumpToSurah(s.surahNum, s.page)}
                    className="px-2 py-1 text-[10px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer transition-colors shrink-0"
                  >
                    READ
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 60fps Rapid-Tap Adhkar Counters (Istighfar & Durood) */}
          <div className="card-crisp p-5 bg-white space-y-4">
            <div className="pb-3 border-b border-[#E4E4DF]">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
                {lang === "en"
                  ? "RAPID-TAP ADHKAR (RACE-CONDITION SAFE)"
                  : "দ্রুত ট্যাপ যিকির কাউন্টার"}
              </span>
              <h3 className="text-base font-extrabold text-[#111111]">
                Istighfar &amp; Durood
              </h3>
            </div>

            {/* Istighfar */}
            <div className="p-3.5 bg-[#FBFBF8] border border-[#E4E4DF] space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-extrabold text-[#111111]">
                  Astaghfirullah (Istighfar)
                </span>
                <span className="font-mono text-sm font-extrabold text-[#16A34A]">
                  {log.istighfarCount}{" "}
                  <span className="text-xs text-[#52525B] font-normal">
                    / {settings.istighfarTarget}
                  </span>
                </span>
              </div>
              <div className="h-2 w-full bg-white border border-[#111111] overflow-hidden">
                <div
                  className="h-full bg-[#16A34A] transition-all duration-150"
                  style={{ width: `${istighfarPct}%` }}
                />
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => queuePatch({ istighfarDelta: 1 }, 350)}
                  className="col-span-2 btn-primary py-2 text-xs select-none"
                >
                  +1 Tap
                </button>
                <button
                  type="button"
                  onClick={() => queuePatch({ istighfarDelta: 10 }, 350)}
                  className="btn-secondary py-2 text-xs font-mono select-none"
                >
                  +10
                </button>
                <button
                  type="button"
                  onClick={() => queuePatch({ istighfarDelta: 33 }, 350)}
                  className="btn-secondary py-2 text-xs font-mono select-none"
                >
                  +33
                </button>
                <button
                  type="button"
                  onClick={() => queuePatch({ istighfarCount: 0 }, 200)}
                  title="Reset Istighfar"
                  className="border border-[#E4E4DF] bg-white hover:border-[#111111] flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#52525B]" />
                </button>
              </div>
            </div>

            {/* Durood */}
            <div className="p-3.5 bg-[#FBFBF8] border border-[#E4E4DF] space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-extrabold text-[#111111]">
                  Durood Ibrahim / Salawat
                </span>
                <span className="font-mono text-sm font-extrabold text-[#16A34A]">
                  {log.duroodCount}{" "}
                  <span className="text-xs text-[#52525B] font-normal">
                    / {settings.duroodTarget}
                  </span>
                </span>
              </div>
              <div className="h-2 w-full bg-white border border-[#111111] overflow-hidden">
                <div
                  className="h-full bg-[#16A34A] transition-all duration-150"
                  style={{ width: `${duroodPct}%` }}
                />
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => queuePatch({ duroodDelta: 1 }, 350)}
                  className="col-span-2 btn-primary py-2 text-xs select-none"
                >
                  +1 Tap
                </button>
                <button
                  type="button"
                  onClick={() => queuePatch({ duroodDelta: 10 }, 350)}
                  className="btn-secondary py-2 text-xs font-mono select-none"
                >
                  +10
                </button>
                <button
                  type="button"
                  onClick={() => queuePatch({ duroodDelta: 33 }, 350)}
                  className="btn-secondary py-2 text-xs font-mono select-none"
                >
                  +33
                </button>
                <button
                  type="button"
                  onClick={() => queuePatch({ duroodCount: 0 }, 200)}
                  title="Reset Durood"
                  className="border border-[#E4E4DF] bg-white hover:border-[#111111] flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#52525B]" />
                </button>
              </div>
            </div>

            {/* Two-Tier Goal Summary Strip */}
            <div className="pt-2 border-t border-[#E4E4DF] flex items-center justify-between text-xs font-mono">
              <span className="text-[#52525B]">
                BASE:{" "}
                <strong className="text-[#111111]">
                  {scoreBreakdown.ibadahPoints} pts
                </strong>
              </span>
              <span className="text-[#52525B]">
                BONUS:{" "}
                <strong className="text-[#16A34A]">
                  +{scoreBreakdown.bonusPoints} pts
                </strong>
              </span>
              <span className="font-bold text-[#111111]">
                TIER: {scoreBreakdown.tierAchieved.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Ibadah Contribution Heatmap + Forgiving Streak + Low-Energy Mode */}
      <IbadahHeatmap
        scoresMap={scoresMap}
        todayLogical={todayLogical}
        selectedDate={selectedDate}
        onSelectDate={(d) => void handleSelectDate(d)}
        dayMode={log.dayMode}
        onToggleLowEnergy={() =>
          queuePatch({
            dayMode: log.dayMode === "low_energy" ? "normal" : "low_energy",
          })
        }
      />

      {/* Tabbed Bottom Section: Quran with Meaning & Personal Dua Vault */}
      <section ref={bottomSectionRef} className="space-y-4">
        <div className="inline-flex border-2 border-[#111111] bg-white">
          <button
            type="button"
            onClick={() => setBottomTab("quran")}
            className={`px-4 py-2.5 text-xs font-mono font-bold uppercase inline-flex items-center gap-2 cursor-pointer transition-colors ${
              bottomTab === "quran"
                ? "bg-[#111111] text-white"
                : "bg-white text-[#52525B] hover:text-[#111111]"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>
              {lang === "en" ? "Quran with Meaning" : "অর্থসহ কুরআন"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setBottomTab("duas")}
            className={`px-4 py-2.5 text-xs font-mono font-bold uppercase inline-flex items-center gap-2 cursor-pointer transition-colors border-l-2 border-[#111111] ${
              bottomTab === "duas"
                ? "bg-[#111111] text-white"
                : "bg-white text-[#52525B] hover:text-[#111111]"
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            <span>
              {lang === "en"
                ? `Dua Vault (${initialDuas.length})`
                : `দোয়া ভল্ট (${initialDuas.length})`}
            </span>
          </button>
        </div>

        {bottomTab === "quran" ? (
          <QuranReaderSection
            key={`quran-${resetGeneration}`}
            settings={settings}
            activeDate={selectedDate}
            initialLogs={resetGeneration > 0 ? [] : initialQuranLogs}
            surah={quranSurah}
            page={quranPage}
            onChangeSurahPage={(s, p) => {
              setQuranSurah(s);
              setQuranPage(p);
            }}
            onScoreUpdated={handleScoreUpdated}
          />
        ) : (
          <DuaVaultSection
            key={`duas-${resetGeneration}`}
            initialDuas={resetGeneration > 0 && includeDuasInReset ? [] : initialDuas}
          />
        )}
      </section>

      {/* Testing & Database Reset Controls */}
      <section className="card-crisp p-4 sm:p-5 bg-[#FBFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              DATABASE RESET • TESTING CONTROLS
            </span>
            <p className="text-xs text-[#52525B] mt-0.5">
              Clear today&apos;s entries or wipe all Ibadah test data directly from Neon PostgreSQL 18.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => void handleResetDb("day")}
              className="btn-outline-ink px-3 py-1.5 text-xs disabled:opacity-50"
            >
              {resettingScope === "day" ? (
                <AlMuflihSpinner size="xs" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>Reset {selectedDate}</span>
            </button>

            <button
              type="button"
              disabled={resettingScope !== null}
              onClick={() => setResetPanelOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-[#DC2626] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All Ibadah (DB)</span>
            </button>
          </div>
        </div>

        {resetPanelOpen && (
          <div className="mt-4 pt-4 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FEF2F2] p-3.5 border border-[#DC2626]">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#B91C1C]">
                This permanently deletes all daily_ibadah_logs, quran_logs, and Ibadah heatmap scores in Neon Postgres.
              </p>
              <label className="inline-flex items-center gap-2 text-xs text-[#111111] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDuasInReset}
                  onChange={(e) => setIncludeDuasInReset(e.target.checked)}
                  className="accent-[#DC2626]"
                />
                <span>Also delete all saved Duas in dua_vault</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResetPanelOpen(false)}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resettingScope !== null}
                onClick={() => void handleResetDb("all")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-[#DC2626] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer disabled:opacity-60"
              >
                {resettingScope === "all" ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Wipe DB</span>
              </button>
            </div>
          </div>
        )}

        {resetFeedback && (
          <p className="mt-3 text-xs font-mono font-bold text-[#15803D]">
            ✓ {resetFeedback}
          </p>
        )}
      </section>
    </main>
  );
}
