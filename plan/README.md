# Al-Muflih • BCS Preliminary Digest, 1-Hour Scientific Vocabulary (& MSc CSE) Roadmap (`plan/`)

Bismillah! Every blueprint in this folder is **100% self-contained, codebase-grounded, and `$0/month`**, targeting **BCS Preliminary & Written** via **বিসিএস প্রিলি ডাইজেস্ট (`pp. 03–1038`)** and a **Dedicated 1-Hour/Day Auto-Managed Scientific FSRS Vocabulary Engine** (while keeping `Departmental` cleanly isolated for your future **DU / BUET MSc CSE** exam).

---

## 1. All 6 Phases & Ready-to-Paste New-Session Prompts

> **Tip:** Phases **5 & 6** (the 1-Hour Scientific BCS Vocabulary Engine) are completely independent of Phases **1–4**—you can implement **`plan/phase5.md` first** in your very next session to start uploading words (single or bulk) and running your daily FSRS queue right away!

| Phase | File | What It Adds | New Package / DB Push? | Copy-Paste Prompt for a New Session |
| :--- | :--- | :--- | :---: | :--- |
| **Phase 1** | [`phase1.md`](./phase1.md) | **BCS Digest Page-Pace (`X / 1,036 pages`), BCS Countdown (`pages/day` w/ 7-day buffer), 1-Click "Resume Next Unread Page"**, & **Range-Aware Page Search** (type `58` → finds `p.57–60`) | `npm run db:push` | `Read plan/phase1.md and implement Phase 1 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 2** | [`phase2.md`](./phase2.md) | **3-Cycle Digest Revision Tracker (`R1 → R2 → R3★`)**, amber **Stale Chapter (`>14d`)** decay badges + `↻ Stale` tree filter, Study Rating points for revisions, & 1-click **Drill Chapter MCQs** link | `npm run db:push` | `Read plan/phase2.md and implement Phase 2 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 3** | [`phase3.md`](./phase3.md) | **Official 200-Mark BPSC 10-Subject Stratified Model Test Builder** (`25 / 50 / 100 / 200 Qs`, `-0.50` neg, `Departmental` excluded; separate `MSc CSE` preset kept) + **`-0.50` Negative-Mark Bleed, Scaled `/200` Benchmark & Per-Subject Scorecard** | None | `Read plan/phase3.md and implement Phase 3 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 4** | [`phase4.md`](./phase4.md) | **10-Second Confusing-Pair (`A vs B`) / 1-Liner Digest Trap Cards** (`0 API` text storage) + **1-Click Text-to-MCQ Generator** (no photo needed) + Starred Traps review strip in Mistake Vault | `npm run db:push` | `Read plan/phase4.md and implement Phase 4 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 5** | [`phase5.md`](./phase5.md) | **1-Hour BCS Vocabulary Engine (Part A — `/vocab` TopNav + Single/Bulk Auto-Managed Drip Queue):** Upload **1 word or 500 words in bulk** (auto-deduped, background Free-AI Cloze enriched, Priority-1 buffer, **auto `7d` synonym spacing**, **Auto-Workload Governor** keeping cards `~32m/day` at **`20 new/day` = `3,600` items/6mo**), Pre-Seeded BCS Deck + 20 Bound Roots, Auto Spelling-Trap Input, Leech Rescue, **8-Min Pre-Sleep Pass**, & **`30-Q` `-0.50` BCS Vocab Mock** | `npm install ts-fsrs` + `npm run db:push` | `Read plan/phase5.md and implement Phase 5 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 6** | [`phase6.md`](./phase6.md) | **1-Hour BCS Vocabulary Engine (Part B — 20-Min Written Output & Editorial Lab):** **`Day 7+` Stage-2 Productive Output Lab** (`120–150 word` BCS Paragraph + `Bangla → English` Translation + `4/3/2` Viva Timer + Free AI Editorial Coach), ***Daily Star* Collocation Harvester → Auto-Drip Queue**, & **Friday FSRS Retention / 60-Min Budget Audit** | `npm run db:push` *(Requires Phase 5)* | `Read plan/phase6.md and implement Phase 6 end-to-end. Verify with typecheck, lint, and build.` |

---

## 2. Dedicated 1-Hour (`60-Min/Day`) Auto-Managed BCS Vocabulary Routine (`32m + 20m + 8m`)

| Daily Block | Time | What Happens Automatically in `/vocab` | 6-Month Yield & Impact |
| :--- | :---: | :--- | :--- |
| **1. Core FSRS Cloze & Spelling Block** | **`~32 min`** | Clear **100% of due FSRS reviews** (`~9s/card`) + **`20` auto-dripped new items/day** (`45s/card`).<br>• **Your Single/Bulk uploaded words come FIRST** (fallback to Pre-Seeded Past BCS Deck when your buffer empties).<br>• **Auto-Synonym Spacer** scatters synonyms `7+` days apart even if uploaded together.<br>• **Auto-Governor** trims new drip temporarily on heavy review days so total time **never exceeds 60 min**. | **`600 items/month` · `3,600 durable items in 6 months` · `7,300 in 12 months`** (Words, Idioms, Prepositions, Spellings, One-Word, POS/Roots). |
| **2. Application, Editorial & Upload Block** | **`20 min`** | • **Sun / Tue / Wed / Sat (`20m`):** **Stage-2 Written Output (`Day 7+` mature words only)** — write a `120–150 word` BCS paragraph or `Bangla → English` translation (`15m`) + drop any single/bulk new Digest words (`5m`).<br>• **Mon / Thu (`20m`):** Read 1 *Daily Star* editorial, extract collocations & bulk-push unfamiliar words into the Auto-Drip Queue.<br>• **Friday (`20m`):** `5m` FSRS Audit + `15m` Timed **`30-Q` BCS `-0.50` Vocab Mock**. | Closes the **16% passive-to-active gap** for **200-mark BCS Written** & locks `-0.50` Prelims accuracy. |
| **3. Night Pre-Sleep Consolidation** | **`8 min`** | Right beside bedtime *Surah Al-Mulk*: click **`🌙 Pre-Sleep Pass`** to rapidly recall *only* today's `20` new items + morning misses before 7–8h sleep. | Locks new words into long-term neocortical memory overnight. |
| **TOTAL** | **`60 min`** | *(Drops to **`~15 min/day`** during the final 2 weeks before BCS Preli via 1-tap **`14-Day Pre-BCS Taper`**!)* | Zero manual scheduling · Zero burnout · Feeds Study Rating Graph & Heatmap. |

---

## 3. Global Guardrails Across All 6 Phases
1. **Single-Target Clarity:** Non-Departmental targets **BCS Preliminary & Written** exclusively; `Departmental` stays isolated for **DU / BUET MSc in CSE**.
2. **$0/month Forever:** Neon PostgreSQL 18 (`sin1`) text/JSON only, zero paid storage, Google AI Studio Free Tier (`GEMINI_API_KEY_FREE`) with 0-API manual & CSV fallbacks always available.
3. **Non-Destructive Schema Updates:** Never drop or overwrite existing user progress, Ibadah logs, HTML notes, YouTube items, or saved MCQs. Never touch `.env.local`.
4. **Dynamic Progress Rule:** Never hardcode parent percentages or page totals in DB rows—always compute dynamically from leaf nodes.
5. **Pre-Deploy Verification Gate:** Every phase must exit `0` on `npm run typecheck`, `npm run lint`, and `npm run build` before `git push origin main`.
