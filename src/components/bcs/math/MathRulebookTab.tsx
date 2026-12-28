"use client";

import { useState } from "react";
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { MATH_NEON_SKILLS } from "@/lib/bcs/math-prompts";
import {
  KCST_CODE_SPECS,
  WEEKLY_ROLE_SCHEDULE,
  type MathDailyLogDTO,
  type MathErrorCode,
} from "@/lib/bcs/math-types";

interface MathRulebookTabProps {
  dailyLog: MathDailyLogDTO;
  onJumpToCockpit: () => void;
}

export function MathRulebookTab({
  dailyLog,
  onJumpToCockpit,
}: MathRulebookTabProps) {
  const { lang, setLang } = useUiLanguage();
  const isEn = lang === "en";

  const [copiedSkillId, setCopiedSkillId] = useState<string | null>(null);
  const [openSkillId, setOpenSkillId] = useState<string | null>(
    "bcs-math-auditor"
  );

  async function copySkill(id: string, md: string) {
    await navigator.clipboard.writeText(md);
    setCopiedSkillId(id);
    setTimeout(() => {
      setCopiedSkillId((curr) => (curr === id ? null : curr));
    }, 2200);
  }

  return (
    <div className="space-y-6">
      {/* Top Rulebook Header & Language Toggle */}
      <section className="card-featured p-5 bg-[#FFFDF0] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
            COMPLETE OPERATING MANUAL • 53RD BCS MATH &amp; MENTAL ABILITY
            MASTERY
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#111111]">
            {isEn
              ? "How to Go From Weak Baseline to 29/35 Preli & 90/100 Written in 10 Months"
              : "১০ মাসে দুর্বল বেসিক থেকে প্রিলিতে ২৯/৩৫ ও লিখিততে ৯০/১০০ পাওয়ার পূর্ণাঙ্গ রুলবুক"}
          </h2>
          <p className="text-xs text-[#52525B] font-bangla">
            {isEn
              ? `Currently on Week ${dailyLog.weekNumber}/43 · 1h/day (Sat–Thu) + 3h Friday = 9.0h/week = 387 total hours · 100% deterministic local cockpit + 4 Gemini 4 Neon Pro Skills.`
              : `বর্তমানে সপ্তাহ ${dailyLog.weekNumber}/৪৩ · প্রতিদিন ১ ঘণ্টা (শনি–বৃহঃ) + শুক্রবার ৩ ঘণ্টা = সপ্তাহে ৯ ঘণ্টা (মোট ৩৮৭ ঘণ্টা) · কোনো ইন-অ্যাপ API ছাড়াই ৪টি Gemini 4 Neon Pro Skill-সহ।`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex border-2 border-[#111111] bg-white">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-3 py-1.5 text-xs font-mono font-bold cursor-pointer ${
                isEn ? "bg-[#111111] text-white" : "text-[#111111]"
              }`}
            >
              Simple EN
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`px-3 py-1.5 text-xs font-bangla font-bold cursor-pointer ${
                !isEn ? "bg-[#111111] text-white" : "text-[#111111]"
              }`}
            >
              সহজ বাংলা
            </button>
          </div>

          <button
            type="button"
            onClick={onJumpToCockpit}
            className="btn-emerald-flat px-3.5 py-2 text-xs"
          >
            <span>Open Today&apos;s Cockpit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* SECTION 00 • WHY 135 MARKS + STRICT BPSC CALCULATOR & ZERO-FLOOR LAWS */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
            {isEn
              ? "00 • Why Math + Mental Ability (135 Objective Marks) Decides Your Cadre"
              : "০০ • কেন গণিত + মানসিক দক্ষতার ১৩৫ নম্বর ক্যাডার নির্ধারণ করে"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-bangla">
          <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#15803D]">
              PRELIMINARY: 35 / 200 MARKS (17.5%)
            </div>
            <p className="text-[#111111]">
              {isEn
                ? "20 Mathematical Reasoning + 15 Mental Ability MCQs. +1 for correct, −0.50 deducted for every wrong bubble. STRICTLY ZERO CALCULATOR."
                : "২০ নম্বর গাণিতিক যুক্তি + ১৫ নম্বর মানসিক দক্ষতা। প্রতিটি ভুলে −০.৫০ কাটা যায়। প্রিলিমিনারিতে ক্যালকুলেটর সম্পূর্ণ নিষিদ্ধ।"}
            </p>
          </div>

          <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#111111]">
              WRITTEN: 100 / 900 MARKS (3-HOUR BLOCK)
            </div>
            <p className="text-[#111111]">
              {isEn
                ? "Code 008 Written Math = 50 marks in 2h (10 Qs × 5m out of 12; BASIC non-scientific calculator ONLY). Code 009 Written MA = 50 MCQs in 1h (−0.50 penalty, ZERO calculator)."
                : "কোড ০০৮ লিখিত গণিত = ২ ঘণ্টায় ৫০ নম্বর (১২টির মধ্যে ১০টি × ৫; শুধু সাধারণ নন-সায়েন্টিফিক ক্যালকুলেটর বৈধ)। কোড ০০৯ লিখিত মানসিক দক্ষতা = ১ ঘণ্টায় ৫০টি MCQ (−০.৫০ নেগেটিভ, ক্যালকুলেটর নিষিদ্ধ)।"}
            </p>
          </div>

          <div className="p-3.5 bg-[#FEF2F2] border border-[#DC2626] space-y-1">
            <div className="font-mono font-extrabold text-[#B91C1C]">
              30% ZERO-FLOOR &amp; 50TH BCS SHIFTS
            </div>
            <p className="text-[#111111]">
              {isEn
                ? "Under BPSC Written rules, <30% (<30/100) counts as ZERO! Meanwhile 50th BCS showed two massive shifts: 50% of Preli Math came from Higher Math, and Written sub-parts hit 18 (6 min/sub-part)!"
                : "লিখিত পরীক্ষায় ৩০%-এর নিচে (<৩০/১০০) পেলে তা শূন্য গণ্য হয়! ৫০তম বিসিএসে প্রিলির ৫০% প্রশ্ন এসেছে উচ্চতর গণিত থেকে এবং লিখিততে উপ-প্রশ্ন বেড়ে ১৮টি হয়েছে (প্রতিটিতে মাত্র ৬ মিনিট)!"}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 01 • THE DAILY 60-MINUTE COGNITIVE LOOP */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
            {isEn
              ? "01 • Step-by-Step: How to Run Your Daily 60-Minute Morning Ritual (Sat–Thu)"
              : "০১ • প্রতিদিন সকালে ৬০ মিনিটের ৪-ধাপের রুটিন কীভাবে চালাবেন (শনি–বৃহস্পতি)"}
          </h3>
        </div>

        <p className="text-xs text-[#52525B] font-bangla">
          {isEn
            ? "Schedule this 60-minute block first thing in the morning when working memory is freshest—with your phone in another room and pen on real paper:"
            : "মস্তিষ্কের ওয়ার্কিং মেমোরি সবচেয়ে সতেজ থাকতে সকালে ঘুম থেকে উঠে প্রথম কাজ হিসেবে এই ৬০ মিনিট রাখুন (ফোন দূরে রেখে কলম-খাতায়):"}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-bangla">
          <div className="p-3.5 bg-[#ECFDF3] border-2 border-[#111111] space-y-1.5">
            <div className="font-mono font-extrabold text-[#15803D]">
              STAGE 01 • MIN 0–10
            </div>
            <div className="font-bold text-[#111111]">
              {isEn
                ? "Retrieval Warm-Up (No Calc)"
                : "নো-ক্যালকুলেটর ওয়ার্ম-আপ"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Months 1–2: Use the built-in Fluency Flasher (tables 12–20, squares 1–30², cubes 1–15³, fractions ↔ %, A=1..Z=26, symmetry) in <3s/card. Months 3–10: Write 1–2 due Formula Sheets from memory on blank paper before checking."
                : "মাস ১–২: ককপিটের ফ্ল্যাশার দিয়ে ১২–২০ নামতা, ১–৩০ বর্গ, ১–১৫ ঘন, ভগ্নাংশ-শতকরা ও বর্ণমালা <৩ সেকেন্ডে অনুশীলন। মাস ৩–১০: সাদা কাগজে না দেখে আগের অধ্যায়ের সূত্র লিখে মিলিয়ে নিন।"}
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFDF0] border-2 border-[#111111] space-y-1.5">
            <div className="font-mono font-extrabold text-[#111111]">
              STAGE 02 • MIN 10–30
            </div>
            <div className="font-bold text-[#111111]">
              {isEn
                ? "4-Step Backward Fading"
                : "৪-ধাপের ব্যাকওয়ার্ড ফেডিং"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Never memorize shortcuts first! Pick 1 narrow NCTB sub-skill (or run /bcs-math-fader): (1) Annotate 1 full worked example -> (2) Cover final step -> (3) Cover last 2 steps -> (4) Solve 1 fresh problem cold in BPSC Written format, THEN learn the <45s Preli compression."
                : "কখনোই আগে শর্টকাট মুখস্থ করবেন না! NCTB বই বা /bcs-math-fader দিয়ে: (১) পূর্ণ উদাহরণ বুঝুন -> (২) শেষ লাইন ঢেকে করুন -> (৩) শেষ ২ ধাপ ঢেকে করুন -> (৪) সম্পূর্ণ না দেখে লিখিত ফরম্যাটে করুন; সবশেষে <৪৫ সেকেন্ডের প্রিলি কৌশল শিখুন।"}
            </p>
          </div>

          <div className="p-3.5 bg-white border-2 border-[#111111] space-y-1.5">
            <div className="font-mono font-extrabold text-[#111111]">
              STAGE 03 • MIN 30–50
            </div>
            <div className="font-bold text-[#111111]">
              {isEn
                ? "Interleaved Mixed Practice"
                : "শাফলড মিক্সড প্র্যাকটিস"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Solve 6–8 shuffled problems across 3–4 old chapters + MA with ZERO calculator (use /bcs-interleaved-drill or shuffled past-BCS slips so no two consecutive problems share a formula). On Sun & Wed, write 1 full 5-mark Written answer!"
                : "ক্যালকুলেটর ছাড়া আগের ৩–৪টি অধ্যায় + মানসিক দক্ষতার ৬–৮টি এলোমেলো অঙ্ক করুন (/bcs-interleaved-drill বা বিগত প্রশ্ন মিলিয়ে), যাতে পরপর দুটি অঙ্ক একই সূত্রের না হয়। রবি ও বুধবার ১টি পূর্ণ ৫ নম্বরের লিখিত সমাধান লিখুন!"}
            </p>
          </div>

          <div className="p-3.5 bg-[#FBFBF8] border-2 border-[#111111] space-y-1.5">
            <div className="font-mono font-extrabold text-[#B45309]">
              STAGE 04 • MIN 50–60
            </div>
            <div className="font-bold text-[#111111]">
              {isEn
                ? "K/C/S/T Audit & D+1 Spiral"
                : "K/C/S/T ভুল লগ ও স্পাইরাল"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Re-solve due D+1/4/12/28 slips cold on paper before revealing fixes. Log today's wrong/slow (>2.5m Preli / >6.5m Written) problems with K/C/S/T + 1-sentence why, or attach a notebook photo to /bcs-math-auditor and 1-paste!"
                : "বকেয়া D+1/4/12/28 ভুলগুলো উত্তর না দেখে খাতায় সমাধান করুন। আজকের ভুল বা ধীর অঙ্কগুলো K/C/S/T কোড ও ১ লাইনের কারণসহ লগ করুন অথবা খাতার ছবি /bcs-math-auditor-এ দিয়ে ১-পেস্ট করুন!"}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 02 • 9.0 HOURS/WEEK SCHEDULE & 15M EMERGENCY FLOOR */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
            {isEn
              ? "02 • Your Exact 9.0-Hour Weekly Schedule (387 Hours Across 43 Weeks)"
              : "০২ • আপনার সপ্তাহের ৯.০ ঘণ্টার নিখুঁত রুটিন (৪৩ সপ্তাহে ৩৮৭ ঘণ্টা)"}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-bangla">
            <thead>
              <tr className="bg-[#111111] text-white font-mono text-[11px]">
                <th className="p-2.5 border border-[#111111]">DAY</th>
                <th className="p-2.5 border border-[#111111]">TIME</th>
                <th className="p-2.5 border border-[#111111]">ROLE</th>
                <th className="p-2.5 border border-[#111111]">
                  EXACT EXECUTION PROTOCOL
                </th>
              </tr>
            </thead>
            <tbody>
              {WEEKLY_ROLE_SCHEDULE.map((row) => (
                <tr
                  key={row.dow}
                  className={
                    row.sessionMode === "friday_3h"
                      ? "bg-[#ECFDF3]"
                      : "bg-white odd:bg-[#FBFBF8]"
                  }
                >
                  <td className="p-2.5 border border-[#111111] font-extrabold">
                    {isEn ? row.dayNameEn : row.dayNameBn}
                  </td>
                  <td className="p-2.5 border border-[#111111] font-mono font-bold">
                    {row.durationMins}m
                  </td>
                  <td className="p-2.5 border border-[#111111] font-mono font-bold text-[11px]">
                    {isEn ? row.badgeEn : row.badgeBn}
                  </td>
                  <td className="p-2.5 border border-[#111111] text-[#52525B]">
                    {isEn ? row.focusEn : row.focusBn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3.5 bg-[#FFFDF0] border border-[#111111] text-xs font-bangla">
          <strong className="font-mono uppercase text-[#111111]">
            🛟 15-Minute Emergency Floor (&quot;Never Miss Twice&quot;):{" "}
          </strong>
          {isEn
            ? "On sick days, family emergencies, or heavy work days, toggle '15m Emergency Floor' in the top-right: spend 10 minutes writing 1 formula page or solving 1–2 due errors + 5 minutes on a 5-MCQ zero-calculator set. Never break the chain two days in a row!"
            : "অসুস্থতা বা জরুরি ব্যস্ততার দিনে উপরে ডানদিক থেকে '15m Emergency Floor' চালু করুন: ১০ মিনিট সূত্র বা ১–২টি বকেয়া ভুল সমাধান + ৫ মিনিটে ৫টি মিক্সড MCQ। কখনোই টানা দুই দিন বিরতি দেবেন না!"}
        </div>
      </section>

      {/* SECTION 03 • 4-CODE K/C/S/T & SPACED RETRIEVAL SPIRAL */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
            {isEn
              ? "03 • 4-Code (K / C / S / T) Error System & D+1 → D+4 → D+12 → D+28 Spiral"
              : "০৩ • ৪-কোড (K / C / S / T) ভুল বিশ্লেষণ ও D+1 → D+4 → D+12 → D+28 রিভিশন চক্র"}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(["K", "C", "S", "T"] as MathErrorCode[]).map((c) => {
            const sp = KCST_CODE_SPECS[c];
            return (
              <div
                key={c}
                className={`p-3.5 border-1.5 space-y-1.5 ${sp.badgeColor}`}
              >
                <div className="text-xs font-mono font-extrabold">
                  {isEn ? sp.titleEn : sp.titleBn}
                </div>
                <p className="text-xs font-bangla text-[#111111]">
                  {isEn ? sp.repairRuleEn : sp.repairRuleBn}
                </p>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[#52525B] font-bangla">
          {isEn
            ? "Purge Rule: Never re-read old solutions passively! Re-solve each due card COLD on blank scratch paper on Day +1, Day +4, Day +12, and Day +28. Once solved cold 3 separate times across expanding intervals, it graduates to Mastered; stubborn traps get Red-Starred ★ for Week 43."
            : "পার্জ নিয়ম: কখনোই পুরনো সমাধান শুধু চোখ বুলিয়ে পড়বেন না! প্রতিটি বকেয়া অঙ্ক D+1, D+4, D+12 ও D+28 দিনে সাদা কাগজে না দেখে সমাধান করুন। ভিন্ন ভিন্ন দিনে ৩ বার না দেখে পারলে সেটি Mastered হবে; খুব জটিল ফাঁদগুলো সপ্তাহ ৪৩-এর জন্য Red-Star ★ দিয়ে রাখুন।"}
        </p>
      </section>

      {/* SECTION 04 • 6-DOMAIN MENTAL ABILITY PENCIL SCHEMATIC CHEAT-SHEET */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
            {isEn
              ? "04 • 6-Domain Mental Ability (65 Marks) Pencil Schematic Cheat-Sheet"
              : "০৪ • মানসিক দক্ষতার ৬ ডোমেইনের (৬৫ নম্বর) পেন্সিল ডায়াগ্রাম ও সূত্র শিট"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-bangla">
          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="font-mono font-extrabold text-[#111111]">
              1. CLOCKS &amp; CALENDARS (MA 3)
            </div>
            <p className="text-[#52525B] mt-1">
              • Clock Angle: <code>θ = |11M − 60H| / 2</code>. Hands coincide 11
              times in 12h (22/day); right angles 22 times in 12h (44/day).{" "}
              <strong>TRAP:</strong> Always check if BPSC asks{" "}
              <em>Reflex Angle (প্রবৃদ্ধ কোণ)</em> = <code>360° − θ</code>!
              <br />• Calendar: Ordinary year = +1 odd day; Leap year = +2 odd
              days (century years must divide by <strong>400</strong>: 1900 NOT
              leap, 2000 leap!).
            </p>
          </div>

          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="font-mono font-extrabold text-[#111111]">
              2. PAINTED CUBES, MIRROR &amp; WATER (MA 4)
            </div>
            <p className="text-[#52525B] mt-1">
              • Painted <code>n × n × n</code> cube cut into <code>n³</code>{" "}
              unit cubes: 3-face = <code>8</code> · 2-face ={" "}
              <code>12(n − 2)</code> · 1-face = <code>6(n − 2)²</code> · 0-face
              = <code>(n − 2)³</code>.
              <br />• Vertical Mirror identical (11):{" "}
              <code>A H I M O T U V W X Y</code>.
              <br />• Horizontal Water identical (8):{" "}
              <code>B C D E H I K O</code> (verify N &amp; S flip!).
            </p>
          </div>

          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="font-mono font-extrabold text-[#111111]">
              3. MECHANICAL REASONING: GEARS, LEVERS &amp; PULLEYS (MA 5)
            </div>
            <p className="text-[#52525B] mt-1">
              • Lever balance: <code>W₁ × d₁ = W₂ × d₂</code>.
              <br />• Meshed gears: <code>N₁ × T₁ = N₂ × T₂</code>; adjacent
              gears spin opposite (Gear 1 &amp; odd-numbered gears spin SAME
              way; even-numbered reverse).
              <br />• Single movable pulley halves effort (<code>W / 2</code>);
              floating ice melting in water leaves water level unchanged; plane
              mirror image approaches at <code>2v</code>.
            </p>
          </div>

          <div className="p-3 bg-[#FBFBF8] border border-[#111111]">
            <div className="font-mono font-extrabold text-[#111111]">
              4. TREES, VECTORS, VENN &amp; SERIES (MA 1–3, 6)
            </div>
            <p className="text-[#52525B] mt-1">
              • Blood &amp; Directions: Never hold in your head—sketch generation
              arrows (<code>↑ — = ↓</code>) and N-S / E-W displacement with
              triples (<code>3-4-5</code>, <code>5-12-13</code>,{" "}
              <code>8-15-17</code>). Ranking:{" "}
              <code>Total = Top + Bottom − 1</code>.
              <br />• Series: Check 1st diff → Double diff → Odd/Even
              interleaved → <code>n² ± 1</code> / <code>n³ ± 1</code>.
              <br />• Language (MA 6): Keep 1 3-page Bangla Pramit Banan +
              English spelling trap sheet.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 05 • EXAM-HALL EXECUTION (PRELI 120M CLOCK & WRITTEN 6-POINT) */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
            {isEn
              ? "05 • Exam-Hall Execution: Preli 120-Min OMR Clock & Written 6-Point Presentation"
              : "০৫ • পরীক্ষার হলের কৌশল: প্রিলি ১২০ মিনিটের ঘড়ি ও লিখিত পরীক্ষার ৬টি গোল্ডেন রুল"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bangla">
          <div className="p-4 bg-[#ECFDF3] border border-[#16A34A] space-y-2">
            <div className="font-mono font-extrabold text-[#15803D]">
              PRELIMINARY 120-MINUTE OMR ALLOCATION (BATCH-BUBBLE EVERY 5–10
              QS!)
            </div>
            <ul className="space-y-1 text-[#111111] list-disc pl-4">
              <li>
                <strong>Min 0–65 (65m):</strong> High-speed Verbal/Memory sweep
                (Bangla, English, BD, Int&apos;l, GK, ICT — ~165 Qs) to bank
                time early.
              </li>
              <li>
                <strong>Min 65–81 (16m):</strong> Mental Ability (15 MCQs —
                fast pattern/schematic wins; skip long seating puzzles on Pass
                1).
              </li>
              <li>
                <strong>Min 81–111 (30m):</strong> Mathematical Reasoning (20
                MCQs) via <strong>3-Tier Triage</strong>:
                <br />• <em>Tier 1 (&lt;45s):</em> Direct identity, slope, mean,
                option substitution (lock 8–10 marks in first 8m!).
                <br />• <em>Tier 2 (60–120s):</em> Clean 3-line setup (Venn,
                log, Binomial, nCr).
                <br />• <em>Tier 3 (Skip at 20s!):</em> Multi-case monsters —
                circle and move on immediately!
              </li>
              <li>
                <strong>Min 111–120 (9m):</strong> Tier-2 return +{" "}
                <strong>50/50 Elimination Pass ONLY</strong> (guess ONLY when ≥2
                options are ruled out = +2.50 net marks/10 guesses).
              </li>
            </ul>
          </div>

          <div className="p-4 bg-[#FFFDF0] border border-[#111111] space-y-2">
            <div className="font-mono font-extrabold text-[#111111]">
              WRITTEN CODE 008 &amp; 009 — 6-POINT PARTIAL-MARK ARMOR
            </div>
            <ol className="space-y-1 text-[#111111] list-decimal pl-4">
              <li>
                <strong>1-Inch Left &amp; Top Margins:</strong> Ruled cleanly in
                blue pen; center bold{" "}
                <code>১ নং প্রশ্নের উত্তর (ক)</code>.
              </li>
              <li>
                <strong>Two-Pen Hierarchy:</strong> Blue ink for headings,
                theorem names &amp; final answer box; crisp black ballpoint for
                algebraic body.
              </li>
              <li>
                <strong>Never Use Preli Shortcuts in Written:</strong> Open with{" "}
                <code>দেওয়া আছে</code>, state the general formula, write{" "}
                <code>প্রশ্নমতে</code>, and show every step + units (earns 3–4/5
                partial credit even if final arithmetic slips!).
              </li>
              <li>
                <strong>Strict 12-Minute Hard Ceiling:</strong> 12 min max per
                5-mark question (6 min per sub-part on 18-subpart papers). At
                12:00, leave 6 blank lines and move to Question N+1!
              </li>
              <li>
                <strong>Mandatory Visuals &amp; Sample Space:</strong> Always
                sketch a neat pencil figure for Geometry/Trig/Coordinate/Venn
                and list <code>নমুনা ক্ষেত্র (Sample Space)</code> in
                Probability.
              </li>
              <li>
                <strong>Right-Side রাফ Column + 30m Break Reset:</strong> Keep
                scratch work in a narrow vertical <code>রাফ</code> strip on the
                same page; after 2h Math, put away your calculator and switch to
                zero-calculator −0.50 mode for 1h Written MA!
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* SECTION 06 • LEAN 2026 BOOK STACK, 5 TRAPS & FIRST 7 DAYS LAUNCH */}
      <section className="card-crisp p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <AlertOctagon className="w-5 h-5 text-[#DC2626]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
            {isEn
              ? "06 • Lean 2026 Resource Stack (Anti-Hoarding), 5 Fatal Traps & First 7 Days Launch"
              : "০৬ • সীমিত বইয়ের তালিকা (বই জমানো নিষেধ), ৫টি মারাত্মক ভুল ও প্রথম ৭ দিনের চেকলিস্ট"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-bangla">
          <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] space-y-1.5">
            <div className="font-mono font-extrabold text-[#15803D]">
              LEAN 2026 RESOURCE STACK (ZERO BLOAT)
            </div>
            <p className="text-[#52525B]">
              1. <strong>Core Concept Text:</strong> Free 2026 NCTB PDFs
              (Classes 6–8, Class 9–10 General Math, Class 9–10 Higher Math, HSC
              Math 1st Ch 5).
              <br />
              2. <strong>ONE Past-Paper Bank:</strong> Pick ONE Preli + ONE
              Written (10th–50th BCS) guide (Khairul&apos;s Basic/Advanced OR
              MP3 OR Oracle — never buy multiple!).
              <br />
              3. <strong>ONE Mental Ability Bank:</strong> 35th–50th Written &amp;
              Preli MA + free IndiaBIX drills.
              <br />
              4. <strong>2 Physical A4 Notebooks:</strong> (A) 1-Page-Per-Topic
              Formula &amp; Trap Notebook + (B) K/C/S/T Error-Log &amp; Written
              Practice Khata.
            </p>
          </div>

          <div className="p-3.5 bg-[#FEF2F2] border border-[#DC2626] space-y-1.5">
            <div className="font-mono font-extrabold text-[#B91C1C]">
              5 FATAL TRAPS TO AVOID
            </div>
            <ol className="list-decimal pl-4 text-[#111111] space-y-0.5">
              <li>Memorizing blind Preli shortcut books before NCTB algebra.</li>
              <li>Passive YouTube playlist bingeing (&gt;15 min/day cap!).</li>
              <li>Practicing daily Math with a phone/scientific calculator.</li>
              <li>
                Delaying Written 5-mark formatting &amp; Mental Ability until
                after Preli results.
              </li>
              <li>
                Blocked chapter grinding without daily shuffled interleaving.
              </li>
            </ol>
          </div>

          <div className="p-3.5 bg-[#ECFDF3] border border-[#16A34A] space-y-1.5">
            <div className="font-mono font-extrabold text-[#15803D]">
              FIRST 7 DAYS LAUNCH CHECKLIST
            </div>
            <ul className="list-disc pl-4 text-[#111111] space-y-0.5">
              <li>
                <strong>Day 1:</strong> Take the 45-min ungraded 50th BCS Preli
                Math (20) + MA (15) Cold Diagnostic (zero calculator) &amp; log
                it in Tab 03.
              </li>
              <li>
                <strong>Day 1:</strong> Label your 2 physical A4 notebooks &amp;
                download 2026 NCTB PDFs.
              </li>
              <li>
                <strong>Day 2:</strong> Copy the 4 Gemini 4 Neon Pro Skills
                below into your AI workspace.
              </li>
              <li>
                <strong>Days 2–6:</strong> Run Week 1&apos;s 60m daily loop.
              </li>
              <li>
                <strong>Day 7 (Friday):</strong> Complete your first 3-hour
                Friday consolidation &amp; K/C/S/T post-mortem!
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 07 • 4 INSTALLABLE GEMINI 4 NEON PRO SKILLS */}
      <section className="card-featured p-5 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#16A34A]" />
            <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
              {isEn
                ? "07 • 4 Installable Gemini 4 Neon Pro SKILL.md Slash Commands (Zero In-App API)"
                : "০৭ • ৪টি Gemini 4 Neon Pro SKILL.md স্ল্যাশ কমান্ড (কোনো ইন-অ্যাপ API ছাড়াই)"}
            </h3>
          </div>
          <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
            COPY → SAVE AS SKILL.MD OR CUSTOM GEM
          </span>
        </div>

        <p className="text-xs text-[#52525B] font-bangla">
          {isEn
            ? "To protect your privacy and eliminate fragile API dependencies, Al-Muflih makes ZERO background Gemini API calls in this module. Install these 4 skills in Gemini 4 Neon Pro (or paste the 1-click cockpit prompts directly) and 1-paste /bcs-math-auditor's JSON block back into Stage 04:"
            : "এই মডিউলে কোনো ইন-অ্যাপ API কল ব্যবহার করা হয়নি। নিচের ৪টি SKILL.md আপনার Gemini 4 Neon Pro-তে যুক্ত করে নিন (অথবা ককপিট থেকে ১-ক্লিকে প্রম্পট কপি করুন) এবং খাতার ছবি যাচাই শেষে /bcs-math-auditor-এর JSON ব্লকটি Stage 04-এ পেস্ট করুন:"}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MATH_NEON_SKILLS.map((sk) => {
            const isOpen = openSkillId === sk.id;
            const isCopied = copiedSkillId === sk.id;
            return (
              <div
                key={sk.id}
                className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 bg-[#111111] text-[#4ADE80] font-mono text-xs font-extrabold">
                      {sk.slashCommand}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#52525B]">
                      {sk.whereUsed}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-[#111111]">
                    {sk.title}
                  </div>
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    {sk.description}
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copySkill(sk.id, sk.skillMarkdown)}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isCopied ? "Copied SKILL.md!" : "Copy SKILL.md"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenSkillId((curr) =>
                          curr === sk.id ? null : sk.id
                        )
                      }
                      className="btn-outline-ink px-3 py-1.5 text-xs"
                    >
                      {isOpen ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hide Source</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect SKILL.md</span>
                        </>
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <pre className="p-3 bg-[#111111] text-[#E4E4E7] text-[11px] font-mono whitespace-pre-wrap overflow-x-auto max-h-72 overflow-y-auto">
                      {sk.skillMarkdown}
                    </pre>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
