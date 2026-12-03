export type PrayerKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

export type PrayerStatus = "none" | "masjid" | "on_time" | "qada" | "missed";

export type DayMode = "normal" | "low_energy" | "travel" | "ramadan";

export type FastingType = "none" | "ramadan" | "mon_thu" | "ayyam_al_beed" | "nafl";

export type HeatmapTier = "none" | "base" | "bonus";

export type AuditAnswer = "yes" | "no" | null;

export interface MuminunAudit {
  khushuSalah: AuditAnswer;
  avoidIdleTalk: AuditAnswer;
  monthlySadaqah: AuditAnswer;
  guardChastity: AuditAnswer;
  trustsCovenants: AuditAnswer;
  guardPrayers: AuditAnswer;
}

export type MuminunAuditKey = keyof MuminunAudit;

export type MuminunCustomQuestions = Partial<Record<MuminunAuditKey, string>>;

export const DEFAULT_MUMINUN_QUESTIONS: Record<MuminunAuditKey, string> = {
  khushuSalah: "Did I pray 5 times today with Khushu & Khudu?",
  avoidIdleTalk: "Did I avoid idle talk & useless scrolling today?",
  monthlySadaqah: "Did I give my monthly Sadaqah / Zakah?",
  guardChastity: "Did I guard my gaze & chastity today (outside & on mobile)?",
  trustsCovenants: "Did I honor my trusts, promises & study commitments today?",
  guardPrayers: "Will I maintain Khushu & guard all 5 Wakt Salah on time?",
};

export type IbadahRuleKey =
  | "fajr"
  | "dhuhr"
  | "asr"
  | "maghrib"
  | "isha"
  | "avoidIdleTalk"
  | "monthlySadaqah"
  | "guardChastity"
  | "trustsCovenants"
  | "guardPrayers"
  | "tahajjud"
  | "surahMulk"
  | "surahMuminun"
  | "baqarahLast2"
  | "quranReading";

export interface IbadahScoringRule {
  donePoints: number;
  missPenalty: number;
  optional: boolean;
}

export type IbadahScoringRules = Record<IbadahRuleKey, IbadahScoringRule>;

export const DEFAULT_IBADAH_SCORING_RULES: IbadahScoringRules = {
  fajr: { donePoints: 15, missPenalty: 20, optional: false },
  dhuhr: { donePoints: 15, missPenalty: 15, optional: false },
  asr: { donePoints: 15, missPenalty: 15, optional: false },
  maghrib: { donePoints: 15, missPenalty: 15, optional: false },
  isha: { donePoints: 15, missPenalty: 15, optional: false },
  avoidIdleTalk: { donePoints: 10, missPenalty: 10, optional: false },
  monthlySadaqah: { donePoints: 15, missPenalty: 10, optional: false },
  guardChastity: { donePoints: 15, missPenalty: 20, optional: false },
  trustsCovenants: { donePoints: 10, missPenalty: 10, optional: false },
  guardPrayers: { donePoints: 10, missPenalty: 10, optional: false },
  tahajjud: { donePoints: 20, missPenalty: 0, optional: true },
  surahMulk: { donePoints: 10, missPenalty: 0, optional: true },
  surahMuminun: { donePoints: 10, missPenalty: 0, optional: true },
  baqarahLast2: { donePoints: 8, missPenalty: 0, optional: true },
  quranReading: { donePoints: 15, missPenalty: 0, optional: true },
};

export const IBADAH_RULE_LABELS: Record<
  IbadahRuleKey,
  { label: string; group: "5 Wakt Salah" | "Surah Al-Mu'minun" | "Optional / Bonus" }
> = {
  fajr: { label: "Fajr Salah", group: "5 Wakt Salah" },
  dhuhr: { label: "Dhuhr Salah", group: "5 Wakt Salah" },
  asr: { label: "Asr Salah", group: "5 Wakt Salah" },
  maghrib: { label: "Maghrib Salah", group: "5 Wakt Salah" },
  isha: { label: "Isha Salah", group: "5 Wakt Salah" },
  avoidIdleTalk: { label: "Ayah 23:3 — Avoid Idle Talk", group: "Surah Al-Mu'minun" },
  monthlySadaqah: { label: "Ayah 23:4 — Monthly Sadaqah / Zakah", group: "Surah Al-Mu'minun" },
  guardChastity: { label: "Ayah 23:5–7 — Guard Gaze & Chastity", group: "Surah Al-Mu'minun" },
  trustsCovenants: { label: "Ayah 23:8 — Trusts & Covenants", group: "Surah Al-Mu'minun" },
  guardPrayers: { label: "Ayah 23:9 — Guard 5 Wakt Khushu", group: "Surah Al-Mu'minun" },
  tahajjud: { label: "Tahajjud (Last Third)", group: "Optional / Bonus" },
  surahMulk: { label: "Surah Al-Mulk (67)", group: "Optional / Bonus" },
  surahMuminun: { label: "Surah Al-Mu'minun (23)", group: "Optional / Bonus" },
  baqarahLast2: { label: "Al-Baqarah Last 2 Ayahs", group: "Optional / Bonus" },
  quranReading: { label: "Daily Quran Reading & Reflection", group: "Optional / Bonus" },
};

export function normalizeScoringRules(raw: unknown): IbadahScoringRules {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    Partial<IbadahScoringRule> | undefined
  >;
  const out = { ...DEFAULT_IBADAH_SCORING_RULES };
  for (const key of Object.keys(DEFAULT_IBADAH_SCORING_RULES) as IbadahRuleKey[]) {
    const def = DEFAULT_IBADAH_SCORING_RULES[key];
    const r = obj[key];
    if (r && typeof r === "object") {
      out[key] = {
        donePoints:
          typeof r.donePoints === "number" && Number.isFinite(r.donePoints)
            ? Math.max(0, Math.min(200, Math.round(r.donePoints)))
            : def.donePoints,
        missPenalty:
          typeof r.missPenalty === "number" && Number.isFinite(r.missPenalty)
            ? Math.max(0, Math.min(200, Math.round(r.missPenalty)))
            : def.missPenalty,
        optional: typeof r.optional === "boolean" ? r.optional : def.optional,
      };
    }
  }
  return out;
}

export interface JumuahChecklist {
  ghusl?: boolean;
  surahKahf?: boolean;
  earlyMasjid?: boolean;
  extraDurood?: boolean;
}

export interface IbadahLogDTO {
  logDate: string;
  hijriDate: string | null;
  dayMode: DayMode;
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
  tahajjudDone: boolean;
  surahMulk: boolean;
  surahMuminun: boolean;
  baqarahLast2: boolean;
  muminunAudit: MuminunAudit;
  fastingType: FastingType;
  jumuahChecklist: JumuahChecklist | null;
  bedtime: string | null;
  wakeupTime: string | null;
  zeroDayTag: string | null;
}

export interface IbadahPatchPayload {
  logDate: string;
  hijriDate?: string | null;
  dayMode?: DayMode;
  fajr?: PrayerStatus;
  dhuhr?: PrayerStatus;
  asr?: PrayerStatus;
  maghrib?: PrayerStatus;
  isha?: PrayerStatus;
  markAllFiveStatus?: Exclude<PrayerStatus, "none">;
  tahajjudDone?: boolean;
  surahMulk?: boolean;
  surahMuminun?: boolean;
  baqarahLast2?: boolean;
  muminunAudit?: Partial<MuminunAudit>;
  fastingType?: FastingType;
  jumuahChecklist?: Partial<JumuahChecklist>;
  bedtime?: string | null;
  wakeupTime?: string | null;
  zeroDayTag?: string | null;
}

export interface ActivityScoreDTO {
  logDate: string;
  ibadahPoints: number;
  studyPoints: number;
  bonusPoints: number;
  totalPoints: number;
  tierAchieved: HeatmapTier;
}

export interface MuminunHistoryPoint {
  logDate: string;
  yesCount: number;
  noCount: number;
  answeredCount: number;
}

export interface QuranLogDTO {
  id: string;
  logDate: string;
  surahNumber: number;
  ayahFrom: number;
  ayahTo: number;
  readWithMeaning: boolean;
  reflectionLine: string | null;
  createdAt: string;
}

export interface DuaDTO {
  id: string;
  title: string;
  arabicText: string | null;
  transliteration: string | null;
  meaningBn: string | null;
  meaningEn: string | null;
  category: string;
  isPinned: boolean;
  createdAt: string;
}

export interface AlAdhanDayData {
  gregorianDate: string;
  weekdayEn: string;
  hijriDay: number;
  hijriMonth: number;
  hijriMonthEn: string;
  hijriMonthAr: string;
  hijriYear: string;
  hijriFormatted: string;
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
    Imsak: string;
    Midnight: string;
    Firstthird: string;
    Lastthird: string;
  };
}

export interface IbadahSettingsSnapshot {
  displayName: string;
  timezone: string;
  city: string;
  country: string;
  madhab: string;
  calculationMethod: number;
  dayCutoffHour: number;
  lastSadaqahDate: string | null;
  muminunQuestions: MuminunCustomQuestions | null;
  ibadahScoringRules: IbadahScoringRules;
  quranTranslationBnId: number;
  quranTranslationEnId: number;
  quranBookmarkSurah: number;
  quranBookmarkAyah: number;
  ramadanMode: boolean;
}

export const DEFAULT_MUMINUN_AUDIT: MuminunAudit = {
  khushuSalah: null,
  avoidIdleTalk: null,
  monthlySadaqah: null,
  guardChastity: null,
  trustsCovenants: null,
  guardPrayers: null,
};

export function normalizeMuminunAudit(raw: unknown): MuminunAudit {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const norm = (val: unknown): AuditAnswer => {
    if (val === "yes" || val === true) return "yes";
    if (val === "no") return "no";
    return null;
  };
  return {
    khushuSalah: norm(obj.khushuSalah),
    avoidIdleTalk: norm(obj.avoidIdleTalk),
    monthlySadaqah: norm(obj.monthlySadaqah),
    guardChastity: norm(obj.guardChastity),
    trustsCovenants: norm(obj.trustsCovenants),
    guardPrayers: norm(obj.guardPrayers),
  };
}

export function createEmptyIbadahLog(logDate: string): IbadahLogDTO {
  return {
    logDate,
    hijriDate: null,
    dayMode: "normal",
    fajr: "none",
    dhuhr: "none",
    asr: "none",
    maghrib: "none",
    isha: "none",
    tahajjudDone: false,
    surahMulk: false,
    surahMuminun: false,
    baqarahLast2: false,
    muminunAudit: { ...DEFAULT_MUMINUN_AUDIT },
    fastingType: "none",
    jumuahChecklist: null,
    bedtime: null,
    wakeupTime: null,
    zeroDayTag: null,
  };
}
