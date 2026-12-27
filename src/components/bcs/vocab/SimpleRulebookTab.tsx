"use client";

import {
  BookOpenCheck,
  ShieldCheck,
  NotebookPen,
  SlidersHorizontal,
  AlertTriangle,
  CalendarDays,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { BCS_PHASES } from "@/lib/bcs/types";

const PHASE_BN_INFO: Record<
  number,
  { title: string; focus: string }
> = {
  1: {
    title: "ধাপ ১ • বেসিক NGSL ও কলোকেশন",
    focus:
      "দৈনন্দিন জরুরি ইংরেজি শব্দের গ্যাপ পূরণ (NGSL) + সেরা ১৫০টি ফ্রেজাল ভার্ব ও কলোকেশন।",
  },
  2: {
    title: "ধাপ ২ • একাডেমিক শব্দ, রুট ও ইডিয়ম",
    focus:
      "একাডেমিক শব্দ (AWL/NAWL) + Word Power রুট + ২০০টি বাছাইকৃত বিসিএস ইডিয়ম ও Noun/Verb/Adj ছক।",
  },
  3: {
    title: "ধাপ ৩ • বিসিএস বিগত প্রশ্ন ও সম্পাদকীয় শব্দ",
    focus:
      "১০ম–৫০তম বিসিএস প্রিলির Synonym/Antonym, Spelling, Preposition + Daily Star/TBS সম্পাদকীয় শব্দ।",
  },
  4: {
    title: "ধাপ ৪ • রিভিশন ও লিখিত নির্ভুলতা",
    focus:
      "নতুন শব্দ কমিয়ে বারবার ভুলে যাওয়া শব্দ (Leech) মেরামত + লিখিত বাক্য গঠন ও ১০০ শব্দের সামারি অনুশীলন।",
  },
  5: {
    title: "ধাপ ৫ • পরীক্ষার চূড়ান্ত প্রস্তুতি (০ নতুন শব্দ)",
    focus:
      "নতুন শব্দ ০টি। শুধু ১১ মিনিট FSRS-6 ফ্ল্যাশকার্ড রিভিশন + পূর্ণাঙ্গ প্রিলি মক, লিখিত অনুবাদ/রচনা ও মক ভাইভা।",
  },
};

export function SimpleRulebookTab() {
  const { lang, setLang } = useUiLanguage();
  const isEn = lang === "en";

  return (
    <div className="space-y-5 font-bangla">
      {/* Top Banner + Quick Language Switch */}
      <section className="card-featured bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111]">
              {isEn
                ? "Your Simple 1-Hour Daily BCS Vocabulary Rulebook"
                : "প্রতিদিন ১ ঘণ্টার সহজ বিসিএস ভোকাবুলারি রুলবুক"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
            <span className="badge-emerald text-[10px] font-mono px-2.5 py-1">
              300 DAYS • 1H / DAY
            </span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
          {isEn ? (
            <>
              <strong>Why we study this way:</strong> In 53rd BCS, Preliminary
              English (30 marks) is only an entry gate. Your real cadre rank
              comes from <strong>200-mark Written English</strong> (where{" "}
              <strong>170/200 = 85%</strong> is pure writing, 100-word summary,
              essay &amp; translation, and <strong>30 marks</strong> test
              sentence-making, antonyms &amp; Noun/Verb/Adj forms) plus{" "}
              <strong>100-mark Viva</strong>. Memorizing 5,000 random dictionary
              synonyms fails Written and Viva. Follow these simple steps for{" "}
              <strong>1 hour/day across 300 days</strong> to permanently retain{" "}
              <strong>~1,960 out of 2,100 high-value words</strong> with real
              writing and speaking fluency.
            </>
          ) : (
            <>
              <strong>কেন এই পদ্ধতিতে পড়বেন:</strong> ৫৩তম বিসিএস-এ প্রিলিমিনারি
              ইংরেজি (৩০ নম্বর) শুধু বাছাই ধাপ। আসল ক্যাডার মেরিট ঠিক করে{" "}
              <strong>২০০ নম্বরের লিখিত ইংরেজি</strong> (যার{" "}
              <strong>১৭০ নম্বর বা ৮৫%</strong> হলো রিডিং, ১০০ শব্দের সামারি,
              রচনা ও অনুবাদ; আর <strong>৩০ নম্বর</strong> হলো বাক্য তৈরি,
              Antonym ও Noun/Verb/Adj রূপান্তর) এবং{" "}
              <strong>১০০ নম্বরের ভাইভা</strong>। গাইড বই থেকে ৫,০০০ এলোমেলো শব্দ
              মুখস্থ করলে লিখিত ও ভাইভায় কাজে আসে না। প্রতিদিন মাত্র{" "}
              <strong>১ ঘণ্টা করে ৩০০ দিন</strong> নিচের সহজ ধাপগুলো মানলে{" "}
              <strong>২,১০০টি বাছাইকৃত শব্দের প্রায় ৯৩%+</strong> পরীক্ষার দিন
              পর্যন্ত মনে থাকবে এবং লেখা ও বলায় হাত খুলে যাবে ইনশাআল্লাহ।
            </>
          )}
        </p>

        <div className="p-3 bg-[#FBFBF8] border border-[#111111] text-xs text-[#111111]">
          {isEn ? (
            <>
              <strong>Before Day 1 (Optional 15-Min Step 0):</strong> Do a quick
              free check of basic everyday English words (NGSL test) so in
              Months 1–3 you close simple everyday gaps before moving to rare
              BCS words. You can do your daily 1 hour in{" "}
              <strong>one 60-minute morning block</strong>, or split it into{" "}
              <strong>30m Morning (Steps 1–2)</strong> +{" "}
              <strong>30m Evening (Steps 3–4)</strong>.{" "}
              <em>
                (Newspaper reading stays in your separate Newspaper section!)
              </em>
            </>
          ) : (
            <>
              <strong>শুরুর আগে (ঐচ্ছিক ১৫ মিনিটের Step 0):</strong> জানুয়ারি ১
              শুরুর আগে বেসিক ইংরেজি শব্দের (NGSL) একটি ফ্রি টেস্ট দিয়ে দেখুন কোনো
              সহজ শব্দে গ্যাপ আছে কি না। প্রতিদিনের ১ ঘণ্টা আপনি{" "}
              <strong>টানা ৬০ মিনিটে</strong> করতে পারেন, অথবা{" "}
              <strong>সকালে ৩০ মিনিট (ধাপ ১–২)</strong> +{" "}
              <strong>বিকেলে/রাতে ৩০ মিনিট (ধাপ ৩–৪)</strong> ভাগ করে নিতে
              পারেন।{" "}
              <em>
                (পত্রিকা পড়া আপনার আলাদা Newspaper সেকশনে থাকবে, তাই এখানে পুরো
                ১ ঘণ্টাই ভোকাবুলারি শক্তিশালী করার জন্য রাখা হয়েছে!)
              </em>
            </>
          )}
        </div>
      </section>

      {/* SECTION 01: How to Use This Site Every Single Day (Step 1 -> Step 4) */}
      <section className="card-crisp bg-white p-5 space-y-3.5">
        <h3 className="text-sm font-mono font-extrabold uppercase text-[#16A34A]">
          01 •{" "}
          {isEn
            ? "How to Do Your 1 Hour Every Day on This Site (4 Simple Steps)"
            : "এই সাইটে প্রতিদিন ১ ঘণ্টা কীভাবে পড়বেন (৪টি সহজ ধাপ)"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs leading-relaxed">
          {/* Step 1 */}
          <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-1.5">
            <div className="font-extrabold text-sm text-[#111111]">
              {isEn
                ? "Step 1 (12–19m) • Flashcards First, Then Upload Words"
                : "ধাপ ১ (১২–১৯ মিনিট) • আগে ফ্ল্যাশকার্ড রিভিশন, তারপর নতুন শব্দ আপলোড"}
            </div>
            {isEn ? (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  At the top of <strong>01 • Daily 60m Study</strong>, finish
                  all due FSRS-6 cards first.{" "}
                  <strong className="text-[#111111]">
                    Speak every English word &amp; sentence softly aloud
                  </strong>{" "}
                  before clicking <em>Show Answer</em>.
                </li>
                <li>
                  In <strong>Add Today&apos;s Note Khata Words</strong>, just
                  type or bulk-paste your <strong>8–9 words</strong> (or upload
                  a Khata photo) and click <strong>AI Generate &amp; Save</strong>
                  . Gemini fills Bangla meaning, collocations, BD sentence,
                  Noun/Verb/Adj &amp; Syn/Ant automatically!
                </li>
              </ol>
            ) : (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  <strong>01 • Daily 60m Study</strong> ট্যাবের শুরুতে থাকা সব
                  Due ফ্ল্যাশকার্ড আগে শেষ করুন। <em>Show Answer</em> চাপার আগে{" "}
                  <strong className="text-[#111111]">
                    ইংরেজি শব্দ ও বাক্যটি মুখে নিচু স্বরে উচ্চারণ করুন
                  </strong>
                  ।
                </li>
                <li>
                  এরপর <strong>Add Today&apos;s Note Khata Words</strong> বক্সে
                  আজকের <strong>৮–৯টি শব্দ</strong> টাইপ বা একসাথে পেস্ট করুন (বা
                  খাতার ছবি দিন) এবং <strong>AI Generate &amp; Save</strong>{" "}
                  চাপুন। Gemini নিজেই বাংলা অর্থ, কলোকেশন, বাক্য ও কার্ড তৈরি করে
                  দেবে!
                </li>
              </ol>
            )}
          </div>

          {/* Step 2 */}
          <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-1.5">
            <div className="font-extrabold text-sm text-[#111111]">
              {isEn
                ? "Step 2 (12–14m) • Write in Note Khata & Test 14d+ Syn/Ant"
                : "ধাপ ২ (১২–১৪ মিনিট) • নোট খাতায় লেখা ও ১৪ দিন+ Syn/Ant চর্চা"}
            </div>
            {isEn ? (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  Look at <strong>Block 2 → Physical Note Khata Copy Sheet</strong>{" "}
                  and hand-write today&apos;s words neatly in your physical{" "}
                  <strong className="text-[#111111]">Note Khata</strong> (word +
                  Bangla + 2 partner chunks + Noun/Verb/Adj + 1 BD mental
                  scene).
                </li>
                <li>
                  On the right side of <strong>Block 2</strong>, tap each word
                  to test yourself on Noun/Verb/Adj forms and unlocked{" "}
                  <strong className="text-[#111111]">14d+ Synonyms &amp; Antonyms</strong>
                  , then tick <strong>Mark Complete</strong>.
                </li>
              </ol>
            ) : (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  <strong>Block 2 → Physical Note Khata Copy Sheet</strong> দেখে
                  আজকের শব্দগুলো নিজের হাতে{" "}
                  <strong className="text-[#111111]">নোট খাতায়</strong> সুন্দর
                  করে লিখুন (শব্দ + বাংলা অর্থ + ২টি কলোকেশন + Noun/Verb/Adj + ১টি
                  বাংলাদেশি দৃশ্য)।
                </li>
                <li>
                  <strong>Block 2</strong>-এর ডান পাশের বক্সে ট্যাপ করে শব্দের
                  Noun/Verb/Adj রূপ এবং আনলক হওয়া{" "}
                  <strong className="text-[#111111]">১৪ দিন+ Synonym/Antonym</strong>{" "}
                  নিজে মনে করার চেষ্টা করুন, শেষে <strong>Mark Complete</strong>{" "}
                  টিক দিন।
                </li>
              </ol>
            )}
          </div>

          {/* Step 3 */}
          <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-1.5">
            <div className="font-extrabold text-sm text-[#111111]">
              {isEn
                ? "Step 3 (16–22m) • Write Sentences & Copy Prompt to Chat"
                : "ধাপ ৩ (১৬–২২ মিনিট) • নিজের বাক্য লেখা ও Gemini চ্যাটে চেক"}
            </div>
            {isEn ? (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  In <strong>Strand 3</strong>, write 1 real Bangladesh sentence
                  for each of today&apos;s <strong>4 Active words</strong> (or
                  switch to <em>All Uploaded Today</em> /{" "}
                  <em>BCS Written Antonym Mode</em>).
                </li>
                <li>
                  Click <strong>Copy AI Sentence Check Prompt</strong>, paste it
                  into Gemini chat, paste the corrected line back into the green
                  box, and{" "}
                  <strong className="text-[#111111]">
                    hand-write the corrected line once in your Note Khata
                  </strong>
                  .
                </li>
              </ol>
            ) : (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  <strong>Strand 3</strong>-এ আজকের <strong>৪টি Active শব্দের</strong>{" "}
                  জন্য ১টি করে বাস্তব বাংলাদেশ-ভিত্তিক বাক্য লিখুন (চাইলে{" "}
                  <em>All Uploaded Today</em> বা{" "}
                  <em>BCS Written Antonym Mode</em> চালু করতে পারেন)।
                </li>
                <li>
                  <strong>Copy AI Sentence Check Prompt</strong> বাটনে ক্লিক করে
                  Gemini চ্যাটে পেস্ট করুন। ভুল সংশোধনের পর শুদ্ধ বাক্যটি সবুজ
                  ঘরে পেস্ট করুন এবং{" "}
                  <strong className="text-[#111111]">
                    নোট খাতায় একবার নিজ হাতে লিখে ফেলুন
                  </strong>
                  ।
                </li>
              </ol>
            )}
          </div>

          {/* Step 4 */}
          <div className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-1.5">
            <div className="font-extrabold text-sm text-[#111111]">
              {isEn
                ? "Step 4 (12–17m) • 5m Shadowing + 7m 3/2/1 Speaking"
                : "ধাপ ৪ (১২–১৭ মিনিট) • ৫ মিনিট শ্যাডোইং + ৭ মিনিট ৩/২/১ স্পিকিং"}
            </div>
            {isEn ? (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  <strong>5m Shadowing:</strong> Play a 60–90s BBC/VOA clip (or
                  copy the AI Shadowing Script), press <strong>Start 5m</strong>,
                  and echo the speaker 0.5s behind for smooth pronunciation.
                </li>
                <li>
                  <strong>7m 3/2/1 Talk:</strong> Pick 1 topic, speak into your
                  phone recorder for <strong>3m</strong> using{" "}
                  <strong className="text-[#111111]">simple known words</strong>{" "}
                  → pause <strong>1m</strong> to catch 2 grammar slips → repeat
                  in <strong>2m</strong> → repeat in <strong>1 sharp min</strong>!
                </li>
              </ol>
            ) : (
              <ol className="list-decimal pl-4 space-y-1 text-[#52525B]">
                <li>
                  <strong>৫ মিনিট শ্যাডোইং:</strong> BBC 6 Min বা VOA-এর ৬০–৯০
                  সেকেন্ডের অডিও চালিয়ে <strong>Start 5m</strong> চাপুন এবং বক্তার
                  ০.৫ সেকেন্ড পরপরই হুবহু উচ্চারণ অনুকরণ করুন।
                </li>
                <li>
                  <strong>৭ মিনিট ৩/২/১ টক:</strong> ১টি টপিক নিয়ে ফোনে রেকর্ডার
                  চালু করে{" "}
                  <strong className="text-[#111111]">সহজ জানা শব্দে</strong>{" "}
                  <strong>৩ মিনিট</strong> বলুন → <strong>১ মিনিট</strong> শুনে ২টি
                  ভুল ধরুন → একই কথা শুদ্ধভাবে <strong>২ মিনিটে</strong> এবং শেষে{" "}
                  <strong>১ মিনিটে</strong> ঝরঝরে করে বলুন!
                </li>
              </ol>
            )}
          </div>
        </div>

        {/* Weekend Swap Box */}
        <div className="p-3.5 bg-[#ECFDF3] border-2 border-[#16A34A] text-xs text-[#15803D] leading-relaxed">
          {isEn ? (
            <>
              <strong>Friday / Saturday Weekend Swap (Still 1 Hour):</strong>{" "}
              Click <strong>Weekend Swap</strong> at the top right (turns on
              automatically on Fri/Sat). Finish your{" "}
              <strong>Due Flashcards (15–19m)</strong>, then replace Steps 2–4
              with: <strong>(1) 25m BCS Written Drill</strong> (100-word summary
              / 150-word paragraph / 5-line Bangla→English translation +{" "}
              <em>Copy AI Written Drill Check Prompt</em>) and{" "}
              <strong>(2) 15m Mock Viva</strong> (paste{" "}
              <em>Copy BPSC Viva Voice Prompt</em> into AI Voice Mode and answer
              in calm 45–60s blocks).
            </>
          ) : (
            <>
              <strong>শুক্র ও শনিবারের Weekend Swap (একই ১ ঘণ্টা):</strong> উপরে
              ডান পাশে <strong>Weekend Swap</strong> চালু থাকবে। প্রথমে{" "}
              <strong>Due ফ্ল্যাশকার্ড (১৫–১৯ মিনিট)</strong> শেষ করুন; এরপর ধাপ
              ২–৪ এর বদলে করুন: <strong>(১) ২৫ মিনিট বিসিএস লিখিত ড্রিল</strong>{" "}
              (১০০ শব্দের সামারি / ১৫০ শব্দের প্যারাগ্রাফ / ৫ লাইন বাংলা→ইংরেজি
              অনুবাদ লিখে <em>Copy AI Written Drill Check Prompt</em> দিয়ে চেক)
              এবং <strong>(২) ১৫ মিনিট মক ভাইভা</strong> (
              <em>Copy BPSC Viva Voice Prompt</em> কপি করে AI ভয়েস মোডে ৪৫–৬০
              সেকেন্ডে শান্তভাবে উত্তর দেওয়া)।
            </>
          )}
        </div>
      </section>

      {/* SECTION 02: Physical Note Khata & Synonym/Antonym Rules */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <NotebookPen className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            02 •{" "}
            {isEn
              ? "5 Golden Rules for Your Physical Note Khata & Synonyms"
              : "নোট খাতায় শব্দ লেখা ও Synonym/Antonym মনে রাখার ৫টি গোল্ডেন রুল"}
          </h3>
        </div>

        <ul className="space-y-2 text-xs text-[#111111] leading-relaxed list-disc pl-5">
          <li>
            {isEn ? (
              <>
                <strong>Split Words Into 2 Tiers (Cuts Daily Reviews by 50%!):</strong>{" "}
                Keep useful essay/Viva words as{" "}
                <strong>Tier A: Active (4/day = 2 cards)</strong>. Keep rare BCS
                Preli MCQ words, idioms (<em>smell a rat</em>), prepositions (
                <em>comply with</em>), and spelling traps (
                <em>reminiscence</em>) as{" "}
                <strong>Tier B: Exam MCQ (4–5/day = 1 card)</strong>. You can
                change any word&apos;s Tier or switch it to{" "}
                <strong>Spelling Type-In</strong> /{" "}
                <strong>Preposition Cloze</strong> anytime via the{" "}
                <strong>Wrench (Edit)</strong> button in{" "}
                <em>02 • Note Khata Vault</em>!
              </>
            ) : (
              <>
                <strong>শব্দকে ২ ভাগে রাখুন (রিভিশনের চাপ অর্ধেক কমে যাবে!):</strong>{" "}
                রচনা ও ভাইভায় ব্যবহারযোগ্য শব্দগুলো রাখুন{" "}
                <strong>Tier A: Active (দিনে ৪টি = ২টি করে কার্ড)</strong>। আর
                শুধু প্রিলি MCQ-এর কঠিন শব্দ, ইডিয়ম (<em>smell a rat</em>),
                প্রিপোজিশন (<em>comply with</em>) ও বানান (
                <em>reminiscence</em>) রাখুন{" "}
                <strong>Tier B: Exam MCQ (দিনে ৪–৫টি = ১টি কার্ড)</strong>। যেকোনো
                সময় <em>02 • Note Khata Vault</em>-এ গিয়ে{" "}
                <strong>Wrench (Edit)</strong> চেপে শব্দের Tier বা{" "}
                <strong>Spelling Type-In / Preposition Cloze</strong> বদলাতে
                পারবেন!
              </>
            )}
          </li>
          <li>
            {isEn ? (
              <>
                <strong>NEVER Upload 2 Synonyms on the Same Day:</strong>{" "}
                Studying <em>sluggish, lethargic, indolent</em> together makes
                your brain mix them up <strong>5× more</strong>. Learn{" "}
                <strong>one</strong> word alone! If you accidentally add a
                synonym of a still-unstable word (&lt;14 days), this site warns
                you immediately—save the twin word for 2 weeks later.
              </>
            ) : (
              <>
                <strong>একই দিনে কখনো ২টি সমার্থক শব্দ (Synonym) শিখবেন না:</strong>{" "}
                একই দিনে <em>sluggish, lethargic, indolent</em> পড়লে মস্তিষ্কে{" "}
                <strong>৫ গুণ বেশি গুলিয়ে যায়</strong>। একদিনে শুধু{" "}
                <strong>১টি</strong> শব্দ শিখুন! ১৪ দিন পার না হওয়া কোনো শব্দের
                সমার্থক শব্দ ভুল করে যোগ করলে সাইট নিজেই সতর্কবার্তা দেখাবে—দ্বিতীয়
                শব্দটি ২ সপ্তাহ পর যোগ করুন।
              </>
            )}
          </li>
          <li>
            {isEn ? (
              <>
                <strong>Always Write Partner Chunks (Collocations):</strong>{" "}
                Never write lonely <em>mitigate = কমানো</em>. Write{" "}
                <em>mitigate risks / mitigate the impact of = ঝুঁকি বা প্রভাব প্রশমিত করা</em>
                .
              </>
            ) : (
              <>
                <strong>একা শব্দ নয়, সবসময় জোড়া শব্দ (Collocation) লিখুন:</strong>{" "}
                খাতায় শুধু <em>mitigate = কমানো</em> লিখবেন না; লিখুন{" "}
                <em>mitigate risks / mitigate the impact of = ঝুঁকি বা প্রভাব প্রশমিত করা</em>
                ।
              </>
            )}
          </li>
          <li>
            {isEn ? (
              <>
                <strong>Attach 1 Real Bangladesh Scene:</strong> Abstract
                meanings vanish quickly. Picture{" "}
                <em>Dhaka WASA water pumps clearing monsoon floodwater</em> for{" "}
                <em>mitigate</em>.
              </>
            ) : (
              <>
                <strong>প্রতিটি বিমূর্ত শব্দের সাথে ১টি বাংলাদেশি দৃশ্য যুক্ত করুন:</strong>{" "}
                যেমন <em>mitigate</em> মনে রাখতে কল্পনা করুন{" "}
                <em>বর্ষায় ঢাকার জলাবদ্ধতা কমাতে ওয়াসার পাম্প চলছে</em>—এতে শব্দ
                দীর্ঘদিন স্থায়ী হয়।
              </>
            )}
          </li>
        </ul>

        <div className="p-3.5 bg-[#FFFDF0] border border-[#111111] text-xs text-[#111111] leading-relaxed">
          {isEn ? (
            <>
              <strong>How BCS Synonyms &amp; Antonyms Work Automatically:</strong>{" "}
              When you upload a word, Gemini saves its high-yield{" "}
              <strong>BCS Synonym</strong> and <strong>BCS Antonym</strong> in
              your Vault right away, keeps them hidden on flashcards for the
              first <strong>14 days of stability</strong> (so you don&apos;t get
              synonym interference; click <em>Peek for Khata</em> anytime to
              view early), and automatically unlocks them in flashcards,{" "}
              <strong>Block 2 Drills</strong>, and{" "}
              <strong>Vault → Syn/Ant 14d+</strong> once the main word is rock
              solid!
            </>
          ) : (
            <>
              <strong>বিসিএস Synonym ও Antonym সাইটে কীভাবে কাজ করে:</strong>{" "}
              শব্দ আপলোড করলেই Gemini সেটির বিসিএস-উপযোগী{" "}
              <strong>Synonym ও Antonym</strong> সেভ করে রাখে। তবে শুরুর বিভ্রান্তি
              ঠেকাতে ফ্ল্যাশকার্ডে প্রথম <strong>১৪ দিন Stability</strong> পূর্ণ না
              হওয়া পর্যন্ত সেগুলো ঢেকে রাখে (খাতায় লেখার জন্য যেকোনো সময়{" "}
              <em>Peek for Khata</em> চাপতে পারবেন)। শব্দটি মাথার ভেতর পাকা হয়ে
              গেলে (১৪ দিন+ Stability) কার্ডে, <strong>Block 2 ড্রিলে</strong>{" "}
              এবং <strong>Vault → Syn/Ant 14d+</strong> ফিল্টারে স্বয়ংক্রিয়ভাবে
              আনলক হয়ে যায়!
            </>
          )}
        </div>
      </section>

      {/* SECTION 03 & 04: Honest FSRS-6 Grading + 6 Bangla L1 Traps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Honest Grading */}
        <section className="card-crisp bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
              03 •{" "}
              {isEn
                ? "How to Press the 4 Flashcard Buttons Honestly"
                : "ফ্ল্যাশকার্ডের ৪টি বাটন সৎভাবে চাপার নিয়ম (FSRS-6)"}
            </h3>
          </div>

          <div className="space-y-2 text-xs leading-relaxed">
            <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626]/40">
              <strong className="text-[#B91C1C]">1 · Again:</strong>{" "}
              {isEn
                ? "You forgot the word, or got the spelling/preposition wrong. (NEVER press Hard when you forgot—that corrupts FSRS-6 math!)"
                : "অর্থ ভুলে গেছেন অথবা বানান/প্রিপোজিশন ভুল হয়েছে। (ভুলে গেলে কখনোই Hard চাপবেন না—এতে FSRS-6 এর হিসাব নষ্ট হয়!)"}
            </div>
            <div className="p-2.5 bg-[#FFFDF0] border border-[#E4E4DF]">
              <strong className="text-[#111111]">2 · Hard:</strong>{" "}
              {isEn
                ? "You remembered the right answer, but it took heavy effort (8–10+ seconds)."
                : "সঠিক উত্তর মনে পড়েছে, কিন্তু অনেক কষ্ট করে বা ৮–১০ সেকেন্ড ভেবে বলতে হয়েছে।"}
            </div>
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A]/40">
              <strong className="text-[#15803D]">
                3 · Good ({isEn ? "Your Main Button" : "মূল বাটন"}):
              </strong>{" "}
              {isEn
                ? "Normal clean recall in a few seconds. Press Good on most correct cards!"
                : "স্বাভাবিকভাবে কয়েক সেকেন্ডেই মনে পড়েছে। বেশিরভাগ সঠিক কার্ডেই Good চাপবেন!"}
            </div>
            <div className="p-2.5 bg-[#EFF6FF] border border-[#2563EB]/40">
              <strong className="text-[#1D4ED8]">4 · Easy:</strong>{" "}
              {isEn
                ? "Zero effort—you knew it in half a second."
                : "দেখামাত্রই চোখের পলকে মনে পড়েছে—কোনো চেষ্টাই লাগেনি।"}
            </div>
          </div>

          <p className="text-[11px] text-[#52525B] leading-relaxed pt-1">
            {isEn ? (
              <>
                <strong>Why 87% Retention (Not 95%)?</strong> 95% doubles daily
                reviews and causes Month-3 burnout. At <strong>87%</strong>, a
                card only drops to 87% on the day it becomes due—meaning your
                average recall across all 2,100 words on Exam Day stays{" "}
                <strong>~93.3%</strong> while keeping reviews ≤ 19 min/day! Keep
                default FSRS-6 weights until you pass{" "}
                <strong>1,000+ reviews</strong>.
              </>
            ) : (
              <>
                <strong>কেন ৮৭% Retention (৯৫% নয়)?</strong> ৯৫% দিলে রিভিশনের
                চাপ দ্বিগুণ হয়ে ৩ মাসেই ক্লান্তি চলে আসে। <strong>৮৭%</strong>-এ
                রাখলে দিনে সর্বোচ্চ ১৯ মিনিটের মধ্যে রিভিশন শেষ হয়, অথচ পরীক্ষার
                দিনে পুরো ডেকে আপনার গড় মনে থাকার হার থাকে{" "}
                <strong>~৯৩.৩%!</strong> প্রথম <strong>১,০০০ রিভিউ</strong> না
                হওয়া পর্যন্ত ডিফল্ট FSRS-6 ওয়েটই রাখুন।
              </>
            )}
          </p>
        </section>

        {/* 6 Bangla-to-English Traps */}
        <section className="card-crisp bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#CA8A04]" />
            <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
              04 •{" "}
              {isEn
                ? "6 Bangla-to-English Traps to Check Daily"
                : "বাঙালিদের ৬টি কমন ইংরেজি ভুল (প্রতিদিন বাক্য লেখার সময় মেলান)"}
            </h3>
          </div>

          <ul className="space-y-2 text-xs text-[#111111] leading-relaxed list-disc pl-4">
            <li>
              {isEn ? (
                <>
                  <strong>Missing -s or am/is/are:</strong> ❌{" "}
                  <em>He write / Inflation affect</em> → ✅{" "}
                  <em>
                    He <strong>writes</strong> / Inflation <strong>affects</strong>
                  </em>
                  .
                </>
              ) : (
                <>
                  <strong>3rd-person -s বা am/is/are বাদ পড়া:</strong> ❌{" "}
                  <em>He write / Inflation affect</em> → ✅{" "}
                  <em>
                    He <strong>writes</strong> / Inflation <strong>affects</strong>
                  </em>
                  ।
                </>
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  <strong>Past verb after &ldquo;to&rdquo;:</strong> ❌{" "}
                  <em>to went / to mitigated</em> → ✅{" "}
                  <em>
                    to <strong>go</strong> / to <strong>mitigate</strong>
                  </em>
                  .
                </>
              ) : (
                <>
                  <strong>&ldquo;to&rdquo;-এর পরে Past ফর্ম বসানো:</strong> ❌{" "}
                  <em>to went / to mitigated</em> → ✅{" "}
                  <em>
                    to <strong>go</strong> / to <strong>mitigate</strong>
                  </em>
                  ।
                </>
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  <strong>Translated Bangla prepositions:</strong> ❌{" "}
                  <em>discuss about / comply to / reached at</em> → ✅{" "}
                  <em>
                    discuss [no prep] / comply <strong>with</strong> / reached
                    [no prep]
                  </em>
                  .
                </>
              ) : (
                <>
                  <strong>বাংলা থেকে আক্ষরিক Preposition বসানো:</strong> ❌{" "}
                  <em>discuss about / comply to / reached at</em> → ✅{" "}
                  <em>
                    discuss [কিছু না] / comply <strong>with</strong> / reached
                    [কিছু না]
                  </em>
                  ।
                </>
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  <strong>Uncountable [U] nouns &amp; missing subjects:</strong>{" "}
                  ❌ <em>an information / equipments</em> → ✅{" "}
                  <em>a piece of information / equipment</em>.
                </>
              ) : (
                <>
                  <strong>Uncountable [U] নাউনে a/an বা s যোগ করা:</strong> ❌{" "}
                  <em>an information / equipments</em> → ✅{" "}
                  <em>a piece of information / equipment</em>।
                </>
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  <strong>BCS Spelling Traps:</strong> Use{" "}
                  <em>Spelling Type-In</em> mode for{" "}
                  <em>reminiscence, occasion, committee, Gazette, bureaucracy</em>
                  .
                </>
              ) : (
                <>
                  <strong>বিসিএস বানান ফাঁদ:</strong>{" "}
                  <em>reminiscence, occasion, committee, Gazette, bureaucracy</em>{" "}
                  শব্দগুলোকে <em>Spelling Type-In</em> কার্ডে প্র্যাকটিস করুন।
                </>
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  <strong>Viva Pronunciation Sounds:</strong> Watch{" "}
                  <code>/f/</code> vs <code>/p/</code>, <code>/v/</code> vs{" "}
                  <code>/bh/</code>, <code>/z/</code> vs <code>/j/</code>, and
                  silent <code>h</code> in <em>wh-</em> words during 5m
                  shadowing.
                </>
              ) : (
                <>
                  <strong>ভাইভা উচ্চারণ সতর্কতা:</strong> ৫ মিনিট শ্যাডোইংয়ের সময়{" "}
                  <code>/f/</code> বনাম <code>/p/</code>, <code>/v/</code> বনাম{" "}
                  <code>/bh/</code>, <code>/z/</code> বনাম <code>/j/</code> খেয়াল
                  রাখুন।
                </>
              )}
            </li>
          </ul>
        </section>
      </div>

      {/* SECTION 05: The 3 Emergency Survival Buttons */}
      <section className="card-crisp bg-[#FFFDF0] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            05 •{" "}
            {isEn
              ? "3 Emergency Survival Buttons (How You Survive All 10 Months)"
              : "১০ মাস টিকে থাকার ৩টি জরুরি সার্ভাইভাল বাটন (কখনো হাল ছাড়বেন না!)"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs leading-relaxed">
          <div className="p-3.5 bg-white border border-[#111111] space-y-1">
            <div className="font-extrabold text-[#111111]">
              {isEn
                ? "1. Busy / Sick Day → 10m Never-Miss-Zero"
                : "১. ব্যস্ত বা অসুস্থ দিন → 10m Never-Miss-Zero"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Click \"10m Never-Miss-Zero\" at the top right. It pauses new uploads, Khata drills, sentences & speaking—just clear your due FSRS flashcards (~10 min) and rest guilt-free!"
                : "খুব ব্যস্ত বা শরীর খারাপ থাকলে উপরে ডান পাশে \"10m Never-Miss-Zero\" বাটন চাপুন। সেদিন নতুন শব্দ, বাক্য বা স্পিকিং বন্ধ থাকবে—শুধু ১০ মিনিটে Due ফ্ল্যাশকার্ডগুলো শেষ করলেই আপনার স্মৃতি নিরাপদ থাকবে!"}
            </p>
          </div>

          <div className="p-3.5 bg-white border border-[#111111] space-y-1">
            <div className="font-extrabold text-[#111111]">
              {isEn
                ? "2. Missed 3–7 Days (Eid/Exams) → Backlog Recovery"
                : "২. ৩–৭ দিন গ্যাপ পড়লে (ঈদ/পরীক্ষা) → Backlog Recovery"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "NEVER click Reset All after Jan 1! Turn on \"Backlog Recovery\" (in yellow banner or Tab 03 Settings): it sets 0 new words + max 110 easiest cards/day so a full week's gap clears in 4–6 days."
                : "জানুয়ারি ১ শুরু হওয়ার পর কখনোই Reset All চাপবেন না! ৩–৭ দিন গ্যাপ পড়লে \"Backlog Recovery\" চালু করুন: এতে নতুন শব্দ ০ এবং দিনে সবচেয়ে সহজ সর্বোচ্চ ১১০টি কার্ড আসবে—৪–৬ দিনেই পুরো ব্যাকলগ পরিষ্কার হয়ে যাবে।"}
            </p>
          </div>

          <div className="p-3.5 bg-white border border-[#111111] space-y-1">
            <div className="font-extrabold text-[#111111]">
              {isEn
                ? "3. Forgot 4+ Times → Yellow Repair Card (Leech Surgery)"
                : "৩. একই শব্দ ৪+ বার ভুললে → Repair Card (Leech Surgery)"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "When the yellow \"Leech Surgery Needed\" bar appears on a card, stop failing it blindly! Click \"Repair Card\", attach a vivid personal Bangladesh picture, and rewrite a clearer sentence."
                : "কোনো কার্ড ৪ বারের বেশি ভুল হলে হলুদ \"Leech Surgery Needed\" বার দেখাবে। তখন অন্ধভাবে মুখস্থ না করে \"Repair Card\" চেপে নিজের জীবনের সাথে যুক্ত একটি স্পষ্ট বাংলাদেশি দৃশ্য ও সহজ বাক্য যোগ করুন।"}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 06: 10-Month Master Roadmap Table */}
      <section className="card-crisp bg-white p-5 space-y-3 overflow-x-auto">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
            06 •{" "}
            {isEn
              ? "Your 10-Month Master Calendar (Jan 1 → Day 300 • 2,100 Words)"
              : "১০ মাসের মাস্টার রোডম্যাপ (১ জানুয়ারি → ৩০০তম দিন • ২,১০০ শব্দ)"}
          </h3>
        </div>

        <table className="w-full text-xs text-left border-collapse border border-[#111111]">
          <thead className="bg-[#FBFBF8] border-b-2 border-[#111111] font-mono text-[10px] uppercase">
            <tr>
              <th className="p-2.5">{isEn ? "Phase" : "ধাপ"}</th>
              <th className="p-2.5">{isEn ? "Days" : "দিন"}</th>
              <th className="p-2.5">{isEn ? "Daily Words" : "দৈনিক নতুন শব্দ"}</th>
              <th className="p-2.5">{isEn ? "60m Split" : "৬০ মিনিটের ভাগ"}</th>
              <th className="p-2.5">{isEn ? "What to Collect in Khata" : "খাতায় কী সংগ্রহ করবেন"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4DF]">
            {BCS_PHASES.map((p) => {
              const bn = PHASE_BN_INFO[p.phaseNumber];
              const m = p.minutesSplit;
              return (
                <tr key={p.phaseNumber}>
                  <td className="p-2.5 font-bold whitespace-nowrap">
                    {isEn ? p.shortTitle : bn?.title ?? p.shortTitle}
                  </td>
                  <td className="p-2.5 font-mono whitespace-nowrap">
                    D{p.dayStart}–{p.dayEnd} ({p.monthsLabel})
                  </td>
                  <td className="p-2.5 font-mono whitespace-nowrap">
                    {isEn
                      ? `${p.dailyNewWords}w (${p.dailyActiveWords}A+${p.dailyReceptiveWords}R = ${p.dailyNewCards}c)`
                      : `${p.dailyNewWords}টি (${p.dailyActiveWords}A+${p.dailyReceptiveWords}R = ${p.dailyNewCards} কার্ড)`}
                  </td>
                  <td className="p-2.5 font-mono text-[11px] whitespace-nowrap text-[#15803D]">
                    {m.lfl}/{m.mfi}/{m.mfo}/{m.fd}m
                  </td>
                  <td className="p-2.5 text-[#52525B]">
                    {isEn ? p.focusText : bn?.focus ?? p.focusText}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
