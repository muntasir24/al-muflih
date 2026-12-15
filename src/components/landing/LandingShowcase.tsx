"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type { EnvStatus } from "@/lib/env";

interface LandingShowcaseProps {
  envStatus: EnvStatus;
}

export function LandingShowcase({ envStatus }: LandingShowcaseProps) {
  const { lang } = useUiLanguage();
  const [focusTab, setFocusTab] = useState<"ibadah" | "study">("ibadah");

  const pillars = [
    {
      badge: "IBADAH",
      title: lang === "en" ? "Daily Ibadah" : "দৈনিক ইবাদাহ",
      metric: "5",
      unit: "/wakt",
      subtitle: "Fajr · Dhuhr · Asr · Maghrib · Isha",
      desc: "Masjid/On-Time status, Tahajjud Last-Third countdown, Surah Al-Mulk, Istighfar & Durood counters.",
      featured: true,
      href: "/ibadah",
    },
    {
      badge: "SYLLABUS",
      title: lang === "en" ? "Nested Tree" : "সিলেবাস ট্রি",
      metric: "4+",
      unit: "/subjects",
      subtitle: "Bangla · English · GK · Departmental",
      desc: "Unlimited nesting (e.g. DLD -> Flip-Flops), KaTeX formulas, Pomodoro timer & Mistake Notebook.",
      featured: false,
      href: "/syllabus",
    },
    {
      badge: "MEMORY",
      title: lang === "en" ? "FSRS Recall" : "রিভিশন কিউ",
      metric: "90%",
      unit: "/retention",
      subtitle: "ts-fsrs Spaced Repetition",
      desc: "Live Memory Health bars resurface completed topics & wrong MCQs before you forget them.",
      featured: false,
      href: "/syllabus",
    },
    {
      badge: "EXAMS",
      title: lang === "en" ? "Exam Mapping" : "পরীক্ষার প্রস্তুতি",
      metric: "M:N",
      unit: "/dynamic",
      subtitle: "BCS Preli · DU / BUET MSc CSE",
      desc: "Link shared topics once. Marking DLD done recalculates every target exam in real time.",
      featured: false,
      href: "/exams",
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
                  First-Time Setup Needed (Open <code className="font-mono">SETUP.md</code>)
                </h2>
                <p className="text-xs text-[#52525B]">
                  Paste the 3 required keys in <code className="font-mono">.env.local</code>, run <code className="font-mono">npm run db:push</code>, then restart <code className="font-mono">npm run dev</code>.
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
          BISMILLAH • PERSONAL WORKSPACE
        </span>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#111111] leading-[1.12]">
          {lang === "en" ? "Al-Muflih Dashboard" : "আল-মুফলিহ ড্যাশবোর্ড"}
        </h1>

        <p className="mt-3 text-xl sm:text-2xl font-bold text-[#52525B] font-bangla">
          {lang === "en"
            ? "দৈনিক ইবাদাহ এবং পরীক্ষার প্রস্তুতি — এক প্ল্যাটফর্মে"
            : "5 Wakt Namaz, Quran & Competitive Exam Mastery"}
        </p>

        <p className="mt-4 text-sm sm:text-base text-[#52525B] leading-relaxed">
          {lang === "en"
            ? "Track your 5 daily prayers, Tahajjud, Surahs, and Quran reflections alongside your nested syllabus tree, Pomodoro timer, FSRS memory health, and dynamic BCS Preliminary & MSc CSE readiness."
            : "৫ ওয়াক্ত নামাজ, তাহাজ্জুদ, দৈনিক সূরা ও কুরআন রিফ্লেকশনের সাথে আপনার বাংলা, ইংরেজি, জিকে এবং ডিপার্টমেন্টাল পরীক্ষার প্রস্তুতি ট্র্যাক করুন।"}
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
            PHASE 1 • $0/MONTH STACK
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E4E4DF]">
          {[
            {
              num: "01",
              title: lang === "en" ? "Anchor Your Day With Salah" : "নামাজের সাথে দিনের রুটিন",
              body: "Check off 5 Wakt Namaz, Tahajjud Last-Third countdown, daily Surahs, and schedule study blocks between prayers.",
            },
            {
              num: "02",
              title: lang === "en" ? "Master Every Syllabus Topic" : "সিলেবাস ও রিভিশন ট্র্যাক",
              body: "Run topic-linked Pomodoros on Bangla Karok or DLD Flip-Flops, log mistakes, and retain everything with FSRS.",
            },
            {
              num: "03",
              title: lang === "en" ? "Track Live Exam Readiness" : "পরীক্ষার প্রস্তুতি দেখুন",
              body: "Track BCS Preliminary (200-mark Digest) and DU/BUET MSc CSE topics cleanly. One update dynamically recalculates your readiness and heatmap.",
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

      {/* 3. ShobdoAI Featured 4-Card Showcase */}
      <section className="mt-20">
        <div className="text-center max-w-xl mx-auto">
          <span className="badge-black text-[11px] font-mono px-3 py-1">
            {lang === "en" ? "ARCHITECTURE" : "মডিউল তালিকা"}
          </span>

          <h2 className="text-3xl font-extrabold tracking-tight text-[#111111] mt-4">
            {lang === "en" ? "Unified System Modules" : "সম্পূর্ণ সিস্টেম মডিউল"}
          </h2>

          <p className="text-sm text-[#52525B] mt-2">
            {lang === "en"
              ? "Built clean on Neon PostgreSQL 18 + Better Auth + Vercel. 19 scale-ready tables live from Day 1."
              : "সম্পূর্ণ ফ্রি $0/মাস ক্লাউড স্ট্যাকে তৈরি — এখনই ব্যবহার শুরু করুন।"}
          </p>

          <div className="relative inline-flex mt-7 border-2 border-[#111111] bg-white">
            <button
              type="button"
              onClick={() => setFocusTab("ibadah")}
              className={`px-6 py-2.5 text-xs font-mono font-bold tracking-wider uppercase cursor-pointer transition-colors ${
                focusTab === "ibadah"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#52525B] hover:text-[#111111]"
              }`}
            >
              IBADAH MODE
            </button>
            <button
              type="button"
              onClick={() => setFocusTab("study")}
              className={`px-6 py-2.5 text-xs font-mono font-bold tracking-wider uppercase cursor-pointer transition-colors ${
                focusTab === "study"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#52525B] hover:text-[#111111]"
              }`}
            >
              EXAM MODE
            </button>
            <span className="absolute -top-3.5 -right-8 rotate-12 bg-[#FACC15] text-[#111111] border border-[#111111] px-2 py-0.5 text-[10px] font-mono font-extrabold shadow-[1px_1px_0px_#111111]">
              100% FREE
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-12 items-stretch">
          {pillars.map((card) => {
            const isHighlighted =
              (focusTab === "ibadah" && card.featured) ||
              (focusTab === "study" && card.badge === "EXAMS");

            return (
              <div
                key={card.badge}
                className={`flex flex-col justify-between transition-all ${
                  isHighlighted ? "card-featured" : "card-crisp"
                }`}
              >
                <div>
                  {isHighlighted && (
                    <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold text-center py-1.5 tracking-wider uppercase border-b border-[#111111]">
                      ★ {focusTab === "ibadah" ? "Daily Priority" : "Exam Engine"}
                    </div>
                  )}

                  <div className="p-6">
                    <p
                      className={`text-xs font-bold tracking-wide ${
                        isHighlighted ? "text-[#16A34A]" : "text-[#52525B]"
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

                    {isHighlighted && (
                      <div className="mt-4">
                        <span className="badge-yellow text-[11px] px-2.5 py-1">
                          {focusTab === "ibadah"
                            ? "Never Miss Twice Streaks"
                            : "Auto SQL % Calculation"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-6 pt-0">
                  <Link
                    href={card.href}
                    className={`w-full py-2.5 text-xs ${
                      isHighlighted ? "btn-emerald-flat" : "btn-outline-ink"
                    }`}
                  >
                    <span>{lang === "en" ? "Open Module" : "শুরু করুন"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 card-crisp p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#111111] font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>
              Phase 1 includes 19 PostgreSQL 18 tables, stable Better Auth v1.7, Single-Owner Lock &amp; Live Settings.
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
