"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type { EnvStatus } from "@/lib/env";

interface LandingShowcaseProps {
  envStatus: EnvStatus;
}

export function LandingShowcase({ envStatus }: LandingShowcaseProps) {
  const { lang } = useUiLanguage();

  const pillars = [
    {
      badge: "IBADAH",
      title: lang === "en" ? "5 Wakt & Mu'minun" : "৫ ওয়াক্ত ও মুমিনুন",
      metric: "5",
      unit: "/wakt",
      subtitle: "Fajr · Dhuhr · Asr · Maghrib · Isha",
      desc: "Masjid / On-Time tracking, Surah Al-Mu'minun (23:1–11) daily self-audit, and Last-Third Tahajjud window.",
      featured: true,
      href: "/ibadah",
    },
    {
      badge: "53RD BCS FSRS-6",
      title: lang === "en" ? "Scientific Vocab" : "বিসিএস ভোকাবুলারি",
      metric: "87%",
      unit: "/FSRS-6",
      subtitle: "Note Khata -> 2,100 Target Words",
      desc: "Anki-parity 21-parameter FSRS-6 scheduler, Tier A/B cards, synonym guard, and 4-strand 1-hour daily routine.",
      featured: false,
      href: "/bcs/vocab",
    },
    {
      badge: "ENGLISH SPEAKING & VIVA",
      title: lang === "en" ? "Speaking & BCS Viva" : "স্পিকিং ও ভাইভা",
      metric: "30m",
      unit: "/day",
      subtitle: "4 Blocks · Gemini Live · Neon Audit",
      desc: "Daily 25–30m introvert-friendly speaking: 3/2/1 + Fluency Drills, Gemini Live Oral, Neon 1-Pass Repair & STAR Viva Identity Vault.",
      featured: false,
      href: "/bcs/speaking",
    },
    {
      badge: "TAFSEER",
      title: lang === "en" ? "Quran Playlists" : "কুরআন প্লেলিস্ট",
      metric: "100%",
      unit: "/free",
      subtitle: "YouTube Tafseer & Lectures",
      desc: "Track every episode of your Quran Tafseer and Seerah playlists cleanly inside your Ibadah workspace.",
      featured: false,
      href: "/ibadah",
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      {!envStatus.allReady && (
        <section className="card-crisp bg-[#FFFDF0] p-5 mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#CA8A04] shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold text-[#111111]">
                  First-Time Setup Needed (Open{" "}
                  <code className="font-mono">user-manual/00-START-HERE.md</code>)
                </h2>
                <p className="text-xs text-[#52525B]">
                  Paste the 3 required keys in <code className="font-mono">.env.local</code>, run{" "}
                  <code className="font-mono">npm run db:push</code>, then restart{" "}
                  <code className="font-mono">npm run dev</code>.
                </p>
              </div>
            </div>
            <span className="badge-yellow text-[11px] font-mono px-2.5 py-1 border border-[#111111] self-start">
              3-KEY SETUP
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs font-mono">
            {[
              { key: "DATABASE_URL", ok: envStatus.databaseUrl },
              { key: "BETTER_AUTH_SECRET", ok: envStatus.betterAuthSecret },
              { key: "OWNER_EMAIL", ok: envStatus.ownerEmail },
            ].map((item) => (
              <div
                key={item.key}
                className={`px-3 py-2 border flex items-center justify-between gap-2 ${
                  item.ok
                    ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                    : "bg-white border-[#111111] text-[#111111]"
                }`}
              >
                <span className="truncate">{item.key}</span>
                <span className="font-bold">{item.ok ? "OK" : "TODO"}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 1. Centered Crisp Editorial Hero */}
      <section className="text-center max-w-2xl mx-auto">
        <span className="badge-emerald text-xs font-mono px-3 py-1 mb-6">
          BISMILLAH • IBADAH &amp; 53RD BCS WORKSPACE
        </span>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#111111] leading-[1.12]">
          {lang === "en" ? "Al-Muflih" : "আল-মুফলিহ"}
        </h1>

        <p className="mt-3 text-xl sm:text-2xl font-bold text-[#52525B] font-bangla">
          {lang === "en"
            ? "Daily Ibadah Accountability & 53rd BCS Scientific Study"
            : "দৈনিক ইবাদাহ ও ৫৩তম বিসিএস বিজ্ঞানসম্মত প্রস্তুতি"}
        </p>

        <p className="mt-4 text-sm sm:text-base text-[#52525B] leading-relaxed">
          {lang === "en"
            ? "Track your 5 daily prayers and Surah Al-Mu'minun audit alongside your 10-month 53rd BCS FSRS-6 vocabulary, sentence-building, and speaking routine in one quiet private workspace."
            : "৫ ওয়াক্ত নামাজ ও সূরা আল-মুমিনুন আত্মসমালোচনার পাশাপাশি আপনার ১০ মাসের ৫৩তম বিসিএস FSRS-6 ভোকাবুলারি, বাক্য গঠন ও স্পিকিং রুটিন একদম শান্ত পরিবেশে পরিচালনা করুন।"}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/auth/sign-in"
            className="btn-primary px-8 py-3 text-sm sm:text-base"
          >
            <span>{lang === "en" ? "Enter Workspace" : "ওয়ার্কস্পেসে প্রবেশ করুন"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/auth/sign-up"
            className="btn-secondary px-6 py-3 text-sm sm:text-base"
          >
            {lang === "en" ? "Create Owner Account" : "অ্যাকাউন্ট তৈরি করুন"}
          </Link>
        </div>
      </section>

      {/* 2. Architectural 01 / 02 / 03 Grid */}
      <section className="card-minimal mt-16">
        <div className="px-6 py-4 border-b border-[#E4E4DF] flex items-center justify-between">
          <h2 className="font-bold text-base text-[#111111] font-bangla">
            {lang === "en" ? "How Al-Muflih Works" : "কিভাবে কাজ করে"}
          </h2>
          <span className="text-xs font-mono text-[#52525B]">
            PURE IBADAH • $0/MONTH STACK
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E4E4DF]">
          {[
            {
              num: "01",
              title:
                lang === "en"
                  ? "Anchor Every Day With 5 Wakt Salah & Tahajjud"
                  : "৫ ওয়াক্ত নামাজ ও তাহাজ্জুদে দিনের ভিত্তি",
              body: "Check off Masjid, On-Time, or Qada status with live city prayer times, Last-Third Tahajjud countdown, and a 4:00 AM logical day cutoff.",
            },
            {
              num: "02",
              title:
                lang === "en"
                  ? "Honest Surah Al-Mu'minun (23:1–11) Self-Audit"
                  : "সূরা মুমিনুন (২৩:১–১১) আত্মসমালোচনা",
              body: "Answer 8 daily Quranic character checks with tap-lock protection, tafsir notes, and a 30-day rolling Sadaqah reminder.",
            },
            {
              num: "03",
              title:
                lang === "en"
                  ? "Forgiving Streaks, Heatmap & Quran Tafseer Playlists"
                  : "ধারাবাহিকতা, হিটম্যাপ ও কুরআন তাফসীর",
              body: "Build consistency with Never-Miss-Twice streaks, a Codeforces-style Ibadah Rating graph, and integrated YouTube Tafseer episode tracking.",
            },
          ].map((step) => (
            <div key={step.num} className="p-8 text-center">
              <span className="font-mono text-sm text-[#52525B]">{step.num}</span>
              <h3 className="text-base font-bold text-[#111111] mt-3">
                {step.title}
              </h3>
              <p className="text-xs text-[#52525B] mt-2 leading-relaxed">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Featured 4-Card Ibadah Showcase */}
      <section className="mt-20">
        <div className="text-center max-w-xl mx-auto">
          <span className="badge-black text-[11px] font-mono px-3 py-1">
            {lang === "en" ? "PURE IBADAH" : "ইবাদাহ মডিউল"}
          </span>

          <h2 className="text-3xl font-extrabold tracking-tight text-[#111111] mt-4">
            {lang === "en"
              ? "Quiet Spiritual Accountability"
              : "নিরবচ্ছিন্ন ইবাদাহ ও আত্মশুদ্ধি"}
          </h2>

          <p className="text-sm text-[#52525B] mt-2">
            {lang === "en"
              ? "Built clean on Neon PostgreSQL 18 + Better Auth + Vercel. 9 lean tables, zero distractions."
              : "সম্পূর্ণ ফ্রি $0/মাস ক্লাউড স্ট্যাকে তৈরি — ঝামেলামুক্ত দৈনিক ইবাদাহ ট্র্যাকার।"}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-12 items-stretch">
          {pillars.map((card) => (
            <div
              key={card.badge}
              className={`flex flex-col justify-between transition-all ${
                card.featured ? "card-featured" : "card-crisp"
              }`}
            >
              <div>
                {card.featured && (
                  <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold text-center py-1.5 tracking-wider uppercase border-b border-[#111111]">
                    ★ Daily Priority
                  </div>
                )}

                <div className="p-6">
                  <p
                    className={`text-xs font-bold tracking-wide ${
                      card.featured ? "text-[#16A34A]" : "text-[#52525B]"
                    }`}
                  >
                    {card.title}
                  </p>

                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tracking-tight text-[#111111] font-mono">
                      {card.metric}
                    </span>
                    <span className="text-xs font-mono text-[#52525B]">
                      {card.unit}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-[#111111] mt-2">
                    {card.subtitle}
                  </p>
                  <p className="text-xs text-[#52525B] mt-2 leading-relaxed">
                    {card.desc}
                  </p>

                  {card.featured && (
                    <div className="mt-4">
                      <span className="badge-yellow text-[11px] px-2.5 py-1">
                        Never Miss Twice Streaks
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 pt-0">
                <Link
                  href={card.href}
                  className={`w-full py-2.5 text-xs ${
                    card.featured ? "btn-emerald-flat" : "btn-outline-ink"
                  }`}
                >
                  <span>{lang === "en" ? "Open Ibadah" : "শুরু করুন"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 card-crisp p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#111111] font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>
              20 PostgreSQL 18 tables, Better Auth v1.7, Single-Owner Lock &amp; Live Ibadah Settings.
            </span>
          </div>
          <Link
            href="/api/health"
            target="_blank"
            className="font-mono font-bold text-[#16A34A] hover:underline inline-flex items-center gap-1"
          >
            Check /api/health <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </main>
  );
}
