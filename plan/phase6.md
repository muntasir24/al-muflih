# Plan • Phase 6: BCS Scientific Vocabulary Engine (Part B — `Day 7+` Written Output Lab, Editorial Harvester & Weekly Audit)

> **Session Prompt:** `"Read plan/phase6.md and implement Phase 6 end-to-end. Verify with typecheck, lint, and build."`
> **Prerequisite:** Requires **Phase 5** (`plan/phase5.md` — `/vocab` FSRS core tables, Single/Bulk Auto-Managed Queue & workspace).
> **Target Focus:** **BCS Written (200m English: Essay, Editorial Letter, Summary & 50m Translation) + 100m BCS Viva Fluency** · Powers the **20-Minute Block 2** of your **Dedicated 1-Hour (`60-Min/Day`) Plan** · `$0/month`.

---

## 1. Scientific Foundation: Crossing the "Memorize vs. Use" Gap
Grounded directly in `Scientific Vocabulary Retention for BCS.docx`:
- **The 16% Passive-to-Active Trap (Laufer 1998, 2005):** At the 5,000-word academic frequency band where BCS Written vocabulary sits, EFL learners can actively produce in essays **only 16%** of the words they passively recognize on Prelims MCQs unless they deliberately train composition-level output.
- **The Two-Stage Output Rule (Barcroft 2004/2006 vs. Swain 1995 & Yanagisawa/Webb 2021):**
  - **Days 1–6 (`stability < 7 days`):** Forcing original sentence invention *hurts* spelling and form learning (`Barcroft`). Phase 5 locks form using Contextual Cloze blanks (`Folse 2006`).
  - **Day 7+ (`stability >= 7 days`):** Once spelling and core meaning stabilize, weaving `5–7` stabilized words + collocations into a **120–150 word BCS paragraph or Bangla-to-English translation** delivers the highest retention boost in the 42-study meta-analysis (**`+23.3%`**, `Yanagisawa & Webb 2021`).
- **Textual Input Enhancement & Reading-While-Listening for Collocations (Vu et al. 2021) & Nation's Four Strands (`25% × 4`):**
  - Extracting & underlining natural verb–noun and adj–noun collocations (*"mitigate adverse impacts"*, *"bridge the fiscal deficit"*) from *Daily Star* / *Prothom Alo English* editorials + **1-tap Reading-While-Listening (`🔊 Listen to Passage` via Web Speech API)**—and automatically piping unfamiliar words into Phase 5's **Priority-1 Auto-Managed Drip Queue**—completes all 4 strands of Paul Nation's framework (*Language-Focused Learning, Meaning-Focused Input, Meaning-Focused Output, and Fluency Development*) inside your **60-minute daily budget**!

---

## 2. How Your Dedicated 20-Minute "Block 2" Works Across the Week (Inside `32m + 20m + 8m = 60 Min/Day`)
With a full **1-hour daily budget** (`~32m` FSRS Cloze + `20m` Block 2 + `8m` Pre-Sleep Pass), you never feel rushed:
- **4 Days/Week (Sun / Tue / Wed / Sat — `20 min`):**
  - `15 min` **Stage-2 Productive Written Output Lab (`Day 7+` stabilized words only)** — write one `120–150 word` BCS Written paragraph or `Bangla → English` translation deploying `5–7` mature words (or run a `4/3/2` BCS Viva speaking round).
  - `5 min` Quick Single/Bulk word drop if you encountered new words in *BCS Preli Digest* today (auto-queued!).
- **2 Days/Week (Mon / Thu — `20 min`):**
  - ***Daily Star* / Editorial Collocation Harvester & Bulk Digest Feed** — read 1 editorial (`12 min`), highlight `6–10` collocation chunks, and 1-click push unfamiliar words directly into your **Auto-Managed Drip Queue** (`sourcePriority = 1`, synonyms auto-spaced across future days!).
- **Friday (`20 min`):**
  - `5 min` **FSRS True-Retention & Auto-Governor Audit** + `15 min` **`30-Q` Timed BCS `-0.50` Vocab/Idiom/Preposition/Spelling Mock** (from Phase 5).

---

## 3. Database Schema Extensions (`src/db/schema.ts`)
Add 2 lightweight text tables (`user_id` indexed, `ON DELETE CASCADE`, `0 bytes` media storage) + 2 columns on `vocab_cards`:

1. **On `vocab_cards`:**
   - `productiveUsesCount: integer("productive_uses_count").notNull().default(0)` (at `2+` uses, marks the word as an **`✓ Active BCS Written Weapon`**!).
   - `lastProducedDate: text("last_produced_date")` (`YYYY-MM-DD`).
2. **`vocab_output_drills` (Stage-2 BCS Written Paragraph & Translation Log):**
   - `id` (uuid PK), `userId` (indexed FK)
   - `drillDate`: text (`YYYY-MM-DD`, indexed `(userId, drillDate)`)
   - `drillType`: text (`"bcs_paragraph" | "bn_to_en_translation" | "viva_432"`)
   - `themeTitle`: text (e.g. `"Inflation & Fiscal Discipline in Bangladesh"`)
   - `promptBnOrEn`: text (BCS Written topical prompt or Bangla passage for translation)
   - `targetCardIds`: jsonb `string[]` (5–7 stabilized `vocab_cards.id` with `stability >= 7`)
   - `usedCardIds`: jsonb `string[]` (auto-detected target words/inflections used in user's response)
   - `userResponseText`: text
   - `wordCount`: integer
   - `aiFeedbackJson`: jsonb nullable (`{ collocationScore: number; corrections: Array<{ original: string; improved: string; reason: string }>; modelBcsRewrite: string }`)
   - `createdAt`: timestamp with timezone
3. **`vocab_editorial_clips` (Daily Star / BCS Passage Collocation Harvester):**
   - `id` (uuid PK), `userId` (indexed FK)
   - `clipDate`: text (`YYYY-MM-DD`)
   - `sourceLabel`: text (default `"The Daily Star Editorial"`)
   - `title`: text
   - `excerptText`: text (up to `4000` chars)
   - `extractedCollocationsJson`: jsonb `Array<{ chunk: string; meaningBn: string; bcsTopic: string }>`
   - `queuedCardCount`: integer (default `0`)
   - `createdAt`: timestamp with timezone

Run `npm run db:push` (100% additive).

---

## 4. Server & Gemini Free-Tier Helpers (`src/lib/vocab/output-lab.ts` — NEW)

### A. `Day 7+` Stabilized Word Picker (`pickStabilizedOutputBatch`)
- Queries `vocab_cards` where `userId = owner.userId` AND **`stability >= 7`** (strictly enforcing Barcroft's rule—never touches `New` or `Day 1–6` words!).
- Prioritizes your own uploaded words (`sourcePriority = 1`) and words with the lowest `productiveUsesCount`, grouped by `themeCluster` so all 5–7 words fit naturally into a single coherent BCS Written topic.
- Week-1 Grace State: If `0` words have reached `stability >= 7` yet, shows an encouraging countdown (*"Stage-2 Output unlocks automatically once your first batch hits 7-day stability (~3–4 days). Protecting spelling form first!"*).

### B. Live Inflection-Aware Word & Collocation Detector (Client + Server, `0 API`)
- Pure TypeScript stem/inflection matcher (`exacerbate` matches `exacerbated`, `exacerbates`, `exacerbating`, `exacerbation`; `abide by` matches `abided by`, `abiding by`) so target chips light up emerald in real time as you write!

### C. Optional Free Gemini Helpers (`GEMINI_API_KEY_FREE`)
1. **`POST /api/vocab/output-coach`:**
   - `generate_prompt`: Given 5–7 stabilized words + theme, generates either a **BCS Written 150-word Essay/Editorial Prompt** OR a **3-sentence Bangla Passage for Bangla-to-English Translation** naturally eliciting those words (with `0-API` offline template fallback!).
   - `evaluate_writing`: Audits your paragraph/translation for **collocation naturalness**, **appropriate prepositions**, and **BCS Written academic register**, returning surgical fixes + a clean model rewrite.
2. **`POST /api/vocab/harvest-editorial`:**
   - Paste a *Daily Star* / *Prothom Alo English* editorial (`150–400 words`) → highlights `6–10` academic **verb–noun / adj–noun collocations** inline AND extracts unfamiliar words ready to 1-click push into Phase 5's **Priority-1 Auto-Managed Drip Queue** (`sourceType = "editorial"`, auto-deduped & synonym-spaced!).

---

## 5. UI Additions Inside `/vocab` (`VocabWorkspace.tsx`)

### A. Tab 4 — `Stage-2 Output Lab (Day 7+)` (`ProductiveOutputTab.tsx` — NEW)
- **3 Sub-Modes (20-Min Block):**
  1. **`✍ 120–150 Word BCS Paragraph`**: `5–7` stabilized words + collocations + thematic BCS prompt + live word counter & emerald auto-check chips.
  2. **`🇧🇩→🇬🇧 BCS Translation Drill`**: 2–3 sentence Bangla passage → English translation box → 1-click self-check or Free AI Editorial Coach.
  3. **`🎙 4/3/2 BCS Viva Fluency Timer`**: `4:00 → 3:00 → 2:00` countdown displaying 1 BCS Viva topic + `5` stabilized words to speak aloud smoothly.
- Saving a drill increments `productiveUsesCount` and awards `+20` Study Rating points!

### B. Tab 5 — `Editorial Harvester & Friday Audit` (`EditorialAndAuditTab.tsx` — NEW)
- **Left — *Daily Star* Editorial Harvester (+ Reading-While-Listening):** Paste passage → view **underlined verb–noun / adj–noun collocations** (*Vu et al. 2021* textual input enhancement) + **1-tap `🔊 Read-While-Listening` audio playback** + **1-Click Send Unfamiliar Words to Auto-Drip Queue** (plus `0-API` cursor-select manual phrase highlight!).
- **Right — Friday 5-Minute FSRS Health & 60-Min Budget Audit:**
  - **True Retention Meter** (`85% – 92%` green band over 7d & 30d).
  - **60-Min Daily Budget Breakdown** (`Avg FSRS Card Min` + `Output/Intake Min` + `Pre-Sleep Min` + **Upload Buffer Runway**, e.g. *"180 uploaded words buffered → 9 days of auto-drip ready"*).
  - **Passive → Active Conversion Funnel:** `Total Learned` → `Mature (7d+)` → `Active Written Weapons (2+ Paragraphs/Translations)`.

---

## 6. Files to Create / Modify
- **Create:**
  - `src/lib/vocab/output-lab.ts`
  - `src/app/api/vocab/output-drills/route.ts`
  - `src/app/api/vocab/output-coach/route.ts`
  - `src/app/api/vocab/harvest-editorial/route.ts`
  - `src/components/vocab/ProductiveOutputTab.tsx`
  - `src/components/vocab/EditorialAndAuditTab.tsx`
- **Modify:**
  - `src/db/schema.ts` (`productiveUsesCount`, `lastProducedDate` on `vocabCards`; `vocabOutputDrills`; `vocabEditorialClips`)
  - `src/lib/vocab/types.ts` & `src/lib/vocab/server.ts`
  - `src/components/vocab/VocabWorkspace.tsx`
  - `src/lib/syllabus/server.ts` & `src/lib/syllabus/scoring.ts`

---

## 7. Verification Gate
```powershell
npm run db:push
npm run typecheck
npm run lint
npm run build
```
- Smoke test:
  1. Confirm `Stage-2 Output Lab` strictly pulls `stability >= 7` words (prioritizing your uploaded words first).
  2. Write a 120-word BCS paragraph deploying 4 target words — confirm live inflection detection lights chips emerald, increments `productiveUsesCount`, and logs Study Rating points.
  3. Paste a *Daily Star* editorial in `Editorial Harvester` and send 6 words to queue — confirm they enter Phase 5's Priority-1 Auto-Managed Drip Queue with duplicates skipped and synonyms spaced apart.
