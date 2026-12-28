# 04 • Phase 4: Simple Bilingual Rulebook, Gemini 4 Neon `SKILL.md` Pack & Verification

## Goal
Make the entire 3-hour daily routine effortless to understand on Day 1 and Day 250 via a bilingual **`Simple EN / সহজ বাংলা` Rulebook** (Tab 04) + ready-to-install **`SKILL.md` definitions** for `gemini.google.com` (Gemini 4 Neon).

---

## 1. Tab 04 • Simple Bilingual Rulebook (`NewspaperRulebookTab.tsx`)

Written in clear, encouraging `Simple EN` and `সহজ বাংলা` (matching `SimpleRulebookTab.tsx` in Module 01):

1. **Why 3 Hours This Exact Way (`655 / 1,000` Merit Marks):**
   - Explains why reading 39-page `পত্রিকা_সমাচার_.pdf` cover-to-cover fails (5–7 hours, 30% duplicates/noise) and why AI comics/videos/same-day double quizzes hurt memory, whereas `4 × 45m` Brain-First blocks build Written English (`200`), BD Affairs (`200`), Int. Affairs (`100`), Bangla Translation/Essay (`55`), and Viva (`100`).
   - Clear reminder box: **Protect the Other 47.5% (`95/200` Prelims Marks)** in your separate daily Math/Bangla/Science/ICT core block!
2. **The 2-Thread Gemini 4 Neon Rule (Zero NotebookLM Needed!):**
   - **Thread 1 (Morning Triage — 1 Turn Only):** Attach today's `পত্রিকা_সমাচার_.pdf`, run `/bcs-news-triage`, copy response, paste into Al-Muflih's **1-Paste Importer**.
   - **Thread 2 (Pen-First Coach — Zero PDF Bloat):** Upload photos of your handwritten translation & 20-minute writing draft with `/bcs-translator-mentor` and `/bcs-writing-coach` (saves 90% of your 5-hour Neon quota and keeps feedback razor-sharp!).
   - **Mobile Voice (`Gemini Live`):** Run Block 4 `3/2/1` (or `4/3/2`) + 3 Viva questions hands-free with earphones.
3. **Step-by-Step 4×45m Daily Checklist & Friday Zero-AI Rule:**
   - Visual summary of Minutes `0–45`, `45–90`, `90–135`, `135–180`, Friday Simulation Day, and the **20-Minute Zero-Day Survival Button**.
4. **The 10-Tab Physical Binder Khata Guide:**
   - Exact list of the 10 permanent tabs + how to write `3–5 paraphrased bullets + 1 verified "Why?" causal line` in 10 minutes.

---

## 2. Ready-to-Install Gemini 4 Neon `SKILL.md` Pack (1-Click Copy in Tab 04 + Saved in Repo)

Users can copy each skill with 1 click into `gemini.google.com -> Customize -> Skills -> Create manually` (and we can also optionally place workspace versions in `.agents/skills/` if you ever want to run triage inside Antigravity!):

### Skill 1: `bcs-news-triage` (Replaces NotebookLM!)
- **Closed-PDF Grounding Rules:**
  - *Strictly analyze ONLY the attached newspaper PDF. Do NOT use external web search or memory to invent figures.*
  - *Every GK statistic, date, law, or constitutional article MUST include `[Page X, Newspaper Name]`. Mark illegible numbers `[Unclear in scan — check Page X]`.*
- **Outputs:**
  1. **Skip & Duplicate Merge List:** Flags PR interviews, sports politics, partisan fluff, and merges duplicate coverage of the same story.
  2. **Top-2 Ranked Selection:** Picks **#1 English Anchor Editorial** (`~700–1,100w`, high BCS Written/Viva value, clean Grade 10–14 prose) and **#1 Bangla Complementary Policy Op-Ed** (different BCS syllabus theme, rich domestic data), explaining *why* each won #1 and which **Thematic Tab (1–10)** it maps to.
  3. **12-Bullet Cited High-Yield GK Digest:** Sweeps all remaining 34+ articles so zero exam facts are lost.
  4. **5 High-Utility English Collocations + 2 Mentor Sentences** (from the #1 English Anchor) + **5 `"Why / So What?"` Causal Questions**.
  5. **`---AL-MUFLIH-IMPORT---` Compact JSON Block:** Enables 1-paste, zero-typing import into `/bcs/newspaper`!

### Skill 2: `bcs-translator-mentor` (Block 2 — 65 Written Marks)
- Enforces **2-Pass Hint-First Contrastive Audit**:
  - **Pass 1:** Never rewrites first! Flags up to 5 Bangladeshi L1 transfer flaws (`SOV -> SVO order`, `literal translation vs collocation`, `missing copula / 3rd-person -s / tense`, `wrong preposition / article`, `register`) with 1-line hints and waits for user's self-repair.
  - **Pass 2:** Scores revised attempt `/25`, shows a *Daily Star / Prothom Alo*-grade benchmark translation, and gives 3 reusable bilingual collocations.

### Skill 3: `bcs-writing-coach` (Block 3 — 200-Mark Written English)
- Enforces **2-Pass Focused Written Corrective Feedback**:
  - **Pass 1:** Transcribes unclear handwriting if needed, flags **ONLY** errors from the user's **2 locked weekly error categories** (+ severe meaning-breakers) via metalinguistic hints, asks **1 Socratic counterargument/depth question**, and waits.
  - **Pass 2:** Scores revised draft `/10` on 4 BPSC criteria (`Data & Balance`, `Organization`, `Grammar`, `Formal Collocations`) and upgrades **only the 2 weakest sentences**.

### Skill 4: `bcs-sentence-builder` (Block 2 Syntax & Clause Control)
- Generates 3 Sentence-Combining exercises from today's news facts (`relative clause`, `participle phrase`, `although/whereas concession`, `nominalization`), waits for handwritten/typed attempt, then critiques and shows 1 *Daily Star / Economist*-grade upgrade.

---

## 3. Testing, Reset Controls & Verification Plan (When We Implement)

1. **Testing Reset Panel:** Matches `/ibadah` and `/bcs/vocab` (`Reset Today's Newspaper Log` or `Reset All Newspaper & GK Data to Day 0`).
2. **Automated Verification:**
   - `npm run test:fsrs` — Confirm FSRS-6 engine & Day-0 burying / load-balancer parity pass 100%.
   - `npm run typecheck` — Zero TypeScript errors across schema, API routes, and components.
   - `npm run lint` — Clean ESLint pass.
   - `npm run db:push` & `/api/health` — Verify all `19` Neon PostgreSQL 18 tables are synced (`schemaReady: true`).
