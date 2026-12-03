"use client";

import { useEffect, useState } from "react";
import { Clock, MoonStar, Sparkles, CheckCircle2, MapPin } from "lucide-react";
import {
  computeLivePrayerStatus,
  format12Hour,
  formatCountdown,
  type LivePrayerStatus,
} from "@/lib/ibadah/aladhan";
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

  // Start null during SSR so server & initial client HTML match 100% (zero hydration mismatch!)
  const [live, setLive] = useState<LivePrayerStatus | null>(null);

  useEffect(() => {
    if (!todayData) return;
    const tick = () => {
      setLive(computeLivePrayerStatus(todayData, settings.timezone, new Date()));
    };
    const initialTimer = setTimeout(tick, 0);
    const intervalId = setInterval(tick, 1000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalId);
    };
  }, [todayData, settings.timezone]);

  if (loadingTimes && !todayData) {
    return (
      <div className="card-crisp p-5 flex items-center justify-center">
        <AlMuflihSpinner
          size="sm"
          label={
            lang === "en"
              ? `Loading ${settings.city} prayer times...`
              : `${settings.city} নামাজের সময়সূচী লোড হচ্ছে...`
          }
        />
      </div>
    );
  }

  if (!todayData) {
    return (
      <div className="card-crisp p-4 text-xs text-[#52525B] flex items-center justify-between">
        <span>
          {lang === "en"
            ? `Prayer times for ${settings.city} are temporarily unavailable. Your Ibadah logging still works normally.`
            : `${settings.city}-এর নামাজের সময়সূচী সাময়িকভাবে পাওয়া যায়নি। ইবাদাহ ট্র্যাকিং স্বাভাবিকভাবে কাজ করবে।`}
        </span>
      </div>
    );
  }

  const tahajjudRule = settings.ibadahScoringRules.tahajjud;

  const prayerStrip = [
    { key: "Fajr", bn: "ফজর", time: todayData.timings.Fajr },
    { key: "Sunrise", bn: "সূর্যোদয়", time: todayData.timings.Sunrise, muted: true },
    { key: "Dhuhr", bn: "যোহর", time: todayData.timings.Dhuhr },
    { key: "Asr", bn: "আসর", time: todayData.timings.Asr },
    { key: "Maghrib", bn: "মাগরিব", time: todayData.timings.Maghrib },
    { key: "Isha", bn: "ইশা", time: todayData.timings.Isha },
  ];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Live Next Salah & Focus Window Bar */}
      <div className="lg:col-span-7 card-featured overflow-hidden flex flex-col justify-between">
        <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold px-5 py-1.5 tracking-wider uppercase border-b border-[#111111] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {settings.city.toUpperCase()} • {settings.madhab.toUpperCase()}
          </span>
          <span>{todayData.hijriFormatted}</span>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
                {lang === "en"
                  ? `NEXT SALAH & FOCUS WINDOW${
                      live ? ` (${live.currentWindowLabel})` : ""
                    }`
                  : `পরবর্তী সালাত ও ফোকাস উইন্ডো${
                      live ? ` (${live.currentWindowLabel})` : ""
                    }`}
              </p>
              <div className="mt-1 flex items-baseline gap-2.5">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight">
                  {live ? live.nextPrayerName : "Syncing..."}
                </h2>
                {live && (
                  <span className="font-mono text-sm font-bold text-[#16A34A]">
                    {format12Hour(live.nextPrayerTime)}
                  </span>
                )}
              </div>
            </div>

            <div className="text-right">
              <span
                suppressHydrationWarning
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FBFBF8] border-2 border-[#111111] font-mono text-lg font-extrabold text-[#111111]"
              >
                <Clock className="w-4 h-4 text-[#16A34A]" />
                {live ? formatCountdown(live.secondsUntilNext) : "--:--:--"}
              </span>
              <p className="text-[10px] font-mono text-[#52525B] mt-1">
                {lang === "en" ? "REMAINING IN WINDOW" : "বাকি সময়"}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-2.5 w-full bg-[#F1F2EE] border border-[#111111] overflow-hidden">
              <div
                className="h-full bg-[#16A34A] transition-all duration-700"
                style={{ width: `${live?.windowProgressPct ?? 0}%` }}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {prayerStrip.map((p) => {
              const isNext = live?.nextPrayerName === p.key;
              return (
                <div
                  key={p.key}
                  className={`px-2 py-2 border text-center transition-colors ${
                    isNext
                      ? "bg-[#ECFDF3] border-2 border-[#16A34A]"
                      : p.muted
                      ? "bg-[#FBFBF8] border-[#E4E4DF] text-[#52525B]"
                      : "bg-white border-[#E4E4DF]"
                  }`}
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#52525B]">
                    {lang === "en" ? p.key : p.bn}
                  </div>
                  <div className="text-xs font-mono font-bold text-[#111111] mt-0.5">
                    {format12Hour(p.time)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Last Third of the Night — Tahajjud Countdown (Optional by default) */}
      <div className="lg:col-span-5 card-ink p-5 flex flex-col justify-between bg-white">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#111111]">
              <MoonStar className="w-4 h-4 text-[#16A34A]" />
              {lang === "en" ? "LAST THIRD • TAHAJJUD" : "রাতের শেষ তৃতীয়াংশ • তাহাজ্জুদ"}
            </span>
            {live?.isInTahajjudWindow ? (
              <span className="badge-yellow text-[10px] font-mono px-2 py-0.5 border border-[#111111]">
                ★ LIVE NOW
              </span>
            ) : (
              <span className="text-[10px] font-mono font-bold text-[#52525B] px-2 py-0.5 bg-[#FBFBF8] border border-[#E4E4DF]">
                {tahajjudRule.optional
                  ? `OPTIONAL · +${tahajjudRule.donePoints} PTS`
                  : `+${tahajjudRule.donePoints} / -${tahajjudRule.missPenalty} PTS`}
              </span>
            )}
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2">
            <div>
              <div
                suppressHydrationWarning
                className="text-3xl font-extrabold font-mono text-[#111111] tracking-tight"
              >
                {live
                  ? formatCountdown(live.tahajjudCountdownSeconds)
                  : "--:--:--"}
              </div>
              <p className="text-xs text-[#52525B] mt-1">
                {live?.isInTahajjudWindow
                  ? lang === "en"
                    ? "Time left until Fajr Adhan"
                    : "ফজরের আযান পর্যন্ত বাকি"
                  : lang === "en"
                  ? "Countdown until Last Third begins"
                  : "তাহাজ্জুদ শুরু হতে বাকি"}
              </p>
            </div>
            <div className="text-right font-mono text-xs">
              <div className="text-[#52525B]">WINDOW</div>
              <div className="font-bold text-[#111111] mt-0.5">
                {format12Hour(todayData.timings.Lastthird)}
              </div>
              <div className="text-[#52525B]">
                to {format12Hour(todayData.timings.Fajr)}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#E4E4DF]">
          <button
            type="button"
            onClick={onToggleTahajjud}
            className={`w-full py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
              tahajjudDone
                ? "bg-[#ECFDF3] text-[#15803D] border-2 border-[#16A34A] shadow-[2px_2px_0px_#16A34A]"
                : "btn-secondary"
            }`}
          >
            {tahajjudDone ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                <span>
                  {lang === "en"
                    ? `Tahajjud Logged (+${tahajjudRule.donePoints} Bonus)`
                    : `তাহাজ্জুদ সম্পন্ন (+${tahajjudRule.donePoints} বোনাস)`}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#16A34A]" />
                <span>
                  {lang === "en"
                    ? "Mark Tahajjud Done (Optional)"
                    : "তাহাজ্জুদ আদায় হয়েছে (ঐচ্ছিক)"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
