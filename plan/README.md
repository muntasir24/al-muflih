# Al-Muflih • BCS Preliminary Digest (& MSc CSE) Upgrade Roadmap (`plan/`)

Bismillah! Every blueprint in this folder is 100% focused on **BCS Preliminary ONLY** via **বিসিএস প্রিলি ডাইজেস্ট (`pp. 03–1038`, 200 Marks)**—with zero Petrobangla / NSI / Bank / Non-Cadre distractions—while keeping your **Departmental (CSE)** tree cleanly isolated for future **DU / BUET MSc CSE** preparation.

---

## Implementation Order & Copy-Paste New-Session Prompts

Open a fresh session whenever you want to build the next phase and paste its 1-line prompt:

| Phase | File | What It Adds | DB Push Needed? | Copy-Paste Prompt for a New Session |
| :--- | :--- | :--- | :---: | :--- |
| **Phase 1** | [`phase1.md`](./phase1.md) | **BCS Digest Page-Pace (`X / 1,036 pages`), BCS Countdown (`pages/day` w/ 7-day buffer), 1-Click "Resume Next Unread Page"**, & **Range-Aware Page Search** (type `58` → finds `p.57–60`) | Yes (`npm run db:push`) | `Read plan/phase1.md and implement Phase 1 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 2** | [`phase2.md`](./phase2.md) | **3-Cycle Digest Revision Tracker (`R1 → R2 → R3★`)**, amber **Stale Chapter (`>14d`)** decay badges + `↻ Stale` tree filter, Study Rating points for revisions, & 1-click **Drill Chapter MCQs** link | Yes (`npm run db:push`) | `Read plan/phase2.md and implement Phase 2 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 3** | [`phase3.md`](./phase3.md) | **Official 200-Mark BPSC 10-Subject Stratified Model Test Builder** (`25 / 50 / 100 / 200 Qs`, `-0.50` neg, `Departmental` strictly excluded; separate `MSc CSE` preset kept) + **`-0.50` Negative-Mark Bleed, Scaled `/200` Benchmark & Per-Subject Scorecard** | No | `Read plan/phase3.md and implement Phase 3 end-to-end. Verify with typecheck, lint, and build.` |
| **Phase 4** | [`phase4.md`](./phase4.md) | **10-Second Confusing-Pair (`A vs B`) / 1-Liner Digest Trap Cards** (`0 API` text storage) + **1-Click Text-to-MCQ Generator** (no photo needed) + Starred Traps review strip in Mistake Vault | Yes (`npm run db:push`) | `Read plan/phase4.md and implement Phase 4 end-to-end. Verify with typecheck, lint, and build.` |

---

## Global Guardrails Across All 4 Phases
1. **Single-Target Clarity:** Non-Departmental targets **BCS Preliminary (200-mark BPSC + বিসিএস প্রিলি ডাইজেস্ট)** exclusively; `Departmental` stays isolated for **DU / BUET MSc in CSE**.
2. **$0/month Forever:** Neon PostgreSQL 18 (`sin1`) text/JSON only, zero paid storage, Google AI Studio Free Tier (`GEMINI_API_KEY_FREE`) only when AI is explicitly invoked.
3. **Non-Destructive Schema Updates:** Never drop or overwrite existing user progress, Ibadah logs, HTML notes, YouTube items, or saved MCQs. Never touch `.env.local`.
4. **Dynamic Progress Rule:** Never hardcode parent percentages or page totals in DB rows—always compute dynamically from leaf nodes.
5. **Pre-Deploy Verification Gate:** Every phase must exit `0` on `npm run typecheck`, `npm run lint`, and `npm run build` before `git push origin main`.
