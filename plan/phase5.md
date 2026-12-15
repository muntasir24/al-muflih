# Plan • Phase 5: BCS Scientific Vocabulary Engine (Part A — Single/Bulk Auto-Managed FSRS Queue, Roots, Leech Rescue & `-0.50` Mock)

> **Session Prompt:** `"Read plan/phase5.md and implement Phase 5 end-to-end. Verify with typecheck, lint, and build."`
> **Target Focus:** **BCS Preliminary (30m English) + BCS Written Foundation** · **Dedicated 60-Min/Day (`1 Hour`) Budget** · `$0/month` · Non-destructive DB changes · Replaces empty `/resources` TopNav tab with **`Vocab` (`/vocab`)**.
> **Independence:** Can be implemented **independently at any time** (even before Phases 1–4 to start your 6-month FSRS compounding clock right away!).

---

## 1. Scientific Foundation & Dedicated 1-Hour (`60-Min/Day`) Math
Grounded directly in `Scientific Vocabulary Retention for BCS.docx`:
- **Why `20 new items/day` is the 1-Hour Sweet Spot (`3,600` items in 6 months):**
  - Per the FSRS renewal simulation in `Scientific Vocabulary Retention for BCS.docx`, encoding **`20 new items/day`** (`45s` per new card, `9s` per due review, `90%` desired retention) banks **`600 items/month` (`3,600` in 6 months; `7,300` in 12 months)** while Month-6 FSRS card time stabilizes at **`~32.7 min/day`** (`15 min` new + `~17.7 min` for `~118` due reviews).
  - Inside your **dedicated 60-minute daily budget**, that leaves **`20 full minutes/day`** for Stage-2 Written Output / Editorial & Bulk Intake (Phase 6) and **`7–8 minutes` before sleep** for overnight consolidation (`32m + 20m + 8m = 60 min/day`).
- **100% Automatically Managed Single & Bulk Upload ("Dump & Forget Drip Queue"):**
  - Whether you add **1 single word** on the fly or **bulk-upload 200+ words at once** (from a Digest chapter, past paper PDF, or `.csv`/`.txt` list), the system **never dumps 200 cards on you in one day** and **never lets synonyms collide on the same day**:
    1. **Priority Intake Buffer:** Your Single/Bulk uploaded items enter `fsrsState = 0` with `sourcePriority = 1` (**Your Uploads First**), automatically ahead of the Pre-Seeded BCS Starter Deck (`sourcePriority = 2`). When your uploaded buffer empties, it seamlessly falls back to the Starter Deck so you never miss a day.
    2. **Auto-Synonym Separation (`Waring 1997 / Nakata & Suzuki 2019`):** Even if you bulk-paste a book list containing 8 synonyms in a row (`frugal, thrifty, parsimonious, stingy...`), the daily drip scheduler automatically scatters synonyms across **separate weeks (`min 7-day gap`)** and mixes Parts of Speech (`v. + n. + adj. + idiom + prep. + spelling`) so you avoid the `25%` synonym cross-confusion penalty!
    3. **Auto-Workload Governor (60-Min Cap Protector):** Automatically monitors your due FSRS queue every morning. If due reviews ever spike (e.g. `>135` due after a busy day), it temporarily trims today's new-word drip (e.g. `20 → 10`) so your card block stays near `~32–35 min` and total vocab time **never breaches 60 minutes**—then auto-restores `20/day` once due reviews normalize!
- **Additional Built-In Cognitive Guardrails (100% Matched to `Scientific Vocabulary Retention for BCS.docx`):**
  - **Card A (Productive Contextual Cloze) + Optional Card B (Receptive Nuance & Register Check):** Card A prompts `Sentence Blank + [Bangla Gloss + Brief Hint] → Produce English Word`; for hard Prelims look-alike words (once `stability >= 3d` or flagged hard), optional **Card B** tests `English Word in Short Phrase → Recall Bangla Meaning, POS, Usage Register Note (e.g. "strictly for negative problems — never 'exacerbate happiness'"), & Opposite Concept` (Step 3 Table of `.docx`).
  - **Auto `"Type Exact Spelling"` on Spelling Traps** + fast **1-tap Flip (`Space` + `1/2/3/4`)** with **Failed-Guess Priming prompt** (*Kornell, Hays, & Bjork 2009*: attempt spoken recall before flipping) and **20-Card Block Lag** (*Nakata & Webb 2016*: missed `Again` cards re-appear after a 15–20 card lag, never 5 seconds later).
  - **Exact Anki/FSRS Step 2 Discipline:** `desiredRetention = 0.90` (`0.88–0.90` sweet spot, never `95%+`), **`maxReviews = 9999` (zero artificial review ceiling)**, short learning (`10m`) & relearning (`15m`) steps, and UI micro-guidance so **`Easy` is pressed ONLY for instant effortless recall**.
  - **7-Day Synonym Lock:** Hides the card's Synonym/Antonym Contrast Box until `stability >= 7 days`.
  - **Verified Etymology Rule:** AI & starter root breakdowns strictly verify real bound Latin/Greek roots and reject false etymologies (e.g., never mistaking `un-` in `uncle` for a negative prefix).
  - **Surgical Leech Rescue (`lapses >= 4–6`, Tag-Only — never auto-deletes/suspends) & 14-Day Pre-BCS Taper (`0 New/Day`).**

---

## 2. Navigation & System Integration
1. **TopNav Replacement (`src/components/shell/TopNav.tsx`):**
   - Replace `{ href: "/resources", label: "Resources", bn: "রিসোর্স" }` in `NAV_LINKS` with `{ href: "/vocab", label: "Vocab", bn: "ভোকাব" }` (keep `/resources` route redirecting cleanly to `/vocab`).
2. **`/dashboard` Summary Integration (`src/app/dashboard/page.tsx`):**
   - Live **BCS Vocab FSRS Strip / Card**: `Due: X · Today's Drip: Y/20 · Queued Uploads: Q · Mature (7d+): Z`.
3. **`/ibadah` Night Routine Hook (`src/components/ibadah/IbadahWorkspace.tsx`):**
   - Beside bedtime *Surah Al-Mulk*, show a compact pill whenever today's new words haven't had their pre-sleep pass yet: **`🌙 8-Min Pre-Sleep Vocab Pass (20 words) →`**.
4. **Study Rating Graph & Heatmap (`src/lib/syllabus/server.ts` & `scoring.ts`):**
   - Clearing daily FSRS reviews & new drip awards study points in `syncDailyStudyScore` so your 1-hour daily Vocab habit powers your Codeforces-style Study Rating Graph & 16-week Heatmap.

---

## 3. Package & Database Schema Changes

### A. Tiny Pure-TS Dependency (`package.json`)
Install official zero-dependency **`ts-fsrs`** (`npm install ts-fsrs`).

### B. Database Schema (`src/db/schema.ts`)
Keep existing `fsrsCards` untouched and add 3 dedicated tables (`user_id` indexed, `ON DELETE CASCADE`) + `vocabSettings` JSONB on `user_settings`:

1. **`user_settings.vocab_settings` (JSONB):**
   ```ts
   vocabSettings: jsonb("vocab_settings").$type<{
     dailyTimeBudgetMin: number;   // default 60 (1-hour dedicated plan)
     dailyNewLimit: number;        // default 20 (auto-governed inside 60m budget)
     autoGovernor: boolean;        // default true (throttles new drip if due queue spikes)
     desiredRetention: number;     // default 0.90 (range 0.85..0.93)
     preExamFreeze: boolean;       // default false (14-day pre-BCS taper -> 0 new/day)
     alwaysTypeSpelling: boolean;  // default false (auto-on for 'spelling' category)
     autoPronounce: boolean;       // default true (Web Speech API)
     leechThreshold: number;       // default 4 lapses
   }>()
   ```
2. **`vocab_roots` (Weekly Bound Latin/Greek Root Multiplier):**
   - `id` (uuid PK), `userId`, `rootKey`, `meaning`, `origin`, `bcsExamplesJson` (`Array<{ word: string; breakdown: string; meaningBn: string }>`), `isStudied`, `studiedDate`.
3. **`vocab_cards` (Unified Lexical Item + Auto-Queue Metadata + 1:1 `ts-fsrs` State):**
   - `id` (uuid PK), `userId` (indexed FK)
   - **Intake & Auto-Management Columns:**
     - `term`: text (`"exacerbate"`, `"abide by"`, `"by dint of"`, `"bureaucracy"`)
     - `termNormalized`: text (unique index on `(userId, termNormalized)` — guarantees `0` duplicates across single/bulk uploads!)
     - `sourceType`: text (`"user_single" | "user_bulk" | "editorial" | "bcs_starter"`)
     - `sourcePriority`: integer (`1` for user single/bulk/editorial uploads, `2` for pre-seeded starter deck — indexed `(userId, fsrsState, sourcePriority, queueOrder)`)
     - `queueOrder`: integer (auto-incremented / interleaved order in `New` buffer)
     - `enrichmentStatus`: text (`"ready" | "pending_ai"`) — allows **instant 0-wait bulk upload of 300+ words** (`"pending_ai"` cards get auto-enriched in background batches or lazily right before entering tomorrow's 20-word drip!)
     - `batchLabel`: text nullable (e.g. `"Digest p.295 Idioms"`, `"Bulk Upload Dec 15"`)
   - **Lexical & Contextual Cloze Fields:**
     - `category`: text (`"word" | "idiom" | "preposition" | "spelling" | "one_word" | "morphology"`)
     - `partOfSpeech`: text (`"v." | "n." | "adj." | "adv." | "prep. phrase" | "idiom"`)
     - `themeCluster`: text (`"Governance & Fiscal" | "Diplomacy & Treaties" | "Judiciary & Rights" | "Climate & Geography" | "Economy & Trade" | "Public Health & Science" | "Literature & Rhetoric"`)
     - `tier`: integer (`1 | 2 | 3`)
     - `examTag`: text nullable (`"45th BCS"`, `"BCS Digest p.298"`)
     - `clozeSentence`: text (`"Unchecked inflation will {{c1::exacerbate}} the cost-of-living crisis."`)
     - `meaningBn`: text (`"তীব্রতর করা / আরও খারাপ করা"`)
     - `nuanceEn`: text
     - `usageRegisterNote`: text nullable (`"Used strictly for negative problems (never 'exacerbate happiness') • Formal/Editorial"`)
     - `enableReceptiveCardB`: boolean (default `false`; auto-enabled on tricky Prelims nuance/confusable words for Card B check)
     - `collocations`: jsonb `string[]`
     - `morphologyNote`: text nullable
     - `rootKey`: text nullable
     - `synonymGroupKey`: text nullable (canonical semantic cluster slug e.g. `"make_worse"`, `"stingy_frugal"` — used by the Auto-Drip Scheduler to enforce `>= 7 days` gap between synonyms!)
     - `synonymsLockedJson`: jsonb `{ synonyms: string[]; antonyms: string[]; contrastNote?: string }` *(UI hides until `stability >= 7`!)*
     - `spellingTrapNote`: text nullable
   - **Leech Rescue & `ts-fsrs` Columns:**
     - `isLeech`: boolean (default `false`), `leechHookMd`: text nullable
     - `fsrsState`: integer (`0=New, 1=Learning, 2=Review, 3=Relearning`), `due`: timestamptz, `stability`: real, `difficulty`: real, `elapsedDays`: integer, `scheduledDays`: integer, `reps`: integer, `lapses`: integer, `lastReview`: timestamptz nullable, `firstLearnedDate`: text nullable, `lastPreSleepDate`: text nullable.
4. **`vocab_review_logs`:**
   - `id`, `userId`, `cardId`, `logDate` (`YYYY-MM-DD`), `rating` (`1..4`), `reviewKind` (`"fsrs" | "pre_sleep" | "mcq_drill"`), `durationMs`, `wasNewCard`, `createdAt`.

Run `npm run db:push`.

---

## 4. Single & Bulk Upload Pipeline (100% Automatic Management)

### A. 3 Frictionless Upload Modes in `VocabUploadStudio.tsx`
1. **Single Word / Phrase Quick-Add (`<3 seconds`):**
   - Type just the English word/idiom/preposition (e.g., `"ameliorate"` or `"conducive to"`, optional Bangla hint) → press `Enter`:
     - With Free API key: immediately generates full Contextual Cloze card (`clozeSentence`, `meaningBn`, `nuanceEn`, `collocations`, `morphologyNote`, `synonymsLockedJson`, `synonymGroupKey`, `category`, `themeCluster`) and places it at the front of tomorrow's/today's Priority-1 Drip Queue.
     - Without API (`0-API` toggle): saves immediately with your Bangla meaning & simple cloze blank.
2. **Bulk Paste / File Upload (`10 to 500+ items at once` — `.txt`, `.csv`, `.json`, or Raw Multi-Line Paste):**
   - Accepts **any** messy format automatically via smart client+server parser (`src/lib/vocab/bulk-parser.ts`):
     - Bare word list (one per line or comma-separated: `exacerbate, mitigate, abide by, bureaucracy`)
     - Bilingual Digest lines (`exacerbate - তীব্রতর করা` or `abide by = মেনে চলা`)
     - CSV / TSV (`term,meaning_bn,category,cloze_sentence,exam_tag`)
   - **Instant Dedup & Queue Save (<1 second):**
     - Immediately filters out duplicates already in `vocab_cards` (showing e.g. `142 new queued • 18 already in your deck skipped`).
     - Saves all 142 items immediately to Neon Postgres (`fsrsState = 0`, `sourcePriority = 1`):
       - Items already having full CSV fields mark `enrichmentStatus = "ready"`.
       - Bare words or `word - meaning` pairs mark `enrichmentStatus = "pending_ai"` and **auto-enrich in background sequential batches of 15** (`1.5s` Free-tier pacing with progress bar, safe to close tab anytime—any remaining `"pending_ai"` items auto-enrich on demand when pulled into a daily batch!).
3. **Pre-Seeded 3-Tier BCS Deck (`180+ Past 10th–50th BCS Tier-1 items + Coxhead AWL Tier-2 Academic Core + 20 Verified Bound Latin/Greek Tier-3 Roots`, `sourcePriority = 2`):**
   - 1-click loaded on Day 1 (`0 API`) following the exact **Tier 1 → Tier 2 → Tier 3** priority order from Step 1 of `.docx`, acting as your evergreen safety net whenever your custom uploaded buffer runs empty.
   - Free-AI Auto-Cloze prompt explicitly enforces **Verified Morphology Only** (only populates `rootKey` / `morphologyNote` when etymologically true—avoiding false prefixes/roots).

### B. Automatic Daily Drip & Auto-Governor Algorithm (`src/lib/vocab/auto-queue.ts`)
Every day when `/vocab` loads:
1. **Compute Effective New Quota (`effectiveNewToday`):**
   - If `preExamFreeze === true`: `0`.
   - Else if `autoGovernor === true`: estimate due review minutes = `(dueCards.length * 9) / 60`. Remaining card-block minutes = `Math.max(0, 34 - dueMinutes)`. Cap today's total new target to `Math.min(dailyNewLimit, Math.max(5, Math.floor((remainingMin * 60) / 45)))` (and `0` if `dueCards.length >= 220`!).
   - Subtract `learnedNewTodayCount` to get remaining new slots today.
2. **Anti-Collision Drip Selection:**
   - Collect recently introduced terms & `synonymGroupKey`s from the last **7 days** (`firstLearnedDate >= today - 7d`).
   - Scan `fsrsState === 0` ordered by `(sourcePriority ASC, queueOrder ASC)`:
     - Skip any candidate whose `synonymGroupKey` or `synonymsLockedJson.synonyms` collides with a word learned in the last 7 days OR already picked in today's batch!
     - Balance categories/POS so you don't get 15 spelling cards in a row.
   - Result: You just dump words whenever you want (1 or 300), and every morning your exact, collision-free **20-card daily drip** is waiting ready!

---

## 5. `/vocab` UI Architecture (`src/components/vocab/VocabWorkspace.tsx`)

1. **Top 60-Minute Daily Routine Bar:**
   - Live progress across your 3 daily blocks:
     - **`[1] Core FSRS Cloze (~32m)`**: `Due: X · Auto-Drip New: Y/20` (shows Auto-Governor badge if throttled)
     - **`[2] Upload / Quiz / Output (~20m)`**: `Queued Uploads: Q items (~N days buffer)`
     - **`[3] Pre-Sleep Pass (~8m)`**: `20 today's words ready tonight`
   - Quick controls: **`+ Quick / Bulk Upload`** button, **`14-Day Pre-BCS Taper`**, **`New/Day: 20 (Auto)`**.
2. **Tab 1 — `Daily FSRS Session` (`ClozePlayerTab.tsx`):**
   - Modes: `FSRS Daily Queue (Unlimited Due [9999] + 20 Auto-Drip)` | `Card B: Receptive Nuance Check` | `🌙 8-Min Pre-Sleep Pass` | `⚠ Leech Rescue (N)`.
   - Contextual Cloze card front (`Sentence Blank + [Bangla Gloss / Short Hint] + POS`) → spoken-guess prompt (*Kornell et al. failed-guess priming*) → 1-tap `Space` flip with **crystal-clear FSRS-safe Bangla/English button labels** (preventing the classic FSRS mistake of pressing `Hard` on a forgotten word!):
     - `1 • ভুলে গেছি (Again — <10m, pushed 15–20 cards back)`
     - `2 • কষ্টে মনে পড়েছে (Hard — only if recalled!)`
     - `3 • ঠিকমতো পেরেছি (Good — normal recall)`
     - `4 • মুহূর্তেই পেরেছি (Easy — instant only)`
     + **Auto Spelling-Trap Typing Input** + `🔊` Web Speech pronunciation + **Usage Register Note** + **7-Day Locked Synonym Box** + **Leech Hook Editor (`Tag-Only` at 4+ lapses)**.
3. **Tab 2 — `Single & Bulk Upload + Bank` (`VocabBankTab.tsx`):**
   - **Single Instant Add Bar** + **Bulk Paste / `.csv` / `.txt` Dropzone** with live dedup preview, background Free-AI Auto-Cloze enrichment progress bar, and **Queue Health Meter** (*"142 uploaded words in buffer → Auto-dripping 20/day for the next 7 days, synonyms auto-spaced"*).
   - Searchable Word Bank with filters (`My Uploads`, `Queued Buffer`, `Active FSRS`, `Mature 7d+`, `⚠ Leeches`, `Words`, `Prepositions`, `Idioms`, `Spellings`).
4. **Tab 3 — `Bound Roots & -0.50 BCS Mock` (`RootsAndQuizTab.tsx`):**
   - **20+ Bound Latin/Greek Root Explorer** (`1–2 roots/week`).
   - **1-Click `30-Q BCS Vocab/Idiom/Preposition/Spelling Mock (-0.50)`** — auto-built from your learned FSRS pool, graded with `-0.50` negative marking, feeding missed items straight back as FSRS lapses!

---

## 6. Files to Create / Modify
- **Create:**
  - `src/lib/vocab/types.ts`
  - `src/lib/vocab/starter-bcs-deck.ts`
  - `src/lib/vocab/bulk-parser.ts`
  - `src/lib/vocab/auto-queue.ts`
  - `src/lib/vocab/fsrs-engine.ts`
  - `src/lib/vocab/server.ts`
  - `src/app/vocab/page.tsx` & `src/app/vocab/loading.tsx`
  - `src/app/api/vocab/route.ts`
  - `src/app/api/vocab/review/route.ts`
  - `src/app/api/vocab/cards/route.ts` & `src/app/api/vocab/cards/[id]/route.ts`
  - `src/app/api/vocab/bulk-import/route.ts`
  - `src/app/api/vocab/enrich-batch/route.ts`
  - `src/app/api/vocab/seed-starter/route.ts`
  - `src/app/api/vocab/settings/route.ts`
  - `src/components/vocab/VocabWorkspace.tsx`
  - `src/components/vocab/ClozePlayerTab.tsx`
  - `src/components/vocab/VocabUploadStudio.tsx`
  - `src/components/vocab/VocabBankTab.tsx`
  - `src/components/vocab/RootsAndQuizTab.tsx`
- **Modify:**
  - `package.json` (`ts-fsrs`)
  - `src/db/schema.ts` (`vocabSettings`, `vocabRoots`, `vocabCards`, `vocabReviewLogs`)
  - `src/components/shell/TopNav.tsx` (replace `/resources` link with `/vocab`)
  - `src/app/dashboard/page.tsx` (live Vocab FSRS & Upload Buffer strip)
  - `src/components/ibadah/IbadahWorkspace.tsx` (night Pre-Sleep Vocab Pass shortcut)
  - `src/lib/syllabus/server.ts` & `src/lib/syllabus/scoring.ts` (Study Rating & Heatmap points)

---

## 7. Verification Gate
```powershell
npm install ts-fsrs
npm run db:push
npm run typecheck
npm run lint
npm run build
```
- Smoke test:
  1. Add **1 single word** (`"ameliorate"`) AND **bulk-paste 40 words** (including intentional duplicates + 3 synonyms like `frugal, thrifty, parsimonious`) — confirm duplicates are skipped, all new words enter the Priority-1 Queue Buffer, background Auto-Cloze enrichment populates Bangla/cloze/collocations cleanly, and **only 1 of the 3 synonyms** is allowed into today's 20-card drip!
  2. Complete 5 FSRS reviews (including a `spelling` card typing check) + Pre-Sleep Pass — confirm Neon Postgres persistence and Study Rating Graph points.
