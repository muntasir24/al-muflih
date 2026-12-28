# Phase 3: User-Friendly Workspace, 60m/3h Cockpit, Error Vault & Mock Scorecard UI

## Goal
Build a calm, anxiety-free, beginner-friendly workspace at `/bcs/math` (`src/app/bcs/math/page.tsx` + `loading.tsx` + `src/components/bcs/math/*`) following Al-Muflih's exact emerald/ink Swiss design system.

---

## 1. `MathWorkspace.tsx` — Top Shell, Mode Switches & 4 Navigation Tabs

- **Campaign & Budget Header:**
  - Badge: `DAY X / 300 • WEEK W / 43 • PHASE P` + `1H DAILY + 3H FRIDAY (387H PRO TRACK)`.
  - **Mode Toggles (Top-Right):**
    1. `15m Emergency Floor` (Yellow survival pill: pauses new chapters; shows ONLY `10m Formula/Error Recall + 5m 5-Q Interleaved Set` so you never miss two days in a row).
    2. `Friday 3h Engine` (Auto-ON every Friday; toggleable any day for mock simulations).
    3. **Weekday Role Selector** (Auto-picks today's role from `Sat/Tue Math Core`, `Sun/Wed Math + 5-Mark Written`, `Mon 100% Mental Ability`, `Thu 35m/25m Mix`, with 1-click override).
- **4 Live Block Progress Pills:**
  - Weekday: `01 Warm-Up (10m)` · `02 Faded NCTB (20m)` · `03 Interleaved No-Calc (20m)` · `04 K/C/S/T Spiral (10m)`.
  - Friday: `01 Error Purge (40m)` · `02 Timed Mock (90–120m)` · `03 K/C/S/T Post-Mortem & Setup (40–50m)`.
- **4 Clean Navigation Tabs:**
  - `01 • Daily 60m / Fri 3h Cockpit`
  - `02 • 43-Week Roadmap & K/C/S/T Vault`
  - `03 • Mocks, Exit Gates & Triage`
  - `04 • Detailed Rulebook & Neon Skills`

---

## 2. `DailyMathCockpit.tsx` — Step-by-Step Guided Daily Execution

### Mode A: Weekday 60-Minute Scientific Morning Cockpit (Sat–Thu)
- **Today's Active Week Banner:** Displays current Week (`1..43`), exact **2026 NCTB Chapters** (with direct free `nctb.gov.bd` / `bn.khanacademy.org` / `indiabix.com` quick links), Mental Ability focus, and Weekly Deliverable.
- **Block 1 (Min 0–10) — Automaticity Boot Camp (M1–2) & Blank-Sheet Formula Spiral (M3–10):**
  - 10:00 countdown timer + strict `ZERO CALCULATOR` badge.
  - *Fluency Boot Camp Mode:* Interactive rapid self-test flasher (`12–20` tables, `1–30²`, `1–15³`, primes `1–100`, fractions `1/6..1/16 <-> %`, `A=1..Z=26` + reverse, Mirror/Water letters, exact trig & `√2, √3`) so weak-baseline arithmetic becomes instant.
  - *Blank-Sheet Formula Mode:* Shows due `D+1/4/12/28` 1-Page Formula topic titles -> write formulas from memory on blank paper -> click `Reveal Key Traps / Advance Spiral`.
- **Block 2 (Min 10–30) — New Sub-Skill via 4-Step Backward Fading (or Monday MA Schematic Rule):**
  - 20:00 timer + **4-Step Checkbook**:
    1. `Studied 2 complete NCTB worked examples & explained aloud why each step works`
    2. `Example 3: Covered final step & finished by hand`
    3. `Example 4: Covered last 2 steps & finished by hand`
    4. `Solved 2 fresh problems completely cold using Written format (দেওয়া আছে / প্রশ্নমতে)`
  - 1-Click `Copy /bcs-math-fader Prompt` (or `/bcs-ma-schematic` on Mondays) pre-filled with today's active NCTB topic + anti-binge `≤15m Video Cap Respected` checkbox.
- **Block 3 (Min 30–50) — Interleaved Timed Practice (The Pro Separator):**
  - 20:00 strict zero-calculator timer (or **12:00 timer for 15 MA MCQs** on Thursday; **12:00 Written 5-Mark Hard-Ceiling Timer** on Sun/Wed!).
  - Auto-recommends **3–4 previously studied chapters** to mix today so you never do blocked grinding.
  - 1-Click `Copy /bcs-interleaved-drill Prompt` + quick inputs for `Problems Attempted`, `Solved Cleanly`, and (on Sun/Wed) `✓ Wrote 1 Full 5-Mark Written Solution (Blue Heading + Black Ink + দেওয়া আছে)`.
- **Block 4 (Min 50–60) — Due `D+1/4/12/28` Re-Solves & 4-Code (`K/C/S/T`) Error Logging:**
  - **Part A — Today's Due Spaced Error Cards:** Shows problem cue & `K/C/S/T` badge ONLY (solution hidden). Re-solve cold on paper -> click `Reveal Strategy` -> click `✓ Solved Cold (Advance +4d/+12d/+28d)` or `Reset +1d`.
  - **Part B — Log Today's Misses / Slow (>2.5m) Items:**
    - `Copy /bcs-math-auditor (Handwritten Photo Check)` + `1-Paste Neon Output` (with Free Gemini smart extraction) **OR** fast 30-second manual `K / C / S / T` entry form.

### Mode B: Friday 3-Hour (180m) Consolidation & Full Simulation Cockpit
- **Block F1 (Min 0–40):** `40:00` timer + live queue of all due `K/C/S/T` error cards from the week to zero out cold on paper.
- **Block F2 (Min 40–130 in M1–6 / Full 180m 2h+1h Exam Clock in M7–10):**
  - Dedicated exam-clock timers (`45m Preli 35-Q Set`, `60m Half Written Math`, `120m Full 10-Q Written Math` with 12-min per-question pacing alert + `30m Break` + `60m 50-MCQ Written MA`) + inline score logger saving straight to `Mocks & Exit Gates`.
- **Block F3 (Remaining 40–50m):** Deep `K/C/S/T` post-mortem, `1-Page Formula & Trap Notebook Updated ✓`, and 1-click preview of next week's NCTB chapters.

### Mode C: 15-Minute Emergency Survival Floor
- Clean 2-step card (`10m Blank-Sheet Formula / 2 Due Errors` + `5m 5-Q Interleaved Set`) to protect consistency on sick or high-pressure days.

---

## 3. `CurriculumAndErrorVaultTab.tsx` — 43-Week NCTB Map, 20 Theorems & `K/C/S/T` Vault

1. **Sub-View 1: 43-Week (4-Phase) NCTB & Mental Ability Master Checklist**
   - Filterable by Phase (`Phase 1: Wks 1–8`, `Phase 2: Wks 9–26`, `Phase 3: Wks 27–34`, `Phase 4: Wks 35–43`), highlighting the active week.
   - Per-week checkboxes: `NCTB Math ✓`, `Mental Ability ✓`, `1-Page Formula Sheet ✓`, `Milestone ✓` (+ button to add that week's topic into the Blank-Sheet Formula Spiral).
   - Dedicated collapsible **"20 Core BCS Geometry Theorems Sketchbook"** checklist (Lines/Triangles, Pythagoras & extensions, Circle chord/arc/tangent/cyclic quadrilateral theorems, Similarity & Area theorems).
2. **Sub-View 2: 4-Code (`K / C / S / T`) Spaced Error & Formula Vault**
   - Filter by status (`Due Today`, `Active Spiral`, `Red-Starred ★`, `3-Solve Mastered`), by Code (`K`, `C`, `S`, `T`, `Formula Sheet`), or by Syllabus Cluster (`Clusters 1–5` & `MA Domains 1–6`).
   - **Cold Re-Solve Quiz Mode** (hides solution strategy until clicked) + distribution bar showing whether your mistakes are mostly `K` (Formula gaps), `C` (Strategy misselection), `S` (Sign/arithmetic slips), or `T` (Word traps) so you know exactly what to fix!

---

## 4. `MocksAndExitGatesTab.tsx` — Diagnostic, 4 Phase Exit Gates & `-0.50` Triage Analytics

1. **4 Top 387-Hour Outcome Meters:**
   - `Cumulative Study Hours` (`Xh / 387h` across 60m daily + 3h Friday logs)
   - `Latest Preli Math + MA` (`X.X / 35` net with `-0.50` penalty; target `27–31/35`)
   - `Latest Written Math + MA` (`X / 100`; target `85–92/100`, with `<30%` zero-floor safety badge)
   - `Error Vault Health` (`Active vs. 3× Cold-Solved Mastered` + `43-Week NCTB %`)
2. **Interactive Phase Exit Gate Tracker (Day 1 Baseline -> Phase 1 -> M3 -> Phase 2 -> Phase 3 -> Month 10 Peak):**
   - Auto-highlights passed gates based on logged mocks and shows exact required scores before advancing phases.
3. **Mock Logger + `+1 / -0.50` Expected-Value & Blind-Guess Auditor:**
   - Enter `Correct`, `Wrong`, `Blank` for Preli Math (`/20`) & Preli MA (`/15`), or Written Math (`/50`) & Written MA (`/50`).
   - Auto-calculates net score after `-0.50` negative marking, flags any blind guesses (`0 or 1 option eliminated`), and exports full `.md` / `.json` backups.
