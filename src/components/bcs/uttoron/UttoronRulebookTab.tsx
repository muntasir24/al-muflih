"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Flame,
  GitBranch,
  Lightbulb,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { UTTORON_MENTOR_PROMPTS } from "@/lib/bcs/uttoron-syllabus";
import { FsrsHowItWorksCard } from "./FsrsHowItWorksCard";
import { SectionGuideBanner } from "./SectionGuideBanner";

interface UttoronRulebookTabProps {
  activeLectureCode: string;
  onJumpToCockpit: () => void;
}

export function UttoronRulebookTab({
  activeLectureCode,
  onJumpToCockpit,
}: UttoronRulebookTabProps) {
  const [guideLang, setGuideLang] = useState<"both" | "bn" | "en">("both");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showBn = guideLang === "both" || guideLang === "bn";
  const showEn = guideLang === "both" || guideLang === "en";

  async function copyPrompt(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-6">
      <SectionGuideBanner
        badgeText="COMPLETE RULEBOOK & FLOWCHARTS"
        titleBn="নতুন শিক্ষার্থীর জন্য এ টু জেড রুলবুক — কীভাবে আজ থেকেই শুরু করে ১০–১২ মাস উত্তরণ ব্যাচ ও FSRS-6 দিয়ে টিকে থাকবেন"
        titleEn="Step-by-step Bilingual Survival Manual with 4 Visual Flowcharts & Worked Examples (Zero Anki Needed)"
        steps={[
          {
            step: "১. কোনো Anki লাগবে না",
            bn: "এই সাইটের ভেতরেই Anki-এর একদম আসল ২১-প্যারামিটার FSRS-6 অ্যালগরিদম বসানো আছে।",
            en: "Official 21-parameter Anki-parity FSRS-6 runs natively inside this workspace.",
          },
          {
            step: "২. সময়ের কোনো চাপ নেই",
            bn: "আপনি লাইভ ক্লাস করবেন না—নিজের সুবিধামতো সময়ে রেকর্ডেড ৭ ধাপে পড়বেন এবং সবকিছু কনফিউশন খাতায় আনবেন।",
            en: "Study on your own clock: follow the 7-step Recorded Pipeline whenever you sit down.",
          },
          {
            step: "৩. পার্ট-০২ আপলোডেই অটো-রুটিন",
            bn: "ভবিষ্যতে উত্তরণ Part-02/03 দিলে Routine ট্যাবে আপলোড করলেই ক্যালেন্ডার ও পরীক্ষার ঢাল আপনাআপনি সেট হবে।",
            en: "Upload Part-02/03 PDFs in Routine tab to auto-extend exams, scopes & FSRS shields.",
          },
        ]}
      />

      {/* Header + Language Toggle */}
      <section className="card-featured bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="badge-emerald">
              UTTORON 53RD BCS SURVIVAL RULEBOOK • ১০–১২ মাসের মাস্টার প্ল্যান
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#111111] mt-2 font-bangla">
              {showBn && "উত্তরণ পয়োনিয়ার ব্যাচ + FSRS-6 + কনফিউশন খাতা: সম্পূর্ণ ব্যবহারবিধি"}
              {guideLang === "both" && " • "}
              {showEn && "Uttoron + Native FSRS-6 + Confusion Khata Operating Manual"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border-2 border-[#111111] bg-white text-xs font-bold">
              <button
                type="button"
                onClick={() => setGuideLang("both")}
                className={`px-3 py-1.5 font-bangla cursor-pointer ${
                  guideLang === "both"
                    ? "bg-[#111111] text-[#4ADE80]"
                    : "text-[#111111]"
                }`}
              >
                বাংলা + EN
              </button>
              <button
                type="button"
                onClick={() => setGuideLang("bn")}
                className={`px-3 py-1.5 font-bangla cursor-pointer ${
                  guideLang === "bn"
                    ? "bg-[#111111] text-white"
                    : "text-[#111111]"
                }`}
              >
                শুধু বাংলা
              </button>
              <button
                type="button"
                onClick={() => setGuideLang("en")}
                className={`px-3 py-1.5 font-mono cursor-pointer ${
                  guideLang === "en"
                    ? "bg-[#111111] text-white"
                    : "text-[#111111]"
                }`}
              >
                EN Only
              </button>
            </div>
            <button
              type="button"
              onClick={onJumpToCockpit}
              className="btn-primary text-xs px-4 py-2"
            >
              <span>Go to Cockpit ({activeLectureCode})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 5 Core Survival Commandments */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
          {[
            {
              num: "01",
              bn: "আগে বুঝুন, পরে কার্ড: রেকর্ডেড ভিডিও → YT/Google → প্র্যাকটিস বই → নোট → তারপর FSRS কার্ড।",
              en: "Schema First: Video -> Search -> Book Practice -> Lean Notes -> THEN FSRS cards.",
            },
            {
              num: "02",
              bn: "৩৪৭ ফাউন্ডেশন + ১৩৫ কম্বাইন্ড ক্লাস উন্মুক্ত (ইনশাআল্লাহ): শক্ত বেসিক গড়তে আপনার গতিতেই সব ফাউন্ডেশন ক্লাস ক্লিয়ার করুন।",
              en: "All 347 Foundation + 135 Combined classes unlocked (In Sha Allah): track cleared count at your own pace.",
            },
            {
              num: "03",
              bn: "কনফিউশন খাতা = ৯০% DR: অপশন A vs B আর অদেখা প্রশ্ন সরাসরি ৯০% রিভিশনে রাখুন।",
              en: "Confusion Khata runs at 90% DR; normal lecture facts run at 88% DR.",
            },
            {
              num: "04",
              bn: "দিনে ~৩০ নতুন কার্ড ক্যাপ: ৭,২৬৯ কার্ড সীমায় থাকলে ৮ম মাসেও মাত্র ৪৫মি/দিন রিভিশন থাকবে।",
              en: "Cap intake at ~30 new/day (~7,269 total) so Month-8 peak stays ~45 min/day.",
            },
            {
              num: "05",
              bn: "আপনার বই ও সোর্স: উত্তরণ প্রিলি বই + উত্তরণ প্রিলি ডাইজেস্ট + ফাউন্ডেশন ক্লাস + শিট + Google ও YouTube।",
              en: "Verified stack: Uttoron Preli Books + Uttoron Preli Digest + Foundation Classes + Google & YouTube.",
            },
          ].map((r) => (
            <div
              key={r.num}
              className="p-3 bg-[#FBFBF8] border-2 border-[#111111] space-y-1"
            >
              <span className="font-mono text-xs font-extrabold text-[#16A34A]">
                RULE {r.num}
              </span>
              {showBn && (
                <p className="font-bangla font-semibold text-[#111111] leading-snug">
                  {r.bn}
                </p>
              )}
              {showEn && (
                <p className="text-[11px] text-[#52525B] leading-snug">
                  {r.en}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* FLOWCHART 1: YOUR EXACT 7-STEP RECORDED PIPELINE */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2 font-bangla">
          <GitBranch className="w-5 h-5 text-[#16A34A]" />
          <span>
            FLOWCHART 1 • আপনার নিজস্ব ৭-ধাপের রেকর্ডেড পড়া + কনফিউশন খাতা ফ্লো
          </span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
          {[
            {
              step: "STEP 1",
              titleBn: "ভিডিও @ ১.৫x",
              titleEn: "Watch Video",
              bg: "bg-[#F0FDF4] border-[#16A34A]",
              bn: "প্রথমে ৫টি প্রি-কোয়েশ্চেন দেখে ১.২৫x–১.৫x গতিতে রেকর্ডেড ক্লাস দেখুন (স্লাইড কপি নয়!)।",
              en: "Skim 5 pre-MCQs -> watch @ 1.25–1.5x without copying slides.",
            },
            {
              step: "STEP 2",
              titleBn: "YT / Google / ফাউন্ডেশন",
              titleEn: "Deep Research",
              bg: "bg-[#EFF6FF] border-[#2563EB]",
              bn: "ডাউট থাকলে YouTube/Google Search + ফাউন্ডেশন ক্লাস দেখে 🔴/🟡/🟢 ট্রাফিক লাইট সেট করুন।",
              en: "Clarify gaps via YT/Google/Foundation classes & set 🔴/🟡/🟢 light.",
            },
            {
              step: "STEP 3",
              titleBn: "প্রিলি বই ও ডাইজেস্ট",
              titleEn: "Book Exams",
              bg: "bg-[#FFFDF0] border-[#D97706]",
              bn: "নোটের আগেই উত্তরণ প্রিলি বই ও উত্তরণ প্রিলি ডাইজেস্ট থেকে ৩০–৫০টি MCQ দিয়ে ফেলুন।",
              en: "Solve 30–50 MCQs from Uttoron Preli Book + Preli Digest first.",
            },
            {
              step: "STEP 4",
              titleBn: "সংক্ষিপ্ত নোট + HW",
              titleEn: "Notes & HW",
              bg: "bg-[#FAF5FF] border-[#9333EA]",
              bn: "শুধু কঠিন লজিক + উত্তরণের বাড়ির কাজ (Vocab/Preposition/নদী) সংক্ষেপে লিখুন।",
              en: "Take lean conceptual notes + complete Uttoron HW track.",
            },
            {
              step: "STEP 5",
              titleBn: "উত্তরণ পরীক্ষা",
              titleEn: "Sit Exam",
              bg: "bg-[#FFFBEB] border-[#D97706]",
              bn: "ঘুমের পর (বা সুবিধামতো) -০.৫০ নিয়ম মেনে উত্তরণ এক্সাম দিন।",
              en: "Sit Uttoron exam with strict -0.50 (Skip <50%) discipline.",
            },
            {
              step: "STEP 6",
              titleBn: "কনফিউশন খাতা",
              titleEn: "Confusion Khata",
              bg: "bg-[#FEF2F2] border-[#DC2626]",
              bn: "২ অপশনে কনফিউশন (A vs B) ও অদেখা প্রশ্ন খাতায় লিখে ছবি/টেক্সট দিন।",
              en: "Log A-vs-B option confusions & unseen Qs via Form or AI Photo.",
            },
            {
              step: "STEP 7",
              titleBn: "FSRS-6 Approve",
              titleEn: "Auto-Schedule",
              bg: "bg-[#ECFDF3] border-[#16A34A]",
              bn: "Staging Inbox যাচাই করে Approve করলেই FSRS-6 পরীক্ষার দিন পর্যন্ত মনে রাখাবে!",
              en: "Verify C1/C2 & approve -> FSRS-6 handles every future review.",
            },
          ].map((box, idx) => (
            <div
              key={box.step}
              className={`p-3 border-2 space-y-1.5 ${box.bg}`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-extrabold">
                <span>{box.step}</span>
                {idx < 6 && <span className="text-[#16A34A]">→</span>}
              </div>
              <div className="font-bold text-[#111111] font-bangla">
                {box.titleBn}
              </div>
              {showBn && (
                <p className="font-bangla text-[#111111] leading-snug">
                  {box.bn}
                </p>
              )}
              {showEn && (
                <p className="text-[10px] text-[#52525B] leading-snug">
                  {box.en}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* FLOWCHART 2: HOW FSRS-6 + PRE-EXAM REFRESH + PART-02 AUTO-ADJUST WORKS */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-crisp bg-white p-5 space-y-3">
          <h3 className="font-serif text-base font-bold text-[#111111] flex items-center gap-2 font-bangla">
            <Clock className="w-4 h-4 text-[#16A34A]" />
            <span>FLOWCHART 2 • FSRS-6 বনাম পরীক্ষার আগে নন-ডেস্ট্রাক্টিভ রিফ্রেশ</span>
          </h3>
          <div className="space-y-2 text-xs font-bangla">
            <div className="p-3 bg-[#ECFDF3] border border-[#16A34A]">
              <strong>১. সাধারণ দিনের রিভিউ (FSRS-6 Active):</strong> Core কার্ড ৮৮% DR ও কনফিউশন খাতা ৯০% DR-এ চলে। `3 (Good)` চাপলে ইন্টারভ্যাল ২ দিন → ১১ দিন → ৪৫ দিন → ১৫০ দিন এভাবে বাড়ে। ভুলে গেলে `1 (Again)` দিলে ১০ মিনিট পর আবার জিজ্ঞেস করে।
            </div>
            <div className="p-3 bg-[#EFF6FF] border border-[#2563EB]">
              <strong>২. Weekly / Monthly পরীক্ষার আগে (Non-Destructive Refresh):</strong> পরীক্ষার ঠিক আগে Routine ট্যাবে <code>Pre-Exam Refresh</code> চাপলে ওই পরীক্ষার সিলেবাসের দুর্বল কার্ড (R &lt; 92%) দেখাবে, কিন্তু <strong>মূল FSRS তারিখ বা revlog নষ্ট করবে না</strong>! কেবল যেগুলো একদমই ভুলে গেছেন, সেগুলোতে <em>&ldquo;Demote&rdquo;</em> চাপবেন।
            </div>
            <div className="p-3 bg-[#FFFBEB] border border-[#D97706]">
              <strong>৩. পরীক্ষার দিনের ঢাল (Exam-Aware Load Balancer):</strong> Monthly Exam বা Weekly Exam-এর দিনে রিভিউ কার্ডের চাপ অটোমেটিক ৩৫%–৫০% কমিয়ে আশেপাশের হালকা দিনে সরিয়ে দেয়।
            </div>
          </div>
        </div>

        <div className="card-crisp bg-white p-5 space-y-3">
          <h3 className="font-serif text-base font-bold text-[#111111] flex items-center gap-2 font-bangla">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>FLOWCHART 3 • পার্ট-০২/০৩ আপলোড &amp; জরুরি ব্যাকলগ প্রটোকল</span>
          </h3>
          <div className="space-y-2 text-xs font-bangla">
            <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
              <strong>Part-02+ অটো-অ্যাডজাস্ট (Gemini 4 Neon Pro বা PDF):</strong> উত্তরণ নতুন রুটিন PDF দিলেই <strong>Routine &amp; Exams</strong> ট্যাবে <em>Copy Prompt for Gemini 4 Neon Pro</em> বাটন ব্যবহার করে JSON পেস্ট করুন (অথবা সরাসরি PDF আপলোড করুন) → Gemini ১৩৫ লেকচার কোডের সাথে ম্যাচ করবে → আপনি Preview দেখে Commit করলেই ক্যালেন্ডার ও FSRS পরীক্ষার ঢাল আপডেট!
            </div>
            <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]">
              <strong>ঈদ / অসুস্থতায় ব্যাকলগ (&gt;১৮০ কার্ড জমলে):</strong> ঘাবড়াবেন না! <em>Backlog Recovery Mode</em> অন করলে (১) নতুন কার্ড ০ হবে, (২) দিনে সর্বোচ্চ ২৫০ রিভিউ, (৩) <strong>সবচেয়ে বেশি মনে থাকা কার্ড আগে (Descending R)</strong> দিয়ে ১ সপ্তাহে সব ক্লিয়ার হবে।
            </div>
            <div className="p-3 bg-[#FFFDF0] border border-[#D97706]">
              <strong>ব্যস্ত দিনে Emergency Due-Only Floor:</strong> উপরের মোড সুইচারে <code>⚡ Emergency Due-Only</code> নিলে নতুন কার্ড ০ হয়ে শুধু জরুরি ডিউ কার্ড সামনে আসবে।
            </div>
          </div>
        </div>
      </section>

      {/* COMPLETE FSRS-6 WORKFLOW EXPLAINER */}
      <FsrsHowItWorksCard defaultOpen />

      {/* WHAT IS FEYNMAN TECHNIQUE (BILINGUAL GUIDE + EXAMPLE) */}
      <section className="card-crisp bg-[#FFFDF7] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2 font-bangla">
            <Lightbulb className="w-5 h-5 text-[#D97706]" />
            <span>
              WHAT IS FEYNMAN TECHNIQUE? • ফাইনম্যান পদ্ধতি কী? (পড়া আজীবন মনে রাখার ৪ ধাপ)
            </span>
          </h3>
          <span className="badge-emerald">ILLUSION OF COMPETENCE BREAKER</span>
        </div>

        <p className="text-xs sm:text-sm font-bangla text-[#111111] leading-relaxed">
          {showBn &&
            "নোবেলজয়ী বিজ্ঞানী রিচার্ড ফাইনম্যানের এই পদ্ধতির মূল কথা হলো: \"আপনি যদি কোনো কঠিন টপিককে একদম সহজ বাংলায় বই না দেখে ছোট্ট করে বুঝিয়ে লিখতে না পারেন, তাহলে আপনি আসলে ওটা পুরোপুরি বোঝেননি—কেবল চোখ বুলিয়ে মনে করছেন শিখে ফেলেছেন!\" BCS-এ উত্তরণ লেকচার, প্রিলি বই ও ডাইজেস্ট পড়ার পর আমরা ভাবি সব পারি, কিন্তু পরীক্ষার হলে কাছাকাছি অপশন দেখলেই আটকে যাই। ফাইনম্যান অডিট ঠিক ওই ফাঁকটাই ধরে দেয়।"}
          {guideLang === "both" && " "}
          {showEn &&
            "Named after Nobel physicist Richard Feynman: if you cannot explain a concept from memory in plain language without textbook jargon, you have an illusion of competence rather than true understanding."}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-bangla">
          <div className="p-3 bg-white border-2 border-[#111111] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#16A34A]">
              STEP 1 • বই বন্ধ করুন
            </span>
            <p className="font-bold text-[#111111]">টপিক বেছে বই/ডাইজেস্ট বন্ধ করুন</p>
            <p className="text-[#52525B]">
              যেমন: <code>BLIT-01</code> (চর্যাপদ) বা <code>BDA-01</code> (বাংলাদেশ বিষয়াবলি)।
            </p>
          </div>
          <div className="p-3 bg-white border-2 border-[#111111] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#2563EB]">
              STEP 2 • শিশুকে বোঝান
            </span>
            <p className="font-bold text-[#111111]">একদম সহজ বাংলায় না দেখে লিখুন</p>
            <p className="text-[#52525B]">
              কোনো কঠিন পরিভাষা নয়—যেন ক্লাস ৮-এর একজন ছাত্র বুঝে ফেলে এমন করে ৪–৮ লাইন লিখুন।
            </p>
          </div>
          <div className="p-3 bg-white border-2 border-[#111111] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#D97706]">
              STEP 3 • ফাঁক ধরুন
            </span>
            <p className="font-bold text-[#111111]">যেখানে আটকালেন সেটাই দুর্বলতা!</p>
            <p className="text-[#52525B]">
              <strong>Syllabus Board</strong> ট্যাবে যেকোনো লেকচারের <code>Feynman</code> বাটনে লিখে <strong>Neon Pro Audit</strong> প্রম্পট কপি করুন!
            </p>
          </div>
          <div className="p-3 bg-white border-2 border-[#111111] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#9333EA]">
              STEP 4 • কার্ড বানান
            </span>
            <p className="font-bold text-[#111111]">ভুল অংশটুকুই FSRS-6 কার্ড হবে</p>
            <p className="text-[#52525B]">
              পুরো বইয়ের কার্ড বানাবেন না—ফাইনম্যান টেস্টে যে ২-৩টি জায়গা ভুলেছেন, শুধু সেগুলো কার্ড করুন।
            </p>
          </div>
        </div>
      </section>

      {/* FLOWCHART 4: 48-HOUR SURGICAL CATCH-UP + 10-12 MONTH ROADMAP */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2 font-bangla">
          <Flame className="w-5 h-5 text-[#16A34A]" />
          <span>
            FLOWCHART 4 • Day 1 থেকে Month 12 পূর্ণাঙ্গ সার্ভাইভাল রোডম্যাপ (ডিসেম্বরের ৮টি পুরনো ভিডিও না দেখে শুরু!)
          </span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-bangla">
          <div className="p-3.5 bg-[#ECFDF3] border-2 border-[#16A34A] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#15803D]">
              PHASE 1 • মাস ১–২ (Part-01 সিঙ্ক)
            </span>
            <p className="font-bold text-[#111111]">
              পুরনো ওরিয়েন্টেশন/সব হ্যাক স্কিপ → শুধু BLIT-01 + GSCI-01!
            </p>
            <p className="text-[#111111]">
              ডিসেম্বরের ৮টি ভিডিও দেখতে ১৫ ঘণ্টা নষ্ট করবেন না। শুধু <code>BLIT-01</code> (চর্যাপদ) দেখে কনফিউশন খাতা তুলুন, তারপর <code>GSCI-01</code> (আলো)। দিনে ১৫–২০ নতুন কার্ড।
            </p>
          </div>

          <div className="p-3.5 bg-[#EFF6FF] border-2 border-[#2563EB] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8]">
              PHASE 2 • মাস ৩–৬ (Part-02+ ও ফাউন্ডেশন)
            </span>
            <p className="font-bold text-[#111111]">
              ফাউন্ডেশন ক্লিয়ার + প্রিলি ডাইজেস্ট + নৈতিকতা/ভূগোল
            </p>
            <p className="text-[#111111]">
              Part-02 রুটিন Neon Pro দিয়ে ইম্পোর্ট করুন। ৩৪৭ ফাউন্ডেশন ক্লাস নিজের গতিতে ক্লিয়ার করুন, উত্তরণ প্রিলি বই ও ডাইজেস্ট থেকে প্র্যাকটিস করুন। দিনে ~৩০ কার্ড।
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFDF0] border-2 border-[#D97706] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#92400E]">
              PHASE 3 • মাস ৭–৯ (১৩৫+২০ সমাপ্তি)
            </span>
            <p className="font-bold text-[#111111]">
              সব 🔴 লাল টপিক 🟢 সবুজ করা + Written Ammo
            </p>
            <p className="text-[#111111]">
              মোট কার্ড ~৭,২৬৯-এ থামান। RPO-2025, সংবিধান ২০২৪–২৬ রায়, LDC ২০২৯ ও অর্থনৈতিক সমীক্ষা ডেটা পাকা করুন।
            </p>
          </div>

          <div className="p-3.5 bg-[#FAF5FF] border-2 border-[#9333EA] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#6B21A8]">
              PHASE 4 • মাস ১০–১২ (Taper &amp; -0.50 মক)
            </span>
            <p className="font-bold text-[#111111]">
              নতুন কার্ড ৫/দিন → রিভিশন ২৫মি → ২০০ MCQ মক
            </p>
            <p className="text-[#111111]">
              দৈনিক রিভিউ কমে ২৫ মিনিটে নামবে, অথচ স্মৃতি থাকবে ~৯৪%! সপ্তাহে ২টি ২০০-নম্বর OMR মক দিয়ে ৫০/৫০ একুরেসি ৪৫%+ ধরে রাখুন।
            </p>
          </div>
        </div>
      </section>

      {/* -0.50 NEGATIVE MARKING DECISION TABLE */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <h3 className="font-serif text-base font-bold text-[#111111] flex items-center gap-2 font-bangla">
          <AlertTriangle className="w-4 h-4 text-[#D97706]" />
          <span>
            BPSC -0.50 নেগেটিভ মার্কিং ক্যালকুলেশন: কোন প্রশ্নে দাগাবেন, কোনটা ছাড়বেন?
          </span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs font-bangla">
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626]">
            <strong>৪ অপশনেই অন্ধকার (25%):</strong> EV = <code>-0.125</code> →{" "}
            <strong className="text-[#B91C1C]">অবশ্যই SKIP!</strong> (২০টি দাগালে -২.৫০ নম্বর হারাবেন)
          </div>
          <div className="p-3 bg-[#FFFBEB] border border-[#D97706]">
            <strong>১টি বাদ, ৩টি বাকি (33.3%):</strong> EV = <code>0.000</code> →{" "}
            <strong className="text-[#92400E]">SKIP করাই নিরাপদ!</strong>
          </div>
          <div className="p-3 bg-[#ECFDF3] border border-[#16A34A]">
            <strong>২টি বাদ, প্রকৃত 50/50 (50%):</strong> EV = <code>+0.250</code> →{" "}
            <strong className="text-[#15803D]">দাগান!</strong> (২০টিতে গড়ে +৫.০০ নম্বর বাড়ে)
          </div>
          <div className="p-3 bg-[#EFF6FF] border border-[#2563EB]">
            <strong>নিশ্চিত উত্তর (90%+):</strong> Pass 1-এ সব Sure উত্তর সরাসরি OMR-এ তুলুন; 50/50 রাখুন Pass 3-এ।
          </div>
        </div>
      </section>

      {/* COPYABLE GEMINI 4 NEON PRO SKILLS (SKILL.MD) */}
      <section className="card-crisp bg-[#FBFBF8] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#16A34A]" />
            <span>4 Gemini 4 Neon Pro Skills (SKILL.md — Copy &amp; Paste Back Here)</span>
          </h3>
          <span className="badge-black">NEON PRO + FREE API COMPATIBLE</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {UTTORON_MENTOR_PROMPTS.map((p) => (
            <div
              key={p.id}
              className="p-4 bg-white border-2 border-[#111111] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold text-[#15803D]">
                  {p.command}
                </span>
                <h4 className="font-bold text-sm text-[#111111] font-bangla">
                  {p.titleBn}
                </h4>
                <p className="text-xs text-[#52525B]">{p.purpose}</p>
              </div>
              <button
                type="button"
                onClick={() => void copyPrompt(p.id, p.promptText)}
                className="btn-outline-ink text-xs py-1.5 px-3 justify-center"
              >
                {copiedId === p.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span>Copied Prompt!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Prompt</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
