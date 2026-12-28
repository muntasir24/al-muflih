# 03 • Phase 3: User-Friendly Daily 25–30m Viva Cockpit & Vaults UI (`/bcs/speaking`)

## Goal
Build an exceptionally **user-friendly, calm, step-by-step guided workspace** at **`/bcs/speaking`** (`src/app/bcs/speaking/page.tsx` + `src/components/bcs/speaking/*`) where **every single section, block, and tab includes crystal-clear instructions (`Simple EN` + `সহজ বাংলা`)**, `"WHERE TO DO THIS"` app badges, and guided examples so an introvert candidate never feels lost or overwhelmed.

---

## 1. Workspace Header, Quick-Start Banner & Survival Modes (`SpeakingWorkspace.tsx`)

- **Top Breadcrumb & Status Badges:**
  - `← 53RD BCS HUB`
  - Emerald badge: `DAY X / 300 • PHASE 1: FLUENCY DE-BLOCKING`
  - Comfort Rung pill: `RUNG 1/5 • PRIVATE VOICE SANCTUARY` (with a 1-line tooltip explaining what Rung 1 means).
  - Title: **`53rd BCS English Speaking & Viva`** (`25–30 Min / Day · Dual-Engine Gemini Live + Neon`).
- **Quick Day-Mode Switches (Top Right):**
  - **`5m Easy Survival (MVD)`** (`BatteryLow` yellow toggle — for exhausting exam/sick days: pauses new drills and shows a simple 2-box checklist: `1. Speak 2m+1m aloud to yourself` + `2. Read 3 saved Officer lines aloud`).
  - **`Fri: Audio Clarity Lab`** (auto-active on Fridays — 90s `.m4a` prosody & mouth-cue check).
  - **`Sat: Rapid-Fire + 60s Stand`** (auto-active on Saturdays — Interleaved review + 60s standing talk).
- **Collapsible "How Today's 28 Minutes Work" Overview Strip (`Show / Hide Step Guides`, ON by default):**
  - 3 reassuring cards in plain EN/বাংলা showing the big picture (`1. Warm Up Mouth Alone (7m)` → `2. Speak on Gemini Live (15m)` → `3. 1-Pass Self-Repair on Gemini Neon (6m)`).
- **4-Block Progress Strip (`grid-cols-2 sm:grid-cols-4`):**
  1. `01 Mouth Warm-Up (3m)` — `X due spoken 3×`
  2. `02 Rhythm Shadow (4m)` — `4–5 passes max`
  3. `03 Live Speaking (15m)` — `3 Hints + 3/2/1 or Viva`
  4. `04 1-Pass Repair (6m)` — `Self-fix + 3× aloud`
- **4 Clean Navigation Tabs:**
  - `01 • Daily 30m Cockpit`
  - `02 • Viva Profile, 15-STAR & Error Vault`
  - `03 • Monthly 2m Test & Comfort Ladder`
  - `04 • Easy Rulebook & Neon Skills`

---

## 2. Tab 01 • `DailySpeakingCockpit.tsx` (Clear Instructions Inside Every Block!)

### Block 0 (`Min 0–3`): Mouth Warm-Up — Spaced Officer Lines & Rescue Phrase
- **App Badge:** `[WHERE: ALONE IN AL-MUFLIH • NO AI NEEDED]`
- **Clear 2-Step Instruction Strip:**
  - *Step 1:* Try fixing or reading each due Officer Upgrade below **aloud 3 times** in a calm, steady voice, then tap `✓ Spoke 3× Aloud`.
  - *Step 2:* Read today's **1 Officer Rescue Phrase** aloud twice so it sits ready on your tongue during Live speaking.
- **Friendly Empty State (Day 1):** *"No past spoken slips due today yet! Just read today's Officer Rescue Phrase below aloud twice and tick Warm-Up Done."*

### Block 1 (`Min 3–7`): Rhythm & Stress Shadowing (`4–5 Passes Max`)
- **App Badge:** `[WHERE: BBC / NOTEBOOKLM AUDIO + AL-MUFLIH TIMER]`
- **Clear 3-Step Instruction Strip:**
  - *Step 1:* Open a `45–60s` clip (BBC 6 Min, Daily Star, or a Gemini Notebook Audio Overview of your BCS notes) and listen once to understand the meaning.
  - *Step 2:* Press **`Start 4m`** and speak aloud **0.5 seconds behind the speaker** — copy their **word stress and pauses** (do NOT try to fake a foreign accent!).
  - *Step 3:* Tap `Pass 1 → Pass 4/5` and **stop at 5 passes** (research shows accuracy peaks at 4–5 reps).

### Block 2 (`Min 7–22`): 3-Word Hints + Uninterrupted Voice Practice
- **App Badge:** Phases 1–2 `[WHERE: PHONE GEMINI APP → TAP LIVE WAVE ICON]` · Phases 3–4 `[WHERE: DESKTOP CHROME → AISTUDIO.GOOGLE.COM/LIVE + WEBCAM]`
- **Clear 4-Step Instruction Strip:**
  - *Step 1 (Pick Topic):* Use today's auto-selected BCS syllabus topic (or click **`Pull Today's Newspaper Editorial`** in 1 click).
  - *Step 2 (2m Calm Buffer):* Type at most **3 short noun hints** (2–4 words each, never full sentences!), then click **`Hide Hints & Speak`**.
  - *Step 3 (Start Voice AI):* Put on earphones, open Gemini Live, and **read the 20-Second Setup Box below aloud** (or paste the 3-Member Board Instruction in AI Studio).
  - *Step 4 (Speak Nonstop):* Run the **`3/2/1` Timer** (`3m → 2m → 1m`) or **`12m Viva Q&A Timer`**. **Never stop mid-sentence** to fix grammar—if your mind blanks, glance at the **5 Officer Rescue Phrases** box right below!

### Block 3 (`Min 22–28`): 1-Pass Self-Repair Audit & `3× Aloud` Motor Lock
- **App Badge:** `[WHERE: GEMINI.GOOGLE.COM (NEON PRO) → PASTE BACK HERE]`
- **Clear 4-Step Instruction Strip:**
  - *Step 1:* Tap **End** in Gemini Live so your transcript saves in the chat.
  - *Step 2:* Click **`Copy /bcs-neon-auditor (1-Pass)`** and send it to **Gemini 4 Neon Pro** in that transcript chat.
  - *Step 3 (1-Pass Self-Repair!):* In Neon's single reply, **read the Top 3 Quoted Slips + Hints first** and try fixing them aloud yourself for 15 seconds *before* scrolling down to Neon's Officer Upgrades!
  - *Step 4:* **Say each Officer Upgrade aloud 3 times**, paste Neon's reply into **`1-Paste Neon Audit`** below, and tick **`✓ Spoke Upgrades 3× Aloud`**!
- **Interactive Self-Repair Preview Cards:** Even after importing into Block 3 (and in Tab 02), each slip lets you toggle `Hide / Reveal Officer Upgrade` so you always practice active self-repair before reading the answer!

### Clear Instructions for Special Modes Inside Tab 01
- **Friday (`Day 6 Audio Clarity & Mouth-Cue Lab — 25m`):** Numbered `Step 1 (Record 90s weekXX.m4a on phone)` → `Step 2 (Open +New Chat in Gemini Neon, attach .m4a & paste /bcs-viva-audio-coach)` → `Step 3 (Practice the 3 physical lip/tongue/stress drills for 10m)`.
- **Saturday (`Day 7 Rapid-Fire & 60s Standing Speech — 25m`):** Numbered `Step 1 (5m due +3d/+7d/+21d errors aloud)` → `Step 2 (10m mixed Rapid-Fire Viva in Live)` → `Step 3 (Stand up physically & speak 60s nonstop on your Honors subject)`.
- **Busy/Sick Day (`5m Easy Survival Mode`):** Plain 2-step reassuring card so you finish in 5 minutes with zero guilt.

---

## 3. Tab 02 • `VivaIdentityAndErrorVaultTab.tsx` (Editable Profile + Guided Cards)

1. **Top Section — My Editable Viva Profile Bar (Auto-Personalizes All Prompts!):**
   - Plain 1-line instruction: *"Fill in your 4 details once below — Al-Muflih automatically weaves them into your Viva Board, Standing Speech, and STAR prompts!"*
   - 4 clean inputs + `Save Profile` button:
     - `Honors / Masters Subject` (e.g., *Economics / CSE / English*)
     - `Home District` (e.g., *Cumilla / Rajshahi*)
     - `1st Cadre Choice` (e.g., *BCS Administration*)
     - `2nd Cadre Choice` (e.g., *BCS Police / Foreign Affairs / Taxation*)
2. **Sub-View A — My 4 Viva Identity Cards & 15 STAR Competency Stories:**
   - Clear instruction banner explaining **why we write 4 short bullets instead of full paragraphs** (*"Memorized paragraphs break if an examiner interrupts; 4 short bullets let you speak naturally every time!"*).
   - Every unfilled card displays a **realistic grey BCS example** + a 1-click **`Copy /bcs-star-architect Helper Prompt`** button so Gemini Neon helps you turn a simple university project, tutoring experience, or mistake into 4 humble BPSC bullets.
   - Built-in **`60s Practice Aloud`** mini-timer on each card tracking `Practiced X×`.
3. **Sub-View B — Spaced Spoken Error & Rescue Phrase Vault (`+1d → +3d → +7d → +21d → +60d`):**
   - Clear explanation of how spaced oral intervals work + **Self-Repair Mode toggle** (lets you test yourself from `My Slip + Hint` before clicking `Reveal Officer Upgrade`).

---

## 4. Tab 03 • `MonthlyBenchmarkAndSitTab.tsx` (Self-Explanatory Metrics & Comfort Ladder)

1. **4 Outcome Meters** with plain sub-labels explaining what each number targets by Month 10.
2. **Monthly 2-Minute Unseen Audio Self-Test (1st of Month):**
   - Step-by-step `Step 1 (Record 2:00 unseen answer)` → `Step 2 (Upload .m4a to Gemini Neon with our 1-click Verbatim Word & Clause Counter Prompt)` → `Step 3 (Enter Total Words — Al-Muflih calculates your WPM automatically!)`.
   - Side-by-side target table (`Month 0` → `Month 3` → `Month 6` → `Month 10 Viva Ready`).
3. **5-Rung Introvert Comfort Ladder & Months 6–10 Friendly Human Mock Tracker:**
   - Clear explanation of *when* and *how* to do each rung so you never jump ahead prematurely and never skip the final human transfer step.
