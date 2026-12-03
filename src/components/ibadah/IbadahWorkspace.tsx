"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  HeartHandshake,
  RotateCcw,
  AlertCircle,
  Trash2,
} from "lucide-react";
import {
  computeIbadahScore,
  computeMuminunStats,
  computeMuminunStreak,
  getSadaqahWindowInfo,
  MUMINUN_TOTAL,
} from "@/lib/ibadah/scoring";
import { detectHijriPrompts } from "@/lib/ibadah/aladhan";
import { useIbadahSync } from "@/lib/ibadah/useIbadahSync";
import {
  createEmptyIbadahLog,
  type ActivityScoreDTO,
  type AlAdhanDayData,
  type AuditAnswer,
  type DuaDTO,
  type FastingType,
  type IbadahLogDTO,
  type IbadahSettingsSnapshot,
  type MuminunAuditKey,
  type MuminunHistoryPoint,
  type PrayerKey,
  type QuranLogDTO,
} from "@/lib/ibadah/types";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { PrayerTimesBanner } from "./PrayerTimesBanner";
import { SurahMuminunAudit } from "./SurahMuminunAudit";
import { IbadahRatingChart } from "./IbadahRatingChart";
import { IbadahHeatmap } from "./IbadahHeatmap";
import { QuranReaderSection } from "./QuranReaderSection";
import { DuaVaultSection } from "./DuaVaultSection";

interface IbadahWorkspaceProps {
  todayLogical: string;
  settings: IbadahSettingsSnapshot;
  initialLog: IbadahLogDTO;
  initialScores: ActivityScoreDTO[];
  initialMuminunHistory: MuminunHistoryPoint[];
  initialRecentLogs: IbadahLogDTO[];
  initialQuranLogs: QuranLogDTO[];
  initialDuas: DuaDTO[];
  initialCalendarDays: Record<string, AlAdhanDayData> | null;
}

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
  initialMuminunHistory,
  initialRecentLogs,
  initialQuranLogs,
  initialDuas,
  initialCalendarDays,
}: IbadahWorkspaceProps) {
  const { lang } = useUiLanguage();

  const [lastSadaqahDate, setLastSadaqahDate] = useState<string | null>(
    settings.lastSadaqahDate
  );

  const [scoresMap, setScoresMap] = useState<Record<string, ActivityScoreDTO>>(
    () => {
      const m: Record<string, ActivityScoreDTO> = {};
      for (const s of initialScores) {
        m[s.logDate] = s;
      }
      return m;
    }
  );

  const [muminunMap, setMuminunMap] = useState<
    Record<string, MuminunHistoryPoint>
  >(() => {
    const m: Record<string, MuminunHistoryPoint> = {};
    for (const h of initialMuminunHistory) {
      m[h.logDate] = h;
    }
    return m;
  });

  const handleScoreUpdated = useCallback(
    (
      score: ActivityScoreDTO,
      muminunStats?: { yesCount: number; noCount: number; answeredCount: number },
      nextLastSadaqahDate?: string | null
    ) => {
      setScoresMap((prev) => ({
        ...prev,
        [score.logDate]: score,
      }));
      if (muminunStats) {
        setMuminunMap((prev) => ({
          ...prev,
          [score.logDate]: {
            logDate: score.logDate,
            yesCount: muminunStats.yesCount,
            noCount: muminunStats.noCount,
            answeredCount: muminunStats.answeredCount,
          },
        }));
      }
      if (nextLastSadaqahDate !== undefined) {
        setLastSadaqahDate(nextLastSadaqahDate);
      }
    },
    []
  );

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
  const [bottomTab, setBottomTab] = useState<"quran" | "duas">("quran");
  const [quranSurah, setQuranSurah] = useState<number>(
    settings.quranBookmarkSurah || 67
  );
  const [quranPage, setQuranPage] = useState<number>(() =>
    Math.max(1, Math.ceil((settings.quranBookmarkAyah || 1) / 10))
  );
  const bottomSectionRef = useRef<HTMLDivElement | null>(null);

  // Testing / DB Reset state
  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [includeDuasInReset, setIncludeDuasInReset] = useState(false);
  const [resettingScope, setResettingScope] = useState<"day" | "all" | null>(
    null
  );
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [resetGeneration, setResetGeneration] = useState(0);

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
    () =>
      resetGeneration === 0 &&
      initialQuranLogs.some((q) => q.logDate === selectedDate),
    [initialQuranLogs, selectedDate, resetGeneration]
  );

  const sadaqahActive = useMemo(
    () => getSadaqahWindowInfo(lastSadaqahDate, selectedDate).active,
    [lastSadaqahDate, selectedDate]
  );

  const [recentLogsMap, setRecentLogsMap] = useState<
    Record<string, IbadahLogDTO>
  >(() => {
    const m: Record<string, IbadahLogDTO> = {};
    for (const r of initialRecentLogs) {
      m[r.logDate] = r;
    }
    return m;
  });

  const effectiveLogsByDate = useMemo(
    () => ({
      ...recentLogsMap,
      [selectedDate]: log,
    }),
    [recentLogsMap, selectedDate, log]
  );

  const quranDatesSet = useMemo(() => {
    const s = new Set<string>();
    if (resetGeneration === 0) {
      for (const q of initialQuranLogs) {
        s.add(q.logDate);
      }
    }
    return s;
  }, [initialQuranLogs, resetGeneration]);

  const scoreBreakdown = useMemo(
    () =>
      computeIbadahScore(
        log,
        hasQuranToday,
        sadaqahActive,
        settings.ibadahScoringRules,
        selectedDate < todayLogical
      ),
    [
      log,
      hasQuranToday,
      sadaqahActive,
      settings.ibadahScoringRules,
      selectedDate,
      todayLogical,
    ]
  );

  // Live optimistic muminunMap for instant 60fps chart, heatmap & streak updates
  const effectiveMuminunMap = useMemo(() => {
    const liveStats = computeMuminunStats(log.muminunAudit, sadaqahActive);
    return {
      ...muminunMap,
      [selectedDate]: {
        logDate: selectedDate,
        yesCount: liveStats.yesCount,
        noCount: liveStats.noCount,
        answeredCount: liveStats.answeredCount,
      },
    };
  }, [muminunMap, selectedDate, log.muminunAudit, sadaqahActive]);

  const effectiveScoresMap = useMemo(() => {
    const existing = scoresMap[selectedDate];
    return {
      ...scoresMap,
      [selectedDate]: {
        logDate: selectedDate,
        ibadahPoints: scoreBreakdown.ibadahPoints,
        studyPoints: existing?.studyPoints ?? 0,
        bonusPoints: scoreBreakdown.bonusPoints,
        totalPoints:
          scoreBreakdown.ibadahPoints +
          (existing?.studyPoints ?? 0) +
          scoreBreakdown.bonusPoints,
        tierAchieved: scoreBreakdown.tierAchieved,
      },
    };
  }, [scoresMap, selectedDate, scoreBreakdown]);

  const muminunStreakInfo = useMemo(
    () => computeMuminunStreak(Object.values(effectiveMuminunMap), todayLogical),
    [effectiveMuminunMap, todayLogical]
  );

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

  function handleSetMuminunAnswer(key: MuminunAuditKey, val: AuditAnswer) {
    if (key === "monthlySadaqah") {
      if (val === "yes") setLastSadaqahDate(selectedDate);
      else if (val === "no") setLastSadaqahDate(null);
    }

    if (key === "khushuSalah") {
      if (val === "yes") {
        // Pressing YES on Ayah 2 immediately marks all 5 Wakt as prayed on time!
        queuePatch(
          {
            muminunAudit: { khushuSalah: "yes" },
            markAllFiveStatus: "on_time",
            hijriDate: activeDayPrayerData?.hijriFormatted ?? log.hijriDate,
          },
          140
        );
        return;
      }
      if (val === "no") {
        // Pressing NO opens the inline 5-Salah picker so user can pick which ones were prayed/missed
        queuePatch(
          {
            muminunAudit: { khushuSalah: "no" },
            hijriDate: activeDayPrayerData?.hijriFormatted ?? log.hijriDate,
          },
          140
        );
        return;
      }
    }

    queuePatch(
      {
        muminunAudit: { [key]: val },
        hijriDate: activeDayPrayerData?.hijriFormatted ?? log.hijriDate,
      },
      140
    );
  }

  function handleTogglePrayerFromAyah2(prayer: PrayerKey, prayed: boolean) {
    queuePatch(
      {
        [prayer]: prayed ? "on_time" : "missed",
        hijriDate: activeDayPrayerData?.hijriFormatted ?? log.hijriDate,
      },
      140
    );
  }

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
        setMuminunMap((prev) => {
          const next = { ...prev };
          delete next[selectedDate];
          return next;
        });
        setRecentLogsMap((prev) => {
          const next = { ...prev };
          delete next[selectedDate];
          return next;
        });
        if (lastSadaqahDate === selectedDate) {
          setLastSadaqahDate(null);
        }
        setResetFeedback(`Cleared ${selectedDate} from Neon PostgreSQL.`);
      } else {
        setSelectedDate(todayLogical);
        replaceActiveLog(createEmptyIbadahLog(todayLogical));
        setScoresMap({});
        setMuminunMap({});
        setRecentLogsMap({});
        setLastSadaqahDate(null);
        setQuranSurah(1);
        setQuranPage(1);
        setResetGeneration((g) => g + 1);
        setResetPanelOpen(false);
        setResetFeedback(
          includeDuasInReset
            ? "All Ibadah logs, heatmaps, rating history, Quran logs & Duas wiped from Neon DB."
            : "All Ibadah logs, heatmaps, rating history & Quran logs wiped from Neon DB."
        );
      }
    } catch (err) {
      setResetFeedback(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResettingScope(null);
    }
  }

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
              ? "Al-Mu'minun Covenant & Daily Ibadah"
              : "সূরা আল-মুমিনুন ও দৈনিক ইবাদাহ"}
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

      {/* Hijri Auto-Prompts */}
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
                  { key: "extraDurood", label: "Extra Salawat" },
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

      {/* CENTERPIECE: Compact Surah Al-Mu'minun (23:1–11) Daily Activity & Salah Tracker */}
      <SurahMuminunAudit
        log={log}
        lastSadaqahDate={lastSadaqahDate}
        customQuestions={settings.muminunQuestions}
        muminunStreak={muminunStreakInfo.currentStreak}
        onSetAnswer={handleSetMuminunAnswer}
        onTogglePrayer={handleTogglePrayerFromAyah2}
      />

      {/* Compact Must-Do Daily Surahs + Daily Scoreboard Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 card-crisp p-4 sm:p-5 bg-white">
          <div className="flex items-center justify-between pb-3 border-b border-[#E4E4DF]">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              {lang === "en"
                ? `MUST-DO DAILY SURAHS (${scoreBreakdown.surahCount}/3)`
                : `প্রতিদিনের জরুরি সূরা (${scoreBreakdown.surahCount}/৩)`}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                key: "surahMulk" as const,
                checked: log.surahMulk,
                title: "Surah Al-Mulk",
                sub: "Surah 67",
                surahNum: 67,
                page: 1,
              },
              {
                key: "surahMuminun" as const,
                checked: log.surahMuminun,
                title: "Surah Al-Mu'minun",
                sub: "Surah 23",
                surahNum: 23,
                page: 1,
              },
              {
                key: "baqarahLast2" as const,
                checked: log.baqarahLast2,
                title: "Al-Baqarah Last 2",
                sub: "2:285–286",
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
                <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={s.checked}
                    onChange={() => queuePatch({ [s.key]: !s.checked }, 160)}
                    className="w-4 h-4 accent-[#16A34A] shrink-0"
                  />
                  <div className="truncate">
                    <div className="text-xs font-extrabold text-[#111111] truncate">
                      {s.title}
                    </div>
                    <div className="text-[10px] font-mono text-[#52525B]">
                      {s.sub}
                    </div>
                  </div>
                </label>
                <button
                  type="button"
                  onClick={() => jumpToSurah(s.surahNum, s.page)}
                  className="px-2 py-1 text-[10px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer shrink-0"
                >
                  READ
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 card-crisp p-4 sm:p-5 bg-white flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-[#E4E4DF]">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#52525B]">
              TODAY&apos;S SCORE
            </span>
            <span className="font-mono text-xs font-extrabold text-[#16A34A]">
              {scoreBreakdown.ibadahPoints + scoreBreakdown.bonusPoints} PTS
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono my-3">
            <div className="p-2 bg-[#FBFBF8] border border-[#E4E4DF]">
              <div className="text-base font-extrabold text-[#111111]">
                {scoreBreakdown.fardCompletedCount}/5
              </div>
              <div className="text-[10px] text-[#52525B]">WAKT</div>
            </div>
            <div className="p-2 bg-[#FBFBF8] border border-[#E4E4DF]">
              <div className="text-base font-extrabold text-[#16A34A]">
                {scoreBreakdown.muminunYesCount}/{MUMINUN_TOTAL}
              </div>
              <div className="text-[10px] text-[#52525B]">MU&apos;MINUN</div>
            </div>
            <div className="p-2 bg-[#FBFBF8] border border-[#E4E4DF]">
              <div className="text-base font-extrabold text-[#111111]">
                {scoreBreakdown.tierAchieved.toUpperCase()}
              </div>
              <div className="text-[10px] text-[#52525B]">TIER</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#52525B]">
            <span>BASE: {scoreBreakdown.ibadahPoints}</span>
            <span className="text-[#16A34A] font-bold">
              BONUS: +{scoreBreakdown.bonusPoints}
            </span>
          </div>
        </div>
      </section>

      {/* Codeforces-Style 30-Day Rating Graph (Starts at 600 + Clickable Point Breakdown) */}
      <IbadahRatingChart
        logsByDate={effectiveLogsByDate}
        quranDates={quranDatesSet}
        lastSadaqahDate={lastSadaqahDate}
        scoringRules={settings.ibadahScoringRules}
        todayLogical={todayLogical}
        selectedDate={selectedDate}
        onSelectDate={(d) => void handleSelectDate(d)}
      />

      {/* Dual Heatmaps: 1. Overall Ibadah + 2. Surah Al-Mu'minun Covenant */}
      <IbadahHeatmap
        scoresMap={effectiveScoresMap}
        muminunMap={effectiveMuminunMap}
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
            initialDuas={
              resetGeneration > 0 && includeDuasInReset ? [] : initialDuas
            }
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
