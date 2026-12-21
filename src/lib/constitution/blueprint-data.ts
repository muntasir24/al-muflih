export interface ConstitutionalBlockMeta {
  blockNumber: 1 | 2 | 3 | 4;
  titleEn: string;
  titleBn: string;
  summary: string;
  parts: Array<{
    partCode: string;
    titleEn: string;
    titleBn: string;
    articleRange: string;
    rangeStart: number;
    rangeEnd: number;
    tier1Articles: string[];
    digestPages: string;
    writtenRelevance: string;
  }>;
}

export const FOUR_ARCHITECTURAL_BLOCKS: ConstitutionalBlockMeta[] = [
  {
    blockNumber: 1,
    titleEn: "Block 1: Identity & Rights",
    titleBn: "ব্লক ১: প্রজাতন্ত্রের পরিচয় ও অধিকার",
    summary:
      "National identity, sovereignty (Part I), non-enforceable state policy (Part II), and judicially enforceable Fundamental Rights (Part III).",
    parts: [
      {
        partCode: "Part I",
        titleEn: "The Republic",
        titleBn: "প্রজাতন্ত্র",
        articleRange: "1–7B",
        rangeStart: 1,
        rangeEnd: 7,
        tier1Articles: ["1", "2A", "3", "4", "5", "6", "7", "7A", "7B"],
        digestPages: "444",
        writtenRelevance:
          "Sovereignty, national identity, and Basic Structure Doctrine (Anwar Hossain Chowdhury).",
      },
      {
        partCode: "Part II",
        titleEn: "Fundamental Principles of State Policy (FPSP)",
        titleBn: "রাষ্ট্র পরিচালনার মূলনীতি",
        articleRange: "8–25",
        rangeStart: 8,
        rangeEnd: 25,
        tier1Articles: [
          "8",
          "11",
          "12",
          "14",
          "15",
          "17",
          "18",
          "18A",
          "19",
          "21",
          "22",
          "23A",
          "25",
        ],
        digestPages: "444",
        writtenRelevance:
          "Non-enforceable policy directives; key citations for Written essays on education, environment, judiciary, and diplomacy.",
      },
      {
        partCode: "Part III",
        titleEn: "Fundamental Rights",
        titleBn: "মৌলিক অধিকার",
        articleRange: "26–47A",
        rangeStart: 26,
        rangeEnd: 47,
        tier1Articles: [
          "26",
          "27",
          "28",
          "29",
          "31",
          "32",
          "33",
          "34",
          "35",
          "36–39",
          "40",
          "41",
          "42",
          "43",
          "44",
          "47",
          "47A",
        ],
        digestPages: "445",
        writtenRelevance:
          "Highest-frequency Preli Part every cycle; judicially enforceable rights via High Court writs.",
      },
    ],
  },
  {
    blockNumber: 2,
    titleEn: "Block 2: Three Organs of State",
    titleBn: "ব্লক ২: রাষ্ট্রের তিনটি অঙ্গ",
    summary:
      "Executive (Part IV + Ch. IIA Caretaker), Legislature (Part V), and Judiciary (Part VI). Note: Part VIA (Art. 117A) is omitted.",
    parts: [
      {
        partCode: "Part IV",
        titleEn: "The Executive",
        titleBn: "নির্বাহী বিভাগ",
        articleRange: "48–64",
        rangeStart: 48,
        rangeEnd: 64,
        tier1Articles: [
          "48",
          "49",
          "50",
          "52",
          "54",
          "55",
          "58A",
          "58B–58E",
          "59–60",
          "64",
        ],
        digestPages: "445, 460–463",
        writtenRelevance:
          "Anchors Government System Preli section, Caretaker revival, and Written Executive questions.",
      },
      {
        partCode: "Part V",
        titleEn: "The Legislature",
        titleBn: "আইনসভা",
        articleRange: "65–93",
        rangeStart: 65,
        rangeEnd: 93,
        tier1Articles: [
          "65",
          "66",
          "67",
          "70",
          "71",
          "72",
          "74",
          "75",
          "77",
          "81",
          "83",
          "87",
          "93",
        ],
        digestPages: "446, 460",
        writtenRelevance:
          "Law-making, parliamentary accountability, budget rules (Art. 87), and the Article 70 reform debate.",
      },
      {
        partCode: "Part VI",
        titleEn: "The Judiciary",
        titleBn: "বিচার বিভাগ",
        articleRange: "94–117",
        rangeStart: 94,
        rangeEnd: 117,
        tier1Articles: [
          "94",
          "95",
          "96",
          "100",
          "102",
          "106",
          "108",
          "111",
          "116",
          "116A",
          "117",
        ],
        digestPages: "447, 464–469",
        writtenRelevance:
          "Judicial review, writ remedies, Masdar Hossain separation, and constitutional guardianship.",
      },
    ],
  },
  {
    blockNumber: 3,
    titleEn: "Block 3: Watchdog Bodies",
    titleBn: "ব্লক ৩: সাংবিধানিক তদারকি প্রতিষ্ঠান",
    summary:
      "Independent constitutional commissions linked by the +9 / +10 Watchdog Ladder: 118 (EC) → 127 (CAG) → 137 (PSC).",
    parts: [
      {
        partCode: "Part VII",
        titleEn: "Elections",
        titleBn: "নির্বাচন",
        articleRange: "118–126",
        rangeStart: 118,
        rangeEnd: 126,
        tier1Articles: ["118", "119", "122", "123"],
        digestPages: "447, 458",
        writtenRelevance:
          "Electoral integrity and Caretaker/Election Commission institutional design.",
      },
      {
        partCode: "Part VIII",
        titleEn: "Comptroller & Auditor-General",
        titleBn: "মহা হিসাব-নিরীক্ষক ও নিয়ন্ত্রক",
        articleRange: "127–132",
        rangeStart: 127,
        rangeEnd: 132,
        tier1Articles: ["127", "128", "129"],
        digestPages: "448",
        writtenRelevance:
          "Financial accountability over public funds; removal like a Supreme Court Judge.",
      },
      {
        partCode: "Part IX",
        titleEn: "Services of Bangladesh",
        titleBn: "বাংলাদেশের কর্মবিভাগ",
        articleRange: "133–141",
        rangeStart: 133,
        rangeEnd: 141,
        tier1Articles: ["137", "139", "140"],
        digestPages: "448",
        writtenRelevance:
          "Civil service governance, PSC (Art. 137), and meritocratic BCS recruitment (Art. 140).",
      },
    ],
  },
  {
    blockNumber: 4,
    titleEn: "Block 4: Emergency, Amendment & Vault",
    titleBn: "ব্লক ৪: জরুরি অবস্থা, সংশোধন ও তফসিল",
    summary:
      "Emergency suspension rules (Part IXA), Amendment rigidity & referendum (Part X), Miscellaneous & 7 Schedules (Part XI).",
    parts: [
      {
        partCode: "Part IXA",
        titleEn: "Emergency Provisions",
        titleBn: "জরুরী বিধানাবলী",
        articleRange: "141A–141C",
        rangeStart: 141,
        rangeEnd: 141,
        tier1Articles: ["141A", "141B", "141C"],
        digestPages: "448–449",
        writtenRelevance:
          "Proclamation of Emergency (120-day limit) and temporary suspension of Fundamental Rights enforcement.",
      },
      {
        partCode: "Part X",
        titleEn: "Amendment of the Constitution",
        titleBn: "সংবিধান সংশোধন",
        articleRange: "142",
        rangeStart: 142,
        rangeEnd: 142,
        tier1Articles: ["142"],
        digestPages: "449",
        writtenRelevance:
          "2/3rd parliamentary vote + restored referendum requirement for Preamble or Arts. 8, 48, 56, 142.",
      },
      {
        partCode: "Part XI & Schedules",
        titleEn: "Miscellaneous & 7 Schedules",
        titleBn: "বিবিধ ও ৭টি তফসিল",
        articleRange: "143–153",
        rangeStart: 143,
        rangeEnd: 153,
        tier1Articles: ["148", "150", "153", "Schedules 1–7"],
        digestPages: "449",
        writtenRelevance:
          "Authentic Bangla text prevails rule (Art. 153(3)), oaths (3rd Sch.), and 1971 founding documents (5th–7th Sch.).",
      },
    ],
  },
];

export interface ConstitutionSliceMeta {
  sliceKey: string;
  title: string;
  titleBn: string;
  blockNumber: 1 | 2 | 3 | 4;
  digestPages: string;
  coverageSummary: string;
  verificationCriterion: string;
}

/**
 * 14 Pure "Topic Matters Only" Slices (Zero rigid day numbers or countdown timers).
 */
export const CONSTITUTION_TOPIC_SLICES: ConstitutionSliceMeta[] = [
  {
    sliceKey: "S01",
    title: "Founding Timeline (1971–1972) & 7 Schedules",
    titleBn: "সংবিধান প্রণয়নের ইতিহাস ও ৭টি তফসিল",
    blockNumber: 4,
    digestPages: "443, 449",
    coverageSummary:
      "3 key 1971 dates (7 Mar, 26 Mar, 10 Apr) + 4 key 1972 drafting dates (10 Apr, 12 Oct, 4 Nov, 16 Dec), 34-member committee (Dr. Kamal Hossain, Razia Banu, Surenjit Sen Gupta), A.K.M. Abdur Rauf, Hashem Khan & 7 Schedules ladder.",
    verificationCriterion:
      "Reproduce all 7 founding/drafting dates and all 7 Schedules from a blank page at 100% accuracy.",
  },
  {
    sliceKey: "S02",
    title: "Preamble & Part I: The Republic (Art. 1–7B)",
    titleBn: "প্রস্তাবনা ও প্রথম ভাগ: প্রজাতন্ত্র (১–৭খ)",
    blockNumber: 1,
    digestPages: "444",
    coverageSummary:
      "Unitary Republic (1), State religion + equal rights (2A), Bangla state language (3), Anthem/Flag/Emblem (4), Dhaka (5), Citizenship (6), Supremacy (7), and 7A/7B (printed vs 2024–2026 strike-down).",
    verificationCriterion:
      "Recall exact Article 1–7B rules in <3 seconds and distinguish printed 7B from 2024–2026 SC verdicts.",
  },
  {
    sliceKey: "S03",
    title: "Part II: Fundamental Principles / FPSP (Art. 8–25)",
    titleBn: "দ্বিতীয় ভাগ: রাষ্ট্র পরিচালনার মূলনীতি (৮–২৫)",
    blockNumber: 1,
    digestPages: "444",
    coverageSummary:
      "Non-enforceable policy directives: 4 Principles (8), Democracy & HR (11), Secularism (12), Peasants (14), Basic necessities (15), Education (17 — NOT FR!), Public health (18), Environment (18A), Equality of opportunity (19), Duties (21), Judiciary separation (22), Tribal cultures (23A), Foreign policy (25).",
    verificationCriterion:
      "Separate every FPSP article from Fundamental Rights without error (zero 'Education = FR' mistakes).",
  },
  {
    sliceKey: "S04",
    title: "Part III (Stations 1–2): Equality, Life & Trial (Art. 26–35)",
    titleBn: "তৃতীয় ভাগ (স্টেশন ১–২): সমতা, জীবন ও বিচার (২৬–৩৫)",
    blockNumber: 1,
    digestPages: "445",
    coverageSummary:
      "Home Palace Front Gate (26–30: void laws, equality before law, non-discrimination, public employment, foreign titles) + Entry Hallway (31–35: protection of law, life/liberty, arrest safeguards, forced labour, trial/torture ban).",
    verificationCriterion:
      "Walk mentally through Stations 1–2 and recall Art. 26–35 sequentially and in random cue order at ≥90%.",
  },
  {
    sliceKey: "S05",
    title: "Part III (Stations 3–4): Freedoms & Writs (Art. 36–47A)",
    titleBn: "তৃতীয় ভাগ (স্টেশন ৩–৪): স্বাধীনতা ও রিট অধিকার (৩৬–৪৭ক)",
    blockNumber: 1,
    digestPages: "445",
    coverageSummary:
      "Living Room (36–41: movement, assembly, association, speech/press, profession, religion) + Bedroom Safe (42–44: property, home/letters, enforcement + 44(2) struck down) + War crimes clauses (47, 47A).",
    verificationCriterion:
      "Walk all 4 Home Palace stations and contrast Art. 44 citizen right vs Art. 102 High Court writ power.",
  },
  {
    sliceKey: "S06",
    title: "Part IV: The Executive & Caretaker Govt (Art. 48–64)",
    titleBn: "চতুর্থ ভাগ: নির্বাহী বিভাগ ও তত্ত্বাবধায়ক সরকার (৪৮–৬৪)",
    blockNumber: 2,
    digestPages: "445, 460–463",
    coverageSummary:
      "President (48–54: advice, clemency 49, 2-term cap 50, impeachment 52, Speaker acts 54), PM/Cabinet (55), Art. 58A & Ch. IIA Caretaker (58B–58E revived prospectively Nov 2025), Local Govt (59–60), Attorney-General (64 — Executive!).",
    verificationCriterion:
      "Map presidential succession (54), Cabinet accountability (55), revived Caretaker Govt, and why Art. 64 is Executive.",
  },
  {
    sliceKey: "S07",
    title: "Part V: The Legislature & Budget Rules (Art. 65–93)",
    titleBn: "পঞ্চম ভাগ: আইনসভা ও বাজেট বিধান (৬৫–৯৩)",
    blockNumber: 2,
    digestPages: "446, 460",
    coverageSummary:
      "Parliament 300+50 seats (65), Qualifications (66), 90-day absence (67), Floor-crossing (70), Double membership (71), 60-day session gap (72), Speaker (74), 60-member quorum (75), Ombudsman (77), Money Bill (81), Taxation (83), Annual Financial Statement (87), Ordinance (93).",
    verificationCriterion:
      "Recall exact parliamentary numbers cleanly: 300+50 seats, 90 sitting days (67), 60-day gap & quorum, Art. 70, 77, 81, 87, 93.",
  },
  {
    sliceKey: "S08",
    title: "Part VI: The Judiciary & Subordinate Courts (Art. 94–117)",
    titleBn: "ষষ্ঠ ভাগ: বিচার বিভাগ ও অধস্তন আদালত (৯৪–১১৭)",
    blockNumber: 2,
    digestPages: "447, 464–469",
    coverageSummary:
      "Supreme Court (94), Appointment (95), Tenure age 67 & SJC (96), Seat/8th Amend (100), Writ jurisdiction (102), Advisory opinion (106), Court of Record (108), Binding precedent (111), Lower court control (116/116A stay 2026), Admin Tribunals (117).",
    verificationCriterion:
      "Distinguish all SC writ/advisory/record articles and explain the 2025–2026 Art. 116 appellate stay.",
  },
  {
    sliceKey: "S09",
    title: "Parts VII–XI: Watchdogs, Emergency & Amendment (118–153)",
    titleBn: "সপ্তম–একাদশ ভাগ: নির্বাচন, সিএজি, পিএসসি, জরুরি অবস্থা ও সংশোধন",
    blockNumber: 3,
    digestPages: "447–449, 458",
    coverageSummary:
      "Watchdog Ladder: EC 118 (5 yrs, voter age 18 in 122), CAG 127–129 (5 yrs/65), PSC 137–140 (5 yrs/65). Emergency 141A–141C (120d), Amendment 142 (2/3rd + restored referendum), Oaths 148, Transitional 150, Authentic Bangla text 153.",
    verificationCriterion:
      "Fill out the entire Constitutional Institutions Matrix (Article, Tenure/Age, Removal) from a blank page.",
  },
  {
    sliceKey: "S10",
    title: "17 Constitutional Amendments in 4 Historical Eras",
    titleBn: "৪টি ঐতিহাসিক পর্বে ১৭টি সংবিধান সংশোধনী",
    blockNumber: 4,
    digestPages: "450–452",
    coverageSummary:
      "Era 1 Consolidation (1st–4th, 1973–75), Era 2 Martial Law & Presidential (5th–10th, 1979–90), Era 3 Democratic Restoration (11th–14th, 1991–2004), Era 4 Post-2011 & 2024–2026 Reversals (15th–17th).",
    verificationCriterion:
      "Match all 17 Amendments to their era, core provision, and December 2026 legal validity status cleanly.",
  },
  {
    sliceKey: "S11",
    title: "Landmark Cases & 2024–2026 Live Judicial/Charter Tracker",
    titleBn: "ঐতিহাসিক মামলা ও ২০২৪–২০২৬ আদালতের রায় ও জুলাই সনদ",
    blockNumber: 4,
    digestPages: "450–452, 464–469",
    coverageSummary:
      "Anwar Hossain (8th), Masdar Hossain (22/116), Italian Marble (5th), 16th Review (Oct 2024 SJC), 15th Verdicts (Dec 2024 / Jul 2026), 13th Revival (Nov 2025 / Mar 2026), July Charter (Oct 2025), Feb 2026 Referendum (68.26% Yes), Pending 18th Amendment Bill (Jan 2027).",
    verificationCriterion:
      "Separate accurately what is operative by SC judgment vs. pending 18th Amendment Bill in both Preli and Written.",
  },
  {
    sliceKey: "S12",
    title: "Interleaved Trap-Pair Discrimination (Matrix A & B)",
    titleBn: "বিভ্রান্তিকর অনুচ্ছেদ ও প্রতিষ্ঠান তুলনামূলক ড্রিল",
    blockNumber: 1,
    digestPages: "444–450",
    coverageSummary:
      "Drill Education (17 vs FR), Equality (19/27/28/29), Writ (44 vs 102), 6th vs 7th Schedule, Executive vs Judiciary (64/77), Money Bill vs AFS (81 vs 87), and printed vs operative Art. 7B/142.",
    verificationCriterion:
      "Score ≥90% on mixed trap-pair MCQs without falling for -0.50 adjacent-article distractors.",
  },
  {
    sliceKey: "S13",
    title: "10th–50th BCS PYQs & -0.50 Expected-Value Sweep",
    titleBn: "১০ম–৫০তম বিসিএস প্রশ্নব্যাংক ও -০.৫০ নেগেটিভ মার্কিং কৌশল",
    blockNumber: 4,
    digestPages: "443–469",
    coverageSummary:
      "BPSC recurring PYQs (44th–50th BCS) + Expected-Value decision rule (+1.00 certain, +0.25 50/50, 0.00 1-of-3 skip, -0.125 blind guess skip) + 4-Block range elimination for Tier-3 articles.",
    verificationCriterion:
      "Hit ≥85% net score on mixed -0.50 Constitution drills and log every missed PYQ into FSRS.",
  },
  {
    sliceKey: "S14",
    title: "200-Mark Written (Code 005) Blue-Ink Citation Outlines",
    titleBn: "২০০ নম্বরের লিখিত পরীক্ষার ব্লু-ইংক অনুচ্ছেদ ও বিশ্লেষণ",
    blockNumber: 2,
    digestPages: "443–469",
    coverageSummary:
      "Transform Preli articles into 10- and 20-mark analytical paragraphs with blue-ink citations across Judicial Independence (70+96), Basic Structure (7+100+142), Lower Judiciary (22+116), Writs (44+102), Caretaker & July Charter.",
    verificationCriterion:
      "Produce 8–12 accurate Article and landmark case citations per analytical outline closed-book.",
  },
];

export interface PalaceStationMeta {
  stationNumber: number;
  stationName: string;
  stationNameBn: string;
  articleRange: string;
  visualTheme: string;
  articles: Array<{
    article: string;
    title: string;
    visualCue: string;
    examAnchor?: string;
  }>;
}

export const HOME_MEMORY_PALACE_STATIONS: PalaceStationMeta[] = [
  {
    stationNumber: 1,
    stationName: "Front Gate",
    stationNameBn: "১. সদর দরজা (Front Gate)",
    articleRange: "Art. 26–30",
    visualTheme: "Equality & Status",
    articles: [
      {
        article: "26",
        title: "Laws inconsistent with Fundamental Rights to be void",
        visualCue: 'A giant red "VOID" stamp crushes bad laws at the gate.',
      },
      {
        article: "27",
        title: "Equality before law",
        visualCue: "Golden justice scales balance evenly on the threshold.",
        examAnchor: "38th BCS",
      },
      {
        article: "28",
        title: "Discrimination on grounds of religion, sex, etc. + 28(2) women's equality",
        visualCue: "A protective shield covers women, children, and backward citizens.",
      },
      {
        article: "29",
        title: "Equality of opportunity in public employment",
        visualCue: "A BPSC job circular notice hangs beside the front gate.",
        examAnchor: "47th BCS",
      },
      {
        article: "30",
        title: "Prohibition of foreign titles without Presidential approval",
        visualCue: "A gate guard stops foreign medals without the President's stamp.",
      },
    ],
  },
  {
    stationNumber: 2,
    stationName: "Entry Hallway",
    stationNameBn: "২. প্রবেশ পথ (Entry Hallway)",
    articleRange: "Art. 31–35",
    visualTheme: "Life, Arrest & Trial",
    articles: [
      {
        article: "31",
        title: "Right to protection of law",
        visualCue: "A legal umbrella in the hallway shields you from arbitrary harm.",
      },
      {
        article: "32",
        title: "Protection of right to life and personal liberty",
        visualCue: "A glass-domed glowing heart symbolizes life and liberty.",
      },
      {
        article: "33",
        title: "Safeguards as to arrest and detention (24h magistrate)",
        visualCue: "Handcuffs unlock via a Habeas Corpus safeguard key.",
        examAnchor: "50th BCS",
      },
      {
        article: "34",
        title: "Prohibition of forced labour",
        visualCue: "Snapped iron chains on the floor ban forced labour.",
      },
      {
        article: "35",
        title: "Protection in respect of trial and punishment (no torture / double jeopardy)",
        visualCue: "A courtroom gavel blocks unlawful punishment and torture.",
      },
    ],
  },
  {
    stationNumber: 3,
    stationName: "Living Room",
    stationNameBn: "৩. বসার ঘর (Living Room)",
    articleRange: "Art. 36–41",
    visualTheme: "Six Civic Freedoms",
    articles: [
      {
        article: "36",
        title: "Freedom of movement",
        visualCue: "Walk freely across the living room.",
      },
      {
        article: "37",
        title: "Freedom of assembly (peacefully, without arms)",
        visualCue: "Family gathers peacefully without any arms.",
      },
      {
        article: "38",
        title: "Freedom of association (unions / parties)",
        visualCue: "Raise an association banner in the center.",
      },
      {
        article: "39",
        title: "Freedom of thought, conscience, speech & press",
        visualCue: "Speak into a microphone beside a printing press.",
      },
      {
        article: "40",
        title: "Freedom of profession or occupation",
        visualCue: "Lift your work briefcase.",
      },
      {
        article: "41",
        title: "Freedom of religion",
        visualCue: "Step onto a peaceful prayer space.",
        examAnchor: "44th BCS",
      },
    ],
  },
  {
    stationNumber: 4,
    stationName: "Bedroom Safe",
    stationNameBn: "৪. শয়নকক্ষের সিন্দুক (Bedroom Safe)",
    articleRange: "Art. 42–44",
    visualTheme: "Home & Writ Key",
    articles: [
      {
        article: "42",
        title: "Rights to property",
        visualCue: "A land deed locks safely inside your desk.",
      },
      {
        article: "43",
        title: "Protection of home and correspondence",
        visualCue: "A deadbolt and sealed envelope guard home and letters.",
      },
      {
        article: "44",
        title: "Enforcement of Fundamental Rights (move High Court Division)",
        visualCue:
          'A brass key labeled "High Court Art. 102" unlocks enforcement when Stations 1–3 are violated (44(2) struck down 2024–2026).',
        examAnchor: "44th BCS & 2024–26 Verdict",
      },
    ],
  },
];

export const MNEMONIC_PEGS_AND_LADDERS = {
  watchdogLadder: [
    { step: "118", body: "Election Commission (নির্বাচন কমিশন)", delta: "Anchor" },
    { step: "127", body: "Comptroller & Auditor-General (সিএজি)", delta: "+9" },
    { step: "137", body: "Public Service Commission (পিএসসি)", delta: "+10" },
  ],
  majorSystemPegs: [
    {
      article: "77",
      title: "Ombudsman (ন্যায়পাল)",
      phonetic: "7-7 = K-K",
      hook: "King's Key / Cake auditing ministries (44th BCS — sits in Part V Legislature).",
    },
    {
      article: "93",
      title: "Presidential Ordinance (অধ্যাদেশ)",
      phonetic: "9-3 = B-M",
      hook: "Boom! Instant presidential law when Parliament is dissolved or not in session.",
    },
    {
      article: "64",
      title: "Attorney-General (অ্যাটর্নি জেনারেল)",
      phonetic: "6-4 = Ch-R",
      hook: "Chair placed inside the Executive Cabinet hall (46th BCS trap: NOT in Part VI Judiciary!).",
    },
  ],
  sevenSchedulesLadder: [
    { num: "1st", title: "Laws effective notwithstanding Fundamental Rights (Art. 47)" },
    { num: "2nd", title: "Omitted (Election of President — deleted by 4th Amendment)" },
    { num: "3rd", title: "Oaths and Affirmations (Art. 148)" },
    { num: "4th", title: "Transitional and Temporary Provisions (Art. 150)" },
    { num: "5th", title: "7 March 1971 Historic Speech (added by 15th Amendment)" },
    { num: "6th", title: "26 March 1971 Declaration of Independence (স্বাধীনতার ঘোষণা — shorter word)" },
    { num: "7th", title: "10 April 1971 Proclamation of Independence (স্বাধীনতার ঘোষণাপত্র — longer word, 40th BCS)" },
  ],
  sevenFoundingDates: [
    { date: "7 March 1971", event: "Historic Speech at Racecourse Maidan (5th Schedule)" },
    { date: "26 March 1971", event: "Declaration of Independence (6th Schedule)" },
    { date: "10 April 1971", event: "Proclamation of Independence — Mujibnagar (7th Schedule)" },
    {
      date: "10 April 1972",
      event:
        "1st session of Constituent Assembly; 34-member Drafting Committee formed (Chair: Dr. Kamal Hossain; only female: Razia Banu; lone opposition: Surenjit Sen Gupta).",
    },
    { date: "12 October 1972", event: "Draft Constitution Bill introduced (14th & 42nd BCS)" },
    {
      date: "4 November 1972",
      event:
        "Constitution adopted (18 Kartick 1379 B.S.); handwritten by A.K.M. Abdur Rauf, artwork led by Hashem Khan (43rd & 50th BCS).",
    },
    {
      date: "16 December 1972",
      event: "Constitution commenced (Art. 153; 20th, 40th & 50th BCS).",
    },
  ],
};

export interface TrapMatrixItem {
  id: string;
  title: string;
  itemA: string;
  itemB: string;
  decisiveDistinction: string;
}

export const TRAP_MATRIX_A: TrapMatrixItem[] = [
  {
    id: "trap-edu",
    title: "Education vs. Fundamental Rights",
    itemA: "Art. 17 — Free & compulsory education (Part II — FPSP)",
    itemB: "Art. 26–44 — Fundamental Rights (Part III)",
    decisiveDistinction:
      "Education is a non-enforceable Fundamental Principle (Part II), NOT a judicially enforceable Fundamental Right (49th Special & repeated BCS trap).",
  },
  {
    id: "trap-equality",
    title: "The Four 'Equality' Clauses",
    itemA: "Art. 19 (Equality of opportunity — FPSP, Part II) & Art. 27 (Equality before law — Part III)",
    itemB: "Art. 28 (No discrimination; 28(2) women's equality) & Art. 29 (Public employment)",
    decisiveDistinction:
      "Keywords: opportunity policy = 19; before law = 27; religion/sex/women = 28; government jobs = 29 (47th BCS).",
  },
  {
    id: "trap-writ",
    title: "Enforcement Right vs. Writ Jurisdiction",
    itemA: "Art. 44 — Citizen's Fundamental Right to move the High Court Division",
    itemB: "Art. 102 — High Court Division's power/jurisdiction to issue writs",
    decisiveDistinction:
      "Art. 44 grants the citizen's right to file; Art. 102 grants the High Court's writ power (Habeas Corpus, etc. — 44th & 50th BCS).",
  },
  {
    id: "trap-schedules",
    title: "6th vs. 7th Schedule",
    itemA: "6th Schedule — 26 March 1971 Declaration of Independence (স্বাধীনতার ঘোষণা)",
    itemB: "7th Schedule — 10 April 1971 Proclamation of Independence (স্বাধীনতার ঘোষণাপত্র)",
    decisiveDistinction:
      "Chronological order (26 Mar → 6th; 10 Apr → 7th) plus word length (ঘোষণা shorter vs ঘোষণাপত্র longer — 40th BCS).",
  },
  {
    id: "trap-ag",
    title: "Attorney-General vs. Judiciary",
    itemA: "Art. 64 — Attorney-General of Bangladesh (Part IV, Ch. V — Executive)",
    itemB: "Art. 94–117 — The Judiciary (Part VI)",
    decisiveDistinction:
      "Art. 64 sits inside Part IV (The Executive), NOT Part VI (The Judiciary) — classic 46th BCS trap.",
  },
  {
    id: "trap-ombudsman",
    title: "Ombudsman Placement",
    itemA: "Art. 77 — Ombudsman / ন্যায়পাল (Part V, Ch. I — Legislature)",
    itemB: "Watchdogs in Parts VII–IX (118, 127, 137)",
    decisiveDistinction:
      "Ombudsman sits inside Part V (Legislature), not Part IV Executive or Part IX Services (44th BCS).",
  },
  {
    id: "trap-budget",
    title: "Two Financial Terms (No 'Budget' Word)",
    itemA: "Art. 81 — Money Bill (অর্থবিল)",
    itemB: "Art. 87 — Annual Financial Statement (বার্ষিক আর্থিক বিবৃতি)",
    decisiveDistinction:
      "The Constitution never uses the word 'Budget' — it specifies 'Annual Financial Statement' under Art. 87.",
  },
  {
    id: "trap-7b-2026",
    title: "Printed Art. 7B vs. 2024–2026 Verdict",
    itemA: "Printed bdlaws text: Art. 7A, 7B, 44(2) still printed",
    itemB: "HCD 17 Dec 2024 & AD 9 Jul 2026: Art. 7A, 7B, 44(2) struck down",
    decisiveDistinction:
      "Follow question wording: 'Which article barred amending basic provisions?' → 7B; 'Which 15th Amend provisions were struck down?' → 7A, 7B, 44(2), caretaker abolition, referendum repeal.",
  },
];

export interface InstitutionMatrixItem {
  office: string;
  officeBn: string;
  partAndArticles: string;
  tenureOrAge: string;
  keyAnchor2026: string;
}

export const INSTITUTIONS_MATRIX_B: InstitutionMatrixItem[] = [
  {
    office: "President",
    officeBn: "রাষ্ট্রপতি",
    partAndArticles: "Part IV, Ch. I (Art. 48–54)",
    tenureOrAge: "5-year term; max 2 terms (Art. 50); min age 35",
    keyAnchor2026:
      "Head of state acting largely on PM/Cabinet advice; mercy (49); impeachment (52); Speaker acts in absence (54).",
  },
  {
    office: "Supreme Court Judges",
    officeBn: "সুপ্রিম কোর্টের বিচারক",
    partAndArticles: "Part VI, Ch. I (Art. 94–96)",
    tenureOrAge: "Up to age 67 (raised from 65 by 14th Amendment)",
    keyAnchor2026:
      "Appointed by President (Art. 95 — 46th BCS); removed via Supreme Judicial Council (Art. 96 — confirmed 20 Oct 2024).",
  },
  {
    office: "Election Commission (EC)",
    officeBn: "নির্বাচন কমিশন",
    partAndArticles: "Part VII (Art. 118–126)",
    tenureOrAge: "5 years from entering office (Art. 118(3))",
    keyAnchor2026:
      "Independent electoral body overseeing elections & voter rolls (Art. 122: voter age 18).",
  },
  {
    office: "Comptroller & Auditor-General (CAG)",
    officeBn: "মহা হিসাব-নিরীক্ষক ও নিয়ন্ত্রক",
    partAndArticles: "Part VIII (Art. 127–132)",
    tenureOrAge: "5 years or age 65, whichever is earlier (Art. 129(1))",
    keyAnchor2026:
      "Audits public accounts; removed only in like manner and on like grounds as an SC Judge (Art. 129(2)).",
  },
  {
    office: "Public Service Commission (PSC)",
    officeBn: "সরকারি কর্ম কমিশন",
    partAndArticles: "Part IX, Ch. II (Art. 137–141)",
    tenureOrAge: "5 years or age 65, whichever is earlier (Art. 139(1); 14th Amend)",
    keyAnchor2026:
      "Conducts BCS & civil service exams (Art. 140); constitutional pillar of merit recruitment.",
  },
  {
    office: "Attorney-General & Ombudsman",
    officeBn: "অ্যাটর্নি জেনারেল ও ন্যায়পাল",
    partAndArticles: "Art. 64 (Part IV, Ch. V) & Art. 77 (Part V, Ch. I)",
    tenureOrAge: "No fixed 65/67 age cap like CAG/PSC/SC",
    keyAnchor2026:
      "Classification traps: Attorney-General = Executive (46th BCS); Ombudsman = Legislature chapter (44th BCS).",
  },
];

export interface AmendmentEraItem {
  number: string;
  era: 1 | 2 | 3 | 4;
  eraLabel: string;
  dateEnacted: string;
  coreProvisions: string;
  status2026: "in_force" | "struck_down" | "partly_void" | "repealed" | "spent" | "revived";
  statusLabel: string;
}

export const SEVENTEEN_AMENDMENTS_ERAS: AmendmentEraItem[] = [
  {
    number: "1st",
    era: 1,
    eraLabel: "Era 1: Early Republic & Consolidation (1973–1975)",
    dateEnacted: "15 Jul 1973",
    coreProvisions: "Inserted Art. 47(3) & 47A enabling trial of war crimes, genocide & crimes against humanity.",
    status2026: "in_force",
    statusLabel: "In force",
  },
  {
    number: "2nd",
    era: 1,
    eraLabel: "Era 1: Early Republic & Consolidation (1973–1975)",
    dateEnacted: "22 Sep 1973",
    coreProvisions: "Inserted Part IXA (Art. 141A–141C) Emergency Provisions; substituted Art. 33.",
    status2026: "in_force",
    statusLabel: "In force",
  },
  {
    number: "3rd",
    era: 1,
    eraLabel: "Era 1: Early Republic & Consolidation (1973–1975)",
    dateEnacted: "28 Nov 1974",
    coreProvisions: "Amended Art. 2 for Bangladesh–India land boundary & enclave exchange.",
    status2026: "in_force",
    statusLabel: "In force",
  },
  {
    number: "4th",
    era: 1,
    eraLabel: "Era 1: Early Republic & Consolidation (1973–1975)",
    dateEnacted: "25 Jan 1975",
    coreProvisions: "Parliamentary → Presidential system; single-party system (Part VIA); omitted 2nd Schedule.",
    status2026: "repealed",
    statusLabel: "Repealed / Superseded",
  },
  {
    number: "5th",
    era: 2,
    eraLabel: "Era 2: Martial Law & Presidential Rule (1979–1990)",
    dateEnacted: "6 Apr 1979",
    coreProvisions: "Validated martial law (15 Aug 1975–9 Apr 1979) via 4th Schedule Para 18; altered state principles.",
    status2026: "struck_down",
    statusLabel: "Struck down (Italian Marble Works)",
  },
  {
    number: "6th",
    era: 2,
    eraLabel: "Era 2: Martial Law & Presidential Rule (1979–1990)",
    dateEnacted: "10 Jul 1981",
    coreProvisions: "Amended Art. 51 & 66 allowing Vice-President/Acting President to contest election.",
    status2026: "repealed",
    statusLabel: "Repealed",
  },
  {
    number: "7th",
    era: 2,
    eraLabel: "Era 2: Martial Law & Presidential Rule (1979–1990)",
    dateEnacted: "11 Nov 1986",
    coreProvisions: "Validated martial law (24 Mar 1982–11 Nov 1986) via 4th Schedule Para 19.",
    status2026: "struck_down",
    statusLabel: "Struck down by SC",
  },
  {
    number: "8th",
    era: 2,
    eraLabel: "Era 2: Martial Law & Presidential Rule (1979–1990)",
    dateEnacted: "Jun 1988",
    coreProvisions: "Inserted Art. 2A (Islam state religion); 'Bengali'→'Bangla', 'Dacca'→'Dhaka'; 6 permanent HC benches (Art. 100).",
    status2026: "partly_void",
    statusLabel: "Partly void (Art. 100 benches struck down in Anwar Hossain 1989)",
  },
  {
    number: "9th",
    era: 2,
    eraLabel: "Era 2: Martial Law & Presidential Rule (1979–1990)",
    dateEnacted: "Jul 1989",
    coreProvisions: "Direct election of Vice-President; capped President to two consecutive 5-year terms.",
    status2026: "repealed",
    statusLabel: "Repealed",
  },
  {
    number: "10th",
    era: 2,
    eraLabel: "Era 2: Martial Law & Presidential Rule (1979–1990)",
    dateEnacted: "12 Jun 1990",
    coreProvisions: "Reserved 30 parliamentary seats for women for 10 years (Art. 65).",
    status2026: "spent",
    statusLabel: "Spent (superseded by 14th/15th/17th)",
  },
  {
    number: "11th",
    era: 3,
    eraLabel: "Era 3: Democratic Restoration (1991–2004)",
    dateEnacted: "6 Aug 1991",
    coreProvisions: "Validated CJ Shahabuddin Ahmed as Acting President and return to Chief Justice (4th Sch. Para 21).",
    status2026: "spent",
    statusLabel: "Spent (transitional)",
  },
  {
    number: "12th",
    era: 3,
    eraLabel: "Era 3: Democratic Restoration (1991–2004)",
    dateEnacted: "Ref. 15 Sep 1991",
    coreProvisions: "Restored Parliamentary Democracy (PM executive head; 83.6% Yes in referendum); tightened Art. 70.",
    status2026: "in_force",
    statusLabel: "In force",
  },
  {
    number: "13th",
    era: 3,
    eraLabel: "Era 3: Democratic Restoration (1991–2004)",
    dateEnacted: "26 Mar 1996",
    coreProvisions: "Inserted Ch. IIA (Art. 58B–58E) Non-Party Caretaker Govt (Chief Adviser + up to 10 advisers).",
    status2026: "revived",
    statusLabel: "Revived prospectively by AD (20 Nov 2025; full verdict 15 Mar 2026)",
  },
  {
    number: "14th",
    era: 3,
    eraLabel: "Era 3: Democratic Restoration (1991–2004)",
    dateEnacted: "16 May 2004",
    coreProvisions: "Women's seats 30→45; SC Judge age 65→67 (Art. 96); CAG & PSC age to 65 (Art. 129, 139); portraits.",
    status2026: "in_force",
    statusLabel: "In force",
  },
  {
    number: "15th",
    era: 4,
    eraLabel: "Era 4: Post-2011 & 2024–2026 Reversals",
    dateEnacted: "Jun 2011 (Act XIV)",
    coreProvisions: "Altered 54 provisions: restored 4 principles, abolished Caretaker & Art. 142 referendum, added 4A, 7A, 7B, 18A, 23A, Sch. 5–7; women's seats 45→50.",
    status2026: "partly_void",
    statusLabel: "Partly void (HCD 17 Dec 2024; AD upheld 9 Jul 2026): 7A, 7B, 44(2), Caretaker abolition & referendum repeal struck down",
  },
  {
    number: "16th",
    era: 4,
    eraLabel: "Era 4: Post-2011 & 2024–2026 Reversals",
    dateEnacted: "2014",
    coreProvisions: "Shifted SC Judge removal from Supreme Judicial Council to Parliament (2/3rd) under Art. 96.",
    status2026: "struck_down",
    statusLabel: "Struck down (2017; AD review disposed 20 Oct 2024 → SJC stands)",
  },
  {
    number: "17th",
    era: 4,
    eraLabel: "Era 4: Post-2011 & 2024–2026 Reversals",
    dateEnacted: "8 Jul 2018",
    coreProvisions: "Extended 50 reserved seats for women in Parliament for another 25 years.",
    status2026: "in_force",
    statusLabel: "In force",
  },
];

export const LIVE_2024_2026_TRACKER = [
  {
    id: "verdict-16th",
    tag: "OPERATIVE SC VERDICT",
    title: "Art. 96 Supreme Judicial Council Confirmed",
    timeline: "AD review disposed 20 Oct 2024 · Full judgment 5 Jun 2025",
    summary:
      "16th Amendment invalidation stands; Supreme Court Judges are removed exclusively via the Supreme Judicial Council under Art. 96, not Parliament.",
  },
  {
    id: "verdict-15th",
    tag: "OPERATIVE SC VERDICT",
    title: "15th Amendment Partial Strike-Down (7A, 7B, 44(2) Void + Art. 142 Referendum Restored)",
    timeline: "HCD (Justices Farah Mahbub & Debashish Ray Chowdhury) 17 Dec 2024 · AD (CJ Zubayer Rahman Chowdhury) 9 Jul 2026",
    summary:
      "Articles 7A, 7B, and 44(2), Caretaker abolition, and referendum repeal are void. Art. 142 referendum is restored for Preamble or Arts. 8, 48, 56, 142. Remainder of 15th Amendment stands unless Parliament amends.",
  },
  {
    id: "verdict-13th",
    tag: "OPERATIVE SC VERDICT",
    title: "Non-Party Caretaker Government (Ch. IIA: Art. 58B–58E) Revived Prospectively",
    timeline: "7-member AD bench (CJ Dr. Syed Refaat Ahmed) 20 Nov 2025 · Full verdict 15 Mar 2026",
    summary:
      "Unanimously overturned the 2011 4–3 ruling as 'manifestly flawed'. Art. 58A and Chapter IIA (58B–58E) are restored prospectively to operate upon dissolution of the 13th Parliament ahead of the 14th parliamentary election.",
  },
  {
    id: "verdict-116",
    tag: "STAYED PENDING APPEAL",
    title: "Art. 116 Subordinate Courts Control & Separate Secretariat",
    timeline: "HCD 2 Sep 2025 · AD stay 9 Jun 2026 pending appeal",
    summary:
      "High Court restored 1972 Supreme Court control and directed a separate secretariat; Appellate Division stayed the secretariat judgment on 9 Jun 2026 pending appeal.",
  },
  {
    id: "july-charter-18th",
    tag: "PENDING 18TH AMENDMENT BILL",
    title: "July National Charter, Feb 2026 Referendum & Jan 2027 18th Amendment Bill",
    timeline: "NCC (Prof. Ali Riaz, 84 proposals) signed 17 Oct 2025 · Referendum 12 Feb 2026 (60.00% turnout, 68.26% Yes) · Committee 12th meeting 12 Dec 2026",
    summary:
      "The Feb 2026 referendum created a politically binding mandate—not a self-executing amendment. The 13th Parliament Special Committee (Chair: Salahuddin Ahmed) is finalizing an 18th Amendment Bill (expected Jan 2027): 100-seat proportional Upper House/Senate, 10-yr PM lifetime cap, 90d (+30d) Caretaker term, and narrowing Art. 70 solely to Finance Bills and confidence votes.",
  },
];

export interface WrittenWhyTheme {
  themeKey: string;
  title: string;
  preliArticlesLinked: string;
  landmarkCases: string;
  promptText: string;
  whyBridgeHint: string;
  targetArticles: string[];
}

export const WRITTEN_WHY_THEMES: WrittenWhyTheme[] = [
  {
    themeKey: "judicial_independence_art70",
    title: "Judicial Independence & Art. 70 Floor-Crossing",
    preliArticlesLinked: "Art. 70 + Art. 96 + 16th Amendment + July Charter",
    landmarkCases: "16th Amendment Verdict (2017; AD review disposed 20 Oct 2024)",
    promptText:
      "Explain why Article 70's anti-defection bar directly affected the Supreme Court's 16th Amendment ruling on Article 96, and how the July National Charter proposes reforming Article 70.",
    whyBridgeHint:
      "Because Art. 70 bars MPs from voting against their party, Parliament cannot hold free conscience votes—so giving Parliament judge-removal power under Art. 96 threatened judicial independence. Thus the Supreme Judicial Council stands, and the July Charter proposes restricting Art. 70 solely to Finance Bills and confidence votes.",
    targetArticles: ["70", "96", "16th", "July Charter"],
  },
  {
    themeKey: "basic_structure_142",
    title: "Basic Structure Doctrine & Amendment Limits (Art. 142)",
    preliArticlesLinked: "Art. 7(2) + Art. 100 + Art. 142 + Art. 7A/7B",
    landmarkCases: "Anwar Hossain Chowdhury (1989) & 15th Amendment Verdicts (2024–2026)",
    promptText:
      "Analyze how the Basic Structure Doctrine limits parliamentary amending power under Article 142, linking the 8th Amendment case (Art. 100) to the 2024–2026 15th Amendment verdicts (Arts. 7A, 7B, 142).",
    whyBridgeHint:
      "Even a 2/3rd parliamentary supermajority under Art. 142 cannot destroy the Constitution's essential identity—first established in Anwar Hossain Chowdhury (1989) to strike down decentralized HC benches (Art. 100), and later invoked in 2024–2026 to void Arts. 7A/7B and restore the Art. 142 referendum.",
    targetArticles: ["7", "100", "142", "7B", "Anwar", "15th"],
  },
  {
    themeKey: "lower_judiciary_separation",
    title: "Separation of Lower Judiciary (Art. 22 & Art. 116)",
    preliArticlesLinked: "Art. 22 + Art. 116 + Art. 116A",
    landmarkCases: "Masdar Hossain (1999/2007) & 2025–2026 Art. 116 Stay",
    promptText:
      "Trace the constitutional tension between Article 22 (separation of judiciary) and Article 116 (control of subordinate courts) from Masdar Hossain to the 2025–2026 Supreme Court proceedings.",
    whyBridgeHint:
      "Art. 22 sets the FPSP policy ideal, Masdar Hossain (52 DLR (AD) 82, implemented 1 Nov 2007) operationalized separation from the executive, while ongoing Art. 116 litigation centers on whether Law Ministry/executive involvement in lower-judge postings creates dual administration.",
    targetArticles: ["22", "116", "116A", "Masdar"],
  },
  {
    themeKey: "fundamental_rights_writs",
    title: "Fundamental Rights Enforcement & Writ Remedies (Art. 33, 44, 102)",
    preliArticlesLinked: "Art. 26 + Art. 27 + Art. 32 + Art. 33 + Art. 44 + Art. 102",
    landmarkCases: "15th Amendment Verdict on Art. 44(2)",
    promptText:
      "Distinguish the citizen's right under Article 44 from the High Court Division's writ jurisdiction under Article 102, and illustrate how Article 33 safeguards connect to Habeas Corpus.",
    whyBridgeHint:
      "Art. 26 voids inconsistent laws, Art. 32–33 protect life, liberty, and arrest safeguards (24h magistrate), Art. 44 grants the citizen's enforceable right to move the HCD (with 44(2) voided in 2024–2026), and Art. 102 empowers the HCD to issue Habeas Corpus and other writs.",
    targetArticles: ["26", "32", "33", "44", "102", "15th"],
  },
  {
    themeKey: "caretaker_electoral_integrity",
    title: "Caretaker Revival & Electoral Integrity (Ch. IIA & Part VII)",
    preliArticlesLinked: "Art. 58A + Art. 58B–58E + Art. 118 + Art. 119 + Art. 142",
    landmarkCases: "13th Amendment AD Review (20 Nov 2025) & Feb 2026 Referendum",
    promptText:
      "Explain the prospective revival of the Non-Party Caretaker Government (Chapter IIA: Arts. 58B–58E) alongside Election Commission independence (Art. 118) and the Feb 2026 Referendum mandate.",
    whyBridgeHint:
      "On 20 Nov 2025 (full verdict 15 Mar 2026), the AD prospectively revived Ch. IIA (58B–58E) for the 14th parliamentary election, complementing EC independence under Art. 118; meanwhile, the Feb 2026 referendum (68.26% Yes) mandates a formal Art. 142 Amending Act for Charter reforms.",
    targetArticles: ["58B", "118", "119", "142", "13th", "July Charter"],
  },
  {
    themeKey: "fpsp_welfare_environment",
    title: "FPSP Directives: Education, Health, Environment & Foreign Policy",
    preliArticlesLinked: "Art. 8 + Art. 15 + Art. 17 + Art. 18A + Art. 25",
    landmarkCases: "Part II Non-Enforceability vs Judicial Interpretation",
    promptText:
      "Discuss how Part II Fundamental Principles (Arts. 8, 15, 17, 18A, 25) guide governance on education, climate/biodiversity, and foreign policy despite being non-justiciable.",
    whyBridgeHint:
      "While Part II principles (Art. 8) are not directly enforceable like Part III rights, Art. 15 (basic necessities), Art. 17 (education), Art. 18A (environment & biodiversity), and Art. 25 (non-aligned peaceful foreign policy) anchor statutory policy and constitutional interpretation.",
    targetArticles: ["8", "15", "17", "18A", "25"],
  },
];
