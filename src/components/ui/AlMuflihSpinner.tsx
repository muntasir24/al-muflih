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
  xs: { box: "w-3.5 h-3.5", stroke: 2.8 },
  sm: { box: "w-4 h-4", stroke: 2.6 },
  md: { box: "w-6 h-6", stroke: 2.4 },
  lg: { box: "w-9 h-9", stroke: 2.2 },
};

/**
 * Crisp, smooth minimalist loading spinner.
 * Fluid circular ring with emerald/white arc & subtle track.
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
      className={cn("inline-flex items-center gap-1.5 select-none", className)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn(
          dims.box,
          "animate-spin [animation-duration:650ms] shrink-0"
        )}
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke={invert ? "rgba(255,255,255,0.28)" : "#E4E4DF"}
          strokeWidth={dims.stroke}
        />
        <path
          d="M12 3a9 9 0 0 1 9 9"
          stroke={invert ? "#FFFFFF" : "#16A34A"}
          strokeWidth={dims.stroke}
          strokeLinecap="round"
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

/**
 * Clean centered circular spinner overlay (zero rectangular card or box).
 */
export function CenteredGlobalSpinner({
  label = "Loading...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/25 backdrop-blur-[1px] pointer-events-none"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="w-11 h-11 animate-spin [animation-duration:650ms] drop-shadow-sm"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="15"
          stroke="rgba(17,17,17,0.14)"
          strokeWidth="3.5"
        />
        <path
          d="M20 5a15 15 0 0 1 15 15"
          stroke="#16A34A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  );
}

interface PageLoadingStateProps {
  badge?: string;
  title?: string;
  subtitle?: string;
}

/**
 * Route-level loading fallback rendered across Next.js loading.tsx boundaries.
 * Displays the unified centered circular spinner with zero boxy card wrappers.
 */
export function PageLoadingState(props: PageLoadingStateProps = {}) {
  void props;
  return (
    <div className="min-h-[60vh]">
      <CenteredGlobalSpinner label="Loading page..." />
    </div>
  );
}
