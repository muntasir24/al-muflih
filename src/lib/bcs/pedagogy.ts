import {
  BCS_PHASES,
  type CampaignPhaseInfo,
  type KhataNoteInput,
} from "./types";

function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

/**
 * Computes the user's current 300-day campaign day and Phase (1–5) relative to
 * their configured `campaignStartDate` (default "2027-01-01").
 */
export function computeCampaignPhase(
  campaignStartDate: string,
  todayLogical: string
): CampaignPhaseInfo {
  const diff = diffDaysIso(campaignStartDate, todayLogical);

  if (diff < 0) {
    return {
      isPreCampaign: true,
      daysUntilStart: Math.abs(diff),
      campaignDay: 0,
      phase: BCS_PHASES[0],
    };
  }

  const campaignDay = diff + 1;
  const phase =
    BCS_PHASES.find(
      (p) => campaignDay >= p.dayStart && campaignDay <= p.dayEnd
    ) ?? BCS_PHASES[BCS_PHASES.length - 1];

  return {
    isPreCampaign: false,
    daysUntilStart: 0,
    campaignDay,
    phase,
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Generates clean card prompts from a Khata Note:
 * - Cloze prompt replaces {{c1::...}} or the headword (or preposition in preposition_cloze) with [ ... ]
 * - Collocation prompt builds "Bangla meaning -> ______ partner" when omitted
 */
export function buildCardPrompts(note: {
  headword: string;
  receptiveMode: string;
  banglaMeaning: string;
  contextSentence: string;
  collocations: string[];
  collocationPromptBn: string | null;
}): {
  clozePromptSentence: string;
  collocationPromptBn: string;
  cleanContextSentence: string;
} {
  const rawSentence = note.contextSentence.trim();
  const cleanContextSentence = rawSentence.replace(
    /\{\{c\d+::(.*?)\}\}/g,
    "$1"
  );

  let clozePromptSentence = rawSentence;

  if (/\{\{c\d+::.*?\}\}/.test(rawSentence)) {
    clozePromptSentence = rawSentence.replace(
      /\{\{c\d+::(.*?)\}\}/g,
      "[ ........ ]"
    );
  } else if (note.receptiveMode === "preposition_cloze") {
    const parts = note.headword.trim().split(/\s+/);
    const prep = parts.length > 1 ? parts[parts.length - 1] : "";
    const base = parts.length > 1 ? parts.slice(0, -1).join(" ") : note.headword;
    if (prep && base) {
      const rx = new RegExp(
        `\\b(${escapeRegExp(base)})\\s+(${escapeRegExp(prep)})\\b`,
        "i"
      );
      if (rx.test(rawSentence)) {
        clozePromptSentence = rawSentence.replace(rx, "$1 [ prep? ]");
      } else {
        clozePromptSentence = `${rawSentence} (${base} [ prep? ])`;
      }
    }
  } else {
    const hw = note.headword.trim();
    const stem = hw.length > 4 ? hw.slice(0, Math.min(hw.length, 6)) : hw;
    const exactRx = new RegExp(`\\b${escapeRegExp(hw)}\\w*\\b`, "i");
    const stemRx = new RegExp(`\\b${escapeRegExp(stem)}\\w*\\b`, "i");

    if (exactRx.test(rawSentence)) {
      clozePromptSentence = rawSentence.replace(exactRx, "[ ........ ]");
    } else if (stem.length >= 4 && stemRx.test(rawSentence)) {
      clozePromptSentence = rawSentence.replace(stemRx, "[ ........ ]");
    } else {
      clozePromptSentence = `${rawSentence} ([ ........ ])`;
    }
  }

  let collocationPromptBn = note.collocationPromptBn?.trim() || "";
  if (!collocationPromptBn) {
    const firstCol = note.collocations[0]?.trim() ?? "";
    const hw = note.headword.trim();
    if (firstCol) {
      const hwRx = new RegExp(`\\b${escapeRegExp(hw)}\\w*\\b`, "i");
      const blankedCol = hwRx.test(firstCol)
        ? firstCol.replace(hwRx, "______")
        : `______ (${firstCol})`;
      collocationPromptBn = `${note.banglaMeaning.trim()} → ${blankedCol}`;
    } else {
      collocationPromptBn = `${note.banglaMeaning.trim()} → ______`;
    }
  }

  return {
    clozePromptSentence,
    collocationPromptBn,
    cleanContextSentence,
  };
}

function normalizeBanglaTokens(bn: string): string[] {
  return bn
    .split(/[,;/।|]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

/**
 * Checks for Tinkham / Waring / Nakata & Suzuki synonym interference:
 * warns if two words in the same batch or an unstable existing word (S < 14d)
 * share a core Bangla meaning or reference each other as synonyms.
 */
export function detectSynonymInterference(
  incoming: Pick<KhataNoteInput, "headword" | "banglaMeaning" | "anchorSynonym">[],
  existingUnstable: Array<{
    headword: string;
    banglaMeaning: string;
    anchorSynonym: string | null;
    minStability: number | null;
  }>
): string[] {
  const warnings: string[] = [];
  const seenBatchTokens = new Map<string, string>();

  const unstablePool = existingUnstable.filter(
    (e) => e.minStability === null || e.minStability < 14
  );

  for (const item of incoming) {
    const hwLower = item.headword.trim().toLowerCase();
    const tokens = normalizeBanglaTokens(item.banglaMeaning);

    for (const tok of tokens) {
      const batchOther = seenBatchTokens.get(tok);
      if (batchOther && batchOther.toLowerCase() !== hwLower) {
        warnings.push(
          `"${item.headword}" and "${batchOther}" share the same Bangla gloss ("${tok}"). Learning synonyms on the same day causes ~5x more confusion—keep only one today!`
        );
      } else {
        seenBatchTokens.set(tok, item.headword);
      }

      for (const ex of unstablePool) {
        if (ex.headword.toLowerCase() === hwLower) continue;
        const exTokens = normalizeBanglaTokens(ex.banglaMeaning);
        if (exTokens.includes(tok)) {
          warnings.push(
            `"${item.headword}" overlaps with unstable word "${ex.headword}" ("${tok}", stability < 14d). Space synonyms 2+ weeks apart!`
          );
          break;
        }
      }
    }

    if (item.anchorSynonym) {
      const synLower = item.anchorSynonym.trim().toLowerCase();
      const matchInBatch = incoming.find(
        (other) =>
          other.headword.trim().toLowerCase() !== hwLower &&
          synLower.includes(other.headword.trim().toLowerCase())
      );
      if (matchInBatch) {
        warnings.push(
          `"${item.headword}" lists "${matchInBatch.headword}" as a synonym in the same batch. Separate them by 14+ days.`
        );
      }
    }
  }

  return Array.from(new Set(warnings));
}

export const STARTER_KHATA_NOTES: KhataNoteInput[] = [
  {
    headword: "mitigate",
    tier: "active",
    receptiveMode: "context",
    corpusTier: "awl_nawl",
    partOfSpeech: "v.",
    isUncountable: false,
    banglaMeaning: "প্রশমিত করা / তীব্রতা কমানো",
    englishMeaning: "to make something less harmful, unpleasant, or severe",
    contextSentence:
      "Strict central-bank audits help mitigate default risks across state banks.",
    collocations: ["mitigate risks", "mitigate the impact of"],
    collocationPromptBn: "ঝুঁকি কমানো → ______ risks",
    wordFamily: {
      noun: "mitigation",
      verb: "mitigate",
      adj: "mitigating / mitigative",
    },
    mentalSceneBd: "Dhaka WASA water pumps easing monsoon waterlogging",
    khataNote: "Pair with 'risks', 'impact', 'losses' — never say 'mitigate down'.",
    anchorSynonym: "alleviate",
    anchorAntonym: "exacerbate",
    tags: ["#AWL", "#DailyStar"],
  },
  {
    headword: "pervasive",
    tier: "active",
    receptiveMode: "context",
    corpusTier: "editorial_idiom",
    partOfSpeech: "adj.",
    isUncountable: false,
    banglaMeaning: "সর্বব্যাপী / ব্যাপকভাবে ছড়িয়ে থাকা",
    englishMeaning: "present or noticeable in every part of a thing or place",
    contextSentence:
      "Pervasive corruption in procurement delays vital rural infrastructure projects.",
    collocations: ["pervasive influence", "pervasive corruption"],
    collocationPromptBn: "সর্বব্যাপী প্রভাব → ______ influence",
    wordFamily: {
      noun: "pervasiveness",
      verb: "pervade",
      adj: "pervasive",
      adv: "pervasively",
    },
    mentalSceneBd: "Loud Dhaka traffic noise spreading into every classroom",
    khataNote: "44th–46th BCS editorial register word.",
    anchorSynonym: "ubiquitous",
    anchorAntonym: "localized",
    tags: ["#DailyStar", "#AWL"],
  },
  {
    headword: "reminiscence",
    tier: "receptive",
    receptiveMode: "spelling_type",
    corpusTier: "bcs_pyq",
    partOfSpeech: "n.",
    isUncountable: false,
    banglaMeaning: "স্মৃতিচারণ",
    englishMeaning: "a story told about a past event remembered by the narrator",
    contextSentence:
      "His farewell speech was full of warm reminiscence of university days.",
    collocations: ["fond reminiscence"],
    wordFamily: {
      noun: "reminiscence",
      verb: "reminisce",
      adj: "reminiscent",
    },
    khataNote: "47th BCS Spelling Trap: re-mi-nis-cence (only one 's', ends in -cence).",
    tags: ["#BCS_PYQ", "#Spelling"],
  },
  {
    headword: "comply with",
    tier: "receptive",
    receptiveMode: "preposition_cloze",
    corpusTier: "bcs_pyq",
    partOfSpeech: "phr.v.",
    isUncountable: false,
    banglaMeaning: "মেনে চলা / অনুগত থাকা",
    englishMeaning: "to act according to an order, set of rules, or request",
    contextSentence:
      "Every civil servant must comply with the official code of conduct.",
    collocations: ["comply with regulations"],
    wordFamily: {
      noun: "compliance",
      verb: "comply",
      adj: "compliant",
    },
    khataNote: "Bangla L1 Trap: always 'comply WITH' (never 'comply to').",
    tags: ["#BCS_PYQ", "#NGSL"],
  },
];
