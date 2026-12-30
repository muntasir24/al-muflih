import type {
  UttoronCulturalRiskBand,
  UttoronSubjectSlug,
} from "./uttoron-types";

const BN_DIGIT_MAP: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

/**
 * Normalizes Bengali Unicode text safely across PDF extraction artifacts:
 * 1. Strips stray zero-width spaces (\u200B, \uFEFF) while keeping meaningful ZWJ/ZWNJ inside conjuncts.
 * 2. Reorders misplaced nukta (\u09BC) across vowel signs onto base consonants and recomposes ড়, ঢ়, য়.
 * 3. Fixes common Uttoron PDF spacing glitches (e.g., "ব াংলা" -> "বাংলা", "গ োবিন্দ" -> "গোবিন্দ").
 * 4. Applies Unicode NFC.
 */
export function normalizeBanglaText(input: string): string {
  if (!input) return "";

  let s = input
    .replace(/[\u200B\uFEFF]/g, "")
    .normalize("NFC")
    // Misplaced nukta after kar/vowel sign on য/ড/ঢ
    .replace(/([\u09A1\u09A2\u09AF])([\u09BE-\u09C4\u09C7\u09C8\u09CB\u09CC])\u09BC/g, (_, base: string, vowel: string) => {
      const mapped =
        base === "\u09A1"
          ? "\u09DC"
          : base === "\u09A2"
          ? "\u09DD"
          : "\u09DF";
      return mapped + vowel;
    });

  // Repair split dependent vowel signs caused by PDF text-layer extraction ("ব াংলা" -> "বাংলা")
  s = s.replace(
    /([\u0980-\u09FF])\s+([\u09BE-\u09CD\u09D7\u0981-\u0983])/g,
    "$1$2"
  );

  // Recompose ড়, ঢ়, য় AFTER NFC (since Unicode CompositionExclusions decomposes them during NFC)
  s = s
    .replace(/\u09A1\u09BC/g, "\u09DC")
    .replace(/\u09A2\u09BC/g, "\u09DD")
    .replace(/\u09AF\u09BC/g, "\u09DF");

  return s.replace(/[ \t]+/g, " ").trim();
}

export function foldBanglaDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
}

/**
 * Search key folding Bengali numerals to ASCII digits, normalizing nukta/NFC,
 * lowercasing Latin, and stripping punctuation for reliable bilingual search.
 */
export function buildBanglaSearchKey(input: string): string {
  const norm = foldBanglaDigits(normalizeBanglaText(input)).toLowerCase();
  return norm
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Grapheme-cluster-safe truncation so Bangla conjuncts like শিক্ষার্থী
 * never slice mid-character.
 */
export function truncateGraphemeSafe(
  text: string,
  maxGraphemes: number
): string {
  const norm = normalizeBanglaText(text);
  if (maxGraphemes <= 0) return "";

  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("bn", { granularity: "grapheme" });
    const segments = Array.from(segmenter.segment(norm));
    if (segments.length <= maxGraphemes) return norm;
    return (
      segments
        .slice(0, maxGraphemes)
        .map((seg) => seg.segment)
        .join("") + "…"
    );
  }

  const chars = Array.from(norm);
  if (chars.length <= maxGraphemes) return norm;
  return chars.slice(0, maxGraphemes).join("") + "…";
}

/**
 * Detects C1 (Bangladesh statutory/literary/NCTB) and C2 (2024-2027 time-sensitive)
 * hallucination risk bands plus Wozniak >18-word / multi-item list warnings.
 */
export function lintCardAtomicity(
  frontPrompt: string,
  backAnswer: string,
  subjectTrack?: UttoronSubjectSlug
): {
  wordCountWarning: boolean;
  listWarning: boolean;
  culturalRiskBand: UttoronCulturalRiskBand;
  answerWordCount: number;
} {
  const normFront = normalizeBanglaText(frontPrompt);
  const normBack = normalizeBanglaText(backAnswer);
  const words = normBack.split(/\s+/).filter(Boolean);
  const answerWordCount = words.length;

  const wordCountWarning = answerWordCount > 18;
  const listWarning =
    /(?:^|\n)\s*(?:\d+[.)]|[-*•])\s+/m.test(normBack) ||
    (normBack.match(/[,;।]/g)?.length ?? 0) >= 4;

  const combined = `${normFront} ${normBack}`.toLowerCase();

  // C2: mutable dates, recent 2024-2027 verdicts, RPO-2025, LDC 2029, budget/economic survey
  const isC2 =
    /\b(2024|2025|2026|2027|2029|rpo|ldc|caretaker|referendum|budget|gdp|inflation|reserve|amendment|verdict|jul[y]?\s*charter|15th|16th|18th)\b/i.test(
      combined
    ) ||
    /(সংশোধিত|তত্ত্বাবধায়ক|গণভোট|বাজেট|অর্থনৈতিক সমীক্ষা|এলডিসি|জুলাই|সংশোধনী|রায়|রায়)/.test(
      combined
    );

  if (isC2) {
    return {
      wordCountWarning,
      listWarning,
      culturalRiskBand: "C2",
      answerWordCount,
    };
  }

  // C1: Bangla literature, Constitution articles, NCTB/BD Affairs specifics
  const isC1 =
    subjectTrack === "bangla_lit" ||
    subjectTrack === "bangla_lang" ||
    subjectTrack === "bd_affairs" ||
    /\b(article|constitution|charyapada|nazrul|tagore|rokeya|sagir|alaol|liberation)\b/i.test(
      combined
    ) ||
    /(অনুচ্ছেদ|সংবিধান|চর্যাপদ|রবীন্দ্রনাথ|নজরুল|মুক্তিযুদ্ধ|তফসিল|সাল|উপন্যাস|কাব্য)/.test(
      combined
    );

  return {
    wordCountWarning,
    listWarning,
    culturalRiskBand: isC1 ? "C1" : "C0",
    answerWordCount,
  };
}

const SUBJECT_ALIAS_MATCHERS: ReadonlyArray<{
  prefix: string;
  patterns: readonly RegExp[];
}> = [
  {
    prefix: "BLNG",
    patterns: [
      /বাংলা\s*ভাষা/i,
      /bangla\s*lang/i,
      /bangla\s*grammar/i,
      /\bblng\b/i,
    ],
  },
  {
    prefix: "BLIT",
    patterns: [
      /বাংলা\s*সাহিত্য/i,
      /bangla\s*lit/i,
      /\bblit\b/i,
    ],
  },
  {
    prefix: "ELNG",
    patterns: [
      /ইংরেজি\s*ভাষা/i,
      /english\s*lang/i,
      /english\s*grammar/i,
      /\belng\b/i,
    ],
  },
  {
    prefix: "ELIT",
    patterns: [
      /ইংরেজি\s*সাহিত্য/i,
      /english\s*lit/i,
      /\belit\b/i,
    ],
  },
  {
    prefix: "BDA",
    patterns: [
      /বাংলাদেশ\s*বিষয়াবলি/i,
      /বাংলাদেশ\s*বিষয়াবলি/i,
      /bangladesh\s*affairs/i,
      /\bbda\b/i,
    ],
  },
  {
    prefix: "INTA",
    patterns: [
      /আন্তর্জাতিক\s*বিষয়াবলি/i,
      /আন্তর্জাতিক\s*বিষয়াবলি/i,
      /international\s*affairs/i,
      /\binta\b/i,
    ],
  },
  {
    prefix: "GEO",
    patterns: [/ভূগোল/i, /geography/i, /\bgeo\b/i],
  },
  {
    prefix: "GSCI",
    patterns: [
      /সাধারণ\s*বিজ্ঞান/i,
      /general\s*science/i,
      /\bgsci\b/i,
    ],
  },
  {
    prefix: "ICT",
    patterns: [
      /কম্পিউটার/i,
      /তথ্য\s*প্রযুক্তি/i,
      /তথ্যপ্রযুক্তি/i,
      /computer/i,
      /\bict\b/i,
    ],
  },
  {
    prefix: "MATH",
    patterns: [
      /গাণিতিক\s*যুক্তি/i,
      /math/i,
      /\bmath\b/i,
    ],
  },
  {
    prefix: "MA",
    patterns: [/মানসিক\s*দক্ষতা/i, /mental\s*ability/i, /\bma-\d/i],
  },
  {
    prefix: "ETH",
    patterns: [/নৈতিকতা/i, /মূল্যবোধ/i, /সু-?শাসন/i, /ethics/i, /\beth\b/i],
  },
];

/**
 * Matches Bangla or English Uttoron routine labels (including OCR-noisy text)
 * to canonical lecture codes like BLIT-04, MATH-12, WR-BN-02, WR-EN-01.
 */
export function matchCanonicalLectureCode(rawLabel: string): string | null {
  const norm = foldBanglaDigits(normalizeBanglaText(rawLabel));
  if (!norm) return null;

  // Already canonical?
  const direct = norm
    .toUpperCase()
    .match(/\b(BLNG|BLIT|ELNG|ELIT|BDA|INTA|GEO|GSCI|ICT|MATH|MA|ETH)-(\d{1,2})\b/);
  if (direct) {
    return `${direct[1]}-${direct[2].padStart(2, "0")}`;
  }

  const directWr = norm
    .toUpperCase()
    .match(/\bWR-(BN|EN|INT|BD)-(\d{1,2})\b/);
  if (directWr) {
    return `WR-${directWr[1]}-${directWr[2].padStart(2, "0")}`;
  }

  // Recorded Written Intensive class labels
  if (/ইনটেনসিভ|intensive/i.test(norm)) {
    const numMatch = norm.match(/(\d{1,2})/);
    const seq = numMatch ? numMatch[1].padStart(2, "0") : "01";
    if (/বাংলা|bangla/i.test(norm)) return `WR-BN-${seq}`;
    if (/ইংরেজি|english/i.test(norm)) return `WR-EN-${seq}`;
    if (/আন্তর্জাতিক|international/i.test(norm)) return `WR-INT-${seq}`;
    if (/বাংলাদেশ|bangladesh/i.test(norm)) return `WR-BD-${seq}`;
  }

  // Extract trailing or embedded lecture number
  const numMatch = norm.match(/[-–:\s](\d{1,2})\b/) ?? norm.match(/(\d{1,2})/);
  if (!numMatch) return null;
  const seq = Number(numMatch[1]);
  if (!Number.isFinite(seq) || seq < 1 || seq > 25) return null;

  for (const matcher of SUBJECT_ALIAS_MATCHERS) {
    if (matcher.patterns.some((re) => re.test(norm))) {
      return `${matcher.prefix}-${String(seq).padStart(2, "0")}`;
    }
  }

  return null;
}

export function extractScopeLectureCodes(rawScopeText: string): string[] {
  const norm = foldBanglaDigits(normalizeBanglaText(rawScopeText));
  const parts = norm
    .split(/[,+&/|]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const codes: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const code = matchCanonicalLectureCode(part);
    if (code && !seen.has(code)) {
      seen.add(code);
      codes.push(code);
    }
  }
  return codes;
}
