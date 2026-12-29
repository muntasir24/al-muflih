# Phase 3: Server Loaders, API Routes & Cross-Module Bridges

> **Goal of Phase 3:** Build a clean, zero-latency server data layer (`src/lib/bcs/constitution-*.ts`), 11 authenticated Next.js App Router API routes under `src/app/api/bcs/constitution/**`, offline export generators (`.md` Red-Pen Notebook, `.csv` FSRS-6 revlogs, `.json` full backup), isolated module reset, and automatic cross-module bridges into **Module 03 Viva** and **Module 02 Newspaper**.

---

## 1. Library File Organization (`src/lib/bcs/`)

```text
src/lib/bcs/
├── fsrs6.ts                        # Existing zero-dependency FSRS-6 engine (reused unmodified!)
├── constitution-types.ts           # All DTOs, enums, 4-Phase specs, 7-Day cycle specs, Exit Gates
├── constitution-fsrs.ts            # Constitution FSRS-6 adapter (DR=0.90, leech=3, sibling bury, cap=6)
├── constitution-prompts.ts         # 3 optional Gemini 4 Neon Pro SKILL.md builders (zero in-app API required!)
├── constitution-server.ts          # loadBcsConstitutionWorkspaceData() + loadBcsConstitutionHubSummary()
└── constitution/
    ├── corpus-parts-1-to-4.ts      # Preamble + Parts I–IV (Arts. 1–64) bilingual + Living-Law overlays
    ├── corpus-parts-5-to-11.ts     # Parts V–XI (Arts. 65–153) bilingual + Living-Law overlays
    ├── corpus-schedules-amendments.ts # Schedules 1–7 + 17 Amendments + 107 Footnotes + 18 Landmark Cases
    ├── shadhu-lexicon.ts           # 12-Marker Shadhu Grammar Key + 120-Term Fixed Glossary + Art. 153(3) divergences
    ├── comparison-matrices.ts      # 7 interactive Minimal-Pair matrices + 120-MCQ (-0.50) micro-drill bank
    ├── curriculum-150-units.ts     # 10-Month (30-week, 150-unit) Build->Production roadmap + 12 Written themes + 5 Live 2027 Tensions
    └── seed-cards-830.ts           # ~830 atomic seed cards (ART, NUM, OFF, LEX, AMD, TRP, CAS)
```

### Why Splitting `src/lib/bcs/constitution/*` Into Focused Static Modules Is Optimal
- Keeps every TypeScript source file clean, readable, and `< 45 KB`.
- **Zero DB Bloat for Static Text:** Static constitutional text (`Arts. 1–153`, `Schedules 1–7`, *Shadhu* glossary, matrices) lives in immutable server/client-importable TypeScript modules (just like `math-curriculum.ts` and `math-syllabus.ts`), while Neon PostgreSQL stores **only** user-specific FSRS-6 card state (`bcs_constitution_cards`), review logs (`bcs_constitution_revlogs`), unit progress, daily cockpit logs, and written logs!
- First-visit seeding (`ensureConstitutionSeedCards(userId, presetId)`) bulk-inserts the ~830 lightweight FSRS card state rows in chunks of 100 (`onConflictDoNothing` on `(userId, seedCode)`), completing in `< 250 ms` on first visit and `0 ms` thereafter!

---

## 2. Server Data Loaders (`src/lib/bcs/constitution-server.ts`)

1. **`loadBcsConstitutionWorkspaceData(userId, timezone = "Asia/Dhaka", rolloverHour = 4)`**:
   - Computes `todayLogical`, `todayStudyDay`, day-of-week (`dow`), and `campaign` phase (`Phase 1` Months 1–2, `Phase 2` Months 3–5, `Phase 3` Months 6–8, `Phase 4` Months 9–10).
   - Auto-selects default `sessionMode` by weekly 5+1+1 cadence (e.g., **Sun–Thu = `regular_45m`**, **Friday = `day6_synthesis_45m`**, **Saturday = `day7_audit_45m`**—freely toggleable in 1 click at the top of the cockpit, plus **`12m MVD`** survival toggle).
   - Picks `recommendedUnitNumber`: the lowest uncompleted unit in `1..150` (so if you miss a day or take an MVD day, your curriculum pointer never skips an unread Article!).
   - Builds the FSRS-6 study queue (`queue: ConstitutionQueueItemDTO[]`) with 4-button human interval previews (`Again / Hard / Good / Easy`), retrievability `R%`, tag badge, and linked Article metadata.
   - Computes live KPIs:
     - `unlockedCardsCount / totalSeededCards` (`X / ~830`)
     - `matureCardsCount` (`stability >= 21d`)
     - `averagePredictedRecall` (`%`)
     - `activeLeechesCount` (`needsLeechRepair === true`)
     - `unitsDecodedCount / 150` & `tierAArticlesDecoded / 80`
     - `writtenBlueprintsCompleted`
     - `latestPreliNetPct`
     - `forecast14Days` histogram.

2. **`loadBcsConstitutionHubSummary(userId, timezone, rolloverHour)`**:
   - Fast summary loader called inside `Promise.all` on `/dashboard` and `/bcs` Hub: returns `blocksDone / blocksTotal` (`3` for regular/Day 6/Day 7, `2` for 12m MVD), `dueCardsCount`, `unitsDecodedCount` (`/150`), `activeUnitTitle`, `averagePredictedRecall`, and `activeLeechesCount`.

---

## 3. Complete REST API Specification (`src/app/api/bcs/constitution/**`)

Every endpoint authenticates via `getApiOwner()` (`401 Unauthorized` if unauthenticated or non-owner) and validates payloads with **Zod v4**:

| Endpoint | Method(s) | Request Payload / Params | Action & Response |
| :--- | :--- | :--- | :--- |
| `/api/bcs/constitution/workspace` | `GET` | — | Returns fresh `ConstitutionWorkspacePayload`. |
| `/api/bcs/constitution/daily-log` | `PATCH` | Partial `ConstitutionDailyLogPatch` (`logDate`, `sessionMode`, `activeUnitNumber`, Block 1–3 booleans, `whyElaborationNote`, MCQ counts, Day 6/7 & MVD flags) | Upserts `bcs_constitution_daily_logs` on `(userId, logDate)` (`220ms` debounced optimistic client sync). |
| `/api/bcs/constitution/unlock-unit` | `POST` | `{ unitNumber: number, logDate: string, personalKhataNote?: string, confidence?: 1\|2\|3 }` | Marks `unitNumber` decoded in `bcs_constitution_unit_progress`, sets `unlocked = true` + `unlockedLogDate = logDate` on all cards belonging to `unitNumber`, marks `block2Done = true` on today's daily log, and returns updated `ConstitutionWorkspacePayload` (immediately populating up to `6` new cards if today's cap allows!). |
| `/api/bcs/constitution/review` | `POST` | `{ cardId: uuid, rating: 1\|2\|3\|4, durationMs?: number }` | Grades card via `AnkiFSRS6Scheduler` (`DR=0.90`, load-balanced), sets `needsLeechRepair = true` if `lapses >= 3`, buries sibling cards with same `articleKey` until `todayStudyDay + 1`, inserts `bcs_constitution_revlogs` `*Before` snapshot, updates `bcs_constitution_daily_logs` (`reviewsCompleted`, `newCardsLearned`, `srsDurationSecs`, auto-sets `block1Done = true` when queue hits `0`), returns `{ updatedWorkspace }`. |
| `/api/bcs/constitution/review/undo` | `POST` | — | Restores latest today revlog in `bcs_constitution_revlogs` to exact `*Before` FSRS state, unburies siblings, decrements daily counters, returns `{ updatedWorkspace }`. |
| `/api/bcs/constitution/cards` | `GET`, `POST` | `POST`: `{ articleKey, cardTag, direction, frontPromptBn, frontPromptEn, backAnswerBn, backAnswerEn, trapContrastNote? }` | Allows adding custom personal confusion-trap cards (enforces `<= 850` hard deck ceiling warning & `<= 25` word atomic back check!). |
| `/api/bcs/constitution/cards/[id]` | `PATCH`, `DELETE` | `PATCH`: `{ frontPromptBn?, frontPromptEn?, backAnswerBn?, backAnswerEn?, personalMemoryCue?, clearLeechRepair?: boolean, suspended?: boolean }` | Powers inline **Day-7 Leech Surgery** (saving a sharper `personalMemoryCue` clears `needsLeechRepair = false`) and card edits/deletes. |
| `/api/bcs/constitution/cards/[id]/supersede-2027` | `POST` | `{ newBackAnswerBn, newBackAnswerEn, livingLawBadge, frontPromptBn?, frontPromptEn? }` | Implements Mastery Plan §5.2 **`HIST-PRE-2027` Protocol**: tags old card `isHistoricalPre2027 = true` + `suspended = true`, creates a linked `unlocked = true` replacement card tagged `2027_UPDATE`, and links `supersededByCardId`. |
| `/api/bcs/constitution/written-logs` | `POST`, `DELETE` | `POST`: `{ logDate, entryKind, promptTitle, clusterTheme, citedArticles, citedCasesOrAmendments, rubric checks, selfScoreOutOf10?, preli counts?, durationMins?, notesOrOutline? }` | Saves Day 6 20-min Written Short-Notes, Monthly Exit Gate checks, and `-0.50` Preli Mock logs (`DELETE ?id=uuid`). |
| `/api/bcs/constitution/preset` | `PATCH` | `{ desiredRetention?, maximumInterval?, dailyNewCardsCap?, campaignStartDate?, backlogRecoveryMode?, enableFuzz?, weights?, resetDefaultWeights? }` | Validates & clips FSRS-6 parameters; runs `evaluateRevlogLogLoss` safety gate when `>= 200` revlogs exist. |
| `/api/bcs/constitution/export` | `GET` | `?format=redpen_md \| revlogs_csv \| constitution_json` | Downloads:<br>• `redpen_md`: Complete Bilingual Red-Pen Notebook (decoded units, personal Khata notes, Leech repairs, Written outlines & Living-Law table)<br>• `revlogs_csv`: Standard FSRS-6 optimizer CSV<br>• `constitution_json`: Full JSON backup. |
| `/api/bcs/constitution/reset` | `POST` | `{ scope: "today", logDate } \| { scope: "all" }` | `"today"` resets today's daily log; `"all"` wipes all 6 `bcs_constitution_*` tables & re-seeds clean locked corpus cards **without touching Ibadah, Vocab, Newspaper, Speaking, or Math**. |
| `/api/bcs/constitution/pdf` | `GET` | `?lang=en \| bn` | Streams local `constitution-english.pdf` or `consitiuion-bangla.pdf` (with graceful redirect fallback to `bdlaws.minlaw.gov.bd/act-print-367.html` or `act-print-957.html` if local PDF is absent in cloud deployment). |

---

## 4. Zero-API Design + Optional Gemini 4 Neon Pro Skills (`constitution-prompts.ts`)

1. **100% Zero In-App API Required:** Unlike Vocab photo OCR, **Module 05 requires ZERO paid or free in-app LLM API calls** to run every single day for 10 months! All bilingual Articles, *Shadhu* glossaries, 2024–2026 Living-Law overlays, 150 decoding units, ~830 FSRS-6 cards, comparison matrices, and 120+ `-0.50` MCQs work 100% offline/deterministically inside your Neon DB + Next.js app.
2. **3 Installable Copy-Paste Gemini 4 Neon Pro Skills (for external deep coaching on `gemini.google.com`, matching Math & Newspaper):**
   - `/bcs-const-decoder`: Explains any complex *Shadhu Bhasha* clause to a zero-knowledge beginner using a real Bangladesh governance example, highlights Art. 153(3) Bangla-vs-English nuances, and asks 2 Socratic retrieval questions without giving away answers first.
   - `/bcs-const-written-auditor`: Grades a handwritten photo or pasted 3-Part BCS Written Short-Note/Essay paragraph out of `/10` against the BPSC Constitutional Rubric (*Exact Article Citation + Bilingual Legal Term + Landmark Case/Amendment + 2024–2027 Living-Law Accuracy*).
   - `/bcs-const-viva-board`: Runs a skeptical 3-member BPSC Viva questioning drill on constitutional controversies (e.g., *Art. 70 reform, Caretaker prospective restoration, Art. 116 Secretariat stay, Referendum under Art. 142(1A), July Charter vs 18th Amendment*).

---

## 5. Cross-Module Al-Muflih Bridges

1. **Bridge to Module 03 Speaking (`/bcs/speaking` Sunday `constitution_liberation` Rotation):**
   - Update `loadBcsSpeakingWorkspaceData` (`src/lib/bcs/speaking-server.ts`) so that on Sundays (or whenever `vivaDomain === "constitution_liberation"`), the Speaking Cockpit offers **1-click Topic Chips from your most recently decoded Constitution Units** (complete with exact Article numbers & Living-Law cues as your 3 closed-book Viva hints!).
2. **Bridge to Module 02 Newspaper (`/bcs/newspaper` Tabs `02` & `10`):**
   - Whenever a Newspaper session assigns `Tab 02: Constitution, Parliament & Governance` or `Tab 10: Top Quotations & Constitutional Articles`, show a quick deep-link button (`Open in Constitution Explorer ->`) into `/bcs/constitution?tab=explorer`.
