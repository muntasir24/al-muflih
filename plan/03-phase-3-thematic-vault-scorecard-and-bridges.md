# 03 • Phase 3: 10-Tab Thematic GK Vault, Vocab Bridge & Monthly Zero-AI Scorecard

## Goal
Ensure that what you read in **January (Month 1)** is still searchable, organized by BCS syllabus theme, and actively retained in **October (Month 10)** — while objectively measuring unaided exam readiness without AI illusions.

---

## 1. Tab 02 • 10-Tab Thematic Khata Digital Index (`ThematicGkVaultTab.tsx`)

Replaces chaotic chronological date-wise notes with a fast, filterable **10-Tab Thematic Ledger**:

- **10 Thematic Folder Pills (with item counts & recall %):**
  - `All (N)` plus Tabs `01 Banking & Macro` through `10 Quotes, Articles & Collocations`.
- **Instant Search & Filters:**
  - Search across stats (`33.8% NPL`, `Tk 15 crore`, `LDC Nov 24, 2029`), acts (`Bank Resolution Act 2026`), constitutional articles (`Article 70`, `Article 142`), or `"Why?"` causal lines.
  - Filter by: `All` | `Due / Low Stability (<14d)` | `Mature (21d+)` | `Leech (4+ lapses)`.
- **Card Anatomy & Inline Editing:**
  - Thematic Tab badge + Date & Newspaper Citation (`TBS, p. 4 · 2026-12-27`)
  - Fact Bullet + highlighted **`WHY / SO WHAT:`** causal line (protecting analytical Written depth!)
  - FSRS-6 live metrics (`Stability`, `Retrievability %`, `Lapses`) + inline Edit / Move Tab / Delete controls.
- **1-Click Export / Print Sheet:**
  - Export any Thematic Tab (or all 10 tabs) as clean JSON backup or GK `revlogs.csv`.

---

## 2. Tab 03 • Monthly Zero-AI Scorecard & 10-Month Trajectory (`NewspaperStatsAndAuditTab.tsx`)

Directly implements the **Monthly 90-Minute Zero-AI Audit** from Pages 24–25 of `Scientific 53rd BCS Study Plan.docx` (protecting against Bastani et al.'s AI overconfidence illusion):

### 2.1 Cumulative 300-Day Output Meters (4 Top Cards)
1. **Editorials & Op-Eds Mastered:** `X / 257` deep-read pairs + current average `Reading WPM`.
2. **Bilingual Collocations & Translations:** `X / 1,285` collocations mined + rolling average `Translation Score (/25)`.
3. **Handwritten Essays & Summaries:** `X / 257` timed handwritten drafts + `X / 43` Friday Zero-AI mocks + rolling `Writing Score (/10)`.
4. **10-Tab GK FSRS-6 Bank:** `X` total cited GK cards, `Avg Predicted Recall %`, and 14-day due workload bar chart.

### 2.2 Monthly 90-Min Zero-AI Benchmark Table & Logger
Displays your actual monthly unaided test results side-by-side against the research targets:

| Benchmark (Phone Off, Pen & Paper Only) | Month 0 Baseline | Month 3 Target | Month 6 Target | Month 10 Target |
| :--- | :--- | :--- | :--- | :--- |
| **1. Unseen Daily Star Reading Speed (70%+ gist)** | `60–80 wpm` | `105–120 wpm` | `135–155 wpm` | `165–190+ wpm` |
| **2. Handwritten Error Density (Errors / 100w)** | `14–20+ / 100w` | `<= 9 / 100w` | `<= 5 / 100w` | `<= 2–3 / 100w` |
| **3. Timed Freehand Essay Output (55 min)** | `< 300w` | `450w structured` | `750w analytical` | `900–1,000w` |
| **4. 60-Sec Unseen Spoken Briefing (Recorded)** | `Stalls / Bangla` | `Full 60s, 5–6 slips` | `60s + 1 stat, 2–3 slips` | `Poised Viva, <2 slips` |
| **5. Delayed GK Recall (30–60d FSRS-6 Cards)** | `< 30%` | `>= 65%` | `>= 75%` | `>= 80–85%` |

Includes a simple inline form to log each month's (`YYYY-MM`) 90-minute Zero-AI self-test in 30 seconds.

---

## 3. Synergy Bridges Across Al-Muflih

1. **Module 02 -> Module 01 Vocab Vault Bridge:**
   - Clicking **`+ Send to Vocab`** on any mined collocation in Block 2 opens/posts directly to `/api/bcs/vocab/notes` (as an Active Tier A note using today's editorial sentence + Bangla meaning), running your existing `detectSynonymInterference()` guard and returning the linked `vocabNoteId` badge (`✓ In Vocab FSRS-6`).
2. **53rd BCS Hub (`src/app/bcs/page.tsx`) Promotion:**
   - Upgrades `MODULE 02 • English Newspaper, Writing, Translation & GK` from `"READY FOR STRATEGY"` placeholder to a full **`MODULE 02 • ACTIVE (3 HOURS / DAY • 4×45M + GEMINI NEON)`** featured card right alongside Module 01, showing live `Blocks Done (X/4)`, `Due GK Cards`, `10-Tab Facts`, and `Latest WPM / Writing Score`.
3. **Overview Dashboard (`src/app/dashboard/page.tsx`):**
   - Adds a crisp one-line Newspaper status indicator inside the `02 • 53RD BCS STUDY` mission card (`Newspaper 4×45m: X/4 blocks · Y due GK cards`) with a direct button to `/bcs/newspaper`.
