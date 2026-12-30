"use client";

import { useState } from "react";
import { Check, Flag, MapPin, Sparkles, Trophy } from "lucide-react";
import type {
  CampaignCountdown,
  MonthJourneyMilestone,
} from "@/lib/bcs/synergy-governor";

interface BcsJourneyRoadmapProps {
  milestones: MonthJourneyMilestone[];
  countdown: CampaignCountdown;
  isEn: boolean;
}

export function BcsJourneyRoadmap({
  milestones,
  countdown,
  isEn,
}: BcsJourneyRoadmapProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(() =>
    Math.max(1, Math.min(milestones.length, countdown.currentMonth))
  );

  if (milestones.length === 0) return null;

  const effectiveSelected = Math.max(
    1,
    Math.min(milestones.length, selectedMonth)
  );
  const selected =
    milestones.find((m) => m.monthNumber === effectiveSelected) ?? milestones[0];

  const completedPinsCount = milestones.filter(
    (m) => m.status === "completed"
  ).length;

  const splitAt = Math.ceil(milestones.length / 2);
  const row1 = milestones.slice(0, splitAt);
  const row2 = milestones.slice(splitAt);
  const row2Snake = [...row2].reverse();

  function renderPinCard(m: MonthJourneyMilestone) {
    const isSelected = m.monthNumber === selected.monthNumber;
    const isDone = m.status === "completed";
    const isFinal = m.monthNumber === milestones.length;

    return (
      <button
        key={m.monthNumber}
        type="button"
        onClick={() => setSelectedMonth(m.monthNumber)}
        className={`relative z-10 flex flex-col items-center text-center p-2.5 rounded-lg border-2 transition-all cursor-pointer group ${
          isSelected
            ? "bg-white border-[#111111] shadow-[3px_3px_0px_#111111] -translate-y-0.5"
            : "bg-white/95 border-[#D4D4CE] hover:border-[#111111] hover:bg-white"
        }`}
      >
        {m.isCurrentMonth && (
          <span className="absolute -top-3 px-2 py-0.5 text-[9px] font-mono font-extrabold bg-[#111111] text-[#FACC15] border border-[#111111] whitespace-nowrap">
            {isEn ? "YOU ARE HERE" : "আপনি এখানে"}
          </span>
        )}

        {/* Colorful Pin Marker */}
        <div className="relative mt-1 flex flex-col items-center">
          <div
            className="w-10 h-10 rounded-full border-2 border-[#111111] flex items-center justify-center text-white font-mono text-xs font-extrabold shadow-[2px_2px_0px_#111111] transition-transform group-hover:scale-105"
            style={{ backgroundColor: m.pinColorHex }}
          >
            {isDone ? (
              <Check className="w-5 h-5 stroke-[3]" />
            ) : isFinal ? (
              <Trophy className="w-4 h-4" />
            ) : (
              <span>M{m.monthNumber}</span>
            )}
          </div>
          {/* Map Pin Tail Triangle */}
          <div
            className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] -mt-[1px]"
            style={{ borderTopColor: "#111111" }}
          />
        </div>

        <div className="mt-1.5 font-mono text-[10px] font-bold text-[#52525B]">
          {m.calendarLabel}
        </div>
        <div className="text-[11px] font-extrabold text-[#111111] font-bangla leading-tight line-clamp-1 mt-0.5">
          {isEn ? m.stageTitleEn : m.stageTitleBn}
        </div>

        <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold border border-[#111111] bg-[#FBFBF8]">
          <span
            className="w-2 h-2 rounded-full inline-block"
            style={{ backgroundColor: m.pinColorHex }}
          />
          <span>
            {m.achievedCount}/{m.totalGoalsCount}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div className="p-4 sm:p-5 bg-gradient-to-br from-[#F0FDF4] via-[#FFFBEB] to-[#EFF6FF] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b-2 border-[#111111]/15">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-extrabold bg-[#111111] text-[#4ADE80]">
            <MapPin className="w-3 h-3" />
            {isEn
              ? `${milestones.length}-MONTH BCS JOURNEY MAP & PINPOINT GOALS`
              : `${milestones.length} মাসের বিসিএস জার্নি ম্যাপ — প্রতি মাসের লক্ষ্য`}
          </span>
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla mt-1">
            {isEn
              ? "Click any colorful month pin to inspect your exact goal targets"
              : "যেকোনো রঙিন মাসের পিনে ক্লিক করে ওই মাসের অর্জন ও টার্গেট দেখুন"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold">
          <span className="px-2.5 py-1 bg-white border-2 border-[#111111] inline-flex items-center gap-1.5">
            <Flag className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {isEn
                ? `${completedPinsCount}/${milestones.length} Pins Achieved`
                : `${completedPinsCount}/${milestones.length} পিন জয়`}
            </span>
          </span>
          <span className="px-2.5 py-1 bg-[#FACC15] text-[#111111] border-2 border-[#111111] inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" />
            <span>{isEn ? "Goal: 53rd BCS" : "লক্ষ্য: ৫৩তম বিসিএস"}</span>
          </span>
        </div>
      </div>

      {/* Mobile Clean Ordered Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:hidden pt-1">
        {milestones.map((m) => renderPinCard(m))}
      </div>

      {/* Desktop Colorful Winding Serpentine Journey Map */}
      <div className="hidden md:block space-y-5 pt-2">
        {/* Row 1: M1 -> M5/M6 (Left to Right) */}
        <div className="relative">
          <div
            className="absolute left-8 right-8 top-9 h-2 rounded-full border border-[#111111]"
            style={{
              background:
                "linear-gradient(90deg, #10B981 0%, #06B6D4 50%, #3B82F6 100%)",
            }}
          />
          <div
            className={`grid gap-3 relative ${
              row1.length === 6 ? "grid-cols-6" : "grid-cols-5"
            }`}
          >
            {row1.map((m) => renderPinCard(m))}
          </div>
        </div>

        {/* Visual Turn Arrow Indicator connecting Row 1 right edge -> Row 2 right edge */}
        {row2.length > 0 && (
          <div className="flex items-center justify-between px-10 text-[10px] font-mono font-bold text-[#52525B]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/80 border border-[#D4D4CE]">
              <Trophy className="w-3 h-3 text-[#EAB308]" />
              {isEn
                ? `Finish Line ← Month ${milestones.length}`
                : `ফাইনাল গন্তব্য ← মাস ${milestones.length}`}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/80 border border-[#D4D4CE]">
              {isEn
                ? `Turn down to Month ${row2[0].monthNumber} ↓`
                : `নিচের পথে মাস ${row2[0].monthNumber} ↓`}
            </span>
          </div>
        )}

        {/* Row 2: Serpentine Right to Left ending at Month 10 / 12 Finish Pin */}
        {row2Snake.length > 0 && (
          <div className="relative">
            <div
              className="absolute left-8 right-8 top-9 h-2 rounded-full border border-[#111111]"
              style={{
                background:
                  "linear-gradient(90deg, #EAB308 0%, #EC4899 50%, #8B5CF6 100%)",
              }}
            />
            <div
              className={`grid gap-3 relative ${
                row2Snake.length === 6 ? "grid-cols-6" : "grid-cols-5"
              }`}
            >
              {row2Snake.map((m) => renderPinCard(m))}
            </div>
          </div>
        )}
      </div>

      {/* Selected Month Pinpoint Goal Breakdown Card */}
      <div className="bg-white border-2 border-[#111111] overflow-hidden shadow-[3px_3px_0px_#111111]">
        <div
          className="px-4 py-2.5 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-white"
          style={{ backgroundColor: selected.pinColorHex }}
        >
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-extrabold">
            <span className="px-2 py-0.5 bg-[#111111] text-white">
              MONTH {selected.monthNumber} PINPOINT • {selected.calendarLabel}
            </span>
            <span className="font-bangla drop-shadow-sm">
              {isEn ? selected.stageTitleEn : selected.stageTitleBn}
            </span>
          </div>
          <span className="px-2.5 py-0.5 bg-white text-[#111111] border border-[#111111] font-mono text-xs font-extrabold">
            {selected.completionPct}% {isEn ? "Complete" : "সম্পন্ন"}
          </span>
        </div>

        <div className="p-4 space-y-3.5">
          <p className="text-xs text-[#3F3F46] font-bangla flex items-start gap-2">
            <Sparkles
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: selected.pinColorHex }}
            />
            <span>{isEn ? selected.focusEn : selected.focusBn}</span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {selected.goals.map((g) => {
              const pct = Math.min(
                100,
                Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100)
              );
              const left = Math.max(0, g.targetValue - g.currentValue);
              return (
                <div
                  key={g.id}
                  className={`p-2.5 border-2 transition-colors ${
                    g.achieved
                      ? "bg-[#ECFDF3] border-[#16A34A]"
                      : "bg-[#FBFBF8] border-[#111111]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-bangla">
                    <span className="font-extrabold text-[#111111] inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 inline-block border border-[#111111] shrink-0"
                        style={{ backgroundColor: g.colorHex }}
                      />
                      <span>{isEn ? g.labelEn : g.labelBn}</span>
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 border ${
                        g.achieved
                          ? "bg-[#16A34A] text-white border-[#111111]"
                          : "bg-white text-[#52525B] border-[#D4D4CE]"
                      }`}
                    >
                      {g.achieved
                        ? isEn
                          ? "✓ Goal Hit"
                          : "✓ সম্পন্ন"
                        : isEn
                        ? `${left} left`
                        : `বাকি ${left}`}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-[#52525B]">
                    <span>
                      <strong className="text-[#111111]">{g.currentValue}</strong>{" "}
                      / {g.targetValue} {g.unitLabel}
                    </span>
                    <span className="font-bold text-[#111111]">{pct}%</span>
                  </div>

                  <div className="mt-1 w-full h-2 bg-white border border-[#111111] overflow-hidden">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: g.colorHex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
