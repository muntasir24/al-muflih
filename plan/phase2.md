# Plan • Phase 2: 3-Cycle BCS Digest Revision Tracker (`R1 → R2 → R3★`) & Decay Alerts

> **Session Prompt:** `"Read plan/phase2.md and implement Phase 2 end-to-end. Verify with typecheck, lint, and build."`
> **Target Focus:** **BCS Preliminary** (*বিসিএস প্রিলি ডাইজেস্ট*) & **MSc CSE** · `$0/month` · Non-destructive DB columns · Existing completed chapters auto-map to `R1`.

---

## 1. Goal & Why This Helps Your BCS Prep
When studying the full 200-mark syllabus from *বিসিএস প্রিলি ডাইজেস্ট* (`1,036` pages), a single read (`✓ Done`) creates a false sense of security: by the time you reach *সাধারণ বিজ্ঞান* (`p.890`), facts from *বাংলা সাহিত্য* (`p.104`) read 3 weeks earlier fade to blurry memory—leading directly to `-0.50` negative marks between two close options in BCS Preli.

BCS Cadre toppers lock in the Digest with a **3-Pass Revision Cycle**:
- **`R1` (1st Read):** Careful Digest reading + underlining core facts & past BCS questions.
- **`R2` (1st Revision + MCQ Drill):** Fast re-read of underlined lines + chapter MCQ check (`10–14 days` after `R1`).
- **`R3★` (Final BCS Lock):** Rapid scan of only tricky facts/exceptions (`21–30 days` later & pre-BCS sprint).

This phase upgrades every leaf chapter from a binary checkbox into a **1-tap `Unread → R1 → R2 → R3★` revision cycle** with **amber Stale-Chapter decay badges (`>14d`)**, a **`↻ Stale >14d` quick filter** in the tree, and **Study Rating points** whenever you revise old chapters!

---

## 2. Locked Architecture & Design Guardrails
- **Zero Lost Progress:** Every chapter already marked `status = "completed"` automatically normalizes to **`R1`** (`revisionCount = 1`, `lastReviewedDate = completedDate`).
- **Dynamic Rollup Rule:** Parent folders & roots continue computing `computedProgress` dynamically from leaf nodes (`R1+` counts as `100%` first-pass coverage; also expose dynamic `r2PlusLeafCount` / `r3LeafCount` summary counts).
- **Zero UI Friction:** Keep 1-click speed in `SyllabusTreeView`—no modals or popups just to tick a chapter.

---

## 3. Database Schema Changes (`src/db/schema.ts`)
Add 2 non-destructive columns + 1 index to `syllabus_nodes`:
- `revisionCount: integer("revision_count").notNull().default(0)` (`0` = unread, `1` = `R1`, `2` = `R2`, `3+` = `R3★`)
- `lastReviewedDate: text("last_reviewed_date")` (`YYYY-MM-DD` logical date of most recent read/revision; indexed on `(user_id, last_reviewed_date)`)
- Extend `StudyScoringRules` (`src/lib/syllabus/types.ts` & `user_settings.study_scoring_rules`):
  - `revisionDonePoints: number` (default `10` pts per `R2`/`R3` revision pass logged on `lastReviewedDate`, feeding your Codeforces-style Study Rating Graph & 16-Week Heatmap).

Run `npm run db:push` (100% additive).

---

## 4. Exact Server & API Logic

### A. Normalization & Stale Decay Calculation (`src/lib/syllabus/server.ts`)
- When mapping `syllabusNodes` to `SyllabusNodeDTO`:
  - `effectiveRevisionCount = row.status === "completed" ? Math.max(1, row.revisionCount) : 0`
  - `effectiveLastReviewedDate = row.lastReviewedDate ?? row.completedDate ?? null`
  - Compute `daysSinceReview` against `todayLogical` (`null` if unread).
  - Compute `isStale`:
    - `R1`: stale if `daysSinceReview >= 14`
    - `R2`: stale if `daysSinceReview >= 30`
    - `R3+`: stale if `daysSinceReview >= 45`
- Also aggregate per-node MCQ counts (`mcqCount`, `mistakeMcqCount`) from `syllabus_mcqs` in `loadSyllabusWorkspace`'s `Promise.all` so each chapter in `TopicDetailPanel` can offer a 1-click **"Drill Chapter MCQs"** button right after revising!

### B. Node PATCH Endpoint (`src/app/api/syllabus/nodes/[id]/route.ts`)
Extend `patchNodeSchema` to accept `revisionAction?: "advance" | "set" | "reset"` and optional `revisionCount?: number`:
- `0 → 1` (`R1`): sets `status = "completed"`, `leafProgress = 100`, `revisionCount = 1`, `completedDate = todayLogical`, `lastReviewedDate = todayLogical`.
- `1 → 2` (`R2`) and `2 → 3` (`R3★`): keeps `status = "completed"`, updates `revisionCount`, sets `lastReviewedDate = todayLogical` (**preserves original `completedDate`** so historical `R1` points on the original day never shift!), and runs `syncDailyStudyScore(owner.userId, todayLogical, todayLogical)`.
- `reset` (available inside `TopicDetailPanel`): resets `status = "not_started"`, `leafProgress = 0`, `revisionCount = 0`, `completedDate = null`, `lastReviewedDate = null`.

### C. Study Scoring Integration (`src/lib/syllabus/scoring.ts`)
- In `computeStudyDayScore`:
  - `completedDate === date`: awards first-read topic completion points (`R1`).
  - `lastReviewedDate === date && lastReviewedDate !== completedDate && revisionCount >= 2`: awards `+revisionDonePoints` (`+10 pts`, breakdown item: `"Revised (R2): কারক ও বিভক্তি"`).

---

## 5. UI Components & UX Specs

### A. `SyllabusTreeView.tsx` — Cycle Pill (`[ ] → R1 → R2 → R3★`) & `Stale` Filter
- On leaf chapters:
  - **Unread (`0`):** Clean square `[ ]` (click → marks `R1`).
  - **`R1` (`1`):** Emerald pill `R1` (click → advances to `R2`).
  - **`R2` (`2`):** Deep navy/emerald pill `R2` (click → advances to `R3★`).
  - **`R3★` (`3+`):** Crisp `#FACC15` + `#111111` badge `R3★` (locked exam-ready; reset lives safely inside `TopicDetailPanel` so an accidental tap in the tree never wipes `R3★`).
- **Stale Decay Pill:** When `isStale === true`, show a compact amber mono badge `18d ↻` beside `p.XX`.
- **Filter Tabs:** Add `↻ Stale` beside `All | Unread | Done` so you can pull up all decaying Digest chapters in 1 click.

### B. `TopicDetailPanel.tsx` — 4-Step Revision Bar & Chapter Drill Link
- Show a crisp 4-segment stepper:
  - `[ Unread ]` · `[ ✓ R1: 1st Read ]` · `[ ↻ R2: Revise ]` · `[ ★ R3: Final Lock ]`
- Show dates below: `1st Read: YYYY-MM-DD • Last Revised: YYYY-MM-DD` + chapter MCQ count (`14 MCQs • 2 Mistakes`) with a 1-click **`Drill Chapter MCQs →`** link (`/exams?drillNode=<id>`).

---

## 6. Files to Create / Modify
- **Modify:**
  - `src/db/schema.ts` (`revisionCount`, `lastReviewedDate` + index on `syllabusNodes`)
  - `src/lib/syllabus/types.ts` (extend `SyllabusNodeDTO`, `StudyScoringRules`, `StudyDayBreakdownItem`)
  - `src/lib/syllabus/server.ts` (populate revision fields, `isStale`, and per-node MCQ counts)
  - `src/lib/syllabus/scoring.ts` (award `revisionDonePoints` on `lastReviewedDate`)
  - `src/app/api/syllabus/nodes/[id]/route.ts` (handle revision state transitions & score sync)
  - `src/components/syllabus/SyllabusTreeView.tsx` (`R1/R2/R3★` badge, stale pill, `↻ Stale` filter)
  - `src/components/syllabus/TopicDetailPanel.tsx` & `src/app/exams/page.tsx` (4-step Revision Bar + `?drillNode=` deep-link)

---

## 7. Verification Gate
```powershell
npm run db:push
npm run typecheck
npm run lint
npm run build
```
- Smoke test:
  1. Confirm previously completed chapters automatically appear as `R1`.
  2. Advance a chapter `Unread → R1 → R2 → R3★`, refresh (`F5`), and confirm persistence in Neon Postgres.
  3. Confirm revising an older chapter awards `+10` revision points in today's Study Rating Graph & Heatmap.
