"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Compass,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  Layers,
  MapPin,
  Sparkles,
} from "lucide-react";
import {
  BANGLADESH_12_ANCHORS,
  BASE_MAPS_7,
  MAP_PHASES,
  MERIDIAN_92E_X_PCT,
} from "@/lib/bcs/maps-catalog";
import { MAP_NEON_SKILLS } from "@/lib/bcs/maps-prompts";
import type {
  MapDailyLogDTO,
  MapUserProgressDTO,
} from "@/lib/bcs/maps-types";

interface MapRulebookTabProps {
  dailyLog: MapDailyLogDTO;
  userProgress: MapUserProgressDTO;
  onJumpToCockpit: () => void;
}

export function MapRulebookTab({
  dailyLog,
  onJumpToCockpit,
}: MapRulebookTabProps) {
  const [guideLang, setGuideLang] = useState<"both" | "bn" | "en">("both");
  const [copiedSkillId, setCopiedSkillId] = useState<string | null>(null);
  const [openSkillId, setOpenSkillId] = useState<string | null>(
    "bcs-map-photo-auditor"
  );

  const showEn = guideLang === "both" || guideLang === "en";
  const showBn = guideLang === "both" || guideLang === "bn";

  async function copySkill(id: string, md: string) {
    try {
      await navigator.clipboard.writeText(md);
      setCopiedSkillId(id);
      setTimeout(() => setCopiedSkillId((c) => (c === id ? null : c)), 2200);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Language Switch */}
      <section className="card-featured p-5 sm:p-6 bg-[#FFFDF0] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
              SIMPLE RULEBOOK • 15 MIN / DAY • 7 CORE MAPS + 6 OVERLAYS
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#111111] mt-2 font-bangla">
              {showBn &&
                "সহজ রুলবুক: দিনে মাত্র ১৫ মিনিটে ৩০-সেকেন্ডে বিসিএস ম্যাপ জয়ের গাইড"}
              {guideLang === "both" && " • "}
              {showEn &&
                "Easy 10-Month Playbook for 30-Second Freehand Map Mastery"}
            </h2>
            <p className="text-xs text-[#52525B] mt-1 font-bangla">
              {showBn &&
                "৩০০ দিন × ১৫ মিনিট = ৭৫ ঘণ্টা (~২,৪৬০টি টাইমড স্কেচ)। আপনার map/ ফোল্ডারের ৭টি মূল ম্যাপ + ৬টি ওভারলে দিয়ে পুরো বিসিএস সিলেবাস কাভার করার সহজ নিয়ম।"}
              {guideLang === "both" && " "}
              {showEn &&
                "300 days × 15 min/day = 75 hours (~2,460 timed sketches) across your 7 Reference Maps (M1–M7) + 6 Modular Overlays (O1–O6), plus 4 Gemini 4 Neon Pro commands."}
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
              className="btn-primary px-3.5 py-2 text-xs"
            >
              <span>Back to Practice ({dailyLog.targetMapCode})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 5 Simple Golden Rules */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs font-bangla">
          {[
            {
              num: "RULE 01",
              bn: "ট্রেস করবেন না! দেখে ফ্রিহ্যান্ড আঁকুন — কাগজ বসিয়ে দাগ টানা নিষিদ্ধ।",
              en: "Never trace! Copy from model freehand; tracing blocks spatial learning.",
            },
            {
              num: "RULE 02",
              bn: "মাস ৩ থেকে গ্রিড বাদ! পরীক্ষার হলে স্কেল-গ্রিড ২টি পূর্ণ প্রশ্ন খেয়ে ফেলে।",
              en: "Zero grids from Month 3! Exam-hall grids waste 1.5–2 full questions.",
            },
            {
              num: "RULE 03",
              bn: "প্রতিদিন একই ৩–৪ স্ট্রোক! ঠিক একই বিন্দু থেকে শুরু ও শেষ করুন।",
              en: "Same 3–4 stroke order every day for fast automatic muscle memory.",
            },
            {
              num: "RULE 04",
              bn: "শুধু নীল বা কালো বলপেন! লাল/ম্যাজেন্টা কালি বিসিএসে সম্পূর্ণ নিষিদ্ধ।",
              en: "Blue/black ballpoint ONLY (zero red ink; zero pencil-swap delay).",
            },
            {
              num: "RULE 05",
              bn: "এক ভাষায় ৫–৭ লেবেল! বাংলা খাতায় সব বাংলা, ইংরেজিতে সব ইংরেজি।",
              en: "5–7 labels in ONE language + 1-sec ↑N arrow + specific caption.",
            },
          ].map((r) => (
            <div
              key={r.num}
              className="p-3 bg-white border-2 border-[#111111] space-y-1"
            >
              <span className="font-mono text-[10px] font-extrabold text-[#16A34A]">
                {r.num}
              </span>
              {showBn && (
                <p className="font-semibold text-[#111111] leading-snug">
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

      {/* SECTION 01 • YOUR 7 REFERENCE MAPS AT A GLANCE */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla">
            {showBn && "০১ • আপনার ৭টি রেফারেন্স ম্যাপ ও কোন প্রশ্নে কোনটি আঁকবেন"}
            {guideLang === "both" && " • "}
            {showEn && "01 • Your 7 Core Maps (M1–M7) & When to Use Each"}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-bangla">
          {BASE_MAPS_7.map((m) => (
            <div
              key={m.code}
              className="p-3 bg-[#FBFBF8] border border-[#111111] flex items-start gap-2.5"
            >
              <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-mono font-bold shrink-0">
                {m.code}
              </span>
              <div>
                <div className="font-extrabold text-[#111111]">
                  {showBn ? m.nameBn : m.nameEn}{" "}
                  <span className="font-mono text-[10px] text-[#15803D]">
                    ({m.boxSizeCm} · {m.targetExamSpeedLabel})
                  </span>
                </div>
                <div className="text-[#52525B]">
                  {showBn ? m.paperFitBn : m.paperFitEn}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 02 • GEMINI 4 NEON PRO COPY-PASTE PHOTO WORKFLOW */}
      <section className="card-crisp bg-[#EFF6FF] border-2 border-[#2563EB] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#1D4ED8]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla">
            {showBn &&
              "০২ • কীভাবে খাতার ছবি Gemini 4 Neon Pro দিয়ে চেক করাবেন (৩ ধাপ)"}
            {guideLang === "both" && " • "}
            {showEn &&
              "02 • How to Check Your Sketch With Gemini 4 Neon Pro (Copy → Photo → Paste Back)"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-bangla">
          <div className="p-3 bg-white border border-[#2563EB] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8]">
              1. DRAW &amp; COPY PROMPT
            </span>
            <p className="font-bold text-[#111111]">
              {showBn
                ? "সাদা কাগজে বলপেনে ম্যাপ এঁকে ছবি তুলুন এবং Step 4-এ 'Copy /bcs-map-photo-auditor' চাপুন।"
                : "Draw in ballpoint on white paper, snap a phone photo, and click 'Copy /bcs-map-photo-auditor'."}
            </p>
          </div>
          <div className="p-3 bg-white border border-[#2563EB] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8]">
              2. UPLOAD IN GEMINI NEON PRO
            </span>
            <p className="font-bold text-[#111111]">
              {showBn
                ? "Gemini 4 Neon Pro-তে ছবিটি আপলোড করে কপি করা প্রম্পট পেস্ট করুন — সে ৯২°E, UNCLOS, ৪১.৫° গাজা ও Tversky ভুল ধরবে।"
                : "Upload the photo in Gemini 4 Neon Pro & paste the prompt — it checks 92°E, UNCLOS, 41.5° Gaza slant & Tversky errors."}
            </p>
          </div>
          <div className="p-3 bg-white border border-[#2563EB] space-y-1">
            <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8]">
              3. PASTE BACK TO AUTO-SAVE
            </span>
            <p className="font-bold text-[#111111]">
              {showBn
                ? "Neon Pro-এর উত্তর (---AL-MUFLIH-MAP-AUDIT--- সহ) Step 4-এ পেস্ট করলেই /১২ স্কোর ও পরের রিভিশনের দিন সেভ হবে!"
                : "Paste Neon Pro's reply back into Step 4 to auto-save your /12 score and shift your 5-slot card!"}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 03 • MINUTE-BY-MINUTE 15M ROUTINE */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla">
            {showBn && "০৩ • প্রতিদিন ১৫ মিনিটের রুটিন (Min 00:00 → 15:00)"}
            {guideLang === "both" && " • "}
            {showEn && "03 • Minute-by-Minute 15-Minute Daily Micro-Session"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-bangla">
          <div className="p-3.5 bg-[#ECFDF3] border-2 border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#15803D]">
              MIN 00:00–02:00 (2M)
            </div>
            <div className="font-bold text-[#111111]">Cold Retrieval</div>
            <p className="text-[#52525B]">
              {showBn
                ? "রেফারেন্স না দেখেই আজকের ডিউ ১–২টি ম্যাপ ঘড়ি ধরে আঁকুন।"
                : "Draw today's 1–2 due maps completely cold before opening any reference."}
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFDF0] border-2 border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#111111]">
              MIN 02:00–10:00 (8M)
            </div>
            <div className="font-bold text-[#111111]">
              Target + Faded Overlay
            </div>
            <p className="text-[#52525B]">
              {showBn
                ? "আজকের ম্যাপ ৪–৬ বার আঁকুন। আগে ৫ সে. নিজে ভুল ভাবুন, তারপর যাচাই ট্রায়ালে স্বচ্ছ ওভারলে মেলান; কঠিন বাঁক ৫× আঁকুন।"
                : "4–6 reps in locked strokes. Self-check 5s first, drop clear overlay on KR turns (100%→50%→25%→Bandwidth), repeat bad bends 5×."}
            </p>
          </div>

          <div className="p-3.5 bg-white border-2 border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#111111]">
              MIN 10:00–13:00 (3M)
            </div>
            <div className="font-bold text-[#111111]">3-Map Sprint</div>
            <p className="text-[#52525B]">
              {showBn
                ? "৩টি র‍্যান্ডম ম্যাপ (A-B-C) না দেখে ও রাবার ছাড়া পরপর আঁকুন।"
                : "Draw 3 random learned maps back-to-back against the timer with zero erasing."}
            </p>
          </div>

          <div className="p-3.5 bg-[#FBFBF8] border-2 border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#B45309]">
              MIN 13:00–15:00 (2M)
            </div>
            <div className="font-bold text-[#111111]">1-Line Fix &amp; Shift</div>
            <p className="text-[#52525B]">
              {showBn
                ? "১ লাইনের ভুল লিখুন বা Neon Pro অডিট পেস্ট করুন। পাস করলে পরের স্লট, মিস হলে Slot 1 (+২ দিন)।"
                : "Write 1 fix note or paste Neon audit. Pass = +1 Cepeda slot; miss = reset Slot 1."}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 04 • 5-PHASE ROADMAP */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla">
            {showBn && "০৪ • ১০ মাসের ৫-ধাপ রোডম্যাপ (১২০সে → ৭৫সে → ৪৫সে → ৩৫সে → ২৮সে)"}
            {guideLang === "both" && " • "}
            {showEn && "04 • 5-Phase 10-Month Speed Roadmap"}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-bangla">
            <thead>
              <tr className="bg-[#111111] text-white font-mono text-[11px]">
                <th className="p-2.5 border border-[#111111]">PHASE</th>
                <th className="p-2.5 border border-[#111111]">SCOPE</th>
                <th className="p-2.5 border border-[#111111]">SCAFFOLD &amp; KR</th>
                <th className="p-2.5 border border-[#111111]">SPEED &amp; VOL</th>
              </tr>
            </thead>
            <tbody>
              {MAP_PHASES.map((p) => (
                <tr key={p.phaseNumber} className="odd:bg-[#FBFBF8] bg-white">
                  <td className="p-2.5 border border-[#111111] font-mono font-bold">
                    P{p.phaseNumber} ({p.monthsLabel})<br />
                    <span className="text-[10px] text-[#52525B]">{p.daysLabel}</span>
                  </td>
                  <td className="p-2.5 border border-[#111111]">
                    {showBn ? p.mapsAndOverlaysBn : p.mapsAndOverlaysEn}
                  </td>
                  <td className="p-2.5 border border-[#111111]">
                    <div>{showBn ? p.scaffoldRuleBn : p.scaffoldRuleEn}</div>
                    <div className="text-[11px] text-[#15803D] font-bold mt-0.5">
                      {showBn ? p.krFrequencyLabelBn : p.krFrequencyLabelEn}
                    </div>
                  </td>
                  <td className="p-2.5 border border-[#111111] font-mono font-bold">
                    &lt;={p.targetSpeedSecs}s<br />
                    {p.drawsPerDay}/day ({p.phaseTotalDraws})<br />
                    {p.interleavePct}% mixed
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 05 • BANGLADESH 12 ANCHORS, 92°E FIX & M2 118,813 */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#111111] font-bangla">
            {showBn &&
              `০৫ • বাংলাদেশের ১২টি অ্যাংকর পয়েন্ট, ৯২°E রেখা (X=${MERIDIAN_92E_X_PCT}%) ও ১,১৮,৮১৩ সমুদ্রসীমা`}
            {guideLang === "both" && " • "}
            {showEn &&
              `05 • Bangladesh 12 Geodetic Anchors, 92°E Fix & M2 118,813 sq km`}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-bangla">
          <div className="p-3.5 bg-[#ECFDF3] border border-[#16A34A]">
            <strong className="font-mono text-[#15803D]">
              M2 MARITIME NUANCE (118,813 SQ KM)
            </strong>
            <p className="mt-1 text-[#111111]">
              {showBn
                ? "ITLOS ২০১২ (মিয়ানমার): ১,১১,৬৩১ বর্গ কিমি এবং PCA ২০১৪ (ভারত): ১৯,৪৬৭ বর্গ কিমি (২৫,৬০২-এর মধ্যে) সরাসরি যোগ করে ১,৩১,০৯৮ লিখবেন না! মোট স্বীকৃত সমুদ্রসীমা ১,১৮,৮১৩ বর্গ কিমি + ১২/২৪/২০০/৩৫০ NM + সংলগ্ন অঞ্চল + ২টি ধূসর অঞ্চল।"
                : "Do NOT add 111,631 + 19,467 = 131,098! Bangladesh's settled sovereign sea is 118,813 sq km net, with 12/24/200/350 NM zones, legal Contiguous Zone (সংলগ্ন অঞ্চল), and 2 Grey Areas."}
            </p>
          </div>
          <div className="p-3.5 bg-[#FEF2F2] border border-[#DC2626]">
            <AlertTriangle className="w-3.5 h-3.5 inline mr-1 text-[#B91C1C]" />
            <strong>CRITICAL 92°E &amp; PEN RULES:</strong>
            <p className="mt-1 text-[#111111]">
              {showBn
                ? "৯২° পূর্ব রেখা X=৮৫.৪% দিয়ে নামাবেন যেন জকিগঞ্জ, খাগড়াছড়ি, বান্দরবান, টেকনাফ ও সেন্ট মার্টিন (৩৩.৭ কিমি পূর্বে) এর ডানে থাকে। পরীক্ষার খাতায় শুধু নীল/কালো বলপেন ব্যবহার করবেন (লাল কালি নিষিদ্ধ)।"
                : "14.6% (69.7 km) of Bangladesh sits east of 92°E (X=85.4%). Never use red ink in BCS written scripts—use black ballpoint for prose and blue ballpoint for box, map & labels."}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-bangla">
            <thead>
              <tr className="bg-[#111111] text-white font-mono text-[10px]">
                <th className="p-2 border border-[#111111]">LANDMARK</th>
                <th className="p-2 border border-[#111111]">X% / Y%</th>
                <th className="p-2 border border-[#111111]">GEODETIC</th>
                <th className="p-2 border border-[#111111]">DRAWING ROLE</th>
              </tr>
            </thead>
            <tbody>
              {BANGLADESH_12_ANCHORS.map((a) => (
                <tr
                  key={a.id}
                  className={
                    a.isConcavity
                      ? "bg-[#FEF2F2]"
                      : a.eastOf92E
                      ? "bg-[#ECFDF3]"
                      : "bg-white"
                  }
                >
                  <td className="p-2 border border-[#111111] font-bold">
                    {showBn ? a.nameBn : a.nameEn}
                    {a.isConcavity && (
                      <span className="ml-1.5 px-1 bg-[#DC2626] text-white font-mono text-[9px]">
                        CONCAVITY
                      </span>
                    )}
                    {a.eastOf92E && (
                      <span className="ml-1.5 px-1 bg-[#16A34A] text-white font-mono text-[9px]">
                        EAST OF 92°E
                      </span>
                    )}
                  </td>
                  <td className="p-2 border border-[#111111] font-mono">
                    {a.xPct}% / {a.yPct}%
                  </td>
                  <td className="p-2 border border-[#111111] font-mono">
                    {a.geodetic}
                  </td>
                  <td className="p-2 border border-[#111111]">
                    {showBn ? a.drawingRoleBn : a.drawingRoleEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 06 • 4 INSTALLABLE GEMINI 4 NEON PRO SKILLS */}
      <section className="card-featured p-5 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#16A34A]" />
            <h3 className="text-base sm:text-lg font-extrabold text-[#111111]">
              06 • 4 Installable Gemini 4 Neon Pro SKILL.md Commands (Zero In-App API)
            </h3>
          </div>
          <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
            COPY → SAVE AS SKILL.MD OR CUSTOM GEM
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MAP_NEON_SKILLS.map((sk) => {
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
