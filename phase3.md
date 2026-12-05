# Phase 3 v1 — Syllabus Tree, HTML Study Notes, Target Chunks, Daily Planner & Study Rating

**Status:** Delivered (v1)  
**Target Stack:** Next.js 16.4.6 (App Router, Turbopack), React 19.2, TypeScript 5.9, Drizzle ORM 0.45, Neon PostgreSQL 18, Tailwind CSS 4.

---

## What Was Built in Phase 3 v1

### 1. Database Schema Extensions (`src/db/schema.ts`)
All new tables include an indexed `user_id` referencing `user.id` (`ON DELETE CASCADE`) and follow dynamic progress computation (no hardcoded parent percentages):

* **`subject_code` enum:** Extended non-destructively with `"math"` and `"academic"`.
* **`user_settings.study_scoring_rules` (JSONB):** Stores customizable `+pts` / `-pts` rules for the Study Rating Graph (`taskDonePoints`, `taskMissPenalty`, `chunkDonePoints`, `htmlUploadBonus`, `dailyGoalTasks`, `zeroStudyPenalty`, `zeroStudyOptional`).
* **`syllabus_nodes`:** Added `target_count` (`integer`, default `0`) and `target_unit` (`text`, default `"parts"` — `"parts" | "sessions" | "hours" | "days"`).
* **`syllabus_chunks`:** Auto-subdivided small target chunks per topic (`chunk_index`, `title`, `is_completed`, `completed_date`).
* **`syllabus_html_files`:** Multiple uploaded `.html` / `.htm` study files per branch stored directly in Neon PostgreSQL 18 ($0/month setup, up to 2 MB per file) with `file_name`, `file_size`, `html_content`, and `uploaded_date`.
* **`daily_study_tasks`:** Today / Tomorrow / date-picked study Todo list linked to `root_node_id` and `branch_node_id`.

### 2. Six Root Subjects & Editable Tree
* Idempotent server helper `ensureSixRootSubjects(userId)` ensures the 6 core roots always exist: **Bangla**, **English**, **GK**, **Math**, **Academic**, and **Other Skill**.
* **Bangla** starts with **Karok** and **Sondhi**; the other 5 roots start empty and ready to grow.
* Full CRUD for sub-branches (add, rename, delete with cascade, and optional nested sub-branches).
* **Live Visual Syllabus Tree Map (`SyllabusTreeView.tsx`):** Displayed right beside the Syllabus Explorer so you can see how many branches have grown under each root, HTML note counts, and dynamic completion `%` at a glance.

### 3. Target Box & Auto-Subdivided Chunks
* In any topic branch, enter a target number (e.g., `6`) and choose a unit (`Parts`, `Sessions`, `Hours`, or `Days`).
* Automatically subdivides into clickable chunks (`Part 1` .. `Part 6`), supports inline renaming of any chunk, preserves completed chunks when resizing, and dynamically rolls up completion `%` to parent branches and roots.

### 4. Multi-HTML Study Note Upload & Built-In Reader
* Upload one or multiple `.html` / `.htm` files (e.g., `index.html`, `karok.html`) to any sub-branch.
* Stored directly in Neon Postgres (`syllabus_html_files`) — zero extra OAuth or paid storage needed.
* Open any uploaded HTML file inside the built-in sandboxed full-screen reader modal (`iframe srcDoc`) or in a new browser tab (`/api/syllabus/files/[id]`).

### 5. Today / Tomorrow Study Task Planner (`StudyTaskPlanner.tsx`)
* Switch quickly between **Today**, **Tomorrow**, or any date.
* 3-step flow: pick from all 6 roots → pick a branch (or quick-add a branch inline) → type which part you will complete → builds a crisp Todo checklist with one-click check-off, move-to-tomorrow, and delete.

### 6. Daily Study Heatmap & Codeforces-Style Study Rating Graph
* **`StudyRatingChart.tsx`:** 30-day Codeforces-style rating graph starting at `600`, colored rating bands, hover/click floating popover, and clickable day log showing exact `+pts` / `-pts` breakdown (completed todos, missed planned todos, target chunks completed, HTML notes uploaded).
* **`StudyHeatmap.tsx`:** 16-week daily study consistency grid with Forgiving Streak ("Never Miss Twice").
* **Settings Integration (`/settings#study-scoring-rules`):** Edit all Study Rating `+pts` / `-pts` rules and reset to defaults anytime.

---

## Apply & Verify Locally (PowerShell)

```powershell
# 1. Extract Patch ZIP into D:\al-muflih (overwrite modified files; .env.local is untouched)
Expand-Archive -Path ".\al-muflih-phase3-v1-patch.zip" -DestinationPath "D:\al-muflih" -Force

# 2. Push new Drizzle schema tables & enum values to Neon PostgreSQL 18
cd D:\al-muflih
npm run db:push

# 3. Verify TypeScript, ESLint 10, and production Next.js 16 build
npm run typecheck
npm run lint
npm run build
```


---

## Phase 3.1 Update — Ibadah Ayah 23:60, Tafseer Info Popovers & Qur'an Tafseer Playlists

* **Surah Al-Mu'minun Checklist (8 Ayahs):**
  * Added **Ayah 23:60** (*"And they who give what they give while their hearts are fearful..."* — Sahih International) with editable question, scoring rule, and Bangla/English Tafseer (Hadith of Aishah RA, Tirmidhi / Ahmad 6/160, 195).
  * Moved the **5-Salah inline picker** (`NO` → pick Fajr/Dhuhr/Asr/Maghrib/Isha) from **Ayah 23:2** to **Ayah 23:9** (*"Did I pray all 5 times today?"*); Ayah 23:2 now focuses cleanly on Khushu (*"Did I pray all Salah with Khushu?"*).
  * Updated **Ayah 23:3** (*Avoid Idle Talk*) to explicitly highlight avoiding idle movies/series, Facebook scrolling, and wasted idle time.
  * Added an interactive **`i` Tafseer Info Popover** (hover on desktop, tap on mobile) to **every Ayah** with easy-to-read Bangla & English Tafseer.
* **Qur'an Tafseer & Lecture Playlist Tracker (`quran_playlists`, `quran_playlist_videos`):**
  * Pre-loaded your 4 starter playlists (**Your Daily Juz** by Ustadh Muhammad Tim Humble, **The Qur'an's Message** by Dr. Yasir Qadhi, **Stories of the Prophets** by Mufti Menk, and **The End Series**) in an elegant collapsible **file-tree folder structure**.
  * Fetches **all videos** directly from YouTube with zero API keys, tracks watched checkboxes in Neon Postgres 18, and includes an **Add Playlist** form for any future YouTube playlist URL.
