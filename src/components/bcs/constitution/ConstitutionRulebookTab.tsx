"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Flame,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CONSTITUTION_NEON_SKILLS } from "@/lib/bcs/constitution-prompts";
import type { ConstitutionDailyLogDTO } from "@/lib/bcs/constitution-types";

interface ConstitutionRulebookTabProps {
  dailyLog: ConstitutionDailyLogDTO;
  onJumpToCockpit: () => void;
}

const WEEK_DAY_BY_DAY = [
  {
    day: "Day 1 • রবি (Sun)",
    mode: "D1–5 Build 45m",
    unit: "Unit 001 (5th–7th Sched.)",
    bn: "প্রথম দিন FSRS কার্ড ০ থাকবে! ভয় না পেয়ে সরাসরি Block 02-তে গিয়ে Unit 001 পড়ুন + আনলক বাটন চাপুন → সাথে সাথে ৬টি কার্ড আনলক হবে → Block 03-এ ৫টি MCQ দিন।",
    en: "Day 1 starts with 0 cards. Jump straight to Block 02 -> read Unit 001 -> click Unlock -> review your first 6 cards + Block 03 (5 MCQs).",
  },
  {
    day: "Day 2 • সোম (Mon)",
    mode: "D1–5 Build 45m",
    unit: "Unit 002 (Preamble + Art. 153)",
    bn: "Min 00–15-এ গতকালের ৬টি কার্ড রিভিউ + নতুন ৬টি; Min 15–33-এ Unit 002 পড়া ও আনলক; Min 33–45-এ Trap + Why + ৫টি MCQ।",
    en: "00–15m FSRS review + new cards -> 15–33m decode Unit 002 & unlock -> 33–45m Why? + 5 MCQs.",
  },
  {
    day: "Day 3 • মঙ্গল (Tue)",
    mode: "D1–5 Build 45m",
    unit: "Unit 003 (Part I: Arts. 1–5)",
    bn: "একইভাবে ৪৫ মি রুটিন। বাংলা পাঠে সবুজ দাগযুক্ত সাধু শব্দে ক্লিক করে 'হইবে / থাকিবে / সত্ত্বেও' শিখে নিন।",
    en: "Same 45m loop. Click underlined Shadhu terms in Bangla text to master recurring statutory verbs quickly.",
  },
  {
    day: "Day 4 • বুধ (Wed)",
    mode: "D1–5 Build 45m",
    unit: "Unit 004 (Arts. 6–7B Void)",
    bn: "Unit 004 পড়ার সময় লাল Red-Pen বক্স দেখুন (জুলাই ২০২৬ রায়ে ৭ক/৭খ বাতিল হয়েছে)।",
    en: "Decode Unit 004 and notice the crimson Red-Pen box marking Arts. 7A/7B VOID (9 Jul 2026).",
  },
  {
    day: "Day 5 • বৃহঃ (Thu)",
    mode: "D1–5 Build 45m",
    unit: "Unit 005 (Art. 152 Definitions)",
    bn: "সপ্তাহের ৫ম ও শেষ নতুন ইউনিট। আজ শেষে আপনার ~৩০টি কার্ড আনলক হবে।",
    en: "5th regular unit of the week. By tonight you have ~30 unlocked FSRS-6 cards in rotation.",
  },
  {
    day: "Day 6 • শুক্র (Fri)",
    mode: "Day 6 Matrix + Written",
    unit: "নতুন কার্ড ০ (0 New)",
    bn: "Min 00–12 ডিউ রিভিশন → Min 12–22 Matrices ট্যাবে Blank-Cell Mode অন করে না দেখে ছক বলা → Min 22–45 খাতায় লিখে ছবি তুলে Gemini Neon Pro-তে <code>/bcs-const-written-auditor</code> দিয়ে চেক করিয়ে ওখানে পেস্ট করলেই ৫ স্লাইডার নিজে ভরে যাবে!",
    en: "00–12m due FSRS (0 new) -> 12–22m blank-cell matrix -> 22–45m write on paper, upload photo to Gemini Neon Pro with /bcs-const-written-auditor, and paste back to auto-fill all 5 sliders!",
  },
  {
    day: "Day 7 • শনি (Sat)",
    mode: "Day 7 Leech + 15-MCQ",
    unit: "নতুন কার্ড ০ (0 New)",
    bn: "Min 00–15 ডিউ রিভিশন → Min 15–30 যে কার্ড ৩+ বার ভুল হয়েছে সেটিতে সহজ মনে রাখার সূত্র লেখা → Min 30–45 ১৫টি MCQ পরীক্ষা (-০.৫০)।",
    en: "00–15m due FSRS (0 new) -> 15–30m repair 3-lapse leeches -> 30–45m timed 15-MCQ (-0.50) mini-test.",
  },
] as const;

export function ConstitutionRulebookTab({
  dailyLog,
  onJumpToCockpit,
}: ConstitutionRulebookTabProps) {
  const [guideLang, setGuideLang] = useState<"both" | "bn" | "en">("both");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const showEn = guideLang === "both" || guideLang === "en";
  const showBn = guideLang === "both" || guideLang === "bn";

  async function copySkill(id: string, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Language Toggle */}
      <section className="card-featured p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="badge-emerald">
              START-TO-END BEGINNER RULEBOOK (দিনে ৪৫ মিনিট • ০ থেকে ১০০)
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#111111] mt-2 font-bangla">
              {showBn && "ভয় পাবেন না! ১০ মাসে সংবিধান জয়ের সহজ ধাপে ধাপে গাইড"}
              {guideLang === "both" && " • "}
              {showEn && "Zero-Knowledge 10-Month Survival Manual (45m/Day)"}
            </h2>
            <p className="text-xs text-[#52525B] mt-1 font-bangla">
              প্রথম দিন থেকে প্রতিদিন ঠিক কত মিনিটে কী করবেন এবং কীভাবে সপ্তাহের ৭ দিন (৫+১+১) চালাবেন—তা নিচে সহজ বাংলা ও ইংরেজিতে দেওয়া হলো।
            </p>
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
              className="btn-primary text-xs px-3.5 py-2"
            >
              <span>
                ককপিটে ফিরুন (Unit #{dailyLog.activeUnitNumber})
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 5 Golden Survival Rules */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
          {[
            {
              num: "01",
              en: "Decode Before Cards: Read + 2-Col Fold unlocks your 6 FSRS-6 cards.",
              bn: "আগে বুঝুন, পরে মুখস্থ: Block 02-এ পড়ে Unlock চাপলেই কার্ড আসবে।",
            },
            {
              num: "02",
              en: "Only 1 Unit/Day: Never rush. Stay on 'D1–5 Build 45m' for Months 1–6.",
              bn: "দিনে মাত্র ১ ইউনিট: তাড়াহুড়ো করবেন না; প্রথম ৬ মাস শুধু Build মোড!",
            },
            {
              num: "03",
              en: "Bangla + EN + Art. 153(3): Bangla authentic text prevails in conflicts.",
              bn: "বাংলা ও ইংরেজি একসাথে: ১৫৩(৩) মতে বিরোধে বাংলা পাঠ প্রাধান্য পায়।",
            },
            {
              num: "04",
              en: "Red-Pen Living Law: Mark 7A/7B/44(2) void, 58B–E & 142(1A) restored.",
              bn: "জীবন্ত আইন: ৭ক/৭খ/৪৪(২) বাতিল; ৫৮খ-ঙ ও ১৪২(১ক) পুনর্বহাল মনে রাখুন।",
            },
            {
              num: "05",
              en: "12m Survival Floor: On hard days clear due FSRS + 1 oral recite (0 new).",
              bn: "১২মি জরুরি ফ্লোর: ব্যস্ত দিনে শুধু ডিউ রিভিশন করলেই স্ট্রিক থাকবে।",
            },
          ].map((rule) => (
            <div
              key={rule.num}
              className="p-3 bg-[#FBFBF8] border-2 border-[#111111] space-y-1"
            >
              <span className="font-mono text-xs font-bold text-[#16A34A]">
                RULE {rule.num}
              </span>
              {showBn && (
                <p className="text-xs text-[#111111] font-bangla font-semibold leading-snug">
                  {rule.bn}
                </p>
              )}
              {showEn && (
                <p className="text-[11px] text-[#52525B] leading-snug">
                  {rule.en}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Automatic Daily Engine: Flowchart & Worked Real Example */}
      <section className="card-crisp p-5 bg-white border-2 border-[#111111] space-y-5">
        <div className="space-y-1">
          <span className="badge-emerald">
            100% AUTO-PILOT • প্রতিদিন কি নিজে থেকেই পরের অংশ আসবে?
          </span>
          <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111111] font-bangla">
            {showBn &&
              "হ্যাঁ! প্রতিদিন ভোর ৪:০০ AM-এ পরের ইউনিট, লেখা এবং FSRS-6 রিভিশন আপনাআপনি সাজানো থাকবে"}
            {guideLang === "both" && " • "}
            {showEn &&
              "Yes! Every Part Advances Automatically — Read, Write & FSRS-6 Flowchart"}
          </h3>
          <p className="text-xs text-[#52525B] font-bangla">
            {showBn &&
              "আপনাকে কোন অনুচ্ছেদ বা কোন দিন কী পড়বেন তা খুঁজতে হবে না। অ্যাপ প্রতিদিন আপনার না-পড়া পরবর্তী ইউনিট (Unit 001 → 150) নিজেই খুলে দেবে, এবং আপনি আজ পর্যন্ত যেসব কার্ড পড়েছেন শুধু সেগুলো থেকেই FSRS-6 রিভিশন আনবে।"}
            {guideLang === "both" && " "}
            {showEn &&
              "Never guess what to study next: every study day (4 AM Asia/Dhaka cutoff), the engine auto-loads your next unread Unit (001→150), picks today's weekly mode (Sun–Thu Build, Fri Written, Sat Audit), and queues only unlocked due cards."}
          </p>
        </div>

        {/* Visual 4-Box Auto-Pilot Flowchart */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs font-bangla">
          {[
            {
              step: "FLOW 1 • ভোর ৪:০০ AM (Auto)",
              title: "দিন ও পরবর্তী ইউনিট নির্বাচন",
              bg: "bg-[#F0FDF4] border-[#16A34A]",
              bn: "অ্যাপ দেখে আজ কী বার (রবি–বৃহঃ Build / শুক্র Written / শনি Audit) এবং স্বয়ংক্রিয়ভাবে আপনার পরবর্তী না-পড়া ইউনিট (Unit 001 → 150) খুলে দেয়। কোনো দিন বাদ পড়লে পরের ইউনিট হারায় না—সেখানেই অপেক্ষা করে!",
              en: "Checks day of week & auto-loads your lowest unread Unit (never skips if you miss a day or take 12m MVD!).",
            },
            {
              step: "FLOW 2 • Block 01 (FSRS-6)",
              title: "আগের পড়া কার্ড অটো রিভিশন",
              bg: "bg-[#EFF6FF] border-[#2563EB]",
              bn: "আপনি কেবল যেসব ইউনিট Unlock করেছেন, FSRS-6 শুধু সেখান থেকে ৯০% স্মৃতি ধরে রাখার ঠিক আগে কার্ডগুলো সামনে আনে (ভাল পারলে ১→৪→১১→২৮ দিন পর; ভুলে গেলে ১ মি পরে)।",
              en: "Queues only DUE unlocked cards at 90% target retention (Good jumps 1d→4d→11d→28d; Again repeats in 1m).",
            },
            {
              step: "FLOW 3 • Block 02 (Read + Unlock)",
              title: "বাংলা+ইংরেজি পড়া, ভাঁজ ও খাতা",
              bg: "bg-[#FFFDF0] border-[#D97706]",
              bn: "আজকের ১টি ইউনিট পড়ুন → Fold বাটনে না দেখে বলুন → খাতায় ১ লাইন লিখুন → সবুজ Unlock চাপলেই সাথে সাথে ওই ইউনিটের ~৬টি নতুন কার্ড FSRS-6-এ যুক্ত হবে!",
              en: "Read today's Unit -> Fold Recall -> write 1 line in Khata -> click Unlock (~6 atomic cards enter FSRS-6).",
            },
            {
              step: "FLOW 4 • Block 03 (Write + MCQ)",
              title: "'কেন?' লেখা, MCQ ও আগামীকাল!",
              bg: "bg-[#FAF5FF] border-[#9333EA]",
              bn: "১ বাক্যে লিখুন 'কেন এই অনুচ্ছেদ তৈরি হয়েছে?' + আজকের ইউনিট ও আগের পড়া পাঠ থেকে ৫টি MCQ (সন্দেহ হলে Skip ০.০০)। ব্যস! আগামীকাল ভোর ৪টায় পরের ইউনিট নিজেই চলে আসবে।",
              en: "Write 1-sentence 'Why?' + 5 MCQs scoped 100% to today's & previously studied units. Tomorrow, the next Unit loads automatically!",
            },
          ].map((box, idx) => (
            <div
              key={box.step}
              className={`p-3.5 border-2 space-y-1.5 relative ${box.bg}`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-extrabold text-[#111111]">
                <span>{box.step}</span>
                {idx < 3 && (
                  <span className="text-[#16A34A] font-bold">→ NEXT</span>
                )}
              </div>
              <h4 className="font-bold text-sm text-[#111111]">{box.title}</h4>
              {showBn && <p className="text-[#111111] leading-snug">{box.bn}</p>}
              {showEn && <p className="text-[11px] text-[#52525B]">{box.en}</p>}
            </div>
          ))}
        </div>

        {/* Concrete Worked Example: Day 1 to Day 7 to Month 10 */}
        <div className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-serif text-base font-bold text-[#111111] font-bangla">
              বাস্তব উদাহরণ: Day 1 থেকে Month 10 আপনার স্ক্রিনে ঠিক কী ঘটবে (Worked Example)
            </h4>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-[#111111] text-[#FACC15]">
              EXAMPLE WALKTHROUGH
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-bangla">
            <div className="p-3 bg-white border border-[#111111] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#15803D]">
                DAY 1 • রবিবার (Unit 001 Auto)
              </span>
              <p className="font-bold text-[#111111]">
                ৫ম–৭ম তফসিল (৭ মার্চ, ২৬ মার্চ, ১০ এপ্রিল ১৯৭১)
              </p>
              {showBn && (
                <p className="text-[#27272A]">
                  সকালে খুলে দেখবেন <strong>Block 01 = ০ কার্ড</strong>। সরাসরি Block 02-এ Unit 001 পড়বেন, খাতায় লিখবেন <em>&ldquo;৭ম তফসিল = ১০ এপ্রিল ১৯৭১ প্রথম অন্তর্বর্তী সংবিধান&rdquo;</em> → <strong>Unlock</strong> চাপলেই ৬টি কার্ড আসবে → Block 01-এ সেগুলো রিভিউ করবেন (৫টি Good = ২–৪ দিন পর আসবে; ১টি Again = ১ মি পর আবার জিজ্ঞেস করবে) → Block 03-এ ৫ MCQ দিয়ে ৪৫ মি শেষ!
                </p>
              )}
              {showEn && (
                <p className="text-[11px] text-[#52525B]">
                  0 cards in Block 01 → read Unit 001 in Block 02 → write 1 Khata line → Unlock 6 cards → review them in Block 01 → finish Block 03 (5 MCQs).
                </p>
              )}
            </div>

            <div className="p-3 bg-white border border-[#111111] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8]">
                DAY 2 • সোমবার (Unit 002 Auto)
              </span>
              <p className="font-bold text-[#111111]">
                প্রস্তাবনা (Preamble) ও ১৫৩ অনুচ্ছেদ
              </p>
              {showBn && (
                <p className="text-[#27272A]">
                  আজ কিছু বাছাই করতে হবে না—আপনাআপনি <strong>Block 01-এ গতকালের ডিউ কার্ড</strong> আসবে + <strong>Block 02-এ Unit 002</strong> লোড হয়ে থাকবে! আগের কার্ড <code>Good</code> দিলে সেগুলো ৪–৬ দিন পরের জন্য চলে যাবে, তারপর Unit 002 পড়ে <strong>Unlock</strong> চাপুন + Block 03-এ &ldquo;প্রস্তাবনা কেন মৌলিক কাঠামো?&rdquo; ১ বাক্যে লিখুন।
                </p>
              )}
              {showEn && (
                <p className="text-[11px] text-[#52525B]">
                  No manual selection needed: Block 01 serves yesterday&apos;s due Unit 001 cards (Good pushes them 4d+ out), Block 02 auto-loads Unit 002, Block 03 drills &ldquo;Why?&rdquo; + 5 MCQs.
                </p>
              )}
            </div>

            <div className="p-3 bg-white border border-[#111111] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#B45309]">
                DAY 3–5 → DAY 6 (শুক্র) &amp; DAY 7 (শনি)
              </span>
              <p className="font-bold text-[#111111]">
                Unit 003–005 পড়া → শুক্র লেখা → শনি পরীক্ষা
              </p>
              {showBn && (
                <p className="text-[#27272A]">
                  বুধ-বৃহঃ Unit 003 (অনু. ১–৫), Unit 004 (৬–৭খ বাতিল), Unit 005 (১৫২ ব্যাখ্যা) শেষ হয়ে মোট ~৩০ কার্ড জমবে। <strong>শুক্রবার</strong> অ্যাপ নিজে থেকেই <code>Day 6 Written</code> খুলবে (নতুন কার্ড ০; ১টি ছক ও ছোট লিখিত উত্তর + ৫ স্লাইডার)। <strong>শনিবার</strong> নিজেই খুলবে <code>Day 7 Audit</code> (ভুল কার্ড মেরামত + ১৫-MCQ)।
                </p>
              )}
              {showEn && (
                <p className="text-[11px] text-[#52525B]">
                  Units 003–005 build ~30 cards by Thursday. Friday auto-opens Day 6 (Matrix + Written, 0 new); Saturday auto-opens Day 7 (Leech Repair + 15-MCQ).
                </p>
              )}
            </div>

            <div className="p-3 bg-[#ECFDF3] border border-[#16A34A] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#15803D]">
                ১০ মাসে ১১টি ভাগ যেভাবে অটো শেষ হবে
              </span>
              <p className="font-bold text-[#111111]">
                Units 001 → 150 → Production Mode
              </p>
              {showBn && (
                <p className="text-[#111111]">
                  • <strong>মাস ১–২ (Units 1–40):</strong> ১ম–৩য় ভাগ + ১০২ রিট<br />
                  • <strong>মাস ৩–৫ (Units 41–105):</strong> নির্বাহী, সংসদ, বাজেট, বিচার ও ৫৮খ-ঙ/৯৬/১১৬<br />
                  • <strong>মাস ৬–৭ (Units 106–150):</strong> EC, CAG, PSC, জরুরি, ১৪২, ৭ তফসিল, ১৭ সংশোধনী, ১৮ মামলা<br />
                  • <strong>মাস ৮–১০:</strong> নতুন কার্ড বন্ধ; FSRS ৪–৭ মিনিটে নামবে, বাকি ৩৮ মি ২৩ মি রচনা + ভাইভা!
                </p>
              )}
              {showEn && (
                <p className="text-[11px] text-[#15803D]">
                  M1–2 Units 1–40 (Parts I–III + Writs) → M3–5 Units 41–105 (Exec/Legis/Judiciary) → M6–7 Units 106–150 (Bodies/Amend/Cases) → M8–10 Auto Production Mode (23m essays + Viva)!
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Minute-by-Minute Timeline (Min 00 to Min 45 Start to End) */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2 font-bangla">
          <Clock className="w-5 h-5 text-[#16A34A]" />
          <span>
            ঘড়ি ধরে ০ থেকে ৪৫ মিনিটের ফ্লোচার্ট (Minute 00 → Minute 45 Start-to-End Flow)
          </span>
        </h3>

        <div className="p-3.5 bg-[#FFFDF0] border-2 border-[#D97706] text-xs font-bangla space-y-1">
          <p className="font-extrabold text-[#92400E]">
            ★ প্রথম দিন (Day 1) বিশেষ নিয়ম: প্রথম দিন আপনার Block 01-এ কার্ড থাকবে না (0 Cards)! তাই Day 1 শুরু করবেন নিচে Step 2 (Min 00–18) থেকে → তারপর কার্ড আনলক হলে Step 1-এ এসে ঐ ৬টি কার্ড রিভিউ করবেন → শেষে Step 3 (MCQ)!
          </p>
          {showEn && (
            <p className="text-[#78350F]">
              Day 1 Tip: Since 0 cards are unlocked yet, start at Block 02 (Unit 001) → click Complete Unit &amp; Unlock → review those first 6 cards in Block 01 → finish with Block 03!
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-bangla">
          {[
            {
              time: "Min 00 – 15 (১৫ মি)",
              title: "Block 01: FSRS-6 ফ্ল্যাশকার্ড",
              bg: "bg-[#ECFDF3] border-[#16A34A]",
              bn: "মনে মনে উত্তর ভাবুন → 'Show Answer' চাপুন → ১ (ভুল) থেকে ৪ (সহজ) বাটনে সৎভাবে ক্লিক করুন। দিনে সর্বোচ্চ ৬টি নতুন কার্ড আসবে।",
              en: "Recall answer mentally -> reveal -> grade 1 (Again) to 4 (Easy). Max 6 new cards/day.",
            },
            {
              time: "Min 15 – 25 (১০ মি)",
              title: "Block 02 (ক): সহজ সারমর্ম ও মূল পাঠ",
              bg: "bg-[#EFF6FF] border-[#2563EB]",
              bn: "প্রথমে হলুদ/সবুজ সহজ সারমর্ম পড়ুন → তারপর বাম দিকে বাংলা ও ডান দিকে ইংরেজি পড়ুন। সবুজ ডটেড শব্দে ক্লিক করলে অর্থ দেখাবে।",
              en: "Read plain summary first -> compare left Bangla & right English -> tap dotted green Shadhu words.",
            },
            {
              time: "Min 25 – 33 (৮ মি)",
              title: "Block 02 (খ): ভাঁজ পরীক্ষা ও Unlock",
              bg: "bg-[#EFF6FF] border-[#2563EB]",
              bn: "'Fold English' বা 'Fold বাংলা' বাটনে চেপে না দেখে বলার চেষ্টা করুন → খাতায় ১ লাইন লিখে সবুজ 'Complete Unit & Unlock' বাটন চাপুন!",
              en: "Click 'Fold EN' / 'Fold BN' to test recall -> write 1 line in notebook -> click 'Complete Unit & Unlock'.",
            },
            {
              time: "Min 33 – 45 (১২ মি)",
              title: "Block 03: ফাঁদ + কেন? + ৫ MCQ",
              bg: "bg-[#FFFBEB] border-[#D97706]",
              bn: "লাল ফাঁদ বক্স পড়ুন (৩ মি) → 'কেন?' প্রশ্নে ১ বাক্য লিখুন (৩ মি) → ৫টি MCQ দিন (৬ মি; নিশ্চিত না হলে Skip 0.00 চাপুন!)।",
              en: "Read Red Trap (3m) -> write 1-sentence 'Why?' (3m) -> take 5 MCQs (use Skip on <50% guesses!).",
            },
          ].map((slot) => (
            <div key={slot.time} className={`p-3.5 border-2 space-y-1.5 ${slot.bg}`}>
              <span className="font-mono text-[10px] font-extrabold text-[#111111]">
                {slot.time}
              </span>
              <h4 className="font-bold text-sm text-[#111111]">{slot.title}</h4>
              {showBn && <p className="text-[#111111] leading-snug">{slot.bn}</p>}
              {showEn && <p className="text-[11px] text-[#52525B]">{slot.en}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Complete Day 1 to Day 7 Weekly Walkthrough */}
      <section className="card-crisp p-5 bg-[#FBFBF8] space-y-3">
        <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2 font-bangla">
          <CalendarDays className="w-5 h-5 text-[#16A34A]" />
          <span>
            দিনভিত্তিক পূর্ণ সপ্তাহের রুটিন (Day 1 থেকে Day 7 • ৫ + ১ + ১ চক্র)
          </span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs font-bangla">
          {WEEK_DAY_BY_DAY.map((d) => (
            <div key={d.day} className="p-3.5 bg-white border-2 border-[#111111] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#111111]">{d.day}</span>
                <span className="font-mono text-[10px] px-2 py-0.5 bg-[#111111] text-[#4ADE80]">
                  {d.mode}
                </span>
              </div>
              <p className="font-mono text-[11px] font-bold text-[#15803D]">
                {d.unit}
              </p>
              {showBn && <p className="text-[#111111] leading-snug">{d.bn}</p>}
              {showEn && <p className="text-[11px] text-[#52525B]">{d.en}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Flowchart 2: Build vs Production vs Emergency */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2 font-bangla">
          <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
          <span>
            কখন কোন মোড ব্যবহার করবেন? (Build Mode M1–6 → Production Mode M7–10)
          </span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 font-bangla text-xs">
          <div className="border-2 border-[#111111] p-4 bg-[#ECFDF3] space-y-2">
            <span className="badge-emerald">BUILD MODE • মাস ১–৬ (Units 1–150)</span>
            <p className="text-[#111111]">
              <strong>কার জন্য:</strong> প্রথম ৬ মাস (বা ১৫০ ইউনিট শেষ হওয়া পর্যন্ত) প্রতিদিন <code>D1–5 Build 45m</code> ব্যবহার করবেন।
            </p>
            {showEn && (
              <p className="text-[11px] text-[#52525B]">
                15m FSRS (+6 new) + 18m Split Decode + 12m Trap &amp; 5 MCQs.
              </p>
            )}
          </div>

          <div className="border-2 border-[#111111] p-4 bg-[#EFF6FF] space-y-2">
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#1D4ED8] text-white">
              PRODUCTION MODE • মাস ৭–১০
            </span>
            <p className="text-[#111111]">
              <strong>কার জন্য:</strong> ১৫০ ইউনিট পড়া শেষ হলে নতুন কার্ড বন্ধ হয়ে রিভিশন ৫ মিনিটে নেমে আসবে—বাকি সময় ২৩ মি লিখিত রচনা + স্লাইডারে নম্বর দেওয়া!
            </p>
            {showEn && (
              <p className="text-[11px] text-[#52525B]">
                6m FSRS (0 new) + 23m Timed IRAC-BD Essay + 16m 20-Point Self-Rubric.
              </p>
            )}
          </div>

          <div className="border-2 border-[#111111] p-4 bg-[#FFFBEB] space-y-2">
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#D97706] text-white">
              জরুরি মোড • 12m MVD &amp; Prelim Sprint
            </span>
            <p className="text-[#111111]">
              <strong>১২মি ফ্লোর:</strong> অসুস্থতা বা ব্যস্ত দিনে শুধু ১০মি ডিউ রিভিশন!{" "}
              <strong>প্রিলি স্প্রিন্ট:</strong> প্রিলি সার্কুলার এলে ৪ সপ্তাহ লিখিত থামিয়ে দ্রুত MCQ অনুশীলন।
            </p>
            {showEn && (
              <p className="text-[11px] text-[#52525B]">
                Use 12m Survival Floor to keep streaks alive without burnout.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* -0.50 EV & 3-Layer Formula */}
      <section className="card-crisp p-5 bg-white space-y-3">
        <h3 className="font-serif text-base font-bold text-[#111111] flex items-center gap-2 font-bangla">
          <Flame className="w-4 h-4 text-[#D97706]" />
          <span>
            প্রিলি -0.50 নেগেটিভ মার্কিং কৌশল ও ৩-স্তর লিখিত সূত্র
          </span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-bangla">
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626] text-[#7F1D1D]">
            <strong>-0.50 Skip নিয়ম:</strong> ০ অপশন বাদ = EV <code>-0.125</code> (SKIP!) • ১ অপশন বাদ = EV <code>0.00</code> (SKIP!) •{" "}
            <strong>২ অপশন বাদ (৫০/৫০) = EV +0.25 (উত্তর দিন!)</strong>
          </div>
          <div className="p-3 bg-[#EFF6FF] border border-[#2563EB] text-[#1E3A8A]">
            <strong>৩-স্তর লিখিত/ভাইভা সূত্র:</strong> (১) ১৯৭২ মূল পাঠ → (২) ২০২৪–২৬ রায় (৭ক/৭খ ও ৪৪(২) বাতিল, ১৪২(১ক) গণভোট ও ৫৮খ-ঙ পুনর্বহাল, ১১৬ স্থগিত) → (৩) ১২ জানু ২০২৭ শুনানি ও ১৮তম সংশোধনী।
          </div>
          <div className="p-3 bg-[#FFFBEB] border border-[#D97706] text-[#78350F]">
            <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
            <strong>৩-ল্যাপস Leech নিয়ম:</strong> কোনো কার্ড ৩ বার ভুল হলে অকার্যকর হয় না—শনিবার দিন ৭-এ গিয়ে সহজ মনে রাখার সূত্র লিখে ঠিক করবেন।
          </div>
        </div>
      </section>

      {/* 3 Copyable AI Mentor Skills */}
      <section className="card-crisp p-5 bg-[#FBFBF8] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#16A34A]" />
            <span>
              3 Optional AI Mentor Skill Prompts (Copy-Paste in Gemini When Needed)
            </span>
          </h3>
          <span className="badge-black">1-CLICK COPY</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {CONSTITUTION_NEON_SKILLS.map((skill) => (
            <div
              key={skill.id}
              className="p-4 bg-white border-2 border-[#111111] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono font-bold text-[#15803D]">
                  {skill.command}
                </span>
                <h4 className="font-serif text-sm font-bold text-[#111111]">
                  {skill.title}
                </h4>
                <p className="text-xs text-[#52525B]">{skill.purpose}</p>
              </div>
              <button
                type="button"
                onClick={() => void copySkill(skill.id, skill.skillMarkdown)}
                className="btn-outline-ink text-xs py-1.5 px-3 justify-center"
              >
                {copiedId === skill.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span>Copied Skill Markdown!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Full Skill Prompt</span>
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
