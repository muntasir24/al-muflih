"use client";

import { useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Flame, Sparkles, Trophy } from "lucide-react";
import {
  getBcsHeatmapLevel,
  type BcsHeatmapPayload,
  type OverallSyllabusBottle,
} from "@/lib/bcs/synergy-governor";

interface BcsDualProgressBottlesProps {
  todayDoneCount: number;
  todayTotalCount: number;
  todayDoneMins: number;
  todayTotalMins: number;
  overallBottle: OverallSyllabusBottle;
  isEn: boolean;
}

export function BcsDualProgressBottles({
  todayDoneCount,
  todayTotalCount,
  todayDoneMins,
  todayTotalMins,
  overallBottle,
  isEn,
}: BcsDualProgressBottlesProps) {
  const todayPct =
    todayTotalCount > 0
      ? Math.min(100, Math.round((todayDoneCount / todayTotalCount) * 100))
      : 0;
  const todayLeftPct = Math.max(0, 100 - todayPct);
  const todayLeftMins = Math.max(0, todayTotalMins - todayDoneMins);

  const visualOverallFillPct =
    overallBottle.completedPct > 0
      ? Math.max(4, Math.min(100, overallBottle.completedPct))
      : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Bottle 1: Today's Daily Routine Liquid Bottle */}
      <div className="p-4 bg-gradient-to-br from-[#F0FDF4] via-white to-[#ECFEFF] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block px-2 py-0.5 text-[10px] font-mono font-bold bg-[#16A34A] text-white">
              {isEn ? "TODAY'S ROUTINE BOTTLE" : "আজকের রুটিন বোতল"}
            </span>
            <h3 className="mt-1.5 text-base font-extrabold text-[#111111] font-bangla">
              {isEn
                ? "Daily Routine Fill Meter"
                : "আজকের পড়া কতটুকু শেষ হলো"}
            </h3>
          </div>
          <div className="text-right font-mono">
            <div className="text-2xl font-extrabold text-[#15803D]">
              {todayPct}%
            </div>
            <div className="text-[10px] font-bold text-[#52525B]">
              {todayLeftPct}% {isEn ? "LEFT" : "বাকি"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5">
          {/* Crisp Glass Bottle SVG/CSS Illustration */}
          <div className="shrink-0 flex flex-col items-center">
            {/* Bottle Cap */}
            <div className="w-8 h-2.5 bg-[#111111] border-x-2 border-t-2 border-[#111111]" />
            {/* Bottle Neck */}
            <div className="w-10 h-3 bg-white border-x-2 border-[#111111]" />
            {/* Bottle Body */}
            <div className="relative w-24 h-44 bg-white border-2 border-[#111111] rounded-b-xl rounded-t-md overflow-hidden shadow-[3px_3px_0px_#111111]">
              {/* Level Marks */}
              <div className="absolute inset-x-0 bottom-[75%] border-t border-dashed border-[#CBD5E1] z-10 pointer-events-none flex justify-end pr-1">
                <span className="text-[8px] font-mono text-[#64748B]">75%</span>
              </div>
              <div className="absolute inset-x-0 bottom-[50%] border-t border-dashed border-[#CBD5E1] z-10 pointer-events-none flex justify-end pr-1">
                <span className="text-[8px] font-mono text-[#64748B]">50%</span>
              </div>
              <div className="absolute inset-x-0 bottom-[25%] border-t border-dashed border-[#CBD5E1] z-10 pointer-events-none flex justify-end pr-1">
                <span className="text-[8px] font-mono text-[#64748B]">25%</span>
              </div>

              {/* Liquid Fill */}
              <div
                className="absolute inset-x-0 bottom-0 transition-all duration-500 ease-out border-t-2 border-[#111111]"
                style={{
                  height: `${todayPct}%`,
                  background:
                    todayPct >= 100
                      ? "linear-gradient(180deg, #FACC15 0%, #22C55E 40%, #15803D 100%)"
                      : "linear-gradient(180deg, #38BDF8 0%, #10B981 55%, #16A34A 100%)",
                }}
              >
                <div className="w-full h-1.5 bg-white/40" />
              </div>

              {/* Glass Shine */}
              <div className="absolute top-2 bottom-2 left-2 w-2 rounded-full bg-white/45 z-20 pointer-events-none" />

              {/* Center Overlay Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none">
                <span className="px-2 py-0.5 bg-white/90 border border-[#111111] text-xs font-mono font-extrabold text-[#111111]">
                  {todayDoneCount}/{todayTotalCount}
                </span>
              </div>
            </div>
          </div>

          {/* Right Summary Metrics */}
          <div className="flex-1 space-y-2.5 text-xs font-bangla">
            <div className="p-2.5 bg-white border border-[#111111] space-y-1">
              <div className="flex items-center justify-between font-mono font-bold">
                <span className="text-[#15803D]">
                  ✓ {isEn ? "Completed Today" : "আজ শেষ হয়েছে"}
                </span>
                <span className="text-[#111111]">
                  {todayDoneCount} / {todayTotalCount}{" "}
                  {isEn ? "tasks" : "টি ধাপ"}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#E2E8F0] border border-[#111111] overflow-hidden">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${todayPct}%`,
                    background:
                      "linear-gradient(90deg, #06B6D4 0%, #10B981 60%, #16A34A 100%)",
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="p-2 bg-[#ECFDF3] border border-[#16A34A]">
                <div className="text-[10px] text-[#15803D] font-bold">
                  {isEn ? "DONE TODAY" : "সম্পন্ন"}
                </div>
                <div className="text-sm font-extrabold text-[#111111]">
                  {todayDoneMins}m
                </div>
              </div>
              <div className="p-2 bg-[#FFFBEB] border border-[#F59E0B]">
                <div className="text-[10px] text-[#B45309] font-bold">
                  {isEn ? "LEFT TODAY" : "বাকি আজ"}
                </div>
                <div className="text-sm font-extrabold text-[#111111]">
                  {todayLeftMins}m
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#52525B] leading-snug">
              {todayPct >= 100
                ? isEn
                  ? "Alhamdulillah! Today's Smart Routine bottle is 100% full!"
                  : "আলহামদুলিল্লাহ! আজকের রুটিন বোতল ১০০% পূর্ণ হয়েছে!"
                : isEn
                ? "Tick off each routine step below (or finish tasks inside modules) to fill today's bottle!"
                : "নিচের স্মার্ট রুটিনের ধাপগুলো শেষ করে টিক দিন — সাথে সাথে বোতলটি ভরে উঠবে!"}
            </p>
          </div>
        </div>
      </div>

      {/* Bottle 2: 10-Month Full BCS Mastery Bottle (7 Colorful Layers) */}
      <div className="p-4 bg-gradient-to-br from-[#FAF5FF] via-white to-[#FFF7ED] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block px-2 py-0.5 text-[10px] font-mono font-bold bg-[#111111] text-[#FACC15]">
              {isEn ? "10-MONTH FULL BCS BOTTLE" : "১০ মাসের সম্পূর্ণ বিসিএস বোতল"}
            </span>
            <h3 className="mt-1.5 text-base font-extrabold text-[#111111] font-bangla">
              {isEn
                ? "Total Syllabus Completed vs Left"
                : "পুরো বিসিএস প্রস্তুতি (সম্পন্ন বনাম বাকি)"}
            </h3>
          </div>
          <div className="text-right font-mono">
            <div className="text-2xl font-extrabold text-[#7C3AED]">
              {overallBottle.completedPct}%
            </div>
            <div className="text-[10px] font-bold text-[#B45309]">
              {overallBottle.remainingPct}% {isEn ? "LEFT" : "বাকি"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-5">
          {/* Multi-Color Stacked Syllabus Bottle */}
          <div className="shrink-0 flex flex-col items-center">
            <div className="w-8 h-2.5 bg-[#111111] border-x-2 border-t-2 border-[#111111]" />
            <div className="w-10 h-3 bg-white border-x-2 border-[#111111]" />
            <div className="relative w-24 h-44 bg-white border-2 border-[#111111] rounded-b-xl rounded-t-md overflow-hidden shadow-[3px_3px_0px_#111111] flex flex-col justify-end">
              {/* Measurement Marks */}
              <div className="absolute inset-x-0 bottom-[75%] border-t border-dashed border-[#CBD5E1] z-10 pointer-events-none flex justify-end pr-1">
                <span className="text-[8px] font-mono text-[#64748B]">75%</span>
              </div>
              <div className="absolute inset-x-0 bottom-[50%] border-t border-dashed border-[#CBD5E1] z-10 pointer-events-none flex justify-end pr-1">
                <span className="text-[8px] font-mono text-[#64748B]">50%</span>
              </div>
              <div className="absolute inset-x-0 bottom-[25%] border-t border-dashed border-[#CBD5E1] z-10 pointer-events-none flex justify-end pr-1">
                <span className="text-[8px] font-mono text-[#64748B]">25%</span>
              </div>

              {/* Rainbow 7-Module Liquid Stack */}
              <div
                className="w-full flex flex-col-reverse overflow-hidden transition-all duration-700"
                style={{ height: `${visualOverallFillPct}%` }}
              >
                {overallBottle.layers.map((layer) => {
                  const shareOfFilled =
                    overallBottle.completedPct > 0
                      ? (layer.filledBottleContributionPct /
                          overallBottle.completedPct) *
                        100
                      : 0;
                  if (shareOfFilled <= 0) return null;
                  return (
                    <div
                      key={layer.id}
                      title={`${layer.labelEn}: ${layer.modulePct}%`}
                      style={{
                        height: `${shareOfFilled}%`,
                        backgroundColor: layer.colorHex,
                      }}
                      className="w-full min-h-[3px]"
                    />
                  );
                })}
                {overallBottle.completedPct === 0 && (
                  <div className="w-full h-full bg-[#E2E8F0]" />
                )}
              </div>

              {/* Glass Shine */}
              <div className="absolute top-2 bottom-2 left-2 w-2 rounded-full bg-white/45 z-20 pointer-events-none" />

              {/* Center Badge */}
              <div className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none">
                <span className="px-2 py-0.5 bg-white/95 border border-[#111111] text-[11px] font-mono font-extrabold text-[#111111]">
                  {overallBottle.completedPct}%
                </span>
              </div>
            </div>
          </div>

          {/* 7 Colorful Module Breakdown Bars */}
          <div className="flex-1 space-y-1.5 text-[11px]">
            {overallBottle.layers.map((layer) => (
              <div key={layer.id} className="space-y-0.5">
                <div className="flex items-center justify-between gap-1 font-bangla">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#111111] truncate">
                    <span
                      className="w-2.5 h-2.5 inline-block border border-[#111111] shrink-0"
                      style={{ backgroundColor: layer.colorHex }}
                    />
                    <span className="truncate">
                      {isEn ? layer.labelEn : layer.labelBn}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[#52525B] shrink-0">
                    {layer.modulePct}% · {layer.metricText}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#F1F5F9] border border-[#CBD5E1] overflow-hidden">
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${layer.modulePct}%`,
                      backgroundColor: layer.colorHex,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface BcsCodeforcesHeatmapProps {
  heatmap: BcsHeatmapPayload;
  isEn: boolean;
}

const CODEFORCES_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "#EBEDF0",
  1: "#9BE9A8",
  2: "#40C463",
  3: "#30A14E",
  4: "#216E39",
};

const MODULE_COLOR_BADGES: Record<string, string> = {
  Uttoron: "#10B981",
  Math: "#F59E0B",
  Constitution: "#8B5CF6",
  Vocab: "#06B6D4",
  Newspaper: "#EC4899",
  Maps: "#3B82F6",
  Speaking: "#F97316",
};

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function addDaysUtc(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function BcsCodeforcesHeatmap({
  heatmap,
  isEn,
}: BcsCodeforcesHeatmapProps) {
  const [selectedDate, setSelectedDate] = useState(heatmap.todayLogical);

  const { weeks, monthLabels } = useMemo(() => {
    const grid: Array<Array<{ date: string; isFuture: boolean }>> = [];
    const labels: Array<{ colIdx: number; label: string }> = [];
    let cursor = heatmap.gridStartDate;
    let lastMonth = -1;
    let colIdx = 0;

    while (cursor <= heatmap.gridEndDate && colIdx < 60) {
      const col: Array<{ date: string; isFuture: boolean }> = [];
      for (let r = 0; r < 7; r++) {
        if (r === 0) {
          const monthNum = Number(cursor.slice(5, 7)) - 1;
          if (monthNum !== lastMonth) {
            labels.push({
              colIdx,
              label: SHORT_MONTHS[monthNum] ?? "",
            });
            lastMonth = monthNum;
          }
        }
        col.push({
          date: cursor,
          isFuture: cursor > heatmap.todayLogical,
        });
        cursor = addDaysUtc(cursor, 1);
      }
      grid.push(col);
      colIdx += 1;
    }

    return { weeks: grid, monthLabels: labels };
  }, [heatmap.gridEndDate, heatmap.gridStartDate, heatmap.todayLogical]);

  const monthByCol = useMemo(() => {
    const map = new Map<number, string>();
    for (const m of monthLabels) {
      map.set(m.colIdx, m.label);
    }
    return map;
  }, [monthLabels]);

  const selectedDay = heatmap.daysMap[selectedDate];
  const isSelectedFuture = selectedDate > heatmap.todayLogical;

  return (
    <div className="p-4 sm:p-5 bg-white border-2 border-[#111111] shadow-[4px_4px_0px_#111111] space-y-4">
      {/* Codeforces Header + 4 Stat Pills */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-[#E4E4DF]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#15803D]">
            <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
            {isEn
              ? "CODEFORCES-STYLE DAILY ACTIVITY & 10-MONTH STREAK GRAPH"
              : "কোডফোর্সেস স্টাইল দৈনিক পড়াশোনা ও ১০-মাসের স্ট্রিক গ্রাফ"}
          </span>
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla mt-0.5">
            {isEn
              ? "Daily BCS Consistency Heatmap (All 7 Modules)"
              : "প্রতিদিন কতগুলো মডিউল পড়লেন (সব ৭টি মডিউলের হিটম্যাপ)"}
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          <div className="px-3 py-1.5 bg-[#ECFDF3] border border-[#16A34A]">
            <div className="text-[10px] text-[#15803D] font-bold inline-flex items-center gap-1">
              <Flame className="w-3 h-3 text-[#F97316]" />
              {isEn ? "STREAK" : "স্ট্রিক"}
            </div>
            <div className="text-sm font-extrabold text-[#111111]">
              {heatmap.stats.currentStreak} {isEn ? "days" : "দিন"}
            </div>
          </div>

          <div className="px-3 py-1.5 bg-[#FFFBEB] border border-[#F59E0B]">
            <div className="text-[10px] text-[#B45309] font-bold inline-flex items-center gap-1">
              <Trophy className="w-3 h-3 text-[#D97706]" />
              {isEn ? "MAX STREAK" : "সর্বোচ্চ"}
            </div>
            <div className="text-sm font-extrabold text-[#111111]">
              {heatmap.stats.maxStreak} {isEn ? "days" : "দিন"}
            </div>
          </div>

          <div className="px-3 py-1.5 bg-[#F0F9FF] border border-[#0284C7]">
            <div className="text-[10px] text-[#0369A1] font-bold inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              {isEn ? "ACTIVE DAYS" : "মোট দিন"}
            </div>
            <div className="text-sm font-extrabold text-[#111111]">
              {heatmap.stats.totalActiveDays}d
            </div>
          </div>

          <div className="px-3 py-1.5 bg-[#FAF5FF] border border-[#7C3AED]">
            <div className="text-[10px] text-[#6D28D9] font-bold">
              {isEn ? "SESSIONS" : "মডিউল সেশন"}
            </div>
            <div className="text-sm font-extrabold text-[#111111]">
              {heatmap.stats.totalModuleSessions}
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Codeforces Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex flex-col gap-1 min-w-max">
          {/* Month Headers */}
          <div className="flex items-center gap-1 pl-8 text-[10px] font-mono font-bold text-[#52525B] h-4">
            {weeks.map((_col, colIdx) => {
              const mLabel = monthByCol.get(colIdx);
              return (
                <div key={colIdx} className="w-3.5 shrink-0 relative">
                  {mLabel && (
                    <span className="absolute left-0 top-0 whitespace-nowrap">
                      {mLabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* 7-Row Matrix with Weekday Axis */}
          <div className="flex gap-1.5 items-start">
            <div className="w-6 flex flex-col gap-1 text-[9px] font-mono text-[#52525B] shrink-0 pt-[2px]">
              <span className="h-3.5 leading-[14px]">Sun</span>
              <span className="h-3.5 leading-[14px]" />
              <span className="h-3.5 leading-[14px]">Tue</span>
              <span className="h-3.5 leading-[14px]" />
              <span className="h-3.5 leading-[14px]">Thu</span>
              <span className="h-3.5 leading-[14px]" />
              <span className="h-3.5 leading-[14px]">Sat</span>
            </div>

            <div className="flex gap-1">
              {weeks.map((col, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-1">
                  {col.map((cell) => {
                    const info = heatmap.daysMap[cell.date];
                    const modCount = info?.moduleCount ?? 0;
                    const lvl = getBcsHeatmapLevel(modCount);
                    const isSelected = cell.date === selectedDate;
                    const isToday = cell.date === heatmap.todayLogical;

                    const bgColor = cell.isFuture
                      ? "#F8FAFC"
                      : CODEFORCES_COLORS[lvl];

                    const titleText = cell.isFuture
                      ? `${cell.date} • Upcoming 10-Month Campaign Day`
                      : info
                      ? `${cell.date} • ${info.moduleCount}/7 modules (${info.activeModules.join(", ")}) • ${info.reviewsCount} reviews/drills`
                      : `${cell.date} • 0 modules logged`;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => setSelectedDate(cell.date)}
                        title={titleText}
                        style={{ backgroundColor: bgColor }}
                        className={`w-3.5 h-3.5 rounded-[2px] cursor-pointer transition-transform hover:scale-125 ${
                          isSelected
                            ? "ring-2 ring-[#111111] ring-offset-1"
                            : isToday
                            ? "border-2 border-[#111111]"
                            : modCount >= 6
                            ? "border border-[#F59E0B]"
                            : cell.isFuture
                            ? "border border-dashed border-[#CBD5E1]"
                            : "border border-[#D4D4CE]"
                        }`}
                        aria-label={titleText}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Selected Day Details + Codeforces Legend */}
      <div className="pt-3 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[#52525B]">
            <CalendarDays className="w-3.5 h-3.5 text-[#111111]" />
            <strong className="text-[#111111]">{selectedDate}</strong>
          </span>

          {isSelectedFuture ? (
            <span className="px-2 py-0.5 bg-[#F8FAFC] border border-dashed border-[#94A3B8] text-[#475569] text-[11px]">
              {isEn ? "Upcoming 10-Month Runway Day" : "সামনের ১০ মাসের দিন"}
            </span>
          ) : selectedDay ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedDay.activeModules.map((mod) => (
                <span
                  key={mod}
                  className="px-2 py-0.5 text-[10px] font-bold text-white border border-[#111111]"
                  style={{
                    backgroundColor: MODULE_COLOR_BADGES[mod] ?? "#16A34A",
                  }}
                >
                  {mod}
                </span>
              ))}
              {selectedDay.reviewsCount > 0 && (
                <span className="text-[11px] text-[#52525B]">
                  · {selectedDay.reviewsCount} {isEn ? "cards/drills" : "টি অনুশীলন"}
                </span>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-[#52525B]">
              {isEn ? "No study logged on this day" : "এই দিনে কোনো স্টাডি লগ নেই"}
            </span>
          )}

          {selectedDate !== heatmap.todayLogical && (
            <button
              type="button"
              onClick={() => setSelectedDate(heatmap.todayLogical)}
              className="text-[11px] text-[#16A34A] font-bold hover:underline cursor-pointer"
            >
              {isEn ? "Jump to Today" : "আজকে ফিরুন"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-[#52525B]">
          <span>{isEn ? "Less" : "কম"}</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              style={{ backgroundColor: CODEFORCES_COLORS[lvl] }}
              className="w-3 h-3 rounded-[2px] border border-[#D4D4CE] inline-block"
            />
          ))}
          <span>{isEn ? "7/7 Modules" : "সব ৭টি"}</span>
        </div>
      </div>
    </div>
  );
}
