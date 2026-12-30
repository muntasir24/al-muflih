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
  bcsVivaProfile: jsonb("bcs_viva_profile").$type<{
    honorsSubject?: string;
    degreeTitle?: string;
    homeDistrict?: string;
    firstCadre?: string;
    secondCadre?: string;
  }>(),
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

// ============================================================================
// 5. 53RD BCS ENGLISH SPEAKING & INTROVERT VIVA ENGINE (25-30 MIN/DAY)
// ============================================================================

export const bcsSpeakingDailyLogs = pgTable(
  "bcs_speaking_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    sessionMode: text("session_mode").notNull().default("weekday_30m"),
    comfortRung: integer("comfort_rung").notNull().default(1),
    vivaDomain: text("viva_domain")
      .notNull()
      .default("constitution_liberation"),
    topicTitle: text("topic_title"),
    threeBulletCues: jsonb("three_bullet_cues")
      .$type<string[]>()
      .notNull()
      .default([]),

    // Block 0 (Min 0-3): Spaced Error & Rescue Frame Warm-Up
    spacedErrorsReviewed: integer("spaced_errors_reviewed").notNull().default(0),
    rescueFrameId: text("rescue_frame_id"),
    warmupDone: boolean("warmup_done").notNull().default(false),

    // Block 1 (Min 3-7): Capped Prosodic Shadowing (4-5 passes max)
    shadowingSource: text("shadowing_source").notNull().default("bbc_news"),
    shadowingPasses: integer("shadowing_passes").notNull().default(0),
    shadowingSecs: integer("shadowing_secs").notNull().default(0),
    shadowingDone: boolean("shadowing_done").notNull().default(false),

    // Block 2 (Min 7-22): Engine A Active Voice (Gemini Live / AI Studio Live)
    engineSurface: text("engine_surface")
      .notNull()
      .default("gemini_live_mobile"),
    monologue321Done: boolean("monologue_321_done").notNull().default(false),
    liveVivaQaDone: boolean("live_viva_qa_done").notNull().default(false),
    webcamPostureActive: boolean("webcam_posture_active")
      .notNull()
      .default(false),
    banglaSwitchHandled: boolean("bangla_switch_handled")
      .notNull()
      .default(false),
    standingImpromptu60sDone: boolean("standing_impromptu_60s_done")
      .notNull()
      .default(false),
    speakingDurationSecs: integer("speaking_duration_secs").notNull().default(0),
    speakingDone: boolean("speaking_done").notNull().default(false),

    // Block 3 (Min 22-28): Engine B 1-Pass Self-Repair Audit & 3x Motor Repair
    neonAuditDone: boolean("neon_audit_done").notNull().default(false),
    spokenRepairs3xDone: boolean("spoken_repairs_3x_done")
      .notNull()
      .default(false),
    vivaSubstanceNote: text("viva_substance_note"),

    // Day 6 Raw-Audio Prosody & Intelligibility Lab
    rawAudioUploadedDone: boolean("raw_audio_uploaded_done")
      .notNull()
      .default(false),
    prosodyStressNotes: text("prosody_stress_notes"),
    asrMismatchCheckDone: boolean("asr_mismatch_check_done")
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
    uniqueIndex("bcs_speaking_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const bcsSpeakingErrorItems = pgTable(
  "bcs_speaking_error_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdLogDate: text("created_log_date").notNull(),
    errorCategory: text("error_category").notNull().default("sva_3rd_person"),
    originalSlip: text("original_slip").notNull(),
    selfRepairHint: text("self_repair_hint"),
    officerUpgrade: text("officer_upgrade").notNull(),
    whyReason: text("why_reason"),
    intervalStage: integer("interval_stage").notNull().default(0),
    nextDueLogDate: text("next_due_log_date").notNull(),
    timesSpoken3x: integer("times_spoken_3x").notNull().default(0),
    isMastered: boolean("is_mastered").notNull().default(false),
    lastPracticedDate: text("last_practiced_date"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_speaking_errors_due_idx").on(
      table.userId,
      table.isMastered,
      table.nextDueLogDate
    ),
  ]
);

export const bcsSpeakingVivaScripts = pgTable(
  "bcs_speaking_viva_scripts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scriptKind: text("script_kind").notNull(),
    slotCode: text("slot_code").notNull(),
    competencyCategory: text("competency_category").notNull(),
    title: text("title").notNull(),
    cueSituation: text("cue_situation"),
    cueTask: text("cue_task"),
    cueActions: text("cue_actions"),
    cueResult: text("cue_result"),
    rehearsedCount: integer("rehearsed_count").notNull().default(0),
    lastRehearsedDate: text("last_rehearsed_date"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_speaking_scripts_user_slot_uidx").on(
      table.userId,
      table.slotCode
    ),
  ]
);

export const bcsSpeakingMonthlyBenchmarks = pgTable(
  "bcs_speaking_monthly_benchmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    benchmarkMonth: text("benchmark_month").notNull(),
    benchmarkDate: text("benchmark_date").notNull(),
    promptUsed: text("prompt_used").notNull(),
    totalWords2Min: integer("total_words_2min"),
    speechRateWpm: integer("speech_rate_wpm"),
    midClausePauses2s: integer("mid_clause_pauses_2s"),
    fillersPerMin: doublePrecision("fillers_per_min"),
    errorFreeClausePct: doublePrecision("error_free_clause_pct"),
    humanMocksCompletedThisMonth: integer("human_mocks_completed_this_month")
      .notNull()
      .default(0),
    comfortScore1To5: integer("comfort_score_1_to_5"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_speaking_bench_user_month_uidx").on(
      table.userId,
      table.benchmarkMonth
    ),
  ]
);

// ============================================================================
// 6. 53RD BCS MATHEMATICAL REASONING & MENTAL ABILITY (1H DAILY + 3H FRIDAY)
//    (NCTB 2026 43-Week Ladder + Backward Fading + Interleaving + K/C/S/T Spiral)
// ============================================================================

export const bcsMathDailyLogs = pgTable(
  "bcs_math_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    sessionMode: text("session_mode").notNull().default("weekday_60m"),
    dailyRole: text("daily_role").notNull().default("math_core"),
    weekNumber: integer("week_number").notNull().default(1),
    activeTopicTitle: text("active_topic_title"),

    // Block 1 (Min 0-10): Automaticity Boot Camp (M1-2) / Blank-Sheet Formula Spiral (M3-10)
    warmupKind: text("warmup_kind").notNull().default("fluency_bootcamp"),
    warmupDrillsAnswered: integer("warmup_drills_answered").notNull().default(0),
    warmupDrillsCorrect: integer("warmup_drills_correct").notNull().default(0),
    formulasReviewedCount: integer("formulas_reviewed_count")
      .notNull()
      .default(0),
    warmupNote: text("warmup_note"),
    block1Done: boolean("block1_done").notNull().default(false),

    // Block 2 (Min 10-30): Backward-Faded NCTB Acquisition / Monday MA Schematic Rule
    fadingStep1WorkedDone: boolean("fading_step1_worked_done")
      .notNull()
      .default(false),
    fadingStep2Last1Done: boolean("fading_step2_last1_done")
      .notNull()
      .default(false),
    fadingStep3Last2Done: boolean("fading_step3_last2_done")
      .notNull()
      .default(false),
    fadingStep4ColdWrittenDone: boolean("fading_step4_cold_written_done")
      .notNull()
      .default(false),
    videoCapRespected: boolean("video_cap_respected").notNull().default(true),
    block2Done: boolean("block2_done").notNull().default(false),

    // Block 3 (Min 30-50): Interleaved Timed Practice (Zero Calculator)
    interleavedTargetCount: integer("interleaved_target_count")
      .notNull()
      .default(8),
    interleavedSolvedCount: integer("interleaved_solved_count")
      .notNull()
      .default(0),
    interleavedDurationSecs: integer("interleaved_duration_secs")
      .notNull()
      .default(0),
    noCalculatorHonored: boolean("no_calculator_honored")
      .notNull()
      .default(true),
    writtenFiveMarkDone: boolean("written_five_mark_done")
      .notNull()
      .default(false),
    block3Done: boolean("block3_done").notNull().default(false),

    // Block 4 (Min 50-60): 4-Code (K/C/S/T) Error Logging & Self-Explanation
    dueErrorsResolvedCount: integer("due_errors_resolved_count")
      .notNull()
      .default(0),
    newErrorsLoggedCount: integer("new_errors_logged_count")
      .notNull()
      .default(0),
    formulaNotebookUpdated: boolean("formula_notebook_updated")
      .notNull()
      .default(false),
    block4Done: boolean("block4_done").notNull().default(false),

    // Friday 3-Hour (180m) Consolidation & Mock Engine
    fridayErrorPurgeDone: boolean("friday_error_purge_done")
      .notNull()
      .default(false),
    fridayMockDone: boolean("friday_mock_done").notNull().default(false),
    fridayPostMortemDone: boolean("friday_post_mortem_done")
      .notNull()
      .default(false),

    // 15-Minute Emergency Survival Floor ("Never Miss Twice")
    emergencyFormula10mDone: boolean("emergency_formula_10m_done")
      .notNull()
      .default(false),
    emergencyFiveMcq5mDone: boolean("emergency_five_mcq_5m_done")
      .notNull()
      .default(false),

    reflectionNote: text("reflection_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_math_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const bcsMathErrorItems = pgTable(
  "bcs_math_error_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemKind: text("item_kind").notNull().default("error_problem"),
    createdLogDate: text("created_log_date").notNull(),
    syllabusCluster: text("syllabus_cluster")
      .notNull()
      .default("c1_arithmetic"),
    errorCode: text("error_code").notNull().default("C"),
    sourceRef: text("source_ref"),
    problemCue: text("problem_cue").notNull(),
    selfExplanation: text("self_explanation").notNull(),
    correctStrategy: text("correct_strategy").notNull(),
    shortcutBreakNote: text("shortcut_break_note"),
    timeTakenSecs: integer("time_taken_secs"),
    intervalStage: integer("interval_stage").notNull().default(0),
    nextDueLogDate: text("next_due_log_date").notNull(),
    cleanSolveCount: integer("clean_solve_count").notNull().default(0),
    isRedStarred: boolean("is_red_starred").notNull().default(false),
    isMastered: boolean("is_mastered").notNull().default(false),
    lastPracticedDate: text("last_practiced_date"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_math_errors_due_idx").on(
      table.userId,
      table.isMastered,
      table.nextDueLogDate
    ),
  ]
);

export const bcsMathWeekProgress = pgTable(
  "bcs_math_week_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    weekNumber: integer("week_number").notNull(),
    nctbDone: boolean("nctb_done").notNull().default(false),
    maDone: boolean("ma_done").notNull().default(false),
    formulaSheetDone: boolean("formula_sheet_done").notNull().default(false),
    deliverableDone: boolean("deliverable_done").notNull().default(false),
    theoremsDone: jsonb("theorems_done")
      .$type<Record<string, boolean>>()
      .notNull()
      .default({}),
    notes: text("notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_math_week_user_wk_uidx").on(
      table.userId,
      table.weekNumber
    ),
  ]
);

export const bcsMathMockLogs = pgTable(
  "bcs_math_mock_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mockDate: text("mock_date").notNull(),
    mockKind: text("mock_kind").notNull().default("friday_preli_35"),
    title: text("title").notNull(),
    preliMathCorrect: integer("preli_math_correct"),
    preliMathWrong: integer("preli_math_wrong"),
    preliMathBlank: integer("preli_math_blank"),
    preliMaCorrect: integer("preli_ma_correct"),
    preliMaWrong: integer("preli_ma_wrong"),
    preliMaBlank: integer("preli_ma_blank"),
    preliNetScore35: doublePrecision("preli_net_score_35"),
    writtenMathScore50: doublePrecision("written_math_score_50"),
    writtenMaCorrect: integer("written_ma_correct"),
    writtenMaWrong: integer("written_ma_wrong"),
    writtenMaNet50: doublePrecision("written_ma_net_50"),
    durationMins: integer("duration_mins"),
    calculatorRuleHonored: boolean("calculator_rule_honored")
      .notNull()
      .default(true),
    blindGuessesCount: integer("blind_guesses_count").notNull().default(0),
    kcstReflection: text("kcst_reflection"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_math_mocks_user_date_idx").on(table.userId, table.mockDate),
  ]
);

// ============================================================================
// 7. 53RD BCS BILINGUAL CONSTITUTION & FSRS-6 (45M/DAY • DR=0.90 • LEECH=3)
// ============================================================================

export const bcsConstCardTagEnum = pgEnum("bcs_const_card_tag", [
  "ART",
  "NUM",
  "OFF",
  "LEX",
  "AMD",
  "TRP",
  "CAS",
]);

export const bcsConstCardDirectionEnum = pgEnum("bcs_const_card_direction", [
  "art_to_rule",
  "rule_to_art",
  "bn_to_en_lex",
  "en_to_bn_lex",
  "cloze_precision",
  "minimal_pair_trap",
]);

export const bcsConstitutionPresets = pgTable(
  "bcs_constitution_presets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull().default("53BCS::Constitution"),
    fsrsVersion: text("fsrs_version").notNull().default("fsrs-6"),
    weights: jsonb("weights")
      .$type<number[]>()
      .notNull()
      .default([
        0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722,
        0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425,
        0.0912, 0.0658, 0.1542,
      ]),
    desiredRetention: doublePrecision("desired_retention")
      .notNull()
      .default(0.9),
    maximumInterval: integer("maximum_interval").notNull().default(365),
    learningStepsSecs: jsonb("learning_steps_secs")
      .$type<number[]>()
      .notNull()
      .default([60, 600]),
    relearningStepsSecs: jsonb("relearning_steps_secs")
      .$type<number[]>()
      .notNull()
      .default([600]),
    leechThreshold: integer("leech_threshold").notNull().default(3),
    dailyNewCardsCap: integer("daily_new_cards_cap").notNull().default(6),
    hardDeckCeiling: integer("hard_deck_ceiling").notNull().default(850),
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
  (table) => [uniqueIndex("bcs_const_presets_user_uidx").on(table.userId)]
);

export const bcsConstitutionCards = pgTable(
  "bcs_constitution_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    presetId: uuid("preset_id")
      .notNull()
      .references(() => bcsConstitutionPresets.id, { onDelete: "cascade" }),
    seedCode: text("seed_code"),
    unitNumber: integer("unit_number").notNull().default(1),
    articleKey: text("article_key").notNull(),
    partNumber: integer("part_number"),
    tier: text("tier").notNull().default("A"),
    cardTag: bcsConstCardTagEnum("card_tag").notNull().default("ART"),
    direction: bcsConstCardDirectionEnum("direction")
      .notNull()
      .default("art_to_rule"),
    frontPromptBn: text("front_prompt_bn").notNull(),
    frontPromptEn: text("front_prompt_en").notNull(),
    backAnswerBn: text("back_answer_bn").notNull(),
    backAnswerEn: text("back_answer_en").notNull(),
    elaborationWhyHook: text("elaboration_why_hook"),
    trapContrastNote: text("trap_contrast_note"),
    personalMemoryCue: text("personal_memory_cue"),
    unlocked: boolean("unlocked").notNull().default(false),
    unlockedLogDate: text("unlocked_log_date"),
    isHistoricalPre2027: boolean("is_historical_pre_2027")
      .notNull()
      .default(false),
    supersededByCardId: uuid("superseded_by_card_id"),
    livingLawBadge: text("living_law_badge"),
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
    needsLeechRepair: boolean("needs_leech_repair").notNull().default(false),
    suspended: boolean("suspended").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_const_cards_user_seed_uidx").on(
      table.userId,
      table.seedCode
    ),
    index("bcs_const_cards_queue_idx").on(
      table.userId,
      table.unlocked,
      table.suspended,
      table.state,
      table.dueStudyDay,
      table.dueAt
    ),
    index("bcs_const_cards_article_idx").on(table.userId, table.articleKey),
  ]
);

export const bcsConstitutionRevlogs = pgTable(
  "bcs_constitution_revlogs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => bcsConstitutionCards.id, { onDelete: "cascade" }),
    articleKey: text("article_key").notNull(),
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
    needsLeechRepairBefore: boolean("needs_leech_repair_before")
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
    index("bcs_const_revlogs_user_time_idx").on(
      table.userId,
      table.reviewedAt
    ),
    index("bcs_const_revlogs_card_time_idx").on(
      table.cardId,
      table.reviewedAt
    ),
  ]
);

export const bcsConstitutionUnitProgress = pgTable(
  "bcs_constitution_unit_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    unitNumber: integer("unit_number").notNull(),
    articleKeys: jsonb("article_keys").$type<string[]>().notNull().default([]),
    readParallelDone: boolean("read_parallel_done").notNull().default(false),
    foldBnToEnDone: boolean("fold_bn_to_en_done").notNull().default(false),
    foldEnToBnDone: boolean("fold_en_to_bn_done").notNull().default(false),
    redPenLivingLawChecked: boolean("red_pen_living_law_checked")
      .notNull()
      .default(false),
    marginSummaryHandwritten: boolean("margin_summary_handwritten")
      .notNull()
      .default(false),
    cardsUnlocked: boolean("cards_unlocked").notNull().default(false),
    masteryConfidence: integer("mastery_confidence").notNull().default(0),
    personalKhataNote: text("personal_khata_note"),
    completedLogDate: text("completed_log_date"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_const_unit_user_uidx").on(table.userId, table.unitNumber),
  ]
);

export const bcsConstitutionDailyLogs = pgTable(
  "bcs_constitution_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    sessionMode: text("session_mode").notNull().default("regular_45m"),
    activeUnitNumber: integer("active_unit_number").notNull().default(1),
    reviewsCompleted: integer("reviews_completed").notNull().default(0),
    newCardsLearned: integer("new_cards_learned").notNull().default(0),
    srsDurationSecs: integer("srs_duration_secs").notNull().default(0),
    block1Done: boolean("block1_done").notNull().default(false),
    decodedArticleKeys: jsonb("decoded_article_keys")
      .$type<string[]>()
      .notNull()
      .default([]),
    twoColumnFoldPassed: boolean("two_column_fold_passed")
      .notNull()
      .default(false),
    shadhuTermsChecked: integer("shadhu_terms_checked").notNull().default(0),
    redPenVerified: boolean("red_pen_verified").notNull().default(false),
    handwrittenMarginLineDone: boolean("handwritten_margin_line_done")
      .notNull()
      .default(false),
    block2Done: boolean("block2_done").notNull().default(false),
    whyElaborationNote: text("why_elaboration_note"),
    mcqAttempted: integer("mcq_attempted").notNull().default(0),
    mcqCorrect: integer("mcq_correct").notNull().default(0),
    mcqWrong: integer("mcq_wrong").notNull().default(0),
    mcqNetScore: doublePrecision("mcq_net_score"),
    writtenMicroOutlineDone: boolean("written_micro_outline_done")
      .notNull()
      .default(false),
    block3Done: boolean("block3_done").notNull().default(false),
    day6MatrixRebuiltFromMemory: boolean("day6_matrix_rebuilt_from_memory")
      .notNull()
      .default(false),
    day6Timed20mWrittenDone: boolean("day6_timed_20m_written_done")
      .notNull()
      .default(false),
    day7LeechesRepairedCount: integer("day7_leeches_repaired_count")
      .notNull()
      .default(0),
    day7MiniTest15Net: doublePrecision("day7_mini_test_15_net"),
    mvd10mFsrsDone: boolean("mvd_10m_fsrs_done").notNull().default(false),
    mvd2mOralArticleReciteDone: boolean("mvd_2m_oral_article_recite_done")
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
    uniqueIndex("bcs_const_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const bcsConstitutionWrittenLogs = pgTable(
  "bcs_constitution_written_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    entryKind: text("entry_kind").notNull().default("day6_short_note"),
    languageUsed: text("language_used").notNull().default("bn"),
    promptTitle: text("prompt_title").notNull(),
    clusterTheme: text("cluster_theme").notNull(),
    citedArticles: jsonb("cited_articles")
      .$type<string[]>()
      .notNull()
      .default([]),
    citedCasesOrAmendments: jsonb("cited_cases_or_amendments")
      .$type<string[]>()
      .notNull()
      .default([]),
    scorePromptAlignment4: integer("score_prompt_alignment_4")
      .notNull()
      .default(0),
    scoreBlueInkCitations4: integer("score_blue_ink_citations_4")
      .notNull()
      .default(0),
    scoreCaseAndLivingLaw4: integer("score_case_and_living_law_4")
      .notNull()
      .default(0),
    scoreTableDiagramNeutral4: integer("score_table_diagram_neutral_4")
      .notNull()
      .default(0),
    scorePacing23Min4: integer("score_pacing_23min_4").notNull().default(0),
    totalScoreOutOf20: doublePrecision("total_score_out_of_20"),
    preliMcqTotal: integer("preli_mcq_total"),
    preliMcqCorrect: integer("preli_mcq_correct"),
    preliMcqWrong: integer("preli_mcq_wrong"),
    preliNetScore: doublePrecision("preli_net_score"),
    durationMins: integer("duration_mins"),
    notesOrOutline: text("notes_or_outline"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_const_written_user_date_idx").on(table.userId, table.logDate),
  ]
);

// ============================================================================
// 8. 53RD BCS 30-SECOND RAPID FREEHAND MAP MASTERY (15M/DAY • 10+6 REPERTOIRE)
// ============================================================================

export const bcsMapUserProgress = pgTable(
  "bcs_map_user_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    setupTransparentOverlaysDone: boolean("setup_transparent_overlays_done")
      .notNull()
      .default(false),
    setupBlankSheetsPenDone: boolean("setup_blank_sheets_pen_done")
      .notNull()
      .default(false),
    setupLeitnerEnvelopeDone: boolean("setup_leitner_envelope_done")
      .notNull()
      .default(false),
    cadreAuditFixesReviewed: jsonb("cadre_audit_fixes_reviewed")
      .$type<Record<string, boolean>>()
      .notNull()
      .default({}),
    phaseGraduationsPassed: jsonb("phase_graduations_passed")
      .$type<Record<string, boolean>>()
      .notNull()
      .default({}),
    preferredLabelLanguage: text("preferred_label_language")
      .notNull()
      .default("bn"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("bcs_map_progress_user_uidx").on(table.userId)]
);

export const bcsMapCards = pgTable(
  "bcs_map_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    templateCode: text("template_code").notNull(),
    templateKind: text("template_kind").notNull().default("base"),
    unlocked: boolean("unlocked").notNull().default(false),
    unlockedLogDate: text("unlocked_log_date"),
    acquisitionDaysDone: integer("acquisition_days_done").notNull().default(0),
    leitnerSlot: integer("leitner_slot").notNull().default(1),
    nextDueLogDate: text("next_due_log_date").notNull(),
    totalDraws: integer("total_draws").notNull().default(0),
    passedDraws: integer("passed_draws").notNull().default(0),
    bestTimeSecs: integer("best_time_secs"),
    lastTimeSecs: integer("last_time_secs"),
    lastPracticedDate: text("last_practiced_date"),
    overlayReady: boolean("overlay_ready").notNull().default(false),
    lastDriftNote: text("last_drift_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_map_cards_user_code_uidx").on(
      table.userId,
      table.templateCode
    ),
    index("bcs_map_cards_due_idx").on(
      table.userId,
      table.unlocked,
      table.nextDueLogDate
    ),
  ]
);

export const bcsMapDailyLogs = pgTable(
  "bcs_map_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    sessionMode: text("session_mode").notNull().default("daily_15m"),
    activePhaseNumber: integer("active_phase_number").notNull().default(1),
    targetMapCode: text("target_map_code").notNull().default("M1"),
    targetOverlayCode: text("target_overlay_code"),
    coldDueMapsAttempted: integer("cold_due_maps_attempted")
      .notNull()
      .default(0),
    coldDueMapsPassed: integer("cold_due_maps_passed").notNull().default(0),
    block1Done: boolean("block1_done").notNull().default(false),
    targetDrawsCount: integer("target_draws_count").notNull().default(0),
    krChecksCount: integer("kr_checks_count").notNull().default(0),
    bendDrillRepeated5x: boolean("bend_drill_repeated_5x")
      .notNull()
      .default(false),
    noTracingHonored: boolean("no_tracing_honored").notNull().default(true),
    block2Done: boolean("block2_done").notNull().default(false),
    gauntletMapCodes: jsonb("gauntlet_map_codes")
      .$type<string[]>()
      .notNull()
      .default([]),
    gauntletTimesSecs: jsonb("gauntlet_times_secs")
      .$type<number[]>()
      .notNull()
      .default([]),
    block3Done: boolean("block3_done").notNull().default(false),
    oneLineErrorLog: text("one_line_error_log"),
    tomorrowFixNote: text("tomorrow_fix_note"),
    neonAuditDone: boolean("neon_audit_done").notNull().default(false),
    block4Done: boolean("block4_done").notNull().default(false),
    emergencyColdDueDone: boolean("emergency_cold_due_done")
      .notNull()
      .default(false),
    emergencyQuickM1Done: boolean("emergency_quick_m1_done")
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
    uniqueIndex("bcs_map_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const bcsMapAttempts = pgTable(
  "bcs_map_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    templateCode: text("template_code").notNull(),
    overlayCode: text("overlay_code"),
    attemptKind: text("attempt_kind").notNull().default("target_drill"),
    phaseNumber: integer("phase_number").notNull().default(1),
    durationSecs: integer("duration_secs").notNull(),
    targetCeilingSecs: integer("target_ceiling_secs").notNull(),
    passedSpeed: boolean("passed_speed").notNull(),
    passedAccuracy: boolean("passed_accuracy").notNull(),
    krChecked: boolean("kr_checked").notNull().default(false),
    scaffoldUsed: text("scaffold_used").notNull().default("blank_paper"),
    proportionScore4: integer("proportion_score_4"),
    factualScore4: integer("factual_score_4"),
    presentationScore4: integer("presentation_score_4"),
    totalScore12: integer("total_score_12"),
    tverskyWarnings: jsonb("tversky_warnings")
      .$type<string[]>()
      .notNull()
      .default([]),
    factualFixes: jsonb("factual_fixes")
      .$type<string[]>()
      .notNull()
      .default([]),
    oneLineErrorLog: text("one_line_error_log"),
    tomorrowBendDrill: text("tomorrow_bend_drill"),
    promptTitle: text("prompt_title"),
    source: text("source").notNull().default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_map_attempts_user_date_idx").on(table.userId, table.logDate),
    index("bcs_map_attempts_user_code_idx").on(
      table.userId,
      table.templateCode,
      table.createdAt
    ),
  ]
);

// ============================================================================
// 9. 53RD BCS UTTORON PIONEER FSRS-6 & CONFUSION KHATA OS (10-12 MONTHS)
// ============================================================================

export const bcsUttoronPresets = pgTable(
  "bcs_uttoron_presets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull().default("53rd_BCS_Uttoron_Pioneer"),
    fsrsVersion: text("fsrs_version").notNull().default("fsrs-6"),
    weights: jsonb("weights")
      .$type<number[]>()
      .notNull()
      .default([
        0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722,
        0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425,
        0.0912, 0.0658, 0.1542,
      ]),
    desiredRetentionCore: doublePrecision("desired_retention_core")
      .notNull()
      .default(0.88),
    desiredRetentionConfusion: doublePrecision("desired_retention_confusion")
      .notNull()
      .default(0.9),
    maximumInterval: integer("maximum_interval").notNull().default(180),
    learningStepsSecs: jsonb("learning_steps_secs")
      .$type<number[]>()
      .notNull()
      .default([600]),
    relearningStepsSecs: jsonb("relearning_steps_secs")
      .$type<number[]>()
      .notNull()
      .default([900]),
    leechThresholdCore: integer("leech_threshold_core").notNull().default(6),
    leechThresholdConfusion: integer("leech_threshold_confusion")
      .notNull()
      .default(4),
    dailyNewCardsCap: integer("daily_new_cards_cap").notNull().default(30),
    hardDeckCeiling: integer("hard_deck_ceiling").notNull().default(7500),
    enableFuzz: boolean("enable_fuzz").notNull().default(true),
    campaignStartDate: text("campaign_start_date")
      .notNull()
      .default("2027-01-01"),
    campaignMonthsTarget: integer("campaign_months_target")
      .notNull()
      .default(12),
    ramadanMode: boolean("ramadan_mode").notNull().default(false),
    backlogRecoveryMode: boolean("backlog_recovery_mode")
      .notNull()
      .default(false),
    easyDayWeights: jsonb("easy_day_weights")
      .$type<{
        fri?: number;
        sat?: number;
        weeklyExam?: number;
        monthlyExam?: number;
        holiday?: number;
      }>()
      .notNull()
      .default({
        fri: 0.5,
        sat: 1.0,
        weeklyExam: 0.5,
        monthlyExam: 0.35,
        holiday: 0.05,
      }),
    holidayDates: jsonb("holiday_dates")
      .$type<string[]>()
      .notNull()
      .default([
        "2027-03-10",
        "2027-03-11",
        "2027-03-12",
        "2027-03-13",
        "2027-03-14",
      ]),
    lastOptimizedAt: timestamp("last_optimized_at", { withTimezone: true }),
    optimizedRevlogCount: integer("optimized_revlog_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("bcs_uttoron_presets_user_uidx").on(table.userId)]
);

export const bcsUttoronLectureProgress = pgTable(
  "bcs_uttoron_lecture_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    lectureCode: text("lecture_code").notNull(),
    subjectTrack: text("subject_track").notNull(),
    step1VideoWatched: boolean("step1_video_watched").notNull().default(false),
    step2ResearchDone: boolean("step2_research_done").notNull().default(false),
    step3BookPracticeDone: boolean("step3_book_practice_done")
      .notNull()
      .default(false),
    step4NotesAndHwDone: boolean("step4_notes_and_hw_done")
      .notNull()
      .default(false),
    step5UttoronExamDone: boolean("step5_uttoron_exam_done")
      .notNull()
      .default(false),
    step6ConfusionKhataDone: boolean("step6_confusion_khata_done")
      .notNull()
      .default(false),
    step7FsrsApproved: boolean("step7_fsrs_approved").notNull().default(false),
    trafficLight: text("traffic_light").notNull().default("unstarted"),
    foundationVideosUsed: integer("foundation_videos_used")
      .notNull()
      .default(0),
    practiceMcqSolved: integer("practice_mcq_solved").notNull().default(0),
    researchLinksNote: text("research_links_note"),
    feynmanOutlineMd: text("feynman_outline_md"),
    lastStudiedLogDate: text("last_studied_log_date"),
    completedLogDate: text("completed_log_date"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_uttoron_lec_prog_user_code_uidx").on(
      table.userId,
      table.lectureCode
    ),
    index("bcs_uttoron_lec_prog_user_track_idx").on(
      table.userId,
      table.subjectTrack
    ),
  ]
);

export const bcsUttoronRoutineEvents = pgTable(
  "bcs_uttoron_routine_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seedKey: text("seed_key").notNull(),
    routinePart: text("routine_part").notNull().default("Part-01"),
    eventDate: text("event_date").notNull(),
    dayLabelBn: text("day_label_bn"),
    eventType: text("event_type").notNull(),
    titleBn: text("title_bn").notNull(),
    titleEn: text("title_en").notNull(),
    lectureCode: text("lecture_code"),
    scopeLectureCodes: jsonb("scope_lecture_codes")
      .$type<string[]>()
      .notNull()
      .default([]),
    startTimeDhaka: text("start_time_dhaka").notNull().default("19:00"),
    windowHours: integer("window_hours"),
    ramadanShifted: boolean("ramadan_shifted").notNull().default(false),
    mcqCount: integer("mcq_count"),
    writtenMarks: integer("written_marks"),
    durationMin: integer("duration_min"),
    loadWeightOverride: doublePrecision("load_weight_override"),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedLogDate: text("completed_log_date"),
    personalNote: text("personal_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_uttoron_routine_user_seed_uidx").on(
      table.userId,
      table.seedKey
    ),
    index("bcs_uttoron_routine_user_date_idx").on(
      table.userId,
      table.eventDate
    ),
  ]
);

export const bcsUttoronStagingCards = pgTable(
  "bcs_uttoron_staging_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    subjectTrack: text("subject_track").notNull(),
    lectureCode: text("lecture_code").notNull(),
    cardCategory: text("card_category")
      .notNull()
      .default("confusion_option"),
    targetPreset: text("target_preset").notNull().default("confusion_90"),
    frontPrompt: text("front_prompt").notNull(),
    backAnswer: text("back_answer").notNull(),
    optionAContrast: text("option_a_contrast"),
    distinguishingHook: text("distinguishing_hook"),
    sourceQuote: text("source_quote"),
    culturalRiskBand: text("cultural_risk_band").notNull().default("C0"),
    humanVerified: boolean("human_verified").notNull().default(false),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_uttoron_staging_user_status_idx").on(
      table.userId,
      table.status,
      table.createdAt
    ),
  ]
);

export const bcsUttoronCards = pgTable(
  "bcs_uttoron_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    presetId: uuid("preset_id")
      .notNull()
      .references(() => bcsUttoronPresets.id, { onDelete: "cascade" }),
    seedCode: text("seed_code"),
    presetTier: text("preset_tier").notNull().default("core_88"),
    cardCategory: text("card_category").notNull().default("lecture_fact"),
    subjectTrack: text("subject_track").notNull(),
    lectureCode: text("lecture_code").notNull(),
    frontPrompt: text("front_prompt").notNull(),
    backAnswer: text("back_answer").notNull(),
    optionAContrast: text("option_a_contrast"),
    distinguishingHook: text("distinguishing_hook"),
    sourceRef: text("source_ref"),
    searchKey: text("search_key").notNull().default(""),
    culturalRiskBand: text("cultural_risk_band").notNull().default("C0"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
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
    needsLeechRepair: boolean("needs_leech_repair").notNull().default(false),
    suspended: boolean("suspended").notNull().default(false),
    createdLogDate: text("created_log_date").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_uttoron_cards_user_seed_uidx").on(
      table.userId,
      table.seedCode
    ),
    index("bcs_uttoron_cards_queue_idx").on(
      table.userId,
      table.suspended,
      table.state,
      table.dueStudyDay,
      table.dueAt
    ),
    index("bcs_uttoron_cards_lecture_idx").on(
      table.userId,
      table.lectureCode
    ),
  ]
);

export const bcsUttoronRevlogs = pgTable(
  "bcs_uttoron_revlogs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => bcsUttoronCards.id, { onDelete: "cascade" }),
    lectureCode: text("lecture_code").notNull(),
    presetTier: text("preset_tier").notNull().default("core_88"),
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
    needsLeechRepairBefore: boolean("needs_leech_repair_before")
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
    index("bcs_uttoron_revlogs_user_time_idx").on(
      table.userId,
      table.reviewedAt
    ),
    index("bcs_uttoron_revlogs_card_time_idx").on(
      table.cardId,
      table.reviewedAt
    ),
  ]
);

export const bcsUttoronExamLogs = pgTable(
  "bcs_uttoron_exam_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    routineEventId: uuid("routine_event_id").references(
      () => bcsUttoronRoutineEvents.id,
      { onDelete: "set null" }
    ),
    examDate: text("exam_date").notNull(),
    examTitle: text("exam_title").notNull(),
    examKind: text("exam_kind").notNull().default("daily_live_exam"),
    totalQuestions: integer("total_questions").notNull().default(30),
    sureAttempted: integer("sure_attempted").notNull().default(0),
    sureCorrect: integer("sure_correct").notNull().default(0),
    fiftyFiftyAttempted: integer("fifty_fifty_attempted").notNull().default(0),
    fiftyFiftyCorrect: integer("fifty_fifty_correct").notNull().default(0),
    oneElimAttempted: integer("one_elim_attempted").notNull().default(0),
    oneElimCorrect: integer("one_elim_correct").notNull().default(0),
    blindGuessAttempted: integer("blind_guess_attempted").notNull().default(0),
    blindGuessCorrect: integer("blind_guess_correct").notNull().default(0),
    optionConfusionCount: integer("option_confusion_count")
      .notNull()
      .default(0),
    unseenQuestionCount: integer("unseen_question_count").notNull().default(0),
    sillyMisreadCount: integer("silly_misread_count").notNull().default(0),
    confusionCardsCreated: integer("confusion_cards_created")
      .notNull()
      .default(0),
    netScore: doublePrecision("net_score").notNull().default(0),
    reflectionNote: text("reflection_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bcs_uttoron_exams_user_date_idx").on(table.userId, table.examDate),
  ]
);

export const bcsUttoronDailyLogs = pgTable(
  "bcs_uttoron_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    dayMode: text("day_mode").notNull().default("recorded_pipeline"),
    activeLectureCode: text("active_lecture_code")
      .notNull()
      .default("BLIT-01"),
    reviewsCompleted: integer("reviews_completed").notNull().default(0),
    newCardsLearned: integer("new_cards_learned").notNull().default(0),
    srsDurationSecs: integer("srs_duration_secs").notNull().default(0),
    preExamPracticeCount: integer("pre_exam_practice_count")
      .notNull()
      .default(0),
    confusionKhataAddedCount: integer("confusion_khata_added_count")
      .notNull()
      .default(0),
    stagingApprovedCount: integer("staging_approved_count")
      .notNull()
      .default(0),
    stepFsrsDone: boolean("step_fsrs_done").notNull().default(false),
    stepLecturePipelineDone: boolean("step_lecture_pipeline_done")
      .notNull()
      .default(false),
    stepConfusionHarvestDone: boolean("step_confusion_harvest_done")
      .notNull()
      .default(false),
    dailyNote: text("daily_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bcs_uttoron_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);
