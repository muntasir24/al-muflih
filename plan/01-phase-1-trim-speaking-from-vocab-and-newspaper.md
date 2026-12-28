# 01 • Phase 1: Clean Removal of Speaking from Vocabulary (`45m`) & Newspaper (`90m`)

## Goal
Surgically extract all duplicated speaking, shadowing, `3/2/1` monologue, and Viva drills out of **Module 01 (`/bcs/vocab`)** and **Module 02 (`/bcs/newspaper`)**—while updating **every instruction banner, step guide, progress pill, and rulebook** in both modules so there is zero confusion and every section clearly guides the user.

- **Module 01 (`/bcs/vocab`)** drops from **`60 min/day (4 strands)` → `45 min/day (3 blocks)`** focused 100% on FSRS-6 lexical retention, Note Khata/Word-Family/Syn-Ant mastery, and original BCS Written sentence construction.
- **Module 02 (`/bcs/newspaper`)** drops from **`120 min/day (4 × 30m)` → `90 min/day (3 × 30m)`** focused 100% on PDF triage, Top-2 editorial reading speed, collocations, B↔E translation, phone-down handwritten essays, and the physical 10-Tab GK Khata.
- **Zero Data Loss:** Existing PostgreSQL columns (`shadowing_done`, `monologue_321_done`, `block4_done`, etc.) stay intact in `src/db/schema.ts` with safe defaults so historical rows and backups never break.

---

## 1. Trimming Module 01: Vocabulary (`60m → 45m`, `src/lib/bcs/*` & `src/components/bcs/vocab/*`)

### 1.1 Recalibrating Phase Time Splits (`src/lib/bcs/types.ts`)
Update `BCS_PHASES` `minutesSplit` from 4 keys (`lfl, mfi, mfo, fd = 60m`) to **3 focused blocks totaling `45 min/day`** (`fd: 0` kept only for type safety if needed):
- **Phase 1 (Days 1–90 • Core NGSL):** `13m` FSRS-6 & Upload + `14m` Note Khata & Family + `18m` Original BCS Sentences = **`45m`**
- **Phase 2 (Days 91–180 • AWL & Roots):** `16m` FSRS-6 & Upload + `13m` Note Khata & 14d+ Syn/Ant + `16m` Original BCS Sentences = **`45m`**
- **Phase 3 (Days 181–240 • PYQ & Daily Star):** `18m` FSRS-6 & Upload + `12m` Note Khata & 14d+ Syn/Ant + `15m` Original BCS Sentences = **`45m`**
- **Phase 4 (Days 241–270 • Consolidation):** `16m` FSRS-6 & Leech Repair + `12m` Note Khata & Syn/Ant + `17m` Original BCS Sentences = **`45m`**
- **Phase 5 (Days 271–300 • Exam Peak):** `12m` FSRS-6 Maintenance (0 new) + `11m` Syn/Ant Recall + `22m` Timed Written Usage Sentences = **`45m`**

### 1.2 User-Friendly UI, Instructions & Server Updates in `/bcs/vocab`
1. **`src/components/bcs/vocab/VocabWorkspace.tsx`:**
   - Update page heading to **`"53rd BCS Vocabulary, Note Khata & Sentences"`** (`45 Min / Day`).
   - Add a **clear 3-Step Daily Flow Instruction Strip** (`Show / Hide Step Guides`, ON by default) right above the tabs explaining in plain EN/বাংলা:
     - *Step 1 (`13–18m`):* Clear due FSRS-6 flashcards first, then upload today's 8–9 Khata words.
     - *Step 2 (`12–14m`):* Copy today's words into your physical Note Khata & test 14d+ Synonyms/Antonyms.
     - *Step 3 (`15–18m`):* Write 4 Bangladesh-context sentences, check with Gemini, and handwrite the corrected line once.
     - Includes a clean link pill: **`Speaking & Viva moved to Module 03 (/bcs/speaking) →`**.
   - Update top progress strip from **4 pills → 3 pills (`grid-cols-1 sm:grid-cols-3`)**:
     1. `01 FSRS-6 Reviews (${phase.minutesSplit.lfl}m)`
     2. `02 Note Khata & 14d+ Syn (${phase.minutesSplit.mfi}m)`
     3. `03 BCS Sentences (${phase.minutesSplit.mfo}m)`
   - Rename Tab 01 button to **`"01 • Daily 45m Study"`** and Weekend toggle to **`"Weekend Written Drill"`**.
   - Update `src/app/bcs/vocab/loading.tsx` subtitle to `"Loading your 45-minute vocabulary workspace..."`.
2. **`src/components/bcs/vocab/FourStrandsRoutine.tsx`:**
   - Delete **Strand 4 (`SHADOWING & 3/2/1 SPEAKING`)** completely.
   - Add clear `Step 1 → Step 2` plain-language instruction boxes inside **Block 2 (Note Khata & 14d+ Syn/Ant)** and **Block 3 (Original BCS Sentences)** so each block tells you *exactly* what to do on screen and on paper.
   - In **Weekend Swap (`isWeekendSwap`)**: remove the `15M MOCK VIVA` card and present a clear, guided **`25–30M BCS WRITTEN CONSOLIDATION DRILL`** (`Step 1: Pick Summary, Paragraph, or 5-Line Translation` → `Step 2: Write draft` → `Step 3: Copy AI Examiner Prompt`).
3. **`src/components/bcs/vocab/FsrsStatsAndSettingsTab.tsx`:**
   - Replace Master Outcome Meter #4 (`SPOKEN FLUENCY`) with **`MATURE MEMORY (S ≥ 21D)`** (`stats.matureCardsCount` mature cards · `stats.leechCount` leech alerts · `stats.totalReviewsAllTime` total reviews) + add a clear 1-line explanation under the 14-Day Forecast & Retention Slider so settings are self-explanatory.
4. **`src/components/bcs/vocab/SimpleRulebookTab.tsx`:**
   - Update banner to **`"Your Simple 45-Minute Daily BCS Vocabulary Rulebook"`** (`300 DAYS • 45M / DAY`).
   - Rewrite Section 01 into **3 Crystal-Clear Steps** (removing Step 4 Speaking) + add a dedicated callout box pointing spoken fluency & BPSC Viva training to **`Module 03: English Speaking & Viva (/bcs/speaking)`**.
   - Update Weekend Swap box (`15–18m Flashcards + 25–27m Written Drill`), Section 04 L1 traps, and Section 06 Roadmap table (`45m Split`).
5. **`src/lib/bcs/vocab-server.ts` (`loadBcsHubSummary`):**
   - Compute `strandsDone` out of **`3`** (`strandsTotal: 3`).

---

## 2. Trimming Module 02: Newspaper (`120m → 90m`, `src/lib/bcs/newspaper-*` & `src/components/bcs/newspaper/*`)

### 2.1 Updating Session Mode & Block Counts (`newspaper-types.ts` & `newspaper-server.ts`)
- Weekday protocol becomes **`3 × 30m = 90 Minutes (1.5 Hours / Day)`**:
  - **Block 1 (`Min 0–30`):** Gemini 4 Neon `/bcs-news-triage` + Top-1 English Editorial (3-Pass Read + WPM) + Top-1 Bangla Policy Op-Ed.
  - **Block 2 (`Min 30–60`):** 5 Bilingual Collocations (+ 1-click `+ Send to Vocab` FSRS-6 bridge) + 2 Mentor Sentences + Sentence Combining + 12m Contrastive B↔E Translation (`/bcs-translator-mentor`).
  - **Block 3 (`Min 60–90`):** 3m 4-Line Blueprint + 15m Phone-Down Handwritten Draft (`/bcs-writing-coach` on 2 weekly grammar errors) + 5m Physical 10-Tab Binder Khata update.
- **Database Compatibility:** `normalizeSessionMode` accepts both legacy `"weekday_4x30"` and `"weekday_3x30"`; `blocksTotal` becomes **`3`** for weekday (`block1Done + block2Done + block3Done`), **`3`** for Friday Zero-AI (`fridayTimedWriteDone + fridayKhataAuditDone + fridayCollocationRepairDone`), and **`2`** for `10m Zero-Day` (`pass1Done + khataLoggedDone`).

### 2.2 User-Friendly UI, Instructions, Scorecard & Rulebook Updates in `/bcs/newspaper`
1. **`src/components/bcs/newspaper/DailyNewspaperCockpit.tsx`:**
   - **Weekday Mode:** Delete **Block 4 (`Min 90–120 • Shadowing & Gemini Live`)** completely. Update the top **"HOW YOUR 90-MINUTE (3×30M) WORKFLOW WORKS"** guide strip to show 3 clear cards (`1. Thread 1 PDF Triage & Top-2 Read`, `2. Pen Translation & Collocations`, `3. Phone-Down Writing & 10-Tab Khata`) + a direct link pill to `/bcs/speaking` for daily speaking.
   - **Zero-Day Mode (`15m → 10m Newspaper Zero-Day`):** Replace `10m Speaking Survival` with **`Step 2 (5m): Jot 1 Evergreen Fact or 2 Collocations in Khata`** alongside `Step 1 (5m): Unseen Editorial Gist Read + WPM`.
   - **Friday Zero-AI Mode (`2h → 95m Friday Consolidation`):** Remove Card 4 (`Viva Mock`), leaving 3 clearly instructed written/GK blocks (`50m Timed Handwritten Test` + `25m Physical 10-Tab Khata Review` + `20m 5-Sentence Collocation Repair`).
2. **`src/components/bcs/newspaper/NewspaperWorkspace.tsx` & `src/app/bcs/newspaper/loading.tsx`:**
   - Update badge to **`3×30M (90M/DAY) · GEMINI 4 NEON TUTOR`** and title to **`"53rd BCS 90-Min Newspaper, B↔E Translation & Freehand Writing"`**.
   - Update progress strip to **3 pills** (`01 Input & Triage (30m)`, `02 Cols & Translation (30m)`, `03 Writing & Khata (30m)`), Tab 01 label to **`"01 • Daily 90m Cockpit"`**, Zero-Day button to **`"10m Zero-Day"`**, and Friday button to **`"Friday 95m Zero-AI"`**.
3. **`src/components/bcs/newspaper/NewspaperScorecardTab.tsx` & `newspaper-types.ts`:**
   - Update Outcome Meter #4 to **`PHYSICAL 10-TAB KHATA`** (`stats.khataDaysLogged` days · `stats.fridayMocksCompleted/43` Friday tests).
   - Keep `MONTHLY_ZERO_AI_TARGETS` & Monthly Audit form focused on the **4 pure Reading/Writing/Khata metrics** (`Unseen WPM`, `Errors/100w`, `55m Essay Words`, `Khata Facts Cited`), adding a friendly note pointing spoken fluency testing to `/bcs/speaking → Tab 03 (2-Min Viva Benchmark)`.
4. **`src/components/bcs/newspaper/NewspaperRulebookTab.tsx` & `newspaper-prompts.ts`:**
   - Update Rulebook title & visual flowchart to **`"Simple 90-Minute (3×30m) Newspaper & 2-Thread Rulebook"`** (9 steps across Thread 1 = PDF Triage & Thread 2 = Translation/Writing Coach; zero Gemini Live inside Newspaper).

---

## 3. Cross-App Hub, Dashboard & Landing Sync (`src/app/dashboard/page.tsx`, `src/app/bcs/page.tsx`, `LandingShowcase.tsx`)
- **`/dashboard` (Mission 02 Card):** Header `02 • 53RD BCS STUDY (45M VOCAB + 90M NEWS + 30M SPEAKING)`, 4 clear stat tiles (`DUE VOCAB`, `45M VOCAB (x/3)`, `90M NEWS (x/3)`, `30M SPEAKING (x/4)`), and 3 primary buttons (`45m Vocab`, `90m Newspaper`, `30m Speaking`).
- **`/bcs` Study Hub:** Show **3 Active Modules** in clear daily order with plain 1-sentence instructions on each card:
  - **Module 01 • Active (`45 Min / Day`):** English Vocabulary, Note Khata & BCS Sentences (`/bcs/vocab`)
  - **Module 02 • Active (`90 Min / Day`):** Newspaper Triage, B↔E Translation & Freehand Writing (`/bcs/newspaper`)
  - **Module 03 • Active (`25–30 Min / Day`):** English Speaking & BPSC Viva Engine (`/bcs/speaking`)
  - Renumber upcoming syllabus modules cleanly (`04` through `08`).
