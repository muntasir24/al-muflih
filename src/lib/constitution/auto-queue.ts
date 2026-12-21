import {
  normalizeBnDigitsToAscii,
  type ConstitutionCardDTO,
  type ConstitutionSettingsDTO,
} from "./types";

export interface ConstitutionDripResult {
  pickedIds: string[];
  effectiveDailyCap: number;
  governorThrottled: boolean;
}

/**
 * Selects today's anti-interference Constitution drip batch:
 * 1. Priority-1 (user custom / scanned Digest pages) first, then starter deck order.
 * 2. Respects Pre-Exam Taper (0 new) & Auto-Governor throttling when due queue spikes.
 * 3. Anti-Interference Pass 1: blocks same articleRef (forward + reverse) or colliding
 *    trapClusterKey learned recently so similar articles don't overwrite each other.
 */
export function selectConstitutionDripBatch(params: {
  unlearnedCards: ConstitutionCardDTO[];
  recentlyLearnedCards: ConstitutionCardDTO[];
  dueCount: number;
  settings: ConstitutionSettingsDTO;
  learnedTodayCount: number;
  focusSliceKey?: string | null;
}): ConstitutionDripResult {
  const {
    unlearnedCards,
    recentlyLearnedCards,
    dueCount,
    settings,
    learnedTodayCount,
    focusSliceKey,
  } = params;

  if (settings.preExamFreeze) {
    return {
      pickedIds: [],
      effectiveDailyCap: 0,
      governorThrottled: false,
    };
  }

  let effectiveDailyCap = settings.dailyNewLimit;
  let governorThrottled = false;

  if (settings.autoGovernor) {
    if (dueCount >= 180) {
      effectiveDailyCap = 0;
      governorThrottled = true;
    } else if (dueCount >= 120) {
      effectiveDailyCap = Math.min(settings.dailyNewLimit, 8);
      governorThrottled = effectiveDailyCap < settings.dailyNewLimit;
    }
  }

  const slotsRemaining = Math.max(0, effectiveDailyCap - learnedTodayCount);
  if (slotsRemaining === 0 || unlearnedCards.length === 0) {
    return {
      pickedIds: [],
      effectiveDailyCap,
      governorThrottled,
    };
  }

  const filteredPool = focusSliceKey
    ? unlearnedCards.filter((c) => c.sliceKey === focusSliceKey)
    : unlearnedCards;

  const sortedPool = [...filteredPool].sort((a, b) => {
    if (a.sourcePriority !== b.sourcePriority) {
      return a.sourcePriority - b.sourcePriority;
    }
    if (a.queueOrder !== b.queueOrder) {
      return a.queueOrder - b.queueOrder;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });

  const blockedArticles = new Set<string>();
  const blockedTrapClusters = new Set<string>();

  for (const rc of recentlyLearnedCards) {
    blockedArticles.add(rc.articleRef.toLowerCase());
    if (rc.trapClusterKey) {
      blockedTrapClusters.add(rc.trapClusterKey);
    }
  }

  const picked: ConstitutionCardDTO[] = [];
  const pickedSet = new Set<string>();

  // Pass 1: Strict Anti-Interference (no colliding articleRef or trapClusterKey)
  for (const cand of sortedPool) {
    if (picked.length >= slotsRemaining) break;
    const artKey = cand.articleRef.toLowerCase();
    if (blockedArticles.has(artKey)) continue;
    if (cand.trapClusterKey && blockedTrapClusters.has(cand.trapClusterKey)) {
      continue;
    }
    picked.push(cand);
    pickedSet.add(cand.id);
    blockedArticles.add(artKey);
    if (cand.trapClusterKey) {
      blockedTrapClusters.add(cand.trapClusterKey);
    }
  }

  // Pass 2: Gentle fallback so slots never starve when a slice has fewer distinct articles
  if (picked.length < slotsRemaining) {
    for (const cand of sortedPool) {
      if (picked.length >= slotsRemaining) break;
      if (pickedSet.has(cand.id)) continue;
      picked.push(cand);
      pickedSet.add(cand.id);
    }
  }

  return {
    pickedIds: picked.map((p) => p.id),
    effectiveDailyCap,
    governorThrottled,
  };
}

export interface BulkParsedConstitutionItem {
  articleRef: string;
  targetExact: string;
  frontPrompt: string;
  backAnswer: string;
}

/**
 * Parses lines like "Art. 77 - ন্যায়পাল (Ombudsman)" or "২৯ - সরকারি নিয়োগে সমতা"
 * into clean 0-API custom Constitution flashcards.
 */
export function parseBulkConstitutionText(
  rawText: string
): BulkParsedConstitutionItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: BulkParsedConstitutionItem[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const sepMatch = line.match(/^(.+?)\s*(?:[-–—:=]|->|→)\s*(.+)$/);
    if (!sepMatch) continue;
    const left = sepMatch[1].trim();
    const right = sepMatch[2].trim();
    if (!left || !right) continue;

    const asciiLeft = normalizeBnDigitsToAscii(left);
    const numMatch = asciiLeft.match(/(\d+[a-zA-Z]?)/);
    const targetExact = numMatch ? numMatch[1] : asciiLeft;
    const articleRef = numMatch ? `Art. ${numMatch[1]}` : left;

    const key = `${articleRef.toLowerCase()}::${right.toLowerCase().slice(0, 40)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    results.push({
      articleRef,
      targetExact,
      frontPrompt: `«${right}» — সংবিধানের কত নং অনুচ্ছেদ / বিধান?`,
      backAnswer: `${articleRef} — ${right}`,
    });
  }

  return results;
}
