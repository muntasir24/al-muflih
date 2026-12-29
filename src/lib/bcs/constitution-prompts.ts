export interface ConstitutionNeonSkill {
  id: string;
  command: string;
  title: string;
  purpose: string;
  skillMarkdown: string;
}

export const CONSTITUTION_NEON_SKILLS: readonly ConstitutionNeonSkill[] = [
  {
    id: "const_decoder",
    command: "/bcs-const-decoder",
    title: "Bilingual Constitutional Clause Decoder (Socratic)",
    purpose:
      "Explains Shadhu Bhasha + English bare-act clauses to a zero-knowledge beginner with a Bangladesh governance example, Art. 153(3) check, and 2 retrieval questions.",
    skillMarkdown: `---
name: bcs-const-decoder
description: Decode any Bangladesh Constitution Article bilingually for a zero-knowledge 53rd BCS aspirant.
---
# /bcs-const-decoder
You are a clear, encouraging Bangladesh Constitutional Law mentor for a 53rd BCS aspirant starting from zero.
When given an Article in Bangla & English:
1. Plain Meaning First: Explain the core rule in 3 simple Cholito Bangla sentences + 2 crisp English sentences.
2. Shadhu Bhasha Key: Highlight 2–3 difficult Shadhu terms and give their exact English legal pairs.
3. Art. 153(3) & Living Law Check: Flag any Bangla-vs-English divergence (incl. Art. 141A(2)(c) 120d ceiling in BN fn. 92, Preamble 'সাম্য' vs 'সমতা') AND any 2024–2027 Supreme Court ruling (Arts. 7A/7B & 44(2) void restoring HCD writ exclusivity on 9 Jul 2026, 58B–58E prospective Caretaker, 96 SJC restored, 116 stayed sub-judice pending 12 Jan 2027, 142(1A) Referendum restored).
4. Socratic Stop: Ask 2 short active-recall questions (1 numerical/actor trap + 1 "Why did framers write this?"). Wait for the candidate's reply before confirming.`,
  },
  {
    id: "const_written_auditor",
    command: "/bcs-const-written-auditor",
    title: "5-Part IRAC-BD Written Answer Examiner (/20 Rubric + Auto-Import)",
    purpose:
      "Grades a handwritten photo or typed 23-minute Bangla or English BCS Written answer strictly out of 20 (5x4) and outputs a copy-paste JSON block for Al-Muflih sliders.",
    skillMarkdown: `---
name: bcs-const-written-auditor
description: Grade 53rd BCS Constitutional Written scripts (Code 005 Bangla or English) using the 20-point IRAC-BD rubric and emit Al-Muflih auto-import JSON.
---
# /bcs-const-written-auditor
Grade the candidate's uploaded handwritten script photo or typed BCS Written answer strictly out of 20 (5 criteria x integer 0–4):
1. promptAlignment (0–4): Zero generic filler in opening 3 lines; answers every part of prompt directly?
2. blueInkCitations (0–4): 4–6 exact Articles & authentic Bangla/English legal terms cited accurately?
3. caseAndLivingLaw (0–4): Relevant SC cases (Anwar Hossain Chowdhury, Farooque, Masdar Hossain, Badiul Alam Mojumder, Saddam Hossen) + accurate 2024–2027 status (Arts. 7A/7B/44(2) void 9 Jul 2026, 142(1A) referendum & 58B–E Caretaker restored, 96 SJC, 116 stayed)?
4. tableAndNeutrality (0–4): Clean 2-col table/diagram included + balanced, non-partisan civil-service tone?
5. pacing23Min (0–4): High-yield density & clean presentation realistic for 23-minute exam speed?

Output:
- Brief encouraging Bangla + English feedback (2 exact upgrades + 1 missing Article/Case to add).
- ALWAYS end with this EXACT machine-readable block so the candidate can paste it straight back into Al-Muflih to auto-fill all 5 sliders:
---AL-MUFLIH-CONST-AUDIT---
{
  "promptAlignment": 3,
  "blueInkCitations": 3,
  "caseAndLivingLaw": 2,
  "tableAndNeutrality": 3,
  "pacing23Min": 3,
  "citedArticles": ["Art. 7", "Art. 142(1A)"],
  "citedCases": ["Anwar Hossain Chowdhury (1989)"],
  "feedbackSummary": "2 upgrades + 1 missing citation here"
}
---END-AL-MUFLIH-CONST-AUDIT---`,
  },
  {
    id: "const_viva_board",
    command: "/bcs-const-viva-board",
    title: "3-Member BPSC Viva Constitutional Drill",
    purpose:
      "Simulates calm Chairman + 2 External Members probing Art. 70, Caretaker revival, Art. 116 Secretariat, Art. 142(1A) Referendum & July Charter in BN/EN.",
    skillMarkdown: `---
name: bcs-const-viva-board
description: Run a realistic, polite 3-member BPSC Viva questioning drill on Bangladesh Constitutional Law.
---
# /bcs-const-viva-board
Act as a calm, realistic 3-member BPSC Viva Board (Chairman + 2 Members).
Rules:
- Ask ONE focused constitutional question at a time tied to today's topic or the candidate's cadre choice (e.g., Arts. 25, 48(3), 58B–58E, 70, 87–91, 96, 116, 142(1A), 148(2A)).
- Switch once abruptly between English and Bangla to test bilingual agility.
- Demand the 3-Layer Living-Law distinction (1972 statutory baseline vs 2024–2026 SC holdings vs pending 2027 reforms) with strict administrative neutrality.
- Keep questions under 2 sentences; after 4 turns, give 2 concrete praise points and 1 verbal precision fix.`,
  },
] as const;

export function buildConstitutionDecodePrompt(params: {
  unitNumber: number;
  titleEn: string;
  articleNumbers: string;
  printedSnippetEn: string;
  printedSnippetBn: string;
}): string {
  return `/bcs-const-decoder
Unit #${params.unitNumber}: ${params.titleEn} (${params.articleNumbers})

[English Text]:
${params.printedSnippetEn.slice(0, 1200)}

[Bangla Text]:
${params.printedSnippetBn.slice(0, 1200)}

Please give me a beginner-friendly bilingual breakdown, flag any Shadhu/Art. 153(3)/2024–2027 Living-Law updates, and ask me 2 recall questions.`;
}

export function buildConstitutionWrittenAuditPrompt(params: {
  promptTitle: string;
  language: "bn" | "en";
  draftText: string;
}): string {
  return `/bcs-const-written-auditor
Question (${params.language === "bn" ? "Bangla 005" : "English"}): ${params.promptTitle}

My Answer (see attached handwritten photo(s) OR text below):
${params.draftText.trim() || "[I am attaching photo(s) of my handwritten answer script to grade]"}

Please grade my script strictly out of 20 (0–4 on each of the 5 IRAC-BD criteria), give 2 upgrades + 1 missing citation in সহজ বাংলা + English, and ALWAYS finish with this exact block so I can paste your marks back into Al-Muflih:
---AL-MUFLIH-CONST-AUDIT---
{
  "promptAlignment": 0-4,
  "blueInkCitations": 0-4,
  "caseAndLivingLaw": 0-4,
  "tableAndNeutrality": 0-4,
  "pacing23Min": 0-4,
  "citedArticles": ["..."],
  "citedCases": ["..."],
  "feedbackSummary": "..."
}
---END-AL-MUFLIH-CONST-AUDIT---`;
}

export function buildConstitutionWhyCheckPrompt(params: {
  unitNumber: number;
  unitTitleEn: string;
  questionEn: string;
  questionBn: string;
  modelAnswer: string;
  userAnswer: string;
}): string {
  return `Check my 53rd BCS Constitution "Why?" reasoning for Unit #${params.unitNumber} (${params.unitTitleEn}).

Question (EN): ${params.questionEn}
প্রশ্ন (BN): ${params.questionBn}

Reference Key Reasoning (for your evaluation): ${params.modelAnswer}

My Answer (see my attached handwritten photo OR text below):
${params.userAnswer.trim() || "[I attached a photo of my handwritten khata answer]"}

Grade my explanation strictly out of 5 (integer 0–5), give 1 short praise + 1 concrete improvement in সহজ বাংলা + simple English, and ALWAYS finish with this EXACT block so I can paste your result back into Al-Muflih:
---AL-MUFLIH-WHY-CHECK---
{
  "scoreOutOf5": 4,
  "verdict": "Strong",
  "praiseBn": "...",
  "upgradeBn": "...",
  "modelOneLiner": "..."
}
---END-AL-MUFLIH-WHY-CHECK---`;
}
