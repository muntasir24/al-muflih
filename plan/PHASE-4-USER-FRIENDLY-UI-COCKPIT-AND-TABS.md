# Phase 4: User-Friendly UI Cockpit, Split Bilingual Reader & 5-Tab Workspace

> **Goal of Phase 4:** Design `/bcs/constitution` specifically for an aspirant starting from **zero constitutional knowledge**—so opening the page at any hour immediately shows **one calm, unmistakable 45-minute guided path** (`Step 01 -> Step 02 -> Step 03`) in Al-Muflih's crisp Emerald/Ink Neo-Brutalist design (`#FBFBF8` canvas, `#16A34A` emerald CTAs, `2px solid #111111` ink borders, `Hind Siliguri` Bangla + `Plus Jakarta Sans` English + `JetBrains Mono` badges).

---

## 1. Global Entry Points (`/dashboard` & `/bcs` Hub Updates)

1. **`src/app/dashboard/page.tsx` (Mission 02 Card):**
   - Expand the Mission 02 stat grid to include **`45M CONST (`{constSummary.dueCardsCount}` DUE)`** (`{constSummary.blocksDone}/{constSummary.blocksTotal}` blocks, `Unit {X}/150`) and add a `45m Const ->` quick-launch button alongside Vocab, News, Viva, and Math.
2. **`src/app/bcs/page.tsx` (53rd BCS Study Hub):**
   - Promote Constitutional Law from static placeholder into **`MODULE 05 • ACTIVE (45 MIN / DAY • BILINGUAL FSRS-6 + LIVING LAW)`** featured card showing:
     - `DUE FSRS CARDS` (`DR 90%`)
     - `ARTICLES DECODED` (`{unitsDecoded}/150`)
     - `TODAY'S BLOCKS` (`{blocksDone}/3`)
     - `AVG RECALL / LEECHES` (`{avgRecall}%`)
     - Quick buttons: `Open 45m Constitution Cockpit ->`, `Bilingual Explorer`, `Beginner Rulebook`.

---

## 2. `/bcs/constitution` Workspace Shell (`ConstitutionWorkspace.tsx`)

### Top Header & Zero-Overwhelm Mode Switcher
- **Campaign Status Pill:** `53RD BCS CONSTITUTION • DAY {X}/300 • {PHASE_TITLE} • UNIT {U}/150`
- **One-Click Daily Mode Switcher (Adapts the Entire Cockpit Automatically Across Build & Production Phases):**
  1. **`Build Mode • 45m (Days 1–5, M1–6)`** — `15m FSRS (+6 new) + 18m Parallel Decode & Fold + 12m Active Trap/MCQ`
  2. **`Production Mode • 45m (M7–10 / Post-Unit-150)`** — `6m FSRS Maintenance (0 new) + 23m Timed 20-Mark IRAC-BD Essay (or 24m Short-Notes / B↔E Translation / Viva) + 16m 20-Point Self-Rubric Critique`
  3. **`Day 6 • 45m Synthesis & Written`** — `12m FSRS (0 new) + 10m Closed-Book A4 Retrieval Map / Blank Matrix + 23m Timed IRAC-BD Answer (Odd Wks বাংলা / Even Wks English)`
  4. **`Day 7 • 45m Audit & Leech Surgery`** — `15m FSRS (0 new) + 15m 3-Lapse Leech Repair + 15m Timed 15-MCQ (-0.50) Mini-Test`
  5. **`🎯 Prelim Sprint Override (45m)`** — Early-circular emergency switch (`6m FSRS unbroken + 39m timed -0.50 Prelim MCQs & Matrix Traps`, pausing essays for 4 weeks before Prelim)
  6. **`⚡ 12m Survival Floor (MVD)`** — Crisis/Ramadan/illness day button (`10m FSRS Due Reviews (0 new) + 2m Aloud Recital of 1 Tier-A Article`).
- **Live 3-Step Progress Strip:** Visual pills (`01 FSRS-6 Queue (15m)` -> `02 Parallel Bilingual Decode (18m)` -> `03 Active Drill & Trap Check (12m)`) turning emerald `#16A34A` as each block finishes, plus live `Saved ✓` auto-sync indicator.
- **5 Navigation Tabs (`?tab=cockpit|explorer|matrices|written|rulebook`):**
  1. `01 • Today's 45m Cockpit`
  2. `02 • Bilingual Constitution & PDFs`
  3. `03 • Matrices, Traps & Living Law`
  4. `04 • Written Lab & Exit Gates`
  5. `05 • Flowchart Rulebook`

---

## 3. Detailed UX Blueprint of the 5 Tabs

### Tab 1: `DailyConstitutionCockpit.tsx` (Beginner-Guided 45m Rail)

#### Block 01 (`Min 00–15`): In-App FSRS-6 Precision Stage (`ConstFsrsStage.tsx`)
- **Built-in `15:00` Focus Timer** + Progress Counter (`Due: {learning}L · {review}R · {new}/6 New`).
- **Zero-Day-1 Friendly Empty State:** On your very first day (before any unit is decoded), Block 01 greets you calmly: *"0 cards due yet! Start right below in Block 02 (18m Parallel Decode) to read Unit 001 first—completing it will unlock your first 6 FSRS-6 cards so you never memorize blind."*
- **Flashcard Anatomy:**
  - Top bar: Archetype badge (`[ART]`, `[NUM]`, `[OFF]`, `[LEX]`, `[AMD]`, `[TRP]`, `[CAS]`), Tier badge (`TIER A • VERBATIM`), Article anchor (`Part V • Art. 70`), Living-Law pill (`RESTORED NOV 2025` / `VOID JULY 2026` / `SUB-JUDICE JUNE 2026`), and live `S / D / R%`.
  - Front prompt displayed cleanly in **Bangla + English** (or single-language prompt when `direction` is `bn_to_en_lex` / `en_to_bn_lex` to force genuine translation recall!).
  - `Space` or `Show Answer` reveals:
    - Crisp `<= 22-word` atomic Bangla & English answer
    - 1-line *"Why This Exists"* structural hook
    - `Peek Full Article Text` drawer (opens the exact bilingual clause without leaving the card!)
    - 4 honest FSRS-6 buttons with live load-balanced intervals (`1 Again (1m)`, `2 Hard (6m)`, `3 Good (1d)`, `4 Easy (4d)`), plus `Undo Last Card`.
- **Inline 3-Lapse Leech Alert:** If a card hits `3` lapses (`needsLeechRepair = true`), an amber banner lets you open the **Side-by-Side Confusion Fixer** immediately or save it for Day 7.

#### Block 02 (`Min 15–33`): Interactive Split-Screen Bilingual Reader (`ParallelDecodePanel.tsx`)
This is the centerpiece for someone starting with **zero knowledge**:
- **Unit Selector & Beginner Context Box:** Shows today's assigned Unit (`e.g., Unit 004 • Part I: Articles 6 & 7 — Citizenship & Supremacy of the Constitution`), plus a **3-line Plain Beginner Briefing** in সহজ বাংলা & plain English explaining the "Big Picture" *before* you touch the legal *Shadhu Bhasha*.
- **3-Mode Two-Column Fold Bar (Enforces Active Retrieval Inside Reading!):**
  - `[ Split View: বাংলা + English ]` (Pass 1: Read & compare for 10 mins)
  - `[ Fold English (See বাংলা -> Recall EN) ]` (Pass 2A: 3-min active test)
  - `[ Fold বাংলা (See English -> Recall বাংলা) ]` (Pass 2B: 3-min active test)
- **Rich Bilingual Clause Cards:**
  - **Left Column (`বাংলা নির্ভরযোগ্য পাঠ • act-957`):** Authentic Bangla text with **dotted emerald underlines** under every *Shadhu Bhasha* legal term (`অসমঞ্জস`, `জনগণের অভিপ্রায়ের পরম অভিব্যক্তি`, `নিবর্তনমূলক`). Tapping/hovering opens an instant tooltip with: *Cholito Bangla meaning + Exact English legal term + Exam trap note*!
  - **Right Column (`English Authentic Text • act-367`):** Clause-aligned English text + clickable `[Footnote #]` pills showing exact amendment history (`e.g., Substituted by 15th Amendment Act, 2011, s. 7`).
  - **Red-Pen Living-Law Callout Box:** Automatically appears at the top of any modified/struck/restored/contested article (`7A`, `7B`, `44(2)`, `58A–58E`, `96`, `116`, `142`, `148(2A)`) showing:
    1. *What your printed PDF shows* (with red strikethrough if void)
    2. *What the operative law of Bangladesh is today* (with full restored Bangla & English text for `58B–58E`, `96(2)–(8)`, `142(1A)`)
    3. *What is under 2026–2027 18th Amendment / Appellate watch*.
  - **Article 153(3) Divergence Alert:** Yellow-bordered callout whenever Bangla and English wording diverge slightly (`Arts. 7(1), 19(2), 27/28, 48(3), 102(2), 141A(2)(c)`).
  - **1-Click Official PDF Page Jump:** `[ Open EN PDF p.4 ]` and `[ Open BN PDF p.4 ]` buttons open the exact page of your official PDFs in a new tab/modal for visual familiarity.
- **Physical Margin Check & Unlock CTA:**
  - Checkboxes: `[✓] Passed Two-Column Fold Recall` · `[✓] Wrote 1-line Bangla/English summary in my physical Khata`
  - Primary Emerald CTA: **`✓ Complete Unit {U} & Unlock Today's 6 FSRS-6 Cards`** (calls `POST /api/bcs/constitution/unlock-unit`, unlocking the unit's atomic cards into your FSRS-6 deck!).

#### Block 03 (`Min 33–45`): Active Elaboration, Trap Spotter & Micro-Drill (`ActiveElaborationPanel.tsx`)
- **Step 3A (3 mins) — Elaborative "Why?" Prompt:** One targeted structural question on today's unit (*e.g., "Why did Article 7(2) declare conflicting laws void 'to the extent of the inconsistency' rather than repealing the whole Act?"*) + 1-line answer input + model reasoning reveal.
- **Step 3B (4 mins) — Minimal-Pair Confusion Trap Check:** Highlights today's #1 exam trap (*e.g., `Article 7` Supremacy of Constitution vs `Article 26` Laws inconsistent with Fundamental Rights*).
- **Step 3C (5 mins, Months 1–3) / (9 mins, Months 4–10):**
  - *Preli Micro-Quiz Mode:* 5 timed BPSC-style MCQs (mixing today's unit + interleaved prior units) with explicit **`[ Skip (0.00) ]`** button alongside `A / B / C / D` to train **`-0.50` negative-marking discipline** from Day 1!
  - *Written 3-Part Micro-Outline Mode (Months 4–10):* 3-box bullet outliner (*1. Authority Article & Bilingual Term -> 2. Mechanism & Case/Amendment -> 3. Living-Law Critique*) with self-check rubric.

---

### Tab 2: `BilingualExplorerTab.tsx` (Complete searchable Bangla + English Constitution)
- Instant search bar accepting **English digits (`70`)**, **Bangla digits (`৭০`)**, **Bangla terms (`ন্যায়পাল`, `উৎপ্রেষণ`, `সংযুক্ত তহবিল`)**, or **English terms (`Ombudsman`, `Certiorari`, `Money Bill`)**.
- Filter pills: `All Parts (I–XI)` · `Schedules (1–7)` · `Tier A (80 Core)` · `Living-Law Modified (2024–2026)` · `Art. 153(3) Divergences` · `Decoded ✓` · `Unread`.
- Side-by-side Part & Chapter tree on desktop (collapsible drawer on mobile) + full Split Bilingual Reader + `+ Add Custom Trap Card` button on any Article.

---

### Tab 3: `MatricesAndLivingLawTab.tsx` (7 Comparison Matrices + Living-Law Manager)
- **Sub-view A — 7 High-Yield Comparison Matrices (with `"Quiz Blank-Cell Mode"` toggle for Day 6!):**
  1. **Oath vs. Resignation Matrix (`3rd Schedule` & `Art. 148` incl. `148(2A)` CEC fallback):** *Office · Oath Administered By · Resignation Addressed To · Appointing Authority*.
  2. **Minimum Age, Tenure & Qualification Matrix:** *President (`35y`), PM/MP (`25y`), Voter (`18y`), SC Judge (`67y` retirement), CAG (`65y` or `5y`), PSC/EC (`65y` or `5y`)*.
  3. **Removal & Vacation Matrix:** *President Impeachment (`Art. 52`, `2/3` total MPs) vs Physical/Mental Incapacity (`Art. 53`, Medical Board + `2/3`) vs SC Judge / CEC / PSC / CAG (`Art. 96` Supreme Judicial Council) vs MP Seat Vacation & Floor-Crossing (`Arts. 67, 70`)*.
  4. **The 5 Writs Matrix (`Art. 102(2)`):** *English/Latin Name · Authentic Bangla Phrase · Aggrieved Person vs Any Person (`locus standi`) · Target Respondent*.
  5. **Equality Trio (`Arts. 27, 28, 29`) & Preventive Detention / Arrest (`Arts. 32, 33, 35`) Matrix.**
  6. **Public Finance & Money Bill Matrix (`Arts. 81–92`):** *Money Bill Speaker Certificate (`81(3)`), President Recommendation (`82`), Consolidated Fund (`84(1)`), Charged Non-Votable Expenditure (`88`), Appropriation (`90`), Vote on Account (`91`)*.
  7. **17 Constitutional Amendments (`1st–17th`) + 6 Landmark Cases Matrix** (*Kazi Mukhlesur Rahman 1974*, *Anwar Hossain Chowdhury 8th Amd 1989*, *Kudrat-E-Elahi Panir 1992*, *Masdar Hossain 1999*, *Abdul Mannan Khan 2011 -> Overturned by Badiul Alam Mojumder Nov 2025*, *Asaduzzaman Siddiqui 2017/Oct 2024*, *15th Amendment Verdict Dec 2024/July 2026*).
- **Sub-view B — 2024–2027 Living-Law & `HIST-PRE-2027` Card Superseder:**
  - Interactive status board for all judicial reversals + 18th Amendment watchlist, with 1-click **`Supersede Card -> HIST-PRE-2027`** workflow whenever Parliament enacts a new amendment in 2027.

---

### Tab 4: `WrittenAndMocksTab.tsx` (5-Part `IRAC-BD` Written Lab, `23m` Clock & 10-Month Exit Gates)
- **12 High-Yield BCS Written Constitutional Themes + 5 Live 2027 Structural Tensions** (including 50th BCS Written `Q2` Fundamental Rights obstacles with verified judicial backlog stats [`46.39–48.55 lakh` pending cases, `62.02%` pilot mediation reduction], `Q5` Political Leadership vs Civil Servants under `Art. 21` & `Part IX`, Constituent vs Derivative Amending Power under `Art. 142`, `Art. 70` anti-defection reform, Prospective Caretaker revival under `Arts. 58B–58E`, Unfinished *Masdar Hossain* & `Art. 116` `12 Jan 2027` appeal, and `Part IXA` Emergency safeguards).
- **Exam-Calibrated Written Timers (`230-Minute Net Clock`):** `23:00` timer for **20-mark `IRAC-BD` essays**, `11:30` for **10-mark answers**, `06:00` for **5-mark short notes**, and `14:00` **B↔E Statutory Clause Translation Drills** (reinforcing 50-mark English Written Part-B), with **Odd-Week বাংলা / Even-Week English** badge prompt and interactive **20-Point (`5 × 4`) Self-Grading Rubric** (Prompt Alignment, Blue-Ink Citations, 18-Case & 2024–2027 Depth, 60s Table/Diagram & Neutral Tone, Pacing — target `>= 14–15/20`).
- **Preli `-0.50` Expected-Value Mock Logger & 4 Phase Exit Gates** (Month 3, Month 6, Month 8, Month 10 targets, incl. `69-minute` 60-mark `3 × 20m` endurance mini-mock) + `.md` / `.csv` / `.json` 1-click exports.

---

### Tab 5: `ConstitutionRulebookTab.tsx` (Bilingual Visual Flowchart Manual)
- Full `Simple EN` / `সহজ বাংলা` interactive survival rulebook containing the exact minute-by-minute flowcharts and protocols detailed in **Phase 5**.
