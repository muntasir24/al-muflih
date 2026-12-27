# Phase 2 — Scientific BCS Pedagogy & Note Khata Pipeline

## Goal
Embed every cognitive science & Second-Language Acquisition (SLA) rule from `Strategy/Scientific BCS Vocabulary Mastery Plan.docx` directly into the backend logic (`src/lib/bcs/pedagogy.ts` and `src/lib/bcs/khata-parser.ts`) so you don't just get a generic flashcard app—you get an active scientific coach tailored for the **53rd BCS**.

---

## 1. The 300-Day, 5-Phase Auto-Pacing Calendar (`Jan 1, 2027` → `Day 300`)

Given `campaignStartDate = "2027-01-01"` and the user's logical date (`Asia/Dhaka`, 4:00 AM cutoff):
- **Pre-Campaign (`Before Jan 1, 2027` — Step 0 Setup Window):**
  - Displays **Step 0 Readiness Banner**: Take the free 15-minute NGSLT Baseline Diagnostic, practice uploading sample *Note Khata* words, and review the Simple Rulebook before Day 1 begins on Jan 1! (Any words added early work immediately.)
- **Live Phase Calculator (`Day 1` to `Day 300`):**

| Phase | Days | Focus Syllabus | Daily Word Target | Daily Card Cap | 60-Min Strand Split (LFL / MFI / MFO / FD) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Phase 1: Core Foundation** | Days `1–90` (M1–M3) | NGSL gaps (2,809 lemmas) + top 150 collocations & phrasal verbs | **8 words** (`4 Active` + `4 Receptive`) | **12 cards** | `15m` / `16m` / `15m` / `14m` |
| **Phase 2: Academic, Roots & Idioms** | Days `91–180` (M4–M6) | Coxhead AWL (570) + NAWL + *Word Power Made Easy* roots + 200 BCS idioms | **8 words** (`4 Active` + `4 Receptive`) | **12 cards** | `19m` / `15m` / `14m` / `12m` |
| **Phase 3: BCS High-Yield Exam Lexis** | Days `181–240` (M7–M8) | 10th–50th BCS PYQs (synonyms, spellings, prepositions) + *Daily Star* / *TBS* editorials + top 250 GRE overlaps | **9 words** (`3 Active` + `6 Receptive`) | **12 cards** | `21m` / `14m` / `14m` / `11m` |
| **Phase 4: Taper & Consolidation** | Days `241–270` (M9) | Leech repair + recurring L1 writing errors + BCS Written usage & 100-word summary drills | **4 words** (`2 Active` + `2 Receptive`) | **6 cards** | `17m` / `13m` / `16m` / `14m` |
| **Phase 5: Zero New Cards & Exam Peak** | Days `271–300` (M10) | **0 new words** — pure FSRS maintenance + timed Preli MCQs, Written essays/translations & Mock Viva | **0 words** | **0 new cards** | `11m` / `12m` / `20m` / `17m` |

---

## 2. Dual-Card vs. Single-Card Auto-Generation

Whenever you save a word from your *Note Khata*:

### Tier A — Active Productive Word (`tier = "active"`, generates **2 cards**)
Used for core NGSL, AWL/NAWL, and *Daily Star* editorial verbs/nouns/adjectives you want to **write in 200-mark BCS Written** and **speak in 100-mark Viva**:
1. **Card 1 (`active_cloze` — Cloze Production + Audio):**
   - **Front:** Context sentence with target blanked (`Strict audits help [ ... ] losses.`) + Bangla core clue (`[প্রশমিত করা]`) + part of speech (`v.`).
   - **Back:** Full highlighted sentence + Web Speech pronunciation + YouGlish link + Word Family grid (`mitigate / mitigation`) + 2 natural collocations (`mitigate risks`, `mitigate the impact of`) + Bangladesh Dual-Coding Mental Scene + Khata Note + *(if Stability $S \ge 14\text{d}$)* Anchor Synonym/Antonym.
2. **Card 2 (`active_collocation` — L1→L2 Collocation Recall):**
   - **Front:** Bangla meaning + English partner word (`ঝুঁকি কমানো → ______ risks`).
   - **Back:** Full collocation chunk (`mitigate risks`) + audio + context sentence + grammar/preposition note.

### Tier B — Receptive & Exam-Recognition Item (`tier = "receptive"`, generates **1 card**)
Used for 10th–50th BCS PYQ words (`crepuscular`, `dilettante`), idioms (`smell a rat`, `stem the tide`), spelling traps (`reminiscence`, `Gazette`), and appropriate prepositions (`comply with`):
- **Mode 1 (`context`):** Front shows target word/idiom inside a short sentence → Back reveals crisp Bangla + English meaning, root cue, and Khata note.
- **Mode 2 (`spelling_type` — Type-in-the-Answer):** Front shows Bangla meaning + English definition + blanked sentence → You **type the exact spelling** → Back shows character-by-character green/red diff (`reminiscence` vs `remeniscence`).
- **Mode 3 (`preposition_cloze`):** Front shows verb/adjective with preposition blanked (`All cadres must comply [ prep? ] service rules.`) → Back highlights `comply WITH` + L1 warning.

---

## 3. Fast Khata Entry & Smart Bulk Paste Parser (`src/lib/bcs/khata-parser.ts`)

Designed for speed so transferring your physical *Note Khata* takes **under 3–4 minutes**:

1. **Quick Khata Form (Single Word):**
   - Only **3 required fields**: `Word / Phrase`, `Bangla Meaning`, and `Context Sentence` (if you don't type `{{c1::...}}`, the app automatically blanks the headword / inflected stem in the sentence!).
   - Optional fast power-fields: `Tier (Active 2-Card vs Receptive 1-Card)`, `Collocations (comma-separated)`, `Word Family (N / V / Adj / Adv)`, `BD Mental Scene / Khata Note`, `[U] Uncountable`, `Spelling Trap Type-in`, and `#Tag` pills.
   - **1-Click Reference Bar** right next to the headword input: opens `Cambridge EN→BN`, `OZDIC Collocations`, or `YouGlish` for the typed word in one click!
2. **Smart Bulk Paste (8–9 Khata Words at Once):**
   - Paste plain lines from any notepad or type directly using `|` (or Tab):
     ```text
     # Format: Word | Bangla | active/mcq/spell/prep | Collocation | Sentence | Khata Note / Family
     mitigate | প্রশমিত করা | active | mitigate risks, mitigate distress | Strict audits help mitigate loan losses in state banks. | N: mitigation; Scene: Dhaka drainage pumps
     reminiscence | স্মৃতিচারণ | spell | fond reminiscence | His speech was full of childhood reminiscence. | Watch double-free spelling: re-mi-nis-cence (47th BCS)
     comply with | মেনে চলা | prep | comply with rules | Every officer must comply with the code of conduct. | Never say 'comply to'
     smell a rat | সন্দেহ করা | mcq | — | The auditors began to smell a rat when ledgers vanished. | 47th BCS Idiom
     ```
   - Live interactive preview table lets you inspect/tweak any row, checks for duplicates and synonym interference, and imports all 8–9 words into Neon PostgreSQL in one batch transaction.

---

## 4. Built-In Cognitive Science Guardrails

1. **Synonym-List Interference Guard (Tinkham / Waring / Nakata & Suzuki):**
   - When adding a batch or single word, checks:
     - Does another word added **today** (or currently unstable with $S < 14$ days) share the exact same Bangla core gloss or cross-reference this word as a synonym?
     - If yes, displays a non-blocking **Yellow Interference Warning**: *"Memory Interference Alert: Learning synonyms together causes 5× more confusion. Keep only ONE today and save its synonym for 2+ weeks later!"*
   - On card backs, `anchorSynonym` stays gently locked (`Unlocks at 14d stability`) until the card's FSRS-6 Stability reaches `S >= 14.0` days.
2. **Automatic Sibling Burying:**
   - When you review `Card 1 (active_cloze)` of a Tier A word today, `Card 2 (active_collocation)` of that same `noteId` gets `buriedUntilStudyDay = todayStudyDay + 1` (and vice versa), preventing artificial same-day priming.
3. **Anki-Parity Study Queue Gathering & Backlog Recovery Protocol:**
   - **Normal Daily Mode:**
     1. Due intraday `Learning` / `Relearning` cards (`dueAt <= now`, plus 20-min learn-ahead fallback when queue empties),
     2. Due `Review` cards (`dueStudyDay <= todayStudyDay`, not buried today) sorted by **Ascending Retrievability $R$** (cards closest to forgetting rescued first),
     3. Today's `New` cards up to remaining daily Phase cap (`max(0, phaseDailyCardCap - todayNewCardsLearned)`), interleaved across tags and respecting sibling burying (only Card 1 introduced on Day 1; Card 2 naturally enters tomorrow!).
   - **Backlog Recovery Protocol (for Eid / Illness / 3–7 Day Breaks):**
     - Automatically suggested when overdue due cards exceed `140`:
     - Sets **New Cards/Day = 0**, **Max Due Reviews/Day = 110** (~16.5 minutes), and flips sorting to **Descending Retrievability $R$** (freshest/easiest cards first to rebuild momentum, clearing a 7-day 435-card backlog in ~4–6 days with ~93.3% Day-300 recall preserved!).
4. **Leech Surgery Trigger (4+ Lapses):**
   - Unlike default Anki which waits until 8 lapses and passively tags, our BCS engine flags `needsLeechSurgery = true` as soon as `lapses >= 4` so you immediately repair the mental scene, collocation, and sentence instead of wasting months failing a vague card.
