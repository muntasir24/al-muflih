# Al-Muflih — BCS Preli Digest & Petrobangla Non-Departmental Syllabus Update

## What Changed

### 1. Database Schema (`src/db/schema.ts`)
Added 4 non-destructive columns + 1 index to `syllabus_nodes`:
- `marks_weight` (`integer`, default `0`): Official BPSC / exam marks weight.
- `book_page` (`text`, nullable): Exact page number in **বিসিএস প্রিলি ডাইজেস্ট**.
- `exam_tags` (`jsonb` `string[]`, default `[]`): Exam & ROI tags (`BCS`, `Petrobangla`, `High-Yield`).
- `completed_date` (`text`, nullable): Logical `YYYY-MM-DD` date when a chapter is ticked done directly in the tree (indexed on `(user_id, completed_date)`).

### 2. BCS Preli Digest + Petrobangla Non-Dept Blueprint & Seeder
- `src/lib/syllabus/bcs-non-dept-blueprint.ts`: Complete 200-mark BPSC Preliminary syllabus matched chapter-by-chapter and page-by-page with **বিসিএস প্রিলি ডাইজেস্ট** (`বাংলা ভাষা`, `বাংলা সাহিত্য`, `English Language`, `English Literature`, `বাংলাদেশ বিষয়াবলি`, `আন্তর্জাতিক বিষয়াবলি`, `ভূগোল ও দুর্যোগ`, `নৈতিকতা ও সু-শাসন`, `গাণিতিক যুক্তি`, `মানসিক দক্ষতা`, `সাধারণ বিজ্ঞান`, `কম্পিউটার ও তথ্য প্রযুক্তি`) plus Petrobangla Non-Departmental high-yield priority tags.
- `src/lib/syllabus/seed-bcs-non-dept.ts` + `POST /api/syllabus/seed-bcs` + `npm run db:seed:bcs`: Idempotent, non-destructive import that preserves all existing user progress, HTML notes, chunks, and YouTube links.

### 3. Redesigned Syllabus Tree Map & Book-Reading Workflow
- **1-Click Chapter Tick-Off (`SyllabusTreeView.tsx`)**: Tick any leaf chapter directly in the tree after reading it from the book — immediately rolls up parent `%` and awards study points in the Study Rating Graph & 16-week Heatmap.
- **Book Page (`p.57`), Marks (`15m`), Priority (`★`), and Petrobangla (`PB`) Badges**.
- **Smart Filters & Sorting**: Filter by `All`, `Petrobangla`, `★ High-Yield`, `Unread`, or `Done`; search by Bangla/English title OR book page number; toggle between **BOOK** (exact সূচিপত্র order) and **RANK** (highest marks & priority first).
- **Updated `TopicDetailPanel.tsx`**: Displays book page, marks, priority, exam tags, 1-click "Tick Chapter Read" button, and inline Page/Marks/Priority editor.

## Apply & Verify Locally (PowerShell)

```powershell
# 1. Extract ZIP into your project folder (.env.local is untouched)
Expand-Archive -Path ".\al-muflih-bcs-nondept-update.zip" -DestinationPath "D:\al-muflih" -Force

# 2. Push the new non-destructive columns to Neon PostgreSQL 18
cd D:\al-muflih
npm run db:push

# 3. Seed the BCS Preli Digest + Petrobangla Non-Dept Tree (or click "Load BCS + Petrobangla Tree" in /syllabus)
npm run db:seed:bcs

# 4. Verify TypeScript, ESLint, and Next.js build
npm run typecheck
npm run lint
npm run build
```
