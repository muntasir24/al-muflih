# Phase 2: Gemini 4 Neon Pro `SKILL.md` Suite, Smart Parser & API Routes

## Goal
Connect pen-and-paper math & Mental Ability study to **Gemini 4 Neon Pro** using strict anti-crutch, hint-first `SKILL.md` slash commands, a 1-paste JSON importer (`---AL-MUFLIH-MATH-IMPORT---`) with Free Gemini API fallback extraction, and clean REST endpoints.

---

## 1. The 4 Gemini 4 Neon Pro Skills (`src/lib/bcs/math-prompts.ts`)

Installed once in `gemini.google.com -> Customize -> Skills -> Create manually`:

### 1.1 `/bcs-math-fader` — Backward-Faded NCTB Tutor & Derivation Builder
- **Where used:** Block 2 (Minutes 10–30) when learning today's narrow NCTB sub-skill.
- **Cognitive Guardrail (Barbieri 2023; Renkl 2004; Rittle-Johnson 2015):**
  1. **Never** open with a blind Preliminary shortcut formula.
  2. First explain the **NCTB conceptual derivation** in clear Bangla + English using official BPSC Written presentation (`দেওয়া আছে`, explicit formula, `প্রশ্নমতে`).
  3. Present **Backward Fading in 1 structured sheet**:
     - *Example 1 (Full Worked Model):* Every step shown + 1-line "Why this step is valid".
     - *Problem 2 (Fade Final Step):* Steps 1..N-1 shown; final calculation covered — prompts student to finish on paper.
     - *Problem 3 (Fade Last 2 Steps):* Equation setup shown; last 2 steps covered.
     - *Problem 4 (Cold BPSC Written/Preli Item):* Full unaided problem. **STOPS and waits** for the student's handwritten photo/answer!
  4. In Pass 2 (after student replies): checks handwritten steps AND reveals the `<45s` Preliminary shortcut/Option-Substitution method **alongside the exact trap condition where that shortcut fails**.

### 1.2 `/bcs-math-auditor` — Handwritten Photo 1-Pass Self-Repair Examiner & `K/C/S/T` Exporter
- **Where used:** Block 4 (Minutes 50–60) & Friday Post-Mortem — attach a photo of handwritten solutions or missed problems.
- **Cognitive Guardrail (Bisra 2018 Self-Explanation `g = 0.66`; BPSC Written Partial-Mark Rubric):**
  1. **Zero Flattery & Zero Shortcut Illegality:** Flags immediately if a Preliminary shortcut (e.g., `P(r/100)^2`) was used inside a 5-mark Written answer, if `দেওয়া আছে / প্রশ্নমতে`, units, schematic diagram, or Sample Space (`নমুনা ক্ষেত্র`) is missing.
  2. **Part 1 — Self-Repair Diagnostics First (Pause Before Looking Below!):**
     - Quotes the exact line/step where the student slipped.
     - Assigns one of the **4 Error Codes**: `K` (Knowledge/Formula Gap), `C` (Concept/Strategy Misselection), `S` (Speed/Sign/Arithmetic Slip), or `T` (Trap/Misread like `প্রবৃদ্ধ কোণ`, `not`, `excluding`).
     - Gives a **1-line Socratic self-repair hint** without spoiling the final number.
     - Prints `--- ⬇ PAUSE & RE-SOLVE THAT LINE ON PAPER BEFORE CHECKING BELOW ⬇ ---`.
  3. **Part 2 — Clean BPSC Topper Step-by-Step Fix & Preli Triage Tier (`Tier 1 <45s` / `Tier 2 60–120s` / `Tier 3 Skip-at-20s`).**
  4. **Part 3 — `---AL-MUFLIH-MATH-IMPORT---` JSON Block:**
     Outputs structured `errors[]` (`syllabusCluster`, `errorCode`, `sourceRef`, `problemCue`, `selfExplanation`, `correctStrategy`) for 1-click import into Al-Muflih's `D+1 -> D+4 -> D+12 -> D+28` spiral!

### 1.3 `/bcs-interleaved-drill` — Shuffled Zero-Calculator Mixed Set Generator
- **Where used:** Block 3 (Minutes 30–50) when you want a fresh mixed set from prior weeks.
- **Cognitive Guardrail (Rohrer 2019 `d = 0.83`):**
  - Dynamic prompt builder in Al-Muflih injects **only your previously studied weeks/clusters** + your top recurring `K/C/S/T` weak clusters.
  - Generates **6–8 shuffled problems** (no two consecutive items share a chapter/formula; includes 2 Mental Ability puzzles from Month 3+; calibrated for **20 minutes with ZERO calculator**).
  - Keeps the answer key & `Tier 1/2/3` triage tags hidden at the very bottom below a clear divider so you solve pen-on-paper first.

### 1.4 `/bcs-ma-schematic` — Mental Ability Schematic & Trap Coach
- **Where used:** Monday (60m MA Day) & Thursday (Speed Mix).
- Coaches all 6 official BPSC Mental Ability domains via **bare relational pencil schematics** (`Hegarty & Kozhevnikov 1999`): generation trees, N-S-E-W vector coordinates + Pythagorean triples, 2/3-circle Venn syllogisms, Double-Difference / Two-Row series, clock `|11M - 60H|/2` reflex checks, `n×n×n` painted-cube formulas, gear parity & lever torque `W1*d1 = W2*d2`.

---

## 2. Deterministic Local Parser (`src/lib/bcs/math-parser.ts`)
- **Zero In-App Gemini API Calls (Confirmed User Choice):**
  - `parseNeonMathAuditPaste(rawText)` runs 100% locally and deterministically with zero external AI calls:
    1. Parses `---AL-MUFLIH-MATH-IMPORT--- ... ---END-AL-MUFLIH-MATH-IMPORT---` JSON blocks or fenced JSON blocks with Zod validation.
    2. Also supports quick pipe-delimited (`Code | Cluster | Problem Cue | Why Failed | Clean Strategy`) bulk lines if pasted directly from notes!

---

## 3. Server Loader & API Endpoints (`src/lib/bcs/math-server.ts` & `src/app/api/bcs/math/*`)

- `loadBcsMathWorkspaceData(userId, timezone, rolloverHour)`: Syncs with global `bcs_vocab_presets.campaignStartDate`, loads today's log, current week (1–43) & phase, due `D+1/4/12/28` `K/C/S/T` errors & formula sheets, 43-week progress map, mock history, exit-gate statuses, and 387h cumulative hours tracker.
- `loadBcsMathHubSummary(userId, timezone, rolloverHour)`: Lightweight summary for `/dashboard` & `/bcs`.
- **API Routes (`src/app/api/bcs/math/`):**
  1. `GET /api/bcs/math/workspace` — Full workspace payload refresh.
  2. `PATCH /api/bcs/math/daily-log` — Optimistic debounced upsert for daily 60m / Friday 3h / 15m emergency logs.
  3. `POST /api/bcs/math/errors` — Batch or single insert of `K/C/S/T` error items or 1-Page Formula cards (scheduled at `+1d`).
  4. `PATCH / DELETE /api/bcs/math/errors/[id]` — Actions: `"solved_cold"` (advances `+1d -> +4d -> +12d -> +28d -> +30d`, increments `cleanSolveCount`), `"failed_reset_1d"` (resets to Stage 0 `+1d`), `"toggle_star"`, `"edit"`, or `DELETE`.
  5. `PATCH /api/bcs/math/weeks` — Toggle NCTB done, MA done, 1-Page Formula Sheet created, Deliverable done, or 20 Core Geometry Theorems checkboxes.
  6. `POST / DELETE /api/bcs/math/mocks` — Log Day-1 Diagnostic, Friday Preli/Written mocks (auto-computing `-0.50` penalty net scores), and Phase Exit Gates.
  7. `GET /api/bcs/math/export` — Export printable Markdown (`53rd-bcs-math-formula-and-kcst-vault.md`) or full JSON backup.
  8. `POST /api/bcs/math/reset` — Reset `"today"` or `"all"` (isolated strictly to Module 04 Math tables; Ibadah & Modules 01–03 untouched).
