# Plan • Phase 3: Official 200-Mark BCS Preli Model Test Builder & `-0.50` Negative-Mark Analytics

> **Session Prompt:** `"Read plan/phase3.md and implement Phase 3 end-to-end. Verify with typecheck, lint, and build."`
> **Target Focus:** **BCS Preliminary (Official 200-Mark BPSC Ratio, `-0.50` Negative)** + **MSc CSE (Departmental)** · `$0/month` · Zero extra API calls · Zero DB migrations needed.

---

## 1. Goal & Why This Helps Your BCS Prep
Right now in `src/components/exams/TakeExamTab.tsx`, clicking **`BCS Preli (-0.50 • 36s)`** sets `-0.50` negative mark and `36s/Q`, **but samples questions uniformly at random across your entire bank**! If 65% of your saved MCQs so far are from *বাংলা* and *বাংলাদেশ বিষয়াবলি*, a 50-question mock won't follow the real BPSC Preliminary paper structure.

Furthermore, in BCS Preliminary, **`-0.50` negative marking** is brutal (2 wrong guesses erase 1 full correct mark—requiring `>33.3%` accuracy on guesses just to break even!). Mastering **subject-wise balance + `-0.50` guessing discipline** easily saves `10–15 marks` on exam day.

This phase upgrades `/exams → Take Exam` with:
1. **True BPSC 200-Mark Stratified Model Tests** (`25 / 50 / 100 / 200 Qs`) matching the exact official 10-part BPSC mark distribution from your saved Digest MCQs (plus keeping your clean **MSc CSE Departmental** preset separate for future MSc prep).
2. **Post-Exam `-0.50` Negative-Mark Bleed & 10-Subject BCS Scorecard** showing exactly where marks were earned vs. bled to wrong guesses.

---

## 2. Official BPSC 200-Mark Subject Distribution (`src/lib/exams/bcs-blueprint-sampler.ts` — NEW)

Map every Non-Dept MCQ via its `nodeId` ancestor chain in `bcs-non-dept-blueprint.ts` into the **10 official BPSC Preliminary buckets (200 Marks Total)**:

| # | Official BPSC Subject | Digest Root / Section Match | Official Marks | Share (%) |
| :- | :--- | :--- | :---: | :---: |
| 1 | **বাংলা ভাষা ও সাহিত্য** | `subjectCode === "bangla"` (Language 15 + Lit 20 / Digest 30–35m) | **35** | `17.5%` |
| 2 | **English Language & Literature** | `subjectCode === "english"` (Lang 20 + Lit 15) | **35** | `17.5%` |
| 3 | **বাংলাদেশ বিষয়াবলি** | `gk` → *বাংলাদেশ বিষয়াবলি* | **30** | `15.0%` |
| 4 | **আন্তর্জাতিক বিষয়াবলি** | `gk` → *আন্তর্জাতিক বিষয়াবলি* | **20** | `10.0%` |
| 5 | **ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা** | `gk` → *ভূগোল...* | **10** | `5.0%` |
| 6 | **সাধারণ বিজ্ঞান** | `academic` → *সাধারণ বিজ্ঞান* | **15** | `7.5%` |
| 7 | **কম্পিউটার ও তথ্যপ্রযুক্তি** | `academic` → *কম্পিউটার ও তথ্য প্রযুক্তি* | **15** | `7.5%` |
| 8 | **গাণিতিক যুক্তি** | `math` → *গাণিতিক যুক্তি* | **15** | `7.5%` |
| 9 | **মানসিক দক্ষতা** | `math` → *মানসিক দক্ষতা* | **15** | `7.5%` |
| 10 | **নৈতিকতা, মূল্যবোধ ও সুশাসন** | `gk` → *নৈতিকতা ও সু-শাসন* | **10** | `5.0%` |
| | **TOTAL** | **All Non-Dept BCS Roots (`Departmental` strictly excluded!)** | **200** | **`100%`** |

### Stratified Sampling Algorithm (`buildBcsStratifiedPool`)
1. **Strictly Exclude `Departmental` & `Other Skill`** from BCS Preliminary mocks so CSE MSc questions never leak into a BCS Preli mock (and vice-versa: `MSc CSE` preset pulls strictly from `subjectCode === "departmental"`).
2. Compute exact integer question quotas for any chosen size (`25`, `50`, `100`, or `200` Qs) using the **Largest Remainder Method** so quotas always sum to `targetCount`.
3. Within each of the 10 buckets, apply `smart_mix` prioritization (`50%` due/active mistakes + `50%` older/unseen Digest MCQs).
4. **Graceful Underfill & Coverage Gap Hint:** If any BPSC subject doesn't have enough saved MCQs yet (e.g., *নৈতিকতা* has `0/2` banked MCQs), fill the shortfall proportionally from other BCS buckets AND return a clear `coverageGaps` array (e.g., *"Short in নৈতিকতা (0/2) & ভূগোল (1/3) — filled +4 from other BCS subjects. Scan those Digest chapters to unlock full 10-subject balance."*).

---

## 3. Clean Presets & Post-Exam BCS Analytics UI (`TakeExamTab.tsx`)

### A. Focused Preset Bar (Zero Non-BCS Clutter)
Keep only these focused presets in `TakeExamTab.tsx`:
1. **`Today's Digest Pages`** (`-0.50` neg, untimed or `36s/Q`)
2. **`Daily Retention Mix ★`** (`50%` due mistakes / `30%` older / `20%` recent, `-0.50` neg, `36s/Q`)
3. **`BCS Preli Model Test (200m Ratio • -0.50 • 36s)`** — activates 10-subject BPSC proportional sampling with 1-tap size pills (`25 Qs Mini` · `50 Qs Quarter` · `100 Qs Half` · `200 Qs Full BCS`) and shows a live 10-subject quota preview before starting!
4. **`BCS Mistake Sniper (-0.50 • 30s)`** — 100% active mistakes (`mistakeWeight > 0`, Non-Dept BCS only).
5. **`MSc CSE Departmental (0 Neg • 60s)`** — scoped strictly to `Departmental` root for future DU/BUET MSc CSE practice.

### B. Post-Exam `-0.50` Negative-Mark Bleed & Subject Scorecard
At the top of the Stage 3 Review view in `TakeExamTab.tsx`:
1. **Raw Marks vs. `-0.50` Negative Bleed Card:**
   - `Raw Correct: +38.0` · `Negative Penalty Lost: -4.50 (9 wrong × -0.50)` · **`Final Net Score: 33.50 / 50 (67.0%)`**
   - Pairs with existing `Guess?` (`guessedIds`) stats during the exam to tell you directly whether your 50/50 guesses gained or lost net marks at `-0.50`!
   - **BCS Cut-Mark Benchmark Pill:** Shows scaled `/200` equivalent (`e.g., Scaled: 134 / 200 — Safe BCS Preli Zone ≥ 125+`).
2. **Per-Subject BCS Breakdown Table:**
   - Shows each tested BPSC subject's `Right / Wrong / Skipped / Net Marks / Accuracy %`, highlighting your weakest subject with a 1-click **`Drill Weakest Subject Mistakes →`** button.

---

## 4. Files to Create / Modify
- **Create:**
  - `src/lib/exams/bcs-blueprint-sampler.ts`
- **Modify:**
  - `src/components/exams/TakeExamTab.tsx` (wire 10-subject BPSC stratified model tests, size selector + live 10-subject quota/gap preview, and post-exam `-0.50` Negative Bleed + Scaled `/200` + Per-Subject Scorecard)

---

## 5. Verification Gate
```powershell
npm run typecheck
npm run lint
npm run build
```
- Smoke test:
  1. Open `/exams → Take Exam`, select **`BCS Preli Model Test (200m Ratio)`** (`50 Qs`) — confirm `Departmental` MCQs are excluded, the 10-subject quota preview matches BPSC's 200-mark weights, and any unbanked subject shows a friendly Digest gap hint.
  2. Submit a test with a few wrong answers and `Guess?` tags — confirm **Raw Marks, `-0.50` Negative Bleed, Scaled `/200` Benchmark, and Per-Subject Table** render accurately.
