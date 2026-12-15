# Plan • Phase 4: BCS Digest Confusing-Pair / 1-Liner Trap Cards & Text-to-MCQ (Zero Photo)

> **Session Prompt:** `"Read plan/phase4.md and implement Phase 4 end-to-end. Verify with typecheck, lint, and build."`
> **Target Focus:** **BCS Preliminary** (*বিসিএস প্রিলি ডাইজেস্ট*) & **MSc CSE** · `$0/month` · Text-only Neon Postgres (`0 bytes` image storage).

---

## 1. Goal & Why This Helps Your BCS Prep
While reading *বিসিএস প্রিলি ডাইজেস্ট* (`pp. 03–1038`), a huge portion of `-0.50` BCS Preliminary mistakes come from **confusing pairs & micro-exceptions** where snapping and cropping a full-page photo is unnecessary friction:
- *বাংলা সাহিত্য ও ব্যাকরণ:* সমনামের বা কাছাকাছি নামের গ্রন্থ (*রবীন্দ্রনাথের 'সঞ্চয়িতা' vs নজরুলের 'সঞ্চিতা'*), *ণ-ত্ব ও ষ-ত্ব বিধানের নিপাতনে সিদ্ধ*, *উপসর্গ vs অনুসর্গ*.
- *বাংলাদেশ বিষয়াবলি:* সংবিধানের কাছাকাছি অনুচ্ছেদ (*অনুচ্ছেদ ২৭ vs ২৮ vs ২৯*), মুক্তিযুদ্ধের সেক্টর ও সাব-সেক্টর.
- *আন্তর্জাতিক বিষয়াবলি:* কাছাকাছি নামের সংস্থা ও চুক্তি (*UNCTAD vs UNCITRAL vs UNCLOS*).
- *English:* Confusing prepositions & literary titles (*`Die of` vs `Die from` vs `Die by`*, *`Ulysses` by Tennyson vs James Joyce*).

Right now, adding to your MCQ bank requires **uploading a photo**, and chapter `notesMd` is just a static text block.

This phase adds a **10-second "Pin Digest Trap / Confusing Pair"** box inside every chapter (`TopicDetailPanel`) and `/exams`, letting you:
1. **Save structured `A vs B` Confusing-Pair & 1-Liner Trap Cards** (with Digest page number e.g. `p.184`) using **0 API calls**.
2. **1-Click Convert Pasted Digest Text → 2–4 BCS-Standard MCQs** via Gemini Free Tier (`text-only`, 5x faster and far lighter on Free quota than image OCR!) straight into `syllabus_mcqs` so your own pinned traps show up in BCS Model Tests & Daily Retention Mix.

---

## 2. Database Schema Changes (`src/db/schema.ts`)
Add 1 lightweight text table `syllabus_trap_notes` (`user_id` indexed, `ON DELETE CASCADE`):
```ts
export const syllabusTrapNotes = pgTable(
  "syllabus_trap_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => syllabusNodes.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("pair"), // 'pair' | 'one_liner' | 'mnemonic'
    title: text("title").notNull(), // e.g. "সঞ্চিতা vs সঞ্চয়িতা" or "অনুচ্ছেদ ২৭ vs ২৯"
    bodyMd: text("body_md").notNull(), // Crisp comparison or exception rule
    bookPage: text("book_page"), // e.g. "184"
    isStarred: boolean("is_starred").notNull().default(true),
    convertedMcqCount: integer("converted_mcq_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("trap_notes_user_node_idx").on(table.userId, table.nodeId),
    index("trap_notes_user_starred_idx").on(table.userId, table.isStarred),
  ]
);
```
Run `npm run db:push` (100% additive).

---

## 3. API Routes & Text-to-MCQ Gemini Helper

### A. Trap Card CRUD Endpoints
- `GET / POST /api/syllabus/traps` — List or create a trap card (`{ nodeId, kind, title, bodyMd, bookPage }`).
- `PATCH / DELETE /api/syllabus/traps/[id]` — Edit, toggle `isStarred`, or delete.

### B. Fast Text-to-MCQ Generator (`POST /api/exams/from-text` — NEW, helper in `src/lib/exams/gemini.ts`)
- `generateMcqsFromDigestText({ userId, nodeId, topicBreadcrumb, bookPage, rawText, count: 2..5, model })`:
  - Takes typed/pasted Bangla or English lines, `A vs B` confusing pairs, or Digest table rows (zero image base64 payload!).
  - Generates `2–4` high-precision **BCS Preliminary** (or **MSc CSE** if under `Departmental`) 4-option MCQs specifically testing both sides of the confusing pair/exception, complete with 360° `whyOthersWrong` dissection and `referenceSource: "বিসিএস প্রিলি ডাইজেস্ট • পৃ. ১৮৪"`.
  - Runs `evaluateMcqDuplicate` (`src/lib/exams/types.ts`) and saves directly to `syllabus_mcqs` (or stages in `McqUploadBankTab` drafts when run from `/exams`).

---

## 4. UI Components & UX Specs

### A. Inside `TopicDetailPanel.tsx` (`/syllabus`) — "BCS Digest Trap & Confusing-Pair Pinboard"
Placed cleanly inside every chapter detail card:
- **10-Second Capture Form:**
  - Type pills: `[⚡ Confusing Pair (A vs B)]` · `[📌 1-Liner Exception]` · `[💡 Mnemonic]`
  - `Title`, `Comparison / Rule`, and auto-prefilled Digest `Page` from `node.bookPage`.
  - Two buttons:
    1. **`Save Trap Card (0 API)`** — instant DB save.
    2. **`Save + Make 3 BCS MCQs ★`** — saves the card AND generates 3 targeted MCQs into that chapter's bank.
- **Pinned Cards List:**
  - Crisp `#FFFDF0` cards with `#111111` border showing `p.184`, `A vs B` note, `★` toggle, and a 1-click `Make MCQs` button if not yet converted.

### B. Inside `McqUploadBankTab.tsx` (`/exams`) — "Paste Digest Text → MCQs" Mode
- Beside the Photo Scanner dropzone, add a clean **`Paste Text / Confusing Fact (No Photo)`** toggle:
  - Type a Digest page number (e.g. `184` → auto-selects matching chapter via `parseBookPageRange`) or pick any topic, paste 1–10 lines, choose `3` or `5` Qs, and stage MCQ drafts immediately.

### C. Pre-BCS Revision Sheet in `MistakeBoxTab.tsx` (`/exams → Mistake Vault`)
- Collapsible **`★ Starred Digest Traps (N)`** strip at the top of `Mistake Vault` so during your final BCS revision week you can review all your pinned `A vs B` traps alongside due spaced-repetition mistakes in one view.

---

## 5. Files to Create / Modify
- **Create:**
  - `src/app/api/syllabus/traps/route.ts`
  - `src/app/api/syllabus/traps/[id]/route.ts`
  - `src/app/api/exams/from-text/route.ts`
  - `src/components/syllabus/ChapterTrapPinboard.tsx`
- **Modify:**
  - `src/db/schema.ts` (add `syllabusTrapNotes`)
  - `src/lib/syllabus/types.ts` & `src/lib/syllabus/server.ts` (attach `trapNotes` to `SyllabusNodeDTO`)
  - `src/lib/exams/gemini.ts` (add `generateMcqsFromDigestText`)
  - `src/components/syllabus/TopicDetailPanel.tsx` (embed `ChapterTrapPinboard`)
  - `src/components/exams/McqUploadBankTab.tsx` (add Text-to-MCQ toggle beside Photo Scanner)
  - `src/components/exams/MistakeBoxTab.tsx` (add collapsible Starred Digest Traps review drawer)

---

## 6. Verification Gate
```powershell
npm run db:push
npm run typecheck
npm run lint
npm run build
```
- Smoke test:
  1. Pin a `Confusing Pair` (`সঞ্চিতা vs সঞ্চয়িতা`, `p.184`) in `/syllabus` with `0 API` — refresh and verify persistence.
  2. Click **`Make 3 BCS MCQs ★`** — verify 3 non-duplicate Bangla MCQs with `Ref: বিসিএস প্রিলি ডাইজেস্ট • পৃ. ১৮৪` are added to `/exams` under that exact chapter.
