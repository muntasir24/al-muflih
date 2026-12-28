# Phase 4: Detailed Bilingual Rulebook, Hub/Dashboard Integration & Verification

## Goal
Deliver a crystal-clear, beginner-friendly bilingual (`Simple EN` / `সহজ বাংলা`) Rulebook inside `/bcs/math?tab=rulebook`, wire Module 04 into `/bcs` and `/dashboard`, and verify all TypeScript types, FSRS/spiral logic, lint rules, and database tables.

---

## 1. `MathRulebookTab.tsx` — Complete Bilingual (`Simple EN` / `সহজ বাংলা`) Playbook

Structured cleanly like `SimpleRulebookTab.tsx`, `NewspaperRulebookTab.tsx`, and `SpeakingRulebookTab.tsx`:

1. **Section 00 — Why Math & Mental Ability Win Cadres (and Why Weak Starters Catch Up):**
   - The `35 Preli + 100 Written = 135` objective mark pool, the `<30%` Written zero-floor rule, 50th BCS "Higher Math Creep" (50% non-arithmetic Preli items), 18-subpart Written speed crunch, and how `1h Sat–Thu + 3h Friday = 387 hours` gives a `+29h` buffer over the 358h scientific requirement.
   - **Strict BPSC Calculator Law Box:** `❌ Preli = ZERO calculator` · `❌ Written MA = ZERO calculator` · `✅ Written Math (Code 008) = Basic non-scientific calculator ONLY`.
2. **Section 01 — Visual Top-to-Bottom Flowchart of Your Daily 60-Minute Morning Ritual:**
   - `Step 1 (Min 0–10):` Fluency Boot Camp (M1–2) -> Blank-Sheet Formula Spiral (M3–10).
   - `Step 2 (Min 10–30):` 1 Narrow NCTB Sub-Skill via 4-Step Backward Fading (drop worked examples once mastered!).
   - `Step 3 (Min 30–50):` 20m Zero-Calculator Interleaved Set (6–8 shuffled problems across 3–4 old chapters + MA; never two consecutive of the same type).
   - `Step 4 (Min 50–60):` 4-Code (`K / C / S / T`) Error Log + 1-sentence Self-Explanation + `D+1 -> D+4 -> D+12 -> D+28` scheduling.
3. **Section 02 — Your 9-Hour Weekly Rhythm (Sat–Thu 1h + Friday 3h Engine + 15m Emergency Floor):**
   - Exact table for Saturday through Friday (showing how Friday's 3-hour block evolves from `40m Error Purge + 90m Mixed Preli/Half-Written + 50m Post-Mortem` in Months 1–6 to a `Full 2h Written Math + 1h Written MA Simulation` in Months 7–10).
4. **Section 03 — Mental Ability 6-Domain Schematic Cheat-Sheet:**
   - Exact pencil diagramming rules & formulas: Verbal Venn syllogisms, Double-Difference/Two-Row series, Clocks `|11M - 60H|/2` (acute vs. প্রবৃদ্ধ কোণ), Painted Cubes (`8`, `12(n-2)`, `6(n-2)^2`, `(n-2)^3`), Mirror (`AHIMOTUVWXY`) & Water (`BCDEHIKO`) letters, Pythagorean direction vectors (`3-4-5`, `5-12-13`, `8-15-17`), Lever torque `W1*d1 = W2*d2`, and Gear parity.
5. **Section 04 — Exam-Hall Execution Systems (Preli `-0.50` Math & Written Presentation):**
   - **Preli 120-Min Clock & Guessing Math:** `68m GK/Lang (165 Qs) -> 16m MA (15 Qs) -> 30m Math (20 Qs via Tier 1 <45s / Tier 2 60–120s / Tier 3 Skip-at-20s) -> 6m Verify`. Zero blind guessing; always guess 50/50 (`+2.50` net marks per 10 Qs).
   - **Written 6-Point Script Protocol:** 3m scan, **12-min hard ceiling** (6m/sub-part — leave half-page blank at Min 10 if stalled!), 1-inch blue top/left margin, blue headings (`১ নং প্রশ্নের উত্তর (ক)`) + black ballpoint calculations, mandatory `দেওয়া আছে` -> general formula -> `প্রশ্নমতে` (never use Preli shortcuts!), pencil diagrams + Sample Space (`নমুনা ক্ষেত্র`) + same-page right rough column, and protecting the 30-min break before Written MA.
6. **Section 05 — Lean 2026 Resource Stack (Anti-Hoarding Protocol), 5 Fatal Traps & First 7 Days Launch Checklist:**
   - Free 2026 NCTB PDFs (`Classes 6–8`, `9–10 Gen & Higher Math`, `HSC 1st Paper Ch 5`) + Khan Academy Bangla + 1 Basic Guide (2–3 items/type cap!) + 1 Written Guide (buy in Month 5) + 1 MA Guide + IndiaBIX/Live MCQ + 2 Physical Spiral Notebooks.
7. **Section 06 — 1-Click Installable Gemini 4 Neon Pro `SKILL.md` Pack:**
   - Preview & 1-click copy buttons for `/bcs-math-fader`, `/bcs-math-auditor`, `/bcs-interleaved-drill`, and `/bcs-ma-schematic`.

---

## 2. Hub & Dashboard Integration

- **`src/app/bcs/page.tsx`:**
  - Add **Active Module 04: Mathematical Reasoning & Mental Ability (`60M DAILY + 3H FRIDAY • 35 PRELI + 100 WRITTEN`)** with live stats (`Today's Blocks`, `Week X/43`, `Due K/C/S/T Errors`, `Latest Mock Score`) and quick links to Cockpit, K/C/S/T Vault, and Rulebook.
  - Remove old placeholder `"07: Mathematical Reasoning & Mental Ability"` from `UPCOMING_MODULES` (renumbering remaining upcoming placeholders cleanly `05..08`).
- **`src/app/dashboard/page.tsx`:**
  - Expand Mission 02 (`53RD BCS STUDY`) summary grid and quick-launch buttons to include `60m Math` (`/bcs/math`) alongside `45m Vocab`, `90m News`, and `30m Viva`.

---

## 3. End-to-End Verification Checklist

1. **Unit Tests (`src/lib/bcs/math.test.ts`):**
   - Verify 43-week campaign day/week mapping, Sat–Fri daily role detection, `D+1 -> D+4 -> D+12 -> D+28 -> +30d` spaced spiral & 3-solve mastery logic, `+1 / -0.50` negative-marking net score calculation, and `---AL-MUFLIH-MATH-IMPORT---` parser edge cases.
2. **Static Analysis:**
   - Run `npm run typecheck` (`tsc --noEmit`) -> 0 errors.
   - Run `npm run lint` (`eslint .`) -> 0 errors/warnings.
   - Run `npm run test:fsrs` -> ensure existing FSRS-6 golden tests remain 100% green.
3. **Database Sync & Health Check:**
   - Run `npm run db:push` (`drizzle-kit push`) to create the 4 new tables cleanly on Neon PostgreSQL 18 and verify `/api/health` reports `24 / 24` tables ready.
