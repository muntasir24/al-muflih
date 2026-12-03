"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  computeCodeforcesRatingHistory,
  getCodeforcesRank,
} from "@/lib/ibadah/scoring";
import type { DailyItemConfig, IbadahLogDTO, IbadahScoringRules } from "@/lib/ibadah/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface IbadahRatingChartProps {
  logsByDate: Record<string, IbadahLogDTO>;
  lastSadaqahDate: string | null;
  scoringRules: IbadahScoringRules;
  dailyItemsConfig: DailyItemConfig[];
  todayLogical: string;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
}

const CF_BANDS = [
  { min: 2400, max: 2800, fill: "#FEE2E2", label: "2400" },
  { min: 2100, max: 2400, fill: "#FFEDD5", label: "2100" },
  { min: 1900, max: 2100, fill: "#F3E8FF", label: "1900" },
  { min: 1600, max: 1900, fill: "#DBEAFE", label: "1600" },
  { min: 1400, max: 1600, fill: "#CCFBF1", label: "1400" },
  { min: 1200, max: 1400, fill: "#DCFCE7", label: "1200" },
  { min: 300, max: 1200, fill: "#F4F4F5", label: "600" },
];

export function IbadahRatingChart({
  logsByDate,
  lastSadaqahDate,
  scoringRules,
  dailyItemsConfig,
  todayLogical,
  selectedDate,
  onSelectDate,
}: IbadahRatingChartProps) {
  const { lang } = useUiLanguage();

  // Floating Codeforces popover opens on hover or click of a circle!
  const [popoverIdx, setPopoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
  const [breakdownDate, setBreakdownDate] = useState<string | null>(null);

  const points = useMemo(
    () =>
      computeCodeforcesRatingHistory(
        logsByDate,
        lastSadaqahDate,
        scoringRules,
        dailyItemsConfig,
        todayLogical,
        30
      ),
    [logsByDate, lastSadaqahDate, scoringRules, dailyItemsConfig, todayLogical]
  );

  const latest = points[points.length - 1];
  const currentRating = latest?.rating ?? 600;
  const latestDelta = latest?.delta ?? 0;
  const maxRating = Math.max(...points.map((p) => p.rating), 600);
  const rank = getCodeforcesRank(currentRating);

  const activeIdx = pinnedIdx ?? popoverIdx;
  const popoverPoint = activeIdx !== null ? points[activeIdx] ?? null : null;
  const popoverRank = popoverPoint ? getCodeforcesRank(popoverPoint.rating) : null;

  const breakdownPoint = breakdownDate
    ? points.find((p) => p.logDate === breakdownDate) ?? null
    : null;

  const minVal = Math.min(...points.map((p) => p.rating), 520);
  const maxVal = Math.max(...points.map((p) => p.rating), 1250);
  const yMin = Math.max(300, Math.floor((minVal - 80) / 100) * 100);
  const yMax = Math.min(2800, Math.ceil((maxVal + 100) / 100) * 100);

  const W = 720;
  const H = 225;
  const PAD_L = 44;
  const PAD_R = 16;
  const PAD_T = 16;
  const PAD_B = 26;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const toX = (idx: number) =>
    PAD_L +
    (points.length > 1 ? (idx / (points.length - 1)) * innerW : innerW / 2);
  const toY = (val: number) =>
    PAD_T + innerH - ((val - yMin) / Math.max(1, yMax - yMin)) * innerH;

  const polylinePoints = points
    .map((pt, idx) => `${toX(idx).toFixed(1)},${toY(pt.rating).toFixed(1)}`)
    .join(" ");

  const ticks: number[] = [];
  for (let v = Math.ceil(yMin / 200) * 200; v <= yMax; v += 200) {
    ticks.push(v);
  }

  return (
    <section className="card-crisp p-5 sm:p-6 bg-white space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
            {lang === "en"
              ? "AL-MUFLIH RATING GRAPH • CODEFORCES STYLE (STARTS AT 600)"
              : "আল-মুফলিহ রেটিং গ্রাফ • কোডফোর্সেস স্টাইল (শুরু ৬০০)"}
          </span>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <span
              style={{ color: rank.color }}
              className="text-3xl font-extrabold font-mono"
            >
              {currentRating}
            </span>
            <span
              style={{ color: rank.color, backgroundColor: rank.bgTint }}
              className="px-2.5 py-0.5 text-xs font-mono font-bold border border-[#111111]"
            >
              {rank.title}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-mono font-bold ${
                latestDelta > 0
                  ? "text-[#16A34A]"
                  : latestDelta < 0
                  ? "text-[#DC2626]"
                  : "text-[#52525B]"
              }`}
            >
              {latestDelta > 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : latestDelta < 0 ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : (
                <Minus className="w-3.5 h-3.5" />
              )}
              {latestDelta > 0 ? `+${latestDelta}` : latestDelta} today
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 font-mono text-xs text-[#52525B]">
          <div>
            MAX RATING: <strong className="text-[#111111]">{maxRating}</strong>
          </div>
          <Link
            href="/settings#scoring-rules"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#16A34A] hover:underline"
          >
            <SlidersHorizontal className="w-3 h-3" />
            Customize Points &amp; Optional Rules
          </Link>
        </div>
      </div>

      {/* Responsive Codeforces-Style SVG Rating Graph with Floating Circle Tooltip */}
      <div
        className="relative w-full overflow-x-auto"
        onMouseLeave={() => setPopoverIdx(null)}
      >
        <div className="relative min-w-[520px]">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto border border-[#111111] bg-white block"
            role="img"
            aria-label="30-day Codeforces-style Al-Muflih Rating Graph"
          >
            {CF_BANDS.map((band) => {
              const top = Math.min(yMax, band.max);
              const bot = Math.max(yMin, band.min);
              if (top <= bot) return null;
              const y1 = toY(top);
              const y2 = toY(bot);
              return (
                <rect
                  key={band.label}
                  x={PAD_L}
                  y={y1}
                  width={innerW}
                  height={Math.max(0, y2 - y1)}
                  fill={band.fill}
                />
              );
            })}

            {ticks.map((val) => {
              const y = toY(val);
              return (
                <g key={val}>
                  <line
                    x1={PAD_L}
                    x2={W - PAD_R}
                    y1={y}
                    y2={y}
                    stroke="#D4D4D8"
                    strokeWidth="1"
                    strokeDasharray={val === 1200 ? "4 2" : undefined}
                  />
                  <text
                    x={PAD_L - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9"
                    fontFamily="monospace"
                    fill="#52525B"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            <polyline
              fill="none"
              stroke="#EAB308"
              strokeWidth="2.5"
              strokeLinejoin="round"
              points={polylinePoints}
            />

            {points.map((pt, idx) => {
              const cx = toX(idx);
              const cy = toY(pt.rating);
              const isHighlighted =
                idx === activeIdx || pt.logDate === selectedDate;
              return (
                <g
                  key={pt.logDate}
                  onMouseEnter={() => setPopoverIdx(idx)}
                  onClick={() => {
                    setPinnedIdx(idx);
                    onSelectDate(pt.logDate);
                  }}
                  className="cursor-pointer"
                >
                  {/* Invisible wider hit target for effortless hover/tap */}
                  <circle cx={cx} cy={cy} r={10} fill="transparent" />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHighlighted ? 5.5 : pt.participated ? 3.8 : 2.6}
                    fill={
                      isHighlighted
                        ? "#FACC15"
                        : pt.delta < 0
                        ? "#FEE2E2"
                        : "#FFFFFF"
                    }
                    stroke={
                      pt.delta > 0
                        ? "#16A34A"
                        : pt.delta < 0
                        ? "#DC2626"
                        : "#EAB308"
                    }
                    strokeWidth={isHighlighted ? 2.5 : 1.8}
                  />

                  {(idx === 0 || idx === points.length - 1 || idx % 6 === 0) && (
                    <text
                      x={cx}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="monospace"
                      fill="#52525B"
                    >
                      {pt.logDate.slice(5)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Authentic Codeforces Floating Tooltip Box anchored to hovered/clicked circle */}
          {popoverPoint && activeIdx !== null && popoverRank && (
            <div
              style={{
                left: `${Math.min(64, Math.max(4, (toX(activeIdx) / W) * 100 - 10))}%`,
                top: `${Math.min(54, Math.max(6, (toY(popoverPoint.rating) / H) * 100 - 24))}%`,
              }}
              className="absolute z-20 w-[260px] sm:w-[290px] bg-[#FFF5F5]/95 border border-[#FCA5A5] shadow-md p-2.5 font-mono text-[11px] leading-snug"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-[#111111]">
                  = {popoverPoint.rating}{" "}
                  <span
                    className={
                      popoverPoint.delta > 0
                        ? "text-[#16A34A]"
                        : popoverPoint.delta < 0
                        ? "text-[#DC2626]"
                        : "text-[#52525B]"
                    }
                  >
                    (
                    {popoverPoint.delta >= 0
                      ? `+${popoverPoint.delta}`
                      : popoverPoint.delta}
                    )
                  </span>
                  ,{" "}
                  <span style={{ color: popoverRank.color }}>
                    {popoverRank.title}
                  </span>
                </div>
                {pinnedIdx !== null && (
                  <button
                    type="button"
                    onClick={() => setPinnedIdx(null)}
                    className="text-[#52525B] hover:text-[#111111] cursor-pointer"
                    aria-label="Close tooltip"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="text-[#52525B] mt-0.5">
                Net:{" "}
                <strong className="text-[#111111]">
                  {popoverPoint.netPoints >= 0
                    ? `+${popoverPoint.netPoints}`
                    : popoverPoint.netPoints}
                </strong>{" "}
                (+{popoverPoint.positivePoints} / -{popoverPoint.penaltyPoints})
              </div>
              <button
                type="button"
                onClick={() => {
                  setBreakdownDate(popoverPoint.logDate);
                  setPinnedIdx(activeIdx);
                }}
                className="mt-1 text-left text-[#1D4ED8] underline hover:text-[#1E40AF] font-bold cursor-pointer block"
              >
                Daily Ibadah Round ({popoverPoint.logDate})
              </button>
              <div className="text-[10px] text-[#52525B] mt-0.5">
                Click link above to inspect +pts / -pts log
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Item-by-Item Point Breakdown Log (opens when clicking the Codeforces link) */}
      {breakdownPoint && (
        <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
            <span className="text-xs font-mono font-extrabold text-[#111111]">
              DAILY IBADAH ROUND LOG • {breakdownPoint.logDate} (
              {breakdownPoint.delta >= 0
                ? `+${breakdownPoint.delta}`
                : breakdownPoint.delta}{" "}
              rating)
            </span>
            <button
              type="button"
              onClick={() => setBreakdownDate(null)}
              className="p-1 text-[#52525B] hover:text-[#111111] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {breakdownPoint.items.length === 0 ? (
            <p className="text-xs text-[#52525B]">
              No Ibadah activity was logged on {breakdownPoint.logDate}.
              {breakdownPoint.penaltyPoints > 0 &&
                ` Missed mandatory items penalty: -${breakdownPoint.penaltyPoints} pts.`}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {breakdownPoint.items.map((item) => (
                <div
                  key={item.key}
                  className={`px-3 py-2 border flex items-center justify-between gap-2 text-xs ${
                    item.status === "done"
                      ? "bg-[#ECFDF3] border-[#16A34A]"
                      : item.status === "missed"
                      ? "bg-[#FEF2F2] border-[#DC2626]"
                      : "bg-white border-[#E4E4DF]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#111111] truncate">
                      {item.label}
                    </div>
                    <div className="text-[10px] font-mono text-[#52525B]">
                      {item.status === "done"
                        ? item.optional
                          ? "Optional · Done"
                          : "Mandatory · Done"
                        : item.status === "missed"
                        ? "Mandatory · Missed"
                        : item.status === "optional_skip"
                        ? "Optional · Skipped (0)"
                        : "Pending today"}
                    </div>
                  </div>
                  <span
                    className={`font-mono font-extrabold shrink-0 ${
                      item.points > 0
                        ? "text-[#15803D]"
                        : item.points < 0
                        ? "text-[#DC2626]"
                        : "text-[#52525B]"
                    }`}
                  >
                    {item.points > 0 ? `+${item.points}` : item.points}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
