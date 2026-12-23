import { relations } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uuid,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ============================================================================
// 0. BETTER AUTH CORE TABLES (STORED IN NEON POSTGRESQL 18)
// ============================================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

// ============================================================================
// ENUMS (PURE IBADAH)
// ============================================================================

export const prayerStatusEnum = pgEnum("prayer_status", [
  "none",
  "masjid",
  "on_time",
  "qada",
  "missed",
]);

export const dayModeEnum = pgEnum("day_mode", [
  "normal",
  "low_energy",
  "travel",
  "ramadan",
]);

export const fastingTypeEnum = pgEnum("fasting_type", [
  "none",
  "ramadan",
  "mon_thu",
  "ayyam_al_beed",
  "nafl",
]);

export const heatmapTierEnum = pgEnum("heatmap_tier", [
  "none",
  "base",
  "bonus",
]);

// ============================================================================
// 1. USER SETTINGS & IBADAH PREFERENCES
// ============================================================================

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull().default("Al-Muflih"),
  timezone: text("timezone").notNull().default("Asia/Dhaka"),
  city: text("city").notNull().default("Dhaka"),
  country: text("country").notNull().default("Bangladesh"),
  madhab: text("madhab").notNull().default("hanafi"),
  calculationMethod: integer("calculation_method").notNull().default(1),
  dayCutoffHour: integer("day_cutoff_hour").notNull().default(4),
  lastSadaqahDate: text("last_sadaqah_date"),
  muminunQuestions: jsonb("muminun_questions").$type<{
    khushuSalah?: string;
    avoidIdleTalk?: string;
    monthlySadaqah?: string;
    guardChastity?: string;
    avoidTransgression?: string;
    trustsCovenants?: string;
    guardPrayers?: string;
    fearfulHearts?: string;
  }>(),
  ibadahScoringRules: jsonb("ibadah_scoring_rules").$type<
    Record<string, { donePoints: number; missPenalty: number; optional: boolean }>
  >(),
  dailyItemsConfig: jsonb("daily_items_config").$type<
    Array<{
      id: string;
      title: string;
      subtitle: string;
      donePoints: number;
      missPenalty: number;
      optional: boolean;
    }>
  >(),
  ramadanMode: boolean("ramadan_mode").notNull().default(false),
  uiLanguage: text("ui_language").notNull().default("en"),
  telegramChatId: text("telegram_chat_id"),
  telegramLinkToken: text("telegram_link_token"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 2. DAILY IBADAH, HEATMAP LEDGER & QURAN PLAYLISTS
// ============================================================================

export const dailyIbadahLogs = pgTable(
  "daily_ibadah_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    hijriDate: text("hijri_date"),
    dayMode: dayModeEnum("day_mode").notNull().default("normal"),

    fajr: prayerStatusEnum("fajr").notNull().default("none"),
    dhuhr: prayerStatusEnum("dhuhr").notNull().default("none"),
    asr: prayerStatusEnum("asr").notNull().default("none"),
    maghrib: prayerStatusEnum("maghrib").notNull().default("none"),
    isha: prayerStatusEnum("isha").notNull().default("none"),

    tahajjudDone: boolean("tahajjud_done").notNull().default(false),

    surahMulk: boolean("surah_mulk").notNull().default(false),
    surahMuminun: boolean("surah_muminun").notNull().default(false),
    baqarahLast2: boolean("baqarah_last_2").notNull().default(false),
    dailyItemsCompleted: jsonb("daily_items_completed")
      .$type<Record<string, boolean>>()
      .default({})
      .notNull(),
    muminunAudit: jsonb("muminun_audit")
      .$type<{
        khushuSalah: "yes" | "no" | null;
        avoidIdleTalk: "yes" | "no" | null;
        monthlySadaqah: "yes" | "no" | null;
        guardChastity: "yes" | "no" | null;
        avoidTransgression: "yes" | "no" | null;
        trustsCovenants: "yes" | "no" | null;
        guardPrayers: "yes" | "no" | null;
        fearfulHearts: "yes" | "no" | null;
      }>()
      .default({
        khushuSalah: null,
        avoidIdleTalk: null,
        monthlySadaqah: null,
        guardChastity: null,
        avoidTransgression: null,
        trustsCovenants: null,
        guardPrayers: null,
        fearfulHearts: null,
      })
      .notNull(),

    fastingType: fastingTypeEnum("fasting_type").notNull().default("none"),
    jumuahChecklist: jsonb("jumuah_checklist").$type<{
      ghusl?: boolean;
      surahKahf?: boolean;
      earlyMasjid?: boolean;
      extraDurood?: boolean;
    }>(),
    bedtime: text("bedtime"),
    wakeupTime: text("wakeup_time"),
    zeroDayTag: text("zero_day_tag"),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("daily_ibadah_user_date_uidx").on(table.userId, table.logDate),
    index("daily_ibadah_user_idx").on(table.userId),
  ]
);

export const dailyActivityScores = pgTable(
  "daily_activity_scores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    ibadahPoints: integer("ibadah_points").notNull().default(0),
    bonusPoints: integer("bonus_points").notNull().default(0),
    totalPoints: integer("total_points").notNull().default(0),
    tierAchieved: heatmapTierEnum("tier_achieved").notNull().default("none"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("activity_scores_user_date_uidx").on(table.userId, table.logDate),
  ]
);

export const quranPlaylists = pgTable(
  "quran_playlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    youtubePlaylistId: text("youtube_playlist_id").notNull(),
    playlistUrl: text("playlist_url").notNull(),
    title: text("title").notNull(),
    channelTitle: text("channel_title"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("quran_playlists_user_yt_uidx").on(
      table.userId,
      table.youtubePlaylistId
    ),
    index("quran_playlists_user_idx").on(table.userId),
  ]
);

export const quranPlaylistVideos = pgTable(
  "quran_playlist_videos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    playlistId: uuid("playlist_id")
      .notNull()
      .references(() => quranPlaylists.id, { onDelete: "cascade" }),
    youtubeVideoId: text("youtube_video_id").notNull(),
    title: text("title").notNull(),
    durationText: text("duration_text"),
    position: integer("position").notNull().default(0),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("quran_playlist_videos_pl_vid_uidx").on(
      table.playlistId,
      table.youtubeVideoId
    ),
    index("quran_playlist_videos_user_pl_idx").on(table.userId, table.playlistId),
  ]
);
