# Phase 6: Automated Verification, Quality Gates & Agent Execution Sequence

> **Goal of Phase 6:** Guarantee zero regressions across Ibadah, Vocab, Newspaper, Speaking, and Math while proving 100% mathematical, corpus, bilingual, and UI correctness for **Module 05: Bilingual Constitution (`/bcs/constitution`)**.

---

## 1. Automated Test Suite Specification (`src/lib/bcs/constitution.test.ts`)

Add `"test:constitution": "tsx src/lib/bcs/constitution.test.ts"` to `package.json` verifying 12 hard invariants:

1. **Corpus Completeness Invariant:**
   - Asserts Preamble + all **11 Parts (`Part I`–`Part XI`)** + all **~180 Article slots (`1..153` + lettered articles `2A, 4A, 7A, 7B, 18A, 23A, 47A, 58A–58E, 73A, 92A, 116A, 117A, 141A–141C, 145A`)** + all **7 Schedules (`Schedules 1–7`)** + all **17 Amendments (`1st–17th`)** + all **18 Landmark Supreme Court Cases** + the **120-Term Bilingual Legal Glossary & 12-Marker *Shadhu* Grammar Key** exist with non-empty `printedTextEn`, `printedTextBn`, `plainCholitoSummaryBn`, and `plainEnglishSummary`.
2. **Unicode Bangla Integrity Invariant:**
   - Asserts zero replacement characters (`\uFFFD`), zero stripped *hasanta*/*virama* conjunct anomalies on the 35+ core *Shadhu Bhasha* legal terms (`অসমঞ্জস`, `নিবর্তনমূলক`, `অভিশংসন`, `সংযুক্ত তহবিল`, `ন্যায়পাল`, `উৎপ্রেষণ`, etc.), and valid `bnPdfPage` (`1..83`) + `enPdfPage` (`1..81`) mappings for Parts I–XI.
3. **2024–2026 Living-Law Overlay Invariant:**
   - Asserts exact `livingLawStatus` and non-empty `operativeTextEn` / `operativeTextBn` + `threeLayerWrittenBrief` on `art_7a` (`VOID_STRUCK_DOWN`), `art_7b` (`VOID_STRUCK_DOWN`), `art_44` (`VOID_STRUCK_DOWN` — HCD exclusivity restored), `art_58b`..`art_58e` (`RESTORED_PROSPECTIVE_DORMANT`), `art_96` (`RESTORED_LIVE`), `art_116` (`SUB_JUDICE_CONTESTED`), `art_142` (`RESTORED_LIVE`), and `art_148` (`ACTIVE_INTACT` + Feb 2026 `148(2A)` precedent).
4. **150-Unit Curriculum Coverage Invariant:**
   - Asserts every Tier-A (`~80`) and Tier-B (`~55`) Article and every Schedule (`1–7`) is assigned to at least one decoding unit in `Units 001–150`, and that `30 weeks × 5 regular days = 150 units`.
5. **Atomic Seed Card Deck Cap & Minimum-Information Invariant:**
   - Asserts total seeded cards `>= 780 && <= 850` (respecting the `850` hard ceiling), every card has a valid `cardTag` (`ART | NUM | OFF | LEX | AMD | TRP | CAS`), every `seedCode` is globally unique, and every `backAnswerEn` / `backAnswerBn` obeys the atomic conciseness limit.
6. **FSRS-6 `DR = 0.90` & `leechThreshold = 3` Invariant:**
   - Verifies that `desiredRetention = 0.90` produces shorter, higher-precision intervals than Vocab's `0.87` (`I(0.90, S) = S`), and that a 3rd lapse (`Rating.Again` × 3 on a Review card) triggers `leeched === true` and `needsLeechRepair === true` without auto-suspending the card.
7. **Unlock-on-Read Gate Invariant:**
   - Verifies that `unlocked === false` cards never enter the FSRS-6 study queue until `unlockUnit` marks them `unlocked === true`.
8. **Day 6 / Day 7 / MVD / Month 8 / Month 10 Zero-New-Card Invariant:**
   - Verifies `resolveConstitutionDailyNewCap` returns `0` on `day6_synthesis_45m`, `day7_audit_45m`, `mvd_12m`, `backlogRecoveryMode`, Month 8, Month 10, and whenever unlocked active cards reach `850`.
9. **Article Sibling-Burying Invariant:**
   - Verifies that reviewing `art_70` (`art_to_rule`) buries `art_70` (`rule_to_art` / `cloze_precision`) until `todayStudyDay + 1`, and that at most 1 new card per `articleKey` is introduced per day.
10. **`HIST-PRE-2027` Supersession Invariant:**
    - Verifies superseding a card preserves its revlog history, flags `isHistoricalPre2027 = true` & `suspended = true`, and spawns an unlocked `2027_UPDATE` replacement card.
11. **BPSC `-0.50` Net MCQ Scoring Invariant:**
    - Verifies `12 correct, 2 wrong, 1 blank -> 11.00 / 15`.
12. **Exact Undo Parity Invariant:**
    - Simulates grading a card + undoing it and asserts byte-for-byte restoration of `state`, `step`, `stability`, `difficulty`, `dueStudyDay`, `reps`, `lapses`, and `needsLeechRepair`.

---

## 2. Deterministic Execution Order When You Say "Implement"

When you approve this plan and tell the agent to begin implementation, the coding agent will execute the phases in this strict order:

1. **Step 1 (Phase 1 — Corpus Extraction & Seed Modules):**
   - Run the offline corpus builder & verification pipeline over `constitution-english.pdf`, `consitiuion-bangla.pdf` / `act-957`, Schedules 1–7, *Shadhu* lexicon, 7 comparison matrices, 150-unit syllabus, and ~830 atomic FSRS-6 seed cards into `src/lib/bcs/constitution/*`.
2. **Step 2 (Phase 2 — Database Schema & FSRS-6 Adapter):**
   - Add the 2 enums and 6 `bcs_constitution_*` tables to `src/db/schema.ts`, update `/api/health` (`expectedTables: 30`), push schema via `npm run db:push`, and implement `src/lib/bcs/constitution-types.ts` + `src/lib/bcs/constitution-fsrs.ts`.
3. **Step 3 (Phase 3 — Server Loaders, APIs & Cross-Module Bridges):**
   - Implement `constitution-prompts.ts`, `constitution-server.ts`, all 11 `/api/bcs/constitution/**` routes, and the lightweight bridges into `speaking-server.ts` (Sunday Constitution Viva chips) and `DailyNewspaperCockpit.tsx` (Tab 02/10 Explorer link).
4. **Step 4 (Phase 4 & 5 — 5-Tab Workspace UI, Rulebook Flowcharts & Hub Integration):**
   - Build `/bcs/constitution` (`page.tsx`, `loading.tsx`, `ConstitutionWorkspace.tsx`, `DailyConstitutionCockpit.tsx`, `BilingualExplorerTab.tsx`, `MatricesAndLivingLawTab.tsx`, `WrittenAndMocksTab.tsx`, `ConstitutionRulebookTab.tsx`) and wire `MODULE 05 • ACTIVE` into `/bcs` and `/dashboard`.
5. **Step 5 (Phase 6 — Full Test & Build Verification):**
   - Run `npm run test:fsrs`, `npm run test:math`, `npm run test:constitution`, `npm run typecheck`, `npm run lint`, and `npm run build` until 0 errors / 0 warnings remain.
