"use client";

import { useMemo } from "react";
import {
  Sparkles,
  ShieldCheck,
  BatteryLow,
  CalendarDays,
} from "lucide-react";
import {
  computeMuminunStreak,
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

  const selectedMuminun = muminunMap[selectedDate];
  const selectedScore = scoresMap[selectedDate];
  const isLowEnergy = dayMode === "low_energy";

  return (
    <section className="card-crisp p-5 sm:p-6 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#16A34A] font-bold">
            {lang === "en"
              ? "SURAH AL-MU'MINUN (23:1–11) • DAILY COVENANT HEATMAP (16 WEEKS)"
              : "সূরা আল-মুমিনুন (২৩:১–১১) • দৈনিক হিটম্যাপ (১৬ সপ্তাহ)"}
          </span>
          <h3 className="text-lg font-extrabold text-[#111111] mt-0.5">
            {lang === "en"
              ? "Al-Firdaws Covenant & Ibadah Grid"
              : "জান্নাতুল ফিরদাউস অঙ্গীকার ও ইবাদাহ গ্রিড"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF0] border-2 border-[#111111] text-xs font-mono font-bold text-[#111111]">
            <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>{muminunStreak.currentStreak}d</span>
            <span className="text-[#52525B] font-normal">
              (Best {muminunStreak.bestStreak}d)
            </span>
          </div>

          <div
            title="Never Miss Twice: 1 missed day does not break your streak."
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FBFBF8] border border-[#E4E4DF] text-[11px] font-mono text-[#52525B]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {muminunStreak.graceUsedRecently
                ? "Grace Active"
                : "Never Miss Twice"}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLowEnergy}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border-2 cursor-pointer transition-colors ${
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
                const mm = muminunMap[cell.date];
                const sc = scoresMap[cell.date];
                const cnt = mm?.yesCount ?? 0;
                const pts = sc ? sc.ibadahPoints + sc.bonusPoints : 0;
                const lvl = getMuminunHeatmapLevel(cnt);
                const isSelected = cell.date === selectedDate;
                const isToday = cell.date === todayLogical;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => onSelectDate(cell.date)}
                    title={`${cell.date} • Al-Mu'minun: ${cnt}/${MUMINUN_TOTAL} • ${pts} pts`}
                    style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 cursor-pointer transition-transform hover:scale-125 ${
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

      <div className="mt-4 pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#52525B]">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5 text-[#111111]" />
          <span>
            Viewing: <strong className="text-[#111111]">{selectedDate}</strong>{" "}
            · {selectedMuminun?.yesCount ?? 0}/{MUMINUN_TOTAL} Al-Mu&apos;minun ·{" "}
            {selectedScore
              ? `${selectedScore.ibadahPoints + selectedScore.bonusPoints} pts`
              : "0 pts"}
          </span>
          {selectedDate !== todayLogical && (
            <button
              type="button"
              onClick={() => onSelectDate(todayLogical)}
              className="ml-1 text-[#16A34A] font-bold hover:underline cursor-pointer"
            >
              Jump to Today
            </button>
          )}
        </span>

        <div className="flex items-center gap-1.5 text-[11px]">
          <span>0/{MUMINUN_TOTAL}</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
              className="w-3 h-3 border border-[#E4E4DF] inline-block"
            />
          ))}
          <span>{MUMINUN_TOTAL}/{MUMINUN_TOTAL}</span>
        </div>
      </div>
    </section>
  );
}
