# Phase 2: Database Schema & Native FSRS-6 Engine Wiring

> **Goal of Phase 2:** Extend Neon PostgreSQL 18 (`src/db/schema.ts`) with **6 dedicated tables** for Module 05 (`bcs_constitution_*`) and wire them to your zero-dependency Anki-parity FSRS-6 scheduler ([src/lib/bcs/fsrs6.ts](file:///d:/al-muflih/src/lib/bcs/fsrs6.ts)) with all Constitution-specific parameters (`desiredRetention = 0.90`, `leechThreshold = 3`, `dailyNewCap = 6`, `hardCardCeiling = 850`, Unlock-on-Read gate, Article sibling burying, Day 6/7 zero-new-card throttle, and `HIST-PRE-2027` card supersession).

---

## 1. Drizzle ORM PostgreSQL 18 Schema Additions (`src/db/schema.ts`)

Adding Section 7 to `src/db/schema.ts` increases public tables from **24 -> 30** (update `expectedTables: 30` in `src/app/api/health/route.ts`).

### 1.1 New PostgreSQL Enums
```typescript
export const bcsConstCardTagEnum = pgEnum("bcs_const_card_tag", [
  "ART", // Bidirectional Article <-> Title/Substance
  "NUM", // Numbers, Quorums, Deadlines & Ages
  "OFF", // Single-Cell Constitutional Office Matrix Trait
  "LEX", // Shadhu Bhasha <-> Legal English & Art. 153(3) Divergence
  "AMD", // Amendment & Footnote Delta
  "TRP", // Minimal-Pair Confusion Trap
  "CAS", // Landmark Case, Basic Structure & 2024–2027 Living Law
]);

export const bcsConstCardDirectionEnum = pgEnum("bcs_const_card_direction", [
  "art_to_rule",      // Given Art. No -> recall BN/EN marginal title & core rule
  "rule_to_art",      // Given concept/quote -> recall exact Article/Clause number
  "bn_to_en_lex",     // Given Shadhu Bangla phrase -> recall English legal term & meaning
  "en_to_bn_lex",     // Given English legal term -> recall authentic Bangla constitutional term
  "cloze_precision",  // Single-slot numerical / actor / deadline cloze
  "minimal_pair_trap",// Contrastive trap prompt (e.g., Art 52 vs 53 vs 96)
]);
```

### 1.2 Table 1: `bcs_constitution_presets` (`53BCS::Constitution` Deck Config)
Isolated from `bcs_vocab_presets` so Vocabulary (`DR = 0.87`) and Constitution (`DR = 0.90`) never overwrite each other's FSRS weights or retention targets:
- `id`: `uuid` PK
- `userId`: `text` FK -> `user.id` (`uniqueIndex`)
- `name`: `text` default `"53BCS::Constitution"`
- `fsrsVersion`: `text` default `"fsrs-6"`
- `weights`: `jsonb` (`number[21]`, default `FSRS6_DEFAULT_PARAMETERS`)
- `desiredRetention`: `doublePrecision` default **`0.90`** (Mastery Plan §3.2: 90% precision target for exact numbers & Article IDs)
- `maximumInterval`: `integer` default **`365`** (keeps every constitutional card cycling within the 10-month BCS exam horizon; adjustable up to `36500`)
- `learningStepsSecs`: `jsonb` (`number[]`, default `[60, 600]` = `1m, 10m`)
- `relearningStepsSecs`: `jsonb` (`number[]`, default `[600]` = `10m`)
- `leechThreshold`: `integer` default **`3`** (Mastery Plan §3.2 & §6: 3 lapses triggers immediate Day-7 Leech Repair!)
- `dailyNewCardsCap`: `integer` default **`6`** (Days 1–5 cap; automatically `0` on Days 6–7, Month 8, Month 10)
- `hardDeckCeiling`: `integer` default **`850`** (strict anti-bloat cap)
- `enableFuzz`: `boolean` default `true`
- `campaignStartDate`: `text` default `"2027-01-01"` (synced or independent)
- `backlogRecoveryMode`: `boolean` default `false` (caps daily overdue reviews at `85` freshest-first + `0` new cards if life interrupts)
- `lastOptimizedAt`: `timestamp`, `optimizedRevlogCount`: `integer` default `0`

### 1.3 Table 2: `bcs_constitution_cards` (Seeded + Custom Atomic FSRS-6 Cards)
- `id`: `uuid` PK
- `userId`: `text` FK -> `user.id`
- `presetId`: `uuid` FK -> `bcs_constitution_presets.id`
- `seedCode`: `text` nullable (`uniqueIndex(userId, seedCode)` so seeding is 100% idempotent; `null` for user-created custom trap cards)
- `unitNumber`: `integer` (`1..150` decoding unit, or `900+` for Month 9 Living-Update cards)
- `articleKey`: `text` not null (e.g. `"art_70"`, `"art_58c"`, `"sched_3"` — used for **sibling burying** and click-to-open reader context!)
- `partNumber`: `integer` nullable (`1..11`)
- `tier`: `text` not null (`"A" | "B" | "C"`)
- `cardTag`: `bcsConstCardTagEnum` not null (`ART | NUM | OFF | LEX | AMD | TRP | CAS`)
- `direction`: `bcsConstCardDirectionEnum` not null
- `frontPromptBn`: `text` not null
- `frontPromptEn`: `text` not null
- `backAnswerBn`: `text` not null (`<= 22 words` atomic answer)
- `backAnswerEn`: `text` not null
- `elaborationWhyHook`: `text` nullable (1-line structural *"Why this rule exists"* shown on answer reveal)
- `trapContrastNote`: `text` nullable (shown during Leech Repair or reveal)
- `personalMemoryCue`: `text` nullable (editable by user during Day-7 Leech Surgery)
- **Cognitive Gate & Living-Law Supersession Flags:**
  - `unlocked`: `boolean` default **`false`** (flips to `true` only when the user completes Block 2 Parallel Decode for `unitNumber` / `articleKey`!)
  - `unlockedLogDate`: `text` nullable
  - `isHistoricalPre2027`: `boolean` default `false` (`HIST-PRE-2027` tag)
  - `supersededByCardId`: `uuid` nullable
  - `livingLawBadge`: `text` nullable (`"RESTORED_2025"`, `"VOID_2026"`, `"SUB_JUDICE_2026"`, `"2027_UPDATE"`)
- **Anki-Parity FSRS-6 State Columns:**
  - `state`: `integer` default `0` (`0=New, 1=Learning, 2=Review, 3=Relearning`)
  - `step`: `integer` nullable
  - `stability`: `doublePrecision` nullable
  - `difficulty`: `doublePrecision` nullable
  - `dueAt`: `timestamp` defaultNow
  - `dueStudyDay`: `integer` nullable
  - `buriedUntilStudyDay`: `integer` nullable
  - `lastReviewAt`: `timestamp` nullable
  - `scheduledDays`: `integer` default `0`
  - `reps`: `integer` default `0`
  - `lapses`: `integer` default `0`
  - `leeched`: `boolean` default `false`
  - `needsLeechRepair`: `boolean` default `false` (flips `true` at `lapses >= 3`)
  - `suspended`: `boolean` default `false`
- **Composite Queue Index:** `index("bcs_const_cards_queue_idx").on(userId, unlocked, suspended, state, dueStudyDay, dueAt)` + `index("bcs_const_cards_article_idx").on(userId, articleKey)`.

### 1.4 Table 3: `bcs_constitution_revlogs` (Exact Undo + Optimizer Log-Loss History)
Identical Anki-parity `*Before` snapshot design to `bcs_vocab_revlogs` (`cardId`, `articleKey`, `reviewedAt`, `logDate`, `rating 1..4`, `stateBefore`, `stepBefore`, `dueAtBefore`, `dueStudyDayBefore`, `lastReviewAtBefore`, `scheduledDaysBefore`, `repsBefore`, `lapsesBefore`, `leechedBefore`, `needsLeechRepairBefore`, `elapsedDays`, `scheduledDays`, `scheduledSecs`, `stabilityBefore`, `difficultyBefore`, `stabilityAfter`, `difficultyAfter`, `reviewDurationMs`).

### 1.5 Table 4: `bcs_constitution_unit_progress` (Tracks 150 Units & ~180 Articles)
- `id`: `uuid` PK
- `userId`: `text` FK -> `user.id`
- `unitNumber`: `integer` not null (`uniqueIndex(userId, unitNumber)`)
- `articleKeys`: `jsonb` (`string[]`)
- `readParallelDone`: `boolean` default `false`
- `foldBnToEnDone`: `boolean` default `false`
- `foldEnToBnDone`: `boolean` default `false`
- `redPenLivingLawChecked`: `boolean` default `false`
- `marginSummaryHandwritten`: `boolean` default `false`
- `cardsUnlocked`: `boolean` default `false`
- `masteryConfidence`: `integer` default `0` (`0..3`)
- `personalKhataNote`: `text` nullable
- `completedLogDate`: `text` nullable

### 1.6 Table 5: `bcs_constitution_daily_logs` (45-Minute Daily Cockpit State)
- `id`: `uuid` PK, `userId`, `logDate` (`uniqueIndex(userId, logDate)`)
- `sessionMode`: `text` default `"regular_45m"` (`"regular_45m" | "production_essay_45m" | "day6_synthesis_45m" | "day7_audit_45m" | "prelim_sprint_45m" | "mvd_12m"`)
- `activeUnitNumber`: `integer` default `1`
- **Block 1 (`Min 00–15` — FSRS-6 Retrieval):**
  - `reviewsCompleted`: `integer` default `0`
  - `newCardsLearned`: `integer` default `0`
  - `srsDurationSecs`: `integer` default `0`
  - `block1Done`: `boolean` default `false`
- **Block 2 (`Min 15–33` — Parallel Bilingual Decode & Fold):**
  - `decodedArticleKeys`: `jsonb` (`string[]`)
  - `twoColumnFoldPassed`: `boolean` default `false`
  - `shadhuTermsChecked`: `integer` default `0`
  - `redPenVerified`: `boolean` default `false`
  - `handwrittenMarginLineDone`: `boolean` default `false`
  - `block2Done`: `boolean` default `false`
- **Block 3 (`Min 33–45` — Elaboration, Trap Spotter & Micro-Drill):**
  - `whyElaborationNote`: `text` nullable (1-line answer to *"Why did the framers write this clause?"*)
  - `mcqAttempted`: `integer` default `0`
  - `mcqCorrect`: `integer` default `0`
  - `mcqWrong`: `integer` default `0`
  - `mcqNetScore`: `doublePrecision` nullable (`correct - 0.5 * wrong`)
  - `writtenMicroOutlineDone`: `boolean` default `false`
  - `block3Done`: `boolean` default `false`
- **Day 6 (`45m` Weekly Synthesis) & Day 7 (`45m` Zero-New-Card Audit & Leech Repair):**
  - `day6MatrixRebuiltFromMemory`: `boolean` default `false`
  - `day6Timed20mWrittenDone`: `boolean` default `false`
  - `day7LeechesRepairedCount`: `integer` default `0`
  - `day7MiniTest15Net`: `doublePrecision` nullable
- **12-Minute Minimum Viable Day (`mvd_12m`):**
  - `mvd10mFsrsDone`: `boolean` default `false`
  - `mvd2mOralArticleReciteDone`: `boolean` default `false`

### 1.7 Table 6: `bcs_constitution_written_logs` (`IRAC-BD` 20-Point Written Drills, Translations & Exit Gates)
- `id`: `uuid` PK, `userId`, `logDate`, `entryKind` (`"day6_short_note" | "irac_20m_essay" | "bilingual_translation" | "monthly_exit_gate" | "preli_timed_mock"`)
- `languageUsed`: `text` default `"bn"` (`"bn" | "en"` — supports weekly Odd-Bangla / Even-English alternation!)
- `promptTitle`: `text` not null
- `clusterTheme`: `text` not null (1 of the 12 high-yield BCS Written themes + 5 live 2027 tensions)
- `citedArticles`: `jsonb` (`string[]`)
- `citedCasesOrAmendments`: `jsonb` (`string[]`)
- **20-Point (`5 × 4`) `IRAC-BD` Self-Grading Rubric Columns:**
  - `scorePromptAlignment4`: `integer` default `0` (`0..4` — direct thesis, zero filler)
  - `scoreBlueInkCitations4`: `integer` default `0` (`0..4` — 4–6 exact Articles + bilingual terms)
  - `scoreCaseAndLivingLaw4`: `integer` default `0` (`0..4` — 1–2 SC cases + accurate 2024–2027 status)
  - `scoreTableDiagramNeutral4`: `integer` default `0` (`0..4` — 60s 2-col table/diagram + civil-service neutrality)
  - `scorePacing23Min4`: `integer` default `0` (`0..4` — finished within `23m` for 20m / `11.5m` for 10m / `6m` for 5m)
  - `totalScoreOutOf20`: `doublePrecision` nullable (target `>= 14–15 / 20`)
- `preliMcqTotal`: `integer` nullable, `preliMcqCorrect`: `integer` nullable, `preliMcqWrong`: `integer` nullable, `preliNetScore`: `doublePrecision` nullable
- `durationMins`: `integer` nullable
- `notesOrOutline`: `text` nullable

---

## 2. Exact FSRS-6 Scheduler Wiring (`src/lib/bcs/constitution-fsrs.ts`)

We reuse `AnkiFSRS6Scheduler` from [src/lib/bcs/fsrs6.ts](file:///d:/al-muflih/src/lib/bcs/fsrs6.ts) directly—**zero duplicated FSRS math**—configured via a dedicated adapter:

1. **Instantiation:**
   ```typescript
   new AnkiFSRS6Scheduler({
     parameters: preset.weights,           // 21 FSRS-6 weights
     desiredRetention: 0.90,               // 90% precision target
     maximumInterval: preset.maximumInterval ?? 365,
     learningStepsSecs: [60, 600],         // 1m, 10m intraday steps
     relearningStepsSecs: [600],           // 10m lapse relearning step
     leechThreshold: 3,                    // 3 lapses -> leech!
     enableFuzz: preset.enableFuzz ?? true,
     enforceMonotonicity: true,            // Easy >= Good+1 >= Hard+2
     timezone,                             // "Asia/Dhaka"
     rolloverHour,                         // 4 AM study-day cutoff
     loadBalancer: createDeterministicLoadBalancer(dueHistogram, todayStudyDay),
   });
   ```
2. **Dynamic Daily New-Card Cap Resolver (`resolveConstitutionDailyNewCap`):**
   - Returns `0` immediately if:
     - `preset.backlogRecoveryMode === true`
     - `sessionMode === "day6_synthesis_45m" || sessionMode === "day7_audit_45m" || sessionMode === "mvd_12m"`
     - `totalUnlockedActiveCards >= preset.hardDeckCeiling` (`850`)
     - `campaignMonth === 8 || campaignMonth === 10` (Consolidation & Taper months)
   - Returns `2` in `campaignMonth === 9` (up to 30 Living-Update delta cards).
   - Otherwise (Days 1–5 in Months 1–7): returns `Math.max(0, preset.dailyNewCardsCap - dailyLog.newCardsLearned)` (default **`6` new cards/day**).
3. **Queue Ordering & Article Sibling Burying:**
   - **Filter 1:** Only cards with `unlocked === true && suspended === false && !isHistoricalPre2027` enter the queue.
   - **Priority 1:** Intraday `Learning` & `Relearning` cards (`dueAt <= now`).
   - **Priority 2:** Due `Review` cards (`dueStudyDay <= todayStudyDay` and not buried), sorted **ascending by `R(t, S)`** (lowest retrievability / highest forgetting risk first; reversed to descending `R` capped at `85` if `backlogRecoveryMode` is toggled on).
   - **Priority 3:** Unlocked `New` cards (`state === 0`), ordered by `unitNumber ASC`, picking **at most 1 new card per `articleKey` per day** up to `remainingNewCap` (`6`). When any card is graded in `POST /api/bcs/constitution/review`, sibling cards with the same `articleKey` receive `buriedUntilStudyDay = todayStudyDay + 1`.
   - **Priority 4:** Anki 20-minute learn-ahead (`dueAt <= now + 1200s`) if queue is otherwise empty.
4. **3-Lapse Leech Trigger & Day 7 Surgery Integration:**
   - In `POST /api/bcs/constitution/review`, whenever `outcome.card.lapses >= 3` (or increases by `+2` after already being repaired), `needsLeechRepair` is set to `true` (cards are **NOT auto-suspended**, matching Mastery Plan §6 so no Tier-A article silently disappears!). Instead, an amber **`LEECH REPAIR NEEDED (3 LAPSES)`** badge surfaces inline and queues the card in Day 7's **Confusion-Matrix Leech Surgery Workbench**, where rewriting `personalMemoryCue` + contrasting its Minimal-Pair sibling clears `needsLeechRepair = false`.
5. **200-Review Log-Loss Optimizer Gate:**
   - Exactly like `api/bcs/vocab/preset`, `PATCH /api/bcs/constitution/preset` uses `FSRS6Model.evaluateRevlogLogLoss` once `revlogCount >= 200`, rejecting any custom 21-weight array whose multi-day cross-entropy log-loss is worse than the active weights.
