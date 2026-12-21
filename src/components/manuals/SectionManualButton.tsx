"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  Play,
  Sparkles,
  X,
  AlertTriangle,
} from "lucide-react";
import { SECTION_MANUALS, type ManualSectionKey } from "./manual-content";
import { StepSimulator } from "./SectionSimulators";

export function SectionManualButton({
  section,
  compact = false,
}: {
  section: ManualSectionKey;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"guided" | "tips">("guided");
  const [activeStep, setActiveStep] = useState(0);
  const [showAllSteps, setShowAllSteps] = useState(false);

  const manual = SECTION_MANUALS[section];
  const totalSteps = manual.steps.length;
  const currentStep = manual.steps[activeStep] ?? manual.steps[0];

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
          setTab("guided");
          setActiveStep(0);
          setShowAllSteps(false);
          setOpen(true);
        }}
        className={`inline-flex items-center gap-1.5 border-2 border-zinc-900 bg-amber-300 hover:bg-amber-400 text-zinc-950 font-mono font-bold uppercase tracking-wider cursor-pointer transition-colors ${
          compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1.5 text-[11px]"
        }`}
        title={`Open ${manual.title} & Interactive Step-by-Step Simulator`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
        <span>Manual &amp; Sim</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white border-2 border-zinc-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-4 py-3 border-b-2 border-zinc-900 bg-zinc-950 text-white">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                  Interactive Beginner&apos;s Guide + Step-by-Step Simulator
                </div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  {manual.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
                aria-label="Close manual"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary Banner */}
            <div className="px-4 py-2.5 bg-emerald-50 border-b border-zinc-200 text-xs text-zinc-800 space-y-1">
              <p>
                <strong className="text-emerald-950">Goal:</strong> {manual.oneLineGoal}
              </p>
              <p>
                <strong className="text-emerald-950">When to use:</strong> {manual.whenToUse}
              </p>
            </div>

            {/* 2-Tab Navigation */}
            <div className="grid grid-cols-2 border-b-2 border-zinc-900 bg-zinc-100 text-xs font-mono font-bold">
              <button
                type="button"
                onClick={() => setTab("guided")}
                className={`flex items-center justify-center gap-1.5 py-2.5 cursor-pointer border-r border-zinc-300 ${
                  tab === "guided"
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>1. Step-by-Step + Live Simulator</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("tips")}
                className={`flex items-center justify-center gap-1.5 py-2.5 cursor-pointer ${
                  tab === "tips"
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>2. Max Benefit Tips</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 overflow-y-auto flex-1 space-y-4">
              {tab === "guided" ? (
                <div className="space-y-4">
                  {/* Stepper Bar + Show All Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {manual.steps.map((s, idx) => {
                        const isSelected = !showAllSteps && activeStep === idx;
                        return (
                          <button
                            key={s.title}
                            type="button"
                            onClick={() => {
                              setShowAllSteps(false);
                              setActiveStep(idx);
                            }}
                            className={`px-2.5 py-1 text-[11px] font-mono font-bold border-2 cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-amber-300 text-zinc-950 border-zinc-900"
                                : "bg-white text-zinc-700 border-zinc-300 hover:border-zinc-900"
                            }`}
                          >
                            Step {idx + 1}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAllSteps((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold border-2 cursor-pointer ${
                        showAllSteps
                          ? "bg-zinc-900 text-white border-zinc-900"
                          : "bg-zinc-100 text-zinc-800 border-zinc-400 hover:border-zinc-900"
                      }`}
                    >
                      <Layers className="w-3 h-3" />
                      <span>{showAllSteps ? "Single Step Mode" : "Show All Steps"}</span>
                    </button>
                  </div>

                  {/* Single Step Mode vs Show All Steps */}
                  {showAllSteps ? (
                    <div className="space-y-5">
                      {manual.steps.map((s, idx) => (
                        <div
                          key={s.title}
                          className="border-2 border-zinc-900 p-3.5 bg-white space-y-3"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                              <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                              <span>{s.title}</span>
                            </div>
                            <p className="text-xs text-zinc-800 leading-relaxed">
                              <strong>How to use:</strong> {s.howTo}
                            </p>
                            <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 leading-relaxed">
                              <strong>Why it helps:</strong> {s.whyItHelps}
                            </p>
                          </div>
                          <StepSimulator section={section} stepIndex={idx} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="border-2 border-zinc-900 p-3.5 bg-white space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-zinc-950">
                            {currentStep.title}
                          </h3>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-zinc-100 border border-zinc-300 text-zinc-700 shrink-0">
                            {activeStep + 1} / {totalSteps}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-800 leading-relaxed">
                          <strong>How to use:</strong> {currentStep.howTo}
                        </p>
                        <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 leading-relaxed">
                          <strong>Why it helps:</strong> {currentStep.whyItHelps}
                        </p>
                      </div>

                      <StepSimulator section={section} stepIndex={activeStep} />

                      {/* Prev / Next Step Controls */}
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          disabled={activeStep === 0}
                          onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-bold border-2 border-zinc-900 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Previous Step</span>
                        </button>
                        <button
                          type="button"
                          disabled={activeStep === totalSteps - 1}
                          onClick={() =>
                            setActiveStep((s) => Math.min(totalSteps - 1, s + 1))
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-bold border-2 border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <span>Next Step</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border-2 border-emerald-800 bg-emerald-50/70 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-emerald-900">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Do This for Maximum Benefit</span>
                    </div>
                    <ul className="space-y-2 text-xs text-zinc-800 list-disc pl-4">
                      {manual.proTips.map((tip) => (
                        <li key={tip.doThis}>{tip.doThis}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-2 border-rose-800 bg-rose-50/70 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-rose-900">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Common Beginner Mistakes</span>
                    </div>
                    <ul className="space-y-2 text-xs text-zinc-800 list-disc pl-4">
                      {manual.proTips.map((tip) => (
                        <li key={tip.avoidThis}>{tip.avoidThis}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between text-[11px] font-mono text-zinc-600">
              <span>Safe Sandbox — Nothing in this manual changes your saved data.</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3 py-1 border border-zinc-900 bg-zinc-900 text-white font-bold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
