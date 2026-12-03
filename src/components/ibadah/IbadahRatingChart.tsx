"use client";

import { useMemo } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import {
  computeCodeforcesRatingHistory,
  getCodeforcesRank,
} from "@/lib/ibadah/scoring";
import type { ActivityScoreDTO, MuminunHistoryPoint } from "@/lib/ibadah/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface IbadahRatingChartProps {
  scoresMap: Record<string, ActivityScoreDTO>;
  muminunMap: Record<string, MuminunHistoryPoint>;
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
  scoresMap,
  muminunMap,
  todayLogical,
  selectedDate,
  onSelectDate,
}: IbadahRatingChartProps) {
  const { lang } = useUiLanguage();

  const points = useMemo(
    () => computeCodeforcesRatingHistory(scoresMap, muminunMap, todayLogical, 30),
    [scoresMap, muminunMap, todayLogical]
  );

  const latest = points[points.length - 1];
  const currentRating = latest?.rating ?? 600;
  const latestDelta = latest?.delta ?? 0;
  const maxRating = Math.max(...points.map((p) => p.rating), 600);
  const rank = getCodeforcesRank(currentRating);

  // Dynamic Y axis centered nicely around 600+ so early jumps and drops are vividly visible!
  const minVal = Math.min(...points.map((p) => p.rating), 520);
  const maxVal = Math.max(...points.map((p) => p.rating), 1250);
  const yMin = Math.max(300, Math.floor((minVal - 80) / 100) * 100);
  const yMax = Math.min(2800, Math.ceil((maxVal + 100) / 100) * 100);

  const W = 720;
  const H = 215;
  const PAD_L = 44;
  const PAD_R = 16;
  const PAD_T = 14;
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

  const activePoint =
    points.find((p) => p.logDate === selectedDate) ?? latest;

  // Grid ticks every 200 rating points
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

        <div className="text-right font-mono text-xs text-[#52525B]">
          <div>
            MAX RATING: <strong className="text-[#111111]">{maxRating}</strong>
          </div>
          {activePoint && (
            <div className="mt-0.5">
              {activePoint.logDate}:{" "}
              <strong className="text-[#111111]">
                {activePoint.rating} (
                {activePoint.delta >= 0 ? `+${activePoint.delta}` : activePoint.delta}
                ) · {activePoint.muminunYes}✓ / {activePoint.muminunNo}✕
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Responsive Codeforces-Style SVG Rating Graph */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[520px] h-auto border border-[#111111] bg-white"
          role="img"
          aria-label="30-day Codeforces-style Al-Muflih Rating Graph"
        >
          {/* Codeforces Rank Color Bands */}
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

          {/* Horizontal Rating Grid Lines */}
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

          {/* Rating Trajectory Line */}
          <polyline
            fill="none"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
            points={polylinePoints}
          />

          {/* Clickable Day Nodes */}
          {points.map((pt, idx) => {
            const cx = toX(idx);
            const cy = toY(pt.rating);
            const isSel = pt.logDate === selectedDate;
            return (
              <g
                key={pt.logDate}
                onClick={() => onSelectDate(pt.logDate)}
                className="cursor-pointer"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSel ? 5.5 : pt.participated ? 3.8 : 2.4}
                  fill={
                    isSel
                      ? "#FACC15"
                      : pt.delta > 0
                      ? "#16A34A"
                      : pt.delta < 0
                      ? "#DC2626"
                      : "#FFFFFF"
                  }
                  stroke="#111111"
                  strokeWidth={isSel ? 2 : 1.5}
                >
                  <title>
                    {`${pt.logDate} • Rating ${pt.rating} (${
                      pt.delta >= 0 ? "+" : ""
                    }${pt.delta}) • ${pt.muminunYes} YES / ${pt.muminunNo} NO`}
                  </title>
                </circle>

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
      </div>
    </section>
  );
}
