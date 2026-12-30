"use client";

import { useState } from "react";
import { Brain, ChevronDown, ChevronUp } from "lucide-react";

interface FsrsHowItWorksCardProps {
  defaultOpen?: boolean;
}

export function FsrsHowItWorksCard({
  defaultOpen = false,
}: FsrsHowItWorksCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-2 border-[#111111] bg-[#FFFDF0]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FEF9C3]/60 transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Brain className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 bg-[#111111] text-[#FACC15]">
            HOW FSRS-6 WORKS HERE
          </span>
          <span className="font-bold text-[#111111] font-bangla">
            FSRS-6 এখানে কীভাবে আপনার কনফিউশন ও পড়া ১০–১২ মাস মনে রাখাবে? (সহজ সম্পূর্ণ ওয়ার্কফ্লো)
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#15803D] shrink-0">
          <span>{open ? "Hide" : "See Full Flow"}</span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-3 border-t-2 border-[#111111] bg-white space-y-4 text-xs">
          {/* 4-Step Lifecycle */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 font-bangla">
            <div className="p-3 bg-[#F0FDF4] border border-[#16A34A] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#15803D]">
                ১. কার্ড যোগ (NEW)
              </span>
              <p className="font-bold text-[#111111]">
                কার্ড ঢোকার সাথে সাথে <code>New</code> স্টেটে থাকে
              </p>
              <p className="text-[#27272A] leading-snug">
                কনফিউশন খাতা / অদেখা প্রশ্ন → <strong>৯০% DR</strong> (ঘন ঘন রিভিশন); লেকচার/বইয়ের তথ্য → <strong>৮৮% DR</strong> (হালকা লোড)। প্রতিদিন ভোর ৪:০০ AM-এ (Asia/Dhaka) নতুন দিন গণনা হয়।
              </p>
            </div>

            <div className="p-3 bg-[#EFF6FF] border border-[#2563EB] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#1D4ED8]">
                ২. প্রথম শেখা (10m Step)
              </span>
              <p className="font-bold text-[#111111]">
                প্রথম দিনেই শেখা পাকা হয়
              </p>
              <p className="text-[#27272A] leading-snug">
                উত্তরণের একটি ১০ মিনিটের স্টেপ থাকায় নতুন কার্ডে প্রথমবার <code>3 (Good)</code> চাপলেই সরাসরি পাকা রিভিউ-তে যায় (<code>~2–3d</code> পরে আসবে)। <code>2 (Hard)</code> দিলে ১৫ মিনিট এবং <code>1 (Again)</code> দিলে ১০ মিনিটে আবার আসবে!
              </p>
            </div>

            <div className="p-3 bg-[#FFFBEB] border border-[#D97706] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#92400E]">
                ৩. মেমরি কার্ভ (S, D, R)
              </span>
              <p className="font-bold text-[#111111]">
                <code>2d → 11d → 46d → 160d</code> (সর্বোচ্চ ১৮০ দিন)
              </p>
              <p className="text-[#27272A] leading-snug">
                <strong>S (Stability):</strong> কত দিনে স্মৃতি ৯০%-এ নামবে।{" "}
                <strong>D (Difficulty):</strong> কার্ডটি কত কঠিন (১–১০)।{" "}
                <strong>R (Retrievability):</strong> আজ মনে থাকার %। ঠিক ভুলে যাওয়ার আগমুহূর্তে কার্ড সামনে আসে!
              </p>
            </div>

            <div className="p-3 bg-[#FAF5FF] border border-[#9333EA] space-y-1">
              <span className="font-mono text-[10px] font-extrabold text-[#6B21A8]">
                ৪. পরীক্ষার ঢাল ও প্রি-এক্সাম
              </span>
              <p className="font-bold text-[#111111]">
                Weekly/Monthly/ঈদের দিনে অটো-শিফট
              </p>
              <p className="text-[#27272A] leading-snug">
                Load Balancer ভারী পরীক্ষার দিনে রিভিউ কমিয়ে দেয়। আর পরীক্ষার আগে <code>Pre-Exam Refresh (reschedule=false)</code> দিলে মূল FSRS না নষ্ট করেই দুর্বল কার্ড ঝালাই হয়।
              </p>
            </div>
          </div>

          {/* Exact 4-Button Discipline */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 font-bangla">
            <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626]">
              <strong className="text-[#B91C1C]">1 • Again (ভুল):</strong>{" "}
              উত্তর মনে না এলে বা দুই অপশনে গুলিয়ে ফেললে <strong>অবশ্যই</strong> এটি চাপুন।
            </div>
            <div className="p-2.5 bg-[#FFFBEB] border border-[#D97706]">
              <strong className="text-[#92400E]">2 • Hard (কষ্টে):</strong>{" "}
              উত্তর ১০০% ঠিক, তবে মনে আনতে কষ্ট হলে। ভুলে গিয়ে কখনো Hard চাপবেন না!
            </div>
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A]">
              <strong className="text-[#15803D]">3 • Good (ঠিক — মূল বাটন):</strong>{" "}
              স্বাভাবিকভাবে মনে পড়লেই সবসময় Good দিন (৯০% সময় এটাই চাপবেন)।
            </div>
            <div className="p-2.5 bg-[#EFF6FF] border border-[#2563EB]">
              <strong className="text-[#1D4ED8]">4 • Easy (সহজ):</strong>{" "}
              দেখামাত্র &lt;৩ সেকেন্ডে পানির মতো মনে পড়লে ইন্টারভ্যাল দ্রুত বাড়াতে দিন।
            </div>
          </div>

          <p className="text-[11px] text-[#52525B]">
            <strong>English Summary:</strong> Every card runs Anki&apos;s exact 21-parameter FSRS-6 DSR model (Core @ 88% DR, Confusion Khata @ 90% DR, max interval 180d, Asia/Dhaka 4:00 AM rollover). Grade honestly (1–4), use <strong>Pre-Exam Refresh</strong> before tests so intervals stay pure, and let the <strong>Exam-Aware Load Balancer</strong> shield Weekly, Monthly &amp; Eid days.
          </p>
        </div>
      )}
    </section>
  );
}
