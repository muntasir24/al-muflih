"use client";

import { CheckCircle2, Circle, Sparkles, Flame } from "lucide-react";
import { computeMuminunCount, MUMINUN_TOTAL } from "@/lib/ibadah/scoring";
import type { MuminunAudit, MuminunAuditKey } from "@/lib/ibadah/types";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

interface SurahMuminunAuditProps {
  audit: MuminunAudit;
  muminunStreak: number;
  monthlySadaqahDoneThisMonth: boolean;
  onToggleKey: (key: MuminunAuditKey, nextVal: boolean) => void;
  onMarkAllYes: () => void;
}

interface AyahAuditItem {
  key: MuminunAuditKey;
  ayahRef: string;
  arabic: string;
  english: string;
  extraVerses?: Array<{ arabic: string; english: string }>;
  questionEn: string;
  questionBn: string;
  isMonthly?: boolean;
}

const AYAH_ITEMS: AyahAuditItem[] = [
  {
    key: "khushuSalah",
    ayahRef: "23:2",
    arabic: "ٱلَّذِينَ هُمْ فِى صَلَاتِهِمْ خَـٰشِعُونَ ٢",
    english: "those who humble themselves in prayer;",
    questionEn: "Did I pray 5 times today with Khushu & Khudu?",
    questionBn: "আমি কি আজ ৫ ওয়াক্ত নামাজ খুশু-খুজুর সাথে পড়েছি?",
  },
  {
    key: "avoidIdleTalk",
    ayahRef: "23:3",
    arabic: "وَٱلَّذِينَ هُمْ عَنِ ٱللَّغْوِ مُعْرِضُونَ ٣",
    english: "those who avoid idle talk;",
    questionEn: "Did I avoid idle talk & useless scrolling today?",
    questionBn: "আমি কি আজ অনর্থক কথা ও অপ্রয়োজনীয় স্ক্রলিং থেকে দূরে ছিলাম?",
  },
  {
    key: "monthlySadaqah",
    ayahRef: "23:4",
    arabic: "وَٱلَّذِينَ هُمْ لِلزَّكَوٰةِ فَـٰعِلُونَ ٤",
    english: "those who pay alms-tax;",
    questionEn: "Did I give my monthly Sadaqah / Zakah?",
    questionBn: "আমি কি আমার মাসিক সাদাকাহ / যাকাত আদায় করেছি?",
    isMonthly: true,
  },
  {
    key: "guardChastity",
    ayahRef: "23:5–7",
    arabic: "وَٱلَّذِينَ هُمْ لِفُرُوجِهِمْ حَـٰفِظُونَ ٥",
    english: "those who guard their chastity,",
    extraVerses: [
      {
        arabic:
          "إِلَّا عَلَىٰٓ أَزْوَٰجِهِمْ أَوْ مَا مَلَكَتْ أَيْمَـٰنُهُمْ فَإِنَّهُمْ غَيْرُ مَلُومِينَ ٦",
        english:
          "except with their wives or those in their possession, for then they are free from blame,",
      },
      {
        arabic: "فَمَنِ ٱبْتَغَىٰ وَرَآءَ ذَٰلِكَ فَأُو۟لَـٰٓئِكَ هُمُ ٱلْعَادُونَ ٧",
        english: "but whoever seeks beyond that are the transgressors;",
      },
    ],
    questionEn:
      "Did I guard my gaze & chastity today (outside & on mobile)?",
    questionBn:
      "আমি কি আজ বাইরে এবং মোবাইলে আমার দৃষ্টি ও পবিত্রতা হেফাজত করেছি?",
  },
  {
    key: "trustsCovenants",
    ayahRef: "23:8",
    arabic: "وَٱلَّذِينَ هُمْ لِأَمَـٰنَـٰتِهِمْ وَعَهْدِهِمْ رَٰعُونَ ٨",
    english: "those who are true to their trusts and covenants;",
    questionEn:
      "Did I honor my trusts, promises & study commitments today?",
    questionBn: "আমি কি আজ আমার আমানত, ওয়াদা ও পড়াশোনার প্রতিশ্রুতি রক্ষা করেছি?",
  },
  {
    key: "guardPrayers",
    ayahRef: "23:9",
    arabic: "وَٱلَّذِينَ هُمْ عَلَىٰ صَلَوَٰتِهِمْ يُحَافِظُونَ ٩",
    english: "and those who are properly observant of their prayers.",
    questionEn:
      "Will I maintain Khushu & guard all 5 Wakt Salah on time today?",
    questionBn:
      "আমি কি আজ ৫ ওয়াক্ত নামাজ সময়মতো ও খুশু-খুজুর সাথে হেফাজত করব?",
  },
];

export function SurahMuminunAudit({
  audit,
  muminunStreak,
  monthlySadaqahDoneThisMonth,
  onToggleKey,
  onMarkAllYes,
}: SurahMuminunAuditProps) {
  const { lang } = useUiLanguage();
  const completedCount = computeMuminunCount(audit);

  return (
    <section className="card-featured overflow-hidden bg-white">
      {/* Top Emerald Header Banner with Ayah 1 */}
      <div className="bg-[#16A34A] text-white px-5 py-3 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest opacity-90">
            SURAH AL-MU&apos;MINUN (23:1–11) • AL-MUFLIH DAILY COVENANT
          </span>
          <div className="flex flex-wrap items-baseline gap-3 mt-1">
            <p dir="rtl" className="font-arabic text-2xl sm:text-3xl font-bold leading-snug">
              قَدْ أَفْلَحَ ٱلْمُؤْمِنُونَ ١
            </p>
            <span className="text-xs sm:text-sm font-semibold text-[#ECFDF3]">
              &ldquo;Successful indeed are the believers:&rdquo;
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-white text-[#111111] border-2 border-[#111111] font-mono text-xs font-extrabold">
            {completedCount}/{MUMINUN_TOTAL} FULFILLED
          </span>
          {completedCount < MUMINUN_TOTAL && (
            <button
              type="button"
              onClick={onMarkAllYes}
              className="px-3 py-1 bg-[#FACC15] text-[#111111] border-2 border-[#111111] text-xs font-bold cursor-pointer hover:brightness-95 transition-all"
            >
              All 6 Yes ✓
            </button>
          )}
        </div>
      </div>

      {/* Codeforces-Style 6-Segment Daily Progress Strip */}
      <div className="px-5 pt-4 pb-2 bg-[#FBFBF8] border-b border-[#E4E4DF]">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#52525B] mb-1.5">
          <span>DAILY AL-MU&apos;MINUN BAR (+5 pts each · +10 Bonus for 6/6)</span>
          <strong className="text-[#111111]">
            +{completedCount * 5 + (completedCount === MUMINUN_TOTAL ? 10 : 0)} pts
          </strong>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {AYAH_ITEMS.map((item) => {
            const done = Boolean(audit[item.key]);
            return (
              <div
                key={item.key}
                title={`${item.ayahRef}: ${done ? "Done" : "Pending"}`}
                className={`h-2.5 border transition-colors ${
                  done
                    ? "bg-[#16A34A] border-[#111111]"
                    : "bg-[#F1F2EE] border-[#E4E4DF]"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Interactive Ayah-by-Ayah Self-Audit Cards */}
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {AYAH_ITEMS.map((item) => {
          const checked = Boolean(audit[item.key]);
          return (
            <div
              key={item.key}
              className={`p-4 border-2 transition-colors flex flex-col justify-between gap-3 ${
                checked
                  ? "bg-[#ECFDF3] border-[#16A34A]"
                  : "bg-white border-[#E4E4DF] hover:border-[#111111]"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FBFBF8] border border-[#111111] text-[#111111]">
                    AYAH {item.ayahRef}
                  </span>
                  {item.isMonthly && monthlySadaqahDoneThisMonth && (
                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FACC15] border border-[#111111] text-[#111111]">
                      ✓ LOGGED THIS MONTH
                    </span>
                  )}
                </div>

                <p
                  dir="rtl"
                  className="font-arabic text-xl sm:text-2xl leading-[2] text-right text-[#111111]"
                >
                  {item.arabic}
                </p>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  {item.english}
                </p>

                {item.extraVerses && (
                  <div className="pt-2 border-t border-[#E4E4DF] space-y-1.5">
                    {item.extraVerses.map((ev, idx) => (
                      <div key={idx}>
                        <p
                          dir="rtl"
                          className="font-arabic text-lg leading-[1.9] text-right text-[#111111]"
                        >
                          {ev.arabic}
                        </p>
                        <p className="text-[11px] text-[#52525B]">{ev.english}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Self-Accountability Question Box */}
              <button
                type="button"
                onClick={() => onToggleKey(item.key, !checked)}
                className={`w-full p-3 border-2 text-left flex items-start justify-between gap-2.5 cursor-pointer transition-all ${
                  checked
                    ? "bg-[#16A34A] text-white border-[#111111] shadow-[2px_2px_0px_#111111]"
                    : "bg-[#FBFBF8] text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                }`}
              >
                <div className="flex items-start gap-2">
                  {checked ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-white" />
                  ) : (
                    <Circle className="w-4 h-4 shrink-0 mt-0.5 text-[#52525B]" />
                  )}
                  <span className="text-xs font-bold leading-snug font-bangla">
                    {lang === "en" ? item.questionEn : item.questionBn}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-mono font-extrabold uppercase px-1.5 py-0.5 shrink-0 border ${
                    checked
                      ? "bg-white text-[#15803D] border-[#111111]"
                      : "bg-white text-[#52525B] border-[#E4E4DF]"
                  }`}
                >
                  {checked ? "YES" : "NO"}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Ayahs 10–11: Dynamic Al-Firdaws Promise & Live Streak Banner */}
      <div className="mx-5 mb-5 p-5 bg-[#FFFDF0] border-2 border-[#111111] shadow-[4px_4px_0px_#16A34A] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#15803D]">
            <Sparkles className="w-4 h-4 text-[#16A34A]" />
            AYAHS 23:10–11 • THE PROMISE OF AL-FIRDAWS
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#ECFDF3] border-2 border-[#111111] font-mono text-xs font-extrabold text-[#111111]">
            <Flame className="w-3.5 h-3.5 text-[#16A34A]" />
            AL-MU&apos;MINUN STREAK: {muminunStreak}d
          </span>
        </div>

        <div className="space-y-1.5">
          <p
            dir="rtl"
            className="font-arabic text-2xl sm:text-[26px] leading-[2] text-right text-[#111111]"
          >
            أُو۟لَـٰٓئِكَ هُمُ ٱلْوَٰرِثُونَ ١٠ ٱلَّذِينَ يَرِثُونَ ٱلْفِرْدَوْسَ هُمْ فِيهَا خَـٰلِدُونَ ١١
          </p>
          <p className="text-xs text-[#52525B]">
            &ldquo;These are the ones who will be awarded Paradise (Al-Firdaws) as their own. They will be there forever.&rdquo;
          </p>
        </div>

        <div className="pt-3 border-t border-[#E4E4DF] text-sm font-extrabold text-[#111111]">
          {lang === "en" ? (
            <>
              You&apos;re at a streak of{" "}
              <span className="px-2 py-0.5 bg-[#16A34A] text-white font-mono border border-[#111111]">
                {muminunStreak} {muminunStreak === 1 ? "day" : "days"}
              </span>{" "}
              — you&apos;ll be awarded Al-Firdaws, In sha Allah, and you&apos;ll be there forever, In sha Allah.
            </>
          ) : (
            <span className="font-bangla">
              আপনার বর্তমান স্ট্রিক{" "}
              <span className="px-2 py-0.5 bg-[#16A34A] text-white font-mono border border-[#111111]">
                {muminunStreak} দিন
              </span>{" "}
              — ইনশাআল্লাহ আপনি জান্নাতুল ফিরদাউসের উত্তরাধিকারী হবেন এবং সেখানে চিরকাল থাকবেন, ইনশাআল্লাহ।
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
