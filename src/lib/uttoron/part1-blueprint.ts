import { parseBookPageRange, type SyllabusNodeDTO } from "@/lib/syllabus/types";
import type {
  UttoronLectureBlueprint,
  UttoronPartBlueprint,
  UttoronScheduleMilestone,
} from "./types";

export const UTTORON_PART_01: UttoronPartBlueprint = {
  partNumber: 1,
  title: "Part-01 (53rd BCS Pioneer Full Course)",
  pdfFileName: "53rdBCSPioneerFullP01a.pdf",
  dateRangeLabel: "30.12.2026 – 11.02.2027",
  startDate: "2026-12-30",
  endDate: "2027-02-11",
  lectures: [
    {
      itemKey: "P01:BL-01",
      partNumber: 1,
      weekNumber: 1,
      date: "2026-12-30",
      weekdayBn: "বুধবার",
      weekdayEn: "Wed",
      code: "BL-01",
      subjectLabel: "বাংলা সাহিত্য-০১",
      subjectCode: "bangla",
      syllabusText:
        "বাংলা সাহিত্যের যুগবিভাগ, প্রাচীন যুগ (চর্যাপদ), মধ্যযুগ (শ্রীকৃষ্ণকীর্তন কাব্য, মঙ্গলকাব্য, বৈষ্ণব পদাবলি, জীবনী সাহিত্য)",
      digestPages: ["104-115"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (60%) — চর্যাপদ ও পদকর্তা-কাব্য FSRS-এ সংরক্ষণ করুন",
      writtenBridge: "প্রাচীন ও মধ্যযুগের ১টি কাব্যধারার বৈশিষ্ট্য ১০ লাইনে লিখুন",
    },
    {
      itemKey: "P01:BA-01",
      partNumber: 1,
      weekNumber: 2,
      date: "2027-01-03",
      weekdayBn: "রবিবার",
      weekdayEn: "Sun",
      code: "BA-01",
      subjectLabel: "বাংলাদেশ বিষয়াবলি-০১",
      subjectCode: "gk",
      syllabusText: "প্রাচীন যুগ ও মধ্যযুগ (সুলতানী ও মুঘল আমল পর্যন্ত)",
      digestPages: ["370-378"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (76%) — রাজবংশ, সাল, রাজধানী ও স্থাপত্য FSRS-এ নিন",
      writtenBridge: "সুলতানি বনাম মুঘল বাংলার শাসনকাঠামো ১০-লাইন নোট",
    },
    {
      itemKey: "P01:EL-01",
      partNumber: 1,
      weekNumber: 2,
      date: "2027-01-05",
      weekdayBn: "মঙ্গলবার",
      weekdayEn: "Tue",
      code: "EL-01",
      subjectLabel: "English Literature-01",
      subjectCode: "english",
      syllabusText: "Old English Period to Renaissance Period (+ Literary Terms foundation)",
      digestPages: ["325-341"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (63%) — Period dates, Shakespeare plays & quotes",
      writtenBridge: "3 Shakespearean quotes + 5 literary term definitions",
    },
    {
      itemKey: "P01:MR-01",
      partNumber: 1,
      weekNumber: 2,
      date: "2027-01-06",
      weekdayBn: "বুধবার",
      weekdayEn: "Wed",
      code: "MR-01",
      subjectLabel: "গাণিতিক যুক্তি-০১",
      subjectCode: "math",
      syllabusText: "বাস্তব সংখ্যা, ল.সা.গু ও গ.সা.গু",
      digestPages: ["799-814"],
      cognitiveTriage: "procedural",
      triageNote: "Procedural Drill-First (15% SRS) — হাতে অঙ্ক করুন, শুধু সূত্র/ট্র্যাপ FSRS-এ",
      writtenBridge: "৫টি বাস্তব সংখ্যা ও ল.সা.গু/গ.সা.গু লিখিত ধাপে সমাধান",
    },
    {
      itemKey: "P01:IA-01",
      partNumber: 1,
      weekNumber: 3,
      date: "2027-01-10",
      weekdayBn: "রবিবার",
      weekdayEn: "Sun",
      code: "IA-01",
      subjectLabel: "আন্তর্জাতিক বিষয়াবলি-০১",
      subjectCode: "gk",
      syllabusText:
        "বৈশ্বিক ইতিহাস (প্রাচীন সভ্যতা, বিভিন্ন বিপ্লব ও যুদ্ধবিগ্রহ, প্রথম ও দ্বিতীয় বিশ্বযুদ্ধ, স্নায়ুযুদ্ধ, উপনিবেশ ও চুক্তিসমূহ), বিভিন্ন মতবাদ",
      digestPages: ["496-500", "548-563"],
      cognitiveTriage: "hybrid",
      triageNote: "Hybrid + SRS (64%) — যুদ্ধ-চুক্তির সাল FSRS-এ, কারণ-ফলাফল কনসেপ্ট ম্যাপে",
      writtenBridge: "স্নায়ুযুদ্ধ ও প্রধান আন্তর্জাতিক চুক্তির কারণ-ফলাফল ছক",
    },
    {
      itemKey: "P01:EG-01",
      partNumber: 1,
      weekNumber: 3,
      date: "2027-01-12",
      weekdayBn: "মঙ্গলবার",
      weekdayEn: "Tue",
      code: "EG-01",
      subjectLabel: "English Language-01",
      subjectCode: "english",
      syllabusText: "Parts of Speech, Noun, Determiner, Number, Gender",
      memorizingPart: "Preposition (A–C), Idioms & Phrases (A–C), Spelling",
      digestPages: ["219-230", "248-250", "288-291", "306-308"],
      cognitiveTriage: "hybrid",
      triageNote: "Hybrid Rule + High-SRS Vocab — Grammar drill + A–C Preposition/Idioms FSRS",
      writtenBridge: "10-sentence Bangla → English translation using A–C idioms",
    },
    {
      itemKey: "P01:MR-02",
      partNumber: 1,
      weekNumber: 3,
      date: "2027-01-13",
      weekdayBn: "বুধবার",
      weekdayEn: "Wed",
      code: "MR-02",
      subjectLabel: "গাণিতিক যুক্তি-০২",
      subjectCode: "math",
      syllabusText: "শতকরা, লাভ-ক্ষতি",
      digestPages: ["823-828", "840-845"],
      cognitiveTriage: "procedural",
      triageNote: "Procedural Drill-First — ২০টি অঙ্ক টাইমার ধরে সমাধান করুন",
      writtenBridge: "৫টি শতকরা ও লাভ-ক্ষতির লিখিত অঙ্ক (Written format)",
    },
    {
      itemKey: "P01:BG-01",
      partNumber: 1,
      weekNumber: 4,
      date: "2027-01-17",
      weekdayBn: "রবিবার",
      weekdayEn: "Sun",
      code: "BG-01",
      subjectLabel: "বাংলা ব্যাকরণ-০১",
      subjectCode: "bangla",
      syllabusText: "ভাষা ও বাংলা ভাষা, ব্যাকরণ, ধ্বনিতত্ত্ব, ধ্বনির পরিবর্তন",
      memorizingPart: "সমার্থক শব্দ ও বাগধারা",
      digestPages: ["03-16", "81-85", "88-93"],
      cognitiveTriage: "hybrid",
      triageNote: "Hybrid Rule + High-SRS — ধ্বনি-বর্ণ নিয়ম ড্রিল + সমার্থক/বাগধারা FSRS",
      writtenBridge: "৫টি ভাবসম্প্রসারণ/অনুবাদ বাক্যে বাগধারা প্রয়োগ",
    },
    {
      itemKey: "P01:BA-02",
      partNumber: 1,
      weekNumber: 4,
      date: "2027-01-19",
      weekdayBn: "মঙ্গলবার",
      weekdayEn: "Tue",
      code: "BA-02",
      subjectLabel: "বাংলাদেশ বিষয়াবলি-০২",
      subjectCode: "gk",
      syllabusText: "ইউরোপীয়দের আগমন ও ব্রিটিশ শাসন, সংস্কার ও আন্দোলনসমূহ",
      digestPages: ["379-386"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (76%) — পলাশী থেকে ১৯৪৭ দেশভাগ পর্যন্ত টাইমলাইন FSRS",
      writtenBridge: "সিপাহী বিদ্রোহ ও বঙ্গভঙ্গের বিশ্লেষণাত্মক ১৫-লাইন আউটলাইন",
    },
    {
      itemKey: "P01:GS-01",
      partNumber: 1,
      weekNumber: 4,
      date: "2027-01-20",
      weekdayBn: "বুধবার",
      weekdayEn: "Wed",
      code: "GS-01",
      subjectLabel: "সাধারণ বিজ্ঞান-০১",
      subjectCode: "academic",
      syllabusText: "জীববিজ্ঞান-০১ (মৌলিক বিষয়সমূহ, উদ্ভিদবিজ্ঞান ও প্রাণিবিজ্ঞান)",
      digestPages: ["688-704"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (73%) — কোষ, ভাইরাস-ব্যাকটেরিয়া ও উদ্ভিদ-প্রাণি FSRS",
      writtenBridge: "কোষ ও উদ্ভিদ-প্রাণি পার্থক্য ৫টি সংক্ষিপ্ত লিখিত প্রশ্ন",
    },
    {
      itemKey: "P01:MR-03",
      partNumber: 1,
      weekNumber: 5,
      date: "2027-01-24",
      weekdayBn: "রবিবার",
      weekdayEn: "Sun",
      code: "MR-03",
      subjectLabel: "গাণিতিক যুক্তি-০৩",
      subjectCode: "math",
      syllabusText: "সরল ও যৌগিক মুনাফা, ঐকিক নিয়ম, অনুপাত-সমানুপাত",
      digestPages: ["815-822", "829-839"],
      cognitiveTriage: "procedural",
      triageNote: "Procedural Drill-First — সূত্র নয়, টাইপ-ভিত্তিক প্র্যাকটিস",
      writtenBridge: "৫টি সরল/চক্রবৃদ্ধি মুনাফা ও অনুপাতের লিখিত সমাধান",
    },
    {
      itemKey: "P01:EG-02",
      partNumber: 1,
      weekNumber: 5,
      date: "2027-01-26",
      weekdayBn: "মঙ্গলবার",
      weekdayEn: "Tue",
      code: "EG-02",
      subjectLabel: "English Language-02",
      subjectCode: "english",
      syllabusText:
        "Pronoun, Verb (Finite & Non-Finite: Infinitive, Participle, Gerund)",
      memorizingPart: "Preposition (D–F), Idioms & Phrases (D–G), Group Verbs",
      digestPages: ["231-244", "250-252", "308-310"],
      cognitiveTriage: "hybrid",
      triageNote: "Hybrid Rule + High-SRS — Gerund vs Participle contrastive FSRS",
      writtenBridge: "10-sentence English → Bangla comprehension & précis drills",
    },
    {
      itemKey: "P01:BL-02",
      partNumber: 1,
      weekNumber: 5,
      date: "2027-01-27",
      weekdayBn: "বুধবার",
      weekdayEn: "Wed",
      code: "BL-02",
      subjectLabel: "বাংলা সাহিত্য-০২",
      subjectCode: "bangla",
      syllabusText:
        "মধ্যযুগ (অনুবাদ, রোমান্টিক প্রণয়োপাখ্যান, আরাকান রাজসভা, নাথ, মর্সিয়া, লোকসাহিত্য, শায়ের, কবিওয়ালা ও পুঁথি সাহিত্য)",
      digestPages: ["114-118"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (60%) — আরাকান রাজসভার কবি-গ্রন্থ ও পুঁথি সাহিত্য FSRS",
      writtenBridge: "আরাকান রাজসভার কবিদের তুলনামূলক ছক (আলাওল বনাম দৌলত কাজী)",
    },
    {
      itemKey: "P01:IA-02",
      partNumber: 1,
      weekNumber: 6,
      date: "2027-01-31",
      weekdayBn: "রবিবার",
      weekdayEn: "Sun",
      code: "IA-02",
      subjectLabel: "আন্তর্জাতিক বিষয়াবলি-০২",
      subjectCode: "gk",
      syllabusText:
        "মহাদেশ পরিচিতি (এশিয়া ও আফ্রিকা), ভূ-রাজনীতি (দক্ষিণ এশিয়া, মধ্যপ্রাচ্য, দূরপ্রাচ্য, দক্ষিণ-পূর্ব এশিয়া, মধ্য এশিয়া, ককেশাস ও আফ্রিকা)",
      digestPages: ["501-522", "541-545"],
      cognitiveTriage: "hybrid",
      triageNote: "Hybrid Map + SRS (64%) — প্রণালী, সীমানা ও রাজধানী ম্যাপ পিনসহ FSRS",
      writtenBridge: "দক্ষিণ এশিয়া ও মধ্যপ্রাচ্যের ভূ-রাজনৈতিক সংকটের Written নোট",
    },
    {
      itemKey: "P01:GS-02",
      partNumber: 1,
      weekNumber: 6,
      date: "2027-02-02",
      weekdayBn: "মঙ্গলবার",
      weekdayEn: "Tue",
      code: "GS-02",
      subjectLabel: "সাধারণ বিজ্ঞান-০২",
      subjectCode: "academic",
      syllabusText: "জীববিজ্ঞান-০২ (মানবদেহ, রোগব্যাধি ও চিকিৎসা, খাদ্য ও পুষ্টি)",
      digestPages: ["705-716", "726-729"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (73%) — ভিটামিন-অভাবজনিত রোগ ও মানবদেহের অঙ্গতন্ত্র FSRS",
      writtenBridge: "ভিটামিন-রোগ ও মানবদেহ তন্ত্রের চিত্র ও তুলনামূলক ছক",
    },
    {
      itemKey: "P01:BG-02",
      partNumber: 1,
      weekNumber: 6,
      date: "2027-02-03",
      weekdayBn: "বুধবার",
      weekdayEn: "Wed",
      code: "BG-02",
      subjectLabel: "বাংলা ব্যাকরণ-০২",
      subjectCode: "bangla",
      syllabusText: "ণ-ত্ব ও ষ-ত্ব বিধান, বানান ও বাক্য শুদ্ধিকরণ, সন্ধি",
      memorizingPart: "বিপরীতার্থক শব্দ ও পারিভাষিক শব্দ",
      digestPages: ["17-26", "75-80", "86-87", "96-99"],
      cognitiveTriage: "hybrid",
      triageNote: "Hybrid Rule + High-SRS — ব্যতিক্রম সন্ধি ও বানান ট্র্যাপ FSRS",
      writtenBridge: "১০টি অশুদ্ধ বাক্য শুদ্ধিকরণ ও ১০টি পারিভাষিক অনুবাদ",
    },
    {
      itemKey: "P01:BA-03",
      partNumber: 1,
      weekNumber: 7,
      date: "2027-02-07",
      weekdayBn: "রবিবার",
      weekdayEn: "Sun",
      code: "BA-03",
      subjectLabel: "বাংলাদেশ বিষয়াবলি-০৩",
      subjectCode: "gk",
      syllabusText: "পাকিস্তান আমল (১৯৪৭–১৯৭০), ভাষা আন্দোলন থেকে ১৯৭০-এর নির্বাচন",
      digestPages: ["387-393"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (76%) — ১৯৫২, ১৯৫৪, ১৯৬৬ (৬ দফা), ১৯৬৯ ও ১৯৭০-এর তথ্য FSRS",
      writtenBridge: "১৯৫২–১৯৭০ ধারাবাহিক রাজনৈতিক ঘটনাপ্রবাহের Written টাইমলাইন",
    },
    {
      itemKey: "P01:ICT-01",
      partNumber: 1,
      weekNumber: 7,
      date: "2027-02-09",
      weekdayBn: "মঙ্গলবার",
      weekdayEn: "Tue",
      code: "ICT-01",
      subjectLabel: "কম্পিউটার ও তথ্যপ্রযুক্তি-০১",
      subjectCode: "academic",
      syllabusText:
        "কম্পিউটারের অঙ্গসংগঠন (CPU, হার্ডওয়্যার, ইনপুট-আউটপুট, মেমোরি/স্টোরেজ, বাস আর্কিটেকচার ও মাদারবোর্ড)",
      digestPages: ["734-752"],
      cognitiveTriage: "high_srs",
      triageNote: "High-SRS (80%) — প্রজন্ম, মেমোরি হায়ারার্কি ও I/O ডিভাইস FSRS",
      writtenBridge: "Memory hierarchy & CPU instruction cycle সংক্ষিপ্ত ডায়াগ্রাম",
    },
  ],
  exams: [
    {
      itemKey: "P01:WLE-01",
      partNumber: 1,
      weekNumber: 1,
      kind: "weekly",
      date: "2026-12-31",
      weekdayBn: "বৃহস্পতিবার",
      title: "Weekly Live Exam - 01 (BL-01)",
      coversCodes: ["BL-01"],
      totalMcqs: 50,
      durationMinutes: 25,
      negativeMark: 0.5,
    },
    {
      itemKey: "P01:WLE-02",
      partNumber: 1,
      weekNumber: 2,
      kind: "weekly",
      date: "2027-01-07",
      weekdayBn: "বৃহস্পতিবার",
      title: "Weekly Live Exam - 02 (BA-01, EL-01, MR-01)",
      coversCodes: ["BA-01", "EL-01", "MR-01"],
      totalMcqs: 50,
      durationMinutes: 25,
      negativeMark: 0.5,
    },
    {
      itemKey: "P01:WLE-03",
      partNumber: 1,
      weekNumber: 3,
      kind: "weekly",
      date: "2027-01-14",
      weekdayBn: "বৃহস্পতিবার",
      title: "Weekly Live Exam - 03 (IA-01, EG-01, MR-02)",
      coversCodes: ["IA-01", "EG-01", "MR-02"],
      totalMcqs: 50,
      durationMinutes: 25,
      negativeMark: 0.5,
    },
    {
      itemKey: "P01:WLE-04",
      partNumber: 1,
      weekNumber: 4,
      kind: "weekly",
      date: "2027-01-21",
      weekdayBn: "বৃহস্পতিবার",
      title: "Weekly Live Exam - 04 (BG-01, BA-02, GS-01)",
      coversCodes: ["BG-01", "BA-02", "GS-01"],
      totalMcqs: 50,
      durationMinutes: 25,
      negativeMark: 0.5,
    },
    {
      itemKey: "P01:WLE-05",
      partNumber: 1,
      weekNumber: 5,
      kind: "weekly",
      date: "2027-01-28",
      weekdayBn: "বৃহস্পতিবার",
      title: "Weekly Live Exam - 05 (MR-03, EG-02, BL-02)",
      coversCodes: ["MR-03", "EG-02", "BL-02"],
      totalMcqs: 50,
      durationMinutes: 25,
      negativeMark: 0.5,
    },
    {
      itemKey: "P01:WLE-06",
      partNumber: 1,
      weekNumber: 6,
      kind: "weekly",
      date: "2027-02-04",
      weekdayBn: "বৃহস্পতিবার",
      title: "Weekly Live Exam - 06 (IA-02, GS-02, BG-02)",
      coversCodes: ["IA-02", "GS-02", "BG-02"],
      totalMcqs: 50,
      durationMinutes: 25,
      negativeMark: 0.5,
    },
    {
      itemKey: "P01:MLE-01",
      partNumber: 1,
      weekNumber: 7,
      kind: "monthly",
      date: "2027-02-11",
      weekdayBn: "বৃহস্পতিবার",
      title: "Monthly Live Exam - 01 (All 18 Part-01 Lectures)",
      coversCodes: [
        "BL-01",
        "BA-01",
        "EL-01",
        "MR-01",
        "IA-01",
        "EG-01",
        "MR-02",
        "BG-01",
        "BA-02",
        "GS-01",
        "MR-03",
        "EG-02",
        "BL-02",
        "IA-02",
        "GS-02",
        "BG-02",
        "BA-03",
        "ICT-01",
      ],
      totalMcqs: 100,
      durationMinutes: 60,
      negativeMark: 0.5,
    },
  ],
};

export const ALL_UTTORON_PARTS: UttoronPartBlueprint[] = [UTTORON_PART_01];

function parseBounds(rangeStr: string): [number, number] | null {
  const parsed = parseBookPageRange(rangeStr);
  if (!parsed) return null;
  const from = Number.parseInt(parsed.from, 10);
  const to = parsed.to ? Number.parseInt(parsed.to, 10) : from;
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  return [from, to];
}

/**
 * Matches an Uttoron lecture's Digest page ranges against the user's SyllabusTree nodes,
 * preferring leaf nodes whose `bookPage` overlaps the lecture's `digestPages`.
 */
export function matchLectureToSyllabusNodes(
  lecture: UttoronLectureBlueprint,
  nodes: SyllabusNodeDTO[]
): SyllabusNodeDTO[] {
  const lecRanges = lecture.digestPages
    .map(parseBounds)
    .filter((r): r is [number, number] => r !== null);
  if (lecRanges.length === 0) return [];

  const parentIds = new Set(nodes.map((n) => n.parentId).filter(Boolean));
  const matches: SyllabusNodeDTO[] = [];

  for (const node of nodes) {
    if (node.subjectCode !== lecture.subjectCode) continue;
    if (parentIds.has(node.id)) continue; // leaf-first
    const nb = parseBounds(node.bookPage ?? "");
    if (!nb) continue;
    const overlaps = lecRanges.some(([lf, lt]) => nb[0] <= lt && nb[1] >= lf);
    if (overlaps) {
      matches.push(node);
    }
  }

  return matches.sort((a, b) => a.sortOrder - b.sortOrder);
}

function addDaysUtc(iso: string, delta: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

function diffDaysUtc(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export function getActiveAndUpcomingUttoronItems(
  todayLogical: string
): UttoronScheduleMilestone {
  const allLectures = ALL_UTTORON_PARTS.flatMap((p) => p.lectures);
  const allExams = ALL_UTTORON_PARTS.flatMap((p) => p.exams);
  const firstLecture = allLectures[0] ?? null;

  const yesterday = addDaysUtc(todayLogical, -1);
  const dailyExamLecture = allLectures.find((l) => l.date === yesterday) ?? null;
  const todayLecture = allLectures.find((l) => l.date === todayLogical) ?? null;
  const todayExam = allExams.find((e) => e.date === todayLogical) ?? null;

  if (firstLecture && todayLogical < firstLecture.date) {
    const days = diffDaysUtc(todayLogical, firstLecture.date);
    return {
      kind: "pre_launch",
      daysUntilStart: days,
      headline: `Starts in ${days} day${days === 1 ? "" : "s"} • ৩০.১২.২৬ (${firstLecture.weekdayBn}) @ 7:00 PM`,
      subheadline: `${firstLecture.code}: ${firstLecture.subjectLabel} — Digest pp. ${firstLecture.digestPages.join(", ")}`,
      lecture: firstLecture,
      exam: allExams[0] ?? null,
      dailyExamLecture: null,
    };
  }

  if (todayExam) {
    return {
      kind: "exam_today",
      daysUntilStart: 0,
      headline: `Exam Today: ${todayExam.title}`,
      subheadline: `${todayExam.totalMcqs} MCQs · ${todayExam.durationMinutes}m · -${todayExam.negativeMark.toFixed(2)} neg`,
      lecture: todayLecture,
      exam: todayExam,
      dailyExamLecture,
    };
  }

  if (todayLecture) {
    return {
      kind: "class_today",
      daysUntilStart: 0,
      headline: `Live Class Today @ 7:00 PM • ${todayLecture.code}: ${todayLecture.subjectLabel}`,
      subheadline: `Digest pp. ${todayLecture.digestPages.join(", ")} • ${todayLecture.triageNote}`,
      lecture: todayLecture,
      exam: allExams.find((e) => e.date >= todayLogical) ?? null,
      dailyExamLecture,
    };
  }

  const nextLecture = allLectures.find((l) => l.date > todayLogical) ?? null;
  const nextExam = allExams.find((e) => e.date > todayLogical) ?? null;

  return {
    kind: "upcoming",
    daysUntilStart: nextLecture ? diffDaysUtc(todayLogical, nextLecture.date) : 0,
    headline: nextLecture
      ? `Next Class (${nextLecture.date} · ${nextLecture.weekdayBn}): ${nextLecture.code} ${nextLecture.subjectLabel}`
      : "Part-01 Complete — Ready for Part-02 PDF Upload",
    subheadline: nextLecture
      ? `Digest pp. ${nextLecture.digestPages.join(", ")} • ${nextLecture.writtenBridge}`
      : "Drop Part-02 PDF inside uttoron course/ folder to continue.",
    lecture: nextLecture,
    exam: nextExam,
    dailyExamLecture,
  };
}
