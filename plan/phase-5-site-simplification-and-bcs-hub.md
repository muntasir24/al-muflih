# Phase 5 — Site Simplification & 53rd BCS Hub (`/bcs`)

## Goal
Make **Al-Muflih** noticeably simpler, calmer, and faster to navigate—removing visual clutter while introducing a clean **`53rd BCS`** architecture (`/bcs` → `/bcs/vocab`) ready for every future BCS syllabus section you bring from `Strategy/`.

---

## 1. Simplified Navigation (`src/components/shell/TopNav.tsx` & `src/proxy.ts`)

- **Top Navigation Links (3 Crisp Items Only):**
  1. `Overview` / `ড্যাশবোর্ড` (`/dashboard`)
  2. `Daily Ibadah` / `দৈনিক ইবাদাহ` (`/ibadah`)
  3. `53rd BCS` / `৫৩তম বিসিএস` (`/bcs` — active highlight for `/bcs` and `/bcs/*`)
- **Route Protection (`src/proxy.ts`):**
  - Add `"/bcs/:path*"` to `config.matcher` so `/bcs` and `/bcs/vocab` enjoy the exact same fast zero-DB-wake cookie guard and single-owner lock (`requireOwner()`) as `/ibadah`.

---

## 2. Simplified Daily Command Center (`src/app/dashboard/page.tsx`)

Currently `/dashboard` has a `/api/health` developer button, a redundant banner, 4 KPI cards, and 3 long quick-access cards. We will streamline `/dashboard` into a **quiet, 2-block Daily Mission view** you can scan in **2 seconds** every morning:

1. **Minimal Greeting Strip:**
   - `BISMILLAH • YYYY-MM-DD (Dhaka)` + `Assalamu Alaikum, {Name}` + clean `Settings` button *(removing the noisy `/api/health` developer pill from the daily header)*.
2. **Mission Block 01 — Daily Ibadah & Spiritual Covenant:**
   - Compact inline metrics: `5 Wakt: X/5` · `Al-Mu'minun: X/8` · `Surahs/Duas: X/Y` · `Streak: Xd`
   - Direct emerald CTA: **`Open Daily Ibadah →`** (`/ibadah`)
3. **Mission Block 02 — 53rd BCS Study (`Day X / 300` · Starting Jan 1):**
   - Compact inline metrics: `Due Flashcards: N` · `Today's Khata Words: X/8` · `60-Min Routine: X/4 Strands` · `Retained Bank: M / 2,100`
   - Direct ink/emerald CTAs: **`Start 1h Vocab Session →`** (`/bcs/vocab`) + **`53rd BCS Hub`** (`/bcs`)

---

## 3. Clean 53rd BCS Syllabus Hub (`src/app/bcs/page.tsx`)

Acts as your 10-month master study board (`Jan 1, 2027` → `Oct 28, 2027`):
- **Top Campaign Banner:** Shows `Days Until Jan 1 Start` (or `Day X of 300` once Jan 1 arrives), overall BCS consistency streak, and today's due FSRS load.
- **Active Module Card (Featured Emerald Shadow):**
  - **Module 01 • English Vocabulary, Sentence Building & Fluency (`1h / day`)**
  - Shows current Phase (`Phase 1–5`), Due FSRS-6 cards, Khata words (`X / 2,100`), Running words read (`X / 300k`), Original sentences (`X / 960`), and two direct buttons:
    - **`Open Today's 60-Min Workspace →`** (`/bcs/vocab`)
    - **`Read Simple Rulebook`** (`/bcs/vocab?tab=rulebook`)
- **Upcoming Syllabus Slots (Quiet Minimal Cards — Ready for Your Next `Strategy/` Uploads):**
  - Cleanly structured placeholders for the remaining BCS sections (*English Grammar & Literature*, *Bangla Language & Literature*, *Bangladesh & International Affairs*, *Mathematical Reasoning & Mental Ability*, *General Science, Computer & Ethics*) marked `Ready for Strategy Integration` so future expansions snap into `/bcs/[section]` with zero redesign.

---

## 4. Quieter Public Landing Page (`src/components/landing/LandingShowcase.tsx`)

- Keep the env setup helper when `.env.local` is unconfigured.
- Simplify the hero and overview copy to reflect Al-Muflih's true purpose: **Private Daily Ibadah & 53rd BCS Scientific Study Workspace**, trimming repetitive technical stack marketing text.
