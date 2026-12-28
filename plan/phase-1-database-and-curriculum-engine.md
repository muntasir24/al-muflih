# Phase 1: Database Schema & 43-Week Pedagogical Engine

## Goal
Create a lean, zero-bloat PostgreSQL persistence layer in `src/db/schema.ts` and encode the complete 43-week NCTB + BPSC syllabus, 4-Code (`K/C/S/T`) spaced spiral, and scoring/triage rules into `src/lib/bcs/`.

---

## 1. Database Schema Additions (`src/db/schema.ts`)

Add **4 lean tables** (bringing total public tables from `20` to `24`; update `expectedTables: 24` in `src/app/api/health/route.ts` and landing badge):

### 1.1 `bcs_math_daily_logs` (Unique per `(userId, logDate)`)
Tracks the daily 60-minute weekday loop, Friday 3-hour consolidation engine, or 15-minute emergency survival floor:
- `id`: `uuid` PK
- `userId`: `text` FK -> `user.id` (`onDelete: "cascade"`)
- `logDate`: `text` (`YYYY-MM-DD`)
- `sessionMode`: `text` — `"weekday_60m" | "friday_3h" | "emergency_15m"` (auto-defaults by day of week: Friday -> `"friday_3h"`, Sat–Thu -> `"weekday_60m"`)
- `dailyRole`: `text` — `"math_core" | "math_written" | "ma_focus" | "math_ma_mix" | "friday_engine"` (auto-mapped: Sat/Tue=`math_core`, Sun/Wed=`math_written`, Mon=`ma_focus`, Thu=`math_ma_mix`, Fri=`friday_engine`)
- `weekNumber`: `integer` (`1..43`)
- `activeTopicTitle`: `text`
- **Block 1 (Min 0–10 — Automaticity / Blank-Sheet Formula Spiral):**
  - `warmupKind`: `text` (`"fluency_bootcamp" | "blank_sheet_formulas"`)
  - `warmupScoreNote`: `text` (e.g., `"18/20 mental drills"` or `"Recalled Log + AP/GP sheets"`)
  - `formulasReviewedCount`: `integer` (default `0`)
  - `block1Done`: `boolean`
- **Block 2 (Min 10–30 — Backward-Faded NCTB Acquisition / MA Schematic Rule):**
  - `fadingStep1WorkedDone`: `boolean` (studied 2 NCTB worked examples & explained aloud)
  - `fadingStep2Last1CoveredDone`: `boolean` (covered final step)
  - `fadingStep3Last2CoveredDone`: `boolean` (covered last 2 steps)
  - `fadingStep4ColdWrittenDone`: `boolean` (solved 2 fresh items cold with full Written `দেওয়া আছে / প্রশ্নমতে` steps)
  - `videoCapRespected`: `boolean` (default `true`, ≤15m video cap guardrail)
  - `block2Done`: `boolean`
- **Block 3 (Min 30–50 — Interleaved Timed Practice, Zero Calculator):**
  - `interleavedCount`: `integer` (target `6–8` Math/MA or `20` Mon MA / `15` Thu MA sprint)
  - `interleavedCorrect`: `integer`
  - `interleavedDurationSecs`: `integer`
  - `noCalculator StrictlyHonored`: `boolean` (`noCalculatorHonored`, default `true`)
  - `writtenFiveMarkDone`: `boolean` (mandatory on Sun & Wed: 1 full 5-mark Written solution in ≤12m)
  - `block3Done`: `boolean`
- **Block 4 (Min 50–60 — 4-Code `K/C/S/T` Error Logging & Self-Explanation):**
  - `dueErrorsResolvedCount`: `integer` (default `0`)
  - `newErrorsLoggedCount`: `integer` (default `0`)
  - `formulaSheetUpdated`: `boolean` (default `false`)
  - `block4Done`: `boolean`
- **Friday 3-Hour (180m) Engine Checkpoints:**
  - `fridayErrorPurgeDone`: `boolean` (`40m` week's `D+1/4/12/28` error zero-out)
  - `fridayMockDone`: `boolean` (`90–120m` timed Preli set or full Written simulation)
  - `fridayPostMortemDone`: `boolean` (`40–50m` deep `K/C/S/T` audit + next week's NCTB setup)
- `notes`: `text`
- `createdAt`, `updatedAt`: `timestamp`

### 1.2 `bcs_math_error_items` (Indexed on `(userId, isMastered, nextDueLogDate)`)
Powers **two** spaced retrieval loops (`D+1 -> D+4 -> D+12 -> D+28 -> +30d`):
1. **4-Code (`K / C / S / T`) Problem Error Vault** (re-solve cold on paper).
2. **1-Page Formula & Theorem Blank-Sheet Recall Cards** (Months 3–10 Block 1 warm-up).
- `id`: `uuid` PK
- `userId`: `text` FK -> `user.id`
- `itemKind`: `text` — `"error_problem" | "formula_sheet"` (default `"error_problem"`)
- `createdLogDate`: `text`
- `syllabusCluster`: `text` — `"c1_arithmetic" | "c2_algebra" | "c3_exp_log_series" | "c4_geometry_trig_coord" | "c5_sets_comb_prob_stats" | "ma1_verbal" | "ma2_numerical" | "ma3_problem_solving" | "ma4_spatial_abstract" | "ma5_mechanical" | "ma6_spelling_lang"`
- `errorCode`: `text` — `"K" | "C" | "S" | "T"` (`K`=Knowledge/Formula Gap, `C`=Concept/Strategy Misselection, `S`=Speed/Sign/Calculation Slip, `T`=Trap/Misread)
- `sourceRef`: `text` (e.g., `"50th Preli"`, `"47th Written Q6(a)"`, `"NCTB Gen Math Ch 4"`)
- `problemCue`: `text` (exact question or formula-sheet prompt to re-solve cold without seeing solution)
- `selfExplanation`: `text` (mandatory 1-sentence reason why first approach failed + trigger clue)
- `correctStrategy`: `text` (hidden clean Written derivation cue / formula / shortcut-break rule)
- `timeTakenSecs`: `integer` (flags slow `>150s` Preli or `>390s` Written sub-part)
- `intervalStage`: `integer` (`0..4` mapping to `[1, 4, 12, 28, 30]` days)
- `nextDueLogDate`: `text` (`YYYY-MM-DD`)
- `cleanSolveCount`: `integer` (tracks the Month 9–10 **"3 Clean Solves on Separate Days"** purge standard!)
- `isRedStarred`: `boolean` (pins stubborn items for Week 43 Final 7-Day review)
- `isMastered`: `boolean`
- `lastPracticedDate`: `text`
- `createdAt`, `updatedAt`: `timestamp`

### 1.3 `bcs_math_week_progress` (Unique per `(userId, weekNumber)`)
Tracks completion across the **43-Week NCTB + MA Ladder** & **20 Core Geometry Theorems**:
- `id`: `uuid` PK
- `userId`: `text` FK -> `user.id`
- `weekNumber`: `integer` (`1..43`, plus `101..120` reserved or separate JSON/flag for the 20 Core Geometry Theorems)
- `nctbCompleted`: `boolean`
- `maCompleted`: `boolean`
- `formulaPageCreated`: `boolean`
- `deliverableDone`: `boolean`
- `theoremsChecklist`: `jsonb` (`Record<string, boolean>` stored on week 21 or user level for the 20 Core Geometry Theorems)
- `notes`: `text`
- `updatedAt`: `timestamp`

### 1.4 `bcs_math_mock_logs` (Indexed on `(userId, mockDate)`)
Tracks **Day-1 Ungraded 50th BCS Diagnostic**, **Friday Timed Mocks**, and the **4 Phase Exit Gates**:
- `id`: `uuid` PK
- `userId`: `text` FK -> `user.id`
- `mockDate`: `text` (`YYYY-MM-DD`)
- `mockKind`: `text` — `"day1_diagnostic" | "phase1_gate" | "month3_checkpoint" | "phase2_gate" | "phase3_gate" | "friday_preli_35" | "friday_written_half" | "friday_written_full_3h" | "written_ma_50"`
- `title`: `text`
- `preliMathCorrect`, `preliMathWrong`, `preliMathBlank`: `integer` (out of 20)
- `preliMaCorrect`, `preliMaWrong`, `preliMaBlank`: `integer` (out of 15)
- `preliNetScore35`: `doublePrecision` (auto-computed: `correct - 0.5 * wrong`)
- `writtenMathScore50`: `doublePrecision` (out of 50)
- `writtenMaCorrect`, `writtenMaWrong`: `integer` (out of 50 -> `writtenMaNet50`)
- `durationMins`: `integer`
- `calculatorRuleHonored`: `boolean`
- `blindGuessesCount`: `integer` (audits violation of the `0 or 1 option eliminated = leave blank` rule!)
- `kcstReflection`: `text`
- `createdAt`: `timestamp`

---

## 2. Core Pedagogical Modules (`src/lib/bcs/`)

### 2.1 `src/lib/bcs/math-types.ts`
- TypeScript types & constants for:
  - **4 Phases (`MATH_PHASES`):**
    - *Phase 1 (Weeks 1–8 / Months 1–2):* Foundational Remediation & Anxiety Reset (NCTB Classes 6–8, 2026 Ed).
    - *Phase 2 (Weeks 9–26 / Months 3–6):* Core Preli + Written Engine (NCTB Class 9–10 Gen Math + 35th–50th BCS).
    - *Phase 3 (Weeks 27–34 / Months 7–8):* Written-Specific & Higher Math Mastery (Class 9–10 Higher Math + Gen Math Trig Ch 9–10 + HSC 1st Paper Ch 5 + Mechanical Reasoning & IndiaBIX).
    - *Phase 4 (Weeks 35–43 / Months 9–10):* Interleaved Consolidation, Speed Calibration & Full 3-Hour Mocks.
  - **6 Unified Syllabus Clusters (`MATH_SYLLABUS_CLUSTERS`)** + **6 Official Mental Ability Domains (`MA_DOMAINS`)** with exact schematic techniques & verified 35th–51st BCS archetypes.
  - **4-Code Error Taxonomy (`KCST_CODES`):** `K`, `C`, `S`, `T` with bilingual labels and mandatory repair actions.
  - **Spaced Spiral Constants:** `MATH_SPIRAL_DAYS = [1, 4, 12, 28, 30] as const`.
  - **Phase Exit Gates (`MATH_EXIT_GATES`):** Exact passing thresholds (`Wk 1 Baseline`, `Wk 8 Gate`, `Wk 15 M3 Check`, `Wk 26 Gate`, `Wk 34 Gate`, `Wk 42 Peak`).
  - **20 High-Yield BCS Geometry Theorems (`CORE_20_THEOREMS`)** for Weeks 21–23 Sketchbook.
  - **Fluency Boot Camp Decks (`FLUENCY_BOOTCAMP_DRILLS`):** Rapid mental prompts (`12–20` tables, `1–30²`, `1–15³`, primes `1–100`, fractions `1/3..1/16` to `%`, `A=1..Z=26` + reverse `27-n`, Mirror `AHIMOTUVWXY` / Water `BCDEHIKO`, exact trig `0°..90°` & `√2 ≈ 1.414, √3 ≈ 1.732`).

### 2.2 `src/lib/bcs/math-curriculum.ts`
- All **43 weeks** encoded verbatim from Section 5 of `Strategy/53rd BCS Math Mastery Strategy.docx` (`weekNumber`, `phaseNumber`, `monthsLabel`, `mathFocusEn`, `mathFocusBn`, `maFocusEn`, `maFocusBn`, `deliverableEn`, `nctbChapters`, `syllabusClusters`).
- Helper `computeMathCampaignState(campaignStartDate, todayLogical)` returning current `campaignDay`, `weekNumber (1..43)`, active `Phase`, today's `dailyRole` (Sat–Fri), and recommended interleaved review clusters from *prior* completed weeks!
