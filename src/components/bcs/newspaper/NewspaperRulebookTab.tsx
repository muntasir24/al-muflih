"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarDays,
  Check,
  Copy,
  NotebookPen,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { GEMINI_NEON_SKILLS } from "@/lib/bcs/newspaper-prompts";
import {
  NEWSPAPER_PHASES,
  THEMATIC_TABS,
} from "@/lib/bcs/newspaper-types";

export function NewspaperRulebookTab() {
  const { lang, setLang } = useUiLanguage();
  const isEn = lang === "en";
  const [copiedSkill, setCopiedSkill] = useState<string | null>(null);

  async function copySkill(id: string, markdown: string) {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedSkill(id);
      setTimeout(() => setCopiedSkill(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-5 font-bangla">
      {/* Header & Purpose */}
      <section className="card-featured bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111]">
              {isEn
                ? "Simple 2-Hour (4×30m) Newspaper, Translation, Writing & Speaking Rulebook"
                : "প্রতিদিন ২ ঘণ্টার (৪×৩০ মি) সহজ পত্রিকা, অনুবাদ, রচনা ও স্পিকিং রুলবুক"}
            </h2>
          </div>

          <div className="inline-flex border-2 border-[#111111] text-xs font-mono font-bold">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-3 py-1 cursor-pointer ${
                isEn
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              Simple EN
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`px-3 py-1 cursor-pointer ${
                !isEn
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              সহজ বাংলা
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
          {isEn ? (
            <>
              <strong>Why 2 hours/day (4×30m) + Zero digital GK flashcards wins:</strong>{" "}
              ~160–170 of 200 BCS Preliminary marks come from static basics
              (Math, Bangla, English Grammar/Lit, Science, ICT, static BD/IA).
              Trimming your daily newspaper session from 3h to{" "}
              <strong>2 hours (4 × 30m)</strong> and dropping digital GK
              flashcards saves{" "}
              <strong>+1 full hour every day (+300 hours over 10 months)</strong>{" "}
              for building your zero-basics subjects—while keeping 100% of
              Paul Nation&apos;s Four Strands (Reading, Translation, Handwriting
              &amp; Speaking) that govern{" "}
              <strong>655 / 1,000 Written + Viva merit marks</strong>!
            </>
          ) : (
            <>
              <strong>কেন প্রতিদিন ২ ঘণ্টা (৪×৩০ মি) এবং ডিজিটাল GK ফ্ল্যাশকার্ড বাদ দেওয়া সেরা সিদ্ধান্ত:</strong>{" "}
              বিসিএস প্রিলিমিনারির ২০০ নম্বরের মধ্যে ১৬০–১৭০ নম্বরই আসে স্থায়ী
              বেসিক বিষয় (গণিত, বাংলা, ইংরেজি ব্যাকরণ/সাহিত্য, বিজ্ঞান, ICT ও
              স্থায়ী সাধারণ জ্ঞান) থেকে। তাই পত্রিকা সেশন ৩ ঘণ্টা থেকে কমিয়ে{" "}
              <strong>২ ঘণ্টা (৪ × ৩০ মিনিট)</strong> করলে এবং ডিজিটাল GK কার্ড বাদ দিলে
              আপনার প্রতিদিন <strong>পুরো ১ ঘণ্টা (+১০ মাসে ৩০০ ঘণ্টা)</strong>{" "}
              বাঁচবে গণিত ও বেসিক শক্ত করার জন্য—অথচ লিখিত ও ভাইভার{" "}
              <strong>৬৫৫ নম্বরের</strong> জন্য দরকারি পড়া, অনুবাদ, হাতে লেখা ও
              স্পিকিং ১০০% অক্ষুণ্ণ থাকবে!
            </>
          )}
        </p>

        <div className="p-3 bg-[#FFFDF0] border border-[#111111] text-xs text-[#111111] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#CA8A04] shrink-0 mt-0.5" />
          <div>
            {isEn ? (
              <>
                <strong>Smart 2-Stage GK Timing (Months 1–6 vs. Months 7–10):</strong>{" "}
                Monthly inflation or reserve figures from Month 1 become
                outdated before the exam! In <strong>Months 1–6</strong>, jot
                ONLY <strong>1–2 evergreen laws/Constitutional articles</strong>{" "}
                in your physical 10-Tab Khata (5 min/day). In{" "}
                <strong>Months 7–10</strong>, collect fresh Budget, Economic
                Survey &amp; recent treaty stats for Prelims, Essays, and Viva.
              </>
            ) : (
              <>
                <strong>GK পড়ার সঠিক সময় (মাস ১–৬ বনাম মাস ৭–১০):</strong>{" "}
                প্রথম দিকের মাসের মূল্যস্ফীতি বা রিজার্ভের সংখ্যা পরীক্ষার আগেই
                পুরোনো হয়ে যায়! তাই <strong>মাস ১–৬</strong>-এ প্রতিদিন মাত্র ৫
                মিনিটে ১০-ট্যাব খাতায় কেবল{" "}
                <strong>১–২টি স্থায়ী আইন, সাংবিধানিক অনুচ্ছেদ বা চুক্তি</strong>{" "}
                লিখুন। আর <strong>মাস ৭–১০</strong>-এ নতুন বাজেট, অর্থনৈতিক সমীক্ষা ও
                সাম্প্রতিক তথ্য খাতায় তুলে প্রিলি, রচনা ও ভাইভার প্রস্তুতি নিন!
              </>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 01: The 2-Thread Gemini 4 Neon Pro Protocol (Zero NotebookLM) */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            01 •{" "}
            {isEn
              ? "Your Simple 3-Part Stack (No NotebookLM & Zero 70 MB PDF Upload to Al-Muflih!)"
              : "সহজ ৩-ধাপের ওয়ার্কফ্লো (NotebookLM ছাড়াই শুধু Gemini 4 Neon + খাতা + Al-Muflih)"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs leading-relaxed">
          <div className="p-3.5 bg-[#ECFDF3]/55 border border-[#16A34A] space-y-1">
            <div className="font-extrabold text-[#111111]">
              1. Gemini Neon Thread 1 (Triage)
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Attach your ~70 MB PDF once -> run /bcs-news-triage -> copy output & 1-paste into Al-Muflih. Close Thread 1 so you never re-send 70 MB PDF tokens!"
                : "প্রতিদিন শুধু ১ বার Thread 1-এ ৭০ MB PDF দিয়ে /bcs-news-triage চালান -> উত্তরটি কপি করে Al-Muflih-এ ১ ক্লিকে পেস্ট করুন। এরপর নতুন থ্রেডে যান।"}
            </p>
          </div>

          <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-1">
            <div className="font-extrabold text-[#111111]">
              2. Gemini Neon Thread 2 + Physical Khata
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Write 12m translations & 15m drafts on PAPER first (phone face down). Snap a photo to Thread 2 for 2-pass hints, and jot 1 evergreen fact in your 10-Tab Khata!"
                : "ফোন উল্টে রেখে আগে খাতায় ১২ মি অনুবাদ ও ১৫ মি লেখা শেষ করুন। তারপর ছবি Thread 2-এ দিয়ে হিন্টস নিন এবং ১০-ট্যাব খাতায় ১টি স্থায়ী তথ্য লিখুন!"}
            </p>
          </div>

          <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-1">
            <div className="font-extrabold text-[#111111]">
              3. Al-Muflih + Gemini Live Voice
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Al-Muflih runs your 4×30m timers, sends best collocations to Module 01 Vocab FSRS-6, and tracks WPM & Zero-AI monthly scores while Gemini Live drills 3/2/1 + Viva."
                : "Al-Muflih আপনার ৪×৩০ মিনিটের টাইমার, Vocab FSRS-6 ব্রিজ ও মাসিক Zero-AI স্কোরকার্ড রাখবে; আর Gemini Live-এ প্রতিদিন স্পিকিং ও ভাইভা প্র্যাকটিস করবেন!"}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 02: 4x30m Daily Schedule & 10-Tab Physical Khata */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="card-crisp bg-white p-5 space-y-2.5 text-xs leading-relaxed">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase">
              02 • {isEn ? "4 × 30m Daily Clock (2 Hours)" : "প্রতিদিনের ৪ × ৩০ মিনিট রুটিন (২ ঘণ্টা)"}
            </h3>
          </div>
          <div className="space-y-2">
            <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
              <strong>Min 0–30 (Input):</strong> 5m Neon Triage → 18m 3-Pass
              English Anchor Read (5m straight WPM + 8m lookups + 5m collocation
              hunt) → 7m Bangla Policy Op-Ed.
            </div>
            <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
              <strong>Min 30–60 (Language):</strong> 6m 5 Bilingual Collocations
              + 2 Mentor Sentences → 6m Handwritten Sentence Combining → 12m Pen
              Translation + 6m <code>/bcs-translator-mentor</code>.
            </div>
            <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
              <strong>Min 60–90 (Output &amp; Khata):</strong> 3m 4-line
              outline → 15m Phone-Down draft → 7m{" "}
              <code>/bcs-writing-coach</code> (2 weekly errors only) → 5m
              Physical 10-Tab Khata (1–2 evergreen facts + &ldquo;Why?&rdquo;).
            </div>
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A]">
              <strong>Min 90–120 (Speaking &amp; Viva):</strong> 8m 5-Pass
              Shadowing (BBC/VOA) → 14m 3/2/1 (4/3/2 in Month 5+) + 2m +AE in
              Gemini Live → 8m 3 Viva Q&amp;As.
            </div>
          </div>
        </section>

        <section className="card-crisp bg-white p-5 space-y-2.5 text-xs leading-relaxed">
          <div className="flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase">
              03 •{" "}
              {isEn
                ? "Physical 10-Tab Thematic Binder Khata"
                : "ফিজিক্যাল ১০-ট্যাব থিম্যাটিক খাতার সূচি"}
            </h3>
          </div>
          <p className="text-[#52525B]">
            {isEn
              ? "Never write notes date-by-date. Divide one physical ring binder into these 10 permanent tabs (Months 1–6: 1–2 evergreen laws/articles; Months 7–10: fresh Budget/Survey stats):"
              : "তারিখ অনুযায়ী খাতা লিখবেন না। একটি ফিজিক্যাল বাইন্ডার খাতাকে নিচের ১০টি স্থায়ী ট্যাবে ভাগ করুন (মাস ১–৬: কেবল স্থায়ী আইন/অনুচ্ছেদ; মাস ৭–১০: বাজেট ও সমীক্ষার তাজা তথ্য):"}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
            {THEMATIC_TABS.map((t) => (
              <div
                key={t.id}
                className="px-2.5 py-1.5 bg-[#FBFBF8] border border-[#E4E4DF]"
              >
                <strong className="font-mono">{t.shortEn}:</strong>{" "}
                <span className="text-[#52525B]">
                  {isEn ? t.labelEn : t.labelBn}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* SECTION 04: 10-Month 4-Phase Roadmap */}
      <section className="card-crisp bg-white p-5 space-y-3 overflow-x-auto">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            04 •{" "}
            {isEn
              ? "10-Month Escalating Writing, GK Timing & Fluency Phases (Days 1–300)"
              : "১০ মাসের ধাপে ধাপে লেখা, GK ও স্পিকিং পরিকল্পনা (দিন ১–৩০০)"}
          </h3>
        </div>
        <table className="w-full text-xs text-left border-collapse border border-[#111111]">
          <thead className="bg-[#FBFBF8] border-b-2 border-[#111111] font-mono text-[10px] uppercase">
            <tr>
              <th className="p-2.5">Phase</th>
              <th className="p-2.5">Days</th>
              <th className="p-2.5">Daily Writing Target</th>
              <th className="p-2.5">Physical Khata GK Rule</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4DF]">
            {NEWSPAPER_PHASES.map((p) => (
              <tr key={p.phaseNumber}>
                <td className="p-2.5 font-bold whitespace-nowrap">
                  {p.shortTitle}
                </td>
                <td className="p-2.5 font-mono whitespace-nowrap">
                  D{p.dayStart}–{p.dayEnd} ({p.monthsLabel})
                </td>
                <td className="p-2.5">
                  {isEn ? p.dailyWritingTask : p.dailyWritingTaskBn}
                </td>
                <td className="p-2.5 text-[#15803D] font-semibold">
                  {isEn ? p.gkRuleEn : p.gkRuleBn}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* SECTION 05: Ready-to-Install Gemini 4 Neon SKILL.md Pack */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="pb-3 border-b border-[#E4E4DF]">
          <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
            GEMINI 4 NEON PRO • READY-TO-INSTALL SKILLS
          </span>
          <h3 className="text-lg font-extrabold text-[#111111] mt-2">
            {isEn
              ? "4 Custom Gemini Skills (Install Once in gemini.google.com)"
              : "৪টি রেডি Gemini Neon Skill (একবার সেভ করলেই প্রতিদিন / দিয়ে চালাতে পারবেন)"}
          </h3>
          <p className="text-xs text-[#52525B] mt-1">
            Open{" "}
            <strong className="text-[#111111]">
              gemini.google.com → Customize → Skills → Create manually
            </strong>
            , paste each skill below, then invoke anytime with{" "}
            <code className="font-mono font-bold">/bcs-news-triage</code>,{" "}
            <code className="font-mono font-bold">/bcs-translator-mentor</code>,{" "}
            <code className="font-mono font-bold">/bcs-writing-coach</code>, or{" "}
            <code className="font-mono font-bold">/bcs-sentence-builder</code>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GEMINI_NEON_SKILLS.map((sk) => (
            <div
              key={sk.id}
              className="p-4 bg-[#FBFBF8] border-1.5 border-[#111111] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] text-xs font-mono font-bold">
                    {sk.slashCommand}
                  </span>
                  <span className="text-[10px] font-mono text-[#52525B]">
                    {sk.whereUsed}
                  </span>
                </div>
                <h4 className="text-sm font-extrabold text-[#111111]">
                  {sk.title}
                </h4>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  {sk.description}
                </p>
              </div>

              <details className="text-[11px]">
                <summary className="cursor-pointer font-mono font-bold text-[#111111] hover:text-[#16A34A]">
                  Preview Full SKILL.md
                </summary>
                <pre className="mt-2 p-2.5 bg-white border border-[#E4E4DF] font-mono text-[10px] whitespace-pre-wrap max-h-52 overflow-y-auto">
                  {sk.skillMarkdown}
                </pre>
              </details>

              <button
                type="button"
                onClick={() => void copySkill(sk.id, sk.skillMarkdown)}
                className="btn-primary py-2 px-4 text-xs"
              >
                {copiedSkill === sk.id ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedSkill === sk.id
                    ? `Copied ${sk.slashCommand} SKILL.md!`
                    : `Copy ${sk.slashCommand} SKILL.md`}
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
