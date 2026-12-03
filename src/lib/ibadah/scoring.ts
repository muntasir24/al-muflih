import type {
  ActivityScoreDTO,
  HeatmapTier,
  IbadahLogDTO,
  MuminunAudit,
  MuminunHistoryPoint,
  PrayerKey,
  PrayerStatus,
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

/**
 * Checks whether `targetDate` falls within the 30-day window starting at `lastSadaqahDate`
 * (inclusive: day 0 through day 29).
 */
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

export interface IbadahScoreBreakdown {
  ibadahPoints: number;
  bonusPoints: number;
  tierAchieved: HeatmapTier;
  fardCompletedCount: number;
  allFiveDone: boolean;
  surahCount: number;
  muminunYesCount: number;
  muminunNoCount: number;
  baseMet: boolean;
  bonusMet: boolean;
}

export function computeIbadahScore(
  log: IbadahLogDTO,
  hasQuranToday = false,
  sadaqahWindowActive = false
): IbadahScoreBreakdown {
  let ibadahPoints = 0;
  let bonusPoints = 0;
  let fardCompletedCount = 0;

  for (const key of PRAYER_KEYS) {
    const st = log[key];
    if (st === "masjid") {
      ibadahPoints += 10;
      bonusPoints += 3;
      fardCompletedCount += 1;
    } else if (st === "on_time") {
      ibadahPoints += 10;
      fardCompletedCount += 1;
    } else if (st === "qada") {
      ibadahPoints += 6;
      fardCompletedCount += 1;
    }
  }

  if (log.tahajjudDone) bonusPoints += 15;

  const surahCount =
    (log.surahMulk ? 1 : 0) +
    (log.surahMuminun ? 1 : 0) +
    (log.baqarahLast2 ? 1 : 0);
  if (log.surahMulk) ibadahPoints += 6;
  if (log.surahMuminun) ibadahPoints += 6;
  if (log.baqarahLast2) ibadahPoints += 4;

  const mStats = computeMuminunStats(log.muminunAudit, sadaqahWindowActive);
  ibadahPoints += mStats.yesCount * 6;
  if (mStats.yesCount === MUMINUN_TOTAL) {
    bonusPoints += 12;
  }

  if (log.fastingType && log.fastingType !== "none") {
    bonusPoints += 15;
  }

  if (hasQuranToday) {
    bonusPoints += 10;
  }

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
    tierAchieved,
    fardCompletedCount,
    allFiveDone,
    surahCount,
    muminunYesCount: mStats.yesCount,
    muminunNoCount: mStats.noCount,
    baseMet,
    bonusMet,
  };
}

export function getHeatmapLevel(score?: ActivityScoreDTO | null): 0 | 1 | 2 | 3 | 4 {
  if (!score) return 0;
  const pts = score.ibadahPoints + score.bonusPoints;
  if (pts <= 0 && score.tierAchieved === "none") return 0;
  if (score.tierAchieved === "bonus" && pts >= 95) return 4;
  if (score.tierAchieved === "bonus" || pts >= 75) return 3;
  if (score.tierAchieved === "base" || pts >= 45) return 2;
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
      s.ibadahPoints >= 45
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
  ibadahPts: number;
  muminunYes: number;
  muminunNo: number;
  participated: boolean;
}

export interface CodeforcesRankInfo {
  title: string;
  color: string;
  bgTint: string;
}

/**
 * Authentic Codeforces rating tiers starting from 600 (Newbie -> Grandmaster).
 */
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
  return { title: "Newbie (Seeker)", color: "#52525B", bgTint: "#F4F4F5" };
}

/**
 * Real Codeforces-style daily Elo simulation starting at 600:
 * - Each day acts like a Codeforces round!
 * - Daily performance score maps to a target "performance rating" (400..2600).
 * - Delta = clamp(round((perfRating - currentRating) * K), -90, +110) with K = 0.22 early, tapering smoothly like Codeforces.
 * - Failing a day (NO answers or missed day after starting) drops your rating (-15 to -70).
 * - Strong consistent days climb smoothly from 600 -> Pupil (1200) -> Specialist (1400) -> Expert (1600) -> Master (2100)!
 */
export function computeCodeforcesRatingHistory(
  scoresMap: Record<string, ActivityScoreDTO>,
  muminunMap: Record<string, MuminunHistoryPoint>,
  todayLogical: string,
  days = 30
): CodeforcesRatingPoint[] {
  const result: CodeforcesRatingPoint[] = [];
  let rating = 600;
  let started = false;

  for (let i = days - 1; i >= 0; i--) {
    const d = addDaysUtc(todayLogical, -i);
    const sc = scoresMap[d];
    const mm = muminunMap[d];
    const ibadahPts = sc ? sc.ibadahPoints + sc.bonusPoints : 0;
    const muminunYes = mm?.yesCount ?? 0;
    const muminunNo = mm?.noCount ?? 0;
    const answered = mm?.answeredCount ?? 0;
    const participated = ibadahPts > 0 || answered > 0;

    if (participated) {
      started = true;
    }

    let delta = 0;
    if (started) {
      if (!participated) {
        // Past unlogged day = missed round -> drop rating (never penalize today while in progress)
        if (d !== todayLogical) {
          delta = -Math.min(48, Math.max(18, Math.round((rating - 350) * 0.08)));
        }
      } else {
        // Compute today's performance rating (450 to 2550) from Ibadah pts & Al-Mu'minun YES/NO ratio
        const netQuality = muminunYes * 180 - muminunNo * 130;
        const ptsPerf = ibadahPts * 11;
        const tierBonus =
          sc?.tierAchieved === "bonus"
            ? 240
            : sc?.tierAchieved === "base"
            ? 100
            : -120;
        const perfRating = Math.max(
          350,
          Math.min(2550, 620 + netQuality + ptsPerf + tierBonus)
        );

        // Codeforces-like K-factor: faster early climb from 600, steadier at high rating
        const k = rating < 1200 ? 0.24 : rating < 1600 ? 0.18 : 0.14;
        const rawDelta = Math.round((perfRating - rating) * k);

        // Ensure explicit NO-heavy days produce a visible drop, and strong days produce a visible gain
        if (muminunNo >= 3 && muminunYes <= 2) {
          delta = Math.min(-15, Math.max(-75, rawDelta));
        } else {
          delta = Math.max(-75, Math.min(115, rawDelta));
        }
      }

      rating = Math.max(300, rating + delta);
    }

    result.push({
      logDate: d,
      rating,
      delta,
      ibadahPts,
      muminunYes,
      muminunNo,
      participated,
    });
  }

  return result;
}
