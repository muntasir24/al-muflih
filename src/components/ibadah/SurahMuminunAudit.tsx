"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  X,
  Sparkles,
  Flame,
  Settings2,
  ShieldCheck,
  Lock,
} from "lucide-react";
import {
  computeMuminunStats,
  getSadaqahWindowInfo,
  isPrayerCompleted,
  MUMINUN_TOTAL,
  PRAYER_KEYS,
} from "@/lib/ibadah/scoring";
import {
  DEFAULT_MUMINUN_QUESTIONS,
  type AuditAnswer,
  type IbadahLogDTO,
  type MuminunAuditKey,
  type MuminunCustomQuestions,
  type PrayerKey,
} from "@/lib/ibadah/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface SurahMuminunAuditProps {
  log: IbadahLogDTO;
  lastSadaqahDate: string | null;
  customQuestions: MuminunCustomQuestions | null;
  muminunStreak: number;
  onSetAnswer: (key: MuminunAuditKey, val: AuditAnswer) => void;
  onTogglePrayer: (prayer: PrayerKey, prayed: boolean) => void;
}

interface AyahItem {
  key: MuminunAuditKey;
  ayahRef: string;
  arabic: string;
  uchharonBn: string;
  english: string;
  extraVerses?: Array<{
    arabic: string;
    uchharonBn: string;
    english: string;
  }>;
  isMonthly?: boolean;
  isSalahAudit?: boolean;
}

const AYAH_ITEMS: AyahItem[] = [
  {
    key: "khushuSalah",
    ayahRef: "23:2",
    arabic: "ٱلَّذِينَ هُمْ فِى صَلَاتِهِمْ خَـٰشِعُونَ ٢",
    uchharonBn: "আল্লাযীনা হুম ফী সালাতিহিম খাশি'ঊন",
    english: "Those who humble themselves in prayer;",
    isSalahAudit: true,
  },
  {
    key: "avoidIdleTalk",
    ayahRef: "23:3",
    arabic: "وَٱلَّذِينَ هُمْ عَنِ ٱللَّغْوِ مُعْرِضُونَ ٣",
    uchharonBn: "ওয়াল্লাযীনা হুম আনিল্লাগওয়ি মু'রিদূন",
    english: "Those who avoid idle talk;",
  },
  {
    key: "monthlySadaqah",
    ayahRef: "23:4",
    arabic: "وَٱلَّذِينَ هُمْ لِلزَّكَوٰةِ فَـٰعِلُونَ ٤",
    uchharonBn: "ওয়াল্লাযীনা হুম লিযযাকাতি ফা'ইলূন",
    english: "Those who pay alms-tax (Zakah / Sadaqah);",
    isMonthly: true,
  },
  {
    key: "guardChastity",
    ayahRef: "23:5–7",
    arabic: "وَٱلَّذِينَ هُمْ لِفُرُوجِهِمْ حَـٰفِظُونَ ٥",
    uchharonBn: "ওয়াল্লাযীনা হুম লিফুরূজিহিম হাফিযূন",
    english: "Those who guard their chastity,",
    extraVerses: [
      {
        arabic:
          "إِلَّا عَلَىٰٓ أَزْوَٰجِهِمْ أَوْ مَا مَلَكَتْ أَيْمَـٰنُهُمْ فَإِنَّهُمْ غَيْرُ مَلُومِينَ ٦",
        uchharonBn:
          "ইল্লা 'আলা আযওয়াজিহিম আও মা মালাকাত আইমানুহুম ফা-ইন্নাহুম গাইরু মালূমীন",
        english:
          "except with their spouses or those in their possession, for then they are free from blame,",
      },
      {
        arabic: "فَمَنِ ٱبْتَغَىٰ وَرَآءَ ذَٰلِكَ فَأُو۟لَـٰٓئِكَ هُمُ ٱلْعَادُونَ ٧",
        uchharonBn: "ফামানিবতাগা ওয়ারা-আ যালিকা ফা-উলা-ইকা হুমুল 'আদূন",
        english: "but whoever seeks beyond that are the transgressors;",
      },
    ],
  },
  {
    key: "trustsCovenants",
    ayahRef: "23:8",
    arabic: "وَٱلَّذِينَ هُمْ لِأَمَـٰنَـٰتِهِمْ وَعَهْدِهِمْ رَٰعُونَ ٨",
    uchharonBn: "ওয়াল্লাযীনা হুম লি-আমানাতিহিম ওয়া 'আহদিহিম রা'ঊন",
    english: "Those who are true to their trusts and covenants;",
  },
  {
    key: "guardPrayers",
    ayahRef: "23:9",
    arabic: "وَٱلَّذِينَ هُمْ عَلَىٰ صَلَوَٰتِهِمْ يُحَافِظُونَ ٩",
    uchharonBn: "ওয়াল্লাযীনা হুম 'আলা সালাওয়াতিহিম ইউহাফিযূন",
    english: "And those who are properly observant of their prayers.",
  },
];

const PRAYER_SHORT: Record<PrayerKey, { en: string; bn: string }> = {
  fajr: { en: "Fajr", bn: "ফজর" },
  dhuhr: { en: "Dhuhr", bn: "যোহর" },
  asr: { en: "Asr", bn: "আসর" },
  maghrib: { en: "Maghrib", bn: "মাগরিব" },
  isha: { en: "Isha", bn: "ইশা" },
};

export function SurahMuminunAudit({
  log,
  lastSadaqahDate,
  customQuestions,
  muminunStreak,
  onSetAnswer,
  onTogglePrayer,
}: SurahMuminunAuditProps) {
  const { lang } = useUiLanguage();
  // Local state so after pressing NO on Ayah 2, user can pick which prayers were done, then lock it!
  const [salahPickerOpenForDate, setSalahPickerOpenForDate] = useState<
    string | null
  >(null);

  const sadaqahWindow = getSadaqahWindowInfo(lastSadaqahDate, log.logDate);
  const stats = computeMuminunStats(log.muminunAudit, sadaqahWindow.active);
  const fardCount = PRAYER_KEYS.filter((k) => isPrayerCompleted(log[k])).length;

  return (
    <section className="card-featured overflow-hidden bg-white">
      {/* Compact Header Banner — Ayah 1 */}
      <div className="bg-[#16A34A] text-white px-4 sm:px-5 py-3 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest bg-[#111111] px-2 py-0.5">
              SURAH AL-MU&apos;MINUN • 23:1–11
            </span>
            <span dir="rtl" className="font-arabic text-base sm:text-lg font-bold">
              قَدْ أَفْلَحَ ٱلْمُؤْمِنُونَ ١
            </span>
            <span className="font-bangla text-[11px] text-[#ECFDF3]">
              (কাদ আফলাহাল মু&apos;মিনূন)
            </span>
          </div>
          <p className="text-base sm:text-lg font-extrabold tracking-tight">
            &ldquo;Successful indeed are the believers:&rdquo;
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 bg-white text-[#111111] border-2 border-[#111111] font-mono text-xs font-extrabold">
            {stats.yesCount}/{MUMINUN_TOTAL} YES · {fardCount}/5 WAKT
          </span>
          <Link
            href="/settings#locked-answers"
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#111111] text-white border border-white/30 text-[11px] font-mono font-bold hover:bg-black/80"
            title="Edit locked answers, points, or questions in Settings"
          >
            <Settings2 className="w-3 h-3" />
            <span>Edit in Settings</span>
          </Link>
        </div>
      </div>

      {/* Compact 6-Segment Daily Progress Strip */}
      <div className="px-4 sm:px-5 py-2.5 bg-[#FBFBF8] border-b border-[#E4E4DF]">
        <div className="grid grid-cols-6 gap-1.5">
          {AYAH_ITEMS.map((item) => {
            const rawVal = log.muminunAudit[item.key];
            const effVal: AuditAnswer =
              item.isMonthly && rawVal !== "no" && sadaqahWindow.active
                ? "yes"
                : rawVal;
            return (
              <div
                key={item.key}
                title={`Ayah ${item.ayahRef}: ${effVal ?? "unanswered"}`}
                className={`h-2 border transition-colors ${
                  effVal === "yes"
                    ? "bg-[#16A34A] border-[#111111]"
                    : effVal === "no"
                    ? "bg-[#DC2626] border-[#111111]"
                    : "bg-[#F1F2EE] border-[#E4E4DF]"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Compact 2-Column Ayah Audit Grid */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {AYAH_ITEMS.map((item) => {
          const rawVal = log.muminunAudit[item.key];
          const isAutoSadaqah =
            Boolean(item.isMonthly) && rawVal !== "no" && sadaqahWindow.active;
          const effVal: AuditAnswer = isAutoSadaqah ? "yes" : rawVal;
          const isLocked = effVal !== null;

          const questionText =
            customQuestions?.[item.key]?.trim() ||
            DEFAULT_MUMINUN_QUESTIONS[item.key];

          const showSalahPicker =
            item.isSalahAudit &&
            effVal === "no" &&
            salahPickerOpenForDate === log.logDate;

          return (
            <div
              key={item.key}
              className={`p-4 border-2 transition-colors flex flex-col justify-between gap-3 ${
                effVal === "yes"
                  ? "bg-[#ECFDF3] border-[#16A34A]"
                  : effVal === "no"
                  ? "bg-[#FEF2F2] border-[#DC2626]"
                  : "bg-white border-[#E4E4DF] hover:border-[#111111]"
              }`}
            >
              {/* Verse Block: Big English + Smaller Arabic + Bangla Uchharon */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#FBFBF8] border border-[#111111] text-[#111111]">
                    AYAH {item.ayahRef}
                  </span>
                  {item.isMonthly && sadaqahWindow.active && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FACC15] border border-[#111111] text-[#111111]">
                      <ShieldCheck className="w-3 h-3" />
                      30d Paid ({sadaqahWindow.daysRemaining}d left)
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-base font-extrabold text-[#111111] leading-snug">
                  {item.english}
                </p>

                <p
                  dir="rtl"
                  className="font-arabic text-base sm:text-lg leading-[1.85] text-right text-[#111111]"
                >
                  {item.arabic}
                </p>

                <p className="font-bangla text-[11px] text-[#52525B]">
                  উচ্চারণ: {item.uchharonBn}
                </p>

                {item.extraVerses && (
                  <details className="pt-1 text-[11px] text-[#52525B]">
                    <summary className="cursor-pointer font-mono font-bold text-[#111111] hover:text-[#16A34A]">
                      Show Ayahs 23:6–7
                    </summary>
                    <div className="mt-1.5 space-y-1.5 pl-2 border-l-2 border-[#E4E4DF]">
                      {item.extraVerses.map((ev, idx) => (
                        <div key={idx}>
                          <p className="text-xs font-bold text-[#111111]">
                            {ev.english}
                          </p>
                          <p
                            dir="rtl"
                            className="font-arabic text-sm leading-[1.8] text-right text-[#111111]"
                          >
                            {ev.arabic}
                          </p>
                          <p className="font-bangla text-[11px] text-[#52525B]">
                            উচ্চারণ: {ev.uchharonBn}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>

              {/* Big Question Font + Lock-on-Click YES/NO */}
              <div className="pt-2.5 border-t border-[#E4E4DF]/90 space-y-2.5">
                <p className="text-sm sm:text-base font-extrabold text-[#111111] font-bangla leading-snug">
                  {questionText}
                </p>

                {!isLocked ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSetAnswer(item.key, "yes")}
                      className="py-2 px-3 text-xs font-mono font-extrabold border-2 bg-white text-[#111111] border-[#111111] hover:bg-[#16A34A] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>YES</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSetAnswer(item.key, "no");
                        if (item.isSalahAudit) {
                          setSalahPickerOpenForDate(log.logDate);
                        }
                      }}
                      className="py-2 px-3 text-xs font-mono font-extrabold border-2 bg-white text-[#111111] border-[#111111] hover:bg-[#DC2626] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                      <span>NO</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div
                      className={`px-3 py-2 border-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold ${
                        effVal === "yes"
                          ? "bg-[#16A34A] text-white"
                          : "bg-[#DC2626] text-white"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        {item.isMonthly && effVal === "yes"
                          ? `YOU PAID! (${sadaqahWindow.daysRemaining || 30}d active)`
                          : effVal === "yes"
                          ? "MARKED YES · LOCKED"
                          : `MARKED NO${
                              item.isSalahAudit ? ` (${fardCount}/5 WAKT)` : ""
                            } · LOCKED`}
                      </span>
                      <Link
                        href="/settings#locked-answers"
                        className="underline text-[11px] hover:opacity-85"
                      >
                        Edit in Settings
                      </Link>
                    </div>

                    {/* Ayah 2 NO -> Pick which Salah prayed/missed, then confirm & lock */}
                    {showSalahPicker && (
                      <div className="p-2.5 bg-white border-2 border-[#111111] space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#111111]">
                          <span>
                            {lang === "en"
                              ? "Tap the Salahs you prayed today:"
                              : "যে ওয়াক্তগুলো পড়েছেন সেগুলোতে ট্যাপ করুন:"}
                          </span>
                          <span className="text-[#16A34A]">{fardCount}/5</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {PRAYER_KEYS.map((pk) => {
                            const prayed = isPrayerCompleted(log[pk]);
                            return (
                              <button
                                key={pk}
                                type="button"
                                onClick={() => onTogglePrayer(pk, !prayed)}
                                className={`py-1.5 px-1 text-[10px] font-mono font-bold border text-center cursor-pointer transition-colors ${
                                  prayed
                                    ? "bg-[#16A34A] text-white border-[#111111]"
                                    : "bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]"
                                }`}
                              >
                                <div>
                                  {lang === "en"
                                    ? PRAYER_SHORT[pk].en
                                    : PRAYER_SHORT[pk].bn}
                                </div>
                                <div className="text-[9px] opacity-90">
                                  {prayed ? "✓" : "✕"}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSalahPickerOpenForDate(null)}
                          className="w-full py-1.5 text-[11px] font-mono font-bold bg-[#111111] text-white cursor-pointer hover:bg-black/85"
                        >
                          Done &amp; Lock Salah ({fardCount}/5)
                        </button>
                      </div>
                    )}

                    {/* Compact summary pills when Ayah 2 is locked NO */}
                    {item.isSalahAudit && effVal === "no" && !showSalahPicker && (
                      <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                        {PRAYER_KEYS.map((pk) => {
                          const prayed = isPrayerCompleted(log[pk]);
                          return (
                            <span
                              key={pk}
                              className={`px-1.5 py-0.5 border ${
                                prayed
                                  ? "bg-white border-[#16A34A] text-[#15803D]"
                                  : "bg-white border-[#DC2626] text-[#B91C1C]"
                              }`}
                            >
                              {PRAYER_SHORT[pk].en} {prayed ? "✓" : "✕"}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ayahs 10–11: Compact Al-Firdaws Promise & Live Streak Banner */}
      <div className="mx-4 sm:mx-5 mb-4 sm:mb-5 p-4 bg-[#FFFDF0] border-2 border-[#111111] shadow-[4px_4px_0px_#16A34A] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#15803D]">
            <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
            AYAHS 23:10–11 • THE PROMISE OF AL-FIRDAWS
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#ECFDF3] border-2 border-[#111111] font-mono text-xs font-extrabold text-[#111111]">
            <Flame className="w-3.5 h-3.5 text-[#16A34A]" />
            STREAK: {muminunStreak}d
          </span>
        </div>

        <p className="text-sm sm:text-base font-extrabold text-[#111111]">
          &ldquo;These are the ones who will be awarded Paradise (Al-Firdaws) as their own. They will be there forever.&rdquo;
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <p className="font-bangla text-[11px] text-[#52525B]">
            উচ্চারণ: উলা-ইকা হুমুল ওয়ারিছূন। আল্লাযীনা ইয়ারিছূনাল ফিরদাউসা হুম ফীহা খালিদূন।
          </p>
          <p
            dir="rtl"
            className="font-arabic text-base sm:text-lg text-right text-[#111111]"
          >
            أُو۟لَـٰٓئِكَ هُمُ ٱلْوَٰرِثُونَ ١٠ ٱلَّذِينَ يَرِثُونَ ٱلْفِرْدَوْسَ هُمْ فِيهَا خَـٰلِدُونَ ١١
          </p>
        </div>

        <div className="pt-2 border-t border-[#E4E4DF] text-xs sm:text-sm font-extrabold text-[#111111]">
          You&apos;re at a streak of{" "}
          <span className="px-2 py-0.5 bg-[#16A34A] text-white font-mono border border-[#111111]">
            {muminunStreak} {muminunStreak === 1 ? "day" : "days"}
          </span>{" "}
          — you&apos;ll be awarded Al-Firdaws, In sha Allah, and you&apos;ll be there forever, In sha Allah.
        </div>
      </div>
    </section>
  );
}
