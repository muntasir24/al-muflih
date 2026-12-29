import { getUnitSpec } from "./curriculum-150-units";
import { CONSTITUTION_MCQ_BANK } from "./jurisprudence-and-matrices";
import { CONSTITUTION_SEED_CARDS } from "./seed-cards-830";
import type {
  ConstMcqQuestion,
  ConstSeedCardSpec,
  ConstSessionMode,
} from "../constitution-types";

function fnv1aHash(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function truncateOption(text: string, maxLen = 105): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= maxLen ? clean : `${clean.slice(0, maxLen - 1)}…`;
}

function cardToMcq(
  card: ConstSeedCardSpec,
  allCards: readonly ConstSeedCardSpec[]
): ConstMcqQuestion | null {
  const correctOpt = truncateOption(card.backAnswerEn);
  if (!correctOpt || correctOpt.length < 2) return null;

  // Prefer distractors from the same cardTag + nearby units
  const sameTagPool = allCards.filter(
    (other) =>
      other.seedCode !== card.seedCode &&
      other.cardTag === card.cardTag &&
      truncateOption(other.backAnswerEn).toLowerCase() !== correctOpt.toLowerCase()
  );
  const fallbackPool = allCards.filter(
    (other) =>
      other.seedCode !== card.seedCode &&
      truncateOption(other.backAnswerEn).toLowerCase() !== correctOpt.toLowerCase()
  );

  const pool = sameTagPool.length >= 6 ? sameTagPool : fallbackPool;
  if (pool.length < 3) return null;

  const seedHash = fnv1aHash(card.seedCode);
  const distractors: string[] = [];
  const used = new Set<string>([correctOpt.toLowerCase()]);

  for (let offset = 0; offset < pool.length && distractors.length < 3; offset++) {
    const idx = (seedHash + offset * 7) % pool.length;
    const candidate = truncateOption(pool[idx].backAnswerEn);
    const key = candidate.toLowerCase();
    if (!candidate || used.has(key)) continue;
    used.add(key);
    distractors.push(candidate);
  }

  if (distractors.length < 3) return null;

  const correctIndex = (seedHash % 4) as 0 | 1 | 2 | 3;
  const optionsList: [string, string, string, string] = ["", "", "", ""];
  let dPtr = 0;
  for (let slot = 0; slot < 4; slot++) {
    if (slot === correctIndex) {
      optionsList[slot] = correctOpt;
    } else {
      optionsList[slot] = distractors[dPtr++];
    }
  }

  return {
    id: `card_mcq_${card.seedCode}`,
    unitNumber: card.unitNumber,
    partNumber: card.partNumber,
    articleKey: card.articleKey,
    questionEn: card.frontPromptEn,
    questionBn: card.frontPromptBn,
    options: optionsList,
    correctIndex,
    explanationEn: `${card.backAnswerEn}${
      card.elaborationWhyHook ? ` — ${card.elaborationWhyHook}` : ""
    }`,
    explanationBn: `${card.backAnswerBn}${
      card.trapContrastNote ? ` (${card.trapContrastNote})` : ""
    }`,
    trapWarning: card.trapContrastNote,
  };
}

export function buildDailyStudyMcqs(params: {
  activeUnitNumber: number;
  unlockedUnitNumbers: number[];
  sessionMode: ConstSessionMode;
  count?: number;
}): ConstMcqQuestion[] {
  const { activeUnitNumber, unlockedUnitNumbers, sessionMode } = params;
  const targetCount =
    params.count ??
    (sessionMode === "day7_audit_45m" || sessionMode === "prelim_sprint_45m"
      ? 15
      : 5);

  const activeSpec = getUnitSpec(activeUnitNumber);
  const activeArticleKeys = new Set(activeSpec.articleKeys);

  const studiedUnitsSet = new Set<number>([
    activeUnitNumber,
    ...unlockedUnitNumbers,
  ]);
  const studiedArticleKeys = new Set<string>(activeArticleKeys);
  for (const u of studiedUnitsSet) {
    for (const k of getUnitSpec(u).articleKeys) {
      studiedArticleKeys.add(k);
    }
  }

  // Prelim Sprint Override: prioritize studied items, then mix full-syllabus bank up to 15
  if (sessionMode === "prelim_sprint_45m") {
    const sorted = [...CONSTITUTION_MCQ_BANK].sort((a, b) => {
      const aHit =
        studiedUnitsSet.has(a.unitNumber) ||
        studiedArticleKeys.has(a.articleKey)
          ? 0
          : 1;
      const bHit =
        studiedUnitsSet.has(b.unitNumber) ||
        studiedArticleKeys.has(b.articleKey)
          ? 0
          : 1;
      return aHit - bHit;
    });
    return sorted.slice(0, targetCount);
  }

  // Pool 1: Strictly Today's Active Unit (Static Bank + Unit Card MCQs)
  const pool1: ConstMcqQuestion[] = [];
  for (const q of CONSTITUTION_MCQ_BANK) {
    if (
      q.unitNumber === activeUnitNumber ||
      activeArticleKeys.has(q.articleKey)
    ) {
      pool1.push(q);
    }
  }
  for (const c of CONSTITUTION_SEED_CARDS) {
    if (
      c.unitNumber === activeUnitNumber ||
      activeArticleKeys.has(c.articleKey)
    ) {
      const generated = cardToMcq(c, CONSTITUTION_SEED_CARDS);
      if (generated) pool1.push(generated);
    }
  }

  // Pool 2: Previously Studied / Unlocked Units (not repeating today's exact unit first)
  const pool2: ConstMcqQuestion[] = [];
  for (const q of CONSTITUTION_MCQ_BANK) {
    if (
      q.unitNumber !== activeUnitNumber &&
      (studiedUnitsSet.has(q.unitNumber) ||
        studiedArticleKeys.has(q.articleKey))
    ) {
      pool2.push(q);
    }
  }
  for (const c of CONSTITUTION_SEED_CARDS) {
    if (
      c.unitNumber !== activeUnitNumber &&
      studiedUnitsSet.has(c.unitNumber)
    ) {
      const generated = cardToMcq(c, CONSTITUTION_SEED_CARDS);
      if (generated) pool2.push(generated);
    }
  }

  const picked: ConstMcqQuestion[] = [];
  const seenPrompts = new Set<string>();
  const addItem = (q: ConstMcqQuestion): boolean => {
    const sig = q.questionEn.trim().toLowerCase();
    if (seenPrompts.has(sig)) return false;
    seenPrompts.add(sig);
    picked.push(q);
    return true;
  };

  if (targetCount === 5) {
    // Take 4 from today's unit + 1 from earlier studied units (or all 5 from today on Day 1)
    const todayCap = pool2.length > 0 ? 4 : 5;
    for (const q of pool1) {
      if (picked.length >= todayCap) break;
      addItem(q);
    }
    for (const q of pool2) {
      if (picked.length >= targetCount) break;
      addItem(q);
    }
    for (const q of pool1) {
      if (picked.length >= targetCount) break;
      addItem(q);
    }
  } else {
    // Day 7 (15 MCQs): interleave across studied units + today's unit
    const interleaved = [...pool2, ...pool1];
    for (const q of interleaved) {
      if (picked.length >= targetCount) break;
      addItem(q);
    }
  }

  return picked.slice(0, targetCount);
}
