import {
  MATH_PHASES,
  MATH_SPIRAL_DAYS,
  WEEKLY_ROLE_SCHEDULE,
  type FluencyDeckKey,
  type FluencyFlashPrompt,
  type MathCampaignInfo,
  type MathMockKind,
  type MathMockLogDTO,
  type MathSyllabusClusterKey,
  type MathWeekSpec,
} from "./math-types";

/**
 * Complete 43-Week (10-Month) Weak-Baseline to Pro Roadmap
 * Faithfully encoded from Section 5 of `Strategy/53rd BCS Math Mastery Strategy.docx`.
 */
export const MATH_43_WEEK_LADDER: readonly MathWeekSpec[] = [
  // =========================================================================
  // PHASE 1 (Weeks 1–8 / Months 1–2): Foundational Remediation & Anxiety Reset
  // =========================================================================
  {
    weekNumber: 1,
    weeksBadge: "Week 01 • Month 1",
    phaseNumber: 1,
    mathFocusEn:
      "Day 1 Ungraded 50th BCS Preli Math+MA Diagnostic (45m, no calc). Fluency Boot Camp (tables 1–20, squares 1–30, cubes 1–15, primes 1–100, divisibility). NCTB Class 6 Ch 1 & Ch 3 (Natural Numbers, Fractions, Decimals, Signed Integers).",
    mathFocusBn:
      "দিন ১: ৫০তম বিসিএস প্রিলি গণিত+মানসিক দক্ষতা বেসলাইন টেস্ট। নামতা ১–২০, বর্গ ১–৩০, ঘন ১–১৫, মৌলিক সংখ্যা ১–১০০। ৬ষ্ঠ শ্রেণি অধ্যায় ১ ও ৩ (স্বাভাবিক সংখ্যা, ভগ্নাংশ, দশমিক ও পূর্ণসংখ্যা)।",
    maFocusEn:
      "Alphabet positional values (A=1..Z=26 + reverse 27−n pairs) & basic Number/Letter Series.",
    maFocusBn:
      "ইংরেজি বর্ণমালার অবস্থান (A=1..Z=26 ও বিপরীত জোড়া) এবং প্রাথমিক সংখ্যা ও বর্ণ ধারা।",
    deliverableEn:
      "Record cold Day-1 baseline score; open physical 1-Page Formula Notebook & 4-Code (K/C/S/T) Error Log.",
    nctbRef: "NCTB Class 6 Ch 1, 3",
    primaryClusters: ["c1_arithmetic", "ma2_numerical"],
  },
  {
    weekNumber: 2,
    weeksBadge: "Week 02 • Month 1",
    phaseNumber: 1,
    mathFocusEn:
      "NCTB Class 6 Ch 2 (Ratio & Percentage) + Class 7 Ch 1 (Square Roots by division/factorization, Rational & Irrational Numbers — pair with free Khan Academy Bangla) + Arithmetic Simplification (পাটিগাণিতিক সরলীকরণ: BODMAS, fraction/decimal chains, vinculum).",
    mathFocusBn:
      "৬ষ্ঠ শ্রেণি অধ্যায় ২ (অনুপাত ও শতকরা) + ৭ম শ্রেণি অধ্যায় ১ (বর্গমূল, মূলদ ও অমূলদ সংখ্যা — খান একাডেমি বাংলাসহ)।",
    maFocusEn:
      "Number Series mastery: 1st Difference, Double-Difference & Interleaved Two-Row methods.",
    maFocusBn:
      "সংখ্যা ধারা: ১ম পার্থক্য, ডাবল-ডিফারেন্স ও একান্তর (বিজোড়/জোড়) সারি পদ্ধতি।",
    deliverableEn:
      "Solve 20 fraction, decimal, square-root, and percentage items manually at ≥90% accuracy.",
    nctbRef: "NCTB Class 6 Ch 2; Class 7 Ch 1",
    primaryClusters: ["c1_arithmetic", "ma2_numerical"],
  },
  {
    weekNumber: 3,
    weeksBadge: "Week 03 • Month 1",
    phaseNumber: 1,
    mathFocusEn:
      "NCTB Class 7 Ch 2 (Proportion, Unitary Method, Profit & Loss, Marked Price & Successive Discount rules).",
    mathFocusBn:
      "৭ম শ্রেণি অধ্যায় ২ (সমানুপাত, ঐকিক নিয়ম, লাভ-ক্ষতি ও ক্রমিক ছাড়ের নিয়ম)।",
    maFocusEn:
      "Verbal Analogies & Odd-One-Out Classification (state exact bridge sentence aloud BEFORE reading options).",
    maFocusBn:
      "শব্দ সাদৃশ্য (Analogy) ও বিজোড় শব্দ বাছাই (অপশন দেখার আগেই মনে মনে সম্পর্কের বাক্য তৈরি করুন)।",
    deliverableEn:
      "Create 1-page Formula & Trap Sheet for Percentage, Successive Change & Profit-Loss.",
    nctbRef: "NCTB Class 7 Ch 2",
    primaryClusters: ["c1_arithmetic", "ma1_verbal"],
  },
  {
    weekNumber: 4,
    weeksBadge: "Week 04 • Month 1",
    phaseNumber: 1,
    mathFocusEn:
      "NCTB Class 8 Ch 1 & Ch 2 (Ex 2.1–2.2): Number Patterns, Simple Interest (I = Prn), Compound Principal C = P(1+r)ⁿ, and Simple vs. Compound 2-year/3-year difference.",
    mathFocusBn:
      "৮ম শ্রেণি অধ্যায় ১ ও ২ (অনুশীলনী ২.১–২.২): প্যাটার্ন, সরল মুনাফা (I = Prn), চক্রবৃদ্ধি মূলধন ও সরল-চক্রবৃদ্ধি মুনাফার পার্থক্য।",
    maFocusEn:
      "Coding–Decoding & Letter-Shift Patterns (write clean alphabet shift grids on paper).",
    maFocusBn:
      "কোডিং-ডিকোডিং ও বর্ণ স্থানান্তর প্যাটার্ন (কাগজে পরিষ্কার শিফট গ্রিড লিখে সমাধান)।",
    deliverableEn:
      "Master 10th–45th BCS Preli arithmetic questions on Interest & Profit-Loss + Month 1 review.",
    nctbRef: "NCTB Class 8 Ch 1, 2",
    primaryClusters: ["c1_arithmetic", "ma1_verbal", "ma2_numerical"],
  },
  {
    weekNumber: 5,
    weeksBadge: "Week 05 • Month 2",
    phaseNumber: 1,
    mathFocusEn:
      "NCTB Class 7 Ch 4–6 & Class 8 Ch 4 (Ex 4.1–4.4): Algebraic operations, square/cube identities, value determination (x + 1/x -> x² + 1/x², x³ + 1/x³), middle-term factorization & algebraic fractions.",
    mathFocusBn:
      "৭ম শ্রেণি অধ্যায় ৪–৬ ও ৮ম শ্রেণি অধ্যায় ৪ (৪.১–৪.৪): বীজগণিতীয় বর্গ ও ঘনের সূত্র, মান নির্ণয় (x + 1/x), উৎপাদকে বিশ্লেষণ ও বীজগণিতীয় ভগ্নাংশ।",
    maFocusEn:
      "Mirror Image (symmetric: A,H,I,M,O,T,U,V,W,X,Y) & Water Image (B,C,D,E,H,I,K,O) reflection rules.",
    maFocusBn:
      "আয়না প্রতিবিম্ব (AHIMOTUVWXY) ও পানির প্রতিবিম্ব (BCDEHIKO) প্রতিসাম্য নিয়ম (MOTOR / OTTO টাইপ)।",
    deliverableEn:
      "Run timed Interleaved Test: 25 Math + 15 MA MCQs in 45 minutes (zero calculator).",
    nctbRef: "NCTB Class 7 Ch 4–6; Class 8 Ch 4",
    primaryClusters: ["c2_algebra", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 6,
    weeksBadge: "Week 06 • Month 2",
    phaseNumber: 1,
    mathFocusEn:
      "NCTB Class 6 Ch 5, Class 7 Ch 7 & Class 8 Ch 6 (Ex 6.1–6.2): Simple Linear Equations & Two-Variable Simultaneous Equations (father-son age, 2-digit numbers, fraction problems).",
    mathFocusBn:
      "৬ষ্ঠ অধ্যায় ৫, ৭ম অধ্যায় ৭ ও ৮ম অধ্যায় ৬ (৬.১–৬.২): সরল সমীকরণ ও সহসমীকরণ (পিতা-পুত্রের বয়স, দুই অঙ্কের সংখ্যা ও ভগ্নাংশের অঙ্ক)।",
    maFocusEn:
      "Blood Relations using Schematic Generation Trees (same generation horizontal, parents up, children down).",
    maFocusBn:
      "রক্তের সম্পর্ক নির্ণয়: পেন্সিলে প্রজন্ম-ট্রি ডায়াগ্রাম এঁকে সমাধান (অনুমান নয়)।",
    deliverableEn:
      "Write 4 full BPSC Written-format age/fraction solutions with 'দেওয়া আছে / প্রশ্নমতে'.",
    nctbRef: "NCTB Class 6 Ch 5; Class 7 Ch 7; Class 8 Ch 6",
    primaryClusters: ["c2_algebra", "ma3_problem_solving"],
  },
  {
    weekNumber: 7,
    weeksBadge: "Week 07 • Month 2",
    phaseNumber: 1,
    mathFocusEn:
      "NCTB Class 6 Ch 6, Class 7 Ch 8–10, Class 8 Ch 8–9: Parallel lines, transversal angles, triangles, quadrilaterals & Pythagoras' Theorem.",
    mathFocusBn:
      "৬ষ্ঠ অধ্যায় ৬, ৭ম অধ্যায় ৮–১০, ৮ম অধ্যায় ৮–৯: সমান্তরাল সরলরেখা, কোণ, ত্রিভুজ, চতুর্ভুজ ও পিথাগোরাসের উপপাদ্য।",
    maFocusEn:
      "Direction & Distance puzzles (N-S-E-W net coordinate vectors + Pythagorean triples 3-4-5, 5-12-13, 8-15-17).",
    maFocusBn:
      "দিক ও দূরত্ব নির্ণয় (উত্তর-দক্ষিণ-পূর্ব-পশ্চিম স্থানাঙ্ক চিত্র ও ৩-৪-৫, ৫-১২-১৩ পিথাগোরাস ত্রয়ী)।",
    deliverableEn:
      "Draw clean pencil schematic figures for every direction & geometry question.",
    nctbRef: "NCTB Class 7 Ch 8–10; Class 8 Ch 8–9",
    primaryClusters: ["c4_geometry_trig_coord", "ma3_problem_solving"],
  },
  {
    weekNumber: 8,
    weeksBadge: "Week 08 • Month 2 Exit Gate",
    phaseNumber: 1,
    mathFocusEn:
      "NCTB Class 8 Ch 3, 7, 10, 11: Basic Measurement (pond bank, tank volume), Intro to Sets & Venn Diagrams, Circle Basics, Data Averages + Phase 1 Interleaved Consolidation.",
    mathFocusBn:
      "৮ম শ্রেণি অধ্যায় ৩, ৭, ১০, ১১: পরিমাপ (পুকুর পাড়, চৌবাচ্চা), সেট ও ভেনচিত্র পরিচিতি, বৃত্তের প্রাথমিক ধারণা ও গড় + ধাপ ১ চূড়ান্ত রিভিশন।",
    maFocusEn:
      "Clocks (θ = |11M − 60H|/2; reflex প্রবৃদ্ধ vs. acute angle!) & Calendars (leap year 4/400 rule, mod-7 odd-day shifts).",
    maFocusBn:
      "ঘড়ির কাঁটার কোণ (θ = |11M − 60H|/2; প্রবৃদ্ধ কোণ বনাম সূক্ষ্মকোণ ফাঁদ!) ও ক্যালেন্ডার (লিপ ইয়ার ৪/৪০০ নিয়ম ও mod-7 দিন গণনা)।",
    deliverableEn:
      "PHASE 1 EXIT GATE: Score ≥85% (17/20) on mixed Class 6–8 Math + ≥11/15 on MA drill without calculator.",
    nctbRef: "NCTB Class 8 Ch 3, 7, 10, 11",
    primaryClusters: [
      "c1_arithmetic",
      "c4_geometry_trig_coord",
      "c5_sets_comb_prob_stats",
      "ma3_problem_solving",
    ],
  },

  // =========================================================================
  // PHASE 2 (Weeks 9–26 / Months 3–6): Core Preli + Written Engine (Gen Math)
  // =========================================================================
  {
    weekNumber: 9,
    weeksBadge: "Week 09 • Month 3",
    phaseNumber: 2,
    mathFocusEn:
      "NCTB Class 9–10 Gen Math Ch 1 (Real Numbers, rational/irrational proofs, repeating decimals) & Ch 11 (Algebraic Ratio & Proportion: componendo-dividendo) + Complex Numbers (জটিল সংখ্যা: i² = −1, a + bi form, conjugate, modulus, powers of i).",
    mathFocusBn:
      "নবম–দশম সাধারণ গণিত অধ্যায় ১ (বাস্তব সংখ্যা, পৌনঃপুনিক দশমিক) ও অধ্যায় ১১ (বীজগণিতীয় অনুপাত ও সমানুপাত: যোজন-বিয়োজন)।",
    maFocusEn:
      "Ranking & Queue Position puzzles (Total = Top + Bottom − 1; swaps & overlapping queues).",
    maFocusBn:
      "সারিতে অবস্থান নির্ণয় (মোট = উপর + নিচ − ১; স্থান বিনিময় ও ওভারল্যাপ পাজল)।",
    deliverableEn:
      "Switch Block 1 (Min 0–10) permanently to Blank-Sheet Formula Retrieval + write 2 full 5-mark Written solutions.",
    nctbRef: "Gen Math Ch 1, 11",
    primaryClusters: ["c1_arithmetic", "ma3_problem_solving"],
  },
  {
    weekNumber: 10,
    weeksBadge: "Week 10 • Month 3",
    phaseNumber: 2,
    mathFocusEn:
      "Arithmetic Written & Preli Consolidation (2–3 reps/type from Khairul's): Time & Work, Pipes & Cisterns, Boat & Stream, Train & Relative Speed, LCM/GCD of fractions.",
    mathFocusBn:
      "পাটিগণিত প্রিলি ও লিখিত সমন্বয়: কাজ ও সময়, নল ও চৌবাচ্চা, নৌকা ও স্রোত, ট্রেন ও আপেক্ষিক বেগ, ভগ্নাংশের ল.সা.গু ও গ.সা.গু।",
    maFocusEn:
      "Linear & Circular Seating Arrangements (facing center vs. outward left/right schematics).",
    maFocusBn:
      "সরলরৈখিক ও বৃত্তাকার আসন বিন্যাস (কেন্দ্রমুখী বাম/ডান পেন্সিল ডায়াগ্রাম)।",
    deliverableEn:
      "Solve all 35th–50th BCS Preli & Written Arithmetic questions cleanly step-by-step.",
    nctbRef: "Gen Math Ch 1, 11 + 35th–50th BCS Arithmetic",
    primaryClusters: ["c1_arithmetic", "ma3_problem_solving"],
  },
  {
    weekNumber: 11,
    weeksBadge: "Week 11 • Month 3",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 3 (Ex 3.1–3.2): Square & Cubic Algebraic Expressions, higher-power value determination (x⁵ + 1/x⁵, reciprocal radicals x = √3 + √2).",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৩ (৩.১–৩.২): বর্গ ও ঘন সংবলিত বীজগণিতীয় রাশি এবং উচ্চতর মান নির্ণয় (x = √3 + √2 ও x⁵ + 1/x⁵)।",
    maFocusEn:
      "Syllogisms & Logical Deduction Part 1: Universal & particular Venn diagrams (All A are B, Some B are C).",
    maFocusBn:
      "ন্যায়ানুমান (Syllogism) পর্ব ১: ভেনচিত্রের সাহায্যে All / Some যুক্তিবাক্য যাচাই।",
    deliverableEn:
      "Create 1-page Formula & Trap Sheet for Algebraic Identities & Reciprocal Radicals.",
    nctbRef: "Gen Math Ch 3 (3.1–3.2)",
    primaryClusters: ["c2_algebra", "ma1_verbal"],
  },
  {
    weekNumber: 12,
    weeksBadge: "Week 12 • Month 3",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 3 (Ex 3.3–3.4): Factorization mastery — middle-term, cubic grouping, cyclic expressions & Remainder/Factor Theorem zero-finding.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৩ (৩.৩–৩.৪): উৎপাদকে বিশ্লেষণ ও ভাগশেষ/উৎপাদক উপপাদ্যের প্রয়োগ।",
    maFocusEn:
      "Syllogisms Part 2: Disjoint/negative sets ('No A is B', 'Some A are not B' — tested in 51st BCS) & Statement-Conclusion.",
    maFocusBn:
      "ন্যায়ানুমান পর্ব ২: ঋণাত্মক ভেনচিত্র ('কোনো A, B নয়') ও উক্তি-সিদ্ধান্ত বিশ্লেষণ।",
    deliverableEn:
      "Solve 15 Preli factorization & identity MCQs in 14 minutes without calculator.",
    nctbRef: "Gen Math Ch 3 (3.3–3.4)",
    primaryClusters: ["c2_algebra", "ma1_verbal"],
  },
  {
    weekNumber: 13,
    weeksBadge: "Week 13 • Month 3",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 3 (Ex 3.5): Real-life Algebraic Word Applications (work, cost, profit-loss, investment, and mixture formulas in Written format).",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৩ (৩.৫): বাস্তব সমস্যায় বীজগণিতীয় সূত্র গঠন ও লিখিত সমাধান।",
    maFocusEn:
      "Statement–Assumption & Cause–Effect verbal reasoning (never inject outside GK assumptions) + Speciality determination (বিশেষত্ব নির্ণয়) and Decision making & judgment (সিদ্ধান্ত গ্রহণ ও বিচার দক্ষতা).",
    maFocusBn:
      "উক্তি ও পূর্বধারণা (Assumption): বাইরের ধারণা না মিশিয়ে কেবল প্রদত্ত তথ্যের ভিত্তিতে সিদ্ধান্ত।",
    deliverableEn:
      "Solve 12 Preli algebra MCQs in 12 min + write 4 full Written Ch 3 proofs/word solutions.",
    nctbRef: "Gen Math Ch 3 (3.5)",
    primaryClusters: ["c2_algebra", "ma1_verbal"],
  },
  {
    weekNumber: 14,
    weeksBadge: "Week 14 • Month 4",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 5 (Ex 5.1–5.2): One-Variable Linear, Fractional & Quadratic Equations, extraneous root checks, and quadratic word setups.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৫ (৫.১–৫.২): এক চলকবিশিষ্ট সরল ও দ্বিঘাত সমীকরণ এবং অবান্তর মূল যাচাই।",
    maFocusEn:
      "Numerical Missing Grids & Matrix Number Puzzles (row-wise vs. column-wise arithmetic operations) + fractions & decimals, fraction-ratio items, square root & cube root, number concepts (primes, divisibility, parity).",
    maFocusBn:
      "সংখ্যার শূন্যস্থান ও ম্যাট্রিক্স পাজল (সারি ও কলামভিত্তিক গাণিতিক সম্পর্ক নির্ণয়)।",
    deliverableEn:
      "Write 2 Written-format fractional/quadratic equation solutions with root verification.",
    nctbRef: "Gen Math Ch 5",
    primaryClusters: ["c2_algebra", "ma2_numerical"],
  },
  {
    weekNumber: 15,
    weeksBadge: "Week 15 • Month 4 Checkpoint",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 12 (Ex 12.1–12.4): Two-Variable Simultaneous Equations (consistency ratios a₁/a₂ vs b₁/b₂, substitution, elimination, cross-multiplication & word setups) + Three-Variable Systems (তিন চলকবিশিষ্ট সমীকরণ) and Simple & Binomial Equations (সরল ও দ্বিপদী সমীকরণ such as xⁿ ± a = 0).",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ১২ (১২.১–১২.৪): দুই চলকবিশিষ্ট সরল সহসমীকরণ (সমাধানযোগ্যতার অনুপাত, বজ্রগুণন ও বাস্তব প্রয়োগ)।",
    maFocusEn:
      "Magic Squares, Operator Substitutions ('+' means '×'...) & Animal Heads/Legs quick equations + logical position of numbers inside figures (চিত্রে সংখ্যার যৌক্তিক অবস্থান) and equation-based number problems.",
    maFocusBn:
      "ম্যাজিক বর্গ, চিহ্ন পরিবর্তন পাজল ও মাথা-পায়ের সংখ্যার দ্রুত সমীকরণ।",
    deliverableEn:
      "MONTH 3/4 CHECKPOINT: Timed 35-mark Preli Math+MA mock (Target: ≥20.0/35 net after −0.50 penalty).",
    nctbRef: "Gen Math Ch 12",
    primaryClusters: ["c2_algebra", "ma2_numerical"],
  },
  {
    weekNumber: 16,
    weeksBadge: "Week 16 • Month 4",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 4 (Ex 4.1): Laws of Exponents, zero/negative/fractional indices, indicial simplifications & base-equating Written equations.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৪ (৪.১): সূচকের সূত্রাবলি, ভগ্নাংশ/ঋণাত্মক সূচক ও সূচকীয় সমীকরণ সমাধান।",
    maFocusEn:
      "Spelling & Language Part 1A: High-frequency Bangla Academy Pramit Banan traps (প্রতীতি, বিভীষিকা, সমীচীন, মুমূর্ষু).",
    maFocusBn:
      "বানান ও ভাষা ১ক: বাংলা একাডেমি প্রমিত বাংলা বানানের নিয়ম ও বিসিএস বানান ফাঁদ।",
    deliverableEn:
      "Create 1-page Exponent & Indicial Identity Sheet + solve 35th–50th Preli exponent MCQs.",
    nctbRef: "Gen Math Ch 4 (4.1)",
    primaryClusters: ["c3_exp_log_series", "ma6_spelling_lang"],
  },
  {
    weekNumber: 17,
    weeksBadge: "Week 17 • Month 4",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 4 (Ex 4.2): Logarithms — product/quotient/power/base-change laws (log_a b × log_b a = 1), logarithmic equations without a scientific calculator.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৪ (৪.২): লগারিদমের সূত্র, ভিত্তি পরিবর্তন ও সায়েন্টিফিক ক্যালকুলেটর ছাড়া লগ সমীকরণ সমাধান।",
    maFocusEn:
      "Spelling & Language Part 1B: Bangla punctuation rules (ড্যাশ vs কোলন), scrambled Bangla letters & proverbs + word and sentence formation (শব্দ ও বাক্য গঠন).",
    maFocusBn:
      "বানান ও ভাষা ১খ: বাংলা বিরামচিহ্ন (ড্যাশ বনাম কোলন), এলোমেলো বর্ণ সাজিয়ে শব্দ গঠন ও প্রবাদ।",
    deliverableEn:
      "Solve all 35th–50th BCS Preli & Written Exponent + Logarithm questions unaided.",
    nctbRef: "Gen Math Ch 4 (4.2)",
    primaryClusters: ["c3_exp_log_series", "ma6_spelling_lang"],
  },
  {
    weekNumber: 18,
    weeksBadge: "Week 18 • Month 5",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 13 (Ex 13.1–13.2): Finite Series — Arithmetic Progression (AP n-th term & sum), Geometric Progression (GP), sum of natural squares/cubes, salary/installment Written applications.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ১৩ (১৩.১–১৩.২): সসীম ধারা — সমান্তর ও গুণোত্তর ধারা, স্বাভাবিক সংখ্যার বর্গ/ঘনের সমষ্টি।",
    maFocusEn:
      "Mixed Alphanumeric & GP/AP Series traps in Mental Ability papers + sum of series determination (ধারার সমষ্টি নির্ণয়).",
    maFocusBn:
      "মানসিক দক্ষতায় সংমিশ্রিত সংখ্যা-বর্ণ ধারা ও গুণোত্তর ধারার দ্রুত সমাধান।",
    deliverableEn:
      "Acquire 1 Written Math Companion (Ashraful's Cocktail or Oracle Written Math) for Month 5+ Written presentation.",
    nctbRef: "Gen Math Ch 13",
    primaryClusters: ["c3_exp_log_series", "ma2_numerical"],
  },
  {
    weekNumber: 19,
    weeksBadge: "Week 19 • Month 5",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 2 (Ex 2.1): Sets — set-builder vs. tabular form, Power Set (2ⁿ), Proper Subsets (2ⁿ − 1), De Morgan's laws, Cartesian products.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ২ (২.১): সেট গঠন ও তালিকা পদ্ধতি, শক্তি সেট (2ⁿ), প্রকৃত উপসেট (2ⁿ − 1) ও ডি মরগানের সূত্র।",
    maFocusEn:
      "Spelling & Language Part 2A: High-frequency BCS English spelling traps (Rendezvous, Dilettante, Questionnaire, Bureaucracy) + sentence classification (বাক্য প্রকরণ) in Bangla & English.",
    maFocusBn:
      "বানান ও ভাষা ২ক: বিসিএস মানসিক দক্ষতায় আসা ইংরেজি বানান ফাঁদ (Module 01 Vocab-এর সাথে সমন্বয়)।",
    deliverableEn:
      "Create 1-page Set Identities & Subset Trap Sheet (empty set vs {∅}).",
    nctbRef: "Gen Math Ch 2 (2.1)",
    primaryClusters: ["c5_sets_comb_prob_stats", "ma6_spelling_lang"],
  },
  {
    weekNumber: 20,
    weeksBadge: "Week 20 • Month 5",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 2 (Ex 2.2) + 2-Set & 3-Set Venn Diagrams (inclusion-exclusion Written word problems) & Relations/Functions intro.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ২ (২.২): ২-সেট ও ৩-সেট ভেনচিত্রের লিখিত সমস্যা এবং অন্বয় ও ফাংশন।",
    maFocusEn:
      "Spelling & Language Part 2B: English synonyms/antonyms & formal usage in Mental Ability papers (add to 3-page MA Language Sheet) + meaning comprehension & correct-word selection (ভাবার্থ অনুধাবন ও সঠিক শব্দ).",
    maFocusBn:
      "বানান ও ভাষা ২খ: মানসিক দক্ষতার ইংরেজি সমার্থক/বিপরীত শব্দ ও ৩-পৃষ্ঠার ভাষা শিটে সংকলন।",
    deliverableEn:
      "Solve 46th, 47th & 50th BCS Written Set/Venn questions with clean pencil Venn diagrams.",
    nctbRef: "Gen Math Ch 2 (2.2)",
    primaryClusters: ["c5_sets_comb_prob_stats", "ma6_spelling_lang"],
  },
  {
    weekNumber: 21,
    weeksBadge: "Week 21 • Month 5",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 6 (Lines, Angles, Triangles, Congruence & Inequality theorems): Master Core Geometry Theorems #01–#07 with logical deduction (never rote-memorize).",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৬ (রেখা, কোণ ও ত্রিভুজ): মূল জ্যামিতি উপপাদ্য #০১–#০৭ যুক্তি বুঝে চিত্রসহ অনুশীলন।",
    maFocusEn:
      "Spatial Relations Part 1A: Systematic Triangle & Square/Rectangle Counting in subdivided figures + Coordinate System (স্থানাঙ্ক ব্যবস্থা: grid positions & movements).",
    maFocusBn:
      "স্থানাঙ্ক সম্পর্ক ১ক: জটিল চিত্রে ত্রিভুজ ও বর্গ/আয়তক্ষেত্র গণনার নিয়মতান্ত্রিক সূত্র।",
    deliverableEn:
      "Start your '20 Core Geometry Theorems Sketchbook' (Theorems #01–#07 drawn in pencil).",
    nctbRef: "Gen Math Ch 6",
    primaryClusters: ["c4_geometry_trig_coord", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 22,
    weeksBadge: "Week 22 • Month 6",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 8 (Circles — chord, arc, central vs. inscribed angles, semicircle 90°, cyclic quadrilateral, tangents): Master Core Geometry Theorems #08–#16.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৮ (বৃত্ত — জ্যা, কেন্দ্রস্থ ও বৃত্তস্থ কোণ, বৃত্তস্থ চতুর্ভুজ ও স্পর্শক): উপপাদ্য #০৮–#১৬।",
    maFocusEn:
      "Spatial Relations Part 1B: Cube Cutting & Painted-Face formulas (64-cube problem from 47th Written MA: 8, 12(n−2), 6(n−2)², (n−2)³) & Dice opposite faces.",
    maFocusBn:
      "স্থানাঙ্ক সম্পর্ক ১খ: রঙিন ঘনক কাটা (৪৭তম লিখিত ৬৪-ঘনক অঙ্ক) ও ছক্কার বিপরীত তল নির্ণয়।",
    deliverableEn:
      "Add Circle Theorems #08–#16 to Sketchbook + solve 35th–50th Preli/Written circle angle problems.",
    nctbRef: "Gen Math Ch 8",
    primaryClusters: ["c4_geometry_trig_coord", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 23,
    weeksBadge: "Week 23 • Month 6",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 14 (Ratio, Similarity & Symmetry) & Ch 15 (Area-Related Theorems & Pythagoras): Complete Core Geometry Theorems #17–#20.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ১৪ (অনুপাত, সদৃশতা ও প্রতিসাম্য) ও অধ্যায় ১৫ (ক্ষেত্রফল সম্পর্কিত উপপাদ্য): উপপাদ্য #১৭–#২০ সম্পন্ন।",
    maFocusEn:
      "Paper Folding, Paper Punching & Embedded Hidden Shapes visualization + Geometric problems (জ্যামিতিক সমস্যা: perimeter, area, angles with pencil sketch).",
    maFocusBn:
      "কাগজ ভাঁজ ও ছিদ্র করা (Paper Folding/Cutting) এবং লুকানো জ্যামিতিক আকৃতি খুঁজে বের করা।",
    deliverableEn:
      "Complete all 20 Core Geometry Theorems in Sketchbook (20/20 checked!).",
    nctbRef: "Gen Math Ch 14, 15",
    primaryClusters: ["c4_geometry_trig_coord", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 24,
    weeksBadge: "Week 24 • Month 6",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 16 (Ex 16.1–16.2): Plane Mensuration — triangles (equilateral, isosceles, Heron's formula), rectangles, squares, rhombus, trapezium, regular polygons.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ১৬ (১৬.১–১৬.২): সমতলীয় পরিমিতি — ত্রিভুজ, চতুর্ভুজ, রম্বস, ট্রাপিজিয়াম ও সুষম বহুভুজের ক্ষেত্রফল।",
    maFocusEn:
      "Abstract Reasoning Part 1: Non-verbal 4-step & 5-step figure series (isolate 1 rule at a time: rotation angle, count, shading) + Relevant-Figure Selection (প্রাসঙ্গিক চিত্র বাছাই).",
    maFocusBn:
      "বিমূর্ত যুক্তি ১: চিত্র ধারা (একবারে ১টি নিয়ম আলাদা করুন: ঘূর্ণন কোণ, সংখ্যা বা শেডিং)।",
    deliverableEn:
      "Create 1-page Plane Mensuration Formula Sheet + write 2 full 5-mark Written mensuration solutions.",
    nctbRef: "Gen Math Ch 16 (16.1–16.2)",
    primaryClusters: ["c4_geometry_trig_coord", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 25,
    weeksBadge: "Week 25 • Month 6",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 16 (Ex 16.3–16.4): Circle sectors/segments & Solid Mensuration (rectangular solids, cubes, cylinders, cones, spheres — Higher Math Ch 13 overlap).",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ১৬ (১৬.৩–১৬.৪): বৃত্তকলা ও ঘনবস্তুর পরিমিতি (আয়তাকার ঘনবস্তু, সিলিন্ডার, কোণক ও গোলক)।",
    maFocusEn:
      "Abstract Reasoning Part 2: 3×3 Raven-style Figure Matrices (row/column XOR, superpositions & rotation).",
    maFocusBn:
      "বিমূর্ত যুক্তি ২: ৩×৩ চিত্র ম্যাট্রিক্স সমাধান কৌশল।",
    deliverableEn:
      "Create 1-page Circle & Solid Volume/Surface Formula Sheet.",
    nctbRef: "Gen Math Ch 16 (16.3–16.4); HM Ch 13",
    primaryClusters: ["c4_geometry_trig_coord", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 26,
    weeksBadge: "Week 26 • Month 6 Exit Gate",
    phaseNumber: 2,
    mathFocusEn:
      "Gen Math Ch 17 (Statistics: Mean, Median, Mode, Mean Deviation — tested in 50th Preli!) + Midpoint Full Phase 1–2 Interleaved Revision Week.",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ১৭ (পরিসংখ্যান: গড়, মধ্যক, প্রচুরক ও গড় ব্যবধান — ৫০তম প্রিলি!) + মাস ১–৬ পূর্ণাঙ্গ মিক্সড রিভিশন।",
    maFocusEn:
      "Mixed 6-Domain Mental Ability Timed Sweep (15 Preli MCQs in 12m; 25 Written MCQs in 25m).",
    maFocusBn:
      "৬টি ডোমেইনের মিশ্র মানসিক দক্ষতা টাইমড টেস্ট।",
    deliverableEn:
      "PHASE 2 EXIT GATE: Preli Math ≥13/20, Preli MA ≥11/15, and 60m Half-Length Written Math (5 Qs) ≥32/50.",
    nctbRef: "Gen Math Ch 17 + Phase 1–2 Review",
    primaryClusters: [
      "c5_sets_comb_prob_stats",
      "c1_arithmetic",
      "c2_algebra",
      "c4_geometry_trig_coord",
    ],
  },

  // =========================================================================
  // PHASE 3 (Weeks 27–34 / Months 7–8): Higher Math, Trig & Combinatorics
  // =========================================================================
  {
    weekNumber: 27,
    weeksBadge: "Week 27 • Month 7",
    phaseNumber: 3,
    mathFocusEn:
      "Gen Math Ch 9 (Ex 9.1–9.2): Trigonometric Ratios, fundamental identities (sin²θ + cos²θ = 1, sec²θ − tan²θ = 1), exact angles 0°..90° + Higher Math Ch 8 (Radians & ASTC Quadrant Signs).",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ৯ (৯.১–৯.২): ত্রিকোণমিতিক অনুপাত, অভেদাবলি, ০°–৯০° কোণের মান + উচ্চতর গণিত অধ্যায় ৮ (রেডিয়ান ও চতুর্ভাগ চিহ্ন)।",
    maFocusEn:
      "Mechanical Reasoning Part 1A: Force Division Principle (বল বিভাজন নীতি: splitting a load between supports/ropes) + Levers (Class 1/2/3) & Balance Torque (W₁ × d₁ = W₂ × d₂).",
    maFocusBn:
      "যান্ত্রিক দক্ষতা ১ক: লিভার ও ভারসাম্য টর্ক সূত্র (W₁ × d₁ = W₂ × d₂)।",
    deliverableEn:
      "Automate exact trig ratios (0°, 30°, 45°, 60°, 90°) and √2 ≈ 1.414, √3 ≈ 1.732 for basic-calculator Written exams.",
    nctbRef: "Gen Math Ch 9; Higher Math Ch 8",
    primaryClusters: ["c4_geometry_trig_coord", "ma5_mechanical"],
  },
  {
    weekNumber: 28,
    weeksBadge: "Week 28 • Month 7",
    phaseNumber: 3,
    mathFocusEn:
      "Gen Math Ch 10 (Distance & Height: elevation/depression, broken tree, river width, two-angle tan setups) + Law of Cosines for diverging-road problems (120°/135°).",
    mathFocusBn:
      "সাধারণ গণিত অধ্যায় ১০ (দূরত্ব ও উচ্চতা: উন্নতি/অবনতি কোণ, ভাঙা গাছ, নদীর বিস্তার) + ১২০°/১৩৫° রাস্তার কোসাইন সূত্র।",
    maFocusEn:
      "Mechanical Reasoning Part 1B: Simple Machines vs Complex Machines (সরল ও জটিল যন্ত্র: inclined plane, wedge, screw, wheel & axle) + Machine Parts & Tools (যন্ত্রাংশ ও সরঞ্জাম) + Fixed vs. Movable Pulleys (mechanical advantage) & Gear Trains (tooth ratio N₁T₁ = N₂T₂ & CW/CCW spin parity).",
    maFocusBn:
      "যান্ত্রিক দক্ষতা ১খ: কপিকল (Pulley) ও গিয়ার ট্রেনের দাঁতের অনুপাত এবং ঘূর্ণন দিক (জোড়=বিপরীত, বিজোড়=একই)।",
    deliverableEn:
      "Solve all 35th–50th BCS Written Trigonometry & Height-Distance questions with neat pencil elevation triangles.",
    nctbRef: "Gen Math Ch 10; Higher Math Ch 8",
    primaryClusters: ["c4_geometry_trig_coord", "ma5_mechanical"],
  },
  {
    weekNumber: 29,
    weeksBadge: "Week 29 • Month 7",
    phaseNumber: 3,
    mathFocusEn:
      "Higher Math Ch 1 (Functions: Domain, Range, One-to-One, Onto & Inverse Functions f⁻¹(x)) & Ch 2 (Algebraic Expressions: Remainder/Factor Theorem, Symmetric & Cyclic Polynomials, Partial Fractions).",
    mathFocusBn:
      "উচ্চতর গণিত অধ্যায় ১ (ফাংশন: ডোমেইন, রেঞ্জ ও বিপরীত ফাংশন f⁻¹) ও অধ্যায় ২ (উৎপাদক উপপাদ্য, চক্র-ক্রমিক রাশি ও আংশিক ভগ্নাংশ)।",
    maFocusEn:
      "Mechanical Reasoning Part 2A: Pressure (P = F/A), Buoyancy & Floating Ice/Cube water-level problems (tested in 50th Preli!).",
    maFocusBn:
      "যান্ত্রিক দক্ষতা ২ক: চাপ, প্লবতা ও ভাসমান বরফ/বস্তুর পানির উচ্চতা (৫০তম প্রিলি!)।",
    deliverableEn:
      "Create 1-page Domain/Range & Inverse Function Trap Sheet (denominator ≠ 0, even root ≥ 0, log > 0).",
    nctbRef: "Higher Math Ch 1, 2",
    primaryClusters: ["c5_sets_comb_prob_stats", "c2_algebra", "ma5_mechanical"],
  },
  {
    weekNumber: 30,
    weeksBadge: "Week 30 • Month 7",
    phaseNumber: 3,
    mathFocusEn:
      "Higher Math Ch 5: Quadratic Equations & Discriminant (b² − 4ac), Min/Max value (c − b²/4a — 50th Preli!), Radical Equations (squaring + extraneous root check), and Indicial Systems (aˣ = bʸ = cᶻ — 46th & 50th Written!).",
    mathFocusBn:
      "উচ্চতর গণিত অধ্যায় ৫: দ্বিঘাত সমীকরণের নিশ্চায়ক, ক্ষুদ্রতম/বৃহত্তম মান, মূলদ সমীকরণ এবং সূচকীয় জোট (aˣ = bʸ = cᶻ — ৪৬তম ও ৫০তম লিখিত!)।",
    maFocusEn:
      "Mechanical Reasoning Part 2B: Plane Mirror relative speed (image shifts 2v), Friction, Pendulum & Kinetic Energy (½mv²).",
    maFocusBn:
      "যান্ত্রিক দক্ষতা ২খ: সমতল দর্পণে প্রতিবিম্বের বেগ (2v), ঘর্ষণ ও গতিশক্তি (½mv²)।",
    deliverableEn:
      "Solve 50th Written indicial system, radical equations, and quadratic min/max fluently in <6 min each.",
    nctbRef: "Higher Math Ch 5",
    primaryClusters: ["c2_algebra", "c3_exp_log_series", "ma5_mechanical"],
  },
  {
    weekNumber: 31,
    weeksBadge: "Week 31 • Month 8",
    phaseNumber: 3,
    mathFocusEn:
      "Higher Math Ch 6: Linear, Quadratic (sign-chart / wavy-curve method) & Absolute Value Inequalities (|x − a| < b — 50th Preli & 46th/50th Written!) with number-line graphs.",
    mathFocusBn:
      "উচ্চতর গণিত অধ্যায় ৬: একঘাত, দ্বিঘাত (চিহ্ন-তালিকা পদ্ধতি) ও পরমমান অসমতা (|x − a| < b) এবং সংখ্যারেখায় সমাধান।",
    maFocusEn:
      "IndiaBIX Targeted Drills Part 1: Verbal Classification, Statement–Conclusion & Making Judgments.",
    maFocusBn:
      "IndiaBIX টার্গেটেড ড্রিল ১: ভার্বাল ক্লাসিফিকেশন, উক্তি-সিদ্ধান্ত ও জাজমেন্ট প্রশ্ন।",
    deliverableEn:
      "Master sign-chart solutions for quadratic & rational inequalities without sign-flip mistakes.",
    nctbRef: "Higher Math Ch 6",
    primaryClusters: ["c2_algebra", "ma1_verbal"],
  },
  {
    weekNumber: 32,
    weeksBadge: "Week 32 • Month 8",
    phaseNumber: 3,
    mathFocusEn:
      "Higher Math Ch 7 (Infinite Geometric Series: S_∞ = a/(1−r) when |r|<1 — 50th Preli!), Ch 9 (Exponential & Logarithmic Functions/Graphs) & Ch 10 (Binomial Expansion: general term T_{r+1}, middle term & x-independent term — 50th Preli!).",
    mathFocusBn:
      "উচ্চতর গণিত অধ্যায় ৭ (অসীম গুণোত্তর ধারা |r|<1), অধ্যায় ৯ (সূচকীয় ও লগারিদমীয় ফাংশন) ও অধ্যায় ১০ (দ্বিপদী বিস্তৃতি: সাধারণ পদ, মধ্যপদ ও x-বর্জিত পদ — ৫০তম প্রিলি!)।",
    maFocusEn:
      "IndiaBIX Targeted Drills Part 2: Analytical Seating/Scheduling Puzzles & Non-Verbal 3×3 Matrices.",
    maFocusBn:
      "IndiaBIX টার্গেটেড ড্রিল ২: অ্যানালিটিক্যাল পাজল ও নন-ভার্বাল ৩×৩ ম্যাট্রিক্স।",
    deliverableEn:
      "Create 1-page Infinite GP + Binomial Expansion T_{r+1} Formula Sheet.",
    nctbRef: "Higher Math Ch 7, 9, 10",
    primaryClusters: ["c3_exp_log_series", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 33,
    weeksBadge: "Week 33 • Month 8",
    phaseNumber: 3,
    mathFocusEn:
      "Higher Math Ch 11 (Coordinate Geometry): Distance formula, Triangle/Quadrilateral vertex area matrix, Slope (m), Parallel (m₁ = m₂ — 50th Preli!) & Perpendicular (m₁m₂ = −1) straight-line equations.",
    mathFocusBn:
      "উচ্চতর গণিত অধ্যায় ১১ (স্থানাঙ্ক জ্যামিতি): দূরত্ব, ত্রিভুজের ক্ষেত্রফল নির্ণায়ক, ঢাল (m), সমান্তরাল (m₁=m₂ — ৫০তম প্রিলি!) ও লম্ব সরলরেখার সমীকরণ।",
    maFocusEn:
      "Full Past-Paper MA Sweep Part 1: 35th–43rd BCS Written Mental Ability (50-MCQ) & 10th–35th Preli MA papers.",
    maFocusBn:
      "বিগত প্রশ্ন সুইপ ১: ৩৫তম–৪৩তম বিসিএস লিখিত মানসিক দক্ষতা (৫০ MCQ) ও ১০ম–৩৫তম প্রিলি।",
    deliverableEn:
      "Solve 46th–50th BCS Written Coordinate Geometry problems in ≤6 min per sub-part.",
    nctbRef: "Higher Math Ch 11",
    primaryClusters: ["c4_geometry_trig_coord", "ma3_problem_solving"],
  },
  {
    weekNumber: 34,
    weeksBadge: "Week 34 • Month 8 Exit Gate",
    phaseNumber: 3,
    mathFocusEn:
      "HSC Higher Math 1st Paper Ch 5 (Permutations & Combinations: repeated letters like ABSCISSA, committee restrictions, circular arrangements) + Class 9–10 Higher Math Ch 14 (Probability: coins, dice, cards, balls, Probability Trees & Sample Space নমুনা ক্ষেত্র).",
    mathFocusBn:
      "HSC উচ্চতর গণিত ১ম পত্র অধ্যায় ৫ (বিন্যাস ও সমাবেশ: পুনরাবৃত্ত বর্ণ ABSCISSA, কমিটি গঠন) + নবম–দশম উচ্চতর গণিত অধ্যায় ১৪ (সম্ভাব্যতা: মুদ্রা, ছক্কা, তাস, প্রোবাবিলিটি ট্রি ও নমুনা ক্ষেত্র)।",
    maFocusEn:
      "Full Past-Paper MA Sweep Part 2: 44th–50th BCS Written Mental Ability (50-MCQ) & 36th–51st Preli MA papers with rule notes.",
    maFocusBn:
      "বিগত প্রশ্ন সুইপ ২: ৪৪তম–৫০তম লিখিত মানসিক দক্ষতা (৫০ MCQ) ও ৩৬তম–৫১তম প্রিলি প্রশ্ন ব্যাখ্যাসহ সম্পন্ন।",
    deliverableEn:
      "PHASE 3 EXIT GATE: Full 2-hour Written Math paper ≥40/50 + 1-hour Written MA paper ≥40/50.",
    nctbRef: "HSC Math 1st Ch 5; Higher Math Ch 14",
    primaryClusters: ["c5_sets_comb_prob_stats", "ma2_numerical"],
  },

  // =========================================================================
  // PHASE 4 (Weeks 35–43 / Months 9–10): Speed Calibration & Full 3h Mocks
  // =========================================================================
  {
    weekNumber: 35,
    weeksBadge: "Week 35 • Month 9",
    phaseNumber: 4,
    mathFocusEn:
      "Zero new books. Weekday: 30m shuffled 15-Q Preli Math+MA speed drill (18–20m, no calc) + 20m 2 Written sub-problems (35th–40th BCS, basic calc) + 10m Error-Log 3-solve purge.",
    mathFocusBn:
      "নতুন বই নয়। ৩০ মি ১৫টি মিক্সড প্রিলি স্পিড ড্রিল (ক্যালকুলেটর ছাড়া) + ২০ মি ২টি লিখিত উপ-প্রশ্ন + ১০ মি Error-Log ৩-বার সমাধান পার্জ।",
    maFocusEn:
      "Friday 3-Hour Full Written Simulation #1: 2h Written Math (50m) -> Break -> 1h Written MA (50 MCQs, −0.50).",
    maFocusBn:
      "শুক্রবার পূর্ণ ৩ ঘণ্টার লিখিত সিমুলেশন #১: ২ ঘণ্টা গণিত (৫০) + ১ ঘণ্টা মানসিক দক্ষতা (৫০ MCQ)।",
    deliverableEn:
      "Audit strict 12-min/question Written ceiling; purge 15% of active Error-Log items.",
    nctbRef: "35th–50th BCS Mixed Bank",
    primaryClusters: ["c1_arithmetic", "c2_algebra", "ma1_verbal", "ma3_problem_solving"],
  },
  {
    weekNumber: 36,
    weeksBadge: "Week 36 • Month 9",
    phaseNumber: 4,
    mathFocusEn:
      "Weekday: 30m shuffled 15-Q Preli Math+MA speed drill + 20m 2 Written sub-problems (41st–44th BCS: Algebra, Logs, Series) + 10m Error-Log purge.",
    mathFocusBn:
      "৩০ মি ১৫টি প্রিলি স্পিড ড্রিল + ২০ মি ৪১তম–৪৪তম লিখিত বীজগণিত/লগ/ধারা + ১০ মি Error-Log পার্জ।",
    maFocusEn:
      "Friday Full Preliminary Clock Simulation #1: Test exact 16m MA + 30m Math 3-Tier Triage inside a 120-min OMR mock.",
    maFocusBn:
      "শুক্রবার পূর্ণ প্রিলিমিনারি টাইম সিমুলেশন #১: ১৬ মি মানসিক দক্ষতা + ৩০ মি গণিত ৩-স্তর ট্রায়াজ অনুশীলন।",
    deliverableEn:
      "Verify zero blind guesses (only guess when ≥2 options eliminated -> +2.50 EV/10 Qs).",
    nctbRef: "41st–44th BCS + Preli Mock",
    primaryClusters: ["c2_algebra", "c3_exp_log_series", "ma2_numerical"],
  },
  {
    weekNumber: 37,
    weeksBadge: "Week 37 • Month 9",
    phaseNumber: 4,
    mathFocusEn:
      "Weekday: 30m shuffled 15-Q Preli drill + 20m 2 Written sub-problems (45th–47th BCS: Geometry, Trig, Coordinate, Sets) + 10m Error-Log purge.",
    mathFocusBn:
      "৩০ মি প্রিলি স্পিড ড্রিল + ২০ মি ৪৫তম–৪৭তম লিখিত জ্যামিতি/ত্রিকোণমিতি/স্থানাঙ্ক/সেট + ১০ মি Error-Log পার্জ।",
    maFocusEn:
      "Friday 3-Hour Full Written Simulation #2 (2h Written Math + 1h 50-MCQ Written MA).",
    maFocusBn:
      "শুক্রবার পূর্ণ ৩ ঘণ্টার লিখিত সিমুলেশন #২ (২ ঘণ্টা গণিত + ১ ঘণ্টা ৫০-MCQ মানসিক দক্ষতা)।",
    deliverableEn:
      "Target Preli Math+MA ≥24/35; Written Math ≥38/50 & MA ≥40/50.",
    nctbRef: "45th–47th BCS Mixed Bank",
    primaryClusters: ["c4_geometry_trig_coord", "c5_sets_comb_prob_stats", "ma4_spatial_abstract"],
  },
  {
    weekNumber: 38,
    weeksBadge: "Week 38 • Month 9",
    phaseNumber: 4,
    mathFocusEn:
      "Weekday: 30m shuffled 15-Q Preli drill + 20m 2 Written sub-problems (50th BCS 18-subpart paper drill at 6 min/sub-part) + 10m Error-Log purge.",
    mathFocusBn:
      "৩০ মি প্রিলি ড্রিল + ২০ মি ৫০তম বিসিএস ১৮-উপপ্রশ্ন পেসিং ড্রিল (প্রতি উপপ্রশ্ন ৬ মি) + ১০ মি Error-Log পার্জ।",
    maFocusEn:
      "Friday Full Preliminary Clock Simulation #2 + K/C/S/T Mid-Phase Audit.",
    maFocusBn:
      "শুক্রবার প্রিলিমিনারি সিমুলেশন #২ + Error-Log অর্ধেকে নামিয়ে আনা।",
    deliverableEn:
      "Active Error-Log cut by ≥50% via 3 separate cold solves per item.",
    nctbRef: "50th BCS Reconstructed Papers",
    primaryClusters: ["c2_algebra", "c4_geometry_trig_coord", "c5_sets_comb_prob_stats", "ma5_mechanical"],
  },
  {
    weekNumber: 39,
    weeksBadge: "Week 39 • Month 10",
    phaseNumber: 4,
    mathFocusEn:
      "4×/wk: Interleaved Preli Option-Substitution, Last-Digit & Magnitude Bounds drills on fresh model sets. Friday: Full 10-question Written Math paper (strict 12m/Q) + K/C/S/T post-mortem.",
    mathFocusBn:
      "সপ্তাহে ৪ দিন: প্রিলি অপশন-সাবস্টিটিউশন ও শেষ-অঙ্ক যাচাই ড্রিল। শুক্রবার: পূর্ণ ১০-প্রশ্নের লিখিত গণিত পরীক্ষা (প্রতি প্রশ্ন ১২ মি)।",
    maFocusEn:
      "2×/wk: Full 50-MCQ Written Mental Ability mock completed in 40–45 minutes (building a 15-min review cushion).",
    maFocusBn:
      "সপ্তাহে ২ দিন: ৫০-MCQ লিখিত মানসিক দক্ষতা মক ৪০–৪৫ মিনিটে শেষ করার অনুশীলন।",
    deliverableEn:
      "Written MA consistently ≥43/50 in ≤45 minutes with zero calculator.",
    nctbRef: "Model Tests + Formula Sheets",
    primaryClusters: ["c1_arithmetic", "c2_algebra", "ma1_verbal", "ma3_problem_solving"],
  },
  {
    weekNumber: 40,
    weeksBadge: "Week 40 • Month 10",
    phaseNumber: 4,
    mathFocusEn:
      "4×/wk: Preli 3-Tier Triage (<45s Quick Wins -> 60–120s Core Earners -> 20s Skip Traps) on 20-Q Math sets. Friday: Full 3-Hour Written Math + MA Simulation #3.",
    mathFocusBn:
      "সপ্তাহে ৪ দিন: ২০টি প্রিলি গণিতে ৩-স্তর ট্রায়াজ অনুশীলন। শুক্রবার: পূর্ণ ৩ ঘণ্টার লিখিত গণিত + মানসিক দক্ষতা মক #৩।",
    maFocusEn:
      "2×/wk: 50-MCQ Written MA mock + review 3-page Bangla/English MA Spelling & Language sheet.",
    maFocusBn:
      "সপ্তাহে ২ দিন: ৫০-MCQ মানসিক দক্ষতা মক + ৩-পৃষ্ঠার বানান ও ভাষা শিট রিভিশন।",
    deliverableEn:
      "Secure 8–10 Tier-1 Preli Math marks in the first 8 minutes of every 30m Math block.",
    nctbRef: "Live MCQ / Uttoron / Chorcha Sets",
    primaryClusters: ["c3_exp_log_series", "c4_geometry_trig_coord", "ma6_spelling_lang"],
  },
  {
    weekNumber: 41,
    weeksBadge: "Week 41 • Month 10",
    phaseNumber: 4,
    mathFocusEn:
      "4×/wk: Higher Math Creep Preli Armor (Infinite GP, Binomial, Coord Slope, Quadratic Min/Max, |x| Inequalities, Permutations & Probability). Friday: Full 10-Q Written Math Mock #4.",
    mathFocusBn:
      "সপ্তাহে ৪ দিন: প্রিলির উচ্চতর গণিত আর্মার (অসীম ধারা, দ্বিপদী, ঢাল, অসমতা, বিন্যাস ও সম্ভাব্যতা)। শুক্রবার: পূর্ণ লিখিত গণিত মক #৪।",
    maFocusEn:
      "2×/wk: Spatial, Cube-Cutting, Clock-Reflex & Mechanical Gear/Lever rapid sweep.",
    maFocusBn:
      "সপ্তাহে ২ দিন: ঘনক কাটা, ঘড়ির প্রবৃদ্ধ কোণ ও গিয়ার-লিভার দ্রুত রিভিশন।",
    deliverableEn:
      "Written Math 42–46/50 + Written MA 43–46/50 (85–92/100 safe zone achieved).",
    nctbRef: "Higher Math + Error Vault",
    primaryClusters: ["c3_exp_log_series", "c5_sets_comb_prob_stats", "ma4_spatial_abstract", "ma5_mechanical"],
  },
  {
    weekNumber: 42,
    weeksBadge: "Week 42 • Month 10 Peak",
    phaseNumber: 4,
    mathFocusEn:
      "Final Dress Rehearsal Week: 1 Full 35-Mark Preli Math+MA Dress Rehearsal (46 min) + Friday Full 3-Hour Written Math & MA Dress Rehearsal.",
    mathFocusBn:
      "চূড়ান্ত ড্রেস রিহার্সাল সপ্তাহ: ৪৬ মিনিটের ৩৫ নম্বরের প্রিলি মক + শুক্রবার পূর্ণ ৩ ঘণ্টার লিখিত ড্রেস রিহার্সাল।",
    maFocusEn:
      "Star any remaining stubborn slips as Red-Starred ★ for Week 43 final review.",
    maFocusBn:
      "অবশিষ্ট যেকোনো কঠিন ভুল Red-Starred ★ হিসেবে চিহ্নিত করুন।",
    deliverableEn:
      "PEAK BENCHMARK: Preli Math 15–17/20 + MA 12–14/15 (27–31/35); Written 85–92/100.",
    nctbRef: "Full Dress Rehearsal",
    primaryClusters: ["c1_arithmetic", "c2_algebra", "c4_geometry_trig_coord", "c5_sets_comb_prob_stats"],
  },
  {
    weekNumber: 43,
    weeksBadge: "Week 43 • Final 7-Day Taper",
    phaseNumber: 4,
    mathFocusEn:
      "ZERO new problems! Review ONLY your physical 1-Page-Per-Topic Formula & Trap Notebook, 20 Core Geometry Theorems Sketchbook, and Red-Starred ★ Error-Log items.",
    mathFocusBn:
      "নতুন কোনো অঙ্ক নয়! শুধু নিজের হাতে লেখা ১-পৃষ্ঠার ফর্মুলা ও ট্র্যাপ খাতা, ২০টি উপপাদ্যের স্কেচবুক এবং Red-Starred ★ ভুলগুলো শান্তভাবে চোখ বুলান।",
    maFocusEn:
      "Friday: Light 45-min confidence warm-up only; protect 7+ hours of nightly sleep for peak working-memory speed.",
    maFocusBn:
      "শুক্রবার মাত্র ৪৫ মিনিটের হালকা রিভিশন; পরীক্ষার হলে মস্তিষ্কের গতির জন্য রাতে ৭+ ঘণ্টা ঘুম নিশ্চিত করুন।",
    deliverableEn:
      "Peak cognitive freshness, zero math anxiety, ready for the 53rd BCS hall In sha Allah!",
    nctbRef: "Personal Formula & Error Notebooks Only",
    primaryClusters: ["c1_arithmetic", "ma3_problem_solving"],
  },
] as const;

export function getMathWeekSpec(weekNumber: number): MathWeekSpec {
  const clamped = Math.min(43, Math.max(1, Math.round(weekNumber) || 1));
  return (
    MATH_43_WEEK_LADDER.find((w) => w.weekNumber === clamped) ??
    MATH_43_WEEK_LADDER[0]
  );
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

export function addDaysToIso(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysToAdd));
  return dt.toISOString().slice(0, 10);
}

export function getScheduleForDate(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (
    WEEKLY_ROLE_SCHEDULE.find((s) => s.dow === dow) ?? WEEKLY_ROLE_SCHEDULE[0]
  );
}

export function computeMathCampaignState(
  campaignStartDate: string,
  todayLogical: string
): MathCampaignInfo {
  const diff = diffDaysIso(campaignStartDate, todayLogical);
  const todaySchedule = getScheduleForDate(todayLogical);

  if (diff < 0) {
    return {
      isPreCampaign: true,
      daysUntilStart: Math.abs(diff),
      campaignDay: 0,
      currentWeekNumber: 1,
      phase: MATH_PHASES[0],
      todaySchedule,
    };
  }

  const campaignDay = diff + 1;
  const currentWeekNumber = Math.min(
    43,
    Math.max(1, Math.floor((campaignDay - 1) / 7) + 1)
  );
  const phase =
    MATH_PHASES.find(
      (p) =>
        currentWeekNumber >= p.weekStart && currentWeekNumber <= p.weekEnd
    ) ?? MATH_PHASES[MATH_PHASES.length - 1];

  return {
    isPreCampaign: false,
    daysUntilStart: 0,
    campaignDay,
    currentWeekNumber,
    phase,
    todaySchedule,
  };
}

/**
 * BPSC Preliminary & Written Mental Ability Scoring Formula:
 * +1 per correct answer, −0.50 deducted per wrong answer, 0 for blank.
 */
export function computeBpscNetMcqScore(
  correct: number | null | undefined,
  wrong: number | null | undefined
): number | null {
  if (
    (correct === null || correct === undefined) &&
    (wrong === null || wrong === undefined)
  ) {
    return null;
  }
  const c = Math.max(0, Number(correct) || 0);
  const w = Math.max(0, Number(wrong) || 0);
  return Math.round((c - 0.5 * w) * 100) / 100;
}

/**
 * Picks 3–4 distinct syllabus clusters studied in weeks <= currentWeekNumber
 * for Block 3 (Minutes 30–50) Interleaved Mixed Practice (Rohrer et al., 2019).
 */
export function getRecommendedInterleavedClusters(
  currentWeekNumber: number
): MathSyllabusClusterKey[] {
  const seen = new Set<MathSyllabusClusterKey>();
  const priorWeeks = MATH_43_WEEK_LADDER.filter(
    (w) => w.weekNumber <= Math.max(1, currentWeekNumber)
  );
  for (let i = priorWeeks.length - 1; i >= 0; i--) {
    for (const c of priorWeeks[i].primaryClusters) {
      seen.add(c);
    }
    if (seen.size >= 5) break;
  }
  return Array.from(seen).slice(0, 4);
}

// ============================================================================
// BUILT-IN RAPID MENTAL AUTOMATICITY FLASHER (BLOCK 1: MIN 0–10, ZERO CALC)
// ============================================================================

const STATIC_FLUENCY_CARDS: readonly FluencyFlashPrompt[] = [
  // Fractions <-> Percentages & Primes
  {
    id: "fp_1_6",
    deck: "fractions_pct",
    prompt: "1/6 as % = ?",
    answer: "16.67% (16⅔%)",
    tip: "Half of 1/3 (33.33%)",
  },
  {
    id: "fp_1_7",
    deck: "fractions_pct",
    prompt: "1/7 as % = ?",
    answer: "14.28% (14²⁄₇%)",
    tip: "2/7 ≈ 28.57%, 3/7 ≈ 42.86%",
  },
  {
    id: "fp_1_8",
    deck: "fractions_pct",
    prompt: "1/8 & 3/8 as % = ?",
    answer: "1/8 = 12.5% · 3/8 = 37.5%",
    tip: "5/8 = 62.5%, 7/8 = 87.5%",
  },
  {
    id: "fp_1_9",
    deck: "fractions_pct",
    prompt: "1/9 & 1/11 as % = ?",
    answer: "1/9 = 11.11% · 1/11 = 9.09%",
    tip: "9 × 11.11 ≈ 100",
  },
  {
    id: "fp_1_12",
    deck: "fractions_pct",
    prompt: "1/12 & 1/15 as % = ?",
    answer: "1/12 = 8.33% · 1/15 = 6.67%",
  },
  {
    id: "fp_1_16",
    deck: "fractions_pct",
    prompt: "1/16 as % = ?",
    answer: "6.25%",
    tip: "Half of 1/8 (12.5%)",
  },
  {
    id: "fp_primes_count",
    deck: "fractions_pct",
    prompt: "How many prime numbers from 1 to 100 (and 1–50 vs 51–100)?",
    answer: "25 primes total (15 in 1–50; 10 in 51–100)",
    tip: "BD phone mnemonic: 44-22-322-321",
  },
  {
    id: "fp_91",
    deck: "fractions_pct",
    prompt: "Is 91 prime?",
    answer: "NO! 91 = 7 × 13 (Classic BCS trap)",
  },
  // Alphabet & Mirror/Water Symmetry
  {
    id: "al_ejoty",
    deck: "alphabet_symmetry",
    prompt: "Positions of E, J, O, T, Y = ?",
    answer: "E=5, J=10, O=15, T=20, Y=25 (EJOTY)",
  },
  {
    id: "al_hlpt",
    deck: "alphabet_symmetry",
    prompt: "Positions of H, M, R, W and reverse of R (18) = ?",
    answer: "H=8, M=13, R=18, W=23 · Reverse of R = 27 − 18 = 9 (I)",
    tip: "Reverse position = 27 − Forward position",
  },
  {
    id: "al_mirror",
    deck: "alphabet_symmetry",
    prompt: "Which 11 capital English letters look identical in a vertical MIRROR?",
    answer: "A, H, I, M, O, T, U, V, W, X, Y",
    tip: "OTTO, NOON (not N!), TOYOTA, MOM — verify N & S flip!",
  },
  {
    id: "al_water",
    deck: "alphabet_symmetry",
    prompt: "Which 8 capital English letters stay unchanged in a WATER reflection?",
    answer: "B, C, D, E, H, I, K, O (plus X in uniform font)",
    tip: "Horizontal flip: top swaps with bottom",
  },
  // Exact Trig, Roots & MA Formulas
  {
    id: "tr_roots",
    deck: "trig_roots_ma",
    prompt: "Decimal values of √2 and √3 (for basic-calculator Written Height-Distance)?",
    answer: "√2 ≈ 1.414 · √3 ≈ 1.732 (1/√3 ≈ 0.577)",
  },
  {
    id: "tr_sin_cos_60",
    deck: "trig_roots_ma",
    prompt: "sin 60°, cos 60°, tan 60°, tan 30° = ?",
    answer: "sin 60° = √3/2 · cos 60° = 1/2 · tan 60° = √3 · tan 30° = 1/√3",
  },
  {
    id: "tr_clock",
    deck: "trig_roots_ma",
    prompt: "Clock angle formula at H:M (and what is the angle at 3:40)?",
    answer: "θ = |11M − 60H| / 2 · At 3:40 -> |440 − 180|/2 = 130° (Reflex = 230°)",
    tip: "Always check if question asks Acute vs. Reflex (প্রবৃদ্ধ কোণ = 360° − θ)!",
  },
  {
    id: "tr_cube",
    deck: "trig_roots_ma",
    prompt: "Painted n × n × n cube cut into n³ unit cubes: 3-face, 2-face, 1-face, 0-face?",
    answer: "3-face = 8 · 2-face = 12(n−2) · 1-face = 6(n−2)² · 0-face = (n−2)³",
    tip: "For 64 cubes (n=4): 8, 24, 24, 8",
  },
  {
    id: "tr_lever_gear",
    deck: "trig_roots_ma",
    prompt: "Lever balance formula & meshed 5-gear spin direction?",
    answer: "W₁ × d₁ = W₂ × d₂ · Gear 5 spins in the SAME direction as Gear 1 (odd = same, even = reverse)",
  },
];

export function buildFluencyFlashDeck(deck: FluencyDeckKey): FluencyFlashPrompt[] {
  if (deck === "tables_12_20") {
    const out: FluencyFlashPrompt[] = [];
    for (const a of [12, 13, 14, 15, 16, 17, 18, 19]) {
      for (const b of [6, 7, 8, 9, 12, 13, 14]) {
        out.push({
          id: `tb_${a}_${b}`,
          deck,
          prompt: `${a} × ${b} = ?`,
          answer: `${a * b}`,
        });
      }
    }
    return out;
  }

  if (deck === "squares_cubes") {
    const out: FluencyFlashPrompt[] = [];
    for (let n = 11; n <= 30; n++) {
      out.push({
        id: `sq_${n}`,
        deck,
        prompt: `${n}² = ?  (and √${n * n} = ?)`,
        answer: `${n * n}  (√${n * n} = ${n})`,
      });
    }
    for (let c = 4; c <= 15; c++) {
      out.push({
        id: `cb_${c}`,
        deck,
        prompt: `${c}³ = ?`,
        answer: `${c * c * c}`,
      });
    }
    return out;
  }

  return STATIC_FLUENCY_CARDS.filter((c) => c.deck === deck);
}

/**
 * Resolves a Math/MA 4-code error cold solve step without allowing same-day
 * multi-click jumps across D+1 -> D+4 -> D+12 -> D+28 -> +30d.
 */
export function resolveMathErrorColdSolve(params: {
  intervalStage: number;
  cleanSolveCount: number;
  lastPracticedDate: string | null;
  todayLogical: string;
}): {
  nextStage: number;
  nextCleanCount: number;
  isMastered: boolean;
  nextDueLogDate: string;
} {
  const alreadyPracticedToday = params.lastPracticedDate === params.todayLogical;
  const nextStage = alreadyPracticedToday
    ? params.intervalStage
    : Math.min(MATH_SPIRAL_DAYS.length, params.intervalStage + 1);
  const nextCleanCount = alreadyPracticedToday
    ? params.cleanSolveCount
    : params.cleanSolveCount + 1;
  const isMastered =
    nextStage >= MATH_SPIRAL_DAYS.length - 1 && nextCleanCount >= 3;
  const daysOut =
    MATH_SPIRAL_DAYS[
      Math.min(Math.max(0, nextStage), MATH_SPIRAL_DAYS.length - 1)
    ] ?? 30;

  return {
    nextStage,
    nextCleanCount,
    isMastered,
    nextDueLogDate: addDaysToIso(params.todayLogical, daysOut),
  };
}

export interface MathExitGateEvaluation {
  status: "passed" | "attempted_below_target" | "pending";
  bestAttempt: MathMockLogDTO | null;
  reasonEn: string;
  reasonBn: string;
}

/**
 * Evaluates whether a Math & Mental Ability Milestone Exit Gate actually meets
 * the scientific threshold from `53rd BCS Math Mastery Strategy.docx`.
 */
export function evaluateMathExitGate(
  gateId: MathMockKind,
  mocks: readonly MathMockLogDTO[]
): MathExitGateEvaluation {
  const attempts = mocks.filter((m) => m.mockKind === gateId);
  if (attempts.length === 0) {
    return {
      status: "pending",
      bestAttempt: null,
      reasonEn: "Not logged yet",
      reasonBn: "এখনো পরীক্ষা লগ করা হয়নি",
    };
  }

  const meetsGate = (m: MathMockLogDTO): boolean => {
    if (gateId === "day1_diagnostic") {
      return m.preliNetScore35 !== null;
    }
    if (!m.calculatorRuleHonored) return false;
    if (gateId === "phase1_gate") {
      if (m.preliMathCorrect !== null && m.preliMaCorrect !== null) {
        return m.preliMathCorrect >= 17 && m.preliMaCorrect >= 11;
      }
      return (m.preliNetScore35 ?? 0) >= 26;
    }
    if (gateId === "month3_checkpoint") {
      return (m.preliNetScore35 ?? 0) >= 20;
    }
    if (gateId === "phase2_gate") {
      return (
        (m.preliMathCorrect ?? 0) >= 13 &&
        (m.preliMaCorrect ?? 0) >= 11 &&
        (m.writtenMathScore50 ?? 0) >= 32
      );
    }
    if (gateId === "phase3_gate") {
      return (
        (m.writtenMathScore50 ?? 0) >= 40 &&
        (m.writtenMaNet50 ?? 0) >= 40
      );
    }
    return false;
  };

  const passing = attempts.find(meetsGate);
  if (passing) {
    return {
      status: "passed",
      bestAttempt: passing,
      reasonEn: "Target threshold verified",
      reasonBn: "লক্ষ্যমাত্রা উত্তীর্ণ ✓",
    };
  }

  const gapByGate: Record<string, { en: string; bn: string }> = {
    day1_diagnostic: {
      en: "Record Preli Math+MA baseline score",
      bn: "প্রিলি গণিত+মানসিক বেসলাইন স্কোর দিন",
    },
    phase1_gate: {
      en: "Below target: needs >=17/20 Math & >=11/15 MA (no calculator)",
      bn: "লক্ষ্যের নিচে: গণিত >=১৭/২০ ও MA >=১১/১৫ লাগবে (ক্যালকুলেটর ছাড়া)",
    },
    month3_checkpoint: {
      en: "Below target: needs >=20/35 Preli net after -0.50 (no calculator)",
      bn: "লক্ষ্যের নিচে: -০.৫০ সহ >=২০/৩৫ নেট লাগবে",
    },
    phase2_gate: {
      en: "Below target: needs >=13/20 Math, >=11/15 MA & >=32/50 Half Written",
      bn: "লক্ষ্যের নিচে: প্রিলি ১৩+১১ ও হাফ রিটেনে >=৩২/৫০ লাগবে",
    },
    phase3_gate: {
      en: "Below target: needs >=40/50 Written Math & >=40/50 Written MA",
      bn: "লক্ষ্যের নিচে: রিটেন গণিত >=৪০/৫০ ও MA >=৪০/৫০ লাগবে",
    },
  };

  const gap = gapByGate[gateId] ?? {
    en: "Attempt logged — review K/C/S/T gaps and retest",
    bn: "চেষ্টা লগ হয়েছে — K/C/S/T ভুল ঝালাই করে আবার দিন",
  };

  return {
    status: "attempted_below_target",
    bestAttempt: attempts[0],
    reasonEn: gap.en,
    reasonBn: gap.bn,
  };
}
