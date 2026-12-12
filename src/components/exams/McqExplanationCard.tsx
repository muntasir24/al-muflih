"use client";

import {
  ExternalLink,
  Lightbulb,
  Sparkles,
  CheckCircle2,
  XCircle,
  BookOpen,
  History,
  Target,
  RefreshCw,
} from "lucide-react";
import {
  formatOptionLabel,
  OPTION_KEYS,
  type McqExplanationDTO,
  type McqLanguage,
  type OptionKey,
} from "@/lib/exams/types";
import { McqVisualStage } from "./McqVisualStage";

interface McqExplanationCardProps {
  language: McqLanguage;
  correctOption: OptionKey;
  options: Record<OptionKey, string>;
  referenceSource?: string | null;
  bookSolutionMd?: string | null;
  explanation?: McqExplanationDTO | null;
  onUpgradeVisual?: () => void;
  upgrading?: boolean;
}

export function McqExplanationCard({
  language,
  correctOption,
  options,
  referenceSource,
  bookSolutionMd,
  explanation,
  onUpgradeVisual,
  upgrading = false,
}: McqExplanationCardProps) {
  if (!referenceSource && !bookSolutionMd && !explanation) return null;

  const wrongKeys = OPTION_KEYS.filter((k) => k !== correctOption);
  const isBangla = language === "bn";
  const isLegacyCache =
    Boolean(explanation) &&
    !explanation?.visual &&
    (!explanation?.deepHistoryBullets || explanation.deepHistoryBullets.length === 0);

  const verificationLabel =
    explanation?.verificationMode === "google_search"
      ? "Google Search Verified"
      : explanation?.verificationMode === "wikipedia_ai"
        ? "Wikipedia + AI Verified"
        : "Book + AI Verified";

  return (
    <div className="mt-3 rounded-xl border-1.5 border-[#111111] bg-[#FBFBF8] p-4 sm:p-5 space-y-3.5 text-[13px] sm:text-sm leading-[1.7] font-bangla">
      {(referenceSource || explanation?.verificationMode) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#E4E4DF]">
          {referenceSource ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#B45309] bg-[#FFFBEB] px-2.5 py-0.5 text-[10px] font-bold text-[#9A3412]">
              Ref: {referenceSource}
            </span>
          ) : (
            <span />
          )}
          {explanation?.verificationMode && (
            <span
              className={`px-2 py-0.5 font-mono text-[10px] font-bold border ${
                explanation.verificationMode === "google_search"
                  ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                  : explanation.verificationMode === "wikipedia_ai"
                    ? "border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A]"
                    : "border-[#52525B] bg-white text-[#52525B]"
              }`}
            >
              {verificationLabel}
            </span>
          )}
        </div>
      )}

      {/* Book Solution / Source Fact */}
      {bookSolutionMd && (
        <div className="p-2.5 bg-white border border-[#E4E4DF]">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#52525B] mb-1">
            <BookOpen className="w-3 h-3 text-[#16A34A]" />
            {isBangla ? "বইয়ের মূল তথ্য / সমাধান" : "Book Source Fact / Solution"}
          </div>
          <p className="text-[#27272A] whitespace-pre-wrap">{bookSolutionMd}</p>
        </div>
      )}

      {explanation && (
        <>
          {/* 1. Animated Visual Stage (Map / Timeline / Flow / Compare) */}
          {explanation.visual && explanation.visual.type !== "none" && (
            <McqVisualStage visual={explanation.visual} />
          )}

          {/* Legacy cache upgrade banner */}
          {isLegacyCache && onUpgradeVisual && (
            <div className="p-2 bg-[#FEF9C3] border border-[#111111] flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-[#111111]">
                Older cached note — upgrade to add Animated Map/Visual &amp; Deep BCS History
              </span>
              <button
                type="button"
                onClick={onUpgradeVisual}
                disabled={upgrading}
                className="inline-flex items-center gap-1 px-2 py-1 bg-[#111111] text-[#FACC15] font-mono text-[10px] font-bold disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={`w-3 h-3 ${upgrading ? "animate-spin" : ""}`} />
                {upgrading ? "Upgrading..." : "Upgrade Visual"}
              </button>
            </div>
          )}

          {/* 2. Core Concept + Why Correct */}
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#15803D] mb-1">
              <Sparkles className="w-3 h-3" />
              {isBangla ? "মূল ধারণা ও পটভূমি" : "Concept & Background"}
            </div>
            <p className="text-[#111111]">{explanation.concept}</p>
          </div>

          <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A]">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#15803D] mb-0.5">
              <CheckCircle2 className="w-3 h-3" />
              {isBangla
                ? `কেন (${formatOptionLabel(correctOption, language)}) সঠিক`
                : `Why (${formatOptionLabel(correctOption, language)}) is Correct`}
            </div>
            <p className="text-[#111111] font-medium">{explanation.whyCorrect}</p>
          </div>

          {/* 3. Deep History & BCS Exam Angles ("ব্যাখ্যা থেকে বিসিএস প্রশ্ন আসে") */}
          {explanation.deepHistoryBullets && explanation.deepHistoryBullets.length > 0 && (
            <div className="p-2.5 bg-white border border-[#111111] space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#111111]">
                <History className="w-3 h-3 text-[#16A34A]" />
                {isBangla ? "বিস্তারিত ইতিহাস ও তথ্য (More Info)" : "Deep History & Context (More Info)"}
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[#27272A]">
                {explanation.deepHistoryBullets.map((item, idx) => (
                  <li key={`hist-${idx}`}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {explanation.bcsAngles && explanation.bcsAngles.length > 0 && (
            <div className="p-2.5 bg-[#F0FDF4] border border-[#16A34A] space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#14532D]">
                <Target className="w-3 h-3 text-[#16A34A]" />
                {isBangla
                  ? "বিসিএস এঙ্গেল — এখান থেকে নতুন প্রশ্ন আসতে পারে"
                  : "High-Yield BCS Angles (Follow-up Questions)"}
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[#111111]">
                {explanation.bcsAngles.map((angle, idx) => (
                  <li key={`bcs-${idx}`}>{angle}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 4. Why Other 3 Options Are Wrong (360° Option Dissection) */}
          {wrongKeys.some((k) => Boolean(explanation.whyOthersWrong?.[k])) && (
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#B91C1C]">
                <XCircle className="w-3 h-3" />
                {isBangla
                  ? "কেন বাকি উত্তরগুলো হলো না (৩৬০° বিশ্লেষণ)"
                  : "Why Other Options Are Wrong (360° Dissection)"}
              </div>
              <div className="space-y-2">
                {wrongKeys.map((k) => {
                  const reason = explanation.whyOthersWrong?.[k];
                  if (!reason) return null;
                  const cleanOpt = options[k].trim().replace(/[.:।\s]+$/, "");
                  return (
                    <div
                      key={k}
                      className="rounded-lg border border-[#FECACA]/70 bg-[#FFFBFB] p-2.5 sm:p-3 text-xs leading-relaxed text-[#27272A]"
                    >
                      <span className="font-mono font-bold text-[#B91C1C] mr-1.5">
                        ({formatOptionLabel(k, language)}) {cleanOpt}:
                      </span>
                      <span>{reason}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. Memory Hook */}
          {explanation.memoryHook && (
            <div className="p-2.5 bg-[#FEF9C3] border border-[#111111]">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#854D0E] mb-0.5">
                <Lightbulb className="w-3 h-3" />
                {isBangla ? "মনে রাখার টেকনিক (Memory Hook)" : "Memory Hook"}
              </div>
              <p className="text-[#111111] font-semibold">{explanation.memoryHook}</p>
            </div>
          )}

          {/* 6. Grounded Web Sources */}
          {explanation.sources && explanation.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#E4E4DF]">
              <span className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                Sources:
              </span>
              {explanation.sources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#111111] text-[10px] font-mono text-[#111111] hover:bg-[#ECFDF3]"
                >
                  <span className="max-w-[160px] truncate">{s.title}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
