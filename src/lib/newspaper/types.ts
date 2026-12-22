export const NEWSPAPER_CATEGORIES = [
  "Bangladesh",
  "International",
  "Economy",
  "Constitution & Law",
  "Tech & Science",
  "Editorial",
] as const;

export type NewspaperCategory = (typeof NEWSPAPER_CATEGORIES)[number];

export type NewspaperTopicStatus = "to_research" | "animated_understood";

export const NEWSPAPER_QUICK_LINKS = [
  {
    label: "NotebookLM",
    url: "https://notebooklm.google.com",
    primary: true,
  },
  {
    label: "Gemini",
    url: "https://gemini.google.com",
    primary: true,
  },
  {
    label: "The Daily Star",
    url: "https://www.thedailystar.net",
    primary: false,
  },
  {
    label: "Prothom Alo",
    url: "https://www.prothomalo.com",
    primary: false,
  },
  {
    label: "The Business Standard",
    url: "https://www.tbsnews.net",
    primary: false,
  },
];

export const NEWSPAPER_CHECKLIST_STEPS = [
  {
    field: "step1ReadNotebookLm" as const,
    stepNum: 1,
    tag: "NOTEBOOKLM",
    title: "Read Newspaper via NotebookLM",
    subtitle:
      "Upload or paste today's editorials & lead news into your NotebookLM notebook.",
  },
  {
    field: "step2ListenPodcast" as const,
    stepNum: 2,
    tag: "PODCAST",
    title: "Listen to NotebookLM Podcast",
    subtitle:
      "Play the Audio Overview to absorb the big picture, policy context, and English phrasing.",
  },
  {
    field: "step3GenerateQuiz" as const,
    stepNum: 3,
    tag: "QUIZ",
    title: "Generate & Take Quiz in NotebookLM",
    subtitle:
      "Run active recall on today's facts, dates, treaties, and figures.",
  },
  {
    field: "step4CaptureTopics" as const,
    stepNum: 4,
    tag: "CAPTURE",
    title: "Capture New Topics Below",
    subtitle:
      "Log unfamiliar concepts, geopolitical shifts, or economic terms discovered today.",
  },
  {
    field: "step5AnimateResearch" as const,
    stepNum: 5,
    tag: "GEMINI ANIMATION",
    title: "Research & Animate in Gemini",
    subtitle:
      "Copy the Gemini prompt, generate an interactive visual/HTML animation, and upload or link it here.",
  },
];

export function buildGeminiAnimationPrompt(
  topicTitle: string,
  category: string,
  takeaway?: string | null
): string {
  return `Explain "${topicTitle}" (Category: ${category}) for Bangladesh Civil Service (BCS Preliminary, Written & Viva) preparation.
${takeaway ? `Context / Initial Note: ${takeaway}\n` : ""}
1. Give a crystal-clear executive summary (What happened, Why it matters for Bangladesh, Key Constitutional/Economic/Diplomatic links, and 3 verified facts).
2. Then generate a **single-file, self-contained interactive HTML/CSS/SVG animated explainer** (no external CDN dependencies) with:
   - Step-by-step animated timeline or cause-and-effect diagram
   - Interactive clickable nodes/cards for key actors, mechanisms, and numbers
   - Clean light background so I can save it as an .html file and replay it anytime inside my study dashboard.`;
}

export interface NewspaperDailyLogDTO {
  id: string;
  logDate: string;
  step1ReadNotebookLm: boolean;
  step2ListenPodcast: boolean;
  step3GenerateQuiz: boolean;
  step4CaptureTopics: boolean;
  step5AnimateResearch: boolean;
  sourcesRead: string | null;
  quizScore: string | null;
  notes: string | null;
  updatedAt: string;
}

export interface NewspaperTopicDTO {
  id: string;
  logDate: string;
  title: string;
  category: NewspaperCategory;
  sourcePaper: string | null;
  keyTakeaway: string | null;
  status: NewspaperTopicStatus;
  geminiLink: string | null;
  hasAnimationHtml: boolean;
  animationFileName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewspaperWorkspacePayload {
  todayLogical: string;
  todayLog: NewspaperDailyLogDTO | null;
  recentLogs: NewspaperDailyLogDTO[];
  activeDaysCount: number;
  forgivingStreak: number;
  topics: NewspaperTopicDTO[];
  topicsTotalCount: number;
  topicsAnimatedCount: number;
  topicsPendingCount: number;
}
