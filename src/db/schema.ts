import { relations } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  text,
  integer,
  doublePrecision,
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

// ============================================================================
// 3. 53RD BCS SCIENTIFIC VOCABULARY, FSRS-6 & FOUR STRANDS TABLES
// ============================================================================

export const bcsVocabTierEnum = pgEnum("bcs_vocab_tier", [
  "active",
  "receptive",
]);

export const bcsReceptiveModeEnum = pgEnum("bcs_receptive_mode", [
  "context",
  "spelling_type",
  "preposition_cloze",
]);

export const bcsCorpusTierEnum = pgEnum("bcs_corpus_tier", [
  "ngsl",
  "awl_nawl",
  "editorial_idiom",
  "bcs_pyq",
]);

export const bcsCardKindEnum = pgEnum("bcs_card_kind", [
  "active_cloze",
  "active_collocation",
  "receptive_context",
  "receptive_type",
]);

export const bcsVocabPresets = pgTable(
  "bcs_vocab_presets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull().default("53rd_BCS_English"),
    fsrsVersion: text("fsrs_version").notNull().default("fsrs-6"),
    weights: jsonb("weights")
      .$type<number[]>()
      .notNull()
      .default([
        0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722,
        0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425,
        0.0912, 0.0658, 0.1542,
      ]),
    desiredRetention: doublePrecision("desired_retention").notNull().default(0.87),
    maximumInterval: integer("maximum_interval").notNull().default(36500),
    learningStepsSecs: jsonb("learning_steps_secs")
      .$type<number[]>()
      .notNull()
      .default([60, 600]),
    relearningStepsSecs: jsonb("relearning_steps_secs")
      .$type<number[]>()
      .notNull()
      .default([600]),
    enableFuzz: boolean("enable_fuzz").notNull().default(true),
    campaignStartDate: text("campaign_start_date")
      .notNull()
      .default("2027-01-01"),
    backlogRecoveryMode: boolean("backlog_recovery_mode")
      .notNull()
      .default(false),
    lastOptimizedAt: timestamp("last_optimized_at", { withTimezone: true }),
    optimizedRevlogCount: integer("optimized_revlog_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("bcs_vocab_presets_user_uidx").on(table.userId)]
);

export const bcsVocabNotes = pgTable(
  "bcs_vocab_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    headword: text("headword").notNull(),
    normalizedHeadword: text("normalized_headword").notNull(),
    tier: bcsVocabTierEnum("tier").notNull().default("active"),
    receptiveMode: bcsReceptiveModeEnum("receptive_mode")
      .notNull()
      .default("context"),
    corpusTier: bcsCorpusTierEnum("corpus_tier").notNull().default("ngsl"),
    partOfSpeech: text("part_of_speech").notNull().default("v."),
    isUncountable: boolean("is_uncountable").notNull().default(false),
    banglaMeaning: text("bangla_meaning").notNull(),
    englishMeaning: text("english_meaning"),
    contextSentence: text("context_sentence").notNull(),
    collocations: jsonb("collocations").$type<string[]>().notNull().default([]),
    collocationPromptBn: text("collocation_prompt_bn"),
    wordFamily: jsonb("word_family")
      .$type<{
        noun?: string;
        verb?: string;
        adj?: string;
        adv?: string;
      }>()
      .notNull()
      .default({}),
    mentalSceneBd: text("mental_scene_bd"),
    khataNote: text("khata_note"),
    anchorSynonym: text("anchor_synonym"),
    anchorAntonym: text("anchor_antonym"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    createdLogDate: text("created_log_date").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_vocab_notes_user_date_idx").on(table.userId, table.createdLogDate),
    index("bcs_vocab_notes_user_headword_idx").on(
      table.userId,
      table.normalizedHeadword
    ),
  ]
);

export const bcsVocabCards = pgTable(
  "bcs_vocab_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    presetId: uuid("preset_id")
      .notNull()
      .references(() => bcsVocabPresets.id, { onDelete: "cascade" }),
    noteId: uuid("note_id")
      .notNull()
      .references(() => bcsVocabNotes.id, { onDelete: "cascade" }),
    cardKind: bcsCardKindEnum("card_kind").notNull(),
    state: integer("state").notNull().default(0),
    step: integer("step"),
    stability: doublePrecision("stability"),
    difficulty: doublePrecision("difficulty"),
    dueAt: timestamp("due_at", { withTimezone: true }).defaultNow().notNull(),
    dueStudyDay: integer("due_study_day"),
    buriedUntilStudyDay: integer("buried_until_study_day"),
    lastReviewAt: timestamp("last_review_at", { withTimezone: true }),
    scheduledDays: integer("scheduled_days").notNull().default(0),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    leeched: boolean("leeched").notNull().default(false),
    needsLeechSurgery: boolean("needs_leech_surgery").notNull().default(false),
    suspended: boolean("suspended").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_vocab_cards_queue_idx").on(
      table.userId,
      table.suspended,
      table.state,
      table.dueStudyDay,
      table.dueAt
    ),
    index("bcs_vocab_cards_note_idx").on(table.userId, table.noteId),
  ]
);

export const bcsVocabRevlogs = pgTable(
  "bcs_vocab_revlogs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => bcsVocabCards.id, { onDelete: "cascade" }),
    noteId: uuid("note_id")
      .notNull()
      .references(() => bcsVocabNotes.id, { onDelete: "cascade" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    logDate: text("log_date").notNull(),
    rating: integer("rating").notNull(),
    stateBefore: integer("state_before").notNull(),
    stepBefore: integer("step_before"),
    dueAtBefore: timestamp("due_at_before", { withTimezone: true }).notNull(),
    dueStudyDayBefore: integer("due_study_day_before"),
    lastReviewAtBefore: timestamp("last_review_at_before", {
      withTimezone: true,
    }),
    scheduledDaysBefore: integer("scheduled_days_before").notNull().default(0),
    repsBefore: integer("reps_before").notNull().default(0),
    lapsesBefore: integer("lapses_before").notNull().default(0),
    leechedBefore: boolean("leeched_before").notNull().default(false),
    needsLeechSurgeryBefore: boolean("needs_leech_surgery_before")
      .notNull()
      .default(false),
    elapsedDays: integer("elapsed_days").notNull().default(0),
    scheduledDays: integer("scheduled_days").notNull().default(0),
    scheduledSecs: integer("scheduled_secs").notNull().default(0),
    stabilityBefore: doublePrecision("stability_before"),
    difficultyBefore: doublePrecision("difficulty_before"),
    stabilityAfter: doublePrecision("stability_after").notNull(),
    difficultyAfter: doublePrecision("difficulty_after").notNull(),
    reviewDurationMs: integer("review_duration_ms"),
  },
  (table) => [
    index("bcs_vocab_revlogs_user_time_idx").on(
      table.userId,
      table.reviewedAt
    ),
    index("bcs_vocab_revlogs_card_time_idx").on(
      table.cardId,
      table.reviewedAt
    ),
  ]
);

export const bcsVocabDailyLogs = pgTable(
  "bcs_vocab_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    neverMissZeroMode: boolean("never_miss_zero_mode").notNull().default(false),
    isWeekendSwap: boolean("is_weekend_swap").notNull().default(false),
    reviewsCompleted: integer("reviews_completed").notNull().default(0),
    newCardsLearned: integer("new_cards_learned").notNull().default(0),
    newNotesAdded: integer("new_notes_added").notNull().default(0),
    srsDurationSecs: integer("srs_duration_secs").notNull().default(0),
    mfiDone: boolean("mfi_done").notNull().default(false),
    mfiMinutes: integer("mfi_minutes").notNull().default(0),
    mfiSource: text("mfi_source"),
    estimatedWordsRead: integer("estimated_words_read").notNull().default(0),
    mfoSentences: jsonb("mfo_sentences")
      .$type<
        Array<{
          noteId?: string;
          headword: string;
          collocationUsed: string;
          draftSentence: string;
          correctedSentence?: string;
          l1AuditPassed: boolean;
        }>
      >()
      .notNull()
      .default([]),
    shadowingDone: boolean("shadowing_done").notNull().default(false),
    monologue321Done: boolean("monologue_321_done").notNull().default(false),
    monologueTopic: text("monologue_topic"),
    spottedSlipsNote: text("spotted_slips_note"),
    weekendWrittenDrillDone: boolean("weekend_written_drill_done")
      .notNull()
      .default(false),
    weekendDrillType: text("weekend_drill_type"),
    weekendDrillText: text("weekend_drill_text"),
    weekendVivaDone: boolean("weekend_viva_done").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_vocab_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);


// ============================================================================
// 4. 53RD BCS 2-HOUR NEWSPAPER, TRANSLATION, WRITING & SPEAKING TABLES
//    (Zero digital GK FSRS — physical 10-Tab Binder Khata pointer only)
// ============================================================================

export const bcsNewspaperDailyLogs = pgTable(
  "bcs_newspaper_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    sessionMode: text("session_mode").notNull().default("weekday_4x30"),

    // Block 1 (Min 0-30): Meaning-Focused Input (Triage + 1 English + 1 Bangla)
    pdfName: text("pdf_name"),
    englishTitle: text("english_title"),
    englishSource: text("english_source"),
    englishPage: text("english_page"),
    englishThemeTab: integer("english_theme_tab"),
    englishWordCount: integer("english_word_count"),
    pass1ReadSecs: integer("pass1_read_secs"),
    readingWpm: integer("reading_wpm"),
    pass1Done: boolean("pass1_done").notNull().default(false),
    pass2Done: boolean("pass2_done").notNull().default(false),
    pass3Done: boolean("pass3_done").notNull().default(false),
    banglaTitle: text("bangla_title"),
    banglaSource: text("bangla_source"),
    banglaPage: text("bangla_page"),
    banglaThemeTab: integer("bangla_theme_tab"),
    banglaReadDone: boolean("bangla_read_done").notNull().default(false),
    skipSummary: text("skip_summary"),
    block1Done: boolean("block1_done").notNull().default(false),

    // Block 2 (Min 30-60): Language-Focused Learning (Collocations, Sentence Combining & Translation)
    collocations: jsonb("collocations")
      .$type<
        Array<{
          chunkEn: string;
          meaningBn: string;
          sourceSentence?: string;
          vocabNoteId?: string;
        }>
      >()
      .notNull()
      .default([]),
    mentorSentences: jsonb("mentor_sentences")
      .$type<string[]>()
      .notNull()
      .default([]),
    sentenceCombiningDone: boolean("sentence_combining_done")
      .notNull()
      .default(false),
    translationDone: boolean("translation_done").notNull().default(false),
    translationScore25: integer("translation_score_25"),
    translationTrapsNote: text("translation_traps_note"),
    block2Done: boolean("block2_done").notNull().default(false),

    // Block 3 (Min 60-90): Meaning-Focused Output (Handwritten Draft + 2-Pass Coach + Physical 10-Tab Khata)
    focusErrors: jsonb("focus_errors").$type<string[]>().notNull().default([]),
    outlineDone: boolean("outline_done").notNull().default(false),
    writingTaskType: text("writing_task_type"),
    handwrittenDone: boolean("handwritten_done").notNull().default(false),
    handwrittenWordsEst: integer("handwritten_words_est"),
    writingScore10: doublePrecision("writing_score_10"),
    weakestSentencesNote: text("weakest_sentences_note"),
    khataNoteSummary: text("khata_note_summary"),
    khataLoggedDone: boolean("khata_logged_done").notNull().default(false),
    block3Done: boolean("block3_done").notNull().default(false),

    // Block 4 (Min 90-120): Speaking Fluency & Viva Engine
    shadowingDone: boolean("shadowing_done").notNull().default(false),
    shadowingPasses: integer("shadowing_passes").notNull().default(0),
    speakingDrillDone: boolean("speaking_drill_done").notNull().default(false),
    speakingTop3Slips: text("speaking_top3_slips"),
    vivaQaDone: boolean("viva_qa_done").notNull().default(false),
    block4Done: boolean("block4_done").notNull().default(false),

    // Friday 2-Hour Zero-AI Consolidation Simulation
    fridayTimedWriteDone: boolean("friday_timed_write_done")
      .notNull()
      .default(false),
    fridayKhataAuditDone: boolean("friday_khata_audit_done")
      .notNull()
      .default(false),
    fridayCollocationRepairDone: boolean("friday_collocation_repair_done")
      .notNull()
      .default(false),
    fridayVivaMockDone: boolean("friday_viva_mock_done")
      .notNull()
      .default(false),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_news_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const bcsNewspaperMonthlyAudits = pgTable(
  "bcs_newspaper_monthly_audits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    auditMonth: text("audit_month").notNull(),
    auditDate: text("audit_date").notNull(),
    unseenReadingWpm: integer("unseen_reading_wpm"),
    errorsPer100Words: doublePrecision("errors_per_100_words"),
    timedEssayWords55m: integer("timed_essay_words_55m"),
    speaking60sSlips: integer("speaking_60s_slips"),
    khataCitationsCount: integer("khata_citations_count"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_news_monthly_user_month_uidx").on(
      table.userId,
      table.auditMonth
    ),
  ]
);
