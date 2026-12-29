# Phase 5: Complete Beginner Survival Rulebook & Minute-by-Minute Flowcharts

> **Purpose:** This document serves **two roles**:
> 1. Your personal **10-Month Zero-to-Mastery Operating Manual** for studying the Bangladesh Constitution in **45 minutes/day** (Bangla + English, Preli + Written + Viva).
> 2. The exact specification for **Tab 05 (`ConstitutionRulebookTab.tsx`)** inside `/bcs/constitution` (rendered bilingually in `Simple EN` and `সহজ বাংলা`).

---

## 1. The 5 Golden Survival Rules for a Zero-Knowledge Beginner

1. **Never Memorize Before Decoding (`Read -> Fold -> Unlock`):** Never review a flashcard on an Article you haven't read yet. Always decode the plain summary + side-by-side Bangla/English text in Block 2 first, then unlock its 6 atomic FSRS-6 cards.
2. **Never Read Straight `Article 1 -> Article 153` Like a Novel:** Read by **Functional Power & Exam Weight** (Tier A verbatim precision -> Tier B mechanisms -> Tier C Part-headers), pairing Articles with their functional twins (e.g., *Part III Fundamental Rights `Arts. 26–44`* paired immediately with *`Art. 102` Writs*).
3. **Always Study Bangla & English Together (Dual-Coding + `Article 153(3)`):** BPSC Preliminary tests exact *Shadhu Bhasha* phrases (`জনগণের অভিপ্রায়ের পরম অভিব্যক্তি`, `অসমঞ্জস`, `নিবর্তনমূলক আটক`), while Written English essays, translations, and Viva test crisp English constitutional terminology (*Basic Structure, Judicial Review, Certiorari, Charged Expenditure*). Under **`Article 153(3)`**, whenever Bangla and English conflict, **the Bangla text prevails**.
4. **Never Trust an Unmarked Old Guidebook (`Red-Pen Living-Law Rule`):** Between **Oct 2024 and July 2026**, the Appellate Division transformed major parts of the Constitution (`7A, 7B & 44(2)` voided restoring exclusive HCD writ jurisdiction; `58B–58E` Caretaker restored prospectively; `96` Supreme Judicial Council reaffirmed; `116` Secretariat stayed *sub-judice*; `142(1A)` Referendum restored), alongside the **Feb 12, 2026 Referendum (~68.26–68.59% Yes)** on the July National Charter. Always answer using the **3-Layer Protocol** below.
5. **Protect the FSRS-6 Queue (`12-Minute Emergency Floor`):** On exhausting days, switch on **`⚡ 12m Survival Floor (MVD)`** (`10m due FSRS cards + 2m oral recital of 1 Tier-A Article`). Clearing due reviews with `0` new cards prevents review avalanches across all 300 days.

---

## 2. Master Flowchart 1 — The Daily 45-Minute Execution Loop (Days 1–5)

```mermaid
flowchart TD
    START(["Start 45-Min Session\nPhone on DND · Pen & Margin Khata Ready"]) --> CHECK_ENERGY{"Normal Energy Today\nor Emergency Day?"}

    CHECK_ENERGY -- "Low Energy / Crisis Day" --> MVD["⚡ 12-MIN SURVIVAL FLOOR (MVD)\n• Min 00–10: Clear Due FSRS-6 Cards (0 New)\n• Min 10–12: Recite 1 Tier-A Article Aloud (BN+EN)\n✓ Streak Protected · Zero Backlog!"]

    CHECK_ENERGY -- "Normal Day (Days 1–5)" --> B1

    subgraph B1["BLOCK 01 • MIN 00–15 (15 MIN): FSRS-6 ACTIVE RETRIEVAL"]
        B1_START["Open In-App FSRS-6 Stage\n(DR = 0.90 · Max 6 New Unlocked Cards)"] --> B1_CARD["Read Front Prompt (ART / NUM / OFF / LEX / AMD / TRP / CAS)\nRetrieve Answer in Head or Whisper BEFORE Flipping (8–12s)"]
        B1_CARD --> B1_GRADE{"Grade 100% Honestly"}
        B1_GRADE -- "Forgot / Wrong Number" --> G1["1 • AGAIN (1m / 10m)\nLapse +1 (3 Lapses = Leech Flag)"]
        B1_GRADE -- "Slow / Partial Shadhu Slip" --> G2["2 • HARD\nShorter Interval"]
        B1_GRADE -- "Crisp Accurate Recall" --> G3["3 • GOOD\nOptimal 90% Retention Interval"]
        B1_GRADE -- "Instant Effortless Reflex" --> G4["4 • EASY\nLonger Interval (Sibling Buried +1d)"]
    end

    G1 & G2 & G3 & G4 --> B2

    subgraph B2["BLOCK 02 • MIN 15–33 (18 MIN): PARALLEL BILINGUAL DECODE"]
        B2_BRIEF["Min 15–17 (2m): Read 3-Line Beginner Plain Summary\n+ Check Red-Pen Living-Law Banner (2024–2026 Status)"]
        B2_READ["Min 17–25 (8m): Clause-by-Clause Split Reading\nLeft: বাংলা (act-957) + Tap Shadhu Underlines\nRight: English (act-367) + Check Art. 153(3) Alerts"]
        B2_FOLD["Min 25–30 (5m): TWO-COLUMN FOLD RECALL\n1. Hide English -> Translate Core Rule from বাংলা\n2. Hide বাংলা -> Recall Shadhu Term & Clause from EN"]
        B2_KHATA["Min 30–33 (3m): Handwrite 1-Line Summary in Khata\nClick '✓ Complete Unit & Unlock 6 FSRS-6 Cards'"]
        B2_BRIEF --> B2_READ --> B2_FOLD --> B2_KHATA
    end

    B2_KHATA --> B3

    subgraph B3["BLOCK 03 • MIN 33–45 (12 MIN): ELABORATION, TRAPS & MICRO-DRILL"]
        B3_WHY["Min 33–36 (3m): Elaborative 'Why?'\nWrite 1 sentence: Why did the framers write this safeguard?"]
        B3_TRAP["Min 36–39 (3m): Minimal-Pair Trap Check\nContrast today's Article against its look-alike twin"]
        B3_DRILL{"Campaign Month?"}
        B3_DRILL -- "Months 1–3" --> B3_MCQ["Min 39–45 (6m): 5 Interleaved MCQs\nStrict -0.50 Penalty · Practice Strategic Skip!"]
        B3_DRILL -- "Months 4–10" --> B3_WRIT["Min 39–45 (6m): 3-Part Written Micro-Outline\n1. Article + Bilingual Term\n2. Mechanism + Case/Amendment\n3. 2024–2027 Living-Law Critique"]
        B3_WHY --> B3_TRAP --> B3_DRILL
    end

    B3_MCQ & B3_WRIT --> DONE(["45 Minutes Complete ✓\nAuto-Saved to Neon Postgres 18"])
```

---

## 3. Master Flowchart 2 — The Weekly `5 + 1 + 1` Anti-Forgetting Cadence

Why `5 + 1 + 1` beats studying new Articles 7 days a week: adding new cards 7 days/week creates unreviewed interference clusters (e.g., mixing up *President*, *Speaker*, *Chief Justice*, and *CAG* oaths/ages). Stopping new intake on **Days 6 & 7** locks the week's 5 units (~30 new cards) into permanent relational schemas.

```mermaid
flowchart LR
    D15["DAYS 1–5 (Sun–Thu)\n45m Regular Decoding\n• 15m FSRS (+6 New/day)\n• 18m Split Bilingual Decode\n• 12m Trap & MCQ/Outline\n(5 Units = ~30 Cards Unlocked)"]
    --> D6["DAY 6 (Friday)\n45m Synthesis & Written\n• 15m FSRS (0 NEW CARDS)\n• 10m Blank-Sheet Matrix Rebuild\n• 20m Closed-Book 3-Part Written\nParagraph + /10 Rubric Check"]
    --> D7["DAY 7 (Saturday)\n45m Audit & Leech Surgery\n• 15m FSRS (0 NEW CARDS)\n• 15m 3-Lapse Leech Repair\n(Side-by-Side Confusion Table)\n• 15m Timed 15-MCQ (-0.50) Test"]
    --> NEXT["Next Week\nZero Debt · ~92%+ Recall"]
```

### Minute-by-Minute Breakdown of Day 6 & Day 7

| Day | Minute Slice | Exact Activity | Output Artifact |
| :--- | :--- | :--- | :--- |
| **Day 6 (Synthesis)** | `Min 00–15` | Clear due FSRS-6 queue (`0` new cards introduced). | Clean review slate |
| | `Min 15–25` | **Blank-Sheet Matrix Rebuild:** Toggle `Quiz Blank-Cell Mode` on 1 Comparison Matrix (Oaths, Ages, Writs, Removals, Finance) or sketch this week's Part tree on blank paper from memory. | Visual schema lock |
| | `Min 25–45` | **Timed 20m Closed-Book Written Answer:** Write 1 structured `150–200 word` 3-Part constitutional short-note by hand (alternating Bangla BD Affairs & English Essay register), then score `/10` with the 3-box rubric. | 1 Written log saved |
| **Day 7 (Leech & Audit)** | `Min 00–15` | Clear due FSRS-6 queue (`0` new cards introduced). | Clean review slate |
| | `Min 15–30` | **3-Lapse Leech Surgery:** Open every card flagged `needsLeechRepair` (`3+` lapses). Compare it side-by-side against the twin Article you confused it with, write a 1-line contrast cue (`personalMemoryCue`), and clear the leech flag without suspending the card. | Zero lingering leeches |
| | `Min 30–45` | **Timed 15-MCQ (`-0.50`) Weekly Mini-Test:** 15 mixed MCQs in 9 minutes (`<36s/item`), leave `<50%` confidence items blank, review missed traps in remaining 6 minutes. | Net `/15` score logged |

---

## 4. Master Flowchart 3 — Native FSRS-6 Card Lifecycle & 3-Lapse Leech Loop

```mermaid
stateDiagram-v2
    [*] --> LockedSeed: ~830 Atomic Cards Seeded\n(ART · NUM · OFF · LEX · AMD · TRP · CAS)
    LockedSeed --> NewUnlocked: User Completes Block 02\n18m Parallel Bilingual Decode
    NewUnlocked --> Learning: Enters Block 01 Queue\n(Max 6 New/Day on Days 1–5 · 1 per Article/Day)
    Learning --> Learning: Again (1m) / Hard (5.5m)
    Learning --> Review: Good (Step 2 -> 1d+) / Easy (4d+)\nSiblings with same articleKey Buried +1d
    Review --> Review: Hard / Good / Easy\nFSRS-6 Power-Law R(t,S) at DR = 0.90\nLoad-Balanced within Anki Fuzz Bounds
    Review --> Relearning: Again (10m Step · Lapse +1)
    Relearning --> Review: Good / Easy (Post-Lapse S capped by s_short)
    Relearning --> LeechFlagged: Lapses >= 3\n(needsLeechRepair = true · NOT Suspended!)
    LeechFlagged --> Review: Day 7 Leech Surgery\n(Contrast Twin + Rewrite Cue)
    Review --> SupersededHist: 2027 Amendment / Final AD Ruling\n1-Click Tag HIST-PRE-2027 + Suspend\nSpawns Linked 2027-UPDATE Card
```

---

## 5. Master Flowchart 4 — The 10-Month (300-Day) 4-Phase Campaign Roadmap

```mermaid
flowchart LR
    P1["PHASE 1 • MONTHS 1–2\n(Days 1–60 · Units 001–040)\nPhilosophical Core & Rights\n• Genesis, Preamble, Part I (1–7)\n• Art 152–153 + Part II (8–25)\n• Part III Rights (26–47A) + Art 102 Writs\n• Deck: ~250 Cards\nGate: >=80% on 40-MCQ Test"]
    --> P2["PHASE 2 • MONTHS 3–5\n(Days 61–150 · Units 041–105)\nMachinery of the State\n• Part IV Exec + Restored 58B–58E\n• Part V Parliament, Art 70, Money Bill\n• Part VI Judiciary, Art 96 SJC, Art 116\n• Start 3-Part Written Outlines\n• Deck: ~640 Cards\nGate: >=82% on 50-MCQ + 3 Short-Notes"]
    --> P3["PHASE 3 • MONTHS 6–8\n(Days 151–240 · Units 106–150)\nInstitutions, Amendments & Synthesis\n• M6–7: Parts VII–XI (EC, CAG, PSC,\n  Emergency, Art 142(1A), Schedules 1–7,\n  17 Amendments, Landmark Cases)\n• M8: 0 New Cards · 12 Written Essays\n• Deck Cap Reached: ~830 Cards\nGate: >=85% on 60-MCQ + 4 Timed Answers"]
    --> P4["PHASE 4 • MONTHS 9–10\n(Days 241–300 · Peak & Taper)\nLiving Updates, Speed & Agargaon Peak\n• M9: <=30 2027 Update Cards + Speed\n  (<20s/MCQ, -0.50 EV Mastery)\n• M10: 0 New Cards · FSRS Reviews\n  Drop to ~10–12m/day · Viva Defense\nGate: >=88–90% Net Score · Zero Burnout"]
```

---

## 6. Master Flowchart 5 — The Two-Stage 45-Minute Clock Pivot (`Build Mode` M1–6 vs. `Production Mode` M7–10)

Why most 45-minute plans fail in Written exams: a real **20-mark BCS Bangladesh Affairs (`005`) question allows `23 minutes` of writing** (`230 net minutes ÷ 10 sets`) plus `10–14 minutes` of rubric critique (`~35 minutes` total). In Months 1–6, Parallel Decoding takes 18 minutes—so full 23-minute essays only happen on **Day 6**. Once all 150 units are decoded (end of Month 6/7) and new card intake stops, **FSRS-6 daily reviews naturally drop to `4–8 minutes/day`**, freeing `37–40 minutes` inside the exact same 45-minute daily slot for exam-paced **5-Part `IRAC-BD` Essays**, **B↔E Statutory Translations**, and **Bilingual Viva Defense**!

```mermaid
flowchart TD
    SESSION(["Daily 45-Minute Slot"]) --> STAGE{"Which Campaign Stage\n(or Override)?"}

    STAGE -- "Months 1–6 (Units 001–150)\nBUILD MODE" --> BM["BUILD MODE (45m)\n• Min 00–15: FSRS-6 Queue (+6 New/Day on D1–5)\n• Min 15–33: Split Bilingual Decode + Fold Recall\n• Min 33–45: Why? + Trap Check + 5 MCQs (-0.50)\n(Day 6 = 23m Timed IRAC-BD Answer: Odd Wk BN / Even Wk EN)"]

    STAGE -- "Months 7–10 (All Units Decoded)\nPRODUCTION MODE" --> PM["PRODUCTION MODE (45m · 0 New Regular Cards)\n• Min 00–07: Fast FSRS-6 Maintenance (~94% Recall)\n• Min 07–30 (23m): Full 20-Mark IRAC-BD Essay\n  (or 24m 4×5m Short Notes / B<->E Clause Translation / Viva)\n• Min 30–45 (15m): 20-Point (5×4) Rubric Audit + Table Upgrade"]

    STAGE -- "4 Weeks Before Prelim Circular\nPRELIM SPRINT OVERRIDE" --> PS["🎯 PRELIM SPRINT OVERRIDE (45m)\n• Min 00–06: Keep Daily FSRS-6 Streak Unbroken!\n• Min 06–45 (39m): Timed -0.50 Analytical MCQs &\n  Blank-Cell Matrix Traps (Resume Essays Day After Prelim!)"]
```

---

## 7. Exam-Hall `-0.50` Negative-Marking, 5-Part `IRAC-BD` Written Blueprint & 3-Layer Living-Law Protocol

### 7.1 Preliminary `-0.50` Expected-Value Decision Tree
Every wrong bubble in 53rd BCS Preliminary costs `1.50` marks relative to a correct answer (`+1.00` lost + `-0.50` deducted):
- **0 options eliminated** (`25%` chance): Expected Value = `0.25(+1) + 0.75(-0.5) = -0.125` -> **STRICTLY LEAVE BLANK!**
- **1 option eliminated** (`33.3%` chance): Expected Value = `0.333(+1) + 0.667(-0.5) = 0.00` -> **LEAVE BLANK (High variance, zero gain)!**
- **2 options eliminated** (`50/50` Minimal-Pair): Expected Value = `0.50(+1) + 0.50(-0.5) = +0.25` -> **CALCULATED ATTEMPT!**
- **Direct FSRS Recall**: `< 15 seconds` -> **LOCK & MOVE ON!**

### 7.2 The 5-Part `IRAC-BD` Written Scriptcraft Method (`23m / 11.5m / 6m` Clock + `20-Point` Rubric)
1. **I — Issue & Thesis (`10%` · 2–3 lines):** Address every sub-part of the prompt immediately with zero generic historical filler.
2. **R — Constitutional Rule in Blue Ink (`20%`):** Cite `4–6` exact Article numbers + accurate Bangla/English legal terms + governing doctrine (*Basic Structure, Reasonable Classification, Separation of Powers*).
3. **A — Jurisprudential Application & 60s Visual (`40%`):** Cite `1–2` holdings from the **18-Case Matrix** (`de jure` design vs `de facto` reality) and draw **one clean 60-second `2-column comparison table` or `3-box diagram`**.
4. **C1 — Institutional Obstacles & Sourced Data (`20%`):** Cite real bottlenecks with parenthetical sources (e.g., *46.39–48.55 lakh pending court cases in 2026; Art. 70 floor-crossing; Art. 116 dual-control; local govt fiscal centralization*).
5. **C2 — Non-Partisan Reform Conclusion (`10%` · 3–4 lines):** Balanced civil-service synthesis anchored in constitutionalism.

### 7.3 Written & Viva 3-Layer Living-Law Answering Formula
Whenever a BCS Written or Viva question touches a reformed/contested provision (`Caretaker Government`, `Basic Structure / Art. 7B`, `Referendum / Art. 142`, `Judge Removal / Art. 96`, `Subordinate Courts / Art. 116`, or `July Charter / 18th Amendment`), always structure your answer in **3 crisp layers**:
1. **Layer 1 (Textual / 1972 Baseline):** Cite the exact Article & clause number + original 1972 framing + subsequent statutory amendment (e.g., 13th, 15th, or 16th Amendment).
2. **Layer 2 (Operative 2024–2026 Supreme Court Law):** State the binding legal status cleanly (e.g., *20 Oct 2024 SJC restoration under Art. 96 covering SC Judges, CEC, CAG, PSC, ACC, NHRC*; *20 Nov 2025 prospective Caretaker revival of Chapter IIA*; *Apr 2026 Act No. 47 repeal of SC Secretariat Ordinance + 9 June 2026 AD stay on Art. 116 pending 12 Jan 2027 appeal — keeping pre-2025 Art. 116 operative right now*; *9 July 2026 AD invalidation of Arts. 7A/7B/44(2) (restoring exclusive HCD writ jurisdiction) and full restoration of Art. 142(1A) Referendum*).
3. **Layer 3 (Reform Horizon — Objective & Non-Partisan):** Note the `12 Feb 2026` Referendum mandate (`~68.59% Yes`) on the July National Charter while distinguishing **binding enacted law today** from **pending January 2027 18th Amendment proposals**—demonstrating mature Grade-9 administrative neutrality.
