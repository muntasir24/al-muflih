# 01 • Phase 1: Database Schema, FSRS-6 GK Engine & Triage Parser

## Goal
Build a rock-solid, zero-bloat persistence and spaced-repetition backend in Neon PostgreSQL 18 (`src/db/schema.ts`) and `src/lib/bcs/newspaper-*` so 300 days of daily newspaper triage, 10-Tab Thematic GK facts, and FSRS-6 GK reviews occupy **< 15 MB** of database storage over 10 full months.

---

## 1. Constants & Domain Types (`src/lib/bcs/newspaper-types.ts`)

### 1.1 The 10 Permanent BCS Thematic Tabs
Directly matching Page 17 of `Scientific 53rd BCS Study Plan.docx`:
1. `banking_macro` — Banking, Inflation & Macroeconomy
2. `constitution_governance` — Constitution, Parliament & Governance
3. `climate_energy` — Climate, Forests & Energy
4. `foreign_policy_sa` — Foreign Policy & South Asia
5. `global_geopolitics` — Global Geopolitics & Conflicts
6. `ai_ict_work` — AI, ICT & Future of Work
7. `agri_trade_ldc` — Agriculture, Trade & LDC 2029
8. `edu_health_sdgs` — Education, Health & SDGs
9. `defense_maritime` — Defense, Maritime & Internal Security
10. `quotes_articles_collocations` — Top Quotations, Constitutional Articles & Collocations

### 1.2 The 4-Phase 10-Month Escalation Matrix (`Days 1–300`)
Synced to the user's `campaignStartDate` (from `bcs_vocab_presets.campaignStartDate`, default `2027-01-01`):
- **Phase 1: Mechanics Detox (`Days 1–60` / Months 1–2)**
  - Daily Writing: `100-word Summary + 120–150-word Analytical Paragraph` (reusing 3 of 5 collocations)
  - Daily Translation: `4–5 B->E sentences + 3–4 E->B sentences`
  - Speaking Timer: `3 / 2 / 1` + `2m +AE pause`
- **Phase 2: Syntactic & Bilingual Fluency (`Days 61–150` / Months 3–5)**
  - Daily Writing: Alternate `200–250-word Letter to the Editor` (20-mark Part A format) & `Policy Analysis`
  - Daily Translation: `100–120-word B->E & E->B passage`
  - Speaking Timer: Upgrades from Month 5 (`Day 121+`) to `4 / 3 / 2` + `2m +AE pause` + `3 Viva Qs`
- **Phase 3: BCS Written & Essay Mastery (`Days 151–240` / Months 6–8)**
  - Daily Writing: `300–400-word Essay Body Section` or `IA Problem-Solving Memo` (Friday: full `800–1,000w Essay` in 55–60m)
  - Speaking Timer: `4 / 3 / 2` + `Viva Policy Defense`
- **Phase 4: Exam-Speed Peak & Zero-AI Transfer (`Days 241–300` / Months 9–10)**
  - Daily Writing: `50% Timed Zero-AI Mock Sections` (`1m 12s / mark` pacing) + `50% Gap Repair`
  - Speaking Timer: `15-min Strict BPSC Viva Simulation`

### 1.3 Rotating 4-Week Focused Error Categories (Kang & Han, `g = 0.68`)
Auto-suggested by week number (with manual override):
- **Week Cycle 1:** `Tense Shifts` + `Subject-Verb Agreement (3rd-person -s & missing am/is/are)`
- **Week Cycle 2:** `Spelling Traps` + `Punctuation / Comma Splices`
- **Week Cycle 3:** `Bangla-Transfer Prepositions` + `Articles & [U] Uncountable Nouns`
- **Week Cycle 4:** `Natural Collocations` + `Run-On / Fragmented Clause Structure`

---

## 2. Database Schema Additions (`src/db/schema.ts`)

Add **5 lean tables** (bringing total public tables from `14` to `19`; update `expectedTables: 19` in `src/app/api/health/route.ts`):

1. **`bcs_newspaper_daily_logs`** (Unique index on `(user_id, log_date)`)
   - `id` (uuid PK), `userId` (FK -> `user.id` cascade), `logDate` (`YYYY-MM-DD`)
   - `sessionMode`: text (`"weekday_4x45" | "friday_simulation" | "zero_day_20m"`)
   - **Block 1 fields:** `pdfName`, `englishTitle`, `englishSource`, `englishPage`, `englishTheme` (text), `englishWordCount` (int), `pass1ReadSecs` (int), `readingWpm` (int), `banglaTitle`, `banglaSource`, `banglaPage`, `banglaTheme` (text), `skipSummary` (text), `block1Done` (bool)
   - **Block 2 fields:** `collocations` (jsonb array of `{ chunkEn, meaningBn, sourceSentence?, vocabNoteId? }`), `mentorSentences` (jsonb `string[]`), `sentenceCombiningDone` (bool), `translationDone` (bool), `translationScore25` (int), `translationTrapsNote` (text), `block2Done` (bool)
   - **Block 3 fields:** `focusErrors` (jsonb `string[]`), `outlineDone` (bool), `writingTaskType` (text), `handwrittenDone` (bool), `handwrittenWordsEst` (int), `writingScore10` (doublePrecision), `weakestSentencesNote` (text), `khataLoggedDone` (bool), `block3Done` (bool)
   - **Block 4 fields:** `gkReviewsCompleted` (int, default 0), `newGkCardsCreated` (int, default 0), `shadowingDone` (bool), `speakingDrillDone` (bool), `speakingTop3Slips` (text), `vivaQaDone` (bool), `block4Done` (bool)
   - **Friday fields:** `fridayTimedWriteDone` (bool), `fridayKhataAuditDone` (bool), `fridayFlashcardCatchupDone` (bool), `fridayVivaMockDone` (bool)
   - `createdAt`, `updatedAt`

2. **`bcs_newspaper_gk_items`** (10-Tab Thematic Digital Index)
   - `id` (uuid PK), `userId` (FK), `logDate` (`YYYY-MM-DD`), `themeTab` (int `1..10`)
   - `headline` (text — short topic/law/stat label)
   - `factBullet` (text — exact stat, date, law, constitutional article)
   - `whyCausalLine` (text nullable — Elaborative Interrogation *"Why / So What?"*)
   - `sourceCitation` (text nullable — e.g. `"TBS, p. 4"`)
   - `frontPrompt` (text — active-recall question for FSRS-6)
   - `backAnswer` (text — crisp answer + stat + causal link)
   - `createdAt`, `updatedAt`
   - Indexes: `(user_id, theme_tab, created_at DESC)`, `(user_id, log_date)`

3. **`bcs_newspaper_gk_cards`** (FSRS-6 Card State Table)
   - `id` (uuid PK), `userId` (FK), `gkItemId` (FK -> `bcs_newspaper_gk_items.id` cascade)
   - `state` (int, default 0), `step` (int nullable), `stability` (doublePrecision), `difficulty` (doublePrecision)
   - `dueAt` (timestamptz), `dueStudyDay` (int nullable), **`buriedUntilStudyDay` (int nullable — set to `todayStudyDay + 1` on creation!)**
   - `lastReviewAt` (timestamptz nullable), `scheduledDays` (int), `reps` (int), `lapses` (int), `leeched` (bool), `suspended` (bool)
   - `createdAt`, `updatedAt`
   - Index: `(user_id, suspended, state, due_study_day, due_at)`

4. **`bcs_newspaper_gk_revlogs`** (Full Undo-Capable Review Ledger)
   - Mirrors `bcs_vocab_revlogs` 1:1 (`cardId`, `gkItemId`, `logDate`, `rating`, `*Before` snapshot fields, `elapsedDays`, `scheduledDays`, `scheduledSecs`, `stabilityAfter`, `difficultyAfter`, `reviewDurationMs`).

5. **`bcs_newspaper_monthly_audits`** (Monthly 90-Min Zero-AI Scorecard)
   - `id` (uuid PK), `userId` (FK), `auditMonth` (`YYYY-MM`, unique per user), `auditDate` (`YYYY-MM-DD`)
   - `unseenReadingWpm` (int), `errorsPer100Words` (doublePrecision), `timedEssayWords55m` (int), `speaking60sSlips` (int), `delayedGkRecallPct` (doublePrecision), `notes` (text)
   - `createdAt`, `updatedAt`

---

## 3. FSRS-6 GK Scheduling Rules (`src/lib/bcs/newspaper-server.ts`)

1. **Shared Engine:** Uses `AnkiFSRS6Scheduler` from `src/lib/bcs/fsrs6.ts` with `desiredRetention = 0.88` (the research sweet spot for atomic GK facts, yielding ~94% exam-day recall), `learningStepsSecs = [60, 600]`, `relearningStepsSecs = [600]`, `timezone = settings.timezone`, `rolloverHour = settings.dayCutoffHour` (4 AM), and `createDeterministicLoadBalancer`.
2. **Hard Zero-Same-Day Quizzing Enforcement:**
   - When GK items are imported/created on `todayStudyDay`, their `bcs_newspaper_gk_cards.buriedUntilStudyDay` is set to **`todayStudyDay + 1`**.
   - In Block 4 (Minutes 135–145), the due queue strictly excludes cards where `buriedUntilStudyDay > todayStudyDay`. Today's news is **never** quizzed today; it enters tomorrow's Day-1 queue automatically!
3. **1-Paste Gemini Neon Triage Parser (`src/lib/bcs/newspaper-parser.ts`):**
   - Extracts the structured JSON block inside `---AL-MUFLIH-IMPORT--- ... ---END-AL-MUFLIH-IMPORT---` (or fenced ` ```json `) from Gemini 4 Neon's `/bcs-news-triage` output.
   - Validates and sanitizes with Zod (tolerating minor markdown formatting quirks) and returns a clean preview of:
     - Ranked #1 English Anchor Editorial + #1 Bangla Complement
     - Skip/Duplicate summary
     - Up to 12 Cited GK Facts (pre-mapped to Thematic Tabs `1–10` with active-recall Q&A pairs and `"Why?"` prompts)
     - 5 Bilingual Collocations + 2 Mentor Sentences

---

## 4. API Routes (`src/app/api/bcs/newspaper/...`)

All guarded by `getApiOwner()` (`OWNER_EMAIL` lock):
- `GET /api/bcs/newspaper/workspace` — Full workspace payload (today's log, campaign phase, due GK FSRS-6 queue + 4-button previews, `canUndoToday`, 10-Tab GK counts & items, recent trend stats, monthly audits).
- `PATCH /api/bcs/newspaper/daily-log` — Debounced optimistic upsert for today's (or selected date's) 4-block checklist, timers/WPM, collocations, scores, and survival mode toggles.
- `POST /api/bcs/newspaper/gk-items` — Bulk or single insert of GK bullets + `"Why?"` lines -> auto-creates `bcs_newspaper_gk_cards` buried until `todayStudyDay + 1`.
- `PATCH / DELETE /api/bcs/newspaper/gk-items/[id]` — Edit fact, `"Why?"` line, Thematic Tab, or delete item.
- `POST /api/bcs/newspaper/gk-review` & `POST /api/bcs/newspaper/gk-review/undo` — Grade FSRS-6 GK card (`1..4`) with load balancer + 1-click Undo.
- `POST /api/bcs/newspaper/monthly-audit` — Save/update a Monthly Zero-AI Scorecard entry.
- `GET /api/bcs/newspaper/export` — Download 10-Tab Thematic Khata (`JSON` / Markdown print sheet) or GK `revlogs.csv`.
- `POST /api/bcs/newspaper/reset` — Testing reset (`scope: "today"` or `scope: "all"`).
