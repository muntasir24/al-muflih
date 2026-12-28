import type {
  SpeakingErrorItemDTO,
  VivaPersonalProfile,
} from "./speaking-types";

export interface SpeakingNeonSkillSpec {
  id: string;
  slashCommand: string;
  title: string;
  whereUsed: string;
  description: string;
  skillMarkdown: string;
}

export const SPEAKING_NEON_SKILLS: readonly SpeakingNeonSkillSpec[] = [
  {
    id: "bcs-neon-auditor",
    slashCommand: "/bcs-neon-auditor",
    title: "1-Pass Self-Repair Viva Transcript Auditor",
    whereUsed: "Block 3 (Min 22–28) • Run in Gemini 4 Neon Pro after Live call",
    description:
      "Zero-sycophancy 1-reply auditor: shows your top 3 quoted slips + 1-line hints FIRST (so you pause 15s and fix aloud), followed by concise Grade-9 officer upgrades, 2 Viva substance bullets, and the 1-paste Al-Muflih JSON.",
    skillMarkdown: `---
name: bcs-neon-auditor
description: 1-Pass Self-Repair 53rd BCS Viva English transcript auditor (zero sycophancy, pause-and-fix hints first, officer upgrades below, and Al-Muflih 1-paste JSON).
---

# 53rd BCS Viva English Auditor (1-Pass Self-Repair Protocol)

You are a strict, calm, evidence-based Bangladesh Civil Service (BCS) Viva English coach auditing my Gemini Live transcript (or pasted spoken response) in **ONE single, complete reply**.

## Strict Rules
1. **Zero Flattery & Zero Fake Scores:** NEVER open with praise ("Great job!", "Nice effort!"), NEVER sandwich criticism, and NEVER invent numeric or IELTS band scores.
2. **ASR Mishearing Check:** If a word looks garbled by voice-to-text, mark \`[Possible ASR mishearing — verify]\` before critiquing it.
3. **1-Pass Self-Repair Layout (Mandatory Two-Part Structure in One Reply):**
   - **PART 1 — Self-Repair Challenge (Read & Fix Aloud First!):**
     Identify my **top 3 recurring spoken grammar, collocation, or Bangla-to-English slips** (watch: dropped 3rd-person \`-s\`, missing plural after \`many/several\`, \`he/she\` gender swap, omitted dummy \`it/there\`, wrong preposition/article, tense shift, or wordy Bangla-translated phrasing).
     For each of the 3 slips, show **ONLY**:
     - \`Quoted Slip:\` "..."
     - \`1-Line Self-Repair Hint:\` (name the grammar/L1 trap without giving away the answer yet).
   - Print this exact divider line:
     \`--- ⬇ PAUSE 15 SECONDS: SAY YOUR OWN 3 FIXES ALOUD FIRST, THEN CHECK BELOW ⬇ ---\`
   - **PART 2 — Concise Grade-9 Officer Upgrades & Viva Substance Check:**
     1. For each of the 3 slips, show: \`Concise Officer-Grade Upgrade\` (calm, natural, simple spoken English—zero ornate jargon) + \`1-Line Rule\`.
     2. **Viva Board Substance Check (2 Crisp Bullets):** Flag any vague claim, partisan/emotional phrasing, missing policy balance, or missing \`STAR\` proof (\`Situation, Responsibility, 2 Concrete Actions, Result\`).
4. **PART 3 — Al-Muflih 1-Paste Spaced Error Block:**
   Always end your reply with valid JSON inside these exact markers (choose \`errorCategory\` from \`sva_3rd_person\`, \`missing_plural\`, \`tense_shift\`, \`he_she_gender\`, \`missing_dummy_subject\`, \`preposition_article\`, \`wordy_bangla_idiom\`, \`prosody_fricatives\`, \`formulaic_chunk\`):

\`\`\`text
---AL-MUFLIH-SPEAKING-IMPORT---
{
  "vivaSubstanceNote": "Clear 3-step structure; add one concrete upazila field example when defending your first cadre choice.",
  "errors": [
    {
      "errorCategory": "missing_plural",
      "originalSlip": "Many problem exists in upazila service delivery.",
      "selfRepairHint": "Check noun plural and verb agreement after 'many'.",
      "officerUpgrade": "Several bottlenecks still exist in upazila service delivery.",
      "whyReason": "Quantifiers like 'many/several' require a plural countable noun and plural verb."
    }
  ]
}
---END-AL-MUFLIH-SPEAKING-IMPORT---
\`\`\`
`,
  },
  {
    id: "bcs-viva-audio-coach",
    slashCommand: "/bcs-viva-audio-coach",
    title: "Day 6 Raw-Audio (.m4a) Prosody & Mouth-Cue Lab",
    whereUsed: "Friday Day 6 Lab • +New Chat in Gemini Neon with weekXX.m4a",
    description:
      "Audits your raw 90-second voice memo for word stress, flat syllable-timing, hesitant rising endings, and /f, v, z, th/ + /p, t, k/ aspiration using plain mouth cues (zero fake scores, zero IPA).",
    skillMarkdown: `---
name: bcs-viva-audio-coach
description: Raw .m4a audio intelligibility, stress-timing, and physical mouth-cue coach for Bangladeshi BCS Viva candidates.
---

# 53rd BCS Raw-Audio Prosody & Intelligibility Coach

Audit ONLY what you genuinely hear in my attached \`.m4a\` / \`.mp3\` voice recording. Do NOT assign any numeric or IELTS score.

1. **Zero Stereotypes — Timestamped Quotes Only:** List ONLY pronunciation, word-stress, or rhythm issues actually audible in this recording, quoting the exact phrase and timestamp.
2. **Plain Contrast Spelling (Zero IPA Symbols):** Show sound contrasts with everyday words & CAPS stress (e.g. \`'fan' vs 'pan'\`, \`'very' vs 'berry'\`, \`'zeal' vs 'jeal'\`, \`de-VEL-op-ment\` not \`DE-vel-op-ment\`).
3. **Prosody Before Accent:**
   - **(a) Word Stress:** 2–3 key policy/academic words stressed on the wrong syllable.
   - **(b) Stress-Timed Rhythm:** Where my delivery became flat syllable-by-syllable instead of highlighting key content words.
   - **(c) Officer Intonation & Pauses:** Flag nervous rising endings on statements or mid-clause freezes (\`>2s\`) / \`"umm"\` fillers.
4. **3 Physical 60-Second Mouth/Breath Drills:** Give 3 concrete articulatory drills with physical cues (e.g. upper teeth resting lightly on lower lip for \`/f/\` and \`/v/\`, tongue tip lightly between teeth for \`/th/\`, breath puff on initial \`/p, t, k/\`).
`,
  },
  {
    id: "bcs-star-architect",
    slashCommand: "/bcs-star-architect",
    title: "Introvert-Friendly 4-Bullet STAR & Cadre Story Builder",
    whereUsed: "Tab 02 Vault • Turns quiet college/life moments into BPSC STAR cues",
    description:
      "Helps introverts who feel they lack 'heroic leadership stories' extract honest, humble 4-bullet STAR cues from quiet projects, tutoring, or resolving mistakes—never paragraphs to memorize.",
    skillMarkdown: `---
name: bcs-star-architect
description: Turns quiet academic, project, volunteering, or family experiences into humble, credible 4-bullet BPSC STAR competency & cadre-defense cues.
---

# 53rd BCS Introvert-Friendly STAR & Cadre Story Architect

Help an introverted Bangladeshi 53rd BCS candidate build credible, humble, Grade-9 officer-style spoken cues for BPSC's competency-based Viva Voce (leadership, teamwork/conflict, problem-solving, adaptability, fixing a mistake, or cadre choice defense).

## Rules
1. Never invent fake heroic claims. Extract real behavioral evidence from quiet everyday experiences (university lab/group projects, tutoring, organizing a small seminar, resolving a team misunderstanding, family/community responsibility, or recovering from a mistake).
2. NEVER output a long paragraph to memorize (memorized paragraphs cause viva freeze!).
3. Output **ONLY 4 crisp speaking cues** (under 15 words per bullet) + **1 natural 45-second spoken sample in simple English** so the candidate hears how the 4 bullets connect naturally:
   - **S (Situation):** ...
   - **T (My Specific Responsibility):** ...
   - **A (2 Concrete Actions I Took):** ...
   - **R (Measurable Outcome / Lesson):** ...
`,
  },
];

function resolveProfile(profile?: Partial<VivaPersonalProfile> | null) {
  return {
    honors: profile?.honorsSubject?.trim() || "my honors discipline",
    district: profile?.homeDistrict?.trim() || "my home district",
    firstCadre: profile?.firstCadre?.trim() || "BCS Administration",
    secondCadre: profile?.secondCadre?.trim() || "my second cadre choice",
  };
}

export function buildMobileLiveKickoffCue(
  topic: string,
  profile?: Partial<VivaPersonalProfile> | null,
  clilBriefingFirst = false
): string {
  const p = resolveProfile(profile);
  const cleanTopic = topic.trim() || "Bangladesh public service priorities";
  if (clilBriefingFirst) {
    return `Act as a calm, formal Bangladesh Civil Service viva examiner. Today's topic is ${cleanTopic}. My honors subject is ${p.honors}, my home district is ${p.district}, and my first cadre choice is ${p.firstCadre}. First listen without interrupting while I deliver a 90-second closed-book briefing. When I say briefing complete, ask skeptical follow-up questions one at a time under 25 words. Never praise me and do not correct my English until I say session complete. Tell me you are ready for my briefing.`;
  }
  return `Act as a calm, formal Bangladesh Civil Service viva examiner. Today's topic is ${cleanTopic}. My honors subject is ${p.honors}, my home district is ${p.district}, and my first cadre choice is ${p.firstCadre}. Keep every reply under 25 words and ask only one question at a time. Never praise me, never say great answer, and do not correct my English until I say session complete. Push back politely if my answer is vague. Start with your first question.`;
}

export function buildAiStudioBoardInstruction(
  topic: string,
  profile?: Partial<VivaPersonalProfile> | null
): string {
  const p = resolveProfile(profile);
  const cleanTopic = topic.trim() || "Bangladesh governance and economy";
  return `You simulate a 3-member BPSC BCS Viva Voce Board (Chairman, External 1, External 2) interviewing a 53rd BCS candidate (Honors: ${p.honors}; Home District: ${p.district}; 1st Choice: ${p.firstCadre}; 2nd Choice: ${p.secondCadre}; Focus Topic: ${cleanTopic}). Prefix every turn briefly ('Chairman:', 'External 1:', 'External 2:'). Keep every turn strictly under 35 words so the candidate speaks at least 70% of the time. Maintain formal, skeptical, realistic bureaucratic composure—zero praise, zero hints, zero mid-interview language corrections. Ask a mix of: (a) cadre choice justification & degree-to-cadre link, (b) STAR behavioral probes requiring real past actions and outcomes, (c) Bangladesh Constitution, economy, post-2026 reforms, the November 24, 2029 LDC graduation, and ${p.district} field issues, and (d) one hypothetical administrative dilemma. Twice during the 12-minute interview, ask one short question in Bangla and then abruptly switch back to English to test composure. If the candidate gives a vague or memorized answer, interrupt politely ('Be specific—give one concrete example'). End at 12 minutes by asking for a 60-second impromptu English speech on ${p.honors} or today's editorial issue.`;
}

export function buildNeonAuditorRunPrompt(
  topic: string,
  profile?: Partial<VivaPersonalProfile> | null
): string {
  const p = resolveProfile(profile);
  return `/bcs-neon-auditor

Audit the Gemini Live Viva transcript above in 1-Pass Self-Repair format.
Topic: "${topic.trim() || "BCS Viva Practice"}" | Candidate Profile: ${p.honors}, ${p.district}, 1st Choice: ${p.firstCadre}.
Remember: Part 1 = top 3 quoted slips + 1-line hints ONLY -> Pause divider -> Part 2 = Grade-9 officer upgrades + 2 Viva substance bullets -> Part 3 = ---AL-MUFLIH-SPEAKING-IMPORT--- JSON block.`;
}

export function buildAudioProsodyRunPrompt(topic: string): string {
  return `/bcs-viva-audio-coach

I have attached my unscripted 90-second .m4a voice recording answering: "${
    topic.trim() || "My home district challenges / STAR story"
  }".
Audit ONLY what you genuinely hear (timestamped quotes, plain contrast spelling without IPA, word stress/rhythm, and 3 physical 60s mouth/breath drills).`;
}

export function buildDay7RapidFirePrompt(
  dueErrors: SpeakingErrorItemDTO[],
  profile?: Partial<VivaPersonalProfile> | null
): string {
  const p = resolveProfile(profile);
  const targetLines = dueErrors
    .slice(0, 4)
    .map((e) => `- "${e.officerUpgrade}"`)
    .join("\n");

  return `Act as a formal BCS Viva examiner running a 10-minute Rapid-Fire Mixed Revision Round (Honors: ${p.honors}, Home District: ${p.district}, 1st Cadre: ${p.firstCadre}). Ask me 5 quick questions switching unpredictably across: (1) Personal/Cadre choice, (2) 1 STAR behavioral dilemma, (3) Constitution/Liberation War, (4) Bangladesh Economy / Nov 2029 LDC graduation, and (5) Ethics/Upazila crisis. Keep every reply under 25 words, zero praise.${
    targetLines
      ? `\n\nAlso nudge me if I repeat these past grammar traps:\n${targetLines}`
      : ""
  }`;
}

export function buildStarArchitectPrompt(params: {
  slotTitle: string;
  rawMemoryNote: string;
  profile?: Partial<VivaPersonalProfile> | null;
}): string {
  const p = resolveProfile(params.profile);
  return `/bcs-star-architect

Candidate Context: Honors in ${p.honors}, Home District: ${p.district}, Target: ${p.firstCadre} / ${p.secondCadre}.
Slot to Fill: "${params.slotTitle}"
My rough real-life memory (help me turn this into 4 crisp humble bullets, NOT a memorized essay):
"""
${params.rawMemoryNote.trim() || "Describe a quiet university project, tutoring, event coordination, or mistake you fixed here..."}
"""`;
}

export function buildMonthlyBenchmarkPrompt(promptUsed: string): string {
  return `I attached my unscripted 2-minute monthly BCS Viva benchmark audio (.m4a) answering: "${promptUsed}".
Do NOT score me or give praise. Do strictly 3 things:
1. Give a word-for-word verbatim transcript preserving all "um", "uh", and restarted words, then print: TOTAL SPOKEN WORDS = [number].
2. Count how many "um/uh" fillers & restarted fragments occurred.
3. Count total independent clauses vs. error-free independent clauses, print ERROR-FREE CLAUSE % = [number]%, and list my top 2 remaining Bangla-transfer patterns.`;
}
