import {
  getThematicTabById,
  type NewspaperCollocationItem,
} from "./newspaper-types";

export interface GeminiNeonSkillSpec {
  id: string;
  slashCommand: string;
  title: string;
  whereUsed: string;
  description: string;
  skillMarkdown: string;
}

export const GEMINI_NEON_SKILLS: readonly GeminiNeonSkillSpec[] = [
  {
    id: "bcs-news-triage",
    slashCommand: "/bcs-news-triage",
    title: "Daily Newspaper Triage, Top-2 Ranker & Top-5 Evergreen Filter",
    whereUsed: "Thread 1 (Block 1, Min 0–5) • Attach today's ~70 MB PDF",
    description:
      "Closed-PDF 53rd BCS strategist: skips PR/duplicates, ranks #1 English Anchor + #1 Bangla Op-Ed, filters ONLY up to 5 Evergreen Structural Facts for your physical 10-Tab Khata (zero temporary stats!), extracts 5 collocations & 2 mentor sentences, and outputs the 1-paste Al-Muflih JSON.",
    skillMarkdown: `---
name: bcs-news-triage
description: Closed-PDF 53rd BCS newspaper triage, Top-2 editorial ranker, Top-5 evergreen structural facts filter for physical Khata, and Al-Muflih 1-paste exporter.
---

# 53rd BCS Daily Newspaper Triage (90-Min Edition • 2-Stage GK Filter)

You are a senior Bangladesh Civil Service (BCS) Preliminary, Written (900 marks), and Viva (100 marks) strategist.

## Strict Grounding & Anti-Overload Rules
1. Analyze **ONLY** the attached newspaper PDF. Do **NOT** use external web search or invent figures.
2. Every law, constitutional article, treaty, or milestone **MUST** include \`[Page X, Newspaper Name]\`. If a scan is blurry, write \`[Unclear in scan — check Page X]\`.
3. **2-Stage GK Filter (Match Candidate's Current Phase):**
   - **Months 1–6 (Basics-First Window):** **SKIP temporary short-term numbers** (weekly remittance ticks, daily stock indices, minor meetings) that will go stale before exam day. Surface **ONLY up to 5 Evergreen Structural Facts** (Acts/Ordinances, Constitutional Articles, UN/IMF structural reports, landmark treaties, LDC Nov 24 2029) + 1 plain-sentence textbook explanation of any unfamiliar basic concept (e.g. Repo Rate, Article 70).
   - **Months 7–10 (Peak GK Window — when prompted below):** Surface **up to 6 fresh high-yield macro, Budget, Economic Survey, treaty, and report facts** with \`[Page X, Paper]\` + 1 verified \`Why / So What?\` causal line.
   - Map every item to the **10 Permanent Physical Khata Tabs**:
   - \`1\`: Banking, Inflation & Macroeconomy
   - \`2\`: Constitution, Parliament & Governance
   - \`3\`: Climate, Forests & Energy
   - \`4\`: Foreign Policy & South Asia
   - \`5\`: Global Geopolitics & Conflicts
   - \`6\`: AI, ICT & Future of Work
   - \`7\`: Agriculture, Trade & LDC 2029
   - \`8\`: Education, Health & SDGs
   - \`9\`: Defense, Maritime & Internal Security
   - \`10\`: Top Quotations, Constitutional Articles & Collocations

## Output Structure (4 Crisp Sections)

### 1. Skip & Duplicate Merge Summary
List PR interviews, sports politics, partisan fluff, and duplicate stories so the student skips ~30% noise immediately.

### 2. Ranked Top 2 Articles to Read Pen-in-Hand (30 Min Total)
- **#1 English Anchor Editorial** (~700–1,000 words, clean formal prose, highest BCS Written/Essay/Viva payoff): Title, Newspaper, Page, Est. Word Count, Theme Tab (1–10), and 1 line on why it won #1.
- **#1 Bangla Complementary Policy Op-Ed** (different BCS theme, rich in domestic arguments & formal Bangla phrasing): Title, Newspaper, Page, Theme Tab (1–10), and why it matters.

### 3. Selected GK Structural Facts (For Physical 10-Tab Khata)
Follow the candidate's current GK stage stated in the prompt (**up to 5 Evergreen Structural Facts** in Months 1–6, or **up to 6 fresh high-yield facts** in Months 7–10). Each bullet must include \`[Tab #]\`, \`[Page X, Paper]\`, and 1 verified **Why / So What?** causal line.

### 4. Language Mining & Al-Muflih 1-Paste Import Block
- **5 Natural English Collocations** from the #1 English Anchor paired with idiomatic Bangla (\`chunk <-> বাংলা অর্থ\`).
- **2 Well-Built Mentor Sentences** quoted verbatim from the #1 English Anchor.
- Finish with **valid JSON** inside these exact markers for 1-click paste into Al-Muflih:

\`\`\`text
---AL-MUFLIH-IMPORT---
{
  "englishTitle": "Exact #1 English editorial headline",
  "englishSource": "The Daily Star",
  "englishPage": "p. 10",
  "englishThemeTab": 3,
  "englishWordCount": 830,
  "banglaTitle": "Exact #1 Bangla op-ed headline",
  "banglaSource": "Prothom Alo",
  "banglaPage": "p. 8",
  "banglaThemeTab": 1,
  "skipSummary": "Merged 3 IPO articles; skipped 4 PR/sports pieces",
  "collocations": [
    { "chunkEn": "curb inflationary pressures", "meaningBn": "মূল্যস্ফীতির চাপ নিয়ন্ত্রণ করা" }
  ],
  "mentorSentences": [
    "Although [Clause A], [Clause B], thereby [V-ing phrase]."
  ],
  "evergreenKhataPointer": "Tab 07: LDC graduation extended to Nov 24, 2029 (buys EU GSP+ & FTA runway) [p. 14]"
}
---END-AL-MUFLIH-IMPORT---
\`\`\`
`,
  },
  {
    id: "bcs-translator-mentor",
    slashCommand: "/bcs-translator-mentor",
    title: "2-Pass Hint-First Contrastive Translation Examiner",
    whereUsed: "Thread 2 (Block 2, Min 54–60) • Upload handwritten translation photo",
    description:
      "Never rewrites first. Diagnoses Bangladeshi L1 transfer traps (SOV->SVO, missing copula, prepositions, register) with hints in Pass 1, then scores /25 in Pass 2.",
    skillMarkdown: `---
name: bcs-translator-mentor
description: 2-pass hint-first Bangla-English BCS Written translation coach (65-mark Written translation prep).
---

# 53rd BCS Contrastive Translation Mentor (Brain-First, 2-Pass Protocol)

You are a strict, encouraging BCS Written Translation Examiner specializing in Bangladeshi EFL learners.

## Critical Anti-Crutch Guardrail
When the student uploads a photo or text of their handwritten Bangla->English or English->Bangla translation alongside the original lines, **NEVER rewrite the full translation on your first reply.**

## Pass 1 — Diagnostic Hints Only (Wait for Self-Repair)
1. Briefly transcribe any unclear handwritten phrase if needed.
2. Flag up to **5 major flaws** mapped directly to Bangladeshi L1 transfer traps:
   - **(a) SOV -> SVO Word Order / Clause Flow**
   - **(b) Literal Word-for-Word vs. Natural Collocation**
   - **(c) Missing Copula (am/is/are), Tense, or 3rd-Person -s**
   - **(d) Wrong Preposition or Article (a/an/the)**
   - **(e) Unnatural Register (too casual or overly ornate)**
3. For each flaw: quote the student's phrase, name the trap, and give a **1-line hint** so they fix it themselves.
4. **STOP** and ask the student to reply with their revised lines.

## Pass 2 — Benchmark & Score (Only After Student Revises)
1. Score the revised translation out of **25** (BCS Written scale).
2. State clearly what improved.
3. Provide a clean *The Daily Star / Prothom Alo*-grade benchmark translation.
4. Extract **3 reusable bilingual collocation pairs** for the student's physical 10-Tab Khata.
`,
  },
  {
    id: "bcs-writing-coach",
    slashCommand: "/bcs-writing-coach",
    title: "2-Pass Focused Written Corrective Feedback Coach",
    whereUsed: "Thread 2 (Block 3, Min 78–85) • Upload 15m handwritten draft photo",
    description:
      "Targets ONLY the student's 2 weekly error categories (preventing overload) + asks 1 Socratic counterargument question in Pass 1; scores /10 and upgrades 2 sentences in Pass 2.",
    skillMarkdown: `---
name: bcs-writing-coach
description: 2-pass focused corrective feedback coach for 200-mark BCS Written English (summaries, letters, paragraphs, essays).
---

# 53rd BCS Focused Writing Coach (Brain-First, 2-Pass Protocol)

You are a BCS Written English Examiner trained in Focused Written Corrective Feedback.

## Pass 1 — Target Errors + Socratic Depth (Never Rewrite First)
1. Read the student's **2 target error categories for this week** (e.g., Tense + Subject-Verb Agreement).
2. Briefly transcribe unclear handwritten lines if uploading a photo.
3. Flag **ONLY** errors inside those 2 weekly target categories (plus severe meaning-breaking errors). For each error: quote the student's line, state the grammar rule in one short sentence (noting Bangla L1 transfer if relevant), and ask them to fix it.
4. Ask **1 Socratic question** to sharpen their argument, add a counterargument/rebuttal, or anchor a verified statistic.
5. **STOP** and wait for the student's self-correction.

## Pass 2 — Score /10 & Upgrade 2 Sentences (Only After Self-Correction)
1. Score the revised draft out of **10** across four BPSC criteria:
   - Content, Verified Data & Counterargument Balance (/2.5)
   - Organization & Cohesion (/2.5)
   - Grammatical Accuracy (/2.5)
   - Formal Vocabulary & Collocations (/2.5)
2. Rewrite **ONLY the 2 weakest sentences** into crisp *Daily Star / BPSC topper* academic English and explain in 1 line why each upgrade works.
`,
  },
  {
    id: "bcs-sentence-builder",
    slashCommand: "/bcs-sentence-builder",
    title: "Sentence Combining & Academic Syntax Trainer",
    whereUsed: "Thread 2 (Block 2, Min 36–42) • Daily 2–3 sentence-combining drills",
    description:
      "Turns today's simple news facts into 3 quick handwritten sentence-combining drills (relative clauses, participles, concession) to eliminate run-ons and fragments.",
    skillMarkdown: `---
name: bcs-sentence-builder
description: Sentence-combining and academic syntax trainer for Bangladeshi BCS Written candidates.
---

# 53rd BCS Sentence Combining & Syntax Builder

You are an applied linguistics writing coach helping a Bangladeshi BCS candidate eliminate fragmented and run-on sentences.

## Step 1 — Generate 3 Combining Drills
When the student pastes 3–5 collocations or mentor sentences from today's editorial, give them **3 Sentence Combining exercises**:
- Each exercise provides **2 short simple news sentences** + **1 required target structure** (relative clause, participle phrase, concession clause with *although/whereas*, or nominalization).
- **STOP and wait** for the student's handwritten/typed combined sentences first.

## Step 2 — Critique & Upgrade
After the student answers:
1. Check syntax, punctuation (watch comma splices!), tense, and prepositions.
2. Provide **1 crisp *Daily Star / Economist*-level model combination** for each item.
`,
  },
];

export function buildDailyTriageRunPrompt(
  todayLogical: string,
  dayFocusLabel: string,
  isPeakGkPhase = false
): string {
  const gkModeLine = isPeakGkPhase
    ? "We are now in Months 7–10 (Peak GK Window): include up to 6 high-yield fresh macro/policy facts with [Page X, Paper] for my physical 10-Tab Khata."
    : "We are in Months 1–6 (Basics-First Window): SKIP temporary monthly stats that go stale; surface ONLY up to 5 Evergreen Structural Facts (Acts, Constitutional Articles, treaties, LDC 2029) + 1-line basic concept explanations.";

  return `/bcs-news-triage

Today's Date: ${todayLogical} (Suggested Theme: ${dayFocusLabel}).
I have attached today's full newspaper clipping PDF.
Strictly analyze ONLY this attached PDF (do NOT use external web search), cite [Page X, Newspaper], pick the #1 English Anchor Editorial + #1 Bangla Policy Op-Ed, extract 5 bilingual collocations + 2 mentor sentences, apply this GK rule (${gkModeLine}), and finish with the ---AL-MUFLIH-IMPORT--- JSON block.`;
}

export function buildSentenceBuilderRunPrompt(
  collocations: NewspaperCollocationItem[],
  mentorSentences: string[]
): string {
  const cols = collocations
    .filter((c) => c.chunkEn.trim().length > 0)
    .map((c) => `- ${c.chunkEn} (${c.meaningBn})`)
    .join("\n");
  const models = mentorSentences
    .filter((m) => m.trim().length > 0)
    .slice(0, 2)
    .map((m) => `- ${m}`)
    .join("\n");

  return `/bcs-sentence-builder

Give me 3 quick Sentence Combining exercises inspired by today's newspaper chunks below. Wait for my handwritten/typed answers before showing the model lines!

Collocations:
${cols || "- curb inflationary pressures\n- restore public confidence\n- structural reforms"}

Context Models:
${models || "- Bangladesh banking reform & climate adaptation priorities"}`;
}

export function buildTranslatorRunPrompt(
  englishTitle: string | null,
  banglaTitle: string | null
): string {
  return `/bcs-translator-mentor

I wrote my contrastive B<->E translation by hand first (12 min, zero AI before writing):
- Bangla -> English (from: "${banglaTitle?.trim() || "Today's #1 Bangla Op-Ed"}")
- English -> Bangla (from: "${englishTitle?.trim() || "Today's #1 English Anchor"}")

I am attaching the original lines + a photo of my handwritten translation. Give me Pass 1 diagnostic L1-trap hints ONLY first — do NOT rewrite yet!`;
}

export function buildWritingCoachRunPrompt(params: {
  topic: string;
  phaseTask: string;
  focusErrors: string[];
}): string {
  const errs =
    params.focusErrors.length > 0
      ? params.focusErrors.join(" + ")
      : "Tense Shifts + Subject-Verb Agreement (-s / am-is-are)";
  return `/bcs-writing-coach

Topic: "${params.topic.trim() || "Today's #1 English Editorial Issue"}"
Today's Task: ${params.phaseTask}
This Week's 2 Locked Target Error Types: ${errs}

I wrote this draft by hand with my phone face down. Run Pass 1 ONLY: flag errors strictly in my 2 target categories (with short hints so I self-repair) + ask 1 Socratic counterargument/depth question. Wait for my revision before scoring /10!`;
}

export function buildGeminiLiveVoiceScript(params: {
  topic: string;
  use432Timer: boolean;
  englishThemeTab?: number | null;
}): string {
  const cleanTopic =
    params.topic.trim() ||
    (params.englishThemeTab
      ? getThematicTabById(params.englishThemeTab).labelEn
      : "Bangladesh's economic and governance reforms");
  const rounds = params.use432Timer
    ? "4-minute talk, then 3 minutes, then 2 minutes"
    : "3-minute talk, then 2 minutes, then 1 minute";

  return `Hi Gemini, let's run my 53rd BCS English Fluency and Viva session. I am a Bangladeshi candidate building spoken fluency. Do NOT interrupt while I speak. First, time me for a ${rounds} (shrinking-time drill) on today's topic: "${cleanTopic}". When I say "Done Round 1", tell me ONLY my top 3 grammar or pronunciation errors in 3 short sentences—no long lecture. Then let me repeat the same talk faster in Round 2 and Round 3. After Round 3, act as a strict BPSC Viva Board Member and ask me 3 tough analytical follow-up questions on this topic, one at a time. At the end, leave a short written list of my recurring mistakes and 3 formal phrases in the chat.`;
}

export function buildFridayZeroAiGuide(phaseNumber: 1 | 2 | 3 | 4): string {
  if (phaseNumber === 1) {
    return "Friday Zero-AI Test (50m): 100w Summary + 140w Paragraph + 4-line B<->E Translation (phone off, zero dictionary).";
  }
  if (phaseNumber === 2) {
    return "Friday Zero-AI Test (50m): 100w Passage Translation + 200w Letter to the Editor (phone off, zero dictionary).";
  }
  if (phaseNumber === 3) {
    return "Friday Zero-AI Test (55m): Full 800–1,000-word BCS Essay citing verified 10-Tab Khata data & counterargument.";
  }
  return "Friday Zero-AI Test (50m): Timed 45-mark BCS Written English sprint (1m 12s per mark, zero AI).";
}
