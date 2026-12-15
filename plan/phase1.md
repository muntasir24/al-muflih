# Plan • Phase 1: BCS Preli Digest Page-Pace, BCS Countdown & Resume Next Page

> **Session Prompt:** `"Read plan/phase1.md and implement Phase 1 end-to-end. Verify with typecheck, lint, and build."`
> **Target Focus:** **BCS Preliminary ONLY** (*বিসিএস প্রিলি ডাইজেস্ট*, `pp. 03–1038`) · `$0/month` · Non-destructive DB changes · `.env.local` untouched.

---

## 1. Goal & Why This Helps Your BCS Prep
*বিসিএস প্রিলি ডাইজেস্ট* spans **1,036 pages (`p.03` to `p.1038`)**, mapped chapter-by-chapter to the official **200-mark BPSC Preliminary syllabus** in `src/lib/syllabus/bcs-non-dept-blueprint.ts`. Right now `/syllabus` only counts **chapters (`doneLeaves / totalLeaves`)**, which hides three critical daily signals:
1. **True Digest Pages Read (`X / 1,036 pages`)** — a 25-page chapter and a 1-page chapter currently count equally.
2. **BCS Preli Countdown & Required Daily Page Pace** — e.g., *"50th BCS Preli in 75 days → 11 pages/day needed (with 7-day final revision buffer)"*.
3. **1-Click "Resume Digest" + Exact Page-Range Jump** — immediately showing your **next unread Digest page & chapter** (`p.57–60 • কারক ও বিভক্তি`) on `/dashboard` and `/syllabus`, plus making the tree search box match **any page number inside a range** (typing `58` finds `p.57–60` immediately while holding your physical book).

---

## 2. Locked Architecture & Design Guardrails
- **Dynamic Computation Rule:** NEVER store hardcoded `readPages` or `%` totals in the database. Compute unique page totals dynamically from Non-Dept leaf nodes (`parseBookPageRange(node.bookPage)`).
- **Zero Non-BCS Clutter:** Keep all labels, defaults, and examples strictly focused on **BCS Preliminary** (leaving `Departmental` untouched for future MSc CSE prep).
- **Visual Style ("ShobdoAI Minimalist White"):** `#FBFBF8` canvas, `#FFFFFF` surface cards, `#111111` bold ink borders, `#16A34A` emerald accents, `#FACC15` yellow badges, `JetBrains Mono` for page numbers & pace metrics, bilingual `EN / বাং` support via `useUiLanguage()`.

---

## 3. Database Schema Changes (`src/db/schema.ts`)
Add 2 lightweight nullable columns to `user_settings` for zero-join SSR on `/dashboard` and `/syllabus`:
- `targetExamName: text("target_exam_name")` (default/placeholder: `"50th BCS Preliminary"`)
- `targetExamDate: text("target_exam_date")` (`YYYY-MM-DD`, nullable)

Run `npm run db:push` (100% additive, zero data loss).

---

## 4. Exact Computation & Server Logic

### A. Digest Page Math & Range Helper (`src/lib/syllabus/digest-pace.ts` — NEW)
Create a pure TypeScript helper shared by `/dashboard` and `/syllabus`:
1. **Filter BCS Digest Leaves:**
   - Leaf nodes (`children.length === 0`, `depth > 0`, `subjectCode` in `["bangla", "english", "gk", "math", "academic"]`) that have a valid `bookPage` parsed via `parseBookPageRange(node.bookPage)`.
2. **Unique Page Set (No Double-Counting Shared Pages):**
   - Build a `Set<number>` of unique page integers (`fromNum .. toNum`, clamped `1..1200`):
     - `totalDigestPages`: union of all Digest leaf page ranges (`~1,036` pages).
     - `readDigestPages`: union of page ranges of leaves where `status === "completed"` (or `computedProgress >= 100`).
     - Per-root breakdown: `Bangla`, `English`, `GK`, `Math`, `Academic (Science & ICT)`.
3. **Next Unread Digest Chapter (`nextUnreadChapter`):**
   - Sort unread Digest leaf nodes in exact book order `(fromPage ASC, sortOrder ASC)`.
   - Return `{ nodeId, rootId, title, subjectCode, bookPageLabel, pageCount, marksWeight }`.
4. **BCS Daily Page Pace Calculator:**
   - Given `todayLogical` and `targetExamDate`:
     - `daysRemaining = Math.max(1, diffDays(todayLogical, targetExamDate))`
     - `unreadPages = Math.max(0, totalDigestPages - readDigestPages)`
     - `effectiveStudyDays = Math.max(1, daysRemaining - 7)` (reserves final 7 days before BCS Preli for pure revision/mocks)
     - `pagesPerDay = Math.ceil(unreadPages / effectiveStudyDays)`
5. **Page-Range Search Helper (`doesBookPageContain(bookPage, query)`):**
   - If the user types digits like `58` or `p.58` (or Bangla digits `৫৮`) in `SyllabusTreeView` search, parse the integer `n` and return `true` for any node whose `[fromNum, toNum]` range satisfies `fromNum <= n && n <= toNum`.

### B. Target BCS Date API (`PATCH /api/syllabus/target-exam` — NEW)
- Zod-validated `{ targetExamName: string | null, targetExamDate: string | null }` (`YYYY-MM-DD`).
- Updates `user_settings` for `owner.userId`.

---

## 5. UI Components & Integration

### A. `/syllabus` Digest Pace & Target Banner (`src/components/syllabus/DigestPaceBar.tsx` — NEW)
Render right below the header in `src/components/syllabus/SyllabusWorkspace.tsx`:
- **Book Page Progress:** `BCS PRELI DIGEST: 312 / 1,036 PAGES READ (30.1%)` with `#16A34A` progress bar + 5 subject page pills (`Bangla`, `English`, `GK`, `Math`, `Academic`).
- **1-Click Resume Next Page CTA:** Clicking **`Resume: p.57–60 • কারক ও বিভক্তি (4p)`** auto-expands and selects that exact leaf in `SyllabusTreeView` + scrolls `TopicDetailPanel` into view.
- **BCS Countdown & Inline Date Setter:** Shows e.g. **`50th BCS Preli • 75d left → 11 pages/day (incl. 7d revision buffer)`** with inline edit for exam title & date.

### B. Range-Aware Page Jump in `SyllabusTreeView.tsx`
- Wire `doesBookPageContain` into `SyllabusTreeView`'s search filter so typing any physical Digest page number (`3` to `1038`, English or Bangla digits) filters straight to the exact chapter covering that page.

### C. `/dashboard` Quick Resume Link (`src/app/dashboard/page.tsx`)
- Show `Digest: X/1,036p (Y%) · Next: p.57 কারক` on Module `02 Syllabus & Study`, linking to `/syllabus?focusNode=<nodeId>` so clicking opens `/syllabus` focused on your next unread Digest page.

---

## 6. Files to Create / Modify
- **Create:**
  - `src/lib/syllabus/digest-pace.ts`
  - `src/app/api/syllabus/target-exam/route.ts`
  - `src/components/syllabus/DigestPaceBar.tsx`
- **Modify:**
  - `src/db/schema.ts` (add `targetExamName`, `targetExamDate` to `userSettings`)
  - `src/lib/syllabus/types.ts` (include `targetExamName`, `targetExamDate` in `SyllabusWorkspacePayload`)
  - `src/lib/syllabus/server.ts` (load `targetExamName`, `targetExamDate` in `loadSyllabusWorkspace`)
  - `src/components/syllabus/SyllabusTreeView.tsx` (add range-aware Digest page search)
  - `src/components/syllabus/SyllabusWorkspace.tsx` (render `DigestPaceBar` + `?focusNode=` support)
  - `src/app/dashboard/page.tsx` (display Digest page progress + Resume link)

---

## 7. Verification Gate
```powershell
npm run db:push
npm run typecheck
npm run lint
npm run build
```
- Smoke test:
  1. Open `/syllabus`, set Target Exam to `"50th BCS Preli"` and an exam date — confirm `pages/day` calculates accurately.
  2. Type `58` (or `৫৮`) in the Syllabus Tree search box — confirm `কারক ও বিভক্তি (p.57–60)` matches immediately.
  3. Tick off a 4-page chapter — confirm `Read Pages` increases by `+4p` and `Resume` advances to the next unread Digest page.
