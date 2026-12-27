import type { CorpusTier, KhataNoteInput, ReceptiveMode, VocabTier, WordFamily } from "./types";

export interface ParsedBulkKhataResult {
  items: KhataNoteInput[];
  warnings: string[];
}

function parseModeToken(rawMode: string | undefined): {
  tier: VocabTier;
  receptiveMode: ReceptiveMode;
  corpusTier: CorpusTier;
} {
  const m = (rawMode ?? "").trim().toLowerCase();
  if (m === "spell" || m === "spelling" || m === "spelling_type") {
    return { tier: "receptive", receptiveMode: "spelling_type", corpusTier: "bcs_pyq" };
  }
  if (m === "prep" || m === "preposition" || m === "preposition_cloze") {
    return { tier: "receptive", receptiveMode: "preposition_cloze", corpusTier: "bcs_pyq" };
  }
  if (m === "mcq" || m === "receptive" || m === "context" || m === "idiom") {
    return {
      tier: "receptive",
      receptiveMode: "context",
      corpusTier: m === "idiom" ? "editorial_idiom" : "bcs_pyq",
    };
  }
  return { tier: "active", receptiveMode: "context", corpusTier: "ngsl" };
}

function extractWordFamilyAndNote(rawNote: string | undefined): {
  wordFamily: WordFamily;
  mentalSceneBd?: string;
  khataNote?: string;
} {
  const text = (rawNote ?? "").trim();
  if (!text) return { wordFamily: {} };

  const wordFamily: WordFamily = {};
  const cleanedParts: string[] = [];

  for (const seg of text.split(/[;|]+/)) {
    const s = seg.trim();
    if (!s) continue;
    const nMatch = s.match(/^N\s*:\s*(.+)$/i);
    const vMatch = s.match(/^V\s*:\s*(.+)$/i);
    const adjMatch = s.match(/^Adj\s*:\s*(.+)$/i);
    const advMatch = s.match(/^Adv\s*:\s*(.+)$/i);
    const sceneMatch = s.match(/^Scene\s*:\s*(.+)$/i);

    if (nMatch) wordFamily.noun = nMatch[1].trim();
    else if (vMatch) wordFamily.verb = vMatch[1].trim();
    else if (adjMatch) wordFamily.adj = adjMatch[1].trim();
    else if (advMatch) wordFamily.adv = advMatch[1].trim();
    else if (sceneMatch) cleanedParts.push(`Scene: ${sceneMatch[1].trim()}`);
    else cleanedParts.push(s);
  }

  const scenePart = cleanedParts.find((p) => p.startsWith("Scene: "));
  const restNotes = cleanedParts.filter((p) => !p.startsWith("Scene: "));

  return {
    wordFamily,
    mentalSceneBd: scenePart ? scenePart.replace(/^Scene:\s*/, "") : undefined,
    khataNote: restNotes.length > 0 ? restNotes.join(" · ") : undefined,
  };
}

/**
 * Parses fast Note Khata bulk lines separated by `|` or Tab:
 * Word | Bangla | active/mcq/spell/prep | Collocations | Context Sentence | Note/Family
 */
export function parseBulkKhataText(rawText: string): ParsedBulkKhataResult {
  const lines = rawText.split(/\r?\n/);
  const items: KhataNoteInput[] = [];
  const warnings: string[] = [];

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) return;

    const delimiter = line.includes("|") ? "|" : "\t";
    const cols = line.split(delimiter).map((c) => c.trim());

    const headword = cols[0] ?? "";
    const banglaMeaning = cols[1] ?? "";

    if (!headword || !banglaMeaning) {
      warnings.push(
        `Line ${idx + 1}: skipped (needs at least "Word | Bangla Meaning").`
      );
      return;
    }

    const { tier, receptiveMode, corpusTier } = parseModeToken(cols[2]);
    const rawCols = (cols[3] ?? "")
      .replace(/^—$|^-$|^none$/i, "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const contextSentence =
      cols[4] && cols[4] !== "—" && cols[4] !== "-"
        ? cols[4]
        : rawCols[0]
        ? `We must ${rawCols[0]} effectively.`
        : `We discussed ${headword} in today's editorial.`;

    const { wordFamily, mentalSceneBd, khataNote } = extractWordFamilyAndNote(
      cols[5]
    );

    const tags: string[] = [];
    if (receptiveMode === "spelling_type") tags.push("#Spelling", "#BCS_PYQ");
    else if (tier === "receptive") tags.push("#BCS_PYQ");
    else tags.push("#NGSL");

    items.push({
      headword,
      tier,
      receptiveMode,
      corpusTier,
      partOfSpeech: receptiveMode === "preposition_cloze" ? "phr.v." : "v.",
      isUncountable: false,
      banglaMeaning,
      contextSentence,
      collocations: rawCols,
      wordFamily,
      mentalSceneBd,
      khataNote,
      tags,
    });
  });

  return { items, warnings };
}

/**
 * Detects whether the pasted bulk text uses manual `|` or Tab columns.
 */
export function isPipeFormattedBulk(rawText: string): boolean {
  return rawText
    .split(/\r?\n/)
    .some((line) => {
      const t = line.trim();
      return t && !t.startsWith("#") && (t.includes("|") || t.includes("\t"));
    });
}

/**
 * Parses a plain list of English words/idioms (newlines, commas, or semicolons),
 * stripping bullets/numbering (`1.`, `2)`, `-`, `*`) and deduplicating up to 20 words.
 */
export function parsePlainWordList(rawText: string): string[] {
  const tokens = rawText
    .split(/[\r\n,;]+/)
    .map((part) =>
      part
        .replace(/^#.*$/, "")
        .replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "")
        .trim()
    )
    .filter((w) => w.length >= 2 && w.length <= 120);

  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of tokens) {
    const key = w.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w);
    if (out.length >= 20) break;
  }
  return out;
}
