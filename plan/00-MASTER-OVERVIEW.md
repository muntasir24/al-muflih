# 53rd BCS Math & Mental Ability Mastery — Master Implementation Plan

> **Source Blueprint:** `Strategy/53rd BCS Math Mastery Strategy.docx` (43 pages)
> **Target Route:** `/bcs/math` (**Active Module 04** on `/bcs` & `/dashboard`)
> **Candidate Profile & Time Budget:** Weak baseline · **10 Months (43 Weeks / 300 Days)** · **1 Hour/Day (Sat–Thu = 6h)** + **3 Hours Weekly (Friday = 3h)** = **9.0 Hours/Week (387 Hours Total)**

---

## 1. Executive Synthesis of the 43-Page Scientific Strategy

### Why Your `1h Daily + 3h Weekly` Schedule Solves the Core Feasibility Gap
- The strategy's bottom-up audit across **14 weak-baseline Math clusters (274h)** and **6 Mental Ability domains (84h)** requires **~358 hours**.
- A flat `1h × 300 days = 300h` leaves a `-58h` deficit and **zero 3-hour window** to simulate the real BPSC Written block (`2h Written Math + 1h Written Mental Ability`).
- Your exact allocation — **60 min every morning (Sat–Thu) + 180 min (3 hours) every Friday** — yields **9.0 hours/week × 43 weeks = 387.0 hours** (**`+29.0h` safety buffer** for Eid/illness/Ramadan) AND natively fits a **full 3-hour BPSC Written simulation** in Months 7–10!

### Strategic Stakes & Recent BPSC Shifts (46th–50th BCS Audit)
1. **135 Objective Merit/Screening Marks:**
   - **Preliminary (35 / 200 = 17.5%):** Math raised from `15 -> 20` marks + Mental Ability `15` marks (`+1` correct, `-0.50` wrong, **zero calculator**).
   - **Compulsory Written (100 / 900 -> 90% of final 1,000-mark merit):** Written Math (`50` marks, 2 hours, **basic non-scientific calculator ONLY**) + Written Mental Ability (`50` MCQs, 1 hour, `-0.50` wrong, **zero calculator**). Scoring `<30%` counts as **zero**.
   - **10-Month Target:** Preli Math `15–17/20` + Preli MA `12–14/15` (`27–31/35`); Written Math `42–46/50` + Written MA `43–46/50` (`85–92/100`).
2. **Two Empirical Exam Shifts to Defend Against:**
   - **"Higher Math Creep" in 50th Preli:** 50% (11/22) of verified quant items came from non-arithmetic higher topics (Infinite GP, Binomial middle term, Coordinate Geometry parallel lines, Quadratic min value, Absolute value inequality, Remainder theorem, Permutations `ABSCISSA`, Probability, Mean Deviation).
   - **Written Split-Part Speed Crunch:** Distinct `(a)/(b)` sub-problems across 10 mandatory questions climbed `13 (46th) -> 14 (47th) -> 18 (50th)`, leaving **~6.5 min per 2.5-mark sub-part** (hard **12-min ceiling** per 5-mark question).

### Six Cognitive Pillars Engineered into the Site
| Pillar | Research Mechanism | How Al-Muflih Enforces It |
| :--- | :--- | :--- |
| **1. Arithmetic Automaticity** | Frees working memory (`η² = 0.758`) under zero-calculator rule | **Block 1 (Min 0–10):** Months 1–2 Fluency Boot Camp (`12–20` tables, `1–30²`, `1–15³`, primes `1–100`, `1/2..1/16` %, `A=1..Z=26`, Mirror/Water letters, exact trig/roots); Months 3–10 Blank-Sheet Formula Spiral. |
| **2. Backward-Faded Worked Examples** | `Hedges's g = 0.48` (`Barbieri 2023`; `Renkl 2004`) + drop after mastery | **Block 2 (Min 10–30):** 4-step checkbook (`2 NCTB worked examples -> cover last step -> cover last 2 steps -> 2 cold Written problems`) + `/bcs-math-fader` Neon skill. |
| **3. Concept -> Speed Bidirectionality** | `Rittle-Johnson et al. 2015` | NCTB 2026 derivation & Written `দেওয়া আছে / প্রশ্নমতে` format FIRST; Preli `<45s` shortcut + *"where shortcut breaks"* warning SECOND. |
| **4. Interleaved Mixed Practice** | `61% vs 38%` delayed test (`d = 0.83`, `Rohrer 2019`), `+0.54 SD` for weak baseline | **Block 3 (Min 30–50):** 20-min zero-calculator timer on **6–8 shuffled problems across 3–4 prior chapters + MA** (no two consecutive items share a strategy) + `/bcs-interleaved-drill`. |
| **5. 300-Day Spaced Spiral + Self-Explanation** | `Cepeda 2008` + `Bisra 2018` (`g = 0.66` vs `0.18` blind quizzing) | **Block 4 (Min 50–60):** **4-Code (`K / C / S / T`) Error Vault** requiring 1-line self-explanation & re-solving cold at **`D+1 -> D+4 -> D+12 -> D+28 -> +30d`** (3 clean solves to purge in M9–10) + `/bcs-math-auditor`. |
| **6. Spatial Schematics & Anxiety Extinction** | `Uttal 2013` (`g = 0.47`), `Hegarty 1999`, `Sammallahti 2023` (`g = +0.50`) | Pencil schematic externalization rules across all 6 MA domains + `/bcs-ma-schematic` + low-stakes Friday mocks + **15-Minute Emergency Floor** ("Never Miss Twice"). |

---

## 2. Architecture Philosophy: Brain-First Pen & Paper + Digital Cockpit + Neon AI

Just like **Module 02 (`/bcs/newspaper`)** and **Module 03 (`/bcs/speaking`)**, Al-Muflih will **never** turn math study into passive screen-reading:
1. **Pen-on-Paper Execution:** All solving happens in your physical notebook + **2 Spiral Artifacts** (*1-Page-Per-Topic Formula & Trap Notebook* + *4-Code Error Log*) with phone away during timed blocks.
2. **Checkbook & Timer Command Cockpit (`/bcs/math`):** Guides your exact daily role (`Sat/Tue Math Core`, `Sun/Wed Math + 5-Mark Written`, `Mon 100% Mental Ability`, `Thu 35m/25m Speed Mix`, `Fri 3-Hour Consolidation & Mock`, or `15m Emergency Floor`), tracks every NCTB week (1–43), schedules due `D+1/4/12/28` Error-Log items and Formula sheets, and logs Mock & Phase Exit Gate scores.
3. **Gemini 4 Neon Pro Skills + 1-Paste Bridge:** 4 purpose-built, anti-crutch `SKILL.md` commands (`/bcs-math-fader`, `/bcs-math-auditor`, `/bcs-interleaved-drill`, `/bcs-ma-schematic`) audit photos of your handwritten work with **hint-first diagnostics** and export `---AL-MUFLIH-MATH-IMPORT---` JSON (with Free Gemini API fallback extraction) straight into your Spaced Error Vault.

---

## 3. Phased Implementation Roadmap

1. **[Phase 1 — Database Schema & 43-Week Pedagogical Engine](./phase-1-database-and-curriculum-engine.md)**
   - Add 4 PostgreSQL tables in `src/db/schema.ts`, update `/api/health`, and build `src/lib/bcs/math-types.ts` + `src/lib/bcs/math-curriculum.ts` (all 43 weeks, 4 phases, 6 unified syllabus clusters, 6 MA domains, 20 core geometry theorems, fluency drills, and `D+1/4/12/28/30` spacing math).
2. **[Phase 2 — Gemini 4 Neon Pro Skills, Parser & API Routes](./phase-2-neon-ai-skills-and-api-routes.md)**
   - Build `src/lib/bcs/math-prompts.ts` (4 Neon `SKILL.md` definitions + dynamic daily prompt builders), `src/lib/bcs/math-parser.ts` + `gemini-assist.ts` smart extractor, `src/lib/bcs/math-server.ts`, and 9 REST API endpoints under `src/app/api/bcs/math/*`.
3. **[Phase 3 — User-Friendly Workspace, 60m/3h Cockpit, Error Vault & Mock Scorecard UI](./phase-3-cockpit-vault-and-scorecard-ui.md)**
   - Build `/bcs/math` (`MathWorkspace.tsx`, `DailyMathCockpit.tsx`, `CurriculumAndErrorVaultTab.tsx`, `MocksAndExitGatesTab.tsx`) matching Al-Muflih's crisp emerald/ink Swiss UI and optimistic debounced auto-save.
4. **[Phase 4 — Detailed Bilingual Rulebook, Hub/Dashboard Wiring & Verification](./phase-4-rulebook-hub-and-verification.md)**
   - Build `MathRulebookTab.tsx` (`Simple EN` / `সহজ বাংলা`), promote Math & Mental Ability to **Active Module 04** on `/bcs` and `/dashboard`, run unit tests, `tsc --noEmit`, `eslint`, and `drizzle-kit push`.
