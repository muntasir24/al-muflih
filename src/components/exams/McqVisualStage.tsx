"use client";

import { useState } from "react";
import {
  MapPin,
  Clock,
  GitBranch,
  Table2,
  RotateCcw,
  Eye,
  EyeOff,
  ExternalLink,
  Compass,
} from "lucide-react";
import type { MapRegionId, McqVisualDTO, McqVisualMapPin } from "@/lib/exams/types";

interface McqVisualStageProps {
  visual: McqVisualDTO;
}

const REGION_META: Record<
  MapRegionId,
  {
    label: string;
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
    viewW: number;
    viewH: number;
    waterBg: string;
    landPaths: string[];
    riverPaths?: string[];
  }
> = {
  bangladesh: {
    label: "Bangladesh Map",
    minLat: 20.3,
    maxLat: 26.8,
    minLng: 87.8,
    maxLng: 93.0,
    viewW: 480,
    viewH: 300,
    waterBg: "#EFF6FF",
    // Stylized recognizable Bangladesh outline + Sundarbans & Chattogram tail
    landPaths: [
      "M 110 22 L 155 18 L 190 42 L 240 60 L 295 58 L 350 75 L 380 102 L 355 135 L 330 148 L 348 182 L 382 224 L 402 268 L 382 282 L 352 246 L 325 212 L 292 218 L 260 232 L 222 242 L 175 245 L 138 232 L 122 195 L 105 162 L 88 122 L 104 75 Z",
    ],
    // Padma, Jamuna, Meghna rivers
    riverPaths: [
      "M 185 40 Q 200 105 225 148 Q 252 175 275 225",
      "M 102 128 Q 165 145 225 148",
      "M 342 95 Q 295 138 262 175",
    ],
  },
  south_asia: {
    label: "South Asia Map",
    minLat: 5.0,
    maxLat: 37.5,
    minLng: 60.0,
    maxLng: 98.0,
    viewW: 480,
    viewH: 270,
    waterBg: "#EFF6FF",
    landPaths: [
      // Afghanistan + Pakistan + India + Nepal + Bhutan + Bangladesh + Myanmar edge
      "M 25 45 L 95 20 L 185 18 L 245 55 L 325 78 L 415 68 L 465 95 L 455 175 L 405 165 L 375 138 L 335 145 L 285 188 L 228 242 L 195 232 L 155 172 L 118 148 L 62 135 L 22 98 Z",
      // Sri Lanka
      "M 248 238 L 262 242 L 258 260 L 244 256 Z",
    ],
  },
  middle_east: {
    label: "Middle East & Gulf Map",
    minLat: 11.0,
    maxLat: 43.0,
    minLng: 25.0,
    maxLng: 65.0,
    viewW: 480,
    viewH: 270,
    waterBg: "#EFF6FF",
    landPaths: [
      // Anatolia + Levant + Arabian Peninsula + Iran + Pakistan/Afghan edge
      "M 18 24 L 185 18 L 265 42 L 355 32 L 465 48 L 465 142 L 395 145 L 348 118 L 308 135 L 368 182 L 332 225 L 235 254 L 165 236 L 122 152 L 86 112 L 38 92 Z",
      // Egypt / Red Sea west coast
      "M 18 102 L 75 112 L 118 188 L 135 256 L 18 256 Z",
    ],
  },
  europe: {
    label: "Europe Map",
    minLat: 34.0,
    maxLat: 71.5,
    minLng: -12.0,
    maxLng: 46.0,
    viewW: 480,
    viewH: 270,
    waterBg: "#EFF6FF",
    landPaths: [
      // Iberian + France + Central/Eastern Europe + Italy + Balkans + Russia west
      "M 40 218 L 95 202 L 128 162 L 168 138 L 228 122 L 295 95 L 385 52 L 465 45 L 465 212 L 375 218 L 315 235 L 272 225 L 245 248 L 218 212 L 182 222 L 145 202 L 95 238 L 48 242 Z",
      // Scandinavia
      "M 178 96 L 208 42 L 268 18 L 312 42 L 285 95 L 235 108 Z",
      // UK & Ireland
      "M 76 112 L 106 105 L 114 148 L 78 152 Z",
    ],
  },
  world: {
    label: "World Map",
    minLat: -60.0,
    maxLat: 80.0,
    minLng: -180.0,
    maxLng: 180.0,
    viewW: 480,
    viewH: 240,
    waterBg: "#EFF6FF",
    landPaths: [
      // North America
      "M 28 32 L 115 22 L 152 58 L 132 104 L 98 118 L 72 95 L 42 74 Z",
      // South America
      "M 118 126 L 154 134 L 168 168 L 142 216 L 124 202 L 112 162 Z",
      // Europe
      "M 218 38 L 278 30 L 295 62 L 248 76 L 214 66 Z",
      // Africa
      "M 214 82 L 274 80 L 302 118 L 278 182 L 248 184 L 228 136 L 206 112 Z",
      // Asia
      "M 288 30 L 418 26 L 448 64 L 414 108 L 368 124 L 325 112 L 296 84 Z",
      // Australia
      "M 382 148 L 434 146 L 442 184 L 392 188 Z",
    ],
  },
};

function projectPin(
  pin: McqVisualMapPin,
  region: MapRegionId
): { x: number; y: number } {
  const m = REGION_META[region];
  const padX = 28;
  const padY = 24;
  const usableW = m.viewW - padX * 2;
  const usableH = m.viewH - padY * 2;
  const normX = (pin.lng - m.minLng) / (m.maxLng - m.minLng);
  const normY = (m.maxLat - pin.lat) / (m.maxLat - m.minLat);
  const x = padX + Math.max(0, Math.min(1, normX)) * usableW;
  const y = padY + Math.max(0, Math.min(1, normY)) * usableH;
  return { x, y };
}

export function McqVisualStage({ visual }: McqVisualStageProps) {
  const [hidden, setHidden] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [selectedPinIdx, setSelectedPinIdx] = useState(0);

  if (visual.type === "none") return null;

  const Icon =
    visual.type === "map"
      ? MapPin
      : visual.type === "timeline"
        ? Clock
        : visual.type === "flow"
          ? GitBranch
          : Table2;

  const badgeText =
    visual.type === "map"
      ? `VISUAL MAP • ${REGION_META[visual.region ?? "world"].label}`
      : visual.type === "timeline"
        ? "ANIMATED TIMELINE"
        : visual.type === "flow"
          ? "ANIMATED FLOW"
          : "QUICK COMPARE";

  const activePins = visual.pins ?? [];
  const safePinIdx =
    selectedPinIdx >= 0 && selectedPinIdx < activePins.length ? selectedPinIdx : 0;
  const activePin = activePins[safePinIdx];

  return (
    <div className="bg-white border-1.5 border-[#111111] overflow-hidden">
      {/* Header bar */}
      <div className="px-3 py-2 bg-[#111111] text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
            {badgeText}
          </span>
          <span className="text-xs font-bold truncate">{visual.title}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {!hidden && (visual.type === "map" || visual.type === "timeline" || visual.type === "flow") && (
            <button
              type="button"
              onClick={() => setReplayKey((k) => k + 1)}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/10 hover:bg-white/20 text-[10px] font-mono text-white border border-white/25"
              title="Replay animation"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Replay
            </button>
          )}
          <button
            type="button"
            onClick={() => setHidden((h) => !h)}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/10 hover:bg-white/20 text-[10px] font-mono text-white border border-white/25"
            title="Toggle visual for active recall"
          >
            {hidden ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
            {hidden ? "Show Visual" : "Hide"}
          </button>
        </div>
      </div>

      {hidden ? (
        <div className="p-3 text-[11px] font-mono text-[#52525B] bg-[#FBFBF8] flex items-center justify-between">
          <span>Visual hidden for Active Recall — picture it in your mind first!</span>
          <button
            type="button"
            onClick={() => setHidden(false)}
            className="px-2 py-1 bg-[#16A34A] text-white font-bold border border-[#111111]"
          >
            Reveal
          </button>
        </div>
      ) : (
        <div key={replayKey} className="p-3 space-y-2.5">
          {/* 1. ANIMATED GEO MAP */}
          {visual.type === "map" && activePins.length > 0 && (() => {
            const region: MapRegionId = visual.region ?? "world";
            const meta = REGION_META[region];
            const projected = activePins.map((p) => ({
              pin: p,
              ...projectPin(p, region),
            }));

            return (
              <div className="space-y-2">
                <div className="relative border border-[#111111] overflow-hidden" style={{ background: meta.waterBg }}>
                  <svg
                    viewBox={`0 0 ${meta.viewW} ${meta.viewH}`}
                    className="w-full h-auto block max-h-[250px]"
                    role="img"
                    aria-label={visual.title}
                  >
                    {/* Subtle lat/lng grid */}
                    {[0.25, 0.5, 0.75].map((f) => (
                      <g key={f} stroke="#CBD5E1" strokeWidth="0.7" strokeDasharray="3 3">
                        <line x1={0} y1={meta.viewH * f} x2={meta.viewW} y2={meta.viewH * f} />
                        <line x1={meta.viewW * f} y1={0} x2={meta.viewW * f} y2={meta.viewH} />
                      </g>
                    ))}

                    {/* Land silhouette */}
                    {meta.landPaths.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill="#F5F5F0"
                        stroke="#71717A"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    ))}

                    {/* Major rivers (Bangladesh map) */}
                    {meta.riverPaths?.map((d, i) => (
                      <path
                        key={`r-${i}`}
                        d={d}
                        fill="none"
                        stroke="#60A5FA"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    ))}

                    {/* Animated routes / corridors / alliances */}
                    {(visual.routes ?? []).map((rt, idx) => {
                      const a = projected[rt.fromIndex];
                      const b = projected[rt.toIndex];
                      if (!a || !b) return null;
                      const midX = (a.x + b.x) / 2;
                      const midY = (a.y + b.y) / 2 - 22;
                      const pathD = `M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`;
                      return (
                        <g key={`rt-${idx}`}>
                          <path
                            d={pathD}
                            fill="none"
                            stroke="#DC2626"
                            strokeWidth="2.2"
                            strokeDasharray="6 4"
                            strokeLinecap="round"
                          >
                            <animate
                              attributeName="stroke-dashoffset"
                              from="40"
                              to="0"
                              dur="1.8s"
                              repeatCount="indefinite"
                            />
                          </path>
                          {rt.label && (
                            <text
                              x={midX}
                              y={midY - 4}
                              textAnchor="middle"
                              fontSize="9"
                              fontWeight="700"
                              fill="#991B1B"
                            >
                              {rt.label}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Animated pulsing pins */}
                    {projected.map(({ pin, x, y }, idx) => {
                      const isPrimary = pin.role === "primary";
                      const isChoke = pin.role === "chokepoint";
                      const isSelected = idx === safePinIdx;
                      const color = isPrimary
                        ? "#16A34A"
                        : isChoke
                          ? "#DC2626"
                          : "#111111";

                      return (
                        <g
                          key={`pin-${idx}`}
                          className="cursor-pointer"
                          onClick={() => setSelectedPinIdx(idx)}
                        >
                          {(isPrimary || isChoke || isSelected) && (
                            <circle cx={x} cy={y} r="6" fill="none" stroke={color} strokeWidth="1.8">
                              <animate
                                attributeName="r"
                                from="5"
                                to="18"
                                dur="1.8s"
                                repeatCount="indefinite"
                              />
                              <animate
                                attributeName="opacity"
                                from="0.9"
                                to="0"
                                dur="1.8s"
                                repeatCount="indefinite"
                              />
                            </circle>
                          )}
                          <circle
                            cx={x}
                            cy={y}
                            r={isSelected ? 6.5 : 5}
                            fill={color}
                            stroke="#FFFFFF"
                            strokeWidth="1.8"
                          />
                          <rect
                            x={x + 8}
                            y={y - 10}
                            width={Math.min(130, Math.max(46, pin.label.length * 6.2 + 12))}
                            height="16"
                            rx="2"
                            fill={isSelected ? "#111111" : "#FFFFFF"}
                            stroke="#111111"
                            strokeWidth="0.9"
                          />
                          <text
                            x={x + 13}
                            y={y + 1}
                            fontSize="9.5"
                            fontWeight="700"
                            fill={isSelected ? "#FACC15" : "#111111"}
                          >
                            {pin.label.slice(0, 20)}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Compass badge */}
                  <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-white/90 border border-[#111111] font-mono text-[9px] font-bold flex items-center gap-1">
                    <Compass className="w-2.5 h-2.5 text-[#16A34A]" />
                    N ↑
                  </div>
                </div>

                {/* Clickable pin chips */}
                <div className="flex flex-wrap gap-1.5">
                  {activePins.map((p, idx) => (
                    <button
                      key={`chip-${idx}`}
                      type="button"
                      onClick={() => setSelectedPinIdx(idx)}
                      className={`px-2 py-1 text-[10px] font-mono border transition-colors ${
                        idx === safePinIdx
                          ? "bg-[#111111] text-[#FACC15] border-[#111111] font-bold"
                          : "bg-[#FBFBF8] text-[#111111] border-[#D4D4D8] hover:border-[#111111]"
                      }`}
                    >
                      {p.role === "primary" ? "● " : p.role === "chokepoint" ? "▲ " : "○ "}
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Selected pin detail + Google Maps deep-link */}
                {activePin && (
                  <div className="p-2 bg-[#FBFBF8] border border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <span className="font-bold text-[#111111] mr-1.5">{activePin.label}:</span>
                      <span className="text-[#27272A]">{activePin.note || "Key location"}</span>
                      <span className="ml-2 font-mono text-[10px] text-[#71717A]">
                        ({activePin.lat.toFixed(2)}°, {activePin.lng.toFixed(2)}°)
                      </span>
                    </div>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${activePin.lat},${activePin.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#111111] font-mono text-[10px] font-bold text-[#111111] hover:bg-[#ECFDF3] shrink-0"
                    >
                      Google Maps
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                )}
              </div>
            );
          })()}

          {/* 2. ANIMATED TIMELINE */}
          {visual.type === "timeline" && visual.events && visual.events.length > 0 && (
            <div className="relative pl-5 space-y-2 before:content-[''] before:absolute before:left-[7px] before:top-1.5 before:bottom-1.5 before:w-[2px] before:bg-[#111111]">
              {visual.events.map((ev, idx) => (
                <div
                  key={`ev-${idx}`}
                  className={`relative p-2 border transition-all ${
                    ev.highlight
                      ? "bg-[#ECFDF3] border-[#16A34A] shadow-[2px_2px_0_#111111]"
                      : "bg-[#FBFBF8] border-[#E4E4DF]"
                  }`}
                >
                  <span
                    className={`absolute -left-[18px] top-2.5 w-3 h-3 rounded-full border-2 border-[#111111] ${
                      ev.highlight ? "bg-[#16A34A] animate-pulse" : "bg-[#FACC15]"
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-1.5 py-0.5 bg-[#111111] text-[#FACC15] font-mono text-[10px] font-bold">
                      {ev.year}
                    </span>
                    <span className="font-bold text-[#111111]">{ev.title}</span>
                  </div>
                  {ev.detail && <p className="text-[11px] text-[#27272A] mt-0.5">{ev.detail}</p>}
                </div>
              ))}
            </div>
          )}

          {/* 3. ANIMATED FLOW / MECHANISM */}
          {visual.type === "flow" && visual.steps && visual.steps.length > 0 && (
            <div className="flex flex-wrap items-stretch gap-2">
              {visual.steps.map((st, idx) => (
                <div key={`st-${idx}`} className="flex items-center gap-1.5 flex-1 min-w-[130px]">
                  <div
                    className={`flex-1 p-2 border h-full ${
                      st.highlight
                        ? "bg-[#FEF9C3] border-[#111111] shadow-[2px_2px_0_#111111]"
                        : "bg-[#FBFBF8] border-[#D4D4D8]"
                    }`}
                  >
                    <div className="font-mono text-[10px] font-bold text-[#16A34A]">
                      STEP {idx + 1}
                    </div>
                    <div className="font-bold text-[#111111] text-xs">{st.label}</div>
                    {st.detail && <div className="text-[11px] text-[#52525B] mt-0.5">{st.detail}</div>}
                  </div>
                  {idx < visual.steps!.length - 1 && (
                    <span className="font-mono font-bold text-[#16A34A] text-sm animate-pulse shrink-0">
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 4. QUICK COMPARE MATRIX */}
          {visual.type === "compare" && visual.columns && visual.rows && (
            <div className="overflow-x-auto border border-[#111111]">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[#F4F4F5] border-b border-[#111111]">
                    <th className="p-1.5 font-mono font-bold text-[10px] uppercase">Item</th>
                    {visual.columns.map((col, i) => (
                      <th key={i} className="p-1.5 font-mono font-bold text-[10px] uppercase">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visual.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={`border-b border-[#E4E4DF] last:border-b-0 ${
                        row.highlight ? "bg-[#ECFDF3] font-semibold" : "bg-white hover:bg-[#FBFBF8]"
                      }`}
                    >
                      <td className="p-1.5 font-bold text-[#111111]">{row.label}</td>
                      {row.values.map((val, cIdx) => (
                        <td key={cIdx} className="p-1.5 text-[#27272A]">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {visual.caption && (
            <p className="text-[11px] text-[#52525B] italic">{visual.caption}</p>
          )}
        </div>
      )}
    </div>
  );
}
