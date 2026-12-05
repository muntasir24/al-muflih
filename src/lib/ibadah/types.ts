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
  avoidTransgression: AuditAnswer;
  trustsCovenants: AuditAnswer;
  guardPrayers: AuditAnswer;
  fearfulHearts: AuditAnswer;
}

export type MuminunAuditKey = keyof MuminunAudit;

export type MuminunCustomQuestions = Partial<Record<MuminunAuditKey, string>>;

export const DEFAULT_MUMINUN_QUESTIONS: Record<MuminunAuditKey, string> = {
  khushuSalah: "Did I pray all Salah with Khushu?",
  avoidIdleTalk:
    "Did I avoid idle talk, movies/series, Facebook scrolling & wasted idle time today?",
  monthlySadaqah: "Did I give my monthly Sadaqah / Zakah?",
  guardChastity: "Did I guard my gaze & chastity today (outside & on mobile)?",
  avoidTransgression:
    "Did I avoid masturbation today so I don't become among the transgressors?",
  trustsCovenants: "Did I honor my trusts, promises & study commitments today?",
  guardPrayers: "Did I pray all 5 times today?",
  fearfulHearts:
    "Did I avoid thinking I've done enough ibadah, and instead fear whether Allah will accept it?",
};

export interface DailyItemConfig {
  id: string;
  title: string;
  subtitle: string;
  donePoints: number;
  missPenalty: number;
  optional: boolean;
}

export const DEFAULT_DAILY_ITEMS: DailyItemConfig[] = [
  {
    id: "surah_mulk",
    title: "Surah Al-Mulk",
    subtitle: "Surah 67",
    donePoints: 10,
    missPenalty: 0,
    optional: true,
  },
  {
    id: "surah_muminun",
    title: "Surah Al-Mu'minun",
    subtitle: "Surah 23",
    donePoints: 10,
    missPenalty: 0,
    optional: true,
  },
  {
    id: "baqarah_last_2",
    title: "Al-Baqarah Last 2",
    subtitle: "2:285–286",
    donePoints: 8,
    missPenalty: 0,
    optional: true,
  },
];

export function normalizeDailyItemsConfig(raw: unknown): DailyItemConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_DAILY_ITEMS.map((item) => ({ ...item }));
  }
  const cleaned: DailyItemConfig[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Partial<DailyItemConfig>;
    const id = String(obj.id || "").trim().slice(0, 60);
    const title = String(obj.title || "").trim().slice(0, 80);
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);
    cleaned.push({
      id,
      title,
      subtitle: String(obj.subtitle ?? "").trim().slice(0, 80),
      donePoints:
        typeof obj.donePoints === "number" && Number.isFinite(obj.donePoints)
          ? Math.max(0, Math.min(200, Math.round(obj.donePoints)))
          : 10,
      missPenalty:
        typeof obj.missPenalty === "number" && Number.isFinite(obj.missPenalty)
          ? Math.max(0, Math.min(200, Math.round(obj.missPenalty)))
          : 0,
      optional: typeof obj.optional === "boolean" ? obj.optional : true,
    });
  }
  return cleaned.length > 0
    ? cleaned
    : DEFAULT_DAILY_ITEMS.map((item) => ({ ...item }));
}

export type IbadahRuleKey =
  | "fajr"
  | "dhuhr"
  | "asr"
  | "maghrib"
  | "isha"
  | "khushuSalah"
  | "avoidIdleTalk"
  | "monthlySadaqah"
  | "guardChastity"
  | "avoidTransgression"
  | "trustsCovenants"
  | "guardPrayers"
  | "fearfulHearts"
  | "tahajjud";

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
  khushuSalah: { donePoints: 10, missPenalty: 10, optional: false },
  avoidIdleTalk: { donePoints: 10, missPenalty: 10, optional: false },
  monthlySadaqah: { donePoints: 15, missPenalty: 10, optional: false },
  guardChastity: { donePoints: 15, missPenalty: 20, optional: false },
  avoidTransgression: { donePoints: 15, missPenalty: 25, optional: false },
  trustsCovenants: { donePoints: 10, missPenalty: 10, optional: false },
  guardPrayers: { donePoints: 10, missPenalty: 10, optional: false },
  fearfulHearts: { donePoints: 10, missPenalty: 10, optional: false },
  tahajjud: { donePoints: 20, missPenalty: 0, optional: true },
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
  khushuSalah: { label: "Ayah 23:2 — Khushu in Salah", group: "Surah Al-Mu'minun" },
  avoidIdleTalk: { label: "Ayah 23:3 — Avoid Idle Talk & Scrolling", group: "Surah Al-Mu'minun" },
  monthlySadaqah: { label: "Ayah 23:4 — Monthly Sadaqah / Zakah", group: "Surah Al-Mu'minun" },
  guardChastity: { label: "Ayah 23:5–6 — Guard Gaze & Chastity", group: "Surah Al-Mu'minun" },
  avoidTransgression: { label: "Ayah 23:7 — Avoid Transgression", group: "Surah Al-Mu'minun" },
  trustsCovenants: { label: "Ayah 23:8 — Trusts & Covenants", group: "Surah Al-Mu'minun" },
  guardPrayers: { label: "Ayah 23:9 — Guard All 5 Wakt Salah", group: "Surah Al-Mu'minun" },
  fearfulHearts: { label: "Ayah 23:60 — Humility & Fear of Acceptance", group: "Surah Al-Mu'minun" },
  tahajjud: { label: "Tahajjud (Last Third)", group: "Optional / Bonus" },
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
  dailyItemsCompleted: Record<string, boolean>;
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
  dailyItemsCompleted?: Record<string, boolean>;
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
  dailyItemsConfig: DailyItemConfig[];
  ramadanMode: boolean;
}

export interface QuranPlaylistVideoDTO {
  id: string;
  playlistId: string;
  youtubeVideoId: string;
  title: string;
  durationText: string | null;
  position: number;
  isCompleted: boolean;
  completedAt: string | null;
}

export interface QuranPlaylistDTO {
  id: string;
  youtubePlaylistId: string;
  playlistUrl: string;
  title: string;
  channelTitle: string | null;
  sortOrder: number;
  videos: QuranPlaylistVideoDTO[];
  completedCount: number;
  totalCount: number;
  percent: number;
}

export const DEFAULT_MUMINUN_AUDIT: MuminunAudit = {
  khushuSalah: null,
  avoidIdleTalk: null,
  monthlySadaqah: null,
  guardChastity: null,
  avoidTransgression: null,
  trustsCovenants: null,
  guardPrayers: null,
  fearfulHearts: null,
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
    avoidTransgression: norm(obj.avoidTransgression),
    trustsCovenants: norm(obj.trustsCovenants),
    guardPrayers: norm(obj.guardPrayers),
    fearfulHearts: norm(obj.fearfulHearts),
  };
}

export function normalizeDailyItemsCompleted(
  raw: unknown,
  legacy?: { surahMulk?: boolean; surahMuminun?: boolean; baqarahLast2?: boolean }
): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === "boolean") out[k] = v;
    }
  }
  if (legacy?.surahMulk && out.surah_mulk === undefined) out.surah_mulk = true;
  if (legacy?.surahMuminun && out.surah_muminun === undefined)
    out.surah_muminun = true;
  if (legacy?.baqarahLast2 && out.baqarah_last_2 === undefined)
    out.baqarah_last_2 = true;
  return out;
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
    dailyItemsCompleted: {},
    muminunAudit: { ...DEFAULT_MUMINUN_AUDIT },
    fastingType: "none",
    jumuahChecklist: null,
    bedtime: null,
    wakeupTime: null,
    zeroDayTag: null,
  };
}
