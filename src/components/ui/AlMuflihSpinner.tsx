"use client";

import { cn } from "@/lib/utils";

type SpinnerSize = "xs" | "sm" | "md" | "lg";

interface AlMuflihSpinnerProps {
  size?: SpinnerSize;
  label?: string;
  className?: string;
  invert?: boolean;
}

const SIZE_MAP: Record<SpinnerSize, { box: string; stroke: number }> = {
  xs: { box: "w-3.5 h-3.5", stroke: 3.2 },
  sm: { box: "w-5 h-5", stroke: 3 },
  md: { box: "w-8 h-8", stroke: 2.8 },
  lg: { box: "w-12 h-12", stroke: 2.6 },
};

/**
 * Crisp ShobdoAI-style minimalist loading spinner.
 * Geometric Swiss ring with emerald arc & crisp ink track.
 */
export function AlMuflihSpinner({
  size = "md",
  label,
  className,
  invert = false,
}: AlMuflihSpinnerProps) {
  const dims = SIZE_MAP[size];

  return (
    <span
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2 select-none", className)}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className={cn(dims.box, "animate-spin shrink-0")}
        aria-hidden="true"
      >
        <rect
          x="3"
          y="3"
          width="30"
          height="30"
          rx="4"
          stroke={invert ? "rgba(255,255,255,0.28)" : "#E4E4DF"}
          strokeWidth={dims.stroke}
        />
        <path
          d="M18 3H29C31.2091 3 33 4.79086 33 7V18"
          stroke={invert ? "#FFFFFF" : "#16A34A"}
          strokeWidth={dims.stroke}
          strokeLinecap="square"
        />
        <path
          d="M18 33H7C4.79086 33 3 31.2091 3 29V23"
          stroke={invert ? "#FACC15" : "#111111"}
          strokeWidth={dims.stroke}
          strokeLinecap="square"
        />
      </svg>
      {label ? (
        <span
          className={cn(
            "font-mono font-bold tracking-wider uppercase",
            size === "xs" ? "text-[11px]" : "text-xs",
            invert ? "text-white" : "text-[#111111]"
          )}
        >
          {label}
        </span>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </span>
  );
}

interface PageLoadingStateProps {
  badge?: string;
  title?: string;
  subtitle?: string;
}

export function PageLoadingState({
  badge = "AL-MUFLIH • LOADING",
  title = "Preparing your workspace...",
  subtitle = "Fetching live data from Singapore Neon Postgres 18.",
}: PageLoadingStateProps) {
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-md mx-auto card-featured overflow-hidden">
        <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold px-5 py-1.5 tracking-wider uppercase border-b border-[#111111] flex items-center justify-between">
          <span>★ {badge}</span>
          <span className="inline-block w-2 h-2 bg-[#FACC15] border border-[#111111]" />
        </div>
        <div className="p-7 flex flex-col items-center text-center">
          <div className="w-16 h-16 border-2 border-[#111111] bg-[#FBFBF8] shadow-[3px_3px_0px_#16A34A] flex items-center justify-center mb-5">
            <AlMuflihSpinner size="md" />
          </div>
          <h2 className="text-lg font-extrabold text-[#111111] tracking-tight">
            {title}
          </h2>
          <p className="text-xs text-[#52525B] mt-1.5">{subtitle}</p>
          <div className="w-full mt-6 space-y-2.5">
            <div className="h-2.5 bg-[#F1F2EE] border border-[#E4E4DF] animate-pulse w-full" />
            <div className="h-2.5 bg-[#ECFDF3] border border-[#BBF7D0] animate-pulse w-4/5 mx-auto" />
            <div className="h-2.5 bg-[#F1F2EE] border border-[#E4E4DF] animate-pulse w-3/5 mx-auto" />
          </div>
        </div>
      </div>
    </main>
  );
}
