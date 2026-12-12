"use client";

import { useMemo } from "react";
import { Flame, ShieldCheck, CalendarDays } from "lucide-react";
import {
  addDaysIso,
  computeStudyHeatmapAndStreak,
} from "@/lib/syllabus/scoring";
import type {
  DailyStudyTaskDTO,
  StudyExamAttemptSummaryDTO,
  StudyScoringRules,
  SyllabusNodeDTO,
} from "@/lib/syllabus/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface StudyHeatmapProps {
  nodes: SyllabusNodeDTO[];
  tasks: DailyStudyTaskDTO[];
  examAttempts?: StudyExamAttemptSummaryDTO[];
  scoringRules: StudyScoringRules;
  todayLogical: string;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "#F1F2EE",
  1: "#BBF7D0",
  2: "#4ADE80",
  3: "#16A34A",
  4: "#14532D",
};

export function StudyHeatmap({
  nodes,
  tasks,
  examAttempts = [],
  scoringRules,
  todayLogical,
  selectedDate,
  onSelectDate,
}: StudyHeatmapProps) {
  const { lang } = useUiLanguage();

  const stats = useMemo(
    () =>
      computeStudyHeatmapAndStreak({
        nodes,
        tasks,
        examAttempts,
        rules: scoringRules,
        todayLogical,
      }),
    [nodes, tasks, examAttempts, scoringRules, todayLogical]
  );

  const weeks = useMemo(() => {
    const totalDays = 112;
    const startDate = addDaysIso(todayLogical, -(totalDays - 1));
    const [sy, sm, sd] = startDate.split("-").map(Number);
    const startDow = new Date(Date.UTC(sy, sm - 1, sd)).getUTCDay();
    const paddedStart = addDaysIso(startDate, -startDow);

    const grid: Array<Array<{ date: string; inRange: boolean }>> = [];
    let cursor = paddedStart;
    while (cursor <= todayLogical) {
      const col: Array<{ date: string; inRange: boolean }> = [];
      for (let r = 0; r < 7; r++) {
        col.push({
          date: cursor,
          inRange: cursor >= startDate && cursor <= todayLogical,
        });
        cursor = addDaysIso(cursor, 1);
      }
      grid.push(col);
    }
    return grid;
  }, [todayLogical]);

  const selectedDay = stats.daysMap[selectedDate];

  return (
    <section className="card-crisp p-5 sm:p-6 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#16A34A] font-bold">
            {lang === "en"
              ? "DAILY STUDY CONSISTENCY HEATMAP (16 WEEKS)"
              : "দৈনিক পড়াশোনার ধারাবাহিকতা হিটম্যাপ (১৬ সপ্তাহ)"}
          </span>
          <h3 className="text-lg font-extrabold text-[#111111] mt-0.5">
            {lang === "en"
              ? "Study Activity & Streak Grid"
              : "স্টাডি অ্যাক্টিভিটি ও স্ট্রিক গ্রিড"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF0] border-2 border-[#111111] text-xs font-mono font-bold text-[#111111]">
            <Flame className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>{stats.currentStreak}d</span>
            <span className="text-[#52525B] font-normal">
              (Best {stats.bestStreak}d)
            </span>
          </div>

          <div
            title="Never Miss Twice: 1 missed day does not break your study streak."
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FBFBF8] border border-[#E4E4DF] text-[11px] font-mono text-[#52525B]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {stats.graceUsedRecently ? "Grace Active" : "Never Miss Twice"}
            </span>
          </div>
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
                const info = stats.daysMap[cell.date];
                const lvl = info?.level ?? 0;
                const isSelected = cell.date === selectedDate;
                const isToday = cell.date === todayLogical;
                const title = info
                  ? `${cell.date} • ${info.completedTasks}/${info.plannedTasks} todos • ${info.completedChunks} chunks • ${info.htmlUploads} HTML • ${info.examAttempts} exams • +${info.netPoints} pts`
                  : `${cell.date} • No study logged`;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => onSelectDate(cell.date)}
                    title={title}
                    style={{ backgroundColor: LEVEL_COLORS[lvl] }}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 cursor-pointer transition-transform hover:scale-125 ${
                      isSelected
                        ? "ring-2 ring-[#111111] ring-offset-1"
                        : isToday
                        ? "border-2 border-[#111111]"
                        : "border border-[#E4E4DF]"
                    }`}
                    aria-label={title}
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
            · {selectedDay?.completedTasks ?? 0}/{selectedDay?.plannedTasks ?? 0}{" "}
            todos · {selectedDay?.completedChunks ?? 0} chunks ·{" "}
            {selectedDay?.htmlUploads ?? 0} HTML ·{" "}
            {selectedDay?.examAttempts ?? 0} exams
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
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
              className="w-3 h-3 border border-[#E4E4DF] inline-block"
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
