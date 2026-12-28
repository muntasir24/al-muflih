# 02 • Phase 2: The Ultra-Simple Daily `4 × 45m` Newspaper Cockpit (`/bcs/newspaper`)

## Goal
Design Tab 01 (**`01 • Daily 3h Cockpit`**) so a low-baseline aspirant can sit down every morning with their physical 10-Tab Khata, a pen, their phone, and Gemini 4 Neon — and run all four 45-minute blocks smoothly with **zero decision fatigue**, **zero PDF uploads to Al-Muflih**, and **zero long-form keyboard typing**.

> **Golden UX Rule — Zero Mandatory Forms:** Every block works in two effortless ways:
> 1. **10-Second Minimal Mode:** Just use the built-in timers, click **Copy Prompt** for Gemini Neon / Gemini Live, write in your physical Khata, and tick the 4 block checkboxes (`Block 1–4 Done`) + optional `/25` & `/10` scores.
> 2. **1-Paste Smart Mode (Optional):** Paste Gemini Neon's `/bcs-news-triage` reply once at the top to auto-fill today's #1 English + #1 Bangla titles, 5 collocations, and tomorrow's FSRS-6 GK flashcards in 1 click. Never block one step behind another!

---

## 1. Top Control Strip & 3 Intelligent Day Modes

At the top of `/bcs/newspaper` (`src/components/bcs/newspaper/NewspaperWorkspace.tsx`):
- **Campaign & Phase Badge:** e.g. `DAY 14 / 300 • PHASE 1: MECHANICS DETOX (180 MIN)`
- **4-Block Progress Pills (matching `/bcs/vocab` visual language):**
  1. `01 Input & Triage (45m)` — Shows WPM or `2/2 Read`
  2. `02 Collocations & Translation (45m)` — Shows `5 Cols · /25 Score`
  3. `03 Brain-First Writing & Khata (45m)` — Shows `/10 Score · GK Saved`
  4. `04 GK Recall & Gemini Live (45m)` — Shows `Due GK · 3/2/1 + Viva`
- **One-Click Day Mode Toggles:**
  - **Weekday `4 × 45m` (Default Sat–Thu):** Standard 3-hour Four Strands loop.
  - **Friday Consolidation & Zero-AI Simulation (Auto-selected on Fridays):** Hides PDF upload and switches to the 4 Friday blocks (`60m Timed Zero-AI Handwritten Test`, `45m 10-Tab Khata & Error Audit`, `45m Spaced GK Catch-Up`, `30m 15-min English Viva Mock`).
  - **`20m Zero-Day Survival` Toggle (Sick / Exam / Travel Days):** Collapses Blocks 1–3 and shows ONLY `10m Due FSRS-6 GK Flashcards` + `10m 3/2/1 Gemini Live Speaking` so your habit chain and spacing intervals never break!

---

## 2. Block-by-Block User Experience (Weekday `4 × 45m`)

### Block 1 • Meaning-Focused Input (`Minutes 0–45`)
1. **Step 1A (`0–10m`) — 1-Paste Gemini Neon Triage:**
   - Button: **`Copy /bcs-news-triage Prompt`** (for `gemini.google.com` with Gemini 4 Neon + attached `পত্রিকা_সমাচার.pdf`).
   - Collapsible **`1-Paste Neon Triage Importer`**: Paste Gemini Neon's response -> preview card pops up showing:
     - **#1 English Anchor Editorial** (Title, Paper, Page, Estimated Words, Theme Tab)
     - **#1 Bangla Policy Op-Ed** (Title, Paper, Page, Theme Tab)
     - **Duplicates Merged & Noise Skipped** badge (e.g., *"Merged 3 IPO articles, skipped 4 PR/sports pieces — saved ~4.5 hrs"*)
     - **Cited GK Facts Checklist** (pre-checked top 5, user can check/uncheck any of the 12 bullets before clicking **`Import Today's Mission`**)
   - *Manual 5-Second Fallback:* Simple 2-line input (`English Editorial Title` + `Bangla Op-Ed Title`) if reading a physical newspaper without a PDF.
2. **Step 1B (`10–35m`) — 3-Pass Pen-in-Hand English Reading:**
   - **Optional Pass-1 WPM Stopwatch:** Enter estimated word count (auto-filled by Neon import, e.g., `860w`), click **`Start Pass 1 (No Dictionary)`** -> click **`Stop`** when finished -> automatically computes and logs today's **`Reading WPM`** (tracking your climb from `70 wpm -> 170+ wpm`!).
   - Clean 3-checkbox strip:
     - `[ ] Pass 1 (5m): Read straight through without dictionary; underline thesis & counterargument`
     - `[ ] Pass 2 (12m): Paragraph read; max 8–10 lookups & at most 2–3 Guided Learning concept checks`
     - `[ ] Pass 3 (8m): Underline 5 natural collocations & 2 complex mentor sentences`
3. **Step 1C (`35–45m`) — Complementary Bangla Op-Ed Read:**
   - `[ ] Read #1 Bangla Op-Ed (10m) — note domestic stats & formal Bangla equivalents`

---

### Block 2 • Language-Focused Learning (`Minutes 45–90`)
1. **Step 2A (`45–55m`) — 5 Bilingual Collocations & 2 Mentor Sentences:**
   - Compact 5-row grid pre-filled from Neon Triage (or editable inline): `English Collocation Chunk` <-> `Natural Bangla Meaning`.
   - Each row has a **`+ Send to Vocab FSRS-6`** button: in 1 click, pushes that word/chunk into Module 01 (`bcs_vocab_notes`) so you don't enter words twice!
   - 2 Mentor Sentence skeleton lines (e.g., *"Although [Clause A], [Clause B], thereby [V-ing]..."*).
2. **Step 2B (`55–65m`) — 3 Handwritten Sentence-Combining Drills:**
   - **`Copy /bcs-sentence-builder Prompt`** (pre-loaded with today's collocations/facts) + `[ ] Merged 3 simple news pairs into complex academic sentences by hand`.
3. **Step 2C (`65–90m`) — Contrastive `B <-> E` Translation (65 Written Marks):**
   - **15-Minute Brain-First Timer** (`Start 15m Pen-First Translation`) — reminds user: *4–5 Bangla lines -> English + 3–4 English lines -> Bangla on paper first*.
   - **`Copy /bcs-translator-mentor Prompt`** (2-Pass Hint-First protocol: upload handwriting photo to Thread B in Gemini Neon).
   - Quick log fields: `Score (/25)` + `1-line L1 Trap Caught` (e.g., *"Dropped 'the' before central bank; literal SOV clause order"*).

---

### Block 3 • Meaning-Focused Output & 10-Tab Khata (`Minutes 90–135`)
1. **Weekly 2-Error Focus Lock Banner:**
   - Prominent yellow/ink strip showing **This Week's 2 Target Error Types** (e.g., `WEEK FOCUS: [1] Tense Shifts  [2] Subject-Verb Agreement (-s / am-is-are)`), changeable via dropdown. Automatically injected into the `/bcs-writing-coach` prompt!
2. **Step 3A (`90–95m`) — 4-Line Paper Blueprint Checklist:**
   - Compact inline reminder: `(1) Stance/Thesis` · `(2) 2 Data Points (1 stat from today)` · `(3) Counterargument + Rebuttal` · `(4) Policy Recommendation` -> `[ ] Outline written on paper`.
3. **Step 3B (`95–115m`) — 20-Minute Phone-Down Handwritten Draft:**
   - Displays **Today's Phase-Scaled Task** automatically (e.g., Phase 1: *"100-word Summary + 120–150w Analytical Paragraph using 3 of today's collocations"*).
   - Big crisp **20:00 Countdown Timer** (`PUT PHONE FACE DOWN & WRITE`).
4. **Step 3C (`115–125m`) — 2-Pass `/bcs-writing-coach` Critique:**
   - **`Copy /bcs-writing-coach Prompt`** (auto-includes today's topic, phase task, and this week's 2 locked error categories!).
   - Quick log fields: `Score (/10)` + `Est. Words Written`.
5. **Step 3D (`125–135m`) — 10-Tab Thematic Khata & `"Why?"` Causal Saver:**
   - Shows the 3–5 GK bullets imported in Block 1 (or a fast `+ Add GK Fact` row with Thematic Tab `1–10` selector, Fact bullet, and **`"Why / So What?"` causal input**).
   - Reminds user to paraphrase into their physical 10-Tab Binder, while saving the digital card into **tomorrow's FSRS-6 GK queue**!

---

### Block 4 • Fluency & Spaced Retrieval (`Minutes 135–180`)
1. **Step 4A (`135–145m`) — Embedded FSRS-6 Spaced GK Flashcard Stage (Prior Days Only!):**
   - Clean inline flashcard card (reusing the keyboard shortcuts `Space` to reveal + `1 / 2 / 3 / 4` honest grading & `Undo` from `FsrsFlashcardStage.tsx`).
   - Shows Thematic Tab badge, Source Citation, Active-Recall Question -> reveals Fact + `"Why?"` Causal Explanation.
   - Displays badge: `Today's new GK cards (+X) are safely buried until tomorrow (Zero Day-0 massed quizzing)`.
   - Prompt above Reveal: *"Speak every missed answer aloud in 1 full English sentence."*
2. **Step 4B (`145–155m`) — 10-Min 5-Pass English Audio Shadowing:**
   - `10:00` timer + **5-Pass Tracker pills** (`Pass 1: Rhythm Mumble` -> `Pass 2–3: Full Voice Match` -> `Pass 4–5: Crisp Stress`) + quick links to BBC 6 Min / VOA / YouGlish + optional `Listen (en-GB TTS)` if user pastes a 100-word anchor excerpt.
3. **Step 4C (`155–170m`) — `3/2/1` (or `4/3/2` in Month 5+) + `2m +AE` Gemini Live Drill:**
   - Interactive stage timer (`Round 1: 3:00` -> `+AE Feedback Pause: 2:00` -> `Round 2: 2:00` -> `Round 3: 1:00`; auto-switches to `4:00 / 2:00 / 3:00 / 2:00` on Campaign Day 121+!).
4. **Step 4D (`170–180m`) — 10-Min BPSC Viva Cross-Examination:**
   - **`Copy Gemini Live Voice & Viva Script`** (pre-filled with today's English Anchor Editorial topic!).
   - Single input to record `Top 3 Recurring Spoken Slips` from Gemini Live's end-of-call summary + `[ ] 3 Viva Q&As Completed`.
