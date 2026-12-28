# 02 • Phase 2: Database Schema, Personal Viva Profile & Spaced Spoken Error Engine

## Goal
Build a lean, rock-solid Neon PostgreSQL 18 backend (`src/db/schema.ts` + `src/lib/bcs/speaking-*` + `src/app/api/bcs/speaking/*`) that powers all 7 evidence-based mechanisms from `Strategy/BCS Viva English AI Strategy.docx`, supports the **1-Pass Self-Repair** Neon workflow, auto-personalizes prompts via your **Editable Viva Profile**, and occupies **< 5 MB** across 300 days.

---

## 1. Drizzle PostgreSQL 18 Schema Additions (`src/db/schema.ts`)

### 1.0 Editable Viva Personal Profile on `user_settings`
Add one typed JSONB column on existing `userSettings` (zero extra query on page load via `getOwnerWithSettings()`!):
- `bcsVivaProfile`: `jsonb("bcs_viva_profile").$type<{ honorsSubject?: string; degreeTitle?: string; homeDistrict?: string; firstCadre?: string; secondCadre?: string }>()`
  - Defaults cleanly in UI when empty (e.g. `"your Honors subject"`, `"your home district"`, `"BCS Administration"`, `"BCS Police / Foreign Affairs"`), and the moment you save your real details in Tab 02, **every Live, Viva Board, 60s Standing Speech, and STAR prompt personalizes automatically**!

### 1.1 `bcs_speaking_daily_logs` (Unique index on `(user_id, log_date)`)
Tracks each day's 25–30 minute session across Weekday, Day 6 Audio Lab, Day 7 Interleaved Rapid-Fire, and 5m Minimum Viable Day (MVD) modes:
- `id` (`uuid` PK), `userId` (`text` FK → `user.id` cascade), `logDate` (`text`, `YYYY-MM-DD`)
- `sessionMode` (`text`, default `"weekday_30m"` — `"weekday_30m" | "day6_audio_lab" | "day7_interleaved" | "mvd_5m"`)
- `comfortRung` (`integer`, `1..5` — tracks current Introvert Desensitization Rung)
- `vivaDomain` (`text` — `"personal_cadre" | "star_competency" | "home_district" | "constitution_liberation" | "economy_global" | "ethics_crisis" | "impromptu_speech"`)
- `topicTitle` (`text` — auto-suggested from weekly BCS syllabus or pulled in 1 click from today's Newspaper `#1 English Editorial`)
- `threeBulletCues` (`jsonb` `$type<string[]>()` — max 3 short English noun cues prepared during the 2m introvert buffer)
- **Step 0 (3m Spaced Error & Frame Warm-Up):**
  - `spacedErrorsReviewed` (`integer`, default `0`)
  - `rescueFrameId` (`text` — which of the 5 Officer Rescue Frames was practiced aloud today)
  - `warmupDone` (`boolean`, default `false`)
- **Step 1 (4m Capped Prosodic Shadowing):**
  - `shadowingSource` (`text` — `"bbc_news" | "notebooklm_bcs" | "daily_star"`)
  - `shadowingPasses` (`integer`, default `0` — capped at `4–5` passes)
  - `shadowingSecs` (`integer`, default `0`)
  - `shadowingDone` (`boolean`, default `false`)
- **Step 2 (15m Active Engine A Speaking):**
  - `engineSurface` (`text` — `"gemini_live_mobile"` in M1–5, `"ai_studio_live_webcam"` in M6–10)
  - `monologue321Done` (`boolean`, default `false`)
  - `liveVivaQaDone` (`boolean`, default `false`)
  - `webcamPostureActive` (`boolean`, default `false` — Phase 3–4 transfer check)
  - `banglaSwitchHandled` (`boolean`, default `false` — Phase 3–4 code-switch composure check)
  - `standingImpromptu60sDone` (`boolean`, default `false` — Day 7 & Phase 4 standing 60s talk)
  - `speakingDurationSecs` (`integer`, default `0`)
  - `speakingDone` (`boolean`, default `false`)
- **Step 3 (6m Engine B Gemini 4 Neon 1-Pass Self-Repair & 3× Motor Encoding):**
  - `neonAuditDone` (`boolean`, default `false`)
  - `spokenRepairs3xDone` (`boolean`, default `false` — spoke each corrected Officer sentence aloud 3 times!)
  - `vivaSubstanceNote` (`text` — 1-line logic/STAR/policy feedback from Neon)
- **Day 6 Raw-Audio Prosody Lab fields:**
  - `rawAudioUploadedDone` (`boolean`, default `false`)
  - `prosodyStressNotes` (`text` — word-stress / rhythm / `/f, v, z, θ, ð/` mouth-cue notes)
  - `asrMismatchCheckDone` (`boolean`, default `false`)
- `createdAt`, `updatedAt`

### 1.2 `bcs_speaking_error_items` (Expanding Spaced Spoken Error & Chunk Vault)
Implements the **Cepeda / Nakata & Suzuki expanding oral interval ladder (`Day +1 → +3 → +7 → +21 → +60 → Mastered`)**:
- `id` (`uuid` PK), `userId` (`text` FK → `user.id` cascade)
- `createdLogDate` (`text`, `YYYY-MM-DD`)
- `errorCategory` (`text` — `"sva_3rd_person" | "missing_plural" | "tense_shift" | "he_she_gender" | "missing_dummy_subject" | "preposition_article" | "wordy_bangla_idiom" | "prosody_fricatives" | "formulaic_chunk"`)
- `selfRepairHint` (`text` — 1-line prompt cue so you can test active self-repair before revealing the upgrade!)
- `originalSlip` (`text` — quoted spoken line, e.g. `"Many problem exists in rural banking"`)
- `officerUpgrade` (`text` — crisp Grade-9 officer sentence, e.g. `"Several structural bottlenecks persist in rural banking."`)
- `whyReason` (`text` — 1-line plain rule)
- `intervalStage` (`integer`, default `0` — maps to `[1, 3, 7, 21, 60]` days; stage `5` = `mastered`)
- `nextDueLogDate` (`text`, `YYYY-MM-DD` — indexed on `(user_id, is_mastered, next_due_log_date)`)
- `timesSpoken3x` (`integer`, default `0`)
- `isMastered` (`boolean`, default `false`)
- `lastPracticedDate` (`text`)
- `createdAt`, `updatedAt`

### 1.3 `bcs_speaking_viva_scripts` (Introvert Anti-Panic Identity & 15-Story STAR Matrix)
Stores **bullet-only** cues (strictly capped per bullet so you never memorize fragile paragraphs!) across **19 pre-defined slots**:
- `id` (`uuid` PK), `userId` (`text` FK → `user.id` cascade)
- `scriptKind` (`text` — `"identity"` or `"star_story"`)
- `slotCode` (`text`, unique per `(user_id, slot_code)` — `id_intro_45s`, `id_cadre_1st_2nd`, `id_home_district`, `id_honors_major` + `star_leadership_1..3`, `star_teamwork_1..3`, `star_problem_1..3`, `star_adaptability_1..3`, `star_mistake_1..3`)
- `competencyCategory` (`text` — `"identity" | "leadership" | "teamwork_conflict" | "problem_solving" | "adaptability" | "fixing_mistake"`)
- `title` (`text`)
- `cueSituation` (`text` — max 140 chars)
- `cueTask` (`text` — max 140 chars)
- `cueActions` (`text` — max 200 chars)
- `cueResult` (`text` — max 160 chars)
- `rehearsedCount` (`integer`, default `0`)
- `lastRehearsedDate` (`text`)
- `updatedAt`

### 1.4 `bcs_speaking_monthly_benchmarks` (Section 7 Objective 2-Min Metrics & Live Human SIT Mocks)
- `id` (`uuid` PK), `userId` (`text` FK → `user.id` cascade)
- `benchmarkMonth` (`text`, `YYYY-MM`, unique per `(user_id, benchmark_month)`)
- `benchmarkDate` (`text`, `YYYY-MM-DD`)
- `promptUsed` (`text`)
- `totalWords2Min` (`integer` — auto-computes `speechRateWpm = Math.round(totalWords2Min / 2)`)
- `speechRateWpm` (`integer` — Target: `110–130 WPM`)
- `midClausePauses2s` (`integer` — Target: `0–2 per 2 min`)
- `fillersPerMin` (`doublePrecision` — Target: `< 6.0 / min`)
- `errorFreeClausePct` (`doublePrecision` — Target: upward trend toward frequent error-free clauses)
- `humanMocksCompletedThisMonth` (`integer`, default `0` — Target: `1/mo` in M6–8, `2/mo` in M9–10)
- `comfortScore1To5` (`integer` — self-rated Viva calm/composure `1..5`)
- `notes` (`text`)
- `createdAt`, `updatedAt`

*(Total public tables: `16 + 4 = 20`; update `expectedTables: 20` in `src/app/api/health/route.ts`.)*

---

## 2. Core Domain Library (`src/lib/bcs/speaking-*`)

1. **`src/lib/bcs/speaking-types.ts`:**
   - **4-Phase 300-Day Roadmap (`SPEAKING_PHASES`)** synced to `bcs_vocab_presets.campaignStartDate` (`Phase 1: Days 1–60`, `Phase 2: Days 61–150`, `Phase 3: Days 151–240`, `Phase 4: Days 241–300`).
   - **5-Rung Introvert Desensitization Ladder (`INTROVERT_RUNGS`)** with plain-language descriptions & reassuring instructions for each rung.
   - **Zero-Waste Weekly BCS Syllabus Map (`WEEKLY_SPEAKING_ROTATION`)** matching Page 20 (`Sun → Sat`).
   - **The 5 Officer Formulaic Rescue Frames (`OFFICER_RESCUE_FRAMES`)** with plain labels and ready-to-speak variations.
   - **19 Pre-Scaffolded Identity + STAR Slot Templates (`VIVA_SCRIPT_TEMPLATES`)** with guiding placeholder examples so Tab 02 is never a confusing blank page!
2. **`src/lib/bcs/speaking-parser.ts`:**
   - Parses the 1-Pass `---AL-MUFLIH-SPEAKING-IMPORT--- ... ---END-AL-MUFLIH-SPEAKING-IMPORT---` JSON block from `/bcs-neon-auditor`, extracting `{ vivaSubstanceNote, errors: [{ errorCategory, originalSlip, selfRepairHint, officerUpgrade, whyReason }] }` in **1 paste**.
3. **`src/lib/bcs/speaking-prompts.ts`:**
   - Dynamically injects your saved `VivaPersonalProfile` (`honorsSubject`, `homeDistrict`, `firstCadre`, `secondCadre`) into every generated prompt (`Mobile Live 20s Kickoff Cue`, `Desktop AI Studio 3-Member BPSC Board`, `Day 7 Rapid-Fire & 60s Standing Speech`, `/bcs-neon-auditor`, `/bcs-viva-audio-coach`, `/bcs-star-architect`, and `Monthly 2m Verbatim Transcript Counter`).
4. **`src/lib/bcs/speaking-server.ts`:**
   - `loadBcsSpeakingWorkspaceData()` & `loadBcsSpeakingHubSummary()` (including live cross-module context: today's Newspaper `#1 English Editorial` headline and today's Active Vocab collocations).

---

## 3. API Routes (`src/app/api/bcs/speaking/*`)

All guarded by `getApiOwner()` and validated with `zod`:
- `GET /api/bcs/speaking/workspace` — Full workspace payload for client refresh.
- `PATCH /api/bcs/speaking/daily-log` — Debounced optimistic upsert for today's `bcs_speaking_daily_logs`.
- `PATCH /api/bcs/speaking/profile` — Saves editable `bcsVivaProfile` (`honorsSubject`, `degreeTitle`, `homeDistrict`, `firstCadre`, `secondCadre`) on `user_settings`.
- `POST /api/bcs/speaking/errors` — Imports 1–5 slips from 1-Pass `/bcs-neon-auditor` (or manual quick-add), setting `intervalStage: 0` and `nextDueLogDate: today + 1 day`.
- `PATCH /api/bcs/speaking/errors/[id]` & `DELETE /api/bcs/speaking/errors/[id]` — `"✓ Spoke 3× Aloud"` advances `intervalStage` along `[1, 3, 7, 21, 60]` → `isMastered: true` (or `"Reset to +1d"` if stumbled).
- `PATCH /api/bcs/speaking/scripts` — Saves bullet cues or increments `rehearsedCount` on any of the 4 Viva Identity or 15 STAR Competency slots.
- `POST /api/bcs/speaking/monthly-benchmark` — Upserts Month `YYYY-MM` 2-minute unseen benchmark & live human mock count.
- `GET /api/bcs/speaking/export` — Exports printable Markdown (`53rd-bcs-viva-identity-star-errors.md`) or full JSON backup.
- `POST /api/bcs/speaking/reset` — Testing controls (`scope: "today" | "all"`), keeping Module 01 Vocab and Module 02 Newspaper completely safe.
