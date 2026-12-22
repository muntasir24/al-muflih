"use client";

import { CheckCircle2, Circle, ExternalLink } from "lucide-react";
import {
  ENTRY_TO_EXIT_PROTOCOL,
  FOURTEEN_DAY_COUNTDOWN,
  FREE_2026_AI_STACK,
  HUMAN_EXPOSURE_LADDER,
  PHASE_BENCHMARKS,
  YOODLI_FIVE_MILESTONES,
} from "@/lib/viva/blueprint-data";
import type {
  VivaDressProfile,
  VivaSettingsDTO,
  VivaWorkspacePayload,
} from "@/lib/viva/types";

interface Props {
  data: VivaWorkspacePayload;
  onUpdateSettings: (patch: Partial<VivaSettingsDTO>) => Promise<void>;
}

const DRESS_DETAILS: Record<VivaDressProfile, string> = {
  male_formal:
    "Ironed light-colored full-sleeve shirt (white/sky blue), dark trousers (black/navy), sober matching tie (optional), black socks, matching belt, polished black rubber-soled Oxford shoes.",
  male_panjabi:
    "Crisp, clean formal panjabi-payjama with neat grooming (for religiously observant candidates with a beard) and quiet rubber-soled shoes.",
  female_saree:
    "Modest, light-colored cotton or Katan saree (or neat formal three-piece), comfortable flat/low-heeled shoes, subtle makeup, neatly styled hair, zero noisy bangles.",
};

export function VivaStackAndRoadmapTab({ data, onUpdateSettings }: Props) {
  const s = data.settings;

  const toggleYoodliSlot = async (slot: number) => {
    const exists = s.yoodliUsedSlots.includes(slot);
    const next = exists
      ? s.yoodliUsedSlots.filter((n) => n !== slot)
      : [...s.yoodliUsedSlots, slot].sort((a, b) => a - b);
    await onUpdateSettings({ yoodliUsedSlots: next });
  };

  const toggleCountdown = async (key: string) => {
    const next = {
      ...s.countdownChecklist,
      [key]: !s.countdownChecklist[key],
    };
    await onUpdateSettings({ countdownChecklist: next });
  };

  return (
    <div className="space-y-6">
      {/* Yoodli 5-Slot Budget & Zero-Taka 2026 AI Stack */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#111111]">
          Yoodli 5-Lifetime-Slot Rationing (Protect Free Audits!)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
          {YOODLI_FIVE_MILESTONES.map((m) => {
            const used = s.yoodliUsedSlots.includes(m.slot);
            return (
              <button
                key={m.slot}
                type="button"
                onClick={() => void toggleYoodliSlot(m.slot)}
                className={`border-2 p-2.5 text-left cursor-pointer ${
                  used
                    ? "border-[#16A34A] bg-[#ECFDF3]"
                    : "border-[#111111] bg-[#FBFBF8]"
                }`}
              >
                <div className="font-mono font-bold flex items-center justify-between">
                  <span>Slot #{m.slot}</span>
                  <span>{used ? "✓ USED" : "READY"}</span>
                </div>
                <div className="font-bold mt-1">{m.timing}</div>
                <div className="text-[11px] text-[#52525B]">{m.purpose}</div>
              </button>
            );
          })}
        </div>

        <h3 className="text-sm font-extrabold text-[#111111] pt-2">
          Zero-Taka 2026 AI Stack (Bangladesh Access Guide)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {FREE_2026_AI_STACK.map((tool) => (
            <div
              key={tool.name}
              className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-1.5"
            >
              <div className="font-extrabold text-[#111111]">{tool.name}</div>
              <div className="text-[#52525B]">{tool.role}</div>
              <div className="text-[11px] text-[#14532D] font-semibold">
                {tool.tier}
              </div>
              <a
                href={tool.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#16A34A] hover:underline"
              >
                Open Tool <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Graduated Human Exposure Ladder */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#111111]">
            Graduated Human Exposure Ladder (Bridge AI → Agargaon)
          </h3>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <button
              type="button"
              onClick={() =>
                void onUpdateSettings({
                  toastmastersVisits: s.toastmastersVisits + 1,
                })
              }
              className="border border-[#111111] bg-[#FBFBF8] px-2.5 py-1 font-bold cursor-pointer"
            >
              Toastmasters: {s.toastmastersVisits} (+1)
            </button>
            <button
              type="button"
              onClick={() =>
                void onUpdateSettings({ peerPanelsDone: s.peerPanelsDone + 1 })
              }
              className="border border-[#111111] bg-[#FBFBF8] px-2.5 py-1 font-bold cursor-pointer"
            >
              Peer Panels: {s.peerPanelsDone} (+1)
            </button>
            <button
              type="button"
              onClick={() =>
                void onUpdateSettings({ humanMocksDone: s.humanMocksDone + 1 })
              }
              className="border border-[#16A34A] bg-[#ECFDF3] text-[#15803D] px-2.5 py-1 font-bold cursor-pointer"
            >
              Human Mocks: {s.humanMocksDone}/5 (+1)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {HUMAN_EXPOSURE_LADDER.map((r) => (
            <div
              key={r.rung}
              className="border border-[#111111] bg-[#FBFBF8] p-3.5 space-y-1"
            >
              <div className="font-extrabold text-[#111111]">{r.rung}</div>
              <p className="text-[#52525B] leading-relaxed">{r.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Entry-to-Exit Protocol & Dress Code */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#111111]">
            Entry-to-Exit Protocol &amp; Formal Dress Code
          </h3>
          <div className="inline-flex border border-[#111111] text-xs font-mono">
            {(
              [
                ["male_formal", "Shirt & Tie"],
                ["male_panjabi", "Formal Panjabi"],
                ["female_saree", "Cotton/Katan Saree"],
              ] as Array<[VivaDressProfile, string]>
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => void onUpdateSettings({ dressProfile: k })}
                className={`px-2.5 py-1 font-bold cursor-pointer ${
                  s.dressProfile === k
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-[#16A34A] bg-[#ECFDF3] p-3 text-xs text-[#14532D]">
          <strong>Selected Attire Standard:</strong>{" "}
          {DRESS_DETAILS[s.dressProfile]}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          {ENTRY_TO_EXIT_PROTOCOL.map((st) => (
            <div
              key={st.step}
              className="border border-[#D4D4CE] bg-[#FBFBF8] p-3 space-y-1"
            >
              <div className="font-extrabold text-[#111111]">{st.step}</div>
              <p className="text-[11px] text-[#52525B]">{st.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Self-Tracking Benchmarks & 14-Day Agargaon Countdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-crisp bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Phase Exit Benchmarks (Weeks 1–32)
            </h3>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span>Wk:</span>
              <input
                type="range"
                min={1}
                max={32}
                value={s.currentWeek}
                onChange={(e) =>
                  void onUpdateSettings({ currentWeek: Number(e.target.value) })
                }
              />
              <span className="font-bold">{s.currentWeek}/32</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="bg-[#111111] text-white text-left">
                  <th className="p-2">Dimension</th>
                  <th className="p-2">M2</th>
                  <th className="p-2">M4</th>
                  <th className="p-2">M6</th>
                  <th className="p-2">M8 Target</th>
                </tr>
              </thead>
              <tbody>
                {PHASE_BENCHMARKS.map((row) => (
                  <tr key={row.dim} className="border-b border-[#E4E4DF]">
                    <td className="p-2 font-bold">{row.dim}</td>
                    <td className="p-2 text-[#52525B]">{row.m2}</td>
                    <td className="p-2 text-[#52525B]">{row.m4}</td>
                    <td className="p-2 text-[#52525B]">{row.m6}</td>
                    <td className="p-2 font-bold text-[#15803D]">{row.m8}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-crisp bg-white p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#111111]">
            Final 14-Day Countdown Before Entering Agargaon
          </h3>
          <div className="space-y-2 text-xs">
            {FOURTEEN_DAY_COUNTDOWN.map((item) => {
              const checked = Boolean(s.countdownChecklist[item.key]);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => void toggleCountdown(item.key)}
                  className={`w-full border p-2.5 text-left flex items-start gap-2.5 cursor-pointer ${
                    checked
                      ? "border-[#16A34A] bg-[#ECFDF3]"
                      : "border-[#D4D4CE] bg-[#FBFBF8]"
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#52525B] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-mono text-[10px] font-bold bg-white border border-[#111111] px-1.5 py-0.5 mr-2">
                      {item.window}
                    </span>
                    <span className={checked ? "line-through text-[#52525B]" : ""}>
                      {item.task}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
