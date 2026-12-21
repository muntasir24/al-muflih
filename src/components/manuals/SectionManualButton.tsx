"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Play,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { SECTION_MANUALS, type ManualSectionKey } from "./manual-content";
import { SectionSimulatorRouter } from "./SectionSimulators";

interface SectionManualButtonProps {
  section: ManualSectionKey;
}

type ManualTab = "sim" | "steps" | "tips";

export function SectionManualButton({ section }: SectionManualButtonProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ManualTab>("sim");

  const manual = SECTION_MANUALS[section];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setActiveTab("sim");
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#FEF9C3] hover:bg-[#FACC15] px-3 py-1.5 font-mono text-[11px] font-extrabold text-[#111111] cursor-pointer transition-colors shrink-0"
        title="Open Beginner Manual & Interactive Feature Simulator"
      >
        <HelpCircle className="w-3.5 h-3.5" />
        <span>Manual &amp; Sim</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={manual.title}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] flex flex-col border-2 border-[#111111] bg-white shadow-[6px_6px_0px_0px_#111111]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#111111] text-white px-4 py-3.5 sm:px-6 flex items-start justify-between gap-3">
              <div>
                <span className="inline-block bg-[#16A34A] text-white font-mono text-[10px] font-extrabold px-2 py-0.5 uppercase tracking-wider">
                  {manual.badge}
                </span>
                <h2 className="mt-1.5 text-base sm:text-lg font-extrabold">
                  {manual.title}
                </h2>
                <p className="text-xs text-[#D4D4D8] mt-0.5">
                  {manual.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="border border-white/30 p-1.5 text-white hover:bg-white hover:text-[#111111] cursor-pointer shrink-0"
                aria-label="Close Manual"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Goal Banner */}
            <div className="bg-[#ECFDF3] border-b border-[#111111] px-4 py-2.5 sm:px-6 text-xs text-[#14532D]">
              <div>
                <strong>Goal:</strong> {manual.oneLineGoal}
              </div>
              <div className="mt-0.5 text-[11px]">
                <strong>When to use:</strong> {manual.whenToUse}
              </div>
            </div>

            {/* 3-Tab Switcher */}
            <div className="grid grid-cols-3 border-b-2 border-[#111111] bg-white">
              <button
                type="button"
                onClick={() => setActiveTab("sim")}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 font-mono text-[11px] sm:text-xs font-bold border-r border-[#111111] cursor-pointer ${
                  activeTab === "sim"
                    ? "bg-[#FACC15] text-[#111111]"
                    : "bg-white text-[#52525B] hover:bg-[#FBFBF8]"
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>1. Try Simulator</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("steps")}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 font-mono text-[11px] sm:text-xs font-bold border-r border-[#111111] cursor-pointer ${
                  activeTab === "steps"
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#52525B] hover:bg-[#FBFBF8]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>2. Step-by-Step</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tips")}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 font-mono text-[11px] sm:text-xs font-bold cursor-pointer ${
                  activeTab === "tips"
                    ? "bg-[#16A34A] text-white"
                    : "bg-white text-[#52525B] hover:bg-[#FBFBF8]"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>3. Max Benefit Tips</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {activeTab === "sim" && <SectionSimulatorRouter section={section} />}

              {activeTab === "steps" && (
                <div className="space-y-3">
                  {manual.steps.map((st) => (
                    <div
                      key={st.title}
                      className="border-2 border-[#111111] bg-[#FBFBF8] p-3.5 space-y-1.5 text-xs"
                    >
                      <div className="font-extrabold text-sm text-[#111111]">
                        {st.title}
                      </div>
                      <p className="text-[#111111] font-bangla leading-relaxed">
                        <strong>How to use:</strong> {st.howTo}
                      </p>
                      <p className="text-[#15803D] font-semibold">
                        <strong>Why it helps:</strong> {st.whyItHelps}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "tips" && (
                <div className="space-y-3">
                  {manual.proTips.map((tip, i) => (
                    <div
                      key={i}
                      className="border-2 border-[#111111] bg-white p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex items-start gap-2 text-[#14532D] font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <span>
                          <strong>DO THIS:</strong> {tip.doThis}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-[#991B1B] font-semibold border-t border-[#E4E4DF] pt-2">
                        <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                        <span>
                          <strong>AVOID THIS:</strong> {tip.avoidThis}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
