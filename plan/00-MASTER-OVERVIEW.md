# 53rd BCS Scientific Vocabulary & FSRS-6 System — Master Plan

**Bismillahir Rahmanir Rahim**

This directory contains the complete, phase-by-phase engineering and pedagogical blueprint for building the **53rd BCS Scientific Vocabulary, Sentence Building & Fluency System** directly inside **Al-Muflih**, grounded strictly in:

1. **`Strategy/Anki FSRS-6 Algorithm Technical Specification.docx`** — Zero-dependency 21-parameter FSRS-6 DSR mathematical model (`w[0]..w[20]`, $w_{20} = 0.1542$) + full Anki scheduler state machine (`New` / `Learning` / `Review` / `Relearning`, `1m 10m` / `10m` steps, `Asia/Dhaka` 4:00 AM study-day rollover, strict monotonicity, deterministic `FNV-1a + Mulberry32` fuzzing, load balancing, append-only `revlogs`, and golden vector parity).
2. **`Strategy/Scientific BCS Vocabulary Mastery Plan.docx`** — 10-month, 300-day (`Jan 1, 2027` start · `60 minutes/day` = `300 hours`) Four-Strands master plan targeting **53rd BCS Preliminary (30 English + 15 Mental Ability)**, **Compulsory Written English (200 marks — 85% productive writing/translation + 15% grammar/sentence-making)**, and **Viva Voce (100 marks — calm spoken clarity)**.

---

## Locked-In Architectural Decisions

| Decision Area | Chosen Approach | Scientific & Practical Rationale |
| :--- | :--- | :--- |
| **1. Note Khata → Site Workflow** | **Fast Khata Entry + Smart Bulk Paste** (`$0/mo`, zero external paid APIs) | Write in your physical *Note Khata* first, then either add via a crisp 45-second Khata form or paste 8–9 lines at once to auto-generate Tier A (2 cards) and Tier B (1 card) items. |
| **2. Daily Intake & Retention Dial** | **Strict 5-Phase Strategy Table:** `8–9 words/day = 12 cards/day` (M1–M8), `4 words/day = 6 cards/day` (M9), `0 new` (M10) at **`0.87` (87%) Desired Retention** | Builds **2,100 prioritized headwords/idioms (`3,060 cards`)** with **~93.3% projected Day-300 recall (~1,960 retained items)** while capping peak Month-8 flashcard reviews at **≤ 19 minutes/day**, leaving 41+ minutes for reading, sentence writing, and speaking. |
| **3. Daily 1-Hour Workspace Scope** | **Clean Guided 60-Min 4-Strand Workspace** (`LFL` · `MFI` · `MFO` · `FD` + Weekend Swap + Simple Rulebook) | Balances Paul Nation's Four Strands (`28.7%` SRS/Encoding, `24.3%` Reading/Listening, `25.2%` Original Sentences/Writing, `21.8%` Shadowing & 3/2/1 Speaking) in one distraction-free screen. |
| **4. Site Structure & Future BCS Syllabus** | **`53rd BCS` Hub (`/bcs` → `/bcs/vocab`) + Simplified Two-Block `/dashboard`** | Simplifies Al-Muflih into two calm daily pillars (**Daily Ibadah** + **53rd BCS Study**) and prepares clean slots for future BCS syllabus sections from `Strategy/`. |

---

## Plan Directory Structure (By Implementation Phase)

1. **[phase-1-fsrs6-engine-and-database.md](./phase-1-fsrs6-engine-and-database.md)**
   - Complete zero-dependency TypeScript `FSRS6Model` & `AnkiFSRS6Scheduler` (`src/lib/bcs/fsrs6.ts`), all 7 mathematical guardrails, automated unit test suite (`src/lib/bcs/fsrs6.test.ts`) verifying all 8 golden vectors + both 13-rating sequences, and the 5 new Neon PostgreSQL 18 tables in `src/db/schema.ts`.
2. **[phase-2-scientific-bcs-pedagogy-and-khata-pipeline.md](./phase-2-scientific-bcs-pedagogy-and-khata-pipeline.md)**
   - Translating every rule from the BCS research doc into active software behavior: 300-day 5-Phase pacing calendar (`Jan 1, 2027`), Tier A Dual-Cards (Cloze + Collocation Recall) vs. Tier B Single-Cards (Context + Spelling Type-In + Preposition Cloze), Sibling Burying, Synonym-List Interference Guard ($S \ge 14\text{d}$ gate), Fast Khata Entry + Smart Bulk Paste parser, and Queue Gathering / Backlog Recovery sorting.
3. **[phase-3-guided-60min-workspace-and-four-strands.md](./phase-3-guided-60min-workspace-and-four-strands.md)**
   - Component-by-component UI/UX design for `/bcs/vocab`: Flashcard Review Stage (keyboard shortcuts, Web Speech TTS audio, YouGlish 1-click, Undo, Leech Surgery drawer at 4+ lapses), Reading/Listening tracker (toward 300,000 running words), 3-Step BCS Sentence Builder (with Bangladeshi L1 Interference checklist + 1-click Copy AI Written Audit Prompt), 5m Shadowing + 3/2/1 Monologue Timer, Weekend Swap mode, Note Khata Vault, and Stats tab.
4. **[phase-4-simple-everyday-rulebook-content.md](./phase-4-simple-everyday-rulebook-content.md)**
   - The complete **Simple Everyday Rulebook** (written in very plain, actionable English & Bangla) embedded directly inside `/bcs/vocab` so you always have clear daily rules without rereading long papers.
5. **[phase-5-site-simplification-and-bcs-hub.md](./phase-5-site-simplification-and-bcs-hub.md)**
   - Simplifying `/dashboard`, `TopNav`, `/` landing showcase, and building the `/bcs` 53rd BCS Hub so Al-Muflih feels calmer, faster, and ready for future BCS syllabus modules.
6. **[phase-6-testing-optimizer-and-rollout.md](./phase-6-testing-optimizer-and-rollout.md)**
   - API routes specification, monthly FSRS-6 parameter optimization & CSV backup architecture on `$0/mo` Vercel + Neon PG 18, step-by-step build sequence, and final acceptance criteria.

---

## High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       AL-MUFLIH • PRIVATE WORKSPACE                     │
│        Overview (/dashboard)  ·  Daily Ibadah (/ibadah)  ·  53rd BCS    │
└───────────────────────────────────────┬─────────────────────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 53RD BCS HUB (/bcs)  →  VOCABULARY (/bcs/vocab)         │
│   10-Month Campaign Clock (Jan 1, 2027 → Day 300) · Phase 1..5 Auto-Cap │
├──────────────────┬──────────────────┬─────────────────┬─────────────────┤
│ 01 • Daily 60m   │ 02 • Khata Vault │ 03 • FSRS Stats │ 04 • Rulebook   │
│  · FSRS-6 Cards  │  · Quick Entry   │  · 2,100 Target │  · Plain EN/BN  │
│  · Khata Upload  │  · Bulk Paste    │  · Recall & R%  │  · 60m Recipe   │
│  · MFI Reading   │  · Word Families │  · 300k Words   │  · 6 L1 Traps   │
│  · MFO Sentences │  · BD Scenes     │  · 960 Sentences│  · 3 Survival   │
│  · FD 3/2/1 Talk │  · Tag & Search  │  · CSV / Weights│    Rules        │
└────────┬─────────┴────────┬─────────┴────────┬────────┴─────────────────┘
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│       ZERO-DEPENDENCY ANKI-PARITY FSRS-6 SCHEDULER (src/lib/bcs/fsrs6)  │
│  21 Weights · DR=0.87 · Steps [1m,10m]/[10m] · Dhaka 4AM Study-Day      │
│  Sibling Burying · Synonym Guard (S>=14d) · Leech Surgery (4+ Lapses)   │
└───────────────────────────────────────┬─────────────────────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   NEON SERVERLESS POSTGRESQL 18 (DRIZZLE)               │
│  bcs_vocab_presets · bcs_vocab_notes · bcs_vocab_cards                  │
│  bcs_vocab_revlogs (immutable source of truth) · bcs_vocab_daily_logs   │
└─────────────────────────────────────────────────────────────────────────┘
```
