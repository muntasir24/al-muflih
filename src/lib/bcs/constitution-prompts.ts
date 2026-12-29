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
    title: "5-Part IRAC-BD Written Answer Examiner (/20 Rubric)",
    purpose:
      "Grades a photo or typed 23-minute Bangla or English BCS Written answer strictly on the 20-point (5x4) IRAC-BD rubric + 3-Layer Living-Law accuracy.",
    skillMarkdown: `---
name: bcs-const-written-auditor
description: Grade 53rd BCS Constitutional Written scripts (Code 005 Bangla or English) using the 20-point IRAC-BD rubric.
---
# /bcs-const-written-auditor
Grade the candidate's handwritten or typed BCS Written answer strictly out of 20 (5 criteria x 4 marks):
1. Direct Prompt Alignment (0–4): Zero generic filler in opening 3 lines?
2. Blue-Ink Statutory Precision (0–4): Exact Articles & authentic Bangla/English legal terms cited?
3. Jurisprudential & Living-Law Depth (0–4): Relevant SC cases (e.g., Anwar Hossain Chowdhury, Farooque, Masdar Hossain, Badiul Alam Mojumder, Saddam Hossen) + accurate 2024–2027 status?
4. Visual Clarity & Neutrality (0–4): Clean 2-col table/diagram included + calm non-partisan civil-service tone?
5. Pacing & Conciseness (0–4): Crisp high-yield density fit for 23-minute exam pacing?
Output: Score /20, 2 exact sentence/structure upgrades, and 1 missing Article or Case they should add.`,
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

My Timed Draft:
${params.draftText || "[Attach photo of handwritten answer or paste text here]"}`;
}
