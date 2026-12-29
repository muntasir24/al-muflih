# Al-Muflih • Module 05: 53rd BCS Bilingual Constitution Mastery Engine
## Master Architectural Overview & 10-Month Survival Blueprint (`45 Min / Day`)

> **Status:** Architecture & Implementation Plan ONLY (No application code modified yet — awaiting owner approval to begin Phase 1).  
> **Target Route:** `/bcs/constitution` (Integrated into `/dashboard` Mission 02 & `/bcs` 53rd BCS Study Hub as **Module 05 • ACTIVE**).  
> **Candidate Baseline:** Zero prior constitutional knowledge · **45 minutes/day** · **10 months (300 days = 225 total study hours)** · Bilingual mastery (**Bangla + English**) for **53rd BCS Preliminary (MCQs with `-0.50` penalty), Written (Bangladesh Affairs 200m + English Essays/Translations), and Viva Voce (100m)**.

---

## 1. Executive Synthesis of Deep-Dive Research

We audited **five** primary inputs—unifying your two complementary research blueprints ([53rd BCS Constitution Mastery Plan.docx](file:///d:/al-muflih/constituion/53rd%20BCS%20Constitution%20Mastery%20Plan.docx) + [53rd BCS Constitution Mastery Strategy.docx](file:///d:/al-muflih/Strategy/53rd%20BCS%20Constitution%20Mastery%20Strategy.docx))—plus the FSRS-6 spec, both Constitution PDFs, and live late-2026 jurisprudence:

1. **Unified Pedagogical Blueprint (`Mastery Plan.docx` + `Mastery Strategy.docx`)**:
   - **Realistic Adherence & Time Math (`194.8h` required vs `202.5h` at 90% adherence / `270` active days):** Accounts honestly for 30 real-life disruption days (Ramadan, Eid, illness) across 300 calendar days while occupying just `12.5%` of a 6-hour BCS study day, aligned to the revised 50th–53rd BCS syllabus (`9/25` marks = `36%` of Prelim Bangladesh Affairs + `15m` Ethics/Governance overlap + `55/200` direct marks in 50th BCS Written `005` + `100m` Viva).
   - **Two-Stage 45-Minute Clock Pivot (`Build Mode` M1–6 -> `Production Mode` M7–10):**
     - **Build Mode (`Months 1–6` · 150 Decoding Units):** `12–15m` FSRS-6 (`DR=0.90`, max `6` new unlocked cards/day on Days 1–5, `0` on Days 6–7) -> `18m` Split Bilingual Decode (`act-957` + `act-367`, *Shadhu* grammar key, 120-term glossary & Two-Column Fold) -> `12m` Elaborative *"Why?"*, Minimal-Pair Traps, `-0.50` MCQs & short outlines.
     - **Production Mode (`Months 7–10` · `0` new regular cards):** As FSRS-6 daily maintenance naturally tapers to **`4–8 min/day`**, the remaining **`37–40 minutes`** inside the same 45-minute window unlock realistic **`23-minute` Timed 20-Mark `IRAC-BD` Essays** (alternating **Odd Weeks Bangla / Even Weeks English**, plus `11.5m` 10-mark & `6m` 5-mark sprints, bidirectional statutory translation drills for English Part-B, and oral Viva defense) + **`12–14m` 20-Point (`5×4`) Self-Rubric Critique**!
     - **Emergency Switches:** **`⚡ 12m Survival Floor (MVD)`** for crisis days + **`🎯 Prelim Sprint Override`** (pauses essays for 4 weeks if the 53rd Prelim circular drops early, keeping `6m` FSRS unbroken + `39m` timed `-0.50` MCQs).
   - **Three-Tier Hierarchical Chunking + 18 Landmark Cases:** Combines the **60 Flagship Base Articles (+ key alpha clauses)** & Tier-A/B/C precision tags with the **18-Case Landmark Jurisprudence Matrix** (full DLR/BLD citations from *Anwar Hossain Chowdhury* & *Masdar Hossain* to *BLAST s.54*, *Shukur Ali*, *Badiul Alam Mojumder*, and *Saddam Hossen*).

2. **FSRS-6 Engine Audit ([Anki FSRS-6 Algorithm Technical Specification.docx](file:///d:/al-muflih/fsrs-uttotoron/Anki%20FSRS-6%20Algorithm%20Technical%20Specification.docx) vs. [src/lib/bcs/fsrs6.ts](file:///d:/al-muflih/src/lib/bcs/fsrs6.ts))**:
   - **Zero Anki Desktop / AnkiConnect dependency required:** Your existing [src/lib/bcs/fsrs6.ts](file:///d:/al-muflih/src/lib/bcs/fsrs6.ts) already implements 100% of the 21-parameter FSRS-6 specification (`w0..w20`, trainable power-law decay `-w20`, same-day short-term stability `w17..w19` with `G >= Hard` floor, unclamped `D0(4)` mean reversion, `fsrs-rs` parameter clipper, `Asia/Dhaka` 4:00 AM study-day rollover, deterministic FNV-1a + Mulberry32 fuzzing, load balancer, monotonicity enforcement, and binary cross-entropy log-loss safety gate).
   - **Constitution-Specific FSRS-6 Extensions We Will Wire**:
     - Isolated `53BCS::Constitution` preset table (`bcs_constitution_presets`) with **`desiredRetention = 0.90`** (vs. `0.87` in English Vocab) and **`leechThreshold = 3`** (3 lapses immediately flags `needsLeechRepair = true` for Day 7 Leech Surgery).
     - **Unlock-on-Read Cognitive Gate:** All ~830 pre-seeded atomic cards sit locked (`unlocked = false`) inside the curriculum bank and **only enter the FSRS-6 `New` queue after you finish reading & decoding that Article in Block 2**—guaranteeing you never memorize a flashcard you haven't understood yet.
     - **Article-Level Sibling Burying:** Reviewing an `ART` or `BN->EN` card on `Article 70` automatically buries sibling cards sharing `articleKey = "art_70"` until `todayStudyDay + 1`.
     - **7 Atomic Card Archetypes:** `ART` (Article ↔ Title/Core Rule), `NUM` (Exact Number/Quorum/Deadline), `OFF` (Single-Cell Constitutional Office Trait), `LEX` (*Shadhu Bhasha* ↔ Legal English + Art. 153(3) Divergence), `AMD` (Amendment / Footnote Delta), `TRP` (Minimal-Pair Confusion Trap), and `CAS` (Landmark Case / Basic Structure / Living Law).
     - **`HIST-PRE-2027` 1-Click Supersession:** When a 2027 amendment (e.g., 18th Amendment) or Appellate Division final ruling changes an article, 1-click supersedes & suspends the old card (`isHistoricalPre2027 = true`) while spawning its `2027-UPDATE` replacement card without losing revlog history.

3. **Critical Engineering Discoveries from Your Two PDFs ([constitution-english.pdf](file:///d:/al-muflih/constituion/constitution-english.pdf) & [consitiuion-bangla.pdf](file:///d:/al-muflih/constituion/consitiuion-bangla.pdf))**:
   - **Discovery A — `consitiuion-bangla.pdf` Has NO Selectable UTF-8 Text Layer:** While `constitution-english.pdf` (`81 pages`, `1.08 MB`, `bdlaws` `act-print-367.html`, printed `28/12/2026`) has a clean selectable UTF-8 text stream + 106 footnotes, `consitiuion-bangla.pdf` (`83 pages`, `28.3 MB`, `bdlaws` `act-print-957.html`, printed `28/12/2026`) was Chrome-printed as vector outlines/rasters with **zero embedded Unicode text**! A standard `pdf-parse` script would return empty strings. **Phase 1** solves this cleanly with an offline dual-verified extraction pipeline (`bdlaws` `act-print-957.html` UTF-8 HTML DOM + Gemini Vision OCR over the 83 crisp pages, cross-checked 1-to-1 against every English Article `1..153` and Footnotes `1..107`).
   - **Discovery B — Both `bdlaws` Print PDFs Omit the Seven Schedules (`Schedules 1–7`):** Both PDFs jump straight from `Article 153` (page 76 EN / page 78 BN) to the Footnotes (`1–106` EN / `১–১০৭` BN) because `bdlaws` hosts Schedules on separate endpoints. **Phase 1** explicitly seeds all **7 Schedules (First through Seventh Schedules)** in both Bangla and English—crucial because **3rd Schedule (Oaths)** and **5th/6th/7th Schedules (7 March Speech, 26 March Declaration, 10 April Mujibnagar Proclamation)** are perennial BCS Preli & Written questions!
   - **Discovery C — Static `bdlaws` Text Lags Behind 2024–2026 Supreme Court Law:** Even printed on `28/12/2026`, the `bdlaws` PDFs still print `[OMITTED]` for `Chapter IIA (Arts. 58B–58E)`, print voided 16th-Amendment text for `Article 96(2)–(8)`, print voided `Articles 7A & 7B`, and omit `Article 142(1A)` Referendum! Our database therefore stores **both** the `printedPdfText` (matching your PDFs) **and** the **Operative Living-Law Overlay** with visual Red-Pen callouts so you are never tripped up by outdated statutory prints.

4. **Verified 2024–2026 Constitutional Landscape (Seeded into Living-Law Watch)**:
   - **20 Oct 2024 — 16th Amendment Review Dismissed (*Bangladesh v. Asaduzzaman Siddiqui*):** Appellate Division unanimously reaffirmed the **Supreme Judicial Council (`Article 96(2)–(8)`)** (Chief Justice + 2 next senior Appellate Judges) for removing Supreme Court Judges (and constitutional officers like CEC, PSC Chair, CAG).
   - **20 Nov 2025 — 13th Amendment Restored (*Dr. Badiul Alam Mojumder v. Abdul Mannan Khan*):** Full 7-member Appellate Division bench unanimously set aside the 2011 ruling and revived **Non-Party Caretaker Government (`Chapter IIA: Articles 58B–58E` & `58A`)**, operating **prospectively** from the dissolution of the 13th Parliament.
   - **Sept 2025 – Jan 2027 — `Article 116` & Supreme Court Secretariat (*Mohammad Saddam Hossen v. Bangladesh*, WP 10356/2024 — *Sub-Judice*):** High Court Division (`2 Sept 2025`) restored 1972 `Article 116` (Supreme Court control over lower courts) and ordered a separate Secretariat, followed by the Interim Government's *Supreme Court Secretariat Ordinance (`30 Nov 2025`)*. Crucially, the 13th Parliament **repealed that Ordinance on `9–10 April 2026` (`Act No. 47 of 2026`)**, and on **9 June 2026** the Appellate Division (CJ Zubayer Rahman Chowdhury) **stayed** the HCD verdict pending the appeal hearing listed for **`12 January 2027`** -> pre-2025 text & Law Ministry administration remain operative right now (`SUB_JUDICE_CONTESTED`)!
   - **12 Feb 2026 – Jan 2027 — 13th General Election, July National Charter Referendum & `Article 148(2A)` / `93(2)` Precedents:** Alongside the 13th parliamentary election, the **July National Charter (`17 Oct 2025`, 84 proposals)** referendum passed with **~68.26–68.59% "Yes"** (~60% turnout), and CEC AMM Nasir Uddin administered MPs' oaths under **`Article 148(2A)/(3)`** (while the *2025 ACC Amendment Ordinance* later illustrated automatic 30-day ordinance expiry under **`Article 93(2)`**). Because the proposed Constitution Reform Council was not formed (BNP MPs declined a second oath), the Law Minister termed the 2025 Implementation Order *ex facie* unconstitutional (`1 Dec 2026`), and a **March 2026 HCD Rule Nisi** remains pending, legal codification is channeled toward an expected **January 2027 18th Constitutional Amendment Bill** (`historical-pre-18th` / `HIST-PRE-2027` preservation rule!).
   - **9 July 2026 — 15th Amendment Appellate Division Final Verdict:** 4-judge Appellate Division bench (CJ Zubayer Rahman Chowdhury) dismissed appeals and upheld the HCD ruling (`17 Dec 2024`):
     - **`Articles 7A`, `7B` & `44(2)`:** **STRUCK DOWN AS VOID** (`7A` sedition bar & `7B` blanket eternity clause annulled; `Article 44(2)` empowering other courts with writ powers struck down, restoring **exclusive HCD writ jurisdiction** while leaving `44(1)` intact).
     - **`Article 142(1A)–(1C)` Referendum:** **RESTORED across its full pre-15th-Amendment scope** (Preamble, Articles `8`, `48`, `56`, and `142` itself!).
     - **Other 15th Amendment provisions** (e.g., `2A`, `4A`, `6`, `8–12`, `18A`, `23A`, `65(3)` 50 reserved women's seats, `150(2)` Schedules 5–7): left intact by the Court for the elected 13th Parliament to retain, amend, or repeal.

---

## 2. End-to-End System Architecture

```mermaid
flowchart TD
    subgraph OfflineSeed["Phase 1: Offline Bilingual Corpus & Seed Pipeline"]
        PDF_EN["constitution-english.pdf\n(81p UTF-8 Text + 106 Footnotes)"]
        PDF_BN["consitiuion-bangla.pdf\n(83p + bdlaws act-957 + Vision Verify)"]
        SCHED["Schedules 1–7 Bilingual Seed\n(Oaths + 7 Mar / 26 Mar / 10 Apr)"]
        LAW26["2024–2026 Living-Law Overlay\n(7A/7B Void, 58B-E Caretaker, 96 SJC,\n116 Sub-Judice, 142(1A) Ref, July Charter)"]
        CARDS830["~830 Curated Atomic Seed Cards\n(ART · NUM · OFF · LEX · AMD · TRP · CAS)\n+ 150-Unit 10-Month Decoding Ladder"]
    end

    subgraph CoreEngine["Phase 2 & 3: Neon PostgreSQL 18 + FSRS-6 Engine"]
        DB[("6 New Drizzle Tables\nbcs_constitution_*")]
        FSRS["Shared AnkiFSRS6Scheduler\n(src/lib/bcs/fsrs6.ts)\nDR=0.90 · Leech=3 · Cap=6/day · Max=850"]
        GATE["Unlock-on-Read Gate +\nArticle Sibling Burying +\nHIST-PRE-2027 Superseder"]
    end

    subgraph WorkspaceUI["Phase 4 & 5: /bcs/constitution 5-Tab Workspace"]
        T1["Tab 1: 45m Guided Daily Cockpit\n15m FSRS -> 18m Split Bilingual Reader -> 12m Drill\n(+ Day 6 Synthesis · Day 7 Leech Audit · 12m MVD)"]
        T2["Tab 2: Bilingual Constitution Explorer\nParts I–XI · Arts 1–153 · Schedules 1–7\nShadhu Glossary + Red-Pen Living Law + PDF Jump"]
        T3["Tab 3: Matrices, Confusion Traps & Living Law\nOaths · Ages · Art 52/53/70/96 · 5 Writs · Money Bill\n17 Amendments + 18th Amendment Tracker"]
        T4["Tab 4: Written 3-Part Lab & Exit Gates\n12 Essay/Short-Note Blueprints + -0.50 Mock Logger"]
        T5["Tab 5: Visual Flowchart Rulebook\nMinute-by-Minute EN/BN Guide + Neon Skills"]
    end

    subgraph Bridges["Cross-Module Al-Muflih Bridges"]
        HUB["/dashboard & /bcs Hub\nModule 05 Live Progress"]
        VIVA["Module 03 Speaking (/bcs/speaking)\nSunday Constitution Viva Auto-Feed"]
        NEWS["Module 02 Newspaper (/bcs/newspaper)\nTab 02 & Tab 10 Article Links"]
    end

    PDF_EN & PDF_BN & SCHED & LAW26 --> CARDS830 --> DB
    DB <--> FSRS <--> GATE <--> T1
    DB <--> T2 & T3 & T4
    T5 -. Guides .-> T1
    DB --> HUB & VIVA & NEWS
```

---

## 3. Phased Agent Implementation Roadmap (Inside `plan/`)

When you instruct the agent to begin coding, implementation is divided into **6 clean, independently verifiable phases**:

| Phase | Plan File | Scope & Deliverables | Est. Effort |
| :--- | :--- | :--- | :--- |
| **Phase 1** | [PHASE-1-BILINGUAL-CORPUS-AND-LIVING-LAW-SEEDING.md](file:///d:/al-muflih/plan/PHASE-1-BILINGUAL-CORPUS-AND-LIVING-LAW-SEEDING.md) | Offline extraction & verification of `constitution-english.pdf` + `consitiuion-bangla.pdf` (`act-957`), seeding Schedules 1–7, *Shadhu Bhasha* lexicon, Art. 153(3) divergences, 2024–2026 Living-Law overlays, 150-unit 10-month syllabus, and ~830 atomic FSRS seed cards. | Corpus & Static Data |
| **Phase 2** | [PHASE-2-DATABASE-SCHEMA-AND-FSRS6-ENGINE-WIRING.md](file:///d:/al-muflih/plan/PHASE-2-DATABASE-SCHEMA-AND-FSRS6-ENGINE-WIRING.md) | 6 new Drizzle Postgres tables in `src/db/schema.ts`, `/api/health` (`24 -> 30` tables), Constitution FSRS-6 adapter (`DR=0.90`, `leechThreshold=3`, Unlock-on-Read gate, article sibling burying, Day 6/7 zero-new-card cap, `HIST-PRE-2027` supersession). | DB & Algorithm |
| **Phase 3** | [PHASE-3-SERVER-LOADERS-AND-API-ROUTES.md](file:///d:/al-muflih/plan/PHASE-3-SERVER-LOADERS-AND-API-ROUTES.md) | `constitution-server.ts`, `constitution-prompts.ts`, 11 authenticated Next.js App Router endpoints under `/api/bcs/constitution/**`, Markdown/CSV/JSON exporters, isolated reset, and Module 02/03 cross-bridges. | Backend & APIs |
| **Phase 4** | [PHASE-4-USER-FRIENDLY-UI-COCKPIT-AND-TABS.md](file:///d:/al-muflih/plan/PHASE-4-USER-FRIENDLY-UI-COCKPIT-AND-TABS.md) | Beginner-friendly `/bcs/constitution` workspace (`5 tabs`: 45m Guided Cockpit with Split Bilingual Reader & Two-Column Fold, Full Explorer + PDF viewer jump, Comparison Matrices & Living-Law Manager, Written 3-Part Lab & `-0.50` Mocks, Visual Rulebook) + `/dashboard` & `/bcs` Hub integration. | Frontend UX |
| **Phase 5** | [PHASE-5-MINUTE-BY-MINUTE-RULEBOOK-AND-FLOWCHARTS.md](file:///d:/al-muflih/plan/PHASE-5-MINUTE-BY-MINUTE-RULEBOOK-AND-FLOWCHARTS.md) | Complete minute-by-minute daily/weekly/monthly survival manual, Mermaid flowcharts, exam-hall `-0.50` decision tree, 3-Layer Living-Law answering protocol, and installable Gemini 4 Neon Pro skills. | Pedagogy & Rulebook |
| **Phase 6** | [PHASE-6-TESTING-VERIFICATION-AND-ROLLOUT-CHECKLIST.md](file:///d:/al-muflih/plan/PHASE-6-TESTING-VERIFICATION-AND-ROLLOUT-CHECKLIST.md) | Automated `npm run test:constitution` suite, FSRS-6 invariant checks, corpus completeness assertions, typecheck/lint/build gates, and zero-regression rollout sequence. | QA & Verification |

---

## 4. How Daily Time Fits Together Across Your Full Al-Muflih Schedule

With Module 05 active, your 53rd BCS Study Hub cleanly coordinates five focused blocks without cognitive interference:
- **01 • 45m Vocab (`/bcs/vocab`)** — FSRS-6 (`DR=0.87`) English lexical & sentence acquisition
- **02 • 90m Newspaper (`/bcs/newspaper`)** — Editorial triage, B↔E translation & 10-Tab Khata
- **03 • 30m Speaking & Viva (`/bcs/speaking`)** — Introvert Live Viva (auto-fed by Sunday Constitution & daily Newspaper topics)
- **04 • 60m Math + MA (`/bcs/math`)** — NCTB backward fading & K/C/S/T spiral
- **05 • 45m Bilingual Constitution (`/bcs/constitution`)** — FSRS-6 (`DR=0.90`) + Split Bilingual Decode + Written/Preli Constitutional Mastery
