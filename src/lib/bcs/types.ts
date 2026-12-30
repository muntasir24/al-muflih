import type { CardStateValue, RatingValue } from "./fsrs6";

export type VocabTier = "active" | "receptive";
export type ReceptiveMode = "context" | "spelling_type" | "preposition_cloze";
export type CorpusTier = "ngsl" | "awl_nawl" | "editorial_idiom" | "bcs_pyq";
export type CardKind =
  | "active_cloze"
  | "active_collocation"
  | "receptive_context"
  | "receptive_type";

export interface WordFamily {
  noun?: string;
  verb?: string;
  adj?: string;
  adv?: string;
}

export interface MfoSentenceItem {
  noteId?: string;
  headword: string;
  collocationUsed: string;
  draftSentence: string;
  correctedSentence?: string;
  feedbackNote?: string;
  l1AuditPassed: boolean;
}

export interface SentenceTargetNoteDTO {
  id: string;
  headword: string;
  tier: VocabTier;
  banglaMeaning: string;
  collocations: string[];
  anchorSynonym: string | null;
  anchorAntonym: string | null;
  createdLogDate: string;
  minStability: number | null;
}

export interface BcsPhaseSpec {
  phaseNumber: 1 | 2 | 3 | 4 | 5;
  title: string;
  shortTitle: string;
  dayStart: number;
  dayEnd: number;
  monthsLabel: string;
  dailyNewWords: number;
  dailyActiveWords: number;
  dailyReceptiveWords: number;
  dailyNewCards: number;
  focusText: string;
  checkpointText: string;
  minutesSplit: {
    lfl: number;
    mfi: number;
    mfo: number;
    fd: number;
  };
}

export const BCS_PHASES: readonly BcsPhaseSpec[] = [
  {
    phaseNumber: 1,
    title: "Phase 1: Core Foundation (NGSL Gaps & Collocations)",
    shortTitle: "Phase 1 • Core NGSL",
    dayStart: 1,
    dayEnd: 90,
    monthsLabel: "Months 1–3",
    dailyNewWords: 8,
    dailyActiveWords: 4,
    dailyReceptiveWords: 4,
    dailyNewCards: 12,
    focusText:
      "Close NGSL Bands 1–7 (2,809 lemmas) + top 150 everyday collocations & phrasal verbs.",
    checkpointText:
      "Retake NGSLT (target >=85% across all 5 bands); build 4 clean BD sentences daily.",
    minutesSplit: { lfl: 13, mfi: 14, mfo: 18, fd: 0 },
  },
  {
    phaseNumber: 2,
    title: "Phase 2: Academic, Roots & BCS Idioms",
    shortTitle: "Phase 2 • AWL & Roots",
    dayStart: 91,
    dayEnd: 180,
    monthsLabel: "Months 4–6",
    dailyNewWords: 8,
    dailyActiveWords: 4,
    dailyReceptiveWords: 4,
    dailyNewCards: 12,
    focusText:
      "Coxhead AWL (570) + NAWL + Word Power Made Easy roots + 200 core BCS idioms.",
    checkpointText:
      "Score >=80% on NAWL test; complete Noun/Verb/Adj/Adv grids; write 120-word paragraphs with <3 errors.",
    minutesSplit: { lfl: 16, mfi: 13, mfo: 16, fd: 0 },
  },
  {
    phaseNumber: 3,
    title: "Phase 3: BCS High-Yield PYQ & Editorial Lexis",
    shortTitle: "Phase 3 • PYQ & Daily Star",
    dayStart: 181,
    dayEnd: 240,
    monthsLabel: "Months 7–8",
    dailyNewWords: 9,
    dailyActiveWords: 3,
    dailyReceptiveWords: 6,
    dailyNewCards: 12,
    focusText:
      "10th–50th BCS PYQ synonyms, spellings, prepositions + Daily Star / TBS editorials + top 250 GRE overlaps.",
    checkpointText:
      ">=80% on timed 43rd–50th BCS Preli sets; meaning-based B<->E editorial translation.",
    minutesSplit: { lfl: 18, mfi: 12, mfo: 15, fd: 0 },
  },
  {
    phaseNumber: 4,
    title: "Phase 4: Taper & Written Error-Log Consolidation",
    shortTitle: "Phase 4 • Consolidation",
    dayStart: 241,
    dayEnd: 270,
    monthsLabel: "Month 9",
    dailyNewWords: 4,
    dailyActiveWords: 2,
    dailyReceptiveWords: 2,
    dailyNewCards: 6,
    focusText:
      "Leech surgery + recurring L1 writing error repair + BCS Written usage & 100-word summary drills.",
    checkpointText:
      "Finish 2 full timed BCS Written Part-A Grammar & Summary sections inside exam limits.",
    minutesSplit: { lfl: 16, mfi: 12, mfo: 17, fd: 0 },
  },
  {
    phaseNumber: 5,
    title: "Phase 5: Zero New Cards & Exam Peak",
    shortTitle: "Phase 5 • Exam Peak",
    dayStart: 271,
    dayEnd: 300,
    monthsLabel: "Month 10",
    dailyNewWords: 0,
    dailyActiveWords: 0,
    dailyReceptiveWords: 0,
    dailyNewCards: 0,
    focusText:
      "0 new words. Pure FSRS-6 maintenance + timed Preli mocks & Written essays/translations.",
    checkpointText:
      "~93.3% projected Day-300 recall (~1,960 retained items) + sharp Written sentence accuracy.",
    minutesSplit: { lfl: 12, mfi: 11, mfo: 22, fd: 0 },
  },
];

export const BCS_VOCAB_TAGS = [
  "#NGSL",
  "#AWL",
  "#WPME_Roots",
  "#BCS_PYQ",
  "#Idioms",
  "#Spelling",
  "#DailyStar",
] as const;

export const L1_INTERFERENCE_CHECKS = [
  {
    id: "sva",
    label: "Subject-Verb -s / am-is-are",
    tip: "Check 3rd-person singular (-s/-es) and auxiliary verbs (be/do).",
  },
  {
    id: "tense",
    label: "Tense & to + base verb",
    tip: "Never put past tense after 'to' (to go, not to went).",
  },
  {
    id: "prep",
    label: "Exact Preposition",
    tip: "Check discuss [none], comply with, participate in, reached [none].",
  },
  {
    id: "uncountable",
    label: "[U] Nouns & Explicit Subject",
    tip: "No 'an information' or missing subject; use 'a piece of information'.",
  },
  {
    id: "spelling",
    label: "Double Letters & Spelling",
    tip: "Verify occasion, reminiscence, committee, Gazette.",
  },
  {
    id: "meaning",
    label: "Clear Context (No Filler)",
    tip: "Sentence must reveal word meaning in a real BD/policy context.",
  },
] as const;

export const VIVA_BOARD_PROMPT =
  "Act as a polite, formal BPSC BCS Viva Voce board member. Ask me one question at a time in clear English about my background, Bangladesh's economy/governance, or current affairs. Let me answer for 45–60 seconds. After each answer, briefly point out my top 2 grammar, vocabulary, or phrasing slips, suggest one cleaner version, and ask the next question.";

export function buildTopicVivaPrompt(topic: string): string {
  const cleanTopic = topic.trim() || "Bangladesh's economy and governance";
  return `Act as a polite, formal BPSC BCS Viva Voce board member. Start right away by asking me a realistic Viva question on: "${cleanTopic}". Let me answer for 45–60 seconds. After my answer, point out only my top 2 grammar, preposition, or phrasing slips (especially Bangla-to-English errors), give one clean 60-second model answer, and ask a follow-up question.`;
}

export function buildSpeakingCheckPrompt(
  topic: string,
  spottedSlips?: string | null,
  transcript?: string | null
): string {
  const cleanTopic = topic.trim() || "a BCS Viva topic";
  const slipsLine = spottedSlips?.trim()
    ? `Slips I already noticed: ${spottedSlips.trim()}`
    : "Slips I noticed: (check all grammar/prepositions)";
  const transcriptBlock = transcript?.trim()
    ? `\n\nMy spoken transcript:\n"""\n${transcript.trim()}\n"""`
    : "\n\n[Paste your phone voice-to-text transcript here, or switch to Voice Mode and speak your 1-minute talk now]";

  return `I am a Bangladeshi 53rd BCS candidate doing the 3/2/1-minute speaking fluency drill on: "${cleanTopic}".\n${slipsLine}\n\nPlease:\n1. Spot my top 2–3 spoken errors (watch Bangladeshi L1 traps: dropped 3rd-person -s, missing am/is/are, wrong prepositions, tense shifts, or filler words).\n2. Rewrite my talk into a calm, natural 60-second BCS Viva model answer (~120 words, clear simple English—no ornate jargon).\n3. Give 3 natural collocations I should reuse next time.${transcriptBlock}`;
}

export function buildShadowingCoachPrompt(focusWords?: string[]): string {
  const wordsHint =
    focusWords && focusWords.length > 0
      ? ` Include these words naturally if helpful: ${focusWords.slice(0, 4).join(", ")}.`
      : "";
  return `I am a Bangladeshi BCS aspirant doing 5-minute daily English audio shadowing.${wordsHint} Write a natural 75-second spoken paragraph (~150 words) on a Bangladesh development or governance topic in BBC 6 Minute English style. Mark the stressed syllables in CAPS (e.g., com-MIT-tee, pro-TRAC-ted) and warn me about tricky Bangladeshi pronunciation traps (/f/ vs /p/, /v/ vs /bh/, /z/ vs /j/, /th/, silent h in wh-words).`;
}

export function buildWeekendWrittenDrillPrompt(
  drillType: string | null,
  draftText: string | null,
  activeWords: string[] = []
): string {
  const modeLabel =
    drillType === "150w_paragraph"
      ? "150-Word BCS Written Thematic Paragraph"
      : drillType === "5line_translation"
      ? "5-Sentence Bangla -> English Editorial Translation (50-mark BCS Written style)"
      : "100-Word BCS Written Passage Summary (Part A — strict 100-word limit, own words)";
  const wordsLine =
    activeWords.length > 0
      ? `\nTarget active vocabulary to weave naturally (if fitting): ${activeWords
          .slice(0, 6)
          .join(", ")}.`
      : "";
  const textBlock = draftText?.trim()
    ? `\n\nMy draft:\n"""\n${draftText.trim()}\n"""`
    : "\n\n[Paste your draft here]";

  return `I am a Bangladeshi 53rd BCS candidate doing my weekly 25-minute BCS Written English drill (${modeLabel}).${wordsLine}\n\nPlease evaluate my draft like a strict BPSC Written examiner:\n1. Check word-count discipline, register clarity (clear simple editorial English, no artificial GRE stuffing), and meaning accuracy.\n2. Flag every Bangla-to-English L1 slip (prepositions, articles, subject-verb agreement, tense, uncountable nouns, spelling).\n3. Provide one clean BPSC band-topper rewrite.${textBlock}`;
}

export function buildDailySentenceAuditPrompt(
  sentences: Array<{
    headword: string;
    draftSentence: string;
    targetAntonym?: string | null;
  }>,
  antonymMode = false
): string {
  const lines = sentences
    .filter((s) => s.draftSentence.trim().length > 0)
    .map((s, i) => {
      const antHint =
        antonymMode && s.targetAntonym
          ? ` (Antonym target: ${s.targetAntonym})`
          : "";
      return `${i + 1}. [${s.headword}${antHint}] ${s.draftSentence.trim()}`;
    })
    .join("\n");

  return (
    "I am a Bangladeshi BCS candidate practicing active English vocabulary. Check these sentences for (1) natural collocations, (2) Bangla-to-English literal translation errors (prepositions, articles, subject-verb agreement, and tense), and (3) vagueness or ambiguity. For each sentence, list only the specific errors, provide one crisp natural rewrite suitable for BCS Written English, and explain the fix in one short line.\n\n" +
    (lines || "1. [example] Paste your 4 sentences here.")
  );
}

export const MONOLOGUE_TOPICS = [
  "How inflation affects middle-class households in Bangladesh",
  "Why my academic background fits Bangladesh Civil Service",
  "Climate adaptation and waterlogging challenges in Dhaka",
  "The role of good governance in sustainable development",
  "Blue Economy opportunities for Bangladesh",
  "How digital public services reduce bureaucratic delays",
  "My hometown's economy, heritage, and key challenges",
] as const;

export interface KhataNoteInput {
  headword: string;
  tier: VocabTier;
  receptiveMode: ReceptiveMode;
  corpusTier: CorpusTier;
  partOfSpeech: string;
  isUncountable: boolean;
  banglaMeaning: string;
  englishMeaning?: string;
  contextSentence: string;
  collocations: string[];
  collocationPromptBn?: string;
  wordFamily?: WordFamily;
  mentalSceneBd?: string;
  khataNote?: string;
  anchorSynonym?: string;
  anchorAntonym?: string;
  tags: string[];
}

export interface VocabPresetDTO {
  id: string;
  name: string;
  desiredRetention: number;
  maximumInterval: number;
  learningStepsSecs: number[];
  relearningStepsSecs: number[];
  enableFuzz: boolean;
  campaignStartDate: string;
  backlogRecoveryMode: boolean;
  weights: number[];
  lastOptimizedAt: string | null;
  optimizedRevlogCount: number;
}

export interface VocabNoteDTO {
  id: string;
  headword: string;
  tier: VocabTier;
  receptiveMode: ReceptiveMode;
  corpusTier: CorpusTier;
  partOfSpeech: string;
  isUncountable: boolean;
  banglaMeaning: string;
  englishMeaning: string | null;
  contextSentence: string;
  collocations: string[];
  collocationPromptBn: string | null;
  wordFamily: WordFamily;
  mentalSceneBd: string | null;
  khataNote: string | null;
  anchorSynonym: string | null;
  anchorAntonym: string | null;
  tags: string[];
  createdLogDate: string;
  minStability: number | null;
  maxLapses: number;
  needsLeechSurgery: boolean;
  avgRetrievability: number | null;
  cardCount: number;
}

export interface ButtonPreviewDTO {
  rating: RatingValue;
  label: string;
  intervalText: string;
  scheduledDays: number;
  scheduledSecs: number;
}

export interface StudyQueueItemDTO {
  cardId: string;
  noteId: string;
  cardKind: CardKind;
  state: CardStateValue;
  step: number | null;
  stability: number | null;
  difficulty: number | null;
  reps: number;
  lapses: number;
  leeched: boolean;
  needsLeechSurgery: boolean;
  retrievability: number;
  note: {
    headword: string;
    tier: VocabTier;
    receptiveMode: ReceptiveMode;
    corpusTier: CorpusTier;
    partOfSpeech: string;
    isUncountable: boolean;
    banglaMeaning: string;
    englishMeaning: string | null;
    contextSentence: string;
    clozePromptSentence: string;
    collocations: string[];
    collocationPromptBn: string;
    wordFamily: WordFamily;
    mentalSceneBd: string | null;
    khataNote: string | null;
    anchorSynonym: string | null;
    anchorAntonym: string | null;
    tags: string[];
  };
  previews: Record<RatingValue, ButtonPreviewDTO>;
}

export interface DailyVocabLogDTO {
  logDate: string;
  neverMissZeroMode: boolean;
  isWeekendSwap: boolean;
  reviewsCompleted: number;
  newCardsLearned: number;
  newNotesAdded: number;
  srsDurationSecs: number;
  mfiDone: boolean;
  mfiMinutes: number;
  mfiSource: string | null;
  estimatedWordsRead: number;
  mfoSentences: MfoSentenceItem[];
  shadowingDone: boolean;
  monologue321Done: boolean;
  monologueTopic: string | null;
  spottedSlipsNote: string | null;
  weekendWrittenDrillDone: boolean;
  weekendDrillType: string | null;
  weekendDrillText: string | null;
  weekendVivaDone: boolean;
}

export interface CampaignPhaseInfo {
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  phase: BcsPhaseSpec;
}

export interface VocabStatsDTO {
  totalNotes: number;
  activeNotesCount: number;
  receptiveNotesCount: number;
  totalCards: number;
  matureCardsCount: number;
  leechCount: number;
  averagePredictedRecall: number;
  trueRetentionPct: number | null;
  trueRetentionSampleSize: number;
  totalReviewsAllTime: number;
  totalWordsRead: number;
  khataSessionsCompleted: number;
  synAntUnlockedCount: number;
  totalSentencesWritten: number;
  totalWeekendDrills: number;
  totalSpeakingMinutes: number;
  forecast14Days: Array<{ dayOffset: number; label: string; dueCount: number }>;
  todayAddedActive: number;
  todayAddedReceptive: number;
  todayAddedCards: number;
  queueCounts: {
    learningDue: number;
    reviewDue: number;
    newAvailable: number;
    totalOverdueReviews: number;
  };
}

export interface VocabWorkspacePayload {
  todayLogical: string;
  todayStudyDay: number;
  campaign: CampaignPhaseInfo;
  preset: VocabPresetDTO;
  dailyLog: DailyVocabLogDTO;
  queue: StudyQueueItemDTO[];
  canUndoToday: boolean;
  notes: VocabNoteDTO[];
  todayUploadedNotes: SentenceTargetNoteDTO[];
  todayActiveNotes: SentenceTargetNoteDTO[];
  stats: VocabStatsDTO;
}
