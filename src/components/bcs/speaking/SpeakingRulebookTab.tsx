"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  BookOpenCheck,
  CalendarDays,
  Check,
  Copy,
  Mic,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  buildAiStudioBoardInstruction,
  buildMobileLiveKickoffCue,
  SPEAKING_NEON_SKILLS,
} from "@/lib/bcs/speaking-prompts";
import {
  INTROVERT_RUNGS,
  OFFICER_RESCUE_FRAMES,
  SPEAKING_PHASES,
  type SpeakingDailyLogDTO,
  type VivaPersonalProfile,
} from "@/lib/bcs/speaking-types";

interface SpeakingRulebookTabProps {
  vivaProfile: VivaPersonalProfile;
  dailyLog: SpeakingDailyLogDTO;
}

const DAILY_FLOW = [
  {
    num: "STEP 0",
    time: "Min 0–3 (3m)",
    where: "ALONE IN AL-MUFLIH",
    titleEn: "Warm Up Mouth Privately (Due Officer Lines + 1 Rescue Phrase)",
    titleBn: "একা ঘরে মুখের জড়তা কাটান (আগের বাক্য ৩ বার + ১টি রেসকিউ ফ্রেজ)",
    descEn:
      "Before touching any AI app, look at today's due slips in Block 0. Try fixing each slip from its hint aloud, reveal the Officer Upgrade, and say it clearly 3 times. Read today's Rescue Phrase twice.",
    descBn:
      "কোনো AI অ্যাপ খোলার আগে Block 0-এ আগের ভুলগুলোর হিন্ট দেখে নিজে বলুন, তারপর Officer Upgrade দেখে জোরে ৩ বার পড়ুন এবং আজকের রেসকিউ ফ্রেজটি ২ বার বলুন।",
  },
  {
    num: "STEP 1",
    time: "Min 3–7 (4m)",
    where: "BBC / NOTEBOOKLM + TIMER",
    titleEn: "Capped Rhythm Shadowing (4–5 Passes Max — No Accent Pressure)",
    titleBn: "ছন্দ ও স্ট্রেস অনুকরণ (সর্বোচ্চ ৪–৫ বার — উচ্চারণ নকল নয়)",
    descEn:
      "Play a 45–60s BBC 6 Min clip or a Gemini Notebook Audio Overview of your BCS chapter. Listen once to understand, then echo 0.5s behind the speaker 4–5 times stressing key policy words. Stop at 5 passes.",
    descBn:
      "BBC বা আপনার BCS নোটের NotebookLM অডিও থেকে ৪৫–৬০ সেকেন্ডের ক্লিপ শুনে বুঝে নিন, তারপর বক্তার ০.৫ সেকেন্ড পরপরই ৪–৫ বার মূল শব্দগুলোতে জোর দিয়ে রিপিট করুন।",
  },
  {
    num: "STEP 2A",
    time: "Min 7–9 (2m)",
    where: "AL-MUFLIH 3-HINT BOX",
    titleEn: "Write ONLY 3 Short Noun Hints, Then Hide Them",
    titleBn: "মাত্র ৩টি ছোট শব্দ হিন্টস লিখে লুকিয়ে ফেলুন",
    descEn:
      "Pick today's syllabus topic (or pull today's Newspaper editorial in 1 click). Type at most 3 short 2–4 word noun phrases—NEVER full sentences—and click 'Hide Hints & Speak' so your mind stays natural.",
    descBn:
      "আজকের বিসিএস বিষয় বা পত্রিকার শিরোনাম নিয়ে মাত্র ৩টি ২–৪ শব্দের ছোট হিন্ট লিখুন—পুরো বাক্য নয়! তারপর 'Hide Hints & Speak' চেপে প্রাকৃতিকভাবে বলুন।",
  },
  {
    num: "STEP 2B",
    time: "Min 9–22 (13m)",
    where: "GEMINI LIVE (M1–5) / AI STUDIO WEBCAM (M6–10)",
    titleEn: "Uninterrupted Earphone Voice Practice (3/2/1 or Viva Q&A)",
    titleBn: "ইয়ারফোনে থামা ছাড়া ভয়েস প্র্যাকটিস (৩/২/১ বা ভাইভা প্রশ্নোত্তর)",
    descEn:
      "Months 1–5: Tap Live on phone Gemini app & read the 20s Setup Cue aloud. Months 6–10: Open Desktop AI Studio Live with Webcam ON & paste the 3-Member Board instruction. Keep calls under 13m. NEVER stop mid-sentence—if stuck, use a Rescue Phrase!",
    descBn:
      "মাস ১–৫: ফোনে Gemini Live খুলে ২০ সেকেন্ডের সেটআপ পড়ে কথা শুরু করুন। মাস ৬–১০: ল্যাপটপে Webcam চালু করে AI Studio Live-এ ৩-সদস্যের বোর্ড প্রম্পট দিন। ১৩ মি-এর আগেই কল End করুন—মাঝপথে থামবেন না!",
  },
  {
    num: "STEP 3",
    time: "Min 22–28 (6m)",
    where: "GEMINI 4 NEON PRO -> AL-MUFLIH",
    titleEn: "1-Pass Self-Repair Audit + Say Each Upgrade Aloud 3×",
    titleBn: "১-পাস সেলফ-রিপেয়ার অডিট ও প্রতিটি শুদ্ধ বাক্য ৩ বার জোরে বলা",
    descEn:
      "After ending Live, switch to text in Gemini 4 Neon and run /bcs-neon-auditor. In its single reply: pause 15s on Part 1's 3 hints to try fixing them aloud yourself FIRST, then read Part 2's Officer Upgrades aloud 3×, and 1-paste into Al-Muflih Block 3.",
    descBn:
      "Live শেষ করে Gemini 4 Neon-এ /bcs-neon-auditor চালান। এক উত্তরেই Part 1-এর ৩টি হিন্ট দেখে ১৫ সেকেন্ড নিজে শুদ্ধ করে বলার চেষ্টা করুন, তারপর Part 2-এর শুদ্ধ বাক্য ৩ বার পড়ে Block 3-এ পেস্ট করুন।",
  },
] as const;

export function SpeakingRulebookTab({
  vivaProfile,
  dailyLog,
}: SpeakingRulebookTabProps) {
  const { lang, setLang } = useUiLanguage();
  const isEn = lang === "en";
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore
    }
  }

  const activeTopic =
    dailyLog.topicTitle || "Bangladesh governance and economic priorities";
  const mobileCue = buildMobileLiveKickoffCue(activeTopic, vivaProfile);
  const aiStudioPrompt = buildAiStudioBoardInstruction(
    activeTopic,
    vivaProfile
  );

  return (
    <div className="space-y-6 font-bangla">
      {/* Introvert Reassurance Header */}
      <section className="card-featured bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111]">
              {isEn
                ? "Easy Introvert-First Rulebook: 25–30 Min/Day to Calm BPSC Viva Mastery"
                : "লাজুক প্রার্থীদের জন্য সহজ ২৫–৩০ মিনিটের বিসিএস ইংরেজি ভাইভা রুলবুক"}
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
              <strong>Why Introverts Actually Win BPSC Viva:</strong> Real 47th
              BCS viva reports show examiners dislike loud, dramatic, memorized
              speeches or artificial GRE vocabulary. They want a{" "}
              <strong>
                calm, humble, rule-bound Grade-9 officer who speaks steady,
                simple English at 110–130 WPM
              </strong>{" "}
              and admits unknowns honestly. Over 10 months, 28 minutes/day gives
              you <strong>46× the speaking output</strong> of a crowded
              coaching classroom—starting in total privacy (Months 1–5) before
              gently adding webcam &amp; friendly peer mocks (Months 6–10).
            </>
          ) : (
            <>
              <strong>লাজুক ও শান্ত প্রার্থীরা কেন বিসিএস ভাইভায় এগিয়ে থাকেন:</strong>{" "}
              ৪৭তম ও ৫০তম বিসিএস ভাইভার অভিজ্ঞতা বলে বোর্ড চিৎকার-চেঁচামেচি,
              মুখস্থ বুলি বা কঠিন GRE শব্দ পছন্দ করে না। তারা খোঁজে একজন{" "}
              <strong>
                শান্ত, ভদ্র ও নিয়মনিষ্ঠ অফিসার যিনি ১১০–১৩০ WPM গতিতে সহজ ও
                নির্ভুল ইংরেজিতে যুক্তি দেন
              </strong>{" "}
              এবং না জানা থাকলে ভদ্রভাবে স্বীকার করেন। ১০ মাসে প্রতিদিন মাত্র ২৮
              মিনিট প্র্যাকটিস আপনাকে কোচিং ক্লাসের চেয়ে{" "}
              <strong>৪৬ গুণ বেশি বলার সুযোগ</strong> দেবে—প্রথম ৫ মাস সম্পূর্ণ
              একা নিরাপদ পরিবেশে!
            </>
          )}
        </p>
      </section>

      {/* Section 01: Visual Top-to-Bottom Flowchart */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
              01 •{" "}
              {isEn
                ? "Daily 28-Minute Step-by-Step Flowchart (Sun–Thu)"
                : "প্রতিদিনের ২৮ মিনিটের সহজ ধাপ (রবি–বৃহঃ)"}
            </h3>
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-[#111111] text-[#FACC15]">
            TOTAL: ~28 MIN / DAY
          </span>
        </div>

        <div className="space-y-1.5">
          {DAILY_FLOW.map((step, i) => (
            <div key={step.num}>
              <div className="p-3.5 bg-[#FBFBF8] border border-[#111111] flex flex-col sm:flex-row sm:items-start gap-3">
                <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 shrink-0 sm:w-36">
                  <span className="px-2 py-0.5 bg-[#16A34A] text-white font-mono font-extrabold text-xs">
                    {step.num}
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
                    <span className="px-2 py-0.5 bg-[#FFFDF0] border border-[#111111] text-[10px] font-mono font-bold">
                      {step.where}
                    </span>
                  </div>
                  <p className="text-[#52525B] leading-relaxed">
                    {isEn ? step.descEn : step.descBn}
                  </p>
                </div>
              </div>
              {i < DAILY_FLOW.length - 1 && (
                <div className="flex justify-center py-0.5">
                  <ArrowDown className="w-4 h-4 text-[#16A34A]" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Friday, Saturday & 5m MVD Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
          <div className="p-3 bg-[#ECFDF3]/55 border border-[#16A34A] space-y-1">
            <div className="font-mono font-extrabold text-[#15803D]">
              FRIDAY • DAY 6 AUDIO LAB (25M)
            </div>
            <p className="text-[#111111]">
              {isEn
                ? "Record one 90s .m4a voice memo, upload to a +New Chat in Gemini Neon with /bcs-viva-audio-coach, and drill 3 physical mouth/stress fixes (/f, v, z, th/)."
                : "ফোনে ৯০ সেকেন্ডের .m4a রেকর্ড করে Gemini Neon-এ /bcs-viva-audio-coach দিয়ে /f, v, z, th/ ও শব্দ-জোরের ৩টি ফিজিক্যাল ড্রিল করুন।"}
            </p>
          </div>
          <div className="p-3 bg-[#FBFBF8] border border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#111111]">
              SATURDAY • DAY 7 RAPID-FIRE (25M)
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Speak due +3d/+7d/+21d lines aloud (5m), run a 10m mixed Rapid-Fire Viva round, then stand up physically for one 60s impromptu speech."
                : "বকেয়া +৩/+৭/+২১ দিনের বাক্য পড়ে ১০ মি মিক্সড র‍্যাপিড-ফায়ার ভাইভা এবং শেষে দাঁড়িয়ে ৬০ সেকেন্ডের তাৎক্ষণিক বক্তৃতা দিন।"}
            </p>
          </div>
          <div className="p-3 bg-[#FFFDF0] border border-[#111111] space-y-1">
            <div className="font-mono font-extrabold text-[#111111]">
              BUSY / SICK DAY • 5M SURVIVAL
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Click '5m Easy Survival' at top right: speak 2m + 1m aloud to yourself on anything you read today + read 3 saved Officer lines aloud."
                : "ব্যস্ত বা অসুস্থ থাকলে '5m Easy Survival' চালু করে ২ মি + ১ মি নিজে বলুন ও ৩টি শুদ্ধ বাক্য জোরে পড়ুন।"}
            </p>
          </div>
        </div>
      </section>

      {/* Section 02: 5 Officer Rescue Phrases + 5-Rung Introvert Ladder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="card-crisp bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#E4E4DF]">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase">
              02 •{" "}
              {isEn
                ? "5 Officer Rescue Phrases (Cure Freezing Forever)"
                : "আটকে যাওয়া ঠেকাতে ৫টি অফিসার রেসকিউ ফ্রেজ"}
            </h3>
          </div>
          <div className="space-y-2 text-xs">
            {OFFICER_RESCUE_FRAMES.map((f) => (
              <div
                key={f.id}
                className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF] space-y-0.5"
              >
                <div className="font-bold text-[#15803D]">
                  {isEn ? f.functionTitleEn : f.functionTitleBn}
                </div>
                <div className="font-semibold text-[#111111]">
                  &ldquo;{f.frameText}&rdquo;
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card-crisp bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#E4E4DF]">
            <Mic className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase">
              03 •{" "}
              {isEn
                ? "5-Rung Introvert Confidence Ladder (M1 → M10)"
                : "লাজুকতা কাটানোর ৫ ধাপের আত্মবিশ্বাস সিঁড়ি"}
            </h3>
          </div>
          <div className="space-y-2 text-xs">
            {INTROVERT_RUNGS.map((r) => (
              <div
                key={r.rung}
                className="p-2.5 bg-[#FBFBF8] border border-[#E4E4DF]"
              >
                <div className="flex items-center justify-between font-bold text-[#111111]">
                  <span>{isEn ? r.titleEn : r.titleBn}</span>
                  <span className="font-mono text-[10px] text-[#16A34A]">
                    {r.monthsLabel}
                  </span>
                </div>
                <p className="text-[11px] text-[#52525B] mt-0.5">
                  {isEn ? r.descEn : r.descBn}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 4 AI Blind-Spots & Pro Quota Hygiene */}
      <section className="card-crisp bg-[#FFFDF0] p-5 space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[#111111]">
          <AlertTriangle className="w-4 h-4 text-[#CA8A04]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            {isEn
              ? "4 AI Blind-Spots & Google AI Pro Hygiene Rules"
              : "AI-এর ৪টি গোপন ভুল ও Google AI Pro ব্যবহারের সঠিক নিয়ম"}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
          <div className="p-3 bg-white border border-[#111111]">
            <strong className="text-[#111111]">
              {isEn
                ? "1. Anti-Sycophancy & Zero Fake Band Scores:"
                : "১. মিথ্যা প্রশংসা ও ভুয়া স্কোর বর্জন:"}
            </strong>{" "}
            {isEn
              ? "Voice AI scores phoneme pronunciation near random (~46%) and flatters by default. Never ask AI for an IELTS/numeric score—audit quoted slips, stress, and mouth cues (/f, v, z, th/ + /p, t, k/ breath-puff) only."
              : "AI উচ্চারণের যে নম্বর দেয় তা প্রায় অনুমাননির্ভর (~৪৬%) এবং স্বাভাবিকভাবেই অকারণ প্রশংসা করে। তাই কখনো স্কোর চাইবেন না—কেবল ভুল বাক্য, শব্দ-জোর ও ঠোঁট-জিহ্বার পজিশন (/f, v, z, th/ + /p, t, k/ বাতাস) ঠিক করুন।"}
          </div>
          <div className="p-3 bg-white border border-[#111111]">
            <strong className="text-[#111111]">
              {isEn
                ? "2. Measure Your Own WPM & Pauses Monthly:"
                : "২. মাসে একবার নিজেই WPM ও থামা মাপুন:"}
            </strong>{" "}
            {isEn
              ? "Voice chat guesses WPM inaccurately. Once a month (Tab 03), record a 2-min unseen voice memo and use Neon's Verbatim Counter to count real words ÷ 2 and >2s freezes."
              : "ভয়েস AI কথা বলার গতি সঠিকভাবে মাপতে পারে না। মাসে ১ বার Tab 03-এ ২ মিনিটের অডিও রেকর্ড করে Verbatim Counter দিয়ে আসল WPM ও >২ সেকেন্ড থামা মাপুন।"}
          </div>
          <div className="p-3 bg-white border border-[#111111]">
            <strong className="text-[#111111]">
              {isEn
                ? "3. Live 13m Cutoff & Pro Quota/.m4a Hygiene:"
                : "৩. Live ১৩ মি সীমা ও Pro কোটা/.m4a নিয়ম:"}
            </strong>{" "}
            {isEn
              ? "Keep Gemini Live sessions under 13 minutes (before its 15m cutoff), reserve Neon High Thinking for your 6m daily audit, and upload weekly audio in a +New Chat with short filenames (e.g. week04.m4a)."
              : "১৫ মি লিমিটে কল কাটার আগেই ১৩ মিনিটে Live শেষ করুন, Neon High শুধু ৬ মিনিটের অডিটে ব্যবহার করুন এবং সাপ্তাহিক অডিও নতুন Chat-এ ছোট নামে (week04.m4a) আপলোড করুন।"}
          </div>
          <div className="p-3 bg-white border border-[#111111]">
            <strong className="text-[#111111]">
              {isEn
                ? "4. Bridge the AI-to-Human Gap + Webcam Privacy:"
                : "৪. মানুষের সামনে মক ভাইভা ও প্রাইভেসি সতর্কতা:"}
            </strong>{" "}
            {isEn
              ? "AI comfort alone does not automatically survive a real human board. Complete 1 human mock/month (M6–8) & 2/month (M9–10), and keep real NID/roll numbers off AI Studio webcam prompts."
              : "AI-এর সাথে স্বাচ্ছন্দ্য মানেই সরাসরি বোর্ডের চাপ জয় নয়—তাই মাস ৬–৮-এ ১টি ও মাস ৯–১০-এ ২টি বাস্তব মক ভাইভা দিন, আর AI Studio ওয়েবক্যামে আসল NID/রোল নম্বর দেখাবেন না।"}
          </div>
        </div>
      </section>

      {/* Section 04: 10-Month 4-Phase Roadmap Table */}
      <section className="card-crisp bg-white p-5 space-y-3 overflow-x-auto">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            04 •{" "}
            {isEn
              ? "10-Month Phased Speaking & Viva Roadmap (Days 1–300)"
              : "১০ মাসের ৪-ধাপ স্পিকিং ও ভাইভা রোডম্যাপ (দিন ১–৩০০)"}
          </h3>
        </div>
        <table className="w-full text-xs text-left border-collapse border border-[#111111]">
          <thead className="bg-[#FBFBF8] border-b-2 border-[#111111] font-mono text-[10px] uppercase">
            <tr>
              <th className="p-2.5">Phase</th>
              <th className="p-2.5">Days</th>
              <th className="p-2.5">28m Split (W/S/L/N)</th>
              <th className="p-2.5">Target WPM</th>
              <th className="p-2.5">Focus &amp; Human Transfer</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4DF]">
            {SPEAKING_PHASES.map((p) => (
              <tr key={p.phaseNumber}>
                <td className="p-2.5 font-bold whitespace-nowrap">
                  {p.shortTitle}
                </td>
                <td className="p-2.5 font-mono whitespace-nowrap">
                  D{p.dayStart}–{p.dayEnd} ({p.monthsLabel})
                </td>
                <td className="p-2.5 font-mono text-[#15803D] whitespace-nowrap">
                  {p.minutesSplit.warmup}/{p.minutesSplit.shadow}/
                  {p.minutesSplit.live}/{p.minutesSplit.neon}m
                </td>
                <td className="p-2.5 font-mono whitespace-nowrap">
                  {p.targetWpm}
                </td>
                <td className="p-2.5 text-[#52525B]">
                  {isEn ? p.focusEn : p.focusBn}{" "}
                  <strong className="text-[#111111]">
                    ({p.humanTransferRule})
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Section 05: Personalized Engine A Voice Prompts + 3 Gemini Neon Skills */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="pb-3 border-b border-[#E4E4DF]">
          <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
            GEMINI 4 NEON PRO + LIVE • 1-CLICK COPY PACK
          </span>
          <h3 className="text-lg font-extrabold text-[#111111] mt-2">
            {isEn
              ? "3 Custom Gemini Skills (Install Once) + Personalized Live Prompts"
              : "৩টি Gemini Skill (একবার সেভ করুন) ও আপনার প্রোফাইল-ভিত্তিক Live প্রম্পট"}
          </h3>
          <p className="text-xs text-[#52525B] mt-1">
            Open{" "}
            <strong className="text-[#111111]">
              gemini.google.com → Customize → Skills → Create manually
            </strong>
            , paste each skill once, and invoke anytime with{" "}
            <code className="font-mono font-bold">/bcs-neon-auditor</code>,{" "}
            <code className="font-mono font-bold">/bcs-viva-audio-coach</code>,
            or <code className="font-mono font-bold">/bcs-star-architect</code>.
          </p>
        </div>

        {/* Personalized Engine A Prompts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-[#ECFDF3]/45 border-2 border-[#16A34A] space-y-2">
            <div className="text-[10px] font-mono font-extrabold text-[#15803D]">
              MONTHS 1–5 • MOBILE GEMINI LIVE 20S SPOKEN KICKOFF
            </div>
            <p className="text-xs text-[#111111] leading-relaxed bg-white p-2.5 border border-[#E4E4DF]">
              {mobileCue}
            </p>
            <button
              type="button"
              onClick={() => void copyText("mobileCue", mobileCue)}
              className="btn-primary py-1.5 px-3 text-xs"
            >
              {copiedKey === "mobileCue" ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedKey === "mobileCue"
                  ? "Copied Mobile Kickoff Cue!"
                  : "Copy Mobile Live Kickoff Cue"}
              </span>
            </button>
          </div>

          <div className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-2">
            <div className="text-[10px] font-mono font-extrabold text-[#111111]">
              MONTHS 6–10 • AI STUDIO LIVE 3-MEMBER BPSC BOARD INSTRUCTION
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed bg-white p-2.5 border border-[#E4E4DF] max-h-28 overflow-y-auto">
              {aiStudioPrompt}
            </p>
            <button
              type="button"
              onClick={() => void copyText("aiStudio", aiStudioPrompt)}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              {copiedKey === "aiStudio" ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedKey === "aiStudio"
                  ? "Copied 3-Member Board Prompt!"
                  : "Copy AI Studio System Instruction"}
              </span>
            </button>
          </div>
        </div>

        {/* 3 Installable Neon Skills */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SPEAKING_NEON_SKILLS.map((sk) => (
            <div
              key={sk.id}
              className="p-4 bg-[#FBFBF8] border-1.5 border-[#111111] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] text-xs font-mono font-bold">
                    {sk.slashCommand}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
                </div>
                <div className="text-[10px] font-mono text-[#52525B]">
                  {sk.whereUsed}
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
                onClick={() => void copyText(sk.id, sk.skillMarkdown)}
                className="btn-primary py-2 px-3 text-xs"
              >
                {copiedKey === sk.id ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedKey === sk.id
                    ? `Copied ${sk.slashCommand}!`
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
