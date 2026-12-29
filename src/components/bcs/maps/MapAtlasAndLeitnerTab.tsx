"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  LockOpen,
  RotateCcw,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  BASE_MAPS_7,
  MODULAR_OVERLAYS_6,
  getPhaseSpec,
} from "@/lib/bcs/maps-catalog";
import {
  buildMapOverlayMakerPrompt,
  buildMapStrokeCoachPrompt,
} from "@/lib/bcs/maps-prompts";
import {
  CEPEDA_LEITNER_SLOTS,
  type BaseMapCode,
  type MapCardDTO,
  type MapDailyLogDTO,
  type MapTemplateCode,
  type MapUserProgressDTO,
  type OverlayCode,
} from "@/lib/bcs/maps-types";
import { MapReferenceViewer } from "./MapReferenceViewer";

interface MapAtlasAndLeitnerTabProps {
  todayLogical: string;
  activePhaseNumber: number;
  userProgress: MapUserProgressDTO;
  baseCards: MapCardDTO[];
  overlayCards: MapCardDTO[];
  onPatchDailyLog: (patch: Partial<MapDailyLogDTO>) => void;
  onPatchUserProgress: (patch: Partial<MapUserProgressDTO>) => Promise<void>;
  onJumpToCockpit: () => void;
  onRefresh: () => Promise<void>;
}

export function MapAtlasAndLeitnerTab({
  todayLogical,
  activePhaseNumber,
  userProgress,
  baseCards,
  overlayCards,
  onPatchDailyLog,
  onPatchUserProgress,
  onJumpToCockpit,
  onRefresh,
}: MapAtlasAndLeitnerTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const phase = getPhaseSpec(activePhaseNumber);

  const [tierFilter, setTierFilter] = useState<"all" | "tier1" | "tier2" | "due">(
    "all"
  );
  const [expandedCode, setExpandedCode] = useState<BaseMapCode | null>("M1");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2000);
    } catch {
      // ignore
    }
  }

  async function triggerCardAction(
    templateCode: MapTemplateCode,
    action:
      | "unlock"
      | "lock"
      | "toggle_overlay_ready"
      | "pass_card"
      | "miss_card"
  ) {
    setBusyCode(templateCode);
    try {
      const res = await fetch("/api/bcs/maps/cards", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateCode, action }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setBusyCode(null);
    }
  }

  const allCards = [...baseCards, ...overlayCards];
  const cardByCode = new Map(allCards.map((c) => [c.templateCode, c]));

  const filteredBases = BASE_MAPS_7.filter((m) => {
    const card = cardByCode.get(m.code);
    if (tierFilter === "tier1") return m.tier === 1;
    if (tierFilter === "tier2") return m.tier === 2;
    if (tierFilter === "due") {
      return Boolean(card?.unlocked && card.nextDueLogDate <= todayLogical);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* 5-Slot Cepeda Box */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
              5 REVISION BOXES (WHEN TO RE-DRAW EACH MAP)
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? "5 Revision Boxes (Box 1 = Every 2d → Box 5 = Mastered, Every 21d)"
                : "৫টি রিভিশন বক্স (কবে কোন ম্যাপ আবার প্র্যাকটিস করবেন)"}
            </h2>
            <ul className="text-xs text-[#111111] font-bangla mt-2 space-y-1">
              <li className="flex items-start gap-2">
                <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] shrink-0">
                  PASS
                </span>
                <span>
                  Drawn cleanly within target seconds → moves up +1 Box (+4d →
                  +7d → +14d → +21d).{" "}
                  <span className="text-[#52525B]">
                    (সময়ের ভেতর সুন্দর আঁকলে পরের বক্সে যাবে)।
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C] shrink-0">
                  MISS
                </span>
                <span>
                  Too slow or bent outline → returns to Box 1 (+2d) so weak
                  spots stay fresh.{" "}
                  <span className="text-[#52525B]">
                    (দেরি বা ভুল হলে আবার Box 1-এ ফিরবে)।
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 bg-[#FFFDF0] border border-[#111111] shrink-0">
                  GOAL
                </span>
                <span>
                  Reach Box 5 (+21d) on all 7 maps before Prelims/Written!{" "}
                  <span className="text-[#52525B]">
                    (৭টি ম্যাপেই Box 5-এ পৌঁছে যাওয়াই মূল লক্ষ্য)।
                  </span>
                </span>
              </li>
            </ul>
          </div>
          <span className="font-mono text-xs font-bold px-3 py-1 bg-[#FFFDF0] border border-[#111111]">
            TARGET: &lt;={phase.targetSpeedSecs}S
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {CEPEDA_LEITNER_SLOTS.map((lagDays, idx) => {
            const slotNum = idx + 1;
            const slotCards = allCards.filter(
              (c) => c.unlocked && c.leitnerSlot === slotNum
            );
            return (
              <div
                key={slotNum}
                className="p-3 bg-[#FBFBF8] border-2 border-[#111111] space-y-2"
              >
                <div className="flex items-center justify-between border-b border-[#E4E4DF] pb-1.5">
                  <span className="font-mono text-xs font-extrabold text-[#111111]">
                    BOX {slotNum}
                  </span>
                  <span className="px-1.5 py-0.5 bg-[#111111] text-[#4ADE80] font-mono text-[10px] font-bold">
                    {slotNum === 5 ? "MASTERED · +21D" : `EVERY ${lagDays}D`}
                  </span>
                </div>

                {slotCards.length === 0 ? (
                  <p className="text-[11px] font-mono text-[#71717A]">Empty</p>
                ) : (
                  <div className="space-y-1.5">
                    {slotCards.map((card) => {
                      const isDue = card.nextDueLogDate <= todayLogical;
                      return (
                        <div
                          key={card.id}
                          className={`p-2 border text-[11px] font-mono space-y-1 ${
                            isDue
                              ? "bg-[#FEF2F2] border-[#DC2626]"
                              : "bg-white border-[#111111]"
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>{card.templateCode}</span>
                            <span
                              className={
                                card.bestTimeSecs !== null &&
                                card.bestTimeSecs <= 30
                                  ? "text-[#15803D]"
                                  : "text-[#52525B]"
                              }
                            >
                              {card.bestTimeSecs !== null
                                ? `${card.bestTimeSecs}s`
                                : "—"}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#52525B]">
                            {isDue ? "DUE TODAY" : `Due ${card.nextDueLogDate}`}
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={busyCode === card.templateCode}
                              onClick={() =>
                                void triggerCardAction(
                                  card.templateCode,
                                  "pass_card"
                                )
                              }
                              className="flex-1 px-1.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-bold cursor-pointer"
                            >
                              Pass
                            </button>
                            <button
                              type="button"
                              disabled={busyCode === card.templateCode}
                              onClick={() =>
                                void triggerCardAction(
                                  card.templateCode,
                                  "miss_card"
                                )
                              }
                              className="flex-1 px-1.5 py-0.5 bg-white border border-[#DC2626] text-[#B91C1C] font-bold cursor-pointer"
                            >
                              Miss
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 7 Real Reference Maps Gallery */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4DF] pb-3">
          <div>
            <span className="badge-black text-[10px] font-mono px-2 py-0.5">
              ONLY YOUR 7 REFERENCE MAPS FROM map/ (M1–M7)
            </span>
            <h3 className="text-lg font-extrabold text-[#111111] mt-1 font-bangla">
              {isEn
                ? "7 Core Reference Maps — Real Images, Locked Strokes & Clear Check Sheet Print"
                : "৭টি মূল রেফারেন্স ম্যাপ — আসল ছবি, স্ট্রোক অর্ডার ও স্বচ্ছ যাচাই শিট প্রিন্ট"}
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { k: "all", label: "All 7" },
                { k: "tier1", label: "Tier 1 (M1–M6)" },
                { k: "tier2", label: "Tier 2 (M7)" },
                { k: "due", label: "Due Today" },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setTierFilter(f.k)}
                className={`px-2.5 py-1 text-xs font-mono font-bold border cursor-pointer ${
                  tierFilter === f.k
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredBases.map((m) => {
            const card = cardByCode.get(m.code);
            const isExpanded = expandedCode === m.code;
            const isUnlocked = Boolean(card?.unlocked);
            const lag =
              CEPEDA_LEITNER_SLOTS[
                Math.max(0, Math.min(4, (card?.leitnerSlot ?? 1) - 1))
              ];

            return (
              <div
                key={m.code}
                className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-16 shrink-0 border border-[#111111] bg-white overflow-hidden hidden sm:flex items-center justify-center">
                      <Image
                        src={m.referenceImageUrl}
                        alt={m.nameEn}
                        width={96}
                        height={96}
                        unoptimized
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-mono text-xs font-extrabold">
                          {m.code}
                        </span>
                        <span className="px-2 py-0.5 bg-white border border-[#111111] font-mono text-[10px] font-bold">
                          DAY {m.introDay} · {m.boxSizeCm} ·{" "}
                          {m.targetExamSpeedLabel}
                        </span>
                        {isUnlocked ? (
                          <span className="px-2 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] font-mono text-[10px] font-bold">
                            Box {card?.leitnerSlot}/5 (Every {lag}d) · Best:{" "}
                            {card?.bestTimeSecs !== null &&
                            card?.bestTimeSecs !== undefined
                              ? `${card.bestTimeSecs}s`
                              : "—"}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-[#F4F4F0] border border-[#D4D4CE] text-[#52525B] font-mono text-[10px] font-bold">
                            Opens Auto on Day {m.introDay}
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-extrabold text-[#111111] font-bangla">
                        {isEn ? m.nameEn : m.nameBn}
                      </h4>
                      <p className="text-xs text-[#52525B] font-bangla">
                        {isEn ? m.relationToUploadsEn : m.relationToUploadsBn}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isUnlocked ? (
                      <button
                        type="button"
                        disabled={busyCode === m.code}
                        onClick={() => void triggerCardAction(m.code, "unlock")}
                        title="Maps unlock automatically every ~9 days so you aren't overloaded. Click only if you want to start early."
                        className="btn-outline-ink px-2.5 py-1.5 text-xs font-bangla"
                      >
                        <LockOpen className="w-3.5 h-3.5" />
                        <span>Start Early (আগেই চালু)</span>
                      </button>
                    ) : (
                      m.code !== "M1" && (
                        <button
                          type="button"
                          disabled={busyCode === m.code}
                          onClick={() => void triggerCardAction(m.code, "lock")}
                          title="Pause this map for later if you want to focus on M1 first."
                          className="btn-outline-ink px-2 py-1.5 text-[11px] text-[#52525B]"
                        >
                          Pause
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={busyCode === m.code}
                      onClick={() =>
                        void triggerCardAction(m.code, "toggle_overlay_ready")
                      }
                      title="Tick this once you have printed & traced this map onto clear plastic/butter paper for fast checking."
                      className={`px-2.5 py-1.5 text-xs font-mono font-bold border cursor-pointer ${
                        card?.overlayReady
                          ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                          : "bg-white border-[#111111] text-[#111111]"
                      }`}
                    >
                      {card?.overlayReady
                        ? "✓ Check Sheet Ready"
                        : "Clear Check Sheet Ready?"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPatchDailyLog({ targetMapCode: m.code });
                        onJumpToCockpit();
                      }}
                      className="btn-emerald-flat px-3 py-1.5 text-xs"
                    >
                      <span>Practice Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCode((curr) =>
                          curr === m.code ? null : m.code
                        )
                      }
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      {isExpanded ? "Hide Reference" : "Open Reference"}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-[#111111] grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <MapReferenceViewer
                      mapCode={m.code}
                      labelLanguage={userProgress.preferredLabelLanguage}
                      onChangeLabelLanguage={(l) =>
                        void onPatchUserProgress({ preferredLabelLanguage: l })
                      }
                    />

                    <div className="space-y-3 text-xs font-bangla">
                      <div className="p-3 bg-white border border-[#111111] space-y-1">
                        <div className="font-mono text-[10px] font-extrabold text-[#15803D]">
                          MUST-SHOW ANCHORS &amp; FACTS
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[#111111]">
                          {(isEn
                            ? m.mustShowAnchorsEn
                            : m.mustShowAnchorsBn
                          ).map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 bg-[#FEF2F2] border border-[#DC2626] space-y-1">
                        <div className="font-mono text-[10px] font-extrabold text-[#B91C1C]">
                          AVOID THESE MISTAKES
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[#111111]">
                          {(isEn
                            ? m.antiTverskyTrapsEn
                            : m.antiTverskyTrapsBn
                          ).map((t, i) => (
                            <li key={i}>{t}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `coach-${m.code}`,
                              buildMapStrokeCoachPrompt({
                                mapCode: m.code,
                                phaseNumber: activePhaseNumber,
                                labelLanguage:
                                  userProgress.preferredLabelLanguage,
                              })
                            )
                          }
                          className="btn-outline-ink px-3 py-1.5 text-xs"
                        >
                          {copiedKey === `coach-${m.code}` ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copy /bcs-map-stroke-coach</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `ov-${m.code}`,
                              buildMapOverlayMakerPrompt({
                                mapCode: m.code,
                                labelLanguage:
                                  userProgress.preferredLabelLanguage,
                              })
                            )
                          }
                          className="btn-outline-ink px-3 py-1.5 text-xs"
                        >
                          {copiedKey === `ov-${m.code}` ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copy /bcs-map-overlay-maker</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Extra Topic Layers (O1-O6) */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex items-start gap-2 border-b border-[#E4E4DF] pb-3">
          <Layers className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-lg font-extrabold text-[#111111] font-bangla">
              {isEn
                ? "6 Extra Topic Layers (O1–O6) — Add in 8–10s ONLY After Base Maps Are Fast (Months 7+)"
                : "৬টি বাড়তি বিষয়ভিত্তিক স্তর (O1–O6) — মূল ম্যাপ দ্রুত হয়ে গেলে মাস ৭ থেকে যোগ করুন"}
            </h3>
            <p className="text-xs text-[#52525B] font-bangla mt-1">
              These are NOT Clear Check Sheets — they are small data layers
              (Ports, Padma Bridge, Hormuz, Bay of Bengal) you draw on top of an
              already-mastered base map in Phase 4 (Months 7+).{" "}
              <span className="text-[#111111]">
                (এগুলো যাচাই শিট নয়; বরং মাস ৭ থেকে মূল ম্যাপের ওপর ৮–১০
                সেকেন্ডে নদী/বন্দর/করিডর আঁকার জন্য)।
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MODULAR_OVERLAYS_6.map((o) => {
            const card = cardByCode.get(o.code);
            return (
              <div
                key={o.code}
                className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5 text-xs font-bangla">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-mono font-bold">
                      {o.code} · On {o.compatibleBases.join(" / ")} ·{" "}
                      {o.targetOverlaySecs}s
                    </span>
                    <span className="font-mono text-[10px] text-[#52525B]">
                      {card?.unlocked
                        ? `Box ${card.leitnerSlot}/5`
                        : `Phase 4 (Day ${o.introDay})`}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-[#111111]">
                    {isEn ? o.nameEn : o.nameBn}
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[#111111]">
                    {(isEn ? o.drawStepsEn : o.drawStepsBn).map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ul>
                  <div className="p-2 bg-white border border-[#E4E4DF] text-[11px] text-[#52525B]">
                    {(isEn ? o.keyFactsEn : o.keyFactsBn).join(" · ")}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {!card?.unlocked && (
                    <button
                      type="button"
                      disabled={busyCode === o.code}
                      onClick={() => void triggerCardAction(o.code, "unlock")}
                      className="btn-outline-ink px-2.5 py-1 text-xs font-bangla"
                    >
                      <LockOpen className="w-3 h-3" />
                      <span>Start Early (আগেই চালু)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onPatchDailyLog({
                        targetMapCode: o.compatibleBases[0] ?? "M1",
                        targetOverlayCode: o.code as OverlayCode,
                      });
                      onJumpToCockpit();
                    }}
                    className="btn-emerald-flat px-3 py-1 text-xs"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>
                      Practice {o.compatibleBases[0]}+{o.code}
                    </span>
                  </button>
                  {card?.unlocked && (
                    <button
                      type="button"
                      disabled={busyCode === o.code}
                      onClick={() =>
                        void triggerCardAction(o.code, "miss_card")
                      }
                      className="btn-outline-ink px-2.5 py-1 text-xs"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Back to Box 1</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
