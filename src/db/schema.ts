import { relations } from "drizzle-orm";
import type { McqExplanationDTO } from "@/lib/exams/types";
import {
  pgTable,
  pgEnum,
  text,
  integer,
  boolean,
  real,
  timestamp,
  jsonb,
  uuid,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ============================================================================
// 0. BETTER AUTH CORE TABLES (STORED IN YOUR NEON POSTGRESQL 18 DATABASE)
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
// ENUMS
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

export const subjectCodeEnum = pgEnum("subject_code", [
  "bangla",
  "english",
  "gk",
  "math",
  "academic",
  "departmental",
  "other",
]);

export const nodeTypeEnum = pgEnum("node_type", [
  "subject",
  "section",
  "topic",
  "subtopic",
]);

export const topicStatusEnum = pgEnum("topic_status", [
  "not_started",
  "in_progress",
  "completed",
]);

export const priorityEnum = pgEnum("priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

export const mistakeTypeEnum = pgEnum("mistake_type", [
  "concept_gap",
  "silly_mistake",
  "forgot_formula",
  "time_pressure",
]);

export const pomodoroStatusEnum = pgEnum("pomodoro_status", [
  "completed",
  "abandoned",
]);

export const heatmapTierEnum = pgEnum("heatmap_tier", [
  "none",
  "base",
  "bonus",
]);

// ============================================================================
// 1. USER SETTINGS & PREFERENCES
// ============================================================================

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull().default("Al-Muflih"),
  timezone: text("timezone").notNull().default("Asia/Dhaka"),
  city: text("city").notNull().default("Dhaka"),
  country: text("country").notNull().default("Bangladesh"),
  madhab: text("madhab").notNull().default("hanafi"), // 'hanafi' | 'shafi'
  calculationMethod: integer("calculation_method").notNull().default(1), // 1 = Karachi
  dayCutoffHour: integer("day_cutoff_hour").notNull().default(4),
  fsrsDesiredRetention: real("fsrs_desired_retention").notNull().default(0.85),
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
  studyScoringRules: jsonb("study_scoring_rules").$type<{
    taskDonePoints: number;
    taskMissPenalty: number;
    chunkDonePoints: number;
    htmlUploadBonus: number;
    dailyGoalTasks: number;
    zeroStudyPenalty: number;
    zeroStudyOptional: boolean;
  }>(),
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
  vocabSettings: jsonb("vocab_settings").$type<{
    dailyNewLimit: number;
    desiredRetention: 0.8 | 0.85 | 0.9;
    autoGovernor: boolean;
    preExamFreeze: boolean;
    autoPronounce: boolean;
  }>(),
  constitutionSettings: jsonb("constitution_settings").$type<{
    dailyNewLimit: number;
    desiredRetention: 0.8 | 0.85 | 0.9;
    autoGovernor: boolean;
    preExamFreeze: boolean;
  }>(),
  writingSettings: jsonb("writing_settings").$type<{
    tier: "tier_a_60" | "tier_b_90" | "tier_c_120";
    desiredRetention: 0.8 | 0.85 | 0.9;
    ifThenCue: string;
    floorCue: string;
    recoveryCue: string;
    wordsPerPage: number;
    currentWeek: number;
    gkMedium: "en" | "bn";
  }>(),
  vivaSettings: jsonb("viva_settings").$type<{
    phase: 1 | 2 | 3 | 4;
    currentWeek: number;
    targetWpmMin: number;
    targetWpmMax: number;
    cadre1: string;
    cadre2: string;
    cadre3: string;
    majorSubject: string;
    homeDistrict: string;
    homeUpazila: string;
    dressProfile: "male_formal" | "male_panjabi" | "female_saree";
    yoodliUsedSlots: number[];
    toastmastersVisits: number;
    peerPanelsDone: number;
    humanMocksDone: number;
    countdownChecklist: Record<string, boolean>;
  }>(),
  telegramChatId: text("telegram_chat_id"),
  telegramLinkToken: text("telegram_link_token"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 2. DAILY IBADAH & SPIRITUAL ROUTINE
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

// ============================================================================
// 3. HIERARCHICAL SYLLABUS TREE (HYBRID PARENT_ID + MATERIALIZED PATH)
// ============================================================================

export const syllabusNodes = pgTable(
  "syllabus_nodes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id"),
    path: text("path").notNull(),
    depth: integer("depth").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),

    title: text("title").notNull(),
    subjectCode: subjectCodeEnum("subject_code").notNull().default("academic"),
    nodeType: nodeTypeEnum("node_type").notNull().default("topic"),

    // Only leaf nodes store status/leafProgress directly.
    // Parent & Exam percentages are ALWAYS calculated dynamically via Drizzle/SQL.
    status: topicStatusEnum("status").notNull().default("not_started"),
    leafProgress: integer("leaf_progress").notNull().default(0),
    targetCount: integer("target_count").notNull().default(0),
    targetUnit: text("target_unit").notNull().default("parts"), // 'parts' | 'sessions' | 'hours' | 'days'
    startDate: text("start_date"),
    deadline: text("deadline"),
    priority: priorityEnum("priority").notNull().default("medium"),
    marksWeight: integer("marks_weight").notNull().default(0),
    bookPage: text("book_page"),
    examTags: jsonb("exam_tags").$type<string[]>().default([]).notNull(),
    completedDate: text("completed_date"), // YYYY-MM-DD logical date when ticked done in tree
    confidence: integer("confidence").notNull().default(0),
    notesMd: text("notes_md"),
    isArchived: boolean("is_archived").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("syllabus_user_idx").on(table.userId),
    index("syllabus_user_parent_idx").on(table.userId, table.parentId),
    index("syllabus_user_path_idx").on(table.userId, table.path),
    index("syllabus_user_completed_date_idx").on(table.userId, table.completedDate),
  ]
);

// Phase 3: Auto-subdivided small target chunks per topic/branch
export const syllabusChunks = pgTable(
  "syllabus_chunks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    title: text("title").notNull(),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedDate: text("completed_date"), // YYYY-MM-DD logical date
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("syllabus_chunks_user_node_idx").on(table.userId, table.nodeId),
    index("syllabus_chunks_user_date_idx").on(table.userId, table.completedDate),
  ]
);

// Phase 3: Uploaded study HTML files per topic/branch (stored directly in Neon Postgres, $0 setup)
export const syllabusHtmlFiles = pgTable(
  "syllabus_html_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    fileSize: integer("file_size").notNull(),
    htmlContent: text("html_content").notNull(),
    uploadedDate: text("uploaded_date").notNull(), // YYYY-MM-DD logical date
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("syllabus_html_user_node_idx").on(table.userId, table.nodeId),
    index("syllabus_html_user_date_idx").on(table.userId, table.uploadedDate),
  ]
);

// Phase 3 v2: YouTube single videos & full playlists attached to any syllabus branch
export const syllabusYoutubeItems = pgTable(
  "syllabus_youtube_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    sourceType: text("source_type").notNull().default("video"), // 'video' | 'playlist'
    youtubePlaylistId: text("youtube_playlist_id"),
    playlistTitle: text("playlist_title"),
    youtubeVideoId: text("youtube_video_id").notNull(),
    title: text("title").notNull(),
    channelTitle: text("channel_title"),
    durationText: text("duration_text"),
    position: integer("position").notNull().default(0),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedDate: text("completed_date"), // YYYY-MM-DD logical date
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("syllabus_yt_node_vid_uidx").on(table.nodeId, table.youtubeVideoId),
    index("syllabus_yt_user_node_idx").on(table.userId, table.nodeId),
    index("syllabus_yt_user_idx").on(table.userId),
  ]
);

// Phase 3: Today / Tomorrow Study Task Planner (Todo List)
export const dailyStudyTasks = pgTable(
  "daily_study_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    taskDate: text("task_date").notNull(), // YYYY-MM-DD
    rootNodeId: uuid("root_node_id").references(() => syllabusNodes.id, {
      onDelete: "set null",
    }),
    branchNodeId: uuid("branch_node_id").references(() => syllabusNodes.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("study_tasks_user_date_idx").on(table.userId, table.taskDate),
    index("study_tasks_user_branch_idx").on(table.userId, table.branchNodeId),
  ]
);

// ============================================================================
// 4. ACTIVE LEARNING: POMODORO, MISTAKE NOTEBOOK & TS-FSRS
// ============================================================================

export const pomodoroSessions = pgTable(
  "pomodoro_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    durationMinutes: integer("duration_minutes").notNull(),
    status: pomodoroStatusEnum("status").notNull().default("completed"),
    salahAnchor: text("salah_anchor"),
    notes: text("notes"),
  },
  (table) => [
    index("pomodoro_user_date_idx").on(table.userId, table.logDate),
    index("pomodoro_user_node_idx").on(table.userId, table.nodeId),
  ]
);

export const mistakeEntries = pgTable(
  "mistake_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    mistakeType: mistakeTypeEnum("mistake_type").notNull(),
    questionMd: text("question_md"),
    correctionMd: text("correction_md"),
    storageKey: text("storage_key"),
    inFsrsQueue: boolean("in_fsrs_queue").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("mistakes_user_node_idx").on(table.userId, table.nodeId)]
);

export const fsrsCards = pgTable(
  "fsrs_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id").references(() => syllabusNodes.id, {
      onDelete: "cascade",
    }),
    mistakeId: uuid("mistake_id").references(() => mistakeEntries.id, {
      onDelete: "cascade",
    }),
    due: timestamp("due", { withTimezone: true }).defaultNow().notNull(),
    stability: real("stability").notNull().default(0),
    difficulty: real("difficulty").notNull().default(0),
    elapsedDays: integer("elapsed_days").notNull().default(0),
    scheduledDays: integer("scheduled_days").notNull().default(0),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    state: integer("state").notNull().default(0),
    lastReview: timestamp("last_review", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("fsrs_user_due_idx").on(table.userId, table.due),
    index("fsrs_user_node_idx").on(table.userId, table.nodeId),
  ]
);

// ============================================================================
// 5. DYNAMIC EXAM TARGET MAPPING (MANY-TO-MANY) & MOCK SCORES
// ============================================================================

export const exams = pgTable(
  "exams",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    examDate: text("exam_date"),
    useWeightedProgress: boolean("use_weighted_progress").notNull().default(false),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("exams_user_idx").on(table.userId)]
);

export const examTopics = pgTable(
  "exam_topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    weight: real("weight").notNull().default(1.0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("exam_topics_exam_node_uidx").on(table.examId, table.nodeId),
    index("exam_topics_user_idx").on(table.userId),
  ]
);

export const examMockScores = pgTable(
  "exam_mock_scores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    takenDate: text("taken_date").notNull(),
    score: real("score").notNull(),
    totalMarks: real("total_marks").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("exam_mocks_user_exam_idx").on(table.userId, table.examId)]
);

// ============================================================================
// 6. SALAH-ANCHORED TIME BLOCKS, MUHASABAH & HEATMAP LEDGER
// ============================================================================

export const salahTimeBlocks = pgTable(
  "salah_time_blocks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    anchorWindow: text("anchor_window").notNull(),
    nodeId: uuid("node_id").references(() => syllabusNodes.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    plannedMinutes: integer("planned_minutes").notNull().default(45),
    isCompleted: boolean("is_completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("time_blocks_user_date_idx").on(table.userId, table.logDate)]
);

export const weeklyMuhasabah = pgTable(
  "weekly_muhasabah",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    weekStartDate: text("week_start_date").notNull(),
    wins: text("wins"),
    distractions: text("distractions"),
    ibadahReflection: text("ibadah_reflection"),
    nextWeekFocus: text("next_week_focus"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("muhasabah_user_week_uidx").on(table.userId, table.weekStartDate),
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
    studyPoints: integer("study_points").notNull().default(0),
    bonusPoints: integer("bonus_points").notNull().default(0),
    totalPoints: integer("total_points").notNull().default(0),
    subjectMinutes: jsonb("subject_minutes")
      .$type<Record<string, number>>()
      .default({})
      .notNull(),
    tierAchieved: heatmapTierEnum("tier_achieved").notNull().default("none"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("activity_scores_user_date_uidx").on(table.userId, table.logDate),
  ]
);

// ============================================================================
// 7. RESOURCES MODULE PLACEHOLDER (READY FOR PHASE 5 SPEC)
// ============================================================================

export const resources = pgTable(
  "resources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id").references(() => syllabusNodes.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    resourceType: text("resource_type").notNull().default("link"),
    url: text("url"),
    storageKey: text("storage_key"),
    tags: jsonb("tags").$type<string[]>().default([]).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("resources_user_idx").on(table.userId)]
);

// Phase 3: Quran Tafseer & Lecture YouTube Playlist Tracker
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
// 8. AI MCQ BANK, EXAM RUNNER, MISTAKE VAULT & GEMINI USAGE METER (TEXT/JSON ONLY)
// ============================================================================

export const syllabusMcqs = pgTable(
  "syllabus_mcqs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    parentMcqId: uuid("parent_mcq_id"),
    bookSource: text("book_source").notNull().default("bcs_digest"), // 'bcs_digest' | 'other_book'
    sourceType: text("source_type").notNull().default("extracted"), // 'extracted' | 'ai_generated'
    yieldTier: text("yield_tier").notNull().default("must_know"), // 'must_know' | 'high_yield' | 'bonus'
    language: text("language").notNull().default("en"), // 'en' | 'bn' 
    questionText: text("question_text").notNull(),
    optionsJson: jsonb("options_json")
      .$type<{ a: string; b: string; c: string; d: string }>()
      .notNull(),
    correctOption: text("correct_option").notNull(), // 'a' | 'b' | 'c' | 'd'
    examTag: text("exam_tag"), // e.g. '45th BCS', '50th BCS'
    referenceSource: text("reference_source"), // Exact book/page/heading or verified exam/article citation
    bookSolutionMd: text("book_solution_md"), // Printed Solution box from book if present
    explanationJson: jsonb("explanation_json").$type<McqExplanationDTO>(),
    questionHash: text("question_hash").notNull(),
    timesAttempted: integer("times_attempted").notNull().default(0),
    timesWrong: integer("times_wrong").notNull().default(0),
    consecutiveCorrect: integer("consecutive_correct").notNull().default(0),
    mistakeWeight: integer("mistake_weight").notNull().default(0),
    lastMissedAt: timestamp("last_missed_at", { withTimezone: true }),
    srIntervalDays: integer("sr_interval_days").notNull().default(0),
    nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
    mistakeReason: text("mistake_reason"), // 'forgot_fact' | 'confused_options' | 'silly_misread' | 'book_typo'
    fsrsState: integer("fsrs_state").notNull().default(0), // 0=unscheduled, 1=learning, 2=review, 3=relearning
    fsrsStability: real("fsrs_stability").notNull().default(0),
    fsrsDifficulty: real("fsrs_difficulty").notNull().default(0),
    fsrsReps: integer("fsrs_reps").notNull().default(0),
    fsrsLapses: integer("fsrs_lapses").notNull().default(0),
    fsrsLastReview: timestamp("fsrs_last_review", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("syllabus_mcqs_user_node_hash_uidx").on(
      table.userId,
      table.nodeId,
      table.questionHash
    ),
    index("syllabus_mcqs_user_node_idx").on(table.userId, table.nodeId),
    index("syllabus_mcqs_user_parent_idx").on(table.userId, table.parentMcqId),
    index("syllabus_mcqs_user_weight_idx").on(table.userId, table.mistakeWeight),
  ]
);

export const mcqExamAttempts = pgTable(
  "mcq_exam_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id").references(() => syllabusNodes.id, {
      onDelete: "set null",
    }),
    scopeLabel: text("scope_label").notNull(),
    mode: text("mode").notNull().default("all"), // 'all' | 'mistakes' | 'smart_mix'
    totalQuestions: integer("total_questions").notNull(),
    marksPerQuestion: real("marks_per_question").notNull().default(1),
    negativeMark: real("negative_mark").notNull().default(0),
    score: real("score").notNull().default(0),
    maxScore: real("max_score").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    wrongCount: integer("wrong_count").notNull().default(0),
    skippedCount: integer("skipped_count").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    attemptDate: text("attempt_date").notNull(), // YYYY-MM-DD logical date (feeds Study Heatmap)
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("mcq_attempts_user_date_idx").on(table.userId, table.attemptDate),
    index("mcq_attempts_user_node_idx").on(table.userId, table.nodeId),
  ]
);

export const mcqAttemptAnswers = pgTable(
  "mcq_attempt_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => mcqExamAttempts.id, { onDelete: "cascade" }),
    mcqId: uuid("mcq_id")
      .notNull()
      .references(() => syllabusMcqs.id, { onDelete: "cascade" }),
    selectedOption: text("selected_option"), // 'a' | 'b' | 'c' | 'd' | null (skipped)
    isCorrect: boolean("is_correct").notNull().default(false),
    mistakeType: mistakeTypeEnum("mistake_type"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("mcq_attempt_answers_attempt_idx").on(table.attemptId),
    index("mcq_attempt_answers_user_mcq_idx").on(table.userId, table.mcqId),
  ]
);

export const geminiApiUsageLogs = pgTable(
  "gemini_api_usage_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    monthKey: text("month_key").notNull(), // YYYY-MM
    keyTier: text("key_tier").notNull().default("pro"), // 'pro' | 'free'
    model: text("model").notNull(),
    action: text("action").notNull(), // 'extract' | 'explain' | 'fix'
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    searchGrounded: boolean("search_grounded").notNull().default(false),
    estimatedCostUsd: real("estimated_cost_usd").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("gemini_usage_user_month_idx").on(table.userId, table.monthKey),
  ]
);

export const scannedBookPages = pgTable(
  "scanned_book_pages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookSource: text("book_source").notNull().default("bcs_digest"), // 'bcs_digest' | 'other_book'
    pageNumber: integer("page_number"),
    imageHash: text("image_hash").notNull(),
    fileName: text("file_name"),
    nodeId: uuid("node_id").references(() => syllabusNodes.id, {
      onDelete: "set null",
    }),
    mcqCount: integer("mcq_count").notNull().default(0),
    scannedDate: text("scanned_date").notNull(), // YYYY-MM-DD logical date
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("scanned_pages_user_hash_uidx").on(table.userId, table.imageHash),
    index("scanned_pages_user_book_page_idx").on(
      table.userId,
      table.bookSource,
      table.pageNumber
    ),
    index("scanned_pages_user_node_idx").on(table.userId, table.nodeId),
  ]
);

// ============================================================================
// 9. UTTORON 53RD BCS PIONEER COURSE TRACKER
// ============================================================================

export const uttoronCourseLogs = pgTable(
  "uttoron_course_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(), // e.g. 'P01:BL-01', 'P01:WLE-01', 'P01:MLE-01'
    digestPreRead: boolean("digest_pre_read").notNull().default(false),
    classAttended: boolean("class_attended").notNull().default(false),
    dailyExamDone: boolean("daily_exam_done").notNull().default(false),
    fsrsEncoded: boolean("fsrs_encoded").notNull().default(false),
    examScore: real("exam_score"),
    notes: text("notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uttoron_logs_user_item_uidx").on(table.userId, table.itemKey),
    index("uttoron_logs_user_idx").on(table.userId),
  ]
);

// ============================================================================
// 10. SCIENTIFIC BCS VOCABULARY RETENTION ENGINE (/vocab)
// ============================================================================

export const vocabCards = pgTable(
  "vocab_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    term: text("term").notNull(),
    termNormalized: text("term_normalized").notNull(),
    sourceType: text("source_type").notNull().default("bcs_starter"),
    sourcePriority: integer("source_priority").notNull().default(2),
    queueOrder: integer("queue_order").notNull().default(0),
    enrichmentStatus: text("enrichment_status").notNull().default("ready"),
    category: text("category").notNull().default("word"),
    partOfSpeech: text("part_of_speech").notNull().default("n."),
    tier: integer("tier").notNull().default(1),
    themeCluster: text("theme_cluster").notNull().default("Governance & Policy"),
    examTag: text("exam_tag"),
    contextSentence: text("context_sentence").notNull(),
    clozeSentence: text("cloze_sentence").notNull(),
    meaningBn: text("meaning_bn").notNull(),
    nuanceEn: text("nuance_en").notNull(),
    collocationsJson: jsonb("collocations_json")
      .$type<string[]>()
      .default([])
      .notNull(),
    morphologyNote: text("morphology_note"),
    rootKey: text("root_key"),
    synonymGroupKey: text("synonym_group_key"),
    contrastJson: jsonb("contrast_json").$type<{
      synonyms: string[];
      antonyms: string[];
      synformWarning?: string;
    }>(),
    leechHookMd: text("leech_hook_md"),
    fsrsState: integer("fsrs_state").notNull().default(0),
    fsrsStability: real("fsrs_stability").notNull().default(0),
    fsrsDifficulty: real("fsrs_difficulty").notNull().default(0),
    fsrsReps: integer("fsrs_reps").notNull().default(0),
    fsrsLapses: integer("fsrs_lapses").notNull().default(0),
    srIntervalDays: integer("sr_interval_days").notNull().default(0),
    fsrsLastReview: timestamp("fsrs_last_review", { withTimezone: true }),
    nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
    firstLearnedDate: text("first_learned_date"),
    lastPreSleepDate: text("last_pre_sleep_date"),
    productiveUsesCount: integer("productive_uses_count").notNull().default(0),
    lastProducedDate: text("last_produced_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("vocab_cards_user_term_uidx").on(
      table.userId,
      table.termNormalized
    ),
    index("vocab_cards_user_queue_idx").on(
      table.userId,
      table.fsrsState,
      table.sourcePriority,
      table.queueOrder
    ),
    index("vocab_cards_user_due_idx").on(table.userId, table.nextReviewAt),
  ]
);

export const vocabRoots = pgTable(
  "vocab_roots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rootKey: text("root_key").notNull(),
    origin: text("origin").notNull(),
    meaning: text("meaning").notNull(),
    affixNote: text("affix_note"),
    derivativesJson: jsonb("derivatives_json")
      .$type<
        Array<{ word: string; pos: string; breakdown: string; meaningBn: string }>
      >()
      .default([])
      .notNull(),
    isMastered: boolean("is_mastered").notNull().default(false),
    masteredDate: text("mastered_date"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("vocab_roots_user_key_uidx").on(table.userId, table.rootKey),
  ]
);

export const vocabReviewLogs = pgTable(
  "vocab_review_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => vocabCards.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    rating: text("rating").notNull(),
    reviewKind: text("review_kind").notNull().default("fsrs"),
    wasNewCard: boolean("was_new_card").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("vocab_reviews_user_date_idx").on(table.userId, table.logDate),
  ]
);

export const vocabOutputDrills = pgTable(
  "vocab_output_drills",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    drillDate: text("drill_date").notNull(),
    drillType: text("drill_type").notNull(),
    promptText: text("prompt_text").notNull(),
    targetCardIds: jsonb("target_card_ids")
      .$type<string[]>()
      .default([])
      .notNull(),
    usedCardIds: jsonb("used_card_ids")
      .$type<string[]>()
      .default([])
      .notNull(),
    userText: text("user_text").notNull(),
    aiFeedbackJson: jsonb("ai_feedback_json").$type<{
      score: number;
      tips: string[];
      modelRewrite: string;
    } | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("vocab_outputs_user_date_idx").on(table.userId, table.drillDate),
  ]
);

// ============================================================================
// 11. SCIENTIFIC BCS CONSTITUTION MASTERY ENGINE (/constitution)
// ============================================================================

export const constitutionCards = pgTable(
  "constitution_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardKey: text("card_key").notNull(),
    sourceType: text("source_type").notNull().default("bcs_starter"),
    sourcePriority: integer("source_priority").notNull().default(2),
    queueOrder: integer("queue_order").notNull().default(0),
    templateType: text("template_type").notNull().default("bidirectional"),
    blockNumber: integer("block_number").notNull().default(1),
    partLabel: text("part_label").notNull(),
    sliceKey: text("slice_key").notNull().default("S01"),
    tier: integer("tier").notNull().default(1),
    articleRef: text("article_ref").notNull(),
    trapClusterKey: text("trap_cluster_key"),
    examTag: text("exam_tag"),
    frontPrompt: text("front_prompt").notNull(),
    targetExact: text("target_exact").notNull(),
    backAnswer: text("back_answer").notNull(),
    memoryHook: text("memory_hook"),
    judicialStatus2026: jsonb("judicial_status_2026").$type<{
      badge: string;
      printedTextRule: string;
      operativeRule2026: string;
      examTip: string;
    } | null>(),
    leechHookMd: text("leech_hook_md"),
    fsrsState: integer("fsrs_state").notNull().default(0),
    fsrsStability: real("fsrs_stability").notNull().default(0),
    fsrsDifficulty: real("fsrs_difficulty").notNull().default(0),
    fsrsReps: integer("fsrs_reps").notNull().default(0),
    fsrsLapses: integer("fsrs_lapses").notNull().default(0),
    srIntervalDays: integer("sr_interval_days").notNull().default(0),
    fsrsLastReview: timestamp("fsrs_last_review", { withTimezone: true }),
    nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
    firstLearnedDate: text("first_learned_date"),
    writtenUsesCount: integer("written_uses_count").notNull().default(0),
    lastWrittenDate: text("last_written_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("constitution_cards_user_key_uidx").on(
      table.userId,
      table.cardKey
    ),
    index("constitution_cards_user_queue_idx").on(
      table.userId,
      table.fsrsState,
      table.sourcePriority,
      table.queueOrder
    ),
    index("constitution_cards_user_due_idx").on(table.userId, table.nextReviewAt),
  ]
);

export const constitutionSliceProgress = pgTable(
  "constitution_slice_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sliceKey: text("slice_key").notNull(),
    bareTextRead: boolean("bare_text_read").notNull().default(false),
    cardsEncoded: boolean("cards_encoded").notNull().default(false),
    mcqVerified: boolean("mcq_verified").notNull().default(false),
    writtenBridgeDone: boolean("written_bridge_done").notNull().default(false),
    completedDate: text("completed_date"),
    notes: text("notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("constitution_slice_user_key_uidx").on(
      table.userId,
      table.sliceKey
    ),
  ]
);

export const constitutionReviewLogs = pgTable(
  "constitution_review_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => constitutionCards.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    rating: text("rating").notNull(),
    reviewKind: text("review_kind").notNull().default("fsrs"),
    wasNewCard: boolean("was_new_card").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("constitution_reviews_user_date_idx").on(table.userId, table.logDate),
  ]
);

export const constitutionWrittenDrills = pgTable(
  "constitution_written_drills",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    drillDate: text("drill_date").notNull(),
    themeKey: text("theme_key").notNull(),
    promptText: text("prompt_text").notNull(),
    targetArticles: jsonb("target_articles")
      .$type<string[]>()
      .default([])
      .notNull(),
    detectedCitations: jsonb("detected_citations")
      .$type<string[]>()
      .default([])
      .notNull(),
    userText: text("user_text").notNull(),
    aiFeedbackJson: jsonb("ai_feedback_json").$type<{
      score: number;
      tips: string[];
      modelParagraph: string;
    } | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("constitution_written_user_date_idx").on(table.userId, table.drillDate),
  ]
);

// ============================================================================
// 12. SCIENTIFIC BCS TRANSLATION & FOCUS WRITING ENGINE (/writing)
// ============================================================================

export const writingDailySessions = pgTable(
  "writing_daily_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    tier: text("tier").notNull().default("tier_a_60"),
    isFloorMode: boolean("is_floor_mode").notNull().default(false),
    dayTemplate: text("day_template").notNull().default("monday"),
    block1InputDone: boolean("block1_input_done").notNull().default(false),
    block2TranslationDone: boolean("block2_translation_done").notNull().default(false),
    block3WritingDone: boolean("block3_writing_done").notNull().default(false),
    block4AuditDone: boolean("block4_audit_done").notNull().default(false),
    editorialSource: text("editorial_source"),
    sentenceFrame: text("sentence_frame"),
    wordsTranslated: integer("words_translated").notNull().default(0),
    wordsDrafted: integer("words_drafted").notNull().default(0),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("writing_daily_sessions_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const writingBackTranslations = pgTable(
  "writing_back_translations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    mode: text("mode").notNull().default("back_translation"),
    register: text("register").notNull().default("editorial"),
    title: text("title").notNull(),
    sourceEnglish: text("source_english").notNull().default(""),
    banglaDraft: text("bangla_draft").notNull().default(""),
    backTranslatedEnglish: text("back_translated_english").notNull().default(""),
    status: text("status").notNull().default("stage1_read"),
    auditNotes: text("audit_notes"),
    wordCount: integer("word_count").notNull().default(0),
    promitoWarningsJson: jsonb("promito_warnings_json")
      .$type<string[]>()
      .default([])
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("writing_bt_user_date_idx").on(table.userId, table.logDate),
    index("writing_bt_user_status_idx").on(table.userId, table.status),
  ]
);

export const writingDrafts = pgTable(
  "writing_drafts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    genre: text("genre").notNull().default("focus_250"),
    subjectCode: text("subject_code").notNull().default("003"),
    promptTitle: text("prompt_title").notNull(),
    outlineText: text("outline_text"),
    pestelJson: jsonb("pestel_json").$type<Record<string, string>>(),
    draftText: text("draft_text").notNull().default(""),
    revisedText: text("revised_text"),
    wordCount: integer("word_count").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    wpm: real("wpm").notNull().default(0),
    isBaseline: boolean("is_baseline").notNull().default(false),
    selfAuditJson: jsonb("self_audit_json").$type<{
      taskResponse: number;
      coherence: number;
      lexis: number;
      grammar: number;
      checklistDone: boolean;
      notes?: string;
    } | null>(),
    aiDwcfJson: jsonb("ai_dwcf_json").$type<{
      indirectFlags: Array<{ sentence: string; codes: string[]; hint: string }>;
      directFixes: Array<{
        original: string;
        code: "PREP" | "COL" | "LIT";
        fix: string;
        contrastiveNote: string;
      }>;
      scores: {
        taskResponse: number;
        coherence: number;
        lexis: number;
        grammar: number;
      };
      summaryNote: string;
    } | null>(),
    modelReformulation: text("model_reformulation"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("writing_drafts_user_date_idx").on(table.userId, table.logDate)]
);

export const writingErrorLogs = pgTable(
  "writing_error_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    draftId: uuid("draft_id").references(() => writingDrafts.id, {
      onDelete: "set null",
    }),
    logDate: text("log_date").notNull(),
    errorCode: text("error_code").notNull(),
    isTreatable: boolean("is_treatable").notNull().default(true),
    faultySentence: text("faulty_sentence").notNull(),
    correctedSentence: text("corrected_sentence").notNull(),
    ruleNote: text("rule_note"),
    reviewedDay7: boolean("reviewed_day7").notNull().default(false),
    reviewedDay21: boolean("reviewed_day21").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("writing_errors_user_code_idx").on(table.userId, table.errorCode),
    index("writing_errors_user_date_idx").on(table.userId, table.logDate),
  ]
);

export const writingCollocationCards = pgTable(
  "writing_collocation_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardKey: text("card_key").notNull(),
    sourceType: text("source_type").notNull().default("bcs_starter"),
    domain: text("domain").notNull().default("Policy & Economy"),
    divergenceTrap: text("divergence_trap"),
    banglaCue: text("bangla_cue").notNull(),
    englishTarget: text("english_target").notNull(),
    literalTrap: text("literal_trap"),
    contextSentence: text("context_sentence").notNull(),
    examTag: text("exam_tag"),
    fsrsState: integer("fsrs_state").notNull().default(0),
    fsrsStability: real("fsrs_stability").notNull().default(0),
    fsrsDifficulty: real("fsrs_difficulty").notNull().default(0),
    fsrsReps: integer("fsrs_reps").notNull().default(0),
    fsrsLapses: integer("fsrs_lapses").notNull().default(0),
    srIntervalDays: integer("sr_interval_days").notNull().default(0),
    fsrsLastReview: timestamp("fsrs_last_review", { withTimezone: true }),
    nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("writing_collocations_user_key_uidx").on(
      table.userId,
      table.cardKey
    ),
    index("writing_collocations_user_due_idx").on(
      table.userId,
      table.nextReviewAt
    ),
  ]
);

export const writingDataBankItems = pgTable(
  "writing_data_bank_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(),
    domain: text("domain").notNull(),
    headline: text("headline").notNull(),
    verifiedFacts: text("verified_facts").notNull(),
    sourceCitation: text("source_citation").notNull(),
    bcsApplication: text("bcs_application").notNull(),
    vintageLabel: text("vintage_label").notNull().default("Late-2026"),
    lastRecalledDate: text("last_recalled_date"),
    recallCount: integer("recall_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("writing_databank_user_key_uidx").on(
      table.userId,
      table.itemKey
    ),
    index("writing_databank_user_domain_idx").on(table.userId, table.domain),
  ]
);

// ============================================================================
// 13. SCIENTIFIC BCS VIVA & SPOKEN ENGLISH ENGINE (/viva)
// ============================================================================

export const vivaDailySessions = pgTable(
  "viva_daily_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    phase: integer("phase").notNull().default(1),
    isFloorMode: boolean("is_floor_mode").notNull().default(false),
    dayTemplate: text("day_template").notNull().default("monday"),
    phoneticsShadowingDone: boolean("phonetics_shadowing_done")
      .notNull()
      .default(false),
    fluencyDrillDone: boolean("fluency_drill_done").notNull().default(false),
    boardSimDone: boolean("board_sim_done").notNull().default(false),
    cyclicSighingDone: boolean("cyclic_sighing_done").notNull().default(false),
    videoAuditDone: boolean("video_audit_done").notNull().default(false),
    minutesLogged: integer("minutes_logged").notNull().default(0),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("viva_daily_sessions_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const vivaDossierEntries = pgTable(
  "viva_dossier_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    entryKey: text("entry_key").notNull(),
    pillar: integer("pillar").notNull().default(1),
    title: text("title").notNull(),
    bulletsEn: text("bullets_en").notNull().default(""),
    bulletsBn: text("bullets_bn").notNull().default(""),
    rehearsedCount: integer("rehearsed_count").notNull().default(0),
    lastRehearsedDate: text("last_rehearsed_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("viva_dossier_user_key_uidx").on(table.userId, table.entryKey),
    index("viva_dossier_user_pillar_idx").on(table.userId, table.pillar),
  ]
);

export const vivaFluencySessions = pgTable(
  "viva_fluency_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    drillType: text("drill_type").notNull().default("4_3_2"),
    topic: text("topic").notNull(),
    round1Transcript: text("round1_transcript").notNull().default(""),
    round2Transcript: text("round2_transcript").notNull().default(""),
    round3Transcript: text("round3_transcript").notNull().default(""),
    wpm: real("wpm").notNull().default(0),
    fillerCount: integer("filler_count").notNull().default(0),
    fillersPerMin: real("fillers_per_min").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    aiFeedbackJson: jsonb("ai_feedback_json").$type<{
      topGrammarSlips: string[];
      fillerHabits: string[];
      structuralCut: string;
      crisp45sVersion: string;
      toughFollowUps: string[];
    } | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("viva_fluency_user_date_idx").on(table.userId, table.logDate)]
);

export const vivaMockBoards = pgTable(
  "viva_mock_boards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    boardType: text("board_type").notNull().default("ai_3member"),
    cadreFocus: text("cadre_focus").notNull().default("BCS Foreign Affairs"),
    questionsLogJson: jsonb("questions_log_json")
      .$type<
        Array<{
          role: "Chairman" | "Joint Secretary" | "Subject Expert";
          question: string;
          answer: string;
          critique?: string;
        }>
      >()
      .default([])
      .notNull(),
    scoresJson: jsonb("scores_json").$type<{
      composure: number;
      conciseness: number;
      grammar: number;
      logic: number;
      total100: number;
      gapsToStudy: string[];
    } | null>(),
    wpm: real("wpm").notNull().default(0),
    fillersPerMin: real("fillers_per_min").notNull().default(0),
    videoMutedAuditDone: boolean("video_muted_audit_done")
      .notNull()
      .default(false),
    videoAudioAuditDone: boolean("video_audio_audit_done")
      .notNull()
      .default(false),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("viva_boards_user_date_idx").on(table.userId, table.logDate)]
);

export const vivaSpokenErrors = pgTable(
  "viva_spoken_errors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    category: text("category").notNull().default("preposition"),
    slipText: text("slip_text").notNull(),
    targetFix: text("target_fix").notNull(),
    drillPhrase: text("drill_phrase").notNull().default(""),
    mastered: boolean("mastered").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("viva_errors_user_cat_idx").on(table.userId, table.category),
    index("viva_errors_user_date_idx").on(table.userId, table.logDate),
  ]
);

// ============================================================================
// 14. NEWSPAPER CHECKLIST & GEMINI ANIMATION RESEARCH (/newspaper)
// ============================================================================

export const newspaperDailyLogs = pgTable(
  "newspaper_daily_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    step1ReadNotebookLm: boolean("step1_read_notebook_lm")
      .notNull()
      .default(false),
    step2ListenPodcast: boolean("step2_listen_podcast")
      .notNull()
      .default(false),
    step3GenerateQuiz: boolean("step3_generate_quiz")
      .notNull()
      .default(false),
    step4CaptureTopics: boolean("step4_capture_topics")
      .notNull()
      .default(false),
    step5AnimateResearch: boolean("step5_animate_research")
      .notNull()
      .default(false),
    sourcesRead: text("sources_read"),
    quizScore: text("quiz_score"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("newspaper_daily_user_date_uidx").on(
      table.userId,
      table.logDate
    ),
  ]
);

export const newspaperTopics = pgTable(
  "newspaper_topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    title: text("title").notNull(),
    category: text("category").notNull().default("Bangladesh"),
    sourcePaper: text("source_paper"),
    keyTakeaway: text("key_takeaway"),
    status: text("status").notNull().default("to_research"),
    geminiLink: text("gemini_link"),
    animationHtml: text("animation_html"),
    animationFileName: text("animation_file_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("newspaper_topics_user_date_idx").on(table.userId, table.logDate),
    index("newspaper_topics_user_status_idx").on(table.userId, table.status),
  ]
);
