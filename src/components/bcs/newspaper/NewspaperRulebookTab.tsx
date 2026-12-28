"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  BookOpenCheck,
  CalendarDays,
  Check,
  Copy,
  MessageSquarePlus,
  NotebookPen,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { GEMINI_NEON_SKILLS } from "@/lib/bcs/newspaper-prompts";
import {
  NEWSPAPER_PHASES,
  THEMATIC_TABS,
} from "@/lib/bcs/newspaper-types";

interface FlowStep {
  num: string;
  time: string;
  tool: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
}

interface FlowBlock {
  blockTitleEn: string;
  blockTitleBn: string;
  durationEn: string;
  headerBg: string;
  steps: FlowStep[];
}

const DAILY_FLOW_BLOCKS: readonly FlowBlock[] = [
  {
    blockTitleEn: "BLOCK 1 • SMART TRIAGE & TOP-2 READING",
    blockTitleBn: "ব্লক ১ • দ্রুত বাছাই ও সেরা ২টি আর্টিকেল পড়া",
    durationEn: "MIN 0–30",
    headerBg: "bg-[#16A34A] text-white",
    steps: [
      {
        num: "01",
        time: "0–5 min",
        tool: "Gemini Chat 1 + Al-Muflih",
        titleEn: "Triage the 70 MB PDF once, then paste into Al-Muflih",
        titleBn: "৭০ MB PDF একবার Chat 1-এ দিয়ে উত্তরটি Al-Muflih-এ পেস্ট করুন",
        descEn:
          "In Al-Muflih Block 1, click 'Copy /bcs-news-triage Prompt'. Open a '+ New Chat' in gemini.google.com (Thread 1), attach your 70 MB PDF, and send. Copy Gemini's full reply -> click '1-Paste Neon Output' in Al-Muflih -> Import. Then CLOSE Chat 1.",
        descBn:
          "Al-Muflih-এর Block 1 থেকে 'Copy /bcs-news-triage Prompt' চাপুন। gemini.google.com-এ নতুন '+ New Chat' (Thread 1) খুলে ৭০ MB PDF সংযুক্ত করে পাঠান। উত্তরটি কপি করে Al-Muflih-এ '1-Paste Neon Output' দিয়ে সেভ করুন, তারপর Chat 1 বন্ধ করে দিন।",
      },
      {
        num: "02",
        time: "5–23 min",
        tool: "PDF Viewer + Al-Muflih WPM",
        titleEn: "Read ONLY #1 English Editorial in 3 Focused Passes",
        titleBn: "কেবল #১ ইংরেজি সম্পাদকীয় ৩ ধাপে পড়ুন",
        descEn:
          "Open only that 1 chosen English article in your PDF reader. Pass 1 (5m): click 'Start WPM' and read straight through with ZERO dictionary, then 'Stop & Save WPM'. Pass 2 (8m): look up max 6–8 key words. Pass 3 (5m): mark 5 natural collocations + 2 mentor sentences.",
        descBn:
          "আপনার PDF রিডারে শুধু বাছাই করা #১ ইংরেজি আর্টিকেলটি খুলুন। Pass 1 (৫ মি): 'Start WPM' চেপে ডিকশনারি ছাড়া একবার পড়ুন ও WPM সেভ করুন। Pass 2 (৮ মি): সর্বোচ্চ ৬–৮টি কঠিন শব্দের অর্থ দেখুন। Pass 3 (৫ মি): ৫টি কলোকেশন ও ২টি চমৎকার বাক্য চিহ্নিত করুন।",
      },
      {
        num: "03",
        time: "23–30 min",
        tool: "PDF Viewer",
        titleEn: "Read #1 Bangla Policy Op-Ed",
        titleBn: "#১ বাংলা কলামটি দ্রুত পড়ে নিন",
        descEn:
          "Read only the 1 selected Bangla editorial for Bangladesh policy terminology and clear local framing, then tick 'Read ✓' and 'Block 1 Done'. Ignore all remaining pages of the PDF!",
        descBn:
          "বাংলাদেশের নীতি বিশ্লেষণ ও পরিভাষার জন্য কেবল বাছাই করা #১ বাংলা কলামটি পড়ে 'Read ✓' ও 'Block 1 Done' টিক দিন। PDF-এর বাকি পৃষ্ঠা বাদ দিন!",
      },
    ],
  },
  {
    blockTitleEn: "BLOCK 2 • COLLOCATIONS & B↔E TRANSLATION",
    blockTitleBn: "ব্লক ২ • কলোকেশন ও বাংলা-ইংরেজি অনুবাদ",
    durationEn: "MIN 30–60",
    headerBg: "bg-[#111111] text-white",
    steps: [
      {
        num: "04",
        time: "30–36 min",
        tool: "Notebook + Al-Muflih Vocab Bridge",
        titleEn: "Review 5 Collocations & 2 Mentor Sentences",
        titleBn: "৫টি কলোকেশন ও ২টি মডেল বাক্য দেখে নিন",
        descEn:
          "Look at the 5 collocations imported into Block 2. Click '+ Send to Vocab' on the 2–3 highest-utility phrases so they enter Module 01 Vocab FSRS-6 flashcards automatically.",
        descBn:
          "Block 2-এ আসা ৫টি কলোকেশন দেখুন। সবচেয়ে দরকারি ২–৩টির পাশে '+ Send to Vocab' ক্লিক করুন—এগুলো সরাসরি Module 01 Vocab FSRS-6 কার্ডে যোগ হবে।",
      },
      {
        num: "05",
        time: "36–42 min",
        tool: "Pen & Paper + Gemini Chat 2 (No PDF!)",
        titleEn: "Combine 2–3 Simple Sentences by Hand",
        titleBn: "হাতে ২–৩টি জটিল বাক্য জুড়ে লিখুন",
        descEn:
          "Open a fresh empty '+ New Chat' in Gemini (Thread 2 — NEVER attach the PDF here!). Click 'Copy /bcs-sentence-builder Prompt' in Block 2, run it in Chat 2, and combine 2–3 short clauses on paper by hand.",
        descBn:
          "Gemini-তে একদম নতুন '+ New Chat' (Thread 2 — এখানে PDF দেবেন না!) খুলুন। Block 2 থেকে 'Copy /bcs-sentence-builder Prompt' কপি করে চালান এবং কাগজে হাতে ২–৩টি ছোট বাক্য জুড়ে বড় বাক্য লিখুন।",
      },
      {
        num: "06",
        time: "42–60 min",
        tool: "Pen & Paper -> Gemini Chat 2",
        titleEn: "12m Pen Translation + 6m AI Photo Check",
        titleBn: "১২ মি হাতে অনুবাদ + ৬ মি ছবি তুলে AI ফিডব্যাক",
        descEn:
          "Click 'Start 12m Pen' and handwrite Bangla->English & English->Bangla excerpts on paper FIRST. Then snap a photo of your notebook page, upload to Thread 2 with 'Copy /bcs-translator-mentor', fix 2 hints yourself, and save your /25 score.",
        descBn:
          "'Start 12m Pen' চেপে আগে খাতায় নিজ হাতে বাংলা->ইংরেজি ও ইংরেজি->বাংলা অনুবাদ লিখুন। তারপর খাতার ছবি তুলে Thread 2-এ '/bcs-translator-mentor' দিয়ে হিন্টস দেখে নিজে ভুল শুধরে /২৫ নম্বর সেভ করুন।",
      },
    ],
  },
  {
    blockTitleEn: "BLOCK 3 • HANDWRITTEN DRAFT & PHYSICAL 10-TAB KHATA",
    blockTitleBn: "ব্লক ৩ • ফোন উল্টে হাতে লেখা ও ফিজিক্যাল ১০-ট্যাব খাতা",
    durationEn: "MIN 60–90",
    headerBg: "bg-[#111111] text-white",
    steps: [
      {
        num: "07",
        time: "60–78 min",
        tool: "Pen & Paper (Phone Face Down!)",
        titleEn: "3m 4-Line Blueprint + 15m Nonstop Handwritten Draft",
        titleBn: "৩ মি কাঠামো + ১৫ মি ফোন উল্টে রেখে টানা হাতে লেখা",
        descEn:
          "Jot a 4-line plan (Thesis, 2 Points, Counter-point, Solution). Flip your phone face down, hit 'Start 15m Phone-Down', and handwrite nonstop using at least 3 of today's 5 collocations.",
        descBn:
          "কাগজে ৪ লাইনের প্ল্যান লিখুন। ফোন উল্টে রেখে 'Start 15m Phone-Down' চেপে আজকের ৫টি কলোকেশনের অন্তত ৩টি ব্যবহার করে টানা ১৫ মিনিট হাতে লিখুন।",
      },
      {
        num: "08",
        time: "78–85 min",
        tool: "Camera -> Gemini Chat 2",
        titleEn: "2-Pass Writing Check (Only 2 Weekly Grammar Targets)",
        titleBn: "ছবি তুলে ২টি সাপ্তাহিক গ্রামার ভুল চেক",
        descEn:
          "Take a photo of your handwritten page -> send to Thread 2 with 'Copy /bcs-writing-coach'. It checks ONLY your 2 weekly auto grammar targets -> underline & self-correct -> get your /10 score + 2 upgraded topper sentences.",
        descBn:
          "হাতে লেখার ছবি তুলে Thread 2-এ 'Copy /bcs-writing-coach' দিন। এটি কেবল এই সপ্তাহের ২টি অটো গ্রামার ভুল দেখাবে—আপনি নিজে শুধরে নেওয়ার পর /১০ স্কোর ও ২টি উন্নত বাক্য দেবে।",
      },
      {
        num: "09",
        time: "85–90 min",
        tool: "Physical 10-Tab Ring Binder",
        titleEn: "Jot 1–2 Evergreen Laws/Facts + 'Why?' in Physical Khata",
        titleBn: "ফিজিক্যাল ১০-ট্যাব খাতায় ১–২টি স্থায়ী তথ্য + 'কেন?' লিখুন",
        descEn:
          "Open the matching Tab (01–10) in your physical binder khata. In your own words, write ONLY 1–2 evergreen laws, Constitutional articles, or structural facts + 1 'Why / Impact?' line, then tick 'Physical 10-Tab Khata Updated ✓'.",
        descBn:
          "আপনার ফিজিক্যাল ১০-ট্যাব বাইন্ডারের সংশ্লিষ্ট ট্যাব খুলুন। নিজের ভাষায় কেবল ১–২টি স্থায়ী আইন, অনুচ্ছেদ বা তথ্য + ১টি 'কেন/প্রভাব' লাইন লিখুন এবং 'Physical 10-Tab Khata Updated ✓' টিক দিন।",
      },
    ],
  },
] as const;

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
    <div className="space-y-6 font-bangla">
      {/* Header & Purpose */}
      <section className="card-featured bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111]">
              {isEn
                ? "Simple 90-Minute (3×30m) Newspaper & 2-Thread Rulebook"
                : "প্রতিদিন ৯০ মিনিটের (৩×৩০ মি) সহজ পত্রিকা ও ২-থ্রেড রুলবুক"}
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
              <strong>Why this 90-minute (3×30m) system works:</strong> Your daily
              newspaper PDF (~39 pages) would take 5+ hours to read
              cover-to-cover. By letting <strong>Gemini 4 Neon Pro</strong>{" "}
              triage the PDF in 5 minutes and reading ONLY the{" "}
              <strong>Top 1 English + Top 1 Bangla</strong> editorials, you
              spend the rest of your 90 minutes on high-return{" "}
              <strong>
                B↔E translation, handwritten drafts, and physical 10-Tab Khata
                notes
              </strong>{" "}
              — while your daily spoken fluency &amp; Viva practice now runs in{" "}
              <Link
                href="/bcs/speaking"
                className="text-[#16A34A] font-bold underline"
              >
                Module 03 (/bcs/speaking)
              </Link>
              !
            </>
          ) : (
            <>
              <strong>কেন এই ৯০ মিনিটের (৩×৩০ মি) রুটিনটি কার্যকর:</strong>{" "}
              প্রতিদিনের পত্রিকা PDF পুরোটা পড়তে গেলে ৫ ঘণ্টার বেশি লাগে।{" "}
              <strong>Gemini 4 Neon Pro</strong> দিয়ে ৫ মিনিটে বাছাই করে কেবল{" "}
              <strong>সেরা ১টি ইংরেজি + সেরা ১টি বাংলা</strong> আর্টিকেল পড়লে
              বাকি পুরো সময় আপনি{" "}
              <strong>
                অনুবাদ, হাতে লেখা ও ফিজিক্যাল ১০-ট্যাব খাতায়
              </strong>{" "}
              দিতে পারবেন — আর ইংরেজি স্পিকিং ও ভাইভা প্র্যাকটিস চলবে আলাদা{" "}
              <Link
                href="/bcs/speaking"
                className="text-[#16A34A] font-bold underline"
              >
                Module 03 (/bcs/speaking)
              </Link>
              -এ!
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

        {/* 4 Scientific Cognitive Guardrails Enforced */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] leading-snug pt-1">
          <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
            <strong className="text-[#111111]">
              {isEn
                ? "1. Brain-First, AI-Second:"
                : "১. আগে নিজের মস্তিষ্ক, পরে AI:"}
            </strong>{" "}
            {isEn
              ? "Always handwrite translations & essays with phone face-down BEFORE AI hints (prevents the -17% unguarded-AI exam penalty)."
              : "AI হিন্টস দেখার আগে সবসময় ফোন উল্টে রেখে কাগজে অনুবাদ ও রচনা লিখুন।"}
          </div>
          <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
            <strong className="text-[#111111]">
              {isEn
                ? "2. Guided Learning Cap (Separate Chat):"
                : "২. Guided Learning সীমা (আলাদা চ্যাটে):"}
            </strong>{" "}
            {isEn
              ? "Use Gemini Guided Learning for at most 2–3 tough policy concepts in a separate chat (Skills cannot run alongside Guided Learning)."
              : "কঠিন অর্থনৈতিক/সাংবিধানিক কনসেপ্টের জন্য আলাদা চ্যাটে সর্বোচ্চ ২–৩টি Guided Learning দেখুন।"}
          </div>
          <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
            <strong className="text-[#111111]">
              {isEn
                ? "3. Zero Daily AI Comics or Videos:"
                : "৩. প্রতিদিন AI কমিকস বা ভিডিও নয়:"}
            </strong>{" "}
            {isEn
              ? "Blocks seductive-detail memory drag (g = -0.33) & AI comic spelling errors; reserve optional visuals strictly for Friday."
              : "অকারণ AI ভিডিও/কমিকস স্মৃতি দুর্বল করে ও বানান ভুল বাড়ায়—শুধু শুক্রবারে ঐচ্ছিক রাখুন।"}
          </div>
          <div className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]">
            <strong className="text-[#111111]">
              {isEn
                ? "4. No On-Clock Bangla Audio or Double Quizzes:"
                : "৪. পড়ার সময়ে বাংলা অডিও বা ডাবল কুইজ নয়:"}
            </strong>{" "}
            {isEn
              ? "Keep Bangla audio strictly off-clock (commutes only) and use multi-week spaced recall instead of same-day double quizzes."
              : "বাংলা পডকাস্ট শুধু অবসর/যাতায়াতে শুনুন এবং একই দিনে ডাবল কুইজ দেবেন না।"}
          </div>
        </div>
      </section>

      {/* SECTION 01: What Is a "Thread" in Gemini & How to Use 2 Chats */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-[#E4E4DF]">
          <MessageSquarePlus className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            01 •{" "}
            {isEn
              ? 'What Is a "Thread" in Gemini? (Plain Guide + Why 2 Separate Chats)'
              : 'Gemini-তে "Thread" কী? (সহজ ব্যাখ্যা ও কেন প্রতিদিন ২টি আলাদা Chat খুলবেন)'}
          </h3>
        </div>

        {/* Plain Definition + Why 2 Chats */}
        <div className="p-3.5 bg-[#FFFDF0] border-2 border-[#111111] space-y-2 text-xs leading-relaxed">
          <div>
            <strong className="text-[#111111]">
              {isEn ? 'What is a "Thread"?' : '"Thread" বা থ্রেড মানে কী?'}
            </strong>{" "}
            {isEn ? (
              <>
                In <code className="font-mono font-bold">gemini.google.com</code>,
                one <strong>Thread simply means one Chat conversation</strong>{" "}
                (what you start when you click{" "}
                <strong>&ldquo;+ New Chat&rdquo;</strong> in the top-left
                sidebar).
              </>
            ) : (
              <>
                <code className="font-mono font-bold">gemini.google.com</code>-এ
                একটি <strong>Thread মানে হলো মাত্র একটি আলাদা Chat</strong>{" "}
                (বাম পাশের কোনায় <strong>&ldquo;+ New Chat&rdquo;</strong>{" "}
                চাপলে যে নতুন চ্যাট খোলে)।
              </>
            )}
          </div>
          <div className="text-[#52525B]">
            <strong className="text-[#B91C1C]">
              {isEn
                ? "Why use 2 separate Chats every day instead of 1?"
                : "একটি Chat-এ সব না করে প্রতিদিন ২টি আলাদা Chat কেন?"}
            </strong>{" "}
            {isEn
              ? "Your newspaper PDF is ~70 MB (~36,000 words). If you ask translation/writing questions inside the SAME chat where you uploaded the 70 MB PDF, Gemini re-reads all 70 MB every single reply — making it slow and burning your Gemini Pro daily quota fast. Keeping Thread 1 only for PDF triage and Thread 2 empty (zero PDF) keeps every reply instant!"
              : "আপনার পত্রিকার PDF প্রায় ৭০ MB (~৩৬,০০০ শব্দ)। যে Chat-এ ৭০ MB PDF আপলোড করেছেন, সেখানেই অনুবাদ ও রচনা লিখলে প্রতিবার উত্তর দেওয়ার সময় Gemini-কে পুরো ৭০ MB আবার পড়তে হয়—ফলে উত্তর ধীর হয় এবং আপনার Pro লিমিট দ্রুত শেষ হয়ে যায়। তাই Thread 1 শুধু PDF বাছাইয়ে এবং Thread 2 সম্পূর্ণ ফাঁকা (PDF ছাড়া) রাখলে প্র্যাকটিস সুপার ফাস্ট হবে!"}
          </div>
        </div>

        {/* 2 Clear Chat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs leading-relaxed">
          <div className="p-3.5 bg-[#ECFDF3]/55 border-2 border-[#16A34A] space-y-1.5">
            <div className="text-[10px] font-mono font-bold text-[#15803D]">
              CHAT 1 • 5 MIN ONLY
            </div>
            <div className="font-extrabold text-[#111111]">
              {isEn
                ? "Thread 1 = PDF Triage Chat"
                : "Thread 1 = শুধু PDF বাছাইয়ের Chat"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "1) Click '+ New Chat'. 2) Attach your 70 MB PDF once. 3) Paste '/bcs-news-triage' from Al-Muflih. 4) Copy reply -> 1-paste into Al-Muflih Block 1. 5) Close this chat and NEVER send another message inside it today."
                : "১) '+ New Chat' খুলুন। ২) ৭০ MB PDF আপলোড করুন। ৩) Al-Muflih থেকে '/bcs-news-triage' পেস্ট করুন। ৪) উত্তর কপি করে Block 1-এ পেস্ট করুন। ৫) এই Chat-টি বন্ধ করুন—আজ এখানে আর কোনো মেসেজ দেবেন না।"}
            </p>
          </div>

          <div className="p-3.5 bg-[#FBFBF8] border-2 border-[#111111] space-y-1.5">
            <div className="text-[10px] font-mono font-bold text-[#111111]">
              CHAT 2 • ZERO PDF ATTACHED
            </div>
            <div className="font-extrabold text-[#111111]">
              {isEn
                ? "Thread 2 = Daily Coaching Chat"
                : "Thread 2 = প্রতিদিন শেখার ও ফিডব্যাকের Chat"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "1) Click '+ New Chat' again (NO PDF!). 2) Use this clean chat for all 3 coaching steps: /bcs-sentence-builder (Min 36), photo of your handwritten translation + /bcs-translator-mentor (Min 54), and photo of your 15m draft + /bcs-writing-coach (Min 78)."
                : "১) আবার নতুন '+ New Chat' খুলুন (এখানে কোনো PDF দেবেন না!)। ২) এই একটি পরিষ্কার Chat-এই ৩টি কাজ করবেন: /bcs-sentence-builder, খাতার অনুবাদের ছবি + /bcs-translator-mentor, এবং ১৫ মি লেখার ছবি + /bcs-writing-coach।"}
            </p>
          </div>
        </div>

        {/* First-Time 5-Min Setup (Do Once) */}
        <div className="p-3.5 bg-[#ECFDF3]/40 border border-[#16A34A] text-xs space-y-1.5">
          <div className="font-mono font-extrabold uppercase text-[11px] text-[#15803D] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isEn
                ? "First-Time 5-Minute Setup (Save These 4 Skills Once)"
                : "প্রথম দিনের ৫ মিনিটের সেটআপ (৪টি স্কিল জীবনে মাত্র ১ বার সেভ করবেন)"}
            </span>
          </div>
          <p className="text-[#111111] leading-relaxed">
            {isEn ? (
              <>
                Open{" "}
                <code className="font-mono font-bold">gemini.google.com</code> →{" "}
                <strong>Customize → Skills → Create manually</strong>, then copy
                and save each of the 4 skills from{" "}
                <strong>Section 05</strong> below. After that, typing{" "}
                <code className="font-mono font-bold">/bcs-</code> in any
                Gemini chat shows your custom tutor commands automatically!
              </>
            ) : (
              <>
                <code className="font-mono font-bold">gemini.google.com</code>{" "}
                খুলে <strong>Customize → Skills → Create manually</strong>-তে
                যান, তারপর নিচের <strong>Section 05</strong> থেকে ৪টি স্কিল
                কপি করে সেভ করে রাখুন। এরপর যেকোনো নতুন Chat-এ{" "}
                <code className="font-mono font-bold">/bcs-</code> লিখলেই
                আপনার কাস্টম টিউটরগুলো চলে আসবে!
              </>
            )}
          </p>
        </div>
      </section>

      {/* SECTION 02: Visual Step-by-Step 2-Hour Flowchart (00:00 -> 02:00) */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
              02 •{" "}
              {isEn
                ? "Visual Step-by-Step 90-Minute Flowchart (Follow Top to Bottom)"
                : "ছবি/ফ্লোচার্ট আকারে ৯০ মিনিটের ৯টি সহজ ধাপ (উপর থেকে নিচে অনুসরণ করুন)"}
            </h3>
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-[#111111] text-[#FACC15]">
            TOTAL: 90 MIN (3 × 30M)
          </span>
        </div>

        <div className="space-y-4">
          {DAILY_FLOW_BLOCKS.map((block, bIdx) => (
            <div
              key={block.durationEn}
              className="border-2 border-[#111111] bg-[#FBFBF8] overflow-hidden"
            >
              <div
                className={`${block.headerBg} px-4 py-2 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-extrabold`}
              >
                <span>
                  {isEn ? block.blockTitleEn : block.blockTitleBn}
                </span>
                <span className="px-2 py-0.5 bg-white text-[#111111] text-[10px]">
                  {block.durationEn}
                </span>
              </div>

              <div className="p-3.5 sm:p-4 space-y-1.5">
                {block.steps.map((step, sIdx) => {
                  const isLastStepOverall =
                    bIdx === DAILY_FLOW_BLOCKS.length - 1 &&
                    sIdx === block.steps.length - 1;
                  return (
                    <div key={step.num}>
                      <div className="p-3 bg-white border border-[#111111] flex flex-col sm:flex-row sm:items-start gap-3">
                        <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 shrink-0 sm:w-32">
                          <span className="px-2 py-0.5 bg-[#16A34A] text-white font-mono font-extrabold text-xs">
                            STEP {step.num}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-[#111111]">
                            {step.time}
                          </span>
                        </div>

                        <div className="flex-1 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-[#111111] text-sm">
                              {isEn ? step.titleEn : step.titleBn}
                            </span>
                            <span className="px-2 py-0.5 bg-[#FFFDF0] border border-[#111111] text-[10px] font-mono font-bold text-[#111111]">
                              {step.tool}
                            </span>
                          </div>
                          <p className="text-[#52525B] leading-relaxed">
                            {isEn ? step.descEn : step.descBn}
                          </p>
                        </div>
                      </div>

                      {!isLastStepOverall &&
                        sIdx < block.steps.length - 1 && (
                          <div className="flex justify-center py-0.5">
                            <ArrowDown className="w-4 h-4 text-[#16A34A]" />
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 03: Physical 10-Tab Thematic Binder Khata */}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-[11px]">
          {THEMATIC_TABS.map((t) => (
            <div
              key={t.id}
              className="px-2.5 py-2 bg-[#FBFBF8] border border-[#E4E4DF]"
            >
              <div className="font-mono font-bold text-[#111111]">
                {t.shortEn}
              </div>
              <div className="text-[#52525B] mt-0.5">
                {isEn ? t.labelEn : t.labelBn}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 04: 10-Month 4-Phase Roadmap */}
      <section className="card-crisp bg-white p-5 space-y-3 overflow-x-auto">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            04 •{" "}
            {isEn
              ? "10-Month Escalating Writing, Translation & GK Timing Phases (Days 1–300)"
              : "১০ মাসের ধাপে ধাপে লেখা, অনুবাদ ও GK পরিকল্পনা (দিন ১–৩০০)"}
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
