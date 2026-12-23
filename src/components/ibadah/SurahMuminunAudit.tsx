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
  Info,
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
  tafsirBn: string;
  tafsirEn: string;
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
    tafsirBn:
      "এ হচ্ছে সফলতা লাভে আগ্রহী মুমিনের প্রথম গুণ। “খুশূ” এর আসল মানে হচ্ছে, স্থিরতা, অন্তরে স্থিরতা থাকা; অর্থাৎ ঝুঁকে পড়া, দমিত বা বশীভূত হওয়া, বিনয় ও নম্রতা প্রকাশ করা। [আদওয়াউল বায়ান]\n\nইবন আব্বাস (রাঃ) বলেন, এর অর্থ ভীত ও শান্ত থাকা [ইবন কাসীর]। মুজাহিদ (রহঃ) বলেন, দৃষ্টি অবনত রাখা ও শব্দ নিচু রাখা [বাগভী]। “খুশূ” ও “খুদূ” দুটি পরিভাষা — খুদূ কেবল শরীরের উপর প্রকাশ পায়, আর খুশূ মন, শরীর, চোখ ও শব্দের মধ্যে প্রকাশ পায়। আলী (রাঃ) বলেন, খুশূ হচ্ছে ডানে বা বাঁয়ে না তাকানো এবং মনের বিনয়। সাঈদ ইবন জুবাইর (রহঃ) বলেন, ডানে-বামে কে আছে সেটা না জানা। আতা (রহঃ) বলেন, দেহের কোন অংশ নিয়ে খেলা না করা।\n\nخُشُوع অর্থ আন্তরিক ও বাহ্যিক (অঙ্গ-প্রত্যঙ্গে) একাগ্রতা ও নিবিষ্টতা। অন্তরের একাগ্রতা হল, নামাযের অবস্থায় ইচ্ছাকৃত খেয়াল, কল্পনাবিহার ও যাবতীয় চিন্তা (সুচিন্তা, কুচিন্তা ও দুশ্চিন্তা) হতে হৃদয়কে মুক্ত রাখা এবং আল্লাহর মহত্ত্ব ও মহিমা তাতে চিত্রিত করার চেষ্টা করা। আর অঙ্গ-প্রত্যঙ্গের একাগ্রতা হল এদিক-ওদিক না তাকানো, মুদ্রাদোষজনিত কোন ফালতু নড়া-চড়া না করা, চুল-কাপড় ঠিক-ঠাক না করা; বরং এমন ভয়-ভীতি ও বিনয়ের ভাব প্রকাশ করা, যেমন কোন মহান ব্যক্তিত্বের সামনে প্রকাশ হয়ে থাকে।",
    tafsirEn:
      "This is the very first quality of the successful believer. Khushu' means inner stillness, humility, awe, and complete focus in Salah — freeing the heart from intentional wandering thoughts while picturing the Majesty of Allah, and keeping the body still (lowering the gaze, not looking left or right, and not fidgeting with clothes or hands). [Ibn Kathir, Al-Baghawi, Adwa' al-Bayan]",
  },
  {
    key: "avoidIdleTalk",
    ayahRef: "23:3",
    arabic: "وَٱلَّذِينَ هُمْ عَنِ ٱللَّغْوِ مُعْرِضُونَ ٣",
    uchharonBn: "ওয়াল্লাযীনা হুম আনিল্লাগওয়ি মু'রিদূন",
    english: "Those who avoid idle talk;",
    tafsirBn:
      "‘লাগ্‌ও’ অর্থ প্রতিটি অসার ও নিরর্থক কথা, কাজ এবং সময় নষ্টকারী বিষয় — যেমন অনর্থক মুভি-সিরিজ দেখা, ফেসবুক/রিলস স্ক্রল করা, গীবত, অযথা আড্ডা বা অলস সময় কাটানো। প্রকৃত মুমিন শুধু এসব এড়িয়েই চলে না, বরং নিজের মূল্যবান সময়কে দ্বীন ও দুনিয়ার উপকারী কাজে ব্যয় করে। [ইবন কাসীর]",
    tafsirEn:
      "Al-Laghw covers all vain talk, pointless entertainment, and wasted time — including idle movies/series, endless Facebook/reels scrolling, gossip, and unproductive idling. True believers actively turn away from whatever brings no benefit to their Deen or Dunya. [Ibn Kathir]",
  },
  {
    key: "monthlySadaqah",
    ayahRef: "23:4",
    arabic: "وَٱلَّذِينَ هُمْ لِلزَّكَوٰةِ فَـٰعِلُونَ ٤",
    uchharonBn: "ওয়াল্লাযীনা হুম লিযযাকাতি ফা'ইলূন",
    english: "Those who pay alms-tax (Zakah / Sadaqah);",
    isMonthly: true,
    tafsirBn:
      "এর দুটি অর্থ: (১) ফরয যাকাত ও নিয়মিত সাদাকাহ আদায় করা, এবং (২) পাপ ও কৃপণতা থেকে নিজের আত্মা ও সম্পদকে পবিত্র করা। নিয়মিত সাদাকাহ হৃদয়ে বরকত আনে এবং সম্পদকে পবিত্র রাখে। [ইবন কাসীর, তাফসীর আস-সা'দী]",
    tafsirEn:
      "Carries two complementary meanings: (1) diligently giving obligatory Zakah and regular Sadaqah, and (2) purifying one's soul and wealth from greed and sin. Consistent charity brings barakah and softens the heart. [Ibn Kathir, Tafsir as-Sa'di]",
  },
  {
    key: "guardChastity",
    ayahRef: "23:5–6",
    arabic: "وَٱلَّذِينَ هُمْ لِفُرُوجِهِمْ حَـٰفِظُونَ ٥",
    uchharonBn: "ওয়াল্লাযীনা হুম লিফুরূজিহিম হাফিযূন",
    english: "Those who guard their chastity,",
    tafsirBn:
      "মুমিনরা হারাম সম্পর্ক, অশ্লীলতা ও চোখের গুনাহ (বাইরে এবং মোবাইলের স্ক্রিনে) থেকে নিজেদের চরিত্র ও লজ্জাস্থান হেফাজত করে। কেবল বৈধ দাম্পত্য সম্পর্ক ছাড়া বাকি সব পথ থেকে তারা দূরে থাকে। [ইবন কাসীর]",
    tafsirEn:
      "Believers protect their modesty and chastity from all unlawful acts and triggers — guarding their eyes, phone screens, and private moments, restricting desires strictly to lawful marriage. [Ibn Kathir]",
    extraVerses: [
      {
        arabic:
          "إِلَّا عَلَىٰٓ أَزْوَٰجِهِمْ أَوْ مَا مَلَكَتْ أَيْمَـٰنُهُمْ فَإِنَّهُمْ غَيْرُ مَلُومِينَ ٦",
        uchharonBn:
          "ইল্লা 'আলা আযওয়াজিহিম আও মা মালাকাত আইমানুহুম ফা-ইন্নাহুম গাইরু মালূমীন",
        english:
          "except with their spouses or those in their possession, for then they are free from blame,",
      },
    ],
  },
  {
    key: "avoidTransgression",
    ayahRef: "23:7",
    arabic: "فَمَنِ ٱبْتَغَىٰ وَرَآءَ ذَٰلِكَ فَأُو۟لَـٰٓئِكَ هُمُ ٱلْعَادُونَ ٧",
    uchharonBn: "ফামানিবতাগা ওয়ারা-আ যালিকা ফা-উলা-ইকা হুমুল 'আদূন",
    english: "But whoever seeks beyond that are the transgressors;",
    tafsirBn:
      "আল্লাহর নির্ধারিত হালাল সীমার বাইরে যেকোনো উপায়ে প্রবৃত্তি চরিতার্থ করা (যেমন হস্তমৈথুন বা হারাম পন্থা) সীমালঙ্ঘন। ইমাম শাফিঈ (রহঃ) সহ অধিকাংশ ফকীহ এই আয়াত দিয়ে হারাম উপায় নিষিদ্ধ হওয়ার দলীল দিয়েছেন। [তাফসীর ইবন কাসীর]",
    tafsirEn:
      "Seeking fulfillment outside the lawful boundary Allah set — including masturbation or any unlawful outlet — is explicitly called transgression ('adun). Majority of classical jurists (including Imam Ash-Shafi'i) cite this verse as clear proof. [Tafsir Ibn Kathir]",
  },
  {
    key: "trustsCovenants",
    ayahRef: "23:8",
    arabic: "وَٱلَّذِينَ هُمْ لِأَمَـٰنَـٰتِهِمْ وَعَهْدِهِمْ رَٰعُونَ ٨",
    uchharonBn: "ওয়াল্লাযীনা হুম লি-আমানাতিহিম ওয়া 'আহদিহিম রা'ঊন",
    english: "Those who are true to their trusts and covenants;",
    tafsirBn:
      "আমানত শুধু টাকা-পয়সা নয় — আপনার দায়িত্ব, পিতা-মাতার প্রত্যাশা, নিজের দেওয়া ওয়াদা, পড়াশোনার কমিটমেন্ট এবং গোপন কথা রক্ষা করাও আমানতের অন্তর্ভুক্ত। মুমিন কখনো খিয়ানত বা ওয়াদা ভঙ্গ করে না। [তাফসীর আস-সা'দী]",
    tafsirEn:
      "Trusts (Amanah) include every responsibility entrusted to you — promises, family duties, work & daily commitments, and keeping confidences. A believer honors both covenants with Allah and commitments with people. [Tafsir as-Sa'di]",
  },
  {
    key: "guardPrayers",
    ayahRef: "23:9",
    arabic: "وَٱلَّذِينَ هُمْ عَلَىٰ صَلَوَٰتِهِمْ يُحَافِظُونَ ٩",
    uchharonBn: "ওয়াল্লাযীনা হুম 'আলা সালাওয়াতিহিম ইউহাফিযূন",
    english: "And those who are properly observant of their prayers.",
    isSalahAudit: true,
    tafsirBn:
      "অর্থাৎ, পাঁচ ওয়াক্ত নামায নিয়মিত ঠিক ওয়াক্তে, ওযু ও আরকান-আহকামসহ যত্নের সাথে আদায় করা। সূরাটি শুরু হয়েছে নামাযের খুশূ দিয়ে (আয়াত ২) এবং শেষ হয়েছে নামাযের হেফাজত দিয়ে (আয়াত ৯) — যা নামাযের সর্বোচ্চ গুরুত্ব প্রমাণ করে।\n\nخُشُوع অর্থ আন্তরিক ও বাহ্যিক (অঙ্গ-প্রত্যঙ্গে) একাগ্রতা ও নিবিষ্টতা। অন্তরের একাগ্রতা হল, নামাযের অবস্থায় ইচ্ছাকৃত খেয়াল, কল্পনাবিহার ও যাবতীয় চিন্তা (সুচিন্তা, কুচিন্তা ও দুশ্চিন্তা) হতে হৃদয়কে মুক্ত রাখা এবং আল্লাহর মহত্ত্ব ও মহিমা তাতে চিত্রিত করার চেষ্টা করা। আর অঙ্গ-প্রত্যঙ্গের একাগ্রতা হল এদিক-ওদিক না তাকানো, মুদ্রাদোষজনিত কোন ফালতু নড়া-চড়া না করা, চুল-কাপড় ঠিক-ঠাক না করা; বরং এমন ভয়-ভীতি, কাকুতি-মিনতি ও বিনয়ের ভাব প্রকাশ পাওয়া উচিত, যেমন কোন রাজা-বাদশা বা মহান কোন ব্যক্তিত্বের নিকট গিয়ে প্রকাশ হয়ে থাকে।",
    tafsirEn:
      "Guarding all five daily prayers consistently on time with proper Wudu, pillars, and devotion. Notice how the qualities begin with Khushu' in Salah (23:2) and conclude with guarding the prayers (23:9), highlighting Salah as the anchor of the believer's day — uniting outward stillness and inward presence of heart before Allah.",
  },
  {
    key: "fearfulHearts",
    ayahRef: "23:60",
    arabic:
      "وَٱلَّذِينَ يُؤْتُونَ مَآ ءَاتَوا۟ وَّقُلُوبُهُمْ وَجِلَةٌ أَنَّهُمْ إِلَىٰ رَبِّهِمْ رَٰجِعُونَ ٦٠",
    uchharonBn:
      "ওয়াল্লাযীনা ইউ'তূনা মা আতাও ওয়া কুলূবুহুম ওয়াজিলাতুন আন্নাহুম ইলা রাব্বিহিম রাজি'ঊন",
    english:
      "And they who give what they give while their hearts are fearful because they will be returning to their Lord.",
    tafsirBn:
      "অর্থাৎ, আল্লাহর রাস্তায় ব্যয় করে, কিন্তু এ আশঙ্কাও করে যে, কোন ত্রুটির কারণে আমাদের আমল বা সাদকা যেন অগ্রাহ্য না হয়ে যায়। হাদীসে এসেছে, আয়েশা (রাঃ) জিজ্ঞাসা করলেন, ‘ভীত-কম্পিত কে? যে মদ্য পান করে, ব্যভিচার করে ও চুরি করে?’ নবী (সাঃ) বললেন, ‘‘না; বরং তারা, যারা নামায আদায় করে, রোযা পালন করে, সাদকাহ করে; কিন্তু ভয় করে যে, এসব যেন অগ্রহণযোগ্য না হয়ে যায়।’’ (তিরমিযীঃ সূরা মুমিনুনের ব্যাখ্যা, আহমাদ ৬/১৬০, ১৯৫)",
    tafsirEn:
      "They strive in worship and charity, yet their hearts remain humble and fearful that a shortcoming might keep their deeds from being accepted. Aishah (RA) asked the Prophet (SAW): 'Are these the ones who drink wine, commit adultery, and steal?' He replied: 'No! Rather, they are the ones who pray, fast, and give charity, yet fear that their deeds may not be accepted.' (Jami' at-Tirmidhi, Musnad Ahmad 6/160, 195)",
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
  // Local state so after pressing NO on Ayah 9, user can pick which prayers were done, then lock it!
  const [salahPickerOpenForDate, setSalahPickerOpenForDate] = useState<
    string | null
  >(null);

  // Big Tafseer popup state (opens ONLY on click, closes on X or backdrop click)
  const [activeInfoKey, setActiveInfoKey] = useState<MuminunAuditKey | null>(
    null
  );

  function closeInfoNow() {
    setActiveInfoKey(null);
  }

  const activeInfoItem = activeInfoKey
    ? AYAH_ITEMS.find((a) => a.key === activeInfoKey) ?? null
    : null;

  const sadaqahWindow = getSadaqahWindowInfo(lastSadaqahDate, log.logDate);
  const stats = computeMuminunStats(log.muminunAudit, sadaqahWindow.active);
  const fardCount = PRAYER_KEYS.filter((k) => isPrayerCompleted(log[k])).length;

  return (
    <section className="card-featured bg-white">
      {/* Compact Header Banner — Ayah 1 */}
      <div className="bg-[#16A34A] text-white px-4 sm:px-5 py-3 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest bg-[#111111] px-2 py-0.5">
              SURAH AL-MU&apos;MINUN • 23:1–11 &amp; 23:60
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

      {/* Compact 8-Segment Daily Progress Strip */}
      <div className="px-4 sm:px-5 py-2.5 bg-[#FBFBF8] border-b border-[#E4E4DF]">
        <div className="grid grid-cols-8 gap-1.5">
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

      {/* Compact 2-Column Ayah Audit Grid (8 Cards) */}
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

          const isInfoOpen = activeInfoKey === item.key;

          return (
            <div
              key={item.key}
              className={`relative p-4 border-2 transition-colors flex flex-col justify-between gap-3 ${
                effVal === "yes"
                  ? "bg-[#ECFDF3] border-[#16A34A]"
                  : effVal === "no"
                  ? "bg-[#FEF2F2] border-[#DC2626]"
                  : "bg-white border-[#E4E4DF] hover:border-[#111111]"
              }`}
            >
              {/* Verse Block: Big English + Smaller Arabic + Bangla Uchharon + Info Icon */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#FBFBF8] border border-[#111111] text-[#111111]">
                      AYAH {item.ayahRef}
                    </span>

                    {/* Tafseer Info ("i") Icon — Click to Open Big Popup */}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveInfoKey((prev) =>
                          prev === item.key ? null : item.key
                        )
                      }
                      aria-label={`Tafseer for Ayah ${item.ayahRef}`}
                      className={`w-5 h-5 inline-flex items-center justify-center rounded-full border text-[11px] font-bold cursor-pointer transition-colors ${
                        isInfoOpen
                          ? "bg-[#111111] text-[#FACC15] border-[#111111]"
                          : "bg-white text-[#111111] border-[#111111] hover:bg-[#16A34A] hover:text-white"
                      }`}
                    >
                      <Info className="w-3 h-3" />
                    </button>
                  </div>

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
                      Show Ayah 23:6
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
                    </div>

                    {/* Ayah 9 NO -> Pick which Salah prayed/missed, then confirm & lock */}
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

                    {/* Compact summary pills when Ayah 9 is locked NO */}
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

      {/* Big Spacious Tafseer Popup (Opens on Hover or Click of "i") */}
      {activeInfoItem && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 sm:p-6"
          onClick={closeInfoNow}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white border-2 border-[#111111] shadow-[8px_8px_0px_#16A34A] flex flex-col"
          >
            <div className="sticky top-0 z-10 bg-[#111111] text-white px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span className="text-xs font-mono font-extrabold uppercase tracking-wider">
                  TAFSEER &amp; REFLECTION • SURAH AL-MU&apos;MINUN {activeInfoItem.ayahRef}
                </span>
              </div>
              <button
                type="button"
                onClick={closeInfoNow}
                className="p-1 text-white hover:text-[#FACC15] cursor-pointer"
                aria-label="Close Tafseer Popup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              {/* Ayah Quote Header */}
              <div className="p-4 bg-[#FBFBF8] border-1.5 border-[#111111] space-y-1.5">
                <p className="text-base sm:text-lg font-extrabold text-[#111111] leading-snug">
                  &ldquo;{activeInfoItem.english}&rdquo;
                </p>
                <p
                  dir="rtl"
                  className="font-arabic text-xl sm:text-2xl leading-[1.9] text-right text-[#111111]"
                >
                  {activeInfoItem.arabic}
                </p>
                <p className="font-bangla text-xs text-[#52525B]">
                  উচ্চারণ: {activeInfoItem.uchharonBn}
                </p>
              </div>

              {/* English Tafseer */}
              <div className="space-y-1.5">
                <div className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#52525B]">
                  English Tafseer
                </div>
                <p className="text-sm sm:text-[15px] text-[#111111] leading-relaxed whitespace-pre-line">
                  {activeInfoItem.tafsirEn}
                </p>
              </div>

              {/* Bangla Tafseer */}
              <div className="pt-4 border-t-2 border-[#E4E4DF] space-y-2">
                <div className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#15803D]">
                  বাংলা তাফসীর
                </div>
                <p className="font-bangla text-sm sm:text-[15px] text-[#111111] leading-[1.85] whitespace-pre-line">
                  {activeInfoItem.tafsirBn}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
