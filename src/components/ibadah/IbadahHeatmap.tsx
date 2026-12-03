"use client";

import { useMemo } from "react";
import {
  Flame,
  ShieldCheck,
  BatteryLow,
  CalendarDays,
  Sparkles,
} from "lucide-react";
import {
  computeForgivingStreak,
  computeMuminunStreak,
  getHeatmapLevel,
  getMuminunHeatmapLevel,
  MUMINUN_TOTAL,
} from "@/lib/ibadah/scoring";
import type {
  ActivityScoreDTO,
  DayMode,
  MuminunHistoryPoint,
} from "@/lib/ibadah/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface IbadahHeatmapProps {
  scoresMap: Record<string, ActivityScoreDTO>;
  muminunMap: Record<string, MuminunHistoryPoint>;
  todayLogical: string;
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  dayMode: DayMode;
  onToggleLowEnergy: () => void;
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "#F1F2EE",
  1: "#BBF7D0",
  2: "#4ADE80",
  3: "#16A34A",
  4: "#14532D",
};

function addDaysUtc(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function IbadahHeatmap({
  scoresMap,
  muminunMap,
  todayLogical,
  selectedDate,
  onSelectDate,
  dayMode,
  onToggleLowEnergy,
}: IbadahHeatmapProps) {
  const { lang } = useUiLanguage();

  const streak = useMemo(
    () => computeForgivingStreak(Object.values(scoresMap), todayLogical),
    [scoresMap, todayLogical]
  );

  const muminunStreak = useMemo(
    () => computeMuminunStreak(Object.values(muminunMap), todayLogical),
    [muminunMap, todayLogical]
  );

  const weeks = useMemo(() => {
    const totalDays = 112;
    const startDate = addDaysUtc(todayLogical, -(totalDays - 1));
    const [sy, sm, sd] = startDate.split("-").map(Number);
    const startDow = new Date(Date.UTC(sy, sm - 1, sd)).getUTCDay();
    const paddedStart = addDaysUtc(startDate, -startDow);

    const grid: Array<Array<{ date: string; inRange: boolean }>> = [];
    let cursor = paddedStart;
    while (cursor <= todayLogical) {
      const col: Array<{ date: string; inRange: boolean }> = [];
      for (let r = 0; r < 7; r++) {
        col.push({
          date: cursor,
          inRange: cursor >= startDate && cursor <= todayLogical,
        });
        cursor = addDaysUtc(cursor, 1);
      }
      grid.push(col);
    }
    return grid;
  }, [todayLogical]);

  const selectedScore = scoresMap[selectedDate];
  const selectedMuminun = muminunMap[selectedDate];
  const isLowEnergy = dayMode === "low_energy";

  return (
    <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {/* HEATMAP 1: Overall Ibadah Contribution Heatmap */}
      <div className="card-crisp p-5 bg-white flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#52525B]">
                {lang === "en"
                  ? "HEATMAP 01 • OVERALL IBADAH (16 WEEKS)"
                  : "হিটম্যাপ ০১ • সার্বিক ইবাদাহ (১৬ সপ্তাহ)"}
              </span>
              <h3 className="text-base font-extrabold text-[#111111] mt-0.5">
                {lang === "en"
                  ? "Salah & Consistency Grid"
                  : "সালাত ও ধারাবাহিকতা গ্রিড"}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#ECFDF3] border-2 border-[#111111] text-xs font-mono font-bold text-[#111111]">
                <Flame className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>{streak.currentStreak}d</span>
                <span className="text-[#52525B] font-normal">
                  (Best {streak.bestStreak}d)
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleLowEnergy}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold border-2 cursor-pointer transition-colors ${
                  isLowEnergy
                    ? "bg-[#FACC15] text-[#111111] border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
                }`}
              >
                <BatteryLow className="w-3.5 h-3.5" />
                <span>{isLowEnergy ? "Low-Energy: ON" : "Low-Energy"}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto pb-2">
            <div className="inline-flex gap-1 min-w-max">
              {weeks.map((col, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-1">
                  {col.map((cell) => {
                    if (!cell.inRange) {
                      return (
                        <div key={cell.date} className="w-3.5 h-3.5 opacity-0" />
                      );
                    }
                    const sc = scoresMap[cell.date];
                    const lvl = getHeatmapLevel(sc);
                    const isSelected = cell.date === selectedDate;
                    const isToday = cell.date === todayLogical;
                    const pts = sc ? sc.ibadahPoints + sc.bonusPoints : 0;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => onSelectDate(cell.date)}
                        title={`${cell.date} • ${pts} pts • Tier: ${
                          sc?.tierAchieved ?? "none"
                        }`}
                        style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                        className={`w-3.5 h-3.5 cursor-pointer transition-transform hover:scale-125 ${
                          isSelected
                            ? "ring-2 ring-[#111111] ring-offset-1"
                            : isToday
                            ? "border-2 border-[#111111]"
                            : "border border-[#E4E4DF]"
                        }`}
                        aria-label={`${cell.date}: ${pts} points`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#52525B]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            {streak.graceUsedRecently ? "Grace Active" : "Never Miss Twice"} ·{" "}
            {selectedScore
              ? `${selectedScore.ibadahPoints + selectedScore.bonusPoints} pts`
              : "0 pts"}
          </span>
          <div className="flex items-center gap-1">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                className="w-2.5 h-2.5 border border-[#E4E4DF] inline-block"
              />
            ))}
            <span>Bonus</span>
          </div>
        </div>
      </div>

      {/* HEATMAP 2: Dedicated Surah Al-Mu'minun (23:1–11) Covenant Heatmap */}
      <div className="card-crisp p-5 bg-white flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#16A34A] font-bold">
                {lang === "en"
                  ? "HEATMAP 02 • SURAH AL-MU'MINUN (23:1–11)"
                  : "হিটম্যাপ ০২ • সূরা আল-মুমিনুন (২৩:১–১১)"}
              </span>
              <h3 className="text-base font-extrabold text-[#111111] mt-0.5">
                {lang === "en"
                  ? "Al-Firdaws Covenant Grid"
                  : "জান্নাতুল ফিরদাউস অঙ্গীকার গ্রিড"}
              </h3>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFDF0] border-2 border-[#111111] text-xs font-mono font-bold text-[#111111]">
              <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>{muminunStreak.currentStreak}d</span>
              <span className="text-[#52525B] font-normal">
                (Best {muminunStreak.bestStreak}d)
              </span>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto pb-2">
            <div className="inline-flex gap-1 min-w-max">
              {weeks.map((col, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-1">
                  {col.map((cell) => {
                    if (!cell.inRange) {
                      return (
                        <div key={cell.date} className="w-3.5 h-3.5 opacity-0" />
                      );
                    }
                    const mm = muminunMap[cell.date];
                    const cnt = mm?.completedCount ?? 0;
                    const lvl = getMuminunHeatmapLevel(cnt);
                    const isSelected = cell.date === selectedDate;
                    const isToday = cell.date === todayLogical;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => onSelectDate(cell.date)}
                        title={`${cell.date} • Surah Al-Mu'minun: ${cnt}/${MUMINUN_TOTAL}`}
                        style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                        className={`w-3.5 h-3.5 cursor-pointer transition-transform hover:scale-125 ${
                          isSelected
                            ? "ring-2 ring-[#111111] ring-offset-1"
                            : isToday
                            ? "border-2 border-[#111111]"
                            : "border border-[#E4E4DF]"
                        }`}
                        aria-label={`${cell.date}: ${cnt} of ${MUMINUN_TOTAL} Al-Mu'minun qualities`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#52525B]">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="w-3.5 h-3.5 text-[#111111]" />
            <span>
              {selectedDate}:{" "}
              <strong className="text-[#111111]">
                {selectedMuminun?.completedCount ?? 0}/{MUMINUN_TOTAL}
              </strong>
            </span>
            {selectedDate !== todayLogical && (
              <button
                type="button"
                onClick={() => onSelectDate(todayLogical)}
                className="ml-1 text-[#16A34A] font-bold hover:underline cursor-pointer"
              >
                Today
              </button>
            )}
          </span>
          <div className="flex items-center gap-1">
            <span>0/6</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                className="w-2.5 h-2.5 border border-[#E4E4DF] inline-block"
              />
            ))}
            <span>6/6</span>
          </div>
        </div>
      </div>
    </section>
  );
}
