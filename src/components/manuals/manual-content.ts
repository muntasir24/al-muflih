export type ManualSectionKey =
  | "ibadah"
  | "syllabus"
  | "exams"
  | "vocab"
  | "constitution";

export interface ManualStepItem {
  title: string;
  howTo: string;
  whyItHelps: string;
}

export interface ManualTipItem {
  doThis: string;
  avoidThis: string;
}

export interface SectionManualData {
  key: ManualSectionKey;
  badge: string;
  title: string;
  subtitle: string;
  oneLineGoal: string;
  whenToUse: string;
  steps: ManualStepItem[];
  proTips: ManualTipItem[];
}

export const SECTION_MANUALS: Record<ManualSectionKey, SectionManualData> = {
  ibadah: {
    key: "ibadah",
    badge: "SECTION 01 • IBADAH MANUAL",
    title: "Daily Ibadah & Al-Mu'minun Covenant Guide",
    subtitle: "Pure spiritual accountability — 100% separate from Study & Exams.",
    oneLineGoal:
      "Log your 5 Wakt Salah, Surah Al-Mu'minun (23:1–11) self-audit, daily Surahs/Duas, and Quran Tafseer playlists in under 2 minutes a day.",
    whenToUse:
      "After each Salah or right before sleep (logical day resets at 4:00 AM so late-night Tahajjud/Isha stays on today).",
    steps: [
      {
        title: "1. Mark Your 5 Wakt Salah Status",
        howTo:
          "Click Masjid ★, On-Time ✓, Qada, or Missed for Fajr, Dhuhr, Asr, Maghrib, and Isha. Live Aladhan prayer times & Tahajjud Last-Third window appear in the top banner.",
        whyItHelps:
          "Masjid & On-Time prayers build your Base Tier and push your Codeforces-style Ibadah Rating upward from 600.",
      },
      {
        title: "2. Answer the 8 Surah Al-Mu'minun (23:1–11) Questions",
        howTo:
          "Tap YES or NO honestly for each verse (Khushu, avoiding idle talk, 30-day Sadaqah lock, guarding gaze/trusts). Answers lock immediately to prevent accidental taps.",
        whyItHelps:
          "If you ever tap the wrong button by mistake, open Settings → Ibadah & Prayer Settings → Locked Answers to override it safely.",
      },
      {
        title: "3. Check Off Daily Surahs, Duas & Fasting",
        howTo:
          "Tick Surah Al-Mulk, Al-Baqarah last 2 verses, or your custom daily Adhkar. On Mondays, Thursdays, Ayyam al-Beed, or Fridays, use the Hijri Auto-Prompt bar.",
        whyItHelps:
          "Fasting & extra Sunnah items unlock the ★ BONUS TIER on your Ibadah Heatmap.",
      },
      {
        title: "4. Track Quran Tafseer YouTube Playlists",
        howTo:
          "Paste any YouTube Tafseer/Lecture playlist link once to import all episodes, then tick episodes off as you listen.",
        whyItHelps:
          "Keeps your Quranic understanding progressing steadily alongside daily Salah.",
      },
    ],
    proTips: [
      {
        doThis: "Use 'Never Miss Twice' — if you have an off day, hit Base Tier the very next day to keep your forgiving streak alive.",
        avoidThis: "Do not skip logging on a busy/travel day; switch Day Mode to Low Energy or Travel instead.",
      },
      {
        doThis: "Use the Monthly Sadaqah / Zakah 30-day lock once you give charity — it stays YES for 30 days automatically.",
        avoidThis: "Do not stress over perfection on Day 1; consistency beats one-day spikes on the Ibadah Rating Graph.",
      },
    ],
  },

  syllabus: {
    key: "syllabus",
    badge: "STUDY • SYLLABUS & UTTORON MANUAL",
    title: "Uttoron Course, Digest Tree & Daily Todo Guide",
    subtitle: "Topic Matters Only — no rigid hour quotas or countdown clocks.",
    oneLineGoal:
      "Track your Uttoron 53rd BCS lectures, tick off exact বিসিএস প্রিলি ডাইজেস্ট pages, and manage Today/Tomorrow study todos.",
    whenToUse:
      "Before class (1. Pre-Read), after class (2. 7PM Class & 3. 20-MCQ), and when finishing any Digest chapter.",
    steps: [
      {
        title: "1. Follow the 4-Stage Uttoron Lecture Pipeline",
        howTo:
          "In the '53rd BCS Uttoron Course' tab, click the Digest page chips (e.g. BL-01 pp. 104–115) to jump straight to that chapter, then tick 1. Pre-Read → 2. 7PM Class → 3. 20-MCQ → 4. FSRS and save your /20 score.",
        whyItHelps:
          "Every lecture also shows its Cognitive Triage tag (High-SRS vs Procedural Math Drill) so you never waste time making flashcards for math problems.",
      },
      {
        title: "2. Tick Chapters in the Digest Tree & Attach Notes",
        howTo:
          "Switch to 'Digest Tree & Daily Todos', click any chapter on the right tree, and press 'Tick Chapter Read'. You can also upload .html notes or paste YouTube playlists directly onto any chapter.",
        whyItHelps:
          "Parent subject percentages (Bangla 30, English 30, GK 75, Math 35, Academic 30) recalculate automatically from your ticked leaves.",
      },
      {
        title: "3. Push Today's Todos & Track Study Rating",
        howTo:
          "Click 'Push Today's Uttoron Plan to Daily Todos' or add custom Today/Tomorrow tasks. Unfinished past todos deduct points on the Study Rating Graph, or can be moved to Tomorrow in 1 click.",
        whyItHelps:
          "Your Study Rating Graph (starts at 600) and 16-week Study Heatmap reflect real completed topics, todos, exams, Vocab, and Constitution work.",
      },
      {
        title: "4. Jump Directly to Specialized Engines",
        howTo:
          "When you open Constitution/Govt System chapters (pp. 443–469), click the green 'Open Scientific Constitution Lab' bar; for Memorizing parts, click 'Open /vocab FSRS'.",
        whyItHelps:
          "Keeps your Digest progress and FSRS spaced repetition tightly connected.",
      },
    ],
    proTips: [
      {
        doThis: "Focus on finishing the day's Topic Deliverables — whether it takes 3h, 6h, or 8h.",
        avoidThis: "Avoid rebuilding the tree unless you want a fresh blueprint reset (your uploaded HTML/YT/MCQs are preserved, though).",
      },
      {
        doThis: "For Math & Mental Ability (14% SRS), solve 15–20 problems on paper first; only put recurring formulas/traps in FSRS.",
        avoidThis: "Never passively read Math chapters without pen-and-paper solving.",
      },
    ],
  },

  exams: {
    key: "exams",
    badge: "STUDY • AI MCQ, OMR & FSRS VAULT MANUAL",
    title: "Book Scanner, -0.50 OMR Runner & FSRS-6 Vault Guide",
    subtitle: "Turn physical Digest pages into timed OMR exams & spaced-repetition cards.",
    oneLineGoal:
      "Scan book pages with Free Gemini AI ($0), drill under real -0.50 negative marking, and let FSRS-6 resurface your mistakes right before you forget.",
    whenToUse:
      "After finishing a Digest chapter (Scan/Upload), on Daily/Weekly Exam days (Take Exam), and every morning for 15–25 minutes (Mistake Vault).",
    steps: [
      {
        title: "1. Scan Book Pages into the MCQ Bank (Upload & Bank Tab)",
        howTo:
          "Pick the matching chapter in the left Syllabus Tree, upload 1–3 photos of printed MCQs or info-pages, and click Extract (Free Gemini API, $0). Review the extracted items and save.",
        whyItHelps:
          "Zero image files are stored in the database — only clean JSON text, and duplicate questions are automatically blocked.",
      },
      {
        title: "2. Run Timed OMR Exams with -0.50 Negative Marking (Take Exam Tab)",
        howTo:
          "Choose a 1-Click Preset (Today's Pages, Daily Retention Mix 50/30/20, BCS Full 200Q, Uttoron Daily/Weekly/Monthly, PSC Non-Cadre, Bank AD -0.25, or Primary DPE). Mark questions you are 100% sure of or 50/50 on; skip blind guesses.",
        whyItHelps:
          "Wrong answers automatically enter your FSRS-6 Mistake Vault and can be tagged by root cause (Forgot Fact, Confused 2 Options, Silly Misread, Book Typo).",
      },
      {
        title: "3. Clear Due Cards in Mistake Vault (FSRS-6 @ 85% DR)",
        howTo:
          "Open 'Mistake Vault' → 'Due Today' (sorted by Ascending Retrievability — closest to forgetting first). Try to answer before clicking 'Reveal Answer', then grade honestly: Again / Hard / Good / Easy.",
        whyItHelps:
          "At 85% Desired Retention (w20=0.1542), FSRS-6 cuts ~26% of reviews compared to 90% while keeping deck-wide recall above 90%.",
      },
      {
        title: "4. Use Recovery Caps & Leech Surgery",
        howTo:
          "If you return from a break with 200+ due cards, click 'Cap 50', 'Cap 100', or 'Cap 200' to clear the backlog smoothly over 3 days. For 'Leeches (4+)', click 'Explain (Web)' or generate Parallel Universe contrast questions.",
        whyItHelps:
          "Prevents burnout and fixes look-alike confusion instead of brute-forcing the same mistake.",
      },
    ],
    proTips: [
      {
        doThis: "Follow Expected-Value Math: 100% sure (+1.00) & 50/50 (+0.25) = Mark; 1-of-3 (0.00) & Blind Guess (-0.125) = Strictly Skip.",
        avoidThis: "Never press 'Good' after peeking at the answer — honest 'Again' grades keep FSRS-6 accurate.",
      },
      {
        doThis: "Keep daily new FSRS enrollments under 15–25/day (Circuit Breaker triggers if >35/day or 220+ due).",
        avoidThis: "Avoid enrolling every easy MCQ into FSRS; enroll only Must-Know facts and real mistakes.",
      },
    ],
  },

  vocab: {
    key: "vocab",
    badge: "STUDY • SCIENTIFIC VOCABULARY MANUAL",
    title: "Anti-Interference FSRS Vocab & Written Lab Guide",
    subtitle: "30m Preli + 200m Compulsory Written English (20% of Final Merit) + 100m Viva.",
    oneLineGoal:
      "Master BCS/AWL/GRE words, prepositions, idioms, spellings & Bank analogies without look-alike confusion, then deploy them in Written sentences & translations.",
    whenToUse:
      "Daily FSRS & Drip (15 new/day), Pre-Sleep Pass (tonight's new/missed words), and Stage-2 Written Lab (once words reach 7-day stability).",
    steps: [
      {
        title: "1. Clear Daily FSRS & Anti-Interference Drip (Tab 1)",
        howTo:
          "Due reviews appear first (lowest retrievability first), followed by up to 15 new words. Words in Days 1–3 show Stage 1 Receptive Context (EN→BN + audio); Day 4+ (or Spelling traps) flip to Stage 2 Productive Cloze where you type the exact spelling.",
        whyItHelps:
          "Barcroft's TOPRA rule protects spelling from premature writing overload, and the Drip Queue blocks look-alike synforms (abjure/adjure) from entering the same week.",
      },
      {
        title: "2. Do the Quick Pre-Sleep Pass Before Bed",
        howTo:
          "Switch the mode pill to 'Pre-Sleep Pass' to do a fast 2-minute recall of today's newly learned and missed words right before sleeping.",
        whyItHelps:
          "Captures overnight NREM sleep-spindle consolidation (Mazza's Sleep-Sandwich effect).",
      },
      {
        title: "3. Deploy Mature (7d+) Words in Written Output Lab (Tab 2)",
        howTo:
          "Once words reach ≥7 days stability, write 3 BCS Sentences, BN↔EN Translation, Summary/Letter, or a 250-word Essay. Target word chips turn green automatically even if you use inflections (e.g. mitigate → mitigated).",
        whyItHelps:
          "2 uses promote a word to ★ Written Weapon, directly training your 200-mark Written English paper. Optional Free AI Coach scores your register /10.",
      },
      {
        title: "4. Drill Roots & -0.50/-0.25 Speed Tests (Tabs 3 & 4)",
        howTo:
          "Import custom words, paste bulk lists, or scan Digest pages in Tab 3. In Tab 4, study the 20 Greek/Latin roots + PSC Affix Matrix and run 15-Q Speed Drills (-0.50 BCS or -0.25 Bank AD).",
        whyItHelps:
          "One root unlocks 5–20 derivatives and trains PSC prefix/suffix & parts-of-speech questions.",
      },
    ],
    proTips: [
      {
        doThis: "Pronounce every word aloud (or click Speak) to activate the phonological loop, and keep Synonym/Antonym contrast locked until Stability ≥ 7d.",
        avoidThis: "Never study alphabetical lists or 6 synonyms for the same meaning on the same day.",
      },
      {
        doThis: "Balance Paul Nation's Four Strands: 25% Input (Daily Star/TBS) · 25% FSRS+Roots · 25% Written Output · 25% Speed Drills.",
        avoidThis: "Don't raise Desired Retention to 95%+ — keep it at 85% (working) or 90% (pre-exam).",
      },
    ],
  },

  constitution: {
    key: "constitution",
    badge: "STUDY • SCIENTIFIC CONSTITUTION MANUAL",
    title: "4-Block Constitution Palace & 2026 Verdicts Guide",
    subtitle: "Master 153 Articles, 7 Schedules, 17 Amendments & Dec 2026 SC Shifts.",
    oneLineGoal:
      "Replace linear 1–153 cramming with 14 Topic-Completion Slices, a 4-Block + 4-Station Memory Palace, FSRS-6 recall, and Blue-Ink Written outlines.",
    whenToUse:
      "Work through 1 Topic Slice at a time (Topic Matters Only), clear daily FSRS Constitution cards, and practice 1 Written 'Why?' outline per slice.",
    steps: [
      {
        title: "1. Clear Daily FSRS & Tick Your 14 Topic Slices (Tab 1)",
        howTo:
          "Type the Article/Schedule/Year in Bangla or English digits (e.g. '২৯', '29', or 'Art. 29') before revealing, or press Space and grade 1–4. Below the player, tick each slice's 4 deliverables: 1. Bare Text · 2. Cards · 3. MCQs · 4. Why?.",
        whyItHelps:
          "Cards affected by 2024–2026 Supreme Court judgments automatically show a red Dual-Status Alert comparing printed bdlaws text vs. operative law.",
      },
      {
        title: "2. Anchor Numbers in the 4-Block & Home Palace (Tab 2)",
        howTo:
          "Study the 4 Architectural Blocks (11 Parts + IXA) and test yourself with 'Test Blank-Page Recall'. Walk the 4-Station Home Palace (Front Gate 26–30 → Hallway 31–35 → Living Room 36–41 → Bedroom Safe 42–44) using the Random Cue Quiz.",
        whyItHelps:
          "Knowing each Part's range lets you eliminate 3 wrong options on unfamiliar Tier-3 articles (+0.25 to +1.00 EV).",
      },
      {
        title: "3. Master Trap-Pairs, 17 Amendments & Dec 2026 Verdicts (Tab 3)",
        howTo:
          "Run the 15-Q '-0.50' Interleaved Trap & 4-Block Range-Elimination Drill, and review Matrix A (e.g. Art. 17 FPSP vs Part III, 44 vs 102, 81 vs 87) and the Dec 2026 SC Tracker (Art. 96 SJC, 15th Amend partial void, 13th Amend Caretaker revival, Feb 2026 Referendum).",
        whyItHelps:
          "Separates operative SC law from the pending Jan 2027 18th Amendment Bill so outdated guidebooks never cost you marks.",
      },
      {
        title: "4. Practice 'Why?' Blue-Ink Written Outlines (Tabs 4 & 5)",
        howTo:
          "In Tab 4, pick a Code-005 Written theme and write a 3-sentence causal chain or 10-mark outline — cited Articles & cases (Art. 70, 96, Masdar, 15th) highlight in blue ink live. Use Tab 5 to scan Digest pp. 443–452.",
        whyItHelps:
          "Converts Preli article recall directly into high-scoring 200-mark Written Bangladesh Affairs answers.",
      },
    ],
    proTips: [
      {
        doThis: "Let question wording guide you on 15th Amendment items (bdlaws printed Art. 7B vs 2024–2026 SC strike-down).",
        avoidThis: "Never memorize Tier-3 articles (like 85, 86, 131) individually before Tier-1 & Tier-2 exceed 90% recall.",
      },
      {
        doThis: "Always state BOTH the printed statutory text and the 2024–2026 Appellate Division status in Written & Viva answers.",
        avoidThis: "Don't confuse the Feb 2026 Referendum (political mandate) with a self-executing Art. 142 Amending Act.",
      },
    ],
  },
};
