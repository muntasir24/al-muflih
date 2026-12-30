"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";

interface SectionGuideBannerProps {
  badgeText: string;
  titleBn: string;
  titleEn: string;
  steps: ReadonlyArray<{
    step: string;
    bn: string;
    en: string;
  }>;
  defaultOpen?: boolean;
}

export function SectionGuideBanner({
  badgeText,
  titleBn,
  titleEn,
  steps,
  defaultOpen = false,
}: SectionGuideBannerProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-2 border-[#111111] bg-[#F0FDF4]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#DCFCE7] transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <HelpCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 bg-[#111111] text-[#4ADE80]">
            {badgeText}
          </span>
          <span className="font-bold text-[#111111] font-bangla">
            {titleBn}
          </span>
          <span className="text-[#52525B] hidden sm:inline">• {titleEn}</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#15803D] shrink-0">
          <span>{open ? "Hide" : "How to Use"}</span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-[#16A34A]/30 bg-white grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          {steps.map((s) => (
            <div
              key={s.step}
              className="p-3 bg-[#FBFBF8] border border-[#111111] space-y-1"
            >
              <span className="font-mono text-[10px] font-extrabold text-[#16A34A]">
                {s.step}
              </span>
              <p className="font-bangla font-semibold text-[#111111] leading-snug">
                {s.bn}
              </p>
              <p className="text-[11px] text-[#52525B] leading-snug">{s.en}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
