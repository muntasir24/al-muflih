import {
  DEFAULT_IBADAH_SCORING_RULES,
  IBADAH_RULE_LABELS,
  type ActivityScoreDTO,
  type HeatmapTier,
  type IbadahLogDTO,
  type IbadahRuleKey,
  type IbadahScoringRules,
  type MuminunAudit,
  type MuminunHistoryPoint,
  type PrayerKey,
  type PrayerStatus,
} from "./types";

export const PRAYER_KEYS: PrayerKey[] = [
  "fajr",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

export const MUMINUN_TOTAL = 6;

export function isPrayerCompleted(status: PrayerStatus): boolean {
  return status === "masjid" || status === "on_time" || status === "qada";
}

export function getSadaqahWindowInfo(
  lastSadaqahDate: string | null | undefined,
  targetDate: string
): { active: boolean; daysRemaining: number } {
  if (!lastSadaqahDate) return { active: false, daysRemaining: 0 };
  const startMs = Date.parse(`${lastSadaqahDate}T00:00:00Z`);
  const targetMs = Date.parse(`${targetDate}T00:00:00Z`);
  if (Number.isNaN(startMs) || Number.isNaN(targetMs)) {
    return { active: false, daysRemaining: 0 };
  }
  const diffDays = Math.floor((targetMs - startMs) / 86400000);
  if (diffDays >= 0 && diffDays < 30) {
    return { active: true, daysRemaining: 30 - diffDays };
  }
  return { active: false, daysRemaining: 0 };
}

export function computeMuminunStats(
  audit: MuminunAudit,
  sadaqahWindowActive = false
): { yesCount: number; noCount: number; answeredCount: number } {
  const effectiveMonthly =
    audit.monthlySadaqah === "yes" ||
    (audit.monthlySadaqah !== "no" && sadaqahWindowActive)
      ? "yes"
      : audit.monthlySadaqah;

  const values = [
    audit.khushuSalah,
    audit.avoidIdleTalk,
    effectiveMonthly,
    audit.guardChastity,
    audit.trustsCovenants,
    audit.guardPrayers,
  ];

  let yesCount = 0;
  let noCount = 0;
  for (const v of values) {
    if (v === "yes") yesCount += 1;
    else if (v === "no") noCount += 1;
  }
  return { yesCount, noCount, answeredCount: yesCount + noCount };
}

export interface PointBreakdownItem {
  key: IbadahRuleKey;
  label: string;
  group: string;
  status: "done" | "missed" | "optional_skip" | "pending";
  points: number;
  optional: boolean;
}

export interface IbadahScoreBreakdown {
  ibadahPoints: number;
  bonusPoints: number;
  penaltyPoints: number;
  netPoints: number;
  tierAchieved: HeatmapTier;
  fardCompletedCount: number;
  allFiveDone: boolean;
  surahCount: number;
  muminunYesCount: number;
  muminunNoCount: number;
  baseMet: boolean;
  bonusMet: boolean;
  items: PointBreakdownItem[];
}

/**
 * Evaluates a daily log against the user's custom Ibadah scoring rules:
 * - Done -> +donePoints
 * - Not done & optional === true -> 0 pts
 * - Not done & optional === false (mandatory) -> -missPenalty (only applied once the user interacts/fails or day passed)
 */
export function computeIbadahScore(
  log: IbadahLogDTO,
  hasQuranToday = false,
  sadaqahWindowActive = false,
  rules: IbadahScoringRules = DEFAULT_IBADAH_SCORING_RULES,
  isPastDay = false
): IbadahScoreBreakdown {
  const items: PointBreakdownItem[] = [];
  let positiveBase = 0;
  let bonusPoints = 0;
  let penaltyPoints = 0;
  let fardCompletedCount = 0;

  const evaluate = (
    key: IbadahRuleKey,
    state: "done" | "missed" | "pending"
  ) => {
    const rule = rules[key] ?? DEFAULT_IBADAH_SCORING_RULES[key];
    const meta = IBADAH_RULE_LABELS[key];

    if (state === "done") {
      if (rule.optional) {
        bonusPoints += rule.donePoints;
      } else {
        positiveBase += rule.donePoints;
      }
      items.push({
        key,
        label: meta.label,
        group: meta.group,
        status: "done",
        points: rule.donePoints,
        optional: rule.optional,
      });
      return;
    }

    if (rule.optional) {
      items.push({
        key,
        label: meta.label,
        group: meta.group,
        status: "optional_skip",
        points: 0,
        optional: true,
      });
      return;
    }

    // Mandatory item not done
    if (state === "missed" || isPastDay) {
      penaltyPoints += rule.missPenalty;
      items.push({
        key,
        label: meta.label,
        group: meta.group,
        status: "missed",
        points: -rule.missPenalty,
        optional: false,
      });
    } else {
      items.push({
        key,
        label: meta.label,
        group: meta.group,
        status: "pending",
        points: 0,
        optional: false,
      });
    }
  };

  // 1. 5 Wakt Salah (5 separate configurable items)
  for (const pk of PRAYER_KEYS) {
    const st = log[pk];
    if (isPrayerCompleted(st)) {
      fardCompletedCount += 1;
      evaluate(pk, "done");
    } else if (st === "missed" || log.muminunAudit.khushuSalah === "no") {
      evaluate(pk, "missed");
    } else {
      evaluate(pk, "pending");
    }
  }

  // 2. Surah Al-Mu'minun qualities (non-Salah)
  const audit = log.muminunAudit;
  const effSadaqah =
    audit.monthlySadaqah === "yes" ||
    (audit.monthlySadaqah !== "no" && sadaqahWindowActive)
      ? "yes"
      : audit.monthlySadaqah;

  const evalAudit = (key: IbadahRuleKey, ans: "yes" | "no" | null) => {
    if (ans === "yes") evaluate(key, "done");
    else if (ans === "no") evaluate(key, "missed");
    else evaluate(key, "pending");
  };

  evalAudit("avoidIdleTalk", audit.avoidIdleTalk);
  evalAudit("monthlySadaqah", effSadaqah);
  evalAudit("guardChastity", audit.guardChastity);
  evalAudit("trustsCovenants", audit.trustsCovenants);
  evalAudit("guardPrayers", audit.guardPrayers);

  // 3. Optional / Bonus Ibadah (Tahajjud default optional = true -> 0 if not done, +pts if done!)
  evaluate("tahajjud", log.tahajjudDone ? "done" : isPastDay ? "missed" : "pending");
  evaluate("surahMulk", log.surahMulk ? "done" : isPastDay ? "missed" : "pending");
  evaluate("surahMuminun", log.surahMuminun ? "done" : isPastDay ? "missed" : "pending");
  evaluate("baqarahLast2", log.baqarahLast2 ? "done" : isPastDay ? "missed" : "pending");
  evaluate("quranReading", hasQuranToday ? "done" : isPastDay ? "missed" : "pending");

  if (log.fastingType && log.fastingType !== "none") {
    bonusPoints += 15;
  }

  const surahCount =
    (log.surahMulk ? 1 : 0) +
    (log.surahMuminun ? 1 : 0) +
    (log.baqarahLast2 ? 1 : 0);

  const mStats = computeMuminunStats(audit, sadaqahWindowActive);
  const netPoints = positiveBase + bonusPoints - penaltyPoints;
  const ibadahPoints = Math.max(0, positiveBase - penaltyPoints);

  const allFiveDone = fardCompletedCount === 5;
  const hasAnySpiritualAnchor = surahCount > 0 || mStats.yesCount >= 2;

  const baseMet =
    log.dayMode === "low_energy"
      ? fardCompletedCount >= 5 || (fardCompletedCount >= 3 && hasAnySpiritualAnchor)
      : allFiveDone || mStats.yesCount >= 5;

  const bonusMet = baseMet && bonusPoints >= 15;

  const tierAchieved: HeatmapTier = bonusMet
    ? "bonus"
    : baseMet
    ? "base"
    : "none";

  return {
    ibadahPoints,
    bonusPoints,
    penaltyPoints,
    netPoints,
    tierAchieved,
    fardCompletedCount,
    allFiveDone,
    surahCount,
    muminunYesCount: mStats.yesCount,
    muminunNoCount: mStats.noCount,
    baseMet,
    bonusMet,
    items,
  };
}

export function getHeatmapLevel(score?: ActivityScoreDTO | null): 0 | 1 | 2 | 3 | 4 {
  if (!score) return 0;
  const pts = score.ibadahPoints + score.bonusPoints;
  if (pts <= 0 && score.tierAchieved === "none") return 0;
  if (score.tierAchieved === "bonus" && pts >= 110) return 4;
  if (score.tierAchieved === "bonus" || pts >= 85) return 3;
  if (score.tierAchieved === "base" || pts >= 50) return 2;
  return 1;
}

export function getMuminunHeatmapLevel(yesCount: number): 0 | 1 | 2 | 3 | 4 {
  if (yesCount <= 0) return 0;
  if (yesCount === 1 || yesCount === 2) return 1;
  if (yesCount === 3 || yesCount === 4) return 2;
  if (yesCount === 5) return 3;
  return 4;
}

export interface ForgivingStreakResult {
  currentStreak: number;
  bestStreak: number;
  graceUsedRecently: boolean;
  todayActive: boolean;
  totalActiveDays: number;
}

function addDaysUtc(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function computeStreakFromActiveSet(
  activeDates: Set<string>,
  todayLogical: string
): ForgivingStreakResult {
  const todayActive = activeDates.has(todayLogical);

  let currentStreak = 0;
  let graceUsedRecently = false;
  let consecutiveMisses = 0;

  let cursor = todayLogical;
  if (!todayActive) {
    cursor = addDaysUtc(todayLogical, -1);
  }

  for (let i = 0; i < 365; i++) {
    if (activeDates.has(cursor)) {
      currentStreak += 1;
      consecutiveMisses = 0;
    } else {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) break;
      const prevDay = addDaysUtc(cursor, -1);
      if (activeDates.has(prevDay)) {
        graceUsedRecently = true;
      } else {
        break;
      }
    }
    cursor = addDaysUtc(cursor, -1);
  }

  const sorted = Array.from(activeDates).sort();
  let bestStreak = currentStreak;
  let run = 0;
  let prev: string | null = null;
  for (const dateStr of sorted) {
    if (!prev) {
      run = 1;
    } else {
      const diffMs =
        Date.parse(`${dateStr}T00:00:00Z`) - Date.parse(`${prev}T00:00:00Z`);
      const diffDays = Math.round(diffMs / 86400000);
      run = diffDays === 1 || diffDays === 2 ? run + 1 : 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = dateStr;
  }

  return {
    currentStreak,
    bestStreak,
    graceUsedRecently,
    todayActive,
    totalActiveDays: activeDates.size,
  };
}

export function computeForgivingStreak(
  scores: ActivityScoreDTO[],
  todayLogical: string
): ForgivingStreakResult {
  const activeDates = new Set<string>();
  for (const s of scores) {
    if (
      s.tierAchieved === "base" ||
      s.tierAchieved === "bonus" ||
      s.ibadahPoints >= 50
    ) {
      activeDates.add(s.logDate);
    }
  }
  return computeStreakFromActiveSet(activeDates, todayLogical);
}

export function computeMuminunStreak(
  history: MuminunHistoryPoint[],
  todayLogical: string
): ForgivingStreakResult {
  const activeDates = new Set<string>();
  for (const h of history) {
    if (h.yesCount >= 4) {
      activeDates.add(h.logDate);
    }
  }
  return computeStreakFromActiveSet(activeDates, todayLogical);
}

export interface CodeforcesRatingPoint {
  logDate: string;
  rating: number;
  delta: number;
  netPoints: number;
  positivePoints: number;
  penaltyPoints: number;
  muminunYes: number;
  muminunNo: number;
  participated: boolean;
  items: PointBreakdownItem[];
}

export interface CodeforcesRankInfo {
  title: string;
  color: string;
  bgTint: string;
}

export function getCodeforcesRank(rating: number): CodeforcesRankInfo {
  if (rating >= 2400) {
    return { title: "Al-Firdaws Grandmaster", color: "#DC2626", bgTint: "#FEF2F2" };
  }
  if (rating >= 2100) {
    return { title: "Al-Muflih Master", color: "#EA580C", bgTint: "#FFF7ED" };
  }
  if (rating >= 1900) {
    return { title: "Candidate Master", color: "#9333EA", bgTint: "#FAF5FF" };
  }
  if (rating >= 1600) {
    return { title: "Steadfast Expert", color: "#2563EB", bgTint: "#EFF6FF" };
  }
  if (rating >= 1400) {
    return { title: "Dedicated Specialist", color: "#0D9488", bgTint: "#F0FDFA" };
  }
  if (rating >= 1200) {
    return { title: "Consistent Pupil", color: "#16A34A", bgTint: "#ECFDF3" };
  }
  return { title: "newbie", color: "#52525B", bgTint: "#F4F4F5" };
}

/**
 * Real Codeforces-style 30-day rating trajectory starting at 600,
 * driven directly by the user's custom Ibadah scoring rules & per-day logs!
 */
export function computeCodeforcesRatingHistory(
  logsByDate: Record<string, IbadahLogDTO>,
  quranDates: Set<string>,
  lastSadaqahDate: string | null,
  rules: IbadahScoringRules,
  todayLogical: string,
  days = 30
): CodeforcesRatingPoint[] {
  const result: CodeforcesRatingPoint[] = [];
  let rating = 600;
  let started = false;

  for (let i = days - 1; i >= 0; i--) {
    const d = addDaysUtc(todayLogical, -i);
    const dayLog = logsByDate[d];
    const hasQuran = quranDates.has(d);
    const sActive = getSadaqahWindowInfo(lastSadaqahDate, d).active;
    const isPastDay = d < todayLogical;

    const participated = Boolean(
      dayLog &&
        (PRAYER_KEYS.some((pk) => dayLog[pk] !== "none") ||
          dayLog.tahajjudDone ||
          dayLog.surahMulk ||
          dayLog.surahMuminun ||
          dayLog.baqarahLast2 ||
          hasQuran ||
          Object.values(dayLog.muminunAudit).some((v) => v !== null))
    );

    if (participated) {
      started = true;
    }

    let delta = 0;
    let netPoints = 0;
    let positivePoints = 0;
    let penaltyPoints = 0;
    let muminunYes = 0;
    let muminunNo = 0;
    let items: PointBreakdownItem[] = [];

    if (dayLog) {
      const bd = computeIbadahScore(dayLog, hasQuran, sActive, rules, isPastDay);
      netPoints = bd.netPoints;
      positivePoints = bd.ibadahPoints + bd.bonusPoints + bd.penaltyPoints;
      penaltyPoints = bd.penaltyPoints;
      muminunYes = bd.muminunYesCount;
      muminunNo = bd.muminunNoCount;
      items = bd.items;
    }

    if (started) {
      if (!participated) {
        if (isPastDay) {
          // Missed round: sum mandatory penalties (capped like a CF drop)
          let missedPenalty = 0;
          for (const key of Object.keys(rules) as IbadahRuleKey[]) {
            if (!rules[key].optional) {
              missedPenalty += rules[key].missPenalty;
            }
          }
          delta = -Math.min(75, Math.max(18, Math.round(missedPenalty * 0.45)));
          penaltyPoints = missedPenalty;
          netPoints = -missedPenalty;
        }
      } else {
        // Real Codeforces Elo feel driven directly by netPoints from custom rules:
        // Positive netPoints -> climb; Negative netPoints -> drop!
        const scale = rating < 1200 ? 0.72 : rating < 1600 ? 0.55 : 0.4;
        delta = Math.max(-95, Math.min(115, Math.round(netPoints * scale)));
      }
      rating = Math.max(300, rating + delta);
    }

    result.push({
      logDate: d,
      rating,
      delta,
      netPoints,
      positivePoints,
      penaltyPoints,
      muminunYes,
      muminunNo,
      participated,
      items,
    });
  }

  return result;
}
