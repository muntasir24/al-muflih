"use client";

import { MoonStar, Sparkles, CheckCircle2, MapPin } from "lucide-react";
import { format12Hour } from "@/lib/ibadah/aladhan";
import type { AlAdhanDayData, IbadahSettingsSnapshot } from "@/lib/ibadah/types";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface PrayerTimesBannerProps {
  todayData: AlAdhanDayData | null;
  loadingTimes: boolean;
  settings: IbadahSettingsSnapshot;
  tahajjudDone: boolean;
  onToggleTahajjud: () => void;
}

export function PrayerTimesBanner({
  todayData,
  loadingTimes,
  settings,
  tahajjudDone,
  onToggleTahajjud,
}: PrayerTimesBannerProps) {
  const { lang } = useUiLanguage();
  const tahajjudRule = settings.ibadahScoringRules.tahajjud;

  return (
    <section className="card-crisp bg-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-extrabold text-[#111111]">
          <MoonStar className="w-4 h-4 text-[#16A34A]" />
          {lang === "en" ? "TAHAJJUD WINDOW:" : "তাহাজ্জুদের সময়:"}
        </span>

        {loadingTimes && !todayData ? (
          <AlMuflihSpinner size="xs" label="Loading..." />
        ) : todayData ? (
          <span className="px-2.5 py-1 bg-[#FBFBF8] border border-[#111111] font-mono text-xs font-extrabold text-[#111111]">
            {format12Hour(todayData.timings.Lastthird)} –{" "}
            {format12Hour(todayData.timings.Fajr)}
          </span>
        ) : (
          <span className="text-xs font-mono text-[#52525B]">
            Last Third of the Night
          </span>
        )}

        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#52525B]">
          <MapPin className="w-3 h-3 text-[#16A34A]" />
          {settings.city}
          {todayData ? ` · ${todayData.hijriFormatted}` : ""}
        </span>
      </div>

      <button
        type="button"
        onClick={onToggleTahajjud}
        className={`px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
          tahajjudDone
            ? "bg-[#ECFDF3] text-[#15803D] border-2 border-[#16A34A] shadow-[2px_2px_0px_#16A34A]"
            : "btn-secondary"
        }`}
      >
        {tahajjudDone ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {lang === "en"
                ? `Tahajjud Done (+${tahajjudRule.donePoints})`
                : `তাহাজ্জুদ সম্পন্ন (+${tahajjudRule.donePoints})`}
            </span>
          </>
        ) : (
          <>
            <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>
              {lang === "en"
                ? `Mark Tahajjud (${tahajjudRule.optional ? "Optional" : `+${tahajjudRule.donePoints}`})`
                : "তাহাজ্জুদ (ঐচ্ছিক)"}
            </span>
          </>
        )}
      </button>
    </section>
  );
}
