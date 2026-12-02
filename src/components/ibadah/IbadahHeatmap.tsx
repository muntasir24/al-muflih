"use client";

import { useMemo } from "react";
import { Flame, ShieldCheck, BatteryLow, CalendarDays } from "lucide-react";
import {
  computeForgivingStreak,
  getHeatmapLevel,
} from "@/lib/ibadah/scoring";
import type { ActivityScoreDTO, DayMode } from "@/lib/ibadah/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface IbadahHeatmapProps {
  scoresMap: Record<string, ActivityScoreDTO>;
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

  // Build 16 weeks (112 days) ending on todayLogical, aligned by week columns (Sun..Sat)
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
  const isLowEnergy = dayMode === "low_energy";

  return (
    <section className="card-crisp p-5 sm:p-6 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4E4DF]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
            {lang === "en"
              ? "IBADAH CONTRIBUTION HEATMAP • LAST 16 WEEKS"
              : "ইবাদাহ ধারাবাহিকতা হিটম্যাপ • গত ১৬ সপ্তাহ"}
          </span>
          <h3 className="text-lg font-extrabold text-[#111111] mt-0.5">
            {lang === "en"
              ? "Consistency & Forgiving Streak"
              : "ধারাবাহিকতা ও ফরগিভিং স্ট্রিক"}
          </h3>
        </div>

        {/* Streak & Low-Energy Mode Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#ECFDF3] border-2 border-[#111111] text-xs font-mono font-bold text-[#111111]">
            <Flame className="w-4 h-4 text-[#16A34A]" />
            <span>{streak.currentStreak}d</span>
            <span className="text-[#52525B] font-normal">
              (Best {streak.bestStreak}d)
            </span>
          </div>

          <div
            title="Never Miss Twice: 1 missed day does not break your streak."
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#FBFBF8] border border-[#E4E4DF] text-[11px] font-mono text-[#52525B]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {streak.graceUsedRecently
                ? lang === "en"
                  ? "Grace Active (Don't miss twice)"
                  : "গ্রেস সক্রিয়"
                : lang === "en"
                ? "Never Miss Twice"
                : "কখনও পরপর ২ দিন নয়"}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLowEnergy}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer transition-colors ${
              isLowEnergy
                ? "bg-[#FACC15] text-[#111111] border-[#111111] shadow-[2px_2px_0px_#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            <BatteryLow className="w-3.5 h-3.5" />
            <span>
              {isLowEnergy
                ? lang === "en"
                  ? "Low-Energy Mode: ON"
                  : "লো-এনার্জি মোড: চালু"
                : lang === "en"
                ? "Low-Energy Mode"
                : "লো-এনার্জি মোড"}
            </span>
          </button>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="inline-flex gap-1.5 min-w-max">
          {weeks.map((col, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-1.5">
              {col.map((cell) => {
                if (!cell.inRange) {
                  return (
                    <div
                      key={cell.date}
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-0"
                    />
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
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 cursor-pointer transition-transform hover:scale-125 ${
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

      {/* Legend & Selected Day Inspector */}
      <div className="mt-4 pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-mono text-[#52525B]">
          <CalendarDays className="w-3.5 h-3.5 text-[#111111]" />
          <span>
            Viewing:{" "}
            <strong className="text-[#111111]">{selectedDate}</strong>
            {selectedDate === todayLogical ? " (Today)" : " (Backfill Mode)"}
          </span>
          {selectedScore && (
            <span className="px-2 py-0.5 bg-[#FBFBF8] border border-[#E4E4DF] text-[#111111]">
              {selectedScore.ibadahPoints + selectedScore.bonusPoints} pts ·{" "}
              {selectedScore.tierAchieved.toUpperCase()}
            </span>
          )}
          {selectedDate !== todayLogical && (
            <button
              type="button"
              onClick={() => onSelectDate(todayLogical)}
              className="text-[#16A34A] font-bold hover:underline cursor-pointer"
            >
              Jump to Today
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#52525B]">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
              className="w-3 h-3 border border-[#E4E4DF] inline-block"
            />
          ))}
          <span>Bonus</span>
        </div>
      </div>
    </section>
  );
}
