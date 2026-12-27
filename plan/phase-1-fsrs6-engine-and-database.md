# Phase 1 — Zero-Dependency FSRS-6 Engine & Neon Database Schema

## Goal
Implement an exact, Anki-parity **FSRS-6 (21-parameter)** mathematical engine and stateful card scheduler in zero-dependency TypeScript (`src/lib/bcs/fsrs6.ts`), verify it against every golden test vector from `Anki FSRS-6 Algorithm Technical Specification.docx`, and persist cards, notes, presets, daily 4-strand logs, and append-only `revlogs` in Neon PostgreSQL 18.

---

## 1. Mathematical & Anki-Parity Engine (`src/lib/bcs/fsrs6.ts`)

### Core FSRS-6 DSR Equations
- **21 Default Weights (`FSRS6_DEFAULT_PARAMETERS`):**
  ```ts
  [
    0.212, 1.2931, 2.3065, 8.2956,   // w0..w3: initial stability S0 (Again..Easy)
    6.4133, 0.8334, 3.0194, 0.001,   // w4..w7: D0, D slope, delta scale, mean reversion
    1.8722, 0.1666, 0.796,           // w8..w10: multi-day recall S growth
    1.4835, 0.0614, 0.2629, 1.6483,  // w11..w14: multi-day lapse S
    0.6014, 1.8729,                  // w15..w16: Hard penalty, Easy bonus
    0.5425, 0.0912, 0.0658,          // w17..w19: same-day S update & saturation
    0.1542                           // w20: trainable power-law decay
  ]
  ```
- **Forgetting Curve & Continuous Interval:**
  - $\text{decay} = -w_{20}$, $\text{factor} = 0.9^{1/\text{decay}} - 1$ (`0.9803464944` at default `w[20] = 0.1542`).
  - $R(t, S) = \left(1 + \text{factor} \cdot \frac{t}{S}\right)^{\text{decay}}$ where $R(S, S) = 0.90$.
  - $I_{\text{raw}}(r, S) = \frac{S}{\text{factor}} \cdot \left(r^{1/\text{decay}} - 1\right)$ where $I_{\text{raw}}(0.90, S) = S$.
- **First Review ($t = 0$, `memory = null`):**
  - $S_0(G) = \text{clamp}_{[0.001, 36500]}(w_{G-1})$.
  - $D_{0,\text{raw}}(G) = w_4 - e^{w_5 (G - 1)} + 1$, stored as $D_0(G) = \text{clamp}_{[1, 10]}(D_{0,\text{raw}}(G))$.
- **Subsequent Difficulty Update (All $t \ge 0$):**
  - $\Delta D(G) = -w_6 (G - 3)$
  - $D' = D + \Delta D(G) \cdot \frac{10 - D}{9}$ (linear damping prevents SM-2 ease hell)
  - $D'' = \text{clamp}_{[1, 10]}\big(w_7 \cdot D_{0,\text{raw}}(4) + (1 - w_7) \cdot D'\big)$ — **critical guardrail:** uses **unclamped** $D_{0,\text{raw}}(4) = -4.771631$!
- **Three Mutually Exclusive Stability Updates:**
  1. **Same-Day ($t = 0$, all grades $G \in \{1, 2, 3, 4\}$):**
     - $\text{SInc} = e^{w_{17}(G - 3 + w_{18})} \cdot S^{-w_{19}}$
     - Canonical FSRS-6 floor: if $G \ge 2$ (`Hard`, `Good`, `Easy`), $\text{SInc} = \max(\text{SInc}, 1.0)$.
     - $S' = \text{clamp}_S(S \cdot \text{SInc})$.
  2. **Multi-Day Recall ($t \ge 1$, $G \in \{2, 3, 4\}$):**
     - $S'_r = \text{clamp}_S\left(S \cdot \left[1 + e^{w_8} (11 - D) S^{-w_9} \left(e^{w_{10}(1 - R)} - 1\right) \cdot h \cdot b\right]\right)$, where $h = w_{15}$ for Hard ($1$ otherwise) and $b = w_{16}$ for Easy ($1$ otherwise).
  3. **Multi-Day Lapse ($t \ge 1$, $G = 1$):**
     - $S'_{f,\text{long}} = w_{11} D^{-w_{12}} \left((S + 1)^{w_{13}} - 1\right) e^{w_{14}(1 - R)}$
     - $S'_{f,\text{short}} = \frac{S}{e^{w_{17} w_{18}}}$
     - $S'_f = \text{clamp}_S\big(\min(S'_{f,\text{long}}, S'_{f,\text{short}})\big)$.

### Anki Scheduler Layer Around FSRS-6
- **53rd BCS Preset Defaults:**
  - `desiredRetention: 0.87` (87% sweet spot from the BCS Mastery Plan — yields ~93.3% Day-300 average recall while cutting review burden ~25% vs 90%+).
  - `learningStepsSecs: [60, 600]` (`1m`, `10m`) and `relearningStepsSecs: [600]` (`10m`).
  - `timezone: settings.timezone` (`Asia/Dhaka` default) and `rolloverHour: settings.dayCutoffHour` (`4` AM default).
  - `maximumInterval: 36500`, `enableFuzz: true`, `enforceMonotonicity: true`.
  - `leechThreshold: 8` (standard Anki tag) + **`leechSurgeryThreshold: 4`** (triggers BCS Leech Surgery workflow early at 4–5 lapses as prescribed in the BCS Mastery Plan!).
- **Rollover Improvement Over Anki Issue #3712:**
  - Multi-day `Review` cards use integer `dueStudyDay` ordinals unlocking at the 4:00 AM `Asia/Dhaka` rollover.
  - Intraday `< 12h` (`Learning` / `Relearning`) steps use exact UTC `dueAt = now + scheduledSecs * 1000` so reviewing at 3:15 AM never prematurely forces a 10-hour delay onto 4:00 AM.
- **Deterministic Fuzz & Load Balancing:**
  - Piecewise Anki `fuzz.rs` ranges (`2.5..7d: 15%`, `7..20d: 10%`, `20d+: 5%` + base `1.0`), seeded deterministically via `FNV-1a + Mulberry32` on `${card.id}:${card.reps}` so button previews (`4d`, `14d`) match committed due dates 100% of the time.
  - Optional **Load Balancer** selects the day $d \in [\text{lower}, \text{upper}]$ with the fewest existing `dueStudyDay` cards to smooth out daily BCS workload.

---

## 2. Golden Verification Test Suite (`src/lib/bcs/fsrs6.test.ts`)

Runnable via `npm run test:fsrs` (`tsx src/lib/bcs/fsrs6.test.ts`). Must assert within `1e-5` tolerance:
1. **Vector 1 (New Card, $t = 0$):**
   - `Again (1)` → $S' = 0.212000, D' = 6.413300$, step `60s` (`1m`)
   - `Hard (2)` → $S' = 1.293100, D' = 5.112171$, step `330s` (`5.5m`)
   - `Good (3)` → $S' = 2.306500, D' = 2.118104$, step `600s` (`10m`)
   - `Easy (4)` → $S' = 8.295600, D' = 1.000000$, immediate graduation (`8d` at DR=0.90)
2. **Vector 2 (Same-Day $t = 0$ from $S = 2.3065, D = 2.118104$):**
   - `Again` → $S' = 0.775084, D' = 7.394503$
   - `Hard` → $S' = 2.306500$ (canonical $1.0\times$ floor), $D' = 4.752858$
   - `Good` → $S' = 2.306500, D' = 2.111214$
   - `Easy` → $S' = 3.946054, D' = 1.000000$
3. **Vector 3 (Early Review $S = 10, D = 5, t = 5, R = 0.940344$, Good):** $S' = 22.928696, D' = 4.990228$.
4. **Vector 4 (On-Time Review $S = 10, D = 5, t = 10, R = 0.900000$):**
   - `Again` → $S' = 1.391987, D' = 8.341762$
   - `Hard` → $S' = 23.246875, D' = 6.665995$
   - `Good` → $S' = 32.026729, D' = 4.990228$
   - `Easy` → $S' = 51.253862, D' = 3.314461$
5. **Vector 5 (Overdue Spacing Bonus $S = 10, D = 5, t = 20, R = 0.845885$, Good):** $S' = 44.698234, D' = 4.990228$.
6. **Vector 6 (Lapse Short-Term Cap $S = 0.5, D = 1.0, t = 365$, Again):** $S' = 0.475864, D' = 7.026990$.
7. **Vector 7 (Monotonicity Collision $S = 1.0, D = 9.8, t = 1$):** Raw `1.39 / 1.65 / 2.21` bumped by Anki monotonicity to `1d, 2d, 3d`.
8. **Vector 8 (SM-2 Cold Start `ease = 2.5, ivl = 10, r_hist = 0.9`):** $S = 10.000000, D = 6.914055$.
9. **End-to-End 13-Rating Sequences (`[3,3,3,3,3,3,1,1,3,3,3,3,3]`, DR = 0.90, `fuzz = false`):**
   - Default steps (`1m, 10m` / `10m`): `[0, 2, 11, 46, 163, 498, 0, 0, 2, 4, 7, 12, 21]`
   - Empty steps (`[]` / `[]`): `[2, 11, 46, 163, 497, 1346, 9, 1, 2, 4, 7, 13, 22]`
10. **Parameter Clipper Check:**Rejects 34-param FSRS-7 array; derives `maxW17W18 = 0.8492` (1 step), `0.6005` (2 steps), `0.4903` (3 steps), `0.4246` (4 steps) without `NaN`.

---

## 3. Neon PostgreSQL 18 Schema Additions (`src/db/schema.ts`)

We add **5 lean, indexed tables** (bringing total public tables from `9` to `14`):

### Table 1: `bcs_vocab_presets`
Stores the user's `53rd_BCS_English` FSRS-6 deck configuration and campaign dates:
- `id` (`uuid` PK), `userId` (`text` FK → `user.id`, unique index per user default preset)
- `name` (`text`, default `"53rd_BCS_English"`)
- `fsrsVersion` (`text`, default `"fsrs-6"`)
- `weights` (`jsonb` `$type<number[]>()`, defaults to the 21 `FSRS6_DEFAULT_PARAMETERS`)
- `desiredRetention` (`doublePrecision`, default `0.87`)
- `maximumInterval` (`integer`, default `36500`)
- `learningStepsSecs` (`jsonb` `$type<number[]>()`, default `[60, 600]`)
- `relearningStepsSecs` (`jsonb` `$type<number[]>()`, default `[600]`)
- `enableFuzz` (`boolean`, default `true`)
- `campaignStartDate` (`text`, default `"2027-01-01"`)
- `backlogRecoveryMode` (`boolean`, default `false`) — when `true`, caps new cards at `0/day`, max due reviews at `110/day`, and sorts by Descending Retrievability!
- `lastOptimizedAt` (`timestamp`), `optimizedRevlogCount` (`integer`, default `0`)
- `createdAt`, `updatedAt`

### Table 2: `bcs_vocab_notes` (Your Digital *Note Khata* Vault)
One row per vocabulary headword / idiom / phrase entered from your physical *Note Khata*:
- `id` (`uuid` PK), `userId` (`text` FK → `user.id`)
- `headword` (`text` not null) + `normalizedHeadword` (`text` not null — lowercase trimmed for fast duplicate checks)
- `tier` (`pgEnum`: `"active"` [Tier A: 2 cards] | `"receptive"` [Tier B: 1 card])
- `receptiveMode` (`pgEnum`: `"context"` | `"spelling_type"` | `"preposition_cloze"`, default `"context"`)
- `corpusTier` (`pgEnum`: `"ngsl"` | `"awl_nawl"` | `"editorial_idiom"` | `"bcs_pyq"`)
- `partOfSpeech` (`text` — `n.`, `v.`, `adj.`, `adv.`, `idiom`, `phr.v.`)
- `isUncountable` (`boolean`, default `false` — displays `[U]` badge to prevent Bangla L1 `an information` errors)
- `banglaMeaning` (`text` not null — crisp L1 core meaning)
- `englishMeaning` (`text` — concise English gloss)
- `contextSentence` (`text` not null — concrete Bangladesh / editorial sentence; auto-blanks `headword` or supports `{{c1::...}}`)
- `collocations` (`jsonb` `$type<string[]>()` — e.g. `["mitigate risks", "mitigate the impact of"]`)
- `collocationPromptBn` (`text` — e.g. `"ঝুঁকি কমানো → ______ risks"` for Tier A Card 2; auto-generated from primary collocation + `banglaMeaning` if left blank!)
- `wordFamily` (`jsonb` `$type<{ noun?: string; verb?: string; adj?: string; adv?: string }>()` — directly trains BCS Written Noun–Verb–Adjective grids)
- `mentalSceneBd` (`text` — vivid Bangladesh scene for Paivio Dual Coding, e.g. *"Dhaka drainage pumps easing waterlogging"*)
- `khataNote` (`text` — personal handwritten Khata note, Latin/Greek root cue from *Word Power Made Easy*, preposition warning)
- `anchorSynonym` (`text` — familiar synonym anchor; **hidden during review until card stability $S \ge 14$ days**)
- `anchorAntonym` (`text` — antonym for Preli & Written antonym+sentence items)
- `tags` (`jsonb` `$type<string[]>()` — `#NGSL`, `#AWL`, `#WPME_Roots`, `#BCS_PYQ`, `#Idioms`, `#Spelling`, `#DailyStar`)
- `createdLogDate` (`text` — `YYYY-MM-DD` logical date)
- `createdAt`, `updatedAt`

### Table 3: `bcs_vocab_cards` (FSRS-6 Materialized Card Queue)
- `id` (`uuid` PK), `userId` (`text` FK), `presetId` (`uuid` FK), `noteId` (`uuid` FK → `bcs_vocab_notes.id` `onDelete: cascade`)
- `cardKind` (`pgEnum`: `"active_cloze"` | `"active_collocation"` | `"receptive_context"` | `"receptive_type"`)
- `state` (`integer`: `0=New, 1=Learning, 2=Review, 3=Relearning`)
- `step` (`integer`, nullable)
- `stability` (`doublePrecision`, nullable)
- `difficulty` (`doublePrecision`, nullable)
- `dueAt` (`timestamp with timezone`, not null)
- `dueStudyDay` (`integer`, nullable — integer study-day ordinal for `Review` cards)
- `buriedUntilStudyDay` (`integer`, nullable — automatic **Sibling Burying** so Card 1 & Card 2 of a Tier A word never show up on the same study day)
- `lastReviewAt` (`timestamp with timezone`, nullable)
- `scheduledDays` (`integer`, default `0`)
- `reps` (`integer`, default `0`)
- `lapses` (`integer`, default `0`)
- `leeched` (`boolean`, default `false`)
- `needsLeechSurgery` (`boolean`, default `false` — set `true` at `lapses >= 4`, cleared once user edits/repairs the Note!)
- `suspended` (`boolean`, default `false`)
- Composite queue index on `(userId, suspended, state, dueStudyDay, dueAt)`

### Table 4: `bcs_vocab_revlogs` (Immutable Append-Only FSRS Ledger)
- `id` (`uuid` PK), `userId` (`text` FK), `cardId` (`uuid` FK `onDelete: cascade`), `noteId` (`uuid` FK `onDelete: cascade`)
- `reviewedAt` (`timestamp with timezone`, not null), `logDate` (`text` — logical `YYYY-MM-DD`)
- `rating` (`integer` — `1=Again, 2=Hard, 3=Good, 4=Easy`)
- `stateBefore` (`integer`), `stepBefore` (`integer`, nullable)
- `dueAtBefore` (`timestamp with timezone`), `dueStudyDayBefore` (`integer`, nullable), `lastReviewAtBefore` (`timestamp with timezone`, nullable), `scheduledDaysBefore` (`integer`), `lapsesBefore` (`integer`), `repsBefore` (`integer`) *(enables 100% lossless 1-click Undo!)*
- `elapsedDays` (`integer`), `scheduledDays` (`integer`), `scheduledSecs` (`integer`)
- `stabilityBefore` (`doublePrecision`, nullable), `difficultyBefore` (`doublePrecision`, nullable)
- `stabilityAfter` (`doublePrecision`, not null), `difficultyAfter` (`doublePrecision`, not null)
- `reviewDurationMs` (`integer`, capped at `60000`)
- Index on `(userId, reviewedAt)` and `(cardId, reviewedAt)`

### Table 5: `bcs_vocab_daily_logs` (Daily 60-Min Four-Strands Tracker)
- `id` (`uuid` PK), `userId` (`text` FK), `logDate` (`text` — unique `(userId, logDate)`)
- `neverMissZeroMode` (`boolean`, default `false` — 10-min survival day badge)
- `isWeekendSwap` (`boolean`, default `false` — Friday/Saturday Written Drill + Mock Viva swap)
- **Strand 1 (LFL):** `reviewsCompleted` (`integer`), `newCardsLearned` (`integer`), `newNotesAdded` (`integer`), `srsDurationSecs` (`integer`)
- **Strand 2 (MFI — Reading & Listening):** `mfiDone` (`boolean`), `mfiMinutes` (`integer`, default `0`), `mfiSource` (`text` — e.g. `Daily Star Editorial`, `BBC 6 Min English`), `estimatedWordsRead` (`integer`, default `0` — defaults to `readingMinutes * 110` wpm toward the 300,000-word target)
- **Strand 3 (MFO — Original Sentences & L1 Audit):** `mfoSentences` (`jsonb` `$type<Array<{ noteId?: string; headword: string; collocationUsed: string; draftSentence: string; correctedSentence?: string; l1AuditPassed: boolean }>>()`)
- **Strand 4 (FD — Shadowing & 3/2/1 Monologue):** `shadowingDone` (`boolean`), `monologue321Done` (`boolean`), `monologueTopic` (`text`), `spottedSlipsNote` (`text` — the 2 grammar slips caught during the 1-min pause!)
- **Weekend Swap Fields:** `weekendWrittenDrillDone` (`boolean`), `weekendDrillType` (`text` — `100w_summary` | `150w_paragraph` | `5line_translation`), `weekendDrillText` (`text`), `weekendVivaDone` (`boolean`)
- `createdAt`, `updatedAt`
