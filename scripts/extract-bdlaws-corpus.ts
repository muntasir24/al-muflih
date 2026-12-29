import fs from "node:fs";
import path from "node:path";

const SCRATCH_DIR =
  "C:\\Users\\DFN_MUNTASIR\\.gemini\\antigravity\\brain\\f04c80bc-a094-48ac-b6ff-94d21fbbfe95\\scratch";
const OUTPUT_PATH = path.resolve(
  process.cwd(),
  "src/lib/bcs/constitution/bdlaws-raw.json"
);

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

const BN_SUFFIX_MAP: Record<string, string> = {
  ক: "a",
  খ: "b",
  গ: "c",
  ঘ: "d",
  ঙ: "e",
  a: "a",
  b: "b",
  c: "c",
  d: "d",
  e: "e",
};

const EN_PAGE_ANCHORS: Array<[number, number]> = [
  [1, 2],
  [3, 3],
  [7, 3],
  [26, 10],
  [44, 16],
  [48, 19],
  [65, 27],
  [94, 41],
  [118, 53],
  [141, 65],
  [142, 66],
  [148, 71],
  [153, 76],
];

const BN_PAGE_ANCHORS: Array<[number, number]> = [
  [1, 2],
  [3, 3],
  [7, 3],
  [26, 11],
  [44, 17],
  [48, 20],
  [65, 28],
  [94, 42],
  [118, 54],
  [141, 66],
  [142, 68],
  [148, 73],
  [153, 78],
];

function estimatePdfPage(
  artNumInt: number,
  anchors: Array<[number, number]>
): number {
  for (let i = 0; i < anchors.length - 1; i++) {
    const [a0, p0] = anchors[i];
    const [a1, p1] = anchors[i + 1];
    if (artNumInt >= a0 && artNumInt <= a1) {
      const ratio = a1 === a0 ? 0 : (artNumInt - a0) / (a1 - a0);
      return Math.round(p0 + ratio * (p1 - p0));
    }
  }
  return anchors[anchors.length - 1][1];
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_m, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    )
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&lsquo;|&rsquo;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

function htmlToFormattedText(html: string): {
  text: string;
  footnoteRefs: number[];
} {
  const footnoteRefs: number[] = [];
  let s = html;

  // Replace footnote spans with clean [fn:N] markers
  s = s.replace(
    /<span[^>]*class=['"]?footnote['"]?[^>]*>[\s\S]*?<sup[^>]*>\s*(?:<a[^>]*>)?\s*([^<\s]+)\s*(?:<\/a>)?\s*<\/sup>[\s\S]*?<\/span>\s*<\/span>/gi,
    (_m, numRaw: string) => {
      const ascii = numRaw
        .split("")
        .map((c) => BN_DIGIT_MAP[c] ?? c)
        .join("");
      const n = parseInt(ascii, 10);
      if (Number.isFinite(n)) footnoteRefs.push(n);
      return Number.isFinite(n) ? `[fn:${n}]` : "";
    }
  );

  // Fallback for single-span footnote tags
  s = s.replace(
    /<sup[^>]*>\s*(?:<a[^>]*>)?\s*([0-9০-৯]+)\s*(?:<\/a>)?\s*<\/sup>/gi,
    (_m, numRaw: string) => {
      const ascii = numRaw
        .split("")
        .map((c) => BN_DIGIT_MAP[c] ?? c)
        .join("");
      const n = parseInt(ascii, 10);
      if (Number.isFinite(n)) footnoteRefs.push(n);
      return Number.isFinite(n) ? `[fn:${n}]` : "";
    }
  );

  // Preserve paragraph / line breaks before stripping tags
  s = s
    .replace(/<div[^>]*class=['"]?clbr['"]?[^>]*>[\s\S]*?<\/div>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<[^>]+>/g, " ");

  s = decodeHtmlEntities(s);

  const lines = s
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0 && line !== "&nbsp;");

  return {
    text: lines.join("\n"),
    footnoteRefs: Array.from(new Set(footnoteRefs)),
  };
}

function normalizeArticleNumber(
  rawNum: string
): { key: string; numberEn: string; numInt: number } | null {
  const ascii = rawNum
    .trim()
    .split("")
    .map((c) => BN_DIGIT_MAP[c] ?? BN_SUFFIX_MAP[c] ?? c)
    .join("")
    .replace(/\s+/g, "");
  const m = ascii.match(/^(\d+)([A-Ea-e])?$/);
  if (!m) return null;
  const numInt = parseInt(m[1], 10);
  const suffix = m[2] ? m[2].toUpperCase() : "";
  return {
    key: `art_${numInt}${suffix.toLowerCase()}`,
    numberEn: `${numInt}${suffix}`,
    numInt,
  };
}

function romanOrBanglaPartNumber(partNoRaw: string, isBangla: boolean): number | null {
  const clean = partNoRaw.trim();
  if (!isBangla) {
    const m = clean.match(/Part\s+([IVX]+)(A)?/i);
    if (!m) return null;
    const map: Record<string, number> = {
      I: 1,
      II: 2,
      III: 3,
      IV: 4,
      V: 5,
      VI: 6,
      VII: 7,
      VIII: 8,
      IX: 9,
      X: 10,
      XI: 11,
    };
    return map[m[1].toUpperCase()] ?? null;
  }
  const bnParts: Array<[string, number]> = [
    ["একাদশ", 11],
    ["দশম", 10],
    ["নবম", 9],
    ["অষ্টম", 8],
    ["সপ্তম", 7],
    ["ষষ্ঠ", 6],
    ["পঞ্চম", 5],
    ["চতুর্থ", 4],
    ["তৃতীয়", 3],
    ["তৃতীয়", 3],
    ["দ্বিতীয়", 2],
    ["দ্বিতীয়", 2],
    ["প্রথম", 1],
  ];
  for (const [label, num] of bnParts) {
    if (clean.includes(label)) return num;
  }
  return null;
}

interface ParsedSideRow {
  key: string;
  numberLabel: string;
  numInt: number;
  partNumber: number | null;
  partTitle: string;
  chapterTitle?: string;
  marginalTitle: string;
  text: string;
  footnoteRefs: number[];
  isPartIXA?: boolean;
  isPartVIA?: boolean;
}

function parseHtmlDocument(html: string, isBangla: boolean) {
  // 1. Preamble
  const preStart = html.indexOf("act-role-style");
  const preEnd = html.indexOf('<div class="row lineremoves');
  const preambleRaw = html.slice(preStart > -1 ? preStart : 0, preEnd > -1 ? preEnd : 0);
  const preambleParsed = htmlToFormattedText(preambleRaw);

  // 2. Rows
  const rowChunks = html.split('<div class="row lineremoves').slice(1);
  let currentPartNum: number | null = 1;
  let currentPartTitle = "";
  let currentIsPartIXA = false;
  let currentChapterTitle: string | undefined = undefined;

  const rowsByKey: Record<string, ParsedSideRow> = {};

  for (const chunk of rowChunks) {
    // Check Part Header
    const partMatch = chunk.match(
      /<div class="act-part-group[^"]*">([\s\S]*?)<\/div>/i
    );
    if (partMatch) {
      const pNoMatch = partMatch[1].match(/<p class="act-part-no">([\s\S]*?)<\/p>/i);
      const pNameMatch = partMatch[1].match(/<p class="act-part-name">([\s\S]*?)<\/p>/i);
      const pNo = pNoMatch ? htmlToFormattedText(pNoMatch[1]).text.replace(/\n/g, " ") : "";
      const pName = pNameMatch ? htmlToFormattedText(pNameMatch[1]).text.replace(/\n/g, " ") : "";
      currentIsPartIXA = /IXA|৯ম ক|নবম ক|নবম-ক/i.test(pNo);
      const isPartVIA = /VIA|ষষ্ঠ ক/i.test(pNo);
      if (isPartVIA) {
        rowsByKey["part_6a_omitted"] = {
          key: "part_6a_omitted",
          numberLabel: isBangla ? "১১৭ক" : "117A",
          numInt: 117,
          partNumber: 6,
          partTitle: `${pNo} — ${pName}`,
          marginalTitle: isBangla ? "[বিলুপ্ত - জাতীয় দল]" : "[Omitted - National Party]",
          text: htmlToFormattedText(chunk).text,
          footnoteRefs: [],
          isPartVIA: true,
        };
        continue;
      }
      const pNum = romanOrBanglaPartNumber(pNo, isBangla);
      if (pNum !== null) currentPartNum = pNum;
      currentPartTitle = pName || pNo;
      currentChapterTitle = undefined;
    }

    // Check Chapter Header
    const chapMatch = chunk.match(
      /<div class="act-chapter-group">([\s\S]*?)<\/div>/i
    );
    if (chapMatch) {
      const cNoMatch = chapMatch[1].match(/<p class="act-chapter-no">([\s\S]*?)<\/p>/i);
      const cNameMatch = chapMatch[1].match(/<p class="act-chapter-name"[^>]*>([\s\S]*?)<\/p>/i);
      const cNo = cNoMatch ? htmlToFormattedText(cNoMatch[1]).text.replace(/\n/g, " ") : "";
      const cName = cNameMatch ? htmlToFormattedText(cNameMatch[1]).text.replace(/\n/g, " ") : "";
      currentChapterTitle = [cNo, cName].filter(Boolean).join(" — ");

      if (/IIA|২ক/i.test(cNo)) {
        rowsByKey["ch_2a_omitted"] = {
          key: "ch_2a_omitted",
          numberLabel: isBangla ? "৫৮খ–৫৮ঙ" : "58B–58E",
          numInt: 58,
          partNumber: 4,
          partTitle: currentPartTitle,
          chapterTitle: currentChapterTitle,
          marginalTitle: isBangla
            ? "নির্দলীয় তত্ত্বাবধায়ক সরকার [মুদ্রিত পাঠে বিলুপ্ত]"
            : "Non-Party Care-taker Government [Omitted in Print]",
          text: htmlToFormattedText(chunk).text,
          footnoteRefs: [],
        };
        continue;
      }
    }

    // Extract Article Head + Details
    const headMatch = chunk.match(/<div class="col-sm-3 txt-head"[^>]*>([\s\S]*?)<\/div>/i);
    const detMatch = chunk.match(/<div class="col-sm-9 txt-details"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i)
      ?? chunk.match(/<div class="col-sm-9 txt-details"[^>]*>([\s\S]*)$/i);

    if (!headMatch || !detMatch) continue;

    const marginalTitle = htmlToFormattedText(headMatch[1]).text.replace(/\n/g, " ").trim();
    const detailsParsed = htmlToFormattedText(detMatch[1]);
    const bodyText = detailsParsed.text;

    // Detect article number from bodyText or headMatch (handles [fn:33][***] for 58A!)
    let keyInfo: { key: string; numberEn: string; numInt: number } | null = null;
    const bodyNumMatch = bodyText.match(
      /^(?:\[fn:\d+\]\s*)?\[?\s*([0-9০-৯]+[কখগঘঙA-Ea-e]?)\s*[\.।৷]/
    );
    const headNumMatch = marginalTitle.match(/^([0-9০-৯]+[কখগঘঙA-Ea-e]?)(?=\s|$|\[|।|৷|\.)/);

    if (bodyNumMatch) {
      keyInfo = normalizeArticleNumber(bodyNumMatch[1]);
    } else if (headNumMatch) {
      keyInfo = normalizeArticleNumber(headNumMatch[1]);
    } else if (
      /OMITTED/i.test(marginalTitle) &&
      (detailsParsed.footnoteRefs.includes(33) || /58A/i.test(chunk))
    ) {
      keyInfo = { key: "art_58a", numberEn: "58A", numInt: 58 };
    }

    if (!keyInfo) continue;

    rowsByKey[keyInfo.key] = {
      key: keyInfo.key,
      numberLabel: isBangla
        ? keyInfo.numberEn
            .replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])
            .replace("A", "ক")
            .replace("B", "খ")
            .replace("C", "গ")
            .replace("D", "ঘ")
            .replace("E", "ঙ")
        : keyInfo.numberEn,
      numInt: keyInfo.numInt,
      partNumber: currentPartNum,
      partTitle: currentPartTitle,
      chapterTitle: currentChapterTitle,
      marginalTitle,
      text: bodyText,
      footnoteRefs: detailsParsed.footnoteRefs,
      isPartIXA: currentIsPartIXA,
    };
  }

  // 3. Footnotes
  const footnotes: Record<string, string> = {};
  const fnSectionIdx = html.indexOf("footnoteListAll");
  if (fnSectionIdx > -1) {
    const fnHtml = html.slice(fnSectionIdx);
    const liMatches = fnHtml.matchAll(/<li class=['"]footnoteList['"][^>]*>([\s\S]*?)<\/li>/gi);
    for (const m of liMatches) {
      const supMatch = m[1].match(/<sup[^>]*>\s*([0-9০-৯]+)\s*<\/sup>/i);
      if (!supMatch) continue;
      const asciiNum = supMatch[1]
        .split("")
        .map((c) => BN_DIGIT_MAP[c] ?? c)
        .join("");
      const cleaned = htmlToFormattedText(
        m[1].replace(/<h6[\s\S]*?<\/h6>/i, "")
      ).text.replace(/\n/g, " ");
      footnotes[asciiNum] = cleaned;
    }
  }

  return {
    preamble: preambleParsed.text,
    rowsByKey,
    footnotes,
  };
}

async function loadOrFetch(filename: string, url: string): Promise<string> {
  const localPath = path.join(SCRATCH_DIR, filename);
  if (fs.existsSync(localPath)) {
    return fs.readFileSync(localPath, "utf8");
  }
  const res = await fetch(url, {
    signal: AbortSignal.timeout(150_000),
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return await res.text();
}

async function main() {
  const [enHtml, bnHtml] = await Promise.all([
    loadOrFetch("act-367.html", "https://bdlaws.minlaw.gov.bd/act-print-367.html"),
    loadOrFetch("act-957.html", "https://bdlaws.minlaw.gov.bd/act-print-957.html"),
  ]);

  const en = parseHtmlDocument(enHtml, false);
  const bn = parseHtmlDocument(bnHtml, true);

  const allKeys = Array.from(
    new Set([
      ...Object.keys(en.rowsByKey),
      ...Object.keys(bn.rowsByKey),
      "art_58a",
      "art_58b",
      "art_58c",
      "art_58d",
      "art_58e",
      "art_92a",
      "art_117a",
    ])
  ).filter((k) => k.startsWith("art_"));

  // Sort numerically then suffix
  allKeys.sort((a, b) => {
    const ma = a.match(/^art_(\d+)([a-z]?)$/)!;
    const mb = b.match(/^art_(\d+)([a-z]?)$/)!;
    const na = Number(ma[1]);
    const nb = Number(mb[1]);
    if (na !== nb) return na - nb;
    return (ma[2] || "").localeCompare(mb[2] || "");
  });

  const articles: Record<
    string,
    {
      articleKey: string;
      numberEn: string;
      numberBn: string;
      partNumber: number | null;
      partTitleEn: string;
      partTitleBn: string;
      chapterTitleEn?: string;
      chapterTitleBn?: string;
      marginalTitleEn: string;
      marginalTitleBn: string;
      printedTextEn: string;
      printedTextBn: string;
      footnoteRefsEn: number[];
      footnoteRefsBn: number[];
      enPdfPage: number;
      bnPdfPage: number;
      isPartIXA?: boolean;
    }
  > = {};

  for (const key of allKeys) {
    const e = en.rowsByKey[key];
    const b = bn.rowsByKey[key];
    const m = key.match(/^art_(\d+)([a-z]?)$/)!;
    const numInt = Number(m[1]);
    const suffix = m[2]?.toUpperCase() ?? "";
    const defaultEnNum = `${numInt}${suffix}`;
    const defaultBnNum = defaultEnNum
      .replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])
      .replace("A", "ক")
      .replace("B", "খ")
      .replace("C", "গ")
      .replace("D", "ঘ")
      .replace("E", "ঙ");

    // Collapsed Caretaker 58B–58E fallback from Chapter IIA print note
    const isCaretaker = ["art_58b", "art_58c", "art_58d", "art_58e"].includes(key);
    const is117a = key === "art_117a";

    articles[key] = {
      articleKey: key,
      numberEn: e?.numberLabel ?? defaultEnNum,
      numberBn: b?.numberLabel ?? defaultBnNum,
      partNumber: e?.partNumber ?? b?.partNumber ?? (isCaretaker ? 4 : is117a ? 6 : null),
      partTitleEn:
        e?.partTitle ??
        (isCaretaker ? "THE EXECUTIVE" : is117a ? "PART VIA [Omitted]" : ""),
      partTitleBn:
        b?.partTitle ??
        (isCaretaker ? "নির্বাহী বিভাগ" : is117a ? "ষষ্ঠ ক ভাগ [বিলুপ্ত]" : ""),
      chapterTitleEn:
        e?.chapterTitle ?? (isCaretaker ? "Chapter IIA — Non-Party Care-taker Government" : undefined),
      chapterTitleBn:
        b?.chapterTitle ?? (isCaretaker ? "২ক পরিচ্ছেদ — নির্দলীয় তত্ত্বাবধায়ক সরকার" : undefined),
      marginalTitleEn:
        e?.marginalTitle ??
        (isCaretaker
          ? `${defaultEnNum}. Non-Party Care-taker Government [Omitted in 2011 Print]`
          : is117a
          ? "117A. [Omitted — National Party]"
          : ""),
      marginalTitleBn:
        b?.marginalTitle ??
        (isCaretaker
          ? `${defaultBnNum}। নির্দলীয় তত্ত্বাবধায়ক সরকার [মুদ্রিত পাঠে বিলুপ্ত]`
          : is117a
          ? "১১৭ক। [বিলুপ্ত — জাতীয় দল]"
          : ""),
      printedTextEn:
        e?.text ??
        (isCaretaker
          ? en.rowsByKey["ch_2a_omitted"]?.text ?? "[Omitted by 15th Amendment Act, 2011, s. 21.]"
          : is117a
          ? en.rowsByKey["part_6a_omitted"]?.text ?? "[Omitted by 15th Amendment Act, 2011, s. 41.]"
          : ""),
      printedTextBn:
        b?.text ??
        (isCaretaker
          ? bn.rowsByKey["ch_2a_omitted"]?.text ?? "[সংবিধান (পঞ্চদশ সংশোধন) আইন, ২০১১-এর ২১ ধারাবলে বিলুপ্ত।]"
          : is117a
          ? bn.rowsByKey["part_6a_omitted"]?.text ?? "[সংবিধান (পঞ্চদশ সংশোধন) আইন, ২০১১-এর ৪১ ধারাবলে বিলুপ্ত।]"
          : ""),
      footnoteRefsEn: e?.footnoteRefs ?? [],
      footnoteRefsBn: b?.footnoteRefs ?? [],
      enPdfPage: estimatePdfPage(numInt, EN_PAGE_ANCHORS),
      bnPdfPage: estimatePdfPage(numInt, BN_PAGE_ANCHORS),
      isPartIXA: e?.isPartIXA || b?.isPartIXA || key.startsWith("art_141"),
    };
  }

  const out = {
    sourceEn: "https://bdlaws.minlaw.gov.bd/act-print-367.html",
    sourceBn: "https://bdlaws.minlaw.gov.bd/act-print-957.html",
    extractedAt: new Date().toISOString(),
    preambleEn: en.preamble,
    preambleBn: bn.preamble,
    articles,
    footnotesEn: en.footnotes,
    footnotesBn: bn.footnotes,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(out, null, 2), "utf8");

  const jsonStr = JSON.stringify(out);
  const brokenChars = (jsonStr.match(/\uFFFD/g) || []).length;
  const articleList = Object.values(articles);
  const missingEn = articleList.filter((a) => !a.printedTextEn).map((a) => a.articleKey);
  const missingBn = articleList.filter((a) => !a.printedTextBn).map((a) => a.articleKey);

  console.log("=== BDLaws Bilingual Extraction Summary ===");
  console.log("Total Articles:", articleList.length);
  console.log("Preamble EN len:", out.preambleEn.length, "| Preamble BN len:", out.preambleBn.length);
  console.log("Footnotes EN:", Object.keys(out.footnotesEn).length, "| Footnotes BN:", Object.keys(out.footnotesBn).length);
  console.log("Broken Unicode chars (\\uFFFD):", brokenChars);
  console.log("Missing EN:", missingEn);
  console.log("Missing BN:", missingBn);
  console.log("Output written to:", OUTPUT_PATH, `(${(jsonStr.length / 1024).toFixed(1)} KB)`);

  if (articleList.length < 170 || brokenChars > 0 || missingEn.length > 0 || missingBn.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
