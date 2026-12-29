"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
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

export function ConstitutionRulebookTab({
  dailyLog,
  onJumpToCockpit,
}: ConstitutionRulebookTabProps) {
  const [guideLang, setGuideLang] = useState<"en" | "bn">("en");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const en = guideLang === "en";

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
              MINUTE-BY-MINUTE SURVIVAL MANUAL & FLOWCHARTS
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#111111] mt-2">
              {en
                ? "Zero-Knowledge 10-Month Constitution Playbook (45m/Day)"
                : "শূন্য জ্ঞান থেকে ১০ মাসে সংবিধান জয়ের পূর্ণাঙ্গ রুলবুক (দৈনিক ৪৫ মিনিট)"}
            </h2>
            <p className="text-xs text-[#52525B] mt-1 font-bangla">
              {en
                ? "Follow one step at a time. Never memorize an Article before decoding it bilingually."
                : "ধাপে ধাপে অনুসরণ করুন। বাংলা ও ইংরেজি অর্থ না বুঝে কখনোই মুখস্থ শুরু করবেন না।"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex border-2 border-[#111111] bg-white">
              <button
                type="button"
                onClick={() => setGuideLang("en")}
                className={`px-3 py-1.5 text-xs font-mono font-bold cursor-pointer ${
                  en ? "bg-[#111111] text-white" : "text-[#111111]"
                }`}
              >
                Simple EN
              </button>
              <button
                type="button"
                onClick={() => setGuideLang("bn")}
                className={`px-3 py-1.5 text-xs font-bangla font-bold cursor-pointer ${
                  !en ? "bg-[#111111] text-white" : "text-[#111111]"
                }`}
              >
                সহজ বাংলা
              </button>
            </div>
            <button
              type="button"
              onClick={onJumpToCockpit}
              className="btn-primary text-xs px-3.5 py-2"
            >
              <span>
                {en
                  ? `Back to Unit #${dailyLog.activeUnitNumber}`
                  : `ইউনিট #${dailyLog.activeUnitNumber}-এ ফিরুন`}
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
              bn: "বোঝার পর কার্ড: আগে পাঠ ও ভাঁজ পরীক্ষা, তারপর ৬টি কার্ড আনলক।",
            },
            {
              num: "02",
              en: "Functional Clusters First: Tier A exact clauses before Tier B/C.",
              bn: "ক্রমানুসারে নয়, গুরুত্ব অনুসারে: আগে Tier A অনুচ্ছেদ।",
            },
            {
              num: "03",
              en: "Dual Coding + Art. 153(3): Bangla authentic text prevails in conflicts.",
              bn: "দ্বিভাষিক যুগলবন্দী + ১৫৩(৩): বাংলা ও ইংরেজি পাঠে বাংলা প্রাধান্য পায়।",
            },
            {
              num: "04",
              en: "Red-Pen Living Law: Always distinguish 1972 vs 2024–2026 SC rulings vs 2027.",
              bn: "জীবন্ত আইন সতর্কতা: ১৯৭২ পাঠ, ২০২৪–২৬ রায় ও ২০২৭ সংস্কার আলাদা রাখুন।",
            },
            {
              num: "05",
              en: "12m Survival Floor: On hard days clear due FSRS + 1 oral recite (0 new).",
              bn: "১২ মি জরুরি ফ্লোর: ব্যস্ত দিনে শুধু ডিউ রিভিউ ও ১টি অনুচ্ছেদ পাঠ।",
            },
          ].map((rule) => (
            <div
              key={rule.num}
              className="p-3 bg-[#FBFBF8] border-2 border-[#111111] space-y-1"
            >
              <span className="font-mono text-xs font-bold text-[#16A34A]">
                RULE {rule.num}
              </span>
              <p className="text-xs text-[#111111] font-bangla leading-snug">
                {en ? rule.en : rule.bn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Flowchart 1: Minute-by-Minute Daily 45m Execution (Build vs Production vs Emergency) */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#16A34A]" />
          <span>
            {en
              ? "Flowchart 1: Two-Stage Daily 45-Minute Clock (Build Mode M1–6 -> Production Mode M7–10)"
              : "ফ্লোচার্ট ১: দৈনিক ৪৫ মিনিটের ২ ধাপের ঘড়ি (বিল্ড মোড M1–6 -> প্রোডাকশন মোড M7–10)"}
          </span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Build Mode */}
          <div className="border-2 border-[#111111] p-4 bg-[#ECFDF3] space-y-2">
            <span className="badge-emerald">BUILD MODE • M1–M6 (15 + 18 + 12)</span>
            <ol className="space-y-2 text-xs text-[#111111] font-bangla mt-2">
              <li>
                <strong>Min 00–15 (15m):</strong>{" "}
                {en
                  ? "Native FSRS-6 Queue (DR 0.90, max 6 new unlocked cards/day, 1 per Article)."
                  : "FSRS-6 রিভিশন (DR 0.90, দিনে সর্বোচ্চ ৬টি নতুন আনলক কার্ড)।"}
              </li>
              <li>
                <strong>Min 15–33 (18m):</strong>{" "}
                {en
                  ? "Read Plain Summary + Red-Pen check (2m) -> Split Shadhu/EN reading (8m) -> 2-Col Fold Recall (5m) -> 1-line Khata note + Unlock (3m)."
                  : "সহজ সারমর্ম ও রেড-পেন (২মি) -> বাংলা/ইংরেজি পাঠ (৮মি) -> ২-কলাম ভাঁজ (৫মি) -> খাতায় ১ লাইন ও আনলক (৩মি)।"}
              </li>
              <li>
                <strong>Min 33–45 (12m):</strong>{" "}
                {en
                  ? "1-sentence 'Why?' (3m) -> Minimal-Pair Trap (3m) -> 5 -0.50 MCQs (M1–3) OR 3-Part Written Micro-Outline (M4–6)."
                  : "'কেন?' ব্যাখ্যা (৩মি) -> ফাঁদ তুলনা (৩মি) -> ৫টি -0.50 MCQ (M1–3) বা ৩-অংশ লিখিত রূপরেখা (M4–6)।"}
              </li>
            </ol>
          </div>

          {/* Production Mode */}
          <div className="border-2 border-[#111111] p-4 bg-[#EFF6FF] space-y-2">
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#1D4ED8] text-white">
              PRODUCTION MODE • M7–M10 (6 + 23 + 16)
            </span>
            <ol className="space-y-2 text-xs text-[#111111] font-bangla mt-2">
              <li>
                <strong>Min 00–06 (6m):</strong>{" "}
                {en
                  ? "Once 150 units are unlocked, FSRS maintenance drops to ~4–7m/day (~94% recall, 0 new regular cards)."
                  : "১৫০ ইউনিট শেষে FSRS রিভিশন মাত্র ৪–৭ মিনিটে নেমে আসে (নতুন কার্ড ০)।"}
              </li>
              <li>
                <strong>Min 06–29 (23m):</strong>{" "}
                {en
                  ? "Timed 20-Mark 5-Part IRAC-BD Essay OR 4x5m Short Notes / B↔E Clause Translation (Odd Wk BN / Even Wk EN)."
                  : "২৩ মিনিটে পূর্ণ ২০ নম্বরের IRAC-BD লিখিত রচনা বা অনুবাদ (বিজোড় সপ্তাহ বাংলা / জোড় সপ্তাহ ইংরেজি)।"}
              </li>
              <li>
                <strong>Min 29–45 (16m):</strong>{" "}
                {en
                  ? "20-Point (5x4) Rubric self-audit + draw 1 upgraded comparison table + Viva defense drill."
                  : "২০ পয়েন্ট রুব্রিক অডিট, তুলনামূলক ছক উন্নতকরণ ও ভাইভা অনুশীলন।"}
              </li>
            </ol>
          </div>

          {/* MVD + Prelim Sprint */}
          <div className="border-2 border-[#111111] p-4 bg-[#FFFBEB] space-y-2">
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#D97706] text-white">
              OVERRIDES • 12M MVD & PRELIM SPRINT
            </span>
            <div className="space-y-2 text-xs text-[#111111] font-bangla mt-2">
              <p>
                <strong>⚡ 12m Survival Floor (Low Energy):</strong>{" "}
                {en
                  ? "10m due FSRS cards (0 new) + 2m oral recital of 1 Tier-A Article. Zero review avalanche!"
                  : "১০ মি ডিউ FSRS কার্ড + ২ মি ১টি Tier-A অনুচ্ছেদ মুখে পাঠ। ব্যাকলগ জমবে না!"}
              </p>
              <p>
                <strong>🎯 Prelim Sprint (Last 4 Weeks Before Preli):</strong>{" "}
                {en
                  ? "6m FSRS streak + 39m rapid -0.50 MCQs & Quiz Blank-Cell Matrices. Resume essays day after Preli!"
                  : "৬ মি FSRS ধারা + ৩৯ মি -0.50 MCQ ও ব্ল্যাংক-সেল ছক স্প্রিন্ট।"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Flowchart 2: Weekly 5+1+1 & Flowchart 3: FSRS-6 3-Lapse Leech Loop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="card-crisp p-5 bg-white space-y-3">
          <h3 className="font-serif text-base font-bold text-[#111111] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>
              {en
                ? "Flowchart 2: Weekly 5 + 1 + 1 Anti-Forgetting Cycle"
                : "ফ্লোচার্ট ২: সাপ্তাহিক ৫ + ১ + ১ ভুল-প্রতিরোধ চক্র"}
            </span>
          </h3>
          <div className="space-y-2 text-xs font-bangla">
            <div className="p-3 bg-[#FBFBF8] border-l-4 border-[#16A34A]">
              <strong>Days 1–5 (Sun–Thu):</strong>{" "}
              {en
                ? "5 Units decoded -> ~30 atomic cards unlocked (+6 new/day max, 1 sibling/Article/day)."
                : "রবি–বৃহঃ ৫টি ইউনিট পাঠ ও ~৩০টি কার্ড আনলক।"}
            </div>
            <div className="p-3 bg-[#FBFBF8] border-l-4 border-[#1D4ED8]">
              <strong>Day 6 (Friday • 0 New):</strong>{" "}
              {en
                ? "15m FSRS + 10m Blank-Cell Matrix rebuild + 20m Closed-Book Written answer (Odd Wk BN / Even Wk EN)."
                : "শুক্রবার: ১৫মি FSRS (নতুন ০) + ১০মি ছক পুনর্গঠন + ২০মি লিখিত উত্তর।"}
            </div>
            <div className="p-3 bg-[#FBFBF8] border-l-4 border-[#D97706]">
              <strong>Day 7 (Saturday • 0 New):</strong>{" "}
              {en
                ? "15m FSRS + 15m Leech Surgery (3-lapse contrast table) + 15m Timed 15-MCQ (-0.50) mini-test."
                : "শনিবার: ১৫মি FSRS + ১৫মি ৩-ল্যাপস লিচ মেরামত + ১৫মি ১৫-MCQ পরীক্ষা।"}
            </div>
          </div>
        </section>

        <section className="card-crisp p-5 bg-white space-y-3">
          <h3 className="font-serif text-base font-bold text-[#111111] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#D97706]" />
            <span>
              {en
                ? "Flowchart 3: -0.50 EV Decision Tree & 3-Layer Living-Law Rule"
                : "ফ্লোচার্ট ৩: -0.50 নেগেটিভ মার্কিং ও ৩-স্তর জীবন্ত আইন নিয়ম"}
            </span>
          </h3>
          <div className="space-y-2 text-xs font-bangla">
            <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626] text-[#7F1D1D]">
              <strong>-0.50 EV Rule:</strong> 0 eliminated = EV <code>-0.125</code>{" "}
              (SKIP!) • 1 eliminated = EV <code>0.00</code> (SKIP!) •{" "}
              <strong>2 eliminated (50/50) = EV +0.25 (ATTEMPT!)</strong>
            </div>
            <div className="p-2.5 bg-[#EFF6FF] border border-[#2563EB] text-[#1E3A8A]">
              <strong>3-Layer Written/Viva Formula:</strong> (1) 1972 Text →
              (2) 2024–2026 SC Status (7A/7B &amp; 44(2) void restoring HCD writ
              exclusivity, 142(1A) referendum restored, 58B–58E prospective
              Caretaker, 96 SJC, 116 stayed pending 12 Jan 2027) →
              (3) Neutral 2026 Referendum / Jan 2027 18th Amd horizon.
            </div>
            <div className="p-2.5 bg-[#FFFBEB] border border-[#D97706] text-[#78350F]">
              <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
              <strong>FSRS-6 3-Lapse Leech Loop:</strong> 3 lapses flags{" "}
              <code>needsLeechRepair</code> WITHOUT suspending—repair on
              Saturday via minimal-pair cues!
            </div>
          </div>
        </section>
      </div>

      {/* 3 Copyable AI Mentor Skills */}
      <section className="card-crisp p-5 bg-[#FBFBF8] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#16A34A]" />
            <span>
              3 Copyable AI Mentor Skill Prompts (Constitution Decoder, IRAC-BD
              Grader & BPSC Viva Board)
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
