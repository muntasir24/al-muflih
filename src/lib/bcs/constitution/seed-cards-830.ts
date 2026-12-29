import rawBdlaws from "./bdlaws-raw.json";
import { CONSTITUTION_150_UNITS } from "./curriculum-150-units";
import {
  ALL_17_AMENDMENTS,
  COMPARISON_MATRICES_7,
  LANDMARK_18_CASES,
} from "./jurisprudence-and-matrices";
import {
  buildBeginnerSummaries,
  getArticleTier,
  LIVING_LAW_OVERLAYS,
  SCHEDULES_1_TO_7,
} from "./living-law-overlays";
import {
  ART_153_DIVERGENCES,
  SHADHU_GRAMMAR_KEY,
  SHADHU_LEXICON_120,
} from "./shadhu-lexicon";
import type { ConstSeedCardSpec } from "../constitution-types";

interface RawArticle {
  articleKey: string;
  numberEn: string;
  numberBn: string;
  partNumber: number | null;
  marginalTitleEn: string;
  marginalTitleBn: string;
}

const RAW_ARTICLES = (rawBdlaws as { articles: Record<string, RawArticle> }).articles;

const ARTICLE_TO_UNIT = new Map<string, number>();
for (const u of CONSTITUTION_150_UNITS) {
  for (const k of u.articleKeys) {
    if (!ARTICLE_TO_UNIT.has(k)) {
      ARTICLE_TO_UNIT.set(k, u.unitNumber);
    }
  }
}

function unitForArticle(articleKey: string, fallbackPart?: number | null): number {
  const direct = ARTICLE_TO_UNIT.get(articleKey);
  if (direct) return direct;
  if (!fallbackPart || fallbackPart <= 3) return 29;
  if (fallbackPart <= 6) return 99;
  return 135;
}

function concise(text: string, maxLen = 140): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  let cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  if (lastSpace > Math.floor(maxLen * 0.6)) {
    cut = cut.slice(0, lastSpace);
  }
  cut = cut.replace(/[\u09CD\u200C\u200D]+$/, "").trimEnd();
  return `${cut}…`;
}

function buildSeedCards830(): ConstSeedCardSpec[] {
  const cards: ConstSeedCardSpec[] = [];
  const seen = new Set<string>();

  const pushCard = (c: ConstSeedCardSpec) => {
    if (seen.has(c.seedCode)) return;
    if (cards.length >= 845) return; // Keep strictly <= 850 hard ceiling
    seen.add(c.seedCode);
    cards.push(c);
  };

  // 1. Curated High-Precision Numerical / Quorum / Office / Trap Cards (NUM, OFF, TRP)
  const PRECISION_CARDS: ConstSeedCardSpec[] = [
    {
      seedCode: "c_num_1972_adopt", unitNumber: 2, articleKey: "preamble", partNumber: null, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "সংবিধান গণপরিষদে গৃহীত হওয়ার বাংলা ও ইংরেজি তারিখ কত?",
      frontPromptEn: "Exact date the Constitution was adopted & enacted in the Constituent Assembly?",
      backAnswerBn: "৪ নভেম্বর ১৯৭২ (১৮ কার্তিক ১৩৭৯ বঙ্গাব্দ)।",
      backAnswerEn: "4 November 1972 (18 Kartick 1379 B.S.).",
      elaborationWhyHook: "Distinguish adoption (4 Nov 1972) from commencement (16 Dec 1972, Art. 153).",
    },
    {
      seedCode: "c_num_1972_commence", unitNumber: 2, articleKey: "art_153", partNumber: 11, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "১৫৩(১) অনুচ্ছেদ অনুযায়ী সংবিধান প্রবর্তনের (কার্যকর হওয়ার) তারিখ কত?",
      frontPromptEn: "Date of commencement of the Constitution under Art. 153(1)?",
      backAnswerBn: "১৬ ডিসেম্বর ১৯৭২ (বিজয় দিবস)।",
      backAnswerEn: "16 December 1972 (Victory Day).",
    },
    {
      seedCode: "c_num_drafting_34", unitNumber: 2, articleKey: "preamble", partNumber: null, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "১৯৭২ সালের ১১ এপ্রিল গঠিত সংবিধান প্রণয়ন কমিটির মোট সদস্য কতজন ছিলেন?",
      frontPromptEn: "How many members sat on the 11 April 1972 Constitution Drafting Committee?",
      backAnswerBn: "৩৪ জন (সভাপতি: ড. কামাল হোসেন; একমাত্র নারী সদস্য: রাজিয়া বানু)।",
      backAnswerEn: "34 members (Chair: Dr. Kamal Hossain; sole female member: Razia Banu).",
    },
    {
      seedCode: "c_num_33_24h", unitNumber: 17, articleKey: "art_33", partNumber: 3, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "সাধারণ গ্রেপ্তারে কত ঘণ্টার মধ্যে ম্যাজিস্ট্রেটের নিকট হাজির করা বাধ্যতামূলক (অনু. ৩৩(২))?",
      frontPromptEn: "Max hours before producing an arrested person before a magistrate (Art. 33(2))?",
      backAnswerBn: "২৪ ঘণ্টার মধ্যে (যাতায়াতের সময় ব্যতীত)।",
      backAnswerEn: "Within 24 hours (excluding journey time).",
      trapContrastNote: "Compare 24h ordinary arrest (33(2)) vs 6m preventive detention Advisory Board (33(4)).",
    },
    {
      seedCode: "c_num_33_6m", unitNumber: 17, articleKey: "art_33", partNumber: 3, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "নিবর্তনমূলক আটকে (অনু. ৩৩(৪)) উপদেষ্টা-পর্ষদের মত ছাড়া সর্বোচ্চ কত মাস আটক রাখা যায়?",
      frontPromptEn: "Max preventive detention period without Advisory Board approval (Art. 33(4))?",
      backAnswerBn: "৬ মাস (উপদেষ্টা-পর্ষদে ৩ জন সদস্য: ২ বিচারক/যোগ্য + ১ জ্যেষ্ঠ কর্মকর্তা)।",
      backAnswerEn: "6 months (3-member Advisory Board: 2 SC Judges/qualified + 1 senior officer).",
    },
    {
      seedCode: "c_num_48_pres_age", unitNumber: 41, articleKey: "art_48", partNumber: 4, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "রাষ্ট্রপতি নির্বাচিত হইবার ন্যূনতম বয়স কত (অনু. ৪৮(৪))?",
      frontPromptEn: "Minimum age to be elected President of Bangladesh (Art. 48(4))?",
      backAnswerBn: "অন্যূন ৩৫ বৎসর (এবং সংসদ-সদস্য হওয়ার যোগ্য)।",
      backAnswerEn: "At least 35 years (plus qualified to be elected MP).",
      trapContrastNote: "Voter = 18; MP/PM = 25; President = 35.",
    },
    {
      seedCode: "c_num_50_2terms", unitNumber: 42, articleKey: "art_50", partNumber: 4, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "একজন ব্যক্তি সর্বোচ্চ কত মেয়াদ রাষ্ট্রপতি পদে থাকতে পারেন (অনু. ৫০(২))?",
      frontPromptEn: "Maximum presidential terms allowed for one person under Art. 50(2)?",
      backAnswerBn: "একাদিক্রমে হোক বা না হোক, সর্বোচ্চ ২ মেয়াদ (প্রতি মেয়াদ ৫ বছর)।",
      backAnswerEn: "Max 2 terms (5 years each), whether consecutive or not.",
    },
    {
      seedCode: "c_num_56_tech", unitNumber: 43, articleKey: "art_56", partNumber: 4, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "মন্ত্রিসভায় সর্বোচ্চ কত অংশ টেকনোক্র্যাট (সংসদ-সদস্য নয় এমন) মন্ত্রী রাখা যায় (অনু. ৫৬(২))?",
      frontPromptEn: "Maximum fraction of non-MP 'technocrat' Ministers in Cabinet (Art. 56(2))?",
      backAnswerBn: "অনধিক এক-দশমাংশ (১/১০ বা ১০%); অন্যূন ৯/১০ এমপি হতে হবে।",
      backAnswerEn: "Not more than 1/10 (10%); at least 9/10 must be MPs.",
    },
    {
      seedCode: "c_num_58c_adv", unitNumber: 44, articleKey: "art_58c", partNumber: 4, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "পুনর্বহালকৃত ৫৮গ অনুচ্ছেদ অনুযায়ী তত্ত্বাবধায়ক সরকারে কতজন উপদেষ্টা ও কত দিনে নিয়োগ?",
      frontPromptEn: "Max Caretaker Advisers & appointment deadline under revived Art. 58C?",
      backAnswerBn: "প্রধান উপদেষ্টা + অনধিক ১০ জন উপদেষ্টা; ১৫ দিনের মধ্যে নিয়োগ (বয়স <= ৭২)।",
      backAnswerEn: "Chief Adviser + max 10 Advisers; appointed within 15 days (max age 72).",
      livingLawBadge: "RESTORED_2025",
    },
    {
      seedCode: "c_num_65_seats", unitNumber: 47, articleKey: "art_65", partNumber: 5, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "জাতীয় সংসদে সাধারণ আসন ও সংরক্ষিত মহিলা আসন সংখ্যা কত (অনু. ৬৫)?",
      frontPromptEn: "Number of direct general seats & reserved women's seats in Parliament (Art. 65)?",
      backAnswerBn: "৩০০ সাধারণ + ৫০ সংরক্ষিত মহিলা আসন = মোট ৩৫০ (২/৩ = ২৩৪)।",
      backAnswerEn: "300 direct seats + 50 reserved women's seats = 350 total (2/3 = 234).",
    },
    {
      seedCode: "c_num_66_moral", unitNumber: 47, articleKey: "art_66", partNumber: 5, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "নৈতিক স্খলনজনিত অপরাধে দণ্ডিত হলে সংসদ-সদস্য হওয়ার অযোগ্যতার শর্ত কী (অনু. ৬৬(২)(ঘ))?",
      frontPromptEn: "Disqualification threshold for moral turpitude conviction under Art. 66(2)(d)?",
      backAnswerBn: "অন্যূন ২ বছর কারাদণ্ড এবং মুক্তিলাভের পর ৫ বছর অতিবাহিত না হওয়া।",
      backAnswerEn: ">= 2 years prison, disqualified until 5 years elapse after release.",
    },
    {
      seedCode: "c_num_67_absent", unitNumber: 48, articleKey: "art_67", partNumber: 5, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "সংসদের অনুমতি ছাড়া একাদিক্রমে কত বৈঠক-দিবস অনুপস্থিত থাকলে এমপির আসন শূন্য হয় (অনু. ৬৭)?",
      frontPromptEn: "Consecutive unauthorized absence threshold vacating an MP's seat (Art. 67)?",
      backAnswerBn: "একাদিক্রমে ৯০ বৈঠক-দিবস (sitting days, ক্যালেন্ডার দিন নয়)।",
      backAnswerEn: "90 consecutive SITTING days (বৈঠক, not calendar days).",
    },
    {
      seedCode: "c_num_72_gap", unitNumber: 49, articleKey: "art_72", partNumber: 5, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "সংসদের দুই অধিবেশনের মধ্যে সর্বোচ্চ কত দিনের বিরতি থাকতে পারে ও কোরাম কত (অনু. ৭২, ৭৫)?",
      frontPromptEn: "Max gap between two Parliamentary sessions (Art. 72) & quorum size (Art. 75)?",
      backAnswerBn: "সর্বোচ্চ ৬০ দিন বিরতি; সংসদের কোরাম = ৬০ জন সংসদ-সদস্য।",
      backAnswerEn: "Max 60 days gap between sessions; Quorum = 60 MPs.",
    },
    {
      seedCode: "c_num_93_ord", unitNumber: 51, articleKey: "art_93", partNumber: 5, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "সংসদের প্রথম বৈঠকের কত দিনের মধ্যে আইনে রূপান্তরিত না হলে অধ্যাদেশ বাতিল হয় (অনু. ৯৩(২))?",
      frontPromptEn: "Days after Parliament's first sitting before an Ordinance lapses (Art. 93(2))?",
      backAnswerBn: "৩০ দিন (২০২৬-এ ২০২৫-এর দুদক অধ্যাদেশ এভাবে তামাদি হয়)।",
      backAnswerEn: "30 days (illustrated in 2026 when the 2025 ACC Ordinance lapsed).",
    },
    {
      seedCode: "c_num_96_retire", unitNumber: 52, articleKey: "art_96", partNumber: 6, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "সুপ্রিম কোর্টের বিচারকদের অবসর বয়সসীমা কত বছর (অনু. ৯৬(১))?",
      frontPromptEn: "Retirement age of Supreme Court Judges under Art. 96(1)?",
      backAnswerBn: "৬৭ বৎসর (১৪তম সংশোধনী ২০০৪-এ ৬৫ থেকে বাড়িয়ে ৬৭ করা হয়)।",
      backAnswerEn: "67 years (raised from 65 by 14th Amendment in 2004).",
    },
    {
      seedCode: "c_num_118_ec", unitNumber: 106, articleKey: "art_118", partNumber: 7, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "নির্বাচন কমিশনের সদস্য সংখ্যা সর্বোচ্চ কত ও মেয়াদ কত বছর (অনু. ১১৮)?",
      frontPromptEn: "Max composition & term of Bangladesh Election Commission (Art. 118)?",
      backAnswerBn: "১ জন CEC + অনধিক ৪ জন নির্বাচন কমিশনার (= ৫ জন); মেয়াদ ৫ বৎসর।",
      backAnswerEn: "1 CEC + max 4 Election Commissioners (= 5 total); 5-year term.",
    },
    {
      seedCode: "c_num_122_voter", unitNumber: 107, articleKey: "art_122", partNumber: 7, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "জাতীয় সংসদ নির্বাচনে ভোটার হওয়ার ন্যূনতম বয়স কত (অনু. ১২২)?",
      frontPromptEn: "Minimum age for voter registration under Art. 122(2)?",
      backAnswerBn: "অন্যূন ১৮ বৎসর।",
      backAnswerEn: "Not less than 18 years.",
    },
    {
      seedCode: "c_num_123_elec", unitNumber: 107, articleKey: "art_123", partNumber: 7, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "সংসদের সাধারণ নির্বাচন কত দিনের মধ্যে অনুষ্ঠিত হতে হয় (অনু. ১২৩(৩))?",
      frontPromptEn: "Constitutional window for holding general elections under Art. 123(3)?",
      backAnswerBn: "মেয়াদ অবসানের পূর্ববর্তী ৯০ দিনের মধ্যে; অথবা সংসদ ভাঙলে পরবর্তী ৯০ দিনে।",
      backAnswerEn: "Within 90 days BEFORE expiry of term, or 90 days AFTER dissolution.",
    },
    {
      seedCode: "c_num_129_cag", unitNumber: 108, articleKey: "art_127", partNumber: 8, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "মহা হিসাব-নিরীক্ষক ও নিয়ন্ত্রক (CAG)-এর পদের মেয়াদ কত (অনু. ১২৯(১))?",
      frontPromptEn: "Tenure & age ceiling of the Comptroller & Auditor-General (Art. 129(1))?",
      backAnswerBn: "দায়িত্ব গ্রহণের তারিখ হইতে ৫ বছর অথবা ৬৫ বছর বয়স (যেটি আগে ঘটে)।",
      backAnswerEn: "5 years from entering office OR age 65, whichever is earlier.",
    },
    {
      seedCode: "c_num_138_psc", unitNumber: 110, articleKey: "art_137", partNumber: 9, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "পিএসসি-র অন্যূন অর্ধেক সদস্যের সরকারি চাকুরির অভিজ্ঞতা কত বছর হতে হয় (অনু. ১৩৮(২))?",
      frontPromptEn: "Required government service years for at least half of PSC members (Art. 138(2))?",
      backAnswerBn: "অন্যূন ২০ বছর (৫ বছর মেয়াদ বা ৬৫ বছর বয়স পর্যন্ত পদে থাকেন)।",
      backAnswerEn: "At least 20 years in service of Bangladesh (5y / age 65 tenure).",
    },
    {
      seedCode: "c_num_141a_emerg", unitNumber: 111, articleKey: "art_141a", partNumber: 9, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "জরুরি অবস্থা ঘোষণার সর্বোচ্চ মেয়াদ ও ১৪১ক(২)(গ)-তে ১৫৩(৩) বাংলা পাঠের বিশেষত্ব কী?",
      frontPromptEn: "Emergency Proclamation duration limit (Art. 141A) & Bangla Art. 153(3) nuance?",
      backAnswerBn: "১২০ দিন ('অনধিক একশত কুড়ি দিন'); বাংলা পাঠে (fn. 92) সংসদ-বর্ধিতকরণ অংশটি বাদ যাওয়ায় ১৫৩(৩) মতে ১২০ দিন কঠোর সীমা।",
      backAnswerEn: "120 days; Bangla PDF fn. 92 dropped parliamentary extension -> strict 120d ceiling under Art. 153(3).",
    },
    {
      seedCode: "c_num_141b_6rights", unitNumber: 111, articleKey: "art_141b", partNumber: 9, tier: "A", cardTag: "NUM", direction: "cloze_precision",
      frontPromptBn: "জরুরি অবস্থায় ১৪১খ অনুচ্ছেদ অনুযায়ী কোন ৬টি মৌলিক অধিকার স্থগিত থাকে?",
      frontPromptEn: "Which exact 6 Articles are suspended by Art. 141B during an Emergency?",
      backAnswerBn: "অনুচ্ছেদ ৩৬, ৩৭, ৩৮, ৩৯, ৪০ এবং ৪২ (জীবনের অধিকার ৩২ নয়!)।",
      backAnswerEn: "Articles 36, 37, 38, 39, 40, and 42 (Art. 32 Right to Life is NOT in 141B).",
    },
    // Single-Cell Office & Oath Cards (OFF)
    {
      seedCode: "c_off_oath_pres", unitNumber: 113, articleKey: "sched_3", partNumber: null, tier: "A", cardTag: "OFF", direction: "cloze_precision",
      frontPromptBn: "তৃতীয় তফসিল অনুযায়ী রাষ্ট্রপতিকে কে শপথ পড়ান এবং রাষ্ট্রপতি কার কাছে পদত্যাগ করেন?",
      frontPromptEn: "Who administers oath to the President & receives the President's resignation?",
      backAnswerBn: "স্পিকার (তৃতীয় তফসিল ও অনুচ্ছেদ ৫০(৩))।",
      backAnswerEn: "The Speaker of Parliament (3rd Schedule & Art. 50(3)).",
    },
    {
      seedCode: "c_off_oath_mp_cec", unitNumber: 113, articleKey: "art_148", partNumber: 11, tier: "A", cardTag: "OFF", direction: "cloze_precision",
      frontPromptBn: "১৪৮(২ক) অনুযায়ী গেজেটের ৩ দিনের মধ্যে স্পিকার শপথ না পড়ালে কে এমপিদের শপথ পড়ান (ফেব্রু ২০২৬ নজির)?",
      frontPromptEn: "Under Art. 148(2A) (applied Feb 2026), who swears in MPs if oath isn't given within 3 days?",
      backAnswerBn: "প্রধান নির্বাচন কমিশনার (CEC) পরবর্তী ৩ দিনের মধ্যে।",
      backAnswerEn: "The Chief Election Commissioner (CEC) within the next 3 days.",
      livingLawBadge: "2026_PRECEDENT",
    },
    {
      seedCode: "c_off_oath_cj", unitNumber: 113, articleKey: "sched_3", partNumber: null, tier: "A", cardTag: "OFF", direction: "cloze_precision",
      frontPromptBn: "প্রধান বিচারপতিকে কে শপথ পড়ান, এবং সুপ্রিম কোর্টের অন্য বিচারপতিদের কে শপথ পড়ান?",
      frontPromptEn: "Who swears in the Chief Justice vs other Supreme Court Judges (3rd Schedule)?",
      backAnswerBn: "প্রধান বিচারপতিকে রাষ্ট্রপতি; অন্যান্য বিচারপতিকে প্রধান বিচারপতি।",
      backAnswerEn: "President swears Chief Justice; Chief Justice swears other SC Judges.",
    },
    {
      seedCode: "c_off_oath_watchdogs", unitNumber: 113, articleKey: "sched_3", partNumber: null, tier: "A", cardTag: "OFF", direction: "cloze_precision",
      frontPromptBn: "সিইসি, সিএজি এবং পিএসসি চেয়ারম্যান/সদস্যদের শপথবাক্য পাঠ করান কে?",
      frontPromptEn: "Who administers oaths to the CEC, CAG, and PSC Chair & Members?",
      backAnswerBn: "প্রধান বিচারপতি (তবে তাঁদের পদত্যাগপত্র পেশ করতে হয় রাষ্ট্রপতির নিকট)।",
      backAnswerEn: "The Chief Justice (though resignations are addressed to the President).",
    },
    {
      seedCode: "c_off_sjc_96", unitNumber: 52, articleKey: "art_96", partNumber: 6, tier: "A", cardTag: "OFF", direction: "cloze_precision",
      frontPromptBn: "সুপ্রিম জুডিশিয়াল কাউন্সিলের (অনু. ৯৬) সদস্য কারা এবং বিচারপতি ছাড়া আর কাদের অপসারণে এটি প্রযোজ্য?",
      frontPromptEn: "Who sits on the Supreme Judicial Council (Art. 96), and which other offices does it cover?",
      backAnswerBn: "প্রধান বিচারপতি + পরবর্তী ২ প্রবীণ বিচারপতি; CEC, ECs, CAG, PSC, ACC ও NHRC।",
      backAnswerEn: "Chief Justice + 2 next senior Judges; also covers CEC, ECs, CAG, PSC, ACC & NHRC.",
      livingLawBadge: "RESTORED_2024",
    },
    {
      seedCode: "c_off_ag_pleasure", unitNumber: 46, articleKey: "art_64", partNumber: 4, tier: "A", cardTag: "OFF", direction: "cloze_precision",
      frontPromptBn: "অ্যাটর্নি-জেনারেল কার সন্তোষানুযায়ী পদে বহাল থাকেন (অনু. ৬৪)?",
      frontPromptEn: "Under what tenure does the Attorney-General hold office (Art. 64(3))?",
      backAnswerBn: "রাষ্ট্রপতির সন্তোষানুযায়ী (তাঁর অপসারণে SJC তদন্ত লাগে না)।",
      backAnswerEn: "During the pleasure of the President (no SJC inquiry required).",
    },
    // Minimal-Pair Confusion Traps (TRP)
    {
      seedCode: "c_trp_52_vs_53", unitNumber: 42, articleKey: "art_52", partNumber: 4, tier: "A", cardTag: "TRP", direction: "minimal_pair_trap",
      frontPromptBn: "বিভ্রান্তি ফাঁদ: অনুচ্ছেদ ৫২ বনাম অনুচ্ছেদ ৫৩-এর মধ্যে মূল পার্থক্য কী?",
      frontPromptEn: "Minimal-Pair Trap: Contrast Presidential removal under Art. 52 vs Art. 53.",
      backAnswerBn: "৫২ = সংবিধান লঙ্ঘন/অসদাচরণে 'অভিশংসন'; ৫৩ = অসামর্থ্যে 'অপসারণ' (মেডিকেল পর্ষদ)।",
      backAnswerEn: "Art. 52 = Impeachment (misconduct); Art. 53 = Removal (incapacity + Medical Board).",
    },
    {
      seedCode: "c_trp_48_3_only2", unitNumber: 41, articleKey: "art_48", partNumber: 4, tier: "A", cardTag: "TRP", direction: "minimal_pair_trap",
      frontPromptBn: "বিভ্রান্তি ফাঁদ: ৪৮(৩) অনুযায়ী রাষ্ট্রপতি কি ক্ষমা প্রদর্শনে (৪৯) বা অ্যাটর্নি-জেনারেল নিয়োগে স্বাধীন?",
      frontPromptEn: "Trap Check: Does Art. 48(3) exempt Art. 49 Mercy or Attorney-General appointment from PM advice?",
      backAnswerBn: "না! কেবল প্রধানমন্ত্রী [৫৬(৩)] ও প্রধান বিচারপতি [৯৫(১)] নিয়োগই ব্যতিক্রম।",
      backAnswerEn: "NO! Strictly 2 exceptions ONLY: appointing PM (56(3)) & Chief Justice (95(1)).",
    },
    {
      seedCode: "c_trp_102_standing", unitNumber: 23, articleKey: "art_102", partNumber: 6, tier: "A", cardTag: "TRP", direction: "minimal_pair_trap",
      frontPromptBn: "বিভ্রান্তি ফাঁদ: ১০২(২)(ক) বনাম ১০২(২)(খ) রিটে কে আবেদন করতে পারেন?",
      frontPromptEn: "Trap Check: Contrast locus standi for Art. 102(2)(a) vs 102(2)(b) writs.",
      backAnswerBn: "(ক) নিষেধাজ্ঞা/পরমাদেশ/উৎপ্রেষণ = 'সংক্ষুব্ধ ব্যক্তি'; (খ) বন্দী প্রদর্শন/কারণ দর্শাও = 'যে কোন ব্যক্তি'।",
      backAnswerEn: "(a) Prohibition/Mandamus/Certiorari = 'Person aggrieved'; (b) Habeas Corpus/Quo Warranto = 'ANY person'.",
    },
    {
      seedCode: "c_trp_116_vs_116a", unitNumber: 54, articleKey: "art_116", partNumber: 6, tier: "A", cardTag: "TRP", direction: "minimal_pair_trap",
      frontPromptBn: "বিভ্রান্তি ফাঁদ: ১১৬ অনুচ্ছেদ বনাম ১১৬ক অনুচ্ছেদের পার্থক্য ও ২০২৬ অবস্থান কী?",
      frontPromptEn: "Trap Check: Contrast Art. 116 vs Art. 116A & state Art. 116's Dec 2026 status.",
      backAnswerBn: "১১৬ = প্রশাসনিক নিয়ন্ত্রণ ও শৃঙ্খলা (৯ জুন ২০২৬ AD স্থগিতাদেশ); ১১৬ক = বিচারকার্যে স্বাধীনতা (কার্যকর)।",
      backAnswerEn: "116 = Admin control/discipline (AD stayed 9 Jun 2026, hearing 12 Jan 2027); 116A = Adjudicatory independence (active).",
      livingLawBadge: "SUB_JUDICE_2026",
    },
    {
      seedCode: "c_trp_84_vs_88", unitNumber: 51, articleKey: "art_88", partNumber: 5, tier: "A", cardTag: "TRP", direction: "minimal_pair_trap",
      frontPromptBn: "বিভ্রান্তি ফাঁদ: 'দায়যুক্ত ব্যয়' (অনু. ৮৮) কি সংসদে আলোচনা করা যায়?",
      frontPromptEn: "Trap Check: Can Parliament debate 'Charged Expenditure' under Arts. 88–89?",
      backAnswerBn: "হ্যাঁ, সংসদে আলোচনা করা যায়—কিন্তু ভোটের জন্য উপস্থাপন করা যায় না (৮৯(১))!",
      backAnswerEn: "YES, Parliament may discuss it—but CANNOT submit it to a vote (Art. 89(1))!",
    },
    {
      seedCode: "c_trp_142_2_3", unitNumber: 112, articleKey: "art_142", partNumber: 10, tier: "A", cardTag: "TRP", direction: "minimal_pair_trap",
      frontPromptBn: "বিভ্রান্তি ফাঁদ: ১৪২(১) সংশোধনে উপস্থিত এমপির ২/৩ নাকি মোট এমপির ২/৩ লাগে?",
      frontPromptEn: "Trap Check: Does Art. 142 require 2/3 of MPs present or 2/3 of TOTAL MPs?",
      backAnswerBn: "সংসদের মোট সদস্য-সংখ্যার অন্যূন ২/৩ (৩৫০-এর ২৩৪ ভোট) + গণভোট (১৪২(১ক))!",
      backAnswerEn: "2/3 of TOTAL MPs (234 of 350), NOT merely present & voting (+ Referendum for 142(1A))!",
      livingLawBadge: "RESTORED_2026",
    },
  ];
  PRECISION_CARDS.forEach(pushCard);

  // 2. Art. 153(3) Divergence Cards (TRP / LEX)
  for (const d of ART_153_DIVERGENCES) {
    pushCard({
      seedCode: `c_div_${d.id}`,
      unitNumber: unitForArticle(d.articleKey, 1),
      articleKey: d.articleKey,
      partNumber: d.articleKey === "preamble" ? null : 1,
      tier: "A",
      cardTag: "TRP",
      direction: "minimal_pair_trap",
      frontPromptBn: `১৫৩(৩) দ্বিভাষিক পার্থক্য: ${d.provisionLabel}-এ বাংলা বনাম ইংরেজি পাঠে কী সূক্ষ্ম ব্যবধান?`,
      frontPromptEn: `Art. 153(3) Divergence: Contrast Bangla vs English in ${d.provisionLabel}.`,
      backAnswerBn: `বাংলা: "${d.banglaWording}" (১৫৩(৩) অনুযায়ী প্রাধান্য)।`,
      backAnswerEn: `EN: "${d.englishWording}" | ${concise(d.prevailingMeaning, 110)}`,
      elaborationWhyHook: d.examDeploymentTip,
    });
  }

  // 3. Schedules 1–7 Atomic Cards (ART)
  for (const s of SCHEDULES_1_TO_7) {
    pushCard({
      seedCode: `c_sch_${s.articleKey}`,
      unitNumber: unitForArticle(s.articleKey, 11),
      articleKey: s.articleKey,
      partNumber: null,
      tier: getArticleTier(s.articleKey),
      cardTag: "ART",
      direction: "art_to_rule",
      frontPromptBn: `${s.numberBn}-এর বিষয়বস্তু ও সংশ্লিষ্ট অনুচ্ছেদ কী?`,
      frontPromptEn: `What is contained in the ${s.numberEn} & which Article anchors it?`,
      backAnswerBn: concise(s.plainCholitoSummaryBn, 120),
      backAnswerEn: concise(s.plainEnglishSummary, 120),
      elaborationWhyHook: s.whyClauseExistsNote,
    });
  }

  // 4. All 17 Constitutional Amendments (AMD)
  for (const amd of ALL_17_AMENDMENTS) {
    const unitNum = amd.number === 1 ? 22 : amd.number === 2 ? 111 : amd.number === 13 ? 44 : amd.number === 16 ? 52 : 115;
    const artKey = amd.number === 1 ? "art_47a" : amd.number === 2 ? "art_141a" : amd.number === 13 ? "art_58b" : amd.number === 16 ? "art_96" : "art_142";
    pushCard({
      seedCode: `c_amd_${amd.number}_yr`,
      unitNumber: unitNum,
      articleKey: artKey,
      partNumber: null,
      tier: "A",
      cardTag: "AMD",
      direction: "art_to_rule",
      frontPromptBn: `${amd.titleBn} — সাল ও মূল বিধান কী (বর্তমান অবস্থানসহ)?`,
      frontPromptEn: `${amd.titleEn} — Year, key changes & current judicial status?`,
      backAnswerBn: `${amd.year}: ${concise(amd.keyProvisionsBn, 110)}`,
      backAnswerEn: `${amd.year}: ${concise(amd.keyProvisionsEn, 95)} [${amd.judicialStatus}]`,
      elaborationWhyHook: amd.statusNoteEn,
      livingLawBadge: amd.judicialStatus === "RESTORED_2025" ? "RESTORED_2025" : undefined,
    });
  }

  // 5. All 18 Landmark Supreme Court Cases — 2 Atomic Cards Each (CAS = 36 cards)
  for (const c of LANDMARK_18_CASES) {
    const artKey = c.articles.includes("96") ? "art_96" : c.articles.includes("58") ? "art_58b" : c.articles.includes("116") ? "art_116" : c.articles.includes("102") ? "art_102" : c.articles.includes("33") ? "art_33" : c.articles.includes("27") ? "art_27" : c.articles.includes("8") ? "art_8" : "art_7";
    const unitNum = unitForArticle(artKey, 6);
    pushCard({
      seedCode: `c_cas_${c.id}_ratio`,
      unitNumber: unitNum,
      articleKey: artKey,
      partNumber: null,
      tier: "A",
      cardTag: "CAS",
      direction: "art_to_rule",
      frontPromptBn: `মামলা: ${c.caseName} — মূল রায় (Ratio Decidendi) কী?`,
      frontPromptEn: `Case Law: ${c.caseName} — Core Holding & Articles?`,
      backAnswerBn: concise(c.ratioDecidendiBn, 125),
      backAnswerEn: `${c.articles}: ${concise(c.ratioDecidendiEn, 115)}`,
      elaborationWhyHook: c.bcsDeploymentCue,
      livingLawBadge: c.isLivingLaw2024_2027 ? "LIVING_LAW_2026" : undefined,
    });
    pushCard({
      seedCode: `c_cas_${c.id}_cite`,
      unitNumber: unitNum,
      articleKey: artKey,
      partNumber: null,
      tier: "A",
      cardTag: "CAS",
      direction: "rule_to_art",
      frontPromptBn: `"${concise(c.ratioDecidendiBn, 90)}" — কোন ঐতিহাসিক মামলার রায় ও সাইটেশন?`,
      frontPromptEn: `Which landmark SC case established: "${concise(c.ratioDecidendiEn, 95)}"?`,
      backAnswerBn: `${c.caseName} (${c.citation})।`,
      backAnswerEn: `${c.caseName} (${c.citation}).`,
      elaborationWhyHook: c.bcsDeploymentCue,
    });
  }

  // 6. All 120 Fixed Bilingual Shadhu Terms — Bidirectional (LEX: 120 BN->EN + 120 EN->BN = 240 cards)
  SHADHU_LEXICON_120.forEach((lx, idx) => {
    const uNum = idx < 50 ? (idx % 38) + 2 : idx < 95 ? ((idx - 50) % 55) + 41 : ((idx - 95) % 40) + 106;
    const artKey = lx.articleAnchor.match(/\d+[A-Za-z]?/)?.[0]
      ? `art_${lx.articleAnchor.match(/\d+[A-Za-z]?/)![0].toLowerCase()}`
      : "art_152";
    pushCard({
      seedCode: `c_lex_bn_${lx.id}`,
      unitNumber: uNum,
      articleKey: artKey,
      partNumber: null,
      tier: "A",
      cardTag: "LEX",
      direction: "bn_to_en_lex",
      frontPromptBn: `আইনি পরিভাষা (বাংলা -> ইংরেজি): "${lx.termBn}" (${lx.articleAnchor})`,
      frontPromptEn: `Translate legal Bangla term "${lx.termBn}" (${lx.cholitoBn}) into exact English constitutional wording.`,
      backAnswerBn: `${lx.termEn} (${lx.cholitoBn})।`,
      backAnswerEn: lx.termEn,
      elaborationWhyHook: lx.examTrap ?? `Fixed constitutional pair anchored at ${lx.articleAnchor}.`,
    });
    pushCard({
      seedCode: `c_lex_en_${lx.id}`,
      unitNumber: uNum,
      articleKey: artKey,
      partNumber: null,
      tier: "A",
      cardTag: "LEX",
      direction: "en_to_bn_lex",
      frontPromptBn: `আইনি পরিভাষা (English -> বাংলা সাধু পাঠ): "${lx.termEn}" (${lx.articleAnchor})`,
      frontPromptEn: `What is the authentic Bangla constitutional phrase for "${lx.termEn}"?`,
      backAnswerBn: `${lx.termBn} (${lx.cholitoBn})।`,
      backAnswerEn: `${lx.termBn} (${lx.articleAnchor})`,
      elaborationWhyHook: lx.examTrap ?? `Anchored at ${lx.articleAnchor}.`,
    });
  });

  // 7. All Constitutional Articles (Tier A: Bidirectional ART pairs = ~160 cards; Tier B/C: Primary Rule/Cluster cards = ~110 cards)
  const orderedArticles = Object.values(RAW_ARTICLES).sort((a, b) => {
    const ma = a.articleKey.match(/^art_(\d+)([a-z]?)$/)!;
    const mb = b.articleKey.match(/^art_(\d+)([a-z]?)$/)!;
    const diff = Number(ma[1]) - Number(mb[1]);
    return diff !== 0 ? diff : (ma[2] || "").localeCompare(mb[2] || "");
  });

  for (const a of orderedArticles) {
    const tier = getArticleTier(a.articleKey);
    const uNum = unitForArticle(a.articleKey, a.partNumber);
    const sum = buildBeginnerSummaries(a.articleKey, a.marginalTitleEn, a.marginalTitleBn, a.partNumber);
    const overlay = LIVING_LAW_OVERLAYS[a.articleKey];
    const cleanTitleBn = a.marginalTitleBn.replace(/\[.*?\]/g, "").trim() || a.marginalTitleBn;
    const cleanTitleEn = a.marginalTitleEn.replace(/\[.*?\]/g, "").trim() || a.marginalTitleEn;
    const badge = overlay?.status && overlay.status !== "ACTIVE_INTACT" ? overlay.status : undefined;

    // Direction 1: Article No -> Title + Core Rule
    pushCard({
      seedCode: `c_${a.articleKey}_a2r`,
      unitNumber: uNum,
      articleKey: a.articleKey,
      partNumber: a.partNumber,
      tier,
      cardTag: "ART",
      direction: "art_to_rule",
      frontPromptBn: `অনুচ্ছেদ ${a.numberBn} — শিরোনাম ও মূল বিধান কী?`,
      frontPromptEn: `Article ${a.numberEn} — Marginal Title & Core Rule?`,
      backAnswerBn: `${cleanTitleBn}: ${concise(sum.bn, 100)}`,
      backAnswerEn: `${cleanTitleEn}: ${concise(sum.en, 100)}`,
      elaborationWhyHook: sum.why,
      livingLawBadge: badge,
    });

    // Direction 2 for Tier A (plus selected high-yield Tier B up to ~830 total): Concept -> Exact Article Number!
    if (tier === "A" || tier === "B") {
      pushCard({
        seedCode: `c_${a.articleKey}_r2a`,
        unitNumber: uNum,
        articleKey: a.articleKey,
        partNumber: a.partNumber,
        tier,
        cardTag: "ART",
        direction: "rule_to_art",
        frontPromptBn: `কোন অনুচ্ছেদে "${cleanTitleBn}" সম্পর্কে বিধান রয়েছে?`,
        frontPromptEn: `Which Article governs: "${cleanTitleEn}"?`,
        backAnswerBn: `অনুচ্ছেদ ${a.numberBn} (ভাগ ${a.partNumber ?? "—"})।`,
        backAnswerEn: `Article ${a.numberEn} (Part ${a.partNumber ?? "—"}).`,
        elaborationWhyHook: concise(sum.en, 120),
        livingLawBadge: badge,
      });
    }
  }

  // 8. Living Law 2024–2027 Deep Cards (CAS / AMD)
  const LIVING_LAW_CARDS: ConstSeedCardSpec[] = [
    {
      seedCode: "c_live_2025_caretaker", unitNumber: 44, articleKey: "art_58b", partNumber: 4, tier: "A", cardTag: "CAS", direction: "art_to_rule",
      frontPromptBn: "২০ নভেম্বর ২০২৫ 'ড. বদিউল আলম মজুমদার' মামলায় ৭ বিচারপতির আপিল বিভাগ কী রায় দেন?",
      frontPromptEn: "What did the unanimous 7-judge AD hold on 20 Nov 2025 in Badiul Alam Mojumder?",
      backAnswerBn: "২০১১-এর রায় বাতিল করে চতুর্দশ সংসদ নির্বাচন থেকে ভবিষ্যতের জন্য নির্দলীয় তত্ত্বাবধায়ক সরকার পুনর্বহাল।",
      backAnswerEn: "Set aside 2011 ruling & revived Caretaker Govt prospectively from 14th parliamentary election.",
      livingLawBadge: "RESTORED_2025",
    },
    {
      seedCode: "c_live_2026_15th_verdict", unitNumber: 112, articleKey: "art_142", partNumber: 10, tier: "A", cardTag: "AMD", direction: "art_to_rule",
      frontPromptBn: "৯ জুলাই ২০২৬ আপিল বিভাগের রায়ে পঞ্চদশ সংশোধনীর কোন কোন বিধান বাতিল ও কোনটি পুনর্বহাল হয়?",
      frontPromptEn: "Which 15th Amendment clauses did AD (9 Jul 2026) void vs restore?",
      backAnswerBn: "বাতিল: ৭ক, ৭খ, ৪৪(২) (হাইকোর্টে একচেটিয়া রিট) ও তত্ত্বাবধায়ক বিলোপ। পুনর্বহাল: ১৪২(১ক) গণভোট।",
      backAnswerEn: "Voided 7A, 7B, 44(2) (HCD writ exclusivity) & Caretaker repeal; Restored Art. 142(1A) Referendum.",
      livingLawBadge: "RESTORED_2026",
    },
    {
      seedCode: "c_live_2026_july_charter", unitNumber: 115, articleKey: "art_70", partNumber: 5, tier: "A", cardTag: "CAS", direction: "art_to_rule",
      frontPromptBn: "জুলাই জাতীয় সনদ (১৭ অক্টো ২০২৫) ও ১২ ফেব্রু ২০২৬ গণভোটের আইনি অবস্থান কী?",
      frontPromptEn: "What is the legal vs political status of the July National Charter & 12 Feb 2026 Referendum?",
      backAnswerBn: "৮৪ প্রস্তাব; ~৬৮.৫৯% হ্যাঁ ভোটে রাজনৈতিক ম্যান্ডেট পেলেও এখনও সংবিধানে প্রণীত নয় (জানু ২০২৭ ১৮তম বিল)।",
      backAnswerEn: "84 proposals; ~68.59% Yes political mandate, NOT yet enacted into Constitution (pending Jan 2027 18th Bill).",
      livingLawBadge: "WATCH_2027",
    },
  ];
  LIVING_LAW_CARDS.forEach(pushCard);

  // 9. 12 Shadhu Bhasha Grammar Marker Cards (LEX)
  SHADHU_GRAMMAR_KEY.forEach((sg, idx) => {
    pushCard({
      seedCode: `c_sg_${sg.id}`,
      unitNumber: (idx % 5) + 2,
      articleKey: "art_152",
      partNumber: 11,
      tier: "A",
      cardTag: "LEX",
      direction: "bn_to_en_lex",
      frontPromptBn: `সাধু ভাষার চাবিকাঠি: "${sg.shadhuBn}"-এর চলিত ও ইংরেজি অর্থ কী?`,
      frontPromptEn: `Decode statutory Bangla marker "${sg.shadhuBn}" (e.g., ${sg.exampleBn}).`,
      backAnswerBn: `চলিত: "${sg.cholitoBn}" | ইংরেজি: "${sg.englishLegal}"।`,
      backAnswerEn: `${sg.englishLegal} (Cholito: ${sg.cholitoBn}).`,
      elaborationWhyHook: sg.exampleBn,
    });
  });

  // 10. Reverse Amendment Cards (AMD: Change -> Amendment Number & Year)
  for (const amd of ALL_17_AMENDMENTS) {
    const unitNum = amd.number === 1 ? 22 : amd.number === 2 ? 111 : amd.number === 13 ? 44 : amd.number === 16 ? 52 : 115;
    const artKey = amd.number === 1 ? "art_47a" : amd.number === 2 ? "art_141a" : amd.number === 13 ? "art_58b" : amd.number === 16 ? "art_96" : "art_142";
    pushCard({
      seedCode: `c_amd_${amd.number}_rev`,
      unitNumber: unitNum,
      articleKey: artKey,
      partNumber: null,
      tier: "A",
      cardTag: "AMD",
      direction: "rule_to_art",
      frontPromptBn: `কোন সংশোধনীতে "${concise(amd.keyProvisionsBn, 85)}" করা হয়েছিল?`,
      frontPromptEn: `Which Constitutional Amendment enacted: "${concise(amd.keyProvisionsEn, 95)}"?`,
      backAnswerBn: `${amd.titleBn} (${amd.year})।`,
      backAnswerEn: `${amd.titleEn} (${amd.year}) [${amd.judicialStatus}].`,
      elaborationWhyHook: amd.statusNoteEn,
    });
  }

  // 11. 3rd Atomic Card per Landmark Case (CAS: BCS Written/Viva Cue -> Case Name)
  for (const c of LANDMARK_18_CASES) {
    const artKey = c.articles.includes("96") ? "art_96" : c.articles.includes("58") ? "art_58b" : c.articles.includes("116") ? "art_116" : c.articles.includes("102") ? "art_102" : c.articles.includes("33") ? "art_33" : c.articles.includes("27") ? "art_27" : c.articles.includes("8") ? "art_8" : "art_7";
    const unitNum = unitForArticle(artKey, 6);
    pushCard({
      seedCode: `c_cas_${c.id}_cue`,
      unitNumber: unitNum,
      articleKey: artKey,
      partNumber: null,
      tier: "A",
      cardTag: "CAS",
      direction: "art_to_rule",
      frontPromptBn: `লিখিত/ভাইভা প্রয়োগ (${c.articles}): "${concise(c.bcsDeploymentCue, 90)}" — কোন মামলা উদ্ধৃত করবেন?`,
      frontPromptEn: `Written/Viva Deployment (${c.articles}): Which case supports "${concise(c.bcsDeploymentCue, 90)}"?`,
      backAnswerBn: `${c.caseName} (${c.citation})।`,
      backAnswerEn: `${c.caseName} (${c.citation}).`,
    });
  }

  // 12. Matrix Single-Cell Precision Cards (OFF / NUM)
  for (const mat of COMPARISON_MATRICES_7) {
    for (const row of mat.rows) {
      pushCard({
        seedCode: `c_mat_${mat.id}_${row.id}`,
        unitNumber: mat.id === "mat_writs" ? 23 : mat.id === "mat_oaths" ? 113 : mat.id === "mat_finance" ? 51 : mat.id === "mat_bodies" ? 108 : 42,
        articleKey: "art_148",
        partNumber: null,
        tier: "A",
        cardTag: mat.id === "mat_ages" ? "NUM" : "OFF",
        direction: "cloze_precision",
        frontPromptBn: `ছক (${concise(mat.titleBn, 45)}): "${row.cells[0]}" সম্পর্কে সঠিক তথ্য কী?`,
        frontPromptEn: `Matrix (${concise(mat.titleEn, 45)}): Key rule/numbers for "${row.cells[0]}"?`,
        backAnswerBn: row.cells.slice(1, 3).join(" · "),
        backAnswerEn: row.cells.slice(1).join(" · "),
        trapContrastNote: row.trapNote,
      });
    }
  }

  // 13. Deduplicated Minimal-Pair Confusion Trap Cards from 150 Units (TRP)
  const seenTrapTitles = new Set<string>();
  for (const u of CONSTITUTION_150_UNITS) {
    if (seenTrapTitles.has(u.confusionPairTitle)) continue;
    seenTrapTitles.add(u.confusionPairTitle);
    pushCard({
      seedCode: `c_utrp_${u.unitNumber}`,
      unitNumber: u.unitNumber,
      articleKey: u.articleKeys[0] ?? "art_7",
      partNumber: null,
      tier: "A",
      cardTag: "TRP",
      direction: "minimal_pair_trap",
      frontPromptBn: `বিভ্রান্তি ফাঁদ: ${u.confusionPairTitle} — পার্থক্য কী?`,
      frontPromptEn: `Confusion Trap: Distinguish "${u.confusionPairTitle}".`,
      backAnswerBn: concise(u.confusionPairContrast, 130),
      backAnswerEn: concise(u.confusionPairContrast, 130),
    });
  }

  return cards;
}

export const CONSTITUTION_SEED_CARDS: readonly ConstSeedCardSpec[] = buildSeedCards830();
