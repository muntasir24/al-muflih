# Phase 6 — API Routes, FSRS Optimizer, Verification & Rollout

## Goal
Wire clean, owner-locked API endpoints and server queries on Neon PostgreSQL 18, support data export & monthly FSRS-6 weight personalization safely within Vercel's `$0/mo` Hobby tier, and verify the entire build with automated FSRS-6 golden tests, `tsc`, `eslint`, and `next build`.

---

## 1. Backend Modules & API Routes

### Library Modules (`src/lib/bcs/`)
- `src/lib/bcs/fsrs6.ts` — Zero-dependency 21-parameter `FSRS6Model`, `AnkiFSRS6Scheduler`, deterministic fuzzing, load balancer, `Asia/Dhaka` 4 AM study-day clock, parameter clipper.
- `src/lib/bcs/fsrs6.test.ts` — Automated golden test suite (8 mathematical vectors + two 13-review sequences + rollover + sibling burying + parameter clipping).
- `src/lib/bcs/types.ts` — Shared DTOs, enums, 5-Phase metadata, AI prompts (Daily Sentence Audit Prompt + Weekend BPSC Viva Voice Prompt), L1 Interference checklist items, and starter tags.
- `src/lib/bcs/pedagogy.ts` — 300-day Phase calculator (`Jan 1, 2027`), Synonym-Interference detector, Tier A/B card generator (auto-cloze blanking + collocation prompt builder), and Backlog Recovery evaluator.
- `src/lib/bcs/khata-parser.ts` — Smart Bulk Paste parser (`|` / TSV lines → validated `KhataNoteInput[]` with preview diagnostics).
- `src/lib/bcs/vocab-server.ts` — Server-side data loader for `/bcs`, `/bcs/vocab`, and `/dashboard` (auto-creates user's default `53rd_BCS_English` preset at `DR = 0.87`, gathers due queue with Anki priority & sibling burying, computes 300-day retention & 4-strand totals).

### Owner-Locked API Endpoints (`src/app/api/bcs/vocab/`)
All routes authenticate via `getApiOwner()` (`401 Unauthorized` if not `OWNER_EMAIL`):

1. **`GET / POST /api/bcs/vocab/notes`**
   - `GET`: Filter/search Note Khata vault (`?q=`, `?tier=`, `?tag=`, `?leechOnly=1`).
   - `POST`: Accepts single note or bulk array (`1..50` items), checks duplicates & synonym interference, inserts into `bcs_vocab_notes`, auto-creates `2` cards for `active` (`active_cloze` + `active_collocation`, burying Card 2 until tomorrow so Day-1 review doesn't double-expose!) or `1` card for `receptive` (`receptive_context` / `receptive_type`), and updates `bcs_vocab_daily_logs.newNotesAdded`.
2. **`PATCH / DELETE /api/bcs/vocab/notes/[id]`**
   - Updates headword, meanings, collocations, word family, BD mental scene, khata note, or tags. When edited during **Leech Surgery**, clears `needsLeechSurgery = false` on its cards and regenerates card prompts cleanly without losing FSRS `(S, D)` history!
3. **`GET /api/bcs/vocab/queue`**
   - Returns today's prioritized study queue (`learningDue`, `reviewsDue`, `newAvailable`), deterministic 4-button interval previews (`Again`, `Hard`, `Good`, `Easy`) for the active top card, and whether `Undo` is available.
4. **`POST /api/bcs/vocab/review`**
   - Executes `AnkiFSRS6Scheduler.review(card, rating, now, durationMs)` with load balancing across existing `dueStudyDay` counts.
   - Persists updated `bcs_vocab_cards` row, inserts immutable `bcs_vocab_revlogs` row (storing `Before` snapshot for Undo), buries any unreviewed sibling card until `todayStudyDay + 1`, flags `needsLeechSurgery = true` if `lapses >= 4`, and increments `bcs_vocab_daily_logs`.
5. **`POST /api/bcs/vocab/review/undo`**
   - Restores the exact `Before` snapshot from the user's most recent today-session `bcs_vocab_revlogs` row, deletes that revlog entry, and decrements today's counter.
6. **`PATCH /api/bcs/vocab/daily-log`**
   - Debounced optimistic auto-save for Strand 2 (Reading/Listening minutes & source), Strand 3 (4 Original Sentences + corrected AI rewrites + L1 check), Strand 4 (Shadowing + 3/2/1 Monologue + 2 spotted slips), Weekend Swap drills, and 10-Min Never-Miss-Zero toggle.
7. **`PATCH /api/bcs/vocab/preset` & `GET /api/bcs/vocab/export`**
   - `PATCH`: Update `desiredRetention` (`0.75..0.95`, default `0.87`), `campaignStartDate` (`2027-01-01`), `backlogRecoveryMode`, or validated 21-parameter FSRS-6 `weights` (with log-loss evaluation against existing weights over `bcs_vocab_revlogs` so worse weights are automatically rejected!).
   - `GET`: Download `fsrs6-revlogs.csv` (standard Open-Spaced-Repetition optimizer format) or `bcs-note-khata-backup.json` anytime.

*(Also update `src/app/api/health/route.ts` `expectedTables` from `9` to `14`.)*

---

## 2. Step-by-Step Implementation Order (Once You Say "Okay")

1. **Step 1 — FSRS-6 Core & Golden Tests:** Build `src/lib/bcs/fsrs6.ts` and `src/lib/bcs/fsrs6.test.ts`; run `npx tsx src/lib/bcs/fsrs6.test.ts` and confirm 100% pass on all golden vectors before touching UI.
2. **Step 2 — Database Schema & Push:** Add the 5 `bcs_vocab_*` tables & enums to `src/db/schema.ts`, update `/api/health`, and run `npm run db:push` against Neon PostgreSQL 18.
3. **Step 3 — Pedagogy, Khata Parser & Server Loaders:** Build `types.ts`, `pedagogy.ts`, `khata-parser.ts`, `vocab-server.ts`, and all `/api/bcs/vocab/*` endpoints.
4. **Step 4 — Guided 60-Min Workspace & Simple Rulebook:** Build `/bcs/vocab` (`page.tsx`, `loading.tsx`, Flashcard Stage, Khata Upload & Vault, 4-Strand Trackers & 3/2/1 Timer, Retention Stats, and the Bilingual Simple Rulebook).
5. **Step 5 — `/bcs` Hub & Site Simplification:** Build `/bcs/page.tsx`, update `src/proxy.ts` and `TopNav.tsx`, and simplify `/dashboard` and `LandingShowcase.tsx`.
6. **Step 6 — Full Quality Gate:** Run `npx tsx src/lib/bcs/fsrs6.test.ts`, `npm run typecheck`, `npm run lint`, and `npm run build` to guarantee zero errors.
