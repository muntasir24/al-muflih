import {
  normalizeVocabTerm,
  type VocabCardDTO,
  type VocabCategory,
  type VocabSettingsDTO,
} from "./types";

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

/**
 * Laufer (1988) Synform Detector:
 * Flags look-alike / sound-alike pairs (e.g., abjure/adjure, eminent/imminent,
 * elicit/illicit, persecute/prosecute) so they are never introduced in the same week.
 */
export function areSynforms(termA: string, termB: string): boolean {
  const a = normalizeVocabTerm(termA);
  const b = normalizeVocabTerm(termB);
  if (!a || !b || a === b) return false;
  if (a.includes(" ") || b.includes(" ")) return false;
  if (a.length < 5 || b.length < 5) return false;

  if (a.length >= 6 && b.length >= 6 && a.slice(0, 4) === b.slice(0, 4)) {
    return true;
  }

  const maxLen = Math.max(a.length, b.length);
  const dist = levenshtein(a, b);
  const sim = 1 - dist / maxLen;
  return sim >= 0.72;
}

export interface DailyDripSelectionResult {
  pickedIds: string[];
  effectiveDailyCap: number;
  governorThrottled: boolean;
}

/**
 * Selects today's new-word drip batch with:
 * 1. Priority Intake (user uploads first, starter deck fallback)
 * 2. Auto-Governor throttling if due queue spikes
 * 3. Anti-Interference (blocks same synonymGroupKey & look-alike synforms within 7 days)
 */
export function selectDailyDripBatch(params: {
  unlearnedCards: VocabCardDTO[];
  recentlyLearnedCards: VocabCardDTO[];
  dueCount: number;
  settings: VocabSettingsDTO;
  learnedTodayCount: number;
}): DailyDripSelectionResult {
  const {
    unlearnedCards,
    recentlyLearnedCards,
    dueCount,
    settings,
    learnedTodayCount,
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

  const sortedPool = [...unlearnedCards].sort((a, b) => {
    if (a.sourcePriority !== b.sourcePriority) {
      return a.sourcePriority - b.sourcePriority;
    }
    if (a.queueOrder !== b.queueOrder) {
      return a.queueOrder - b.queueOrder;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });

  const blockedSynGroups = new Set<string>();
  const recentTerms: string[] = [];
  for (const rc of recentlyLearnedCards) {
    if (rc.synonymGroupKey) blockedSynGroups.add(rc.synonymGroupKey);
    recentTerms.push(rc.term);
  }

  const picked: VocabCardDTO[] = [];
  const pickedIdsSet = new Set<string>();

  // Pass 1: Strict Anti-Interference (no colliding synonymGroupKey or synform)
  for (const cand of sortedPool) {
    if (picked.length >= slotsRemaining) break;
    if (cand.synonymGroupKey && blockedSynGroups.has(cand.synonymGroupKey)) {
      continue;
    }
    const collidesSynform =
      recentTerms.some((t) => areSynforms(cand.term, t)) ||
      picked.some((p) => areSynforms(cand.term, p.term));
    if (collidesSynform) continue;

    picked.push(cand);
    pickedIdsSet.add(cand.id);
    if (cand.synonymGroupKey) blockedSynGroups.add(cand.synonymGroupKey);
  }

  // Pass 2: Gentle fallback only if strict anti-collision left slots unfilled
  if (picked.length < slotsRemaining) {
    for (const cand of sortedPool) {
      if (picked.length >= slotsRemaining) break;
      if (pickedIdsSet.has(cand.id)) continue;
      picked.push(cand);
      pickedIdsSet.add(cand.id);
    }
  }

  return {
    pickedIds: picked.map((p) => p.id),
    effectiveDailyCap,
    governorThrottled,
  };
}

export interface BulkParsedVocabItem {
  term: string;
  meaningBn: string;
  category: VocabCategory;
  examTag: string | null;
}

/**
 * Parses messy bulk paste / CSV / TSV / "word - বাংলা অর্থ" lines into clean deduplicated items.
 */
export function parseBulkVocabText(
  rawText: string,
  defaultCategory: VocabCategory = "word"
): BulkParsedVocabItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const results: BulkParsedVocabItem[] = [];

  for (const line of lines) {
    // Skip CSV header row
    if (/^term\s*[,\t]/i.test(line)) continue;

    // Comma-separated single line of bare words (e.g. "abjure, adjure, mitigate")
    if (
      line.includes(",") &&
      !line.includes(" - ") &&
      !line.includes("=") &&
      line.split(",").every((p) => p.trim().length > 0 && p.trim().split(/\s+/).length <= 3 && !/[\u0980-\u09FF]/.test(p))
    ) {
      for (const token of line.split(",")) {
        const clean = token.trim();
        const norm = normalizeVocabTerm(clean);
        if (!norm || seen.has(norm)) continue;
        seen.add(norm);
        results.push({
          term: clean,
          meaningBn: "",
          category: defaultCategory,
          examTag: null,
        });
      }
      continue;
    }

    let term = line;
    let meaningBn = "";
    let category: VocabCategory = defaultCategory;
    let examTag: string | null = null;

    if (line.includes("\t")) {
      const cols = line.split("\t").map((c) => c.trim());
      term = cols[0] ?? "";
      meaningBn = cols[1] ?? "";
      if (cols[2]) examTag = cols[2];
    } else if (/^[^,]+,[^,]+/.test(line)) {
      const cols = line.split(",").map((c) => c.trim());
      term = cols[0] ?? "";
      meaningBn = cols[1] ?? "";
      const catRaw = (cols[2] ?? "").toLowerCase();
      if (
        catRaw === "preposition" ||
        catRaw === "idiom" ||
        catRaw === "spelling" ||
        catRaw === "one_word" ||
        catRaw === "group_verb" ||
        catRaw === "analogy"
      ) {
        category = catRaw;
      }
      if (cols[3]) examTag = cols[3];
    } else {
      const sepMatch = line.match(/^(.+?)\s*(?:[-–—:=]|->|→)\s*(.+)$/);
      if (sepMatch) {
        term = sepMatch[1].trim();
        meaningBn = sepMatch[2].trim();
      }
    }

    term = term.replace(/^\d+[.)]\s*/, "").trim();
    const norm = normalizeVocabTerm(term);
    if (!norm || norm.length > 80 || seen.has(norm)) continue;
    seen.add(norm);

    results.push({
      term,
      meaningBn,
      category,
      examTag,
    });
  }

  return results;
}
