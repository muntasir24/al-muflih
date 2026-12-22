import type {
  BackTranslationMode,
  DayTemplateKey,
  WritingGenre,
  WritingSubjectCode,
  WritingTier,
} from "./types";

export const PRACTICE_TIERS: Record<
  WritingTier,
  {
    id: WritingTier;
    label: string;
    minutes: number;
    targetProfile: string;
    blockMinutes: [number, number, number, number];
    cumulativeOutput: string;
  }
> = {
  tier_a_60: {
    id: "tier_a_60",
    label: "Tier A: 60m Maintenance",
    minutes: 60,
    targetProfile: "Pre-Preliminary / Full-time / Undergrad",
    blockMinutes: [15, 15, 15, 15],
    cumulativeOutput: "~100w translated + 150w DWCF sprint/day (156h / 26w)",
  },
  tier_b_90: {
    id: "tier_b_90",
    label: "Tier B: 90m Standard Mastery",
    minutes: 90,
    targetProfile: "Recommended Baseline (4–6 months out)",
    blockMinutes: [20, 25, 25, 20],
    cumulativeOutput: "~150w translated + 250w drafted/day + 1,000w weekly mock",
  },
  tier_c_120: {
    id: "tier_c_120",
    label: "Tier C: 120m Post-Preli Sprint",
    minutes: 120,
    targetProfile: "Final 90 Days Before Written Exams",
    blockMinutes: [20, 25, 55, 20],
    cumulativeOutput: "Full 500w Essays, Bangla Rochona & 4h Timed Past Papers",
  },
};

export const EMERGENCY_FLOOR_META = {
  minutes: 15,
  title: "15-Minute Minimum-Viable Floor",
  steps: [
    "Translate 4 sentences (B→E or E→B) using Break–Translate–Rearrange.",
    "Write one 5-minute DWCF paragraph and tag Top 3 errors.",
  ],
  rationale:
    "Lally et al. (2010): Habit automaticity tracks cue-linked repetitions (median 66 days), not marathon minutes. Never Miss Twice.",
};

export interface InterleavedDayMeta {
  dayKey: DayTemplateKey;
  labelEn: string;
  labelBn: string;
  block2Title: string;
  block2Focus: string;
  block3Title: string;
  block3Genre: WritingGenre;
  block3Focus: string;
  defaultMode: BackTranslationMode;
}

export const WEEKLY_INTERLEAVED_MATRIX: InterleavedDayMeta[] = [
  {
    dayKey: "monday",
    labelEn: "Monday",
    labelBn: "সোমবার",
    block2Title: "4-Stage Back-Translation (Editorial)",
    block2Focus:
      "120–150w English editorial → Cholito Bangla → delayed blind B→E → contrastive audit.",
    block3Title: "250w English Toulmin Focus Paragraph",
    block3Genre: "focus_250",
    block3Focus:
      "Current economic/global issue: 3m PESTEL-C outline + 18m draft + 4m error sweep.",
    defaultMode: "back_translation",
  },
  {
    dayKey: "tuesday",
    labelEn: "Tuesday",
    labelBn: "মঙ্গলবার",
    block2Title: "Fresh Bangla Editorial / Banglapedia B→E",
    block2Focus:
      "15m B→E translation + 5m Sentence Combining + 5m Bangla Promito check.",
    block3Title: "Title + 100w Summary + 50w Comment",
    block3Genre: "summary_comment",
    block3Focus:
      "Third-person objective compression from today's English editorial (zero verbatim copy).",
    defaultMode: "b_to_e",
  },
  {
    dayKey: "wednesday",
    labelEn: "Wednesday",
    labelBn: "বুধবার",
    block2Title: "4-Stage Back-Translation (Policy / Diplomatic)",
    block2Focus:
      "Policy or diplomatic register → Cholito Bangla → delayed blind B→E audit.",
    block3Title: "Post-Editorial Feature + Forwarding Note",
    block3Genre: "post_editorial",
    block3Focus:
      "4–5 line forwarding note to Editor + 250–300w op-ed answering all sub-questions.",
    defaultMode: "back_translation",
  },
  {
    dayKey: "thursday",
    labelEn: "Thursday",
    labelBn: "বৃহস্পতিবার",
    block2Title: "Past 35th–47th BCS B→E Passage",
    block2Focus:
      "15m past BCS translation + 5m Sentence Combining + 5m Promito spelling audit.",
    block3Title: "20m BD Affairs / 15m Intl Affairs Analytical",
    block3Genre: "affairs_analytical",
    block3Focus:
      "3-line intro → subheaded analysis with Constitutional articles/table → policy roadmap.",
    defaultMode: "b_to_e",
  },
  {
    dayKey: "friday",
    labelEn: "Friday",
    labelBn: "শুক্রবার",
    block2Title: "4-Stage Back-Translation (Literary / Cultural)",
    block2Focus:
      "Literary, philosophical, or cultural prose (45th BCS Russell / নৌকা বাইচ register).",
    block3Title: "Bangla Freehand Rotation (002)",
    block3Genre: "bangla_freehand",
    block3Focus:
      "Rotate Wk A: ভাবসম্প্রসারণ · Wk B: সারমর্ম + সংলাপ · Wk C: গ্রন্থ সমালোচনা · Wk D: রচনা.",
    defaultMode: "back_translation",
  },
  {
    dayKey: "saturday",
    labelEn: "Saturday",
    labelBn: "শনিবার",
    block2Title: "Fresh E→B Journalistic + Promito Audit",
    block2Focus:
      "15m E→B academic/journalistic translation + 10m strict Bangla Academy Promito audit.",
    block3Title: "10m Pure Fluency Sprint + Weakest Rewrite",
    block3Genre: "dwcf_5m",
    block3Focus:
      "Zero dictionary lookup targeting ≥22 WPM, then rewrite this week's weakest prompt.",
    defaultMode: "e_to_b",
  },
  {
    dayKey: "sunday",
    labelEn: "Sunday (Mock)",
    labelBn: "রবিবার (মক)",
    block2Title: "Timed 25-Mark Passage + 7d/21d Error Review",
    block2Focus:
      "25m unseen B→E or E→B passage + spaced review of errors logged 7 & 21 days ago.",
    block3Title: "1,000w Timed Simulation (60m)",
    block3Genre: "essay_500",
    block3Focus:
      "Two 500w English essays (30m each) OR 500w English + 500w Bangla Rochona/Affairs.",
    defaultMode: "b_to_e",
  },
];

export function getDayKeyForLogicalDate(isoDate: string): DayTemplateKey {
  const dt = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return "monday";
  const day = dt.getUTCDay();
  const map: DayTemplateKey[] = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  return map[day] ?? "monday";
}

export const SIX_DIVERGENCE_TRAPS = [
  {
    id: 1,
    title: "Long SOV & Left-Branching Correlatives (যে... সে...)",
    trap: "Translating clause-by-clause in Bengali order, producing tangled modifiers or fragments.",
    fix: "Break–Translate–Rearrange: locate the sentence-final main verb first, lock English Subject + Verb + Object spine, then attach relative/participial clauses rightwards.",
    example:
      "যে নীতিমালাগুলো সরকার প্রণয়ন করেছে → The policies that the government has formulated...",
  },
  {
    id: 2,
    title: "Bengali Conjunct / Light Verbs (Noun + করা/দেওয়া/পাওয়া)",
    trap: "Mechanical do/make/give calques ('do observation', 'give emphasis').",
    fix: "Transposition (Vinay & Darbelnet): compress Noun + Light Verb into one crisp English verb.",
    example:
      "পর্যবেক্ষণ করা → observe | অবজ্ঞা করা → disregard | নিরসন করা → alleviate / resolve",
  },
  {
    id: 3,
    title: "Structural Divergence (NP + Postposition ↔ Transitive Verb)",
    trap: "Inserting redundant prepositions ('entered into the room', 'discussed about the crisis').",
    fix: "Dash (2013) Rule: English transitive verbs (enter, attend, discuss, emphasize, comprise) take direct Noun Phrases without prepositions.",
    example: "সংকট নিয়ে আলোচনা করা → discuss the crisis (NOT discuss about)",
  },
  {
    id: 4,
    title: "Thematic Divergence & Impersonal ja-Passives",
    trap: "Repetitive agentless calques ('To me it feels...', 'It is seen that...').",
    fix: "Modulation: convert oblique experiencers into active subjects (I believe, Observers note) and reframe ja-passives actively.",
    example:
      "সুদূর অতীতে এমনটা ছিল না, তা বলা বাহুল্য (45th BCS) → Needless to say, this was hardly the case in the distant past.",
  },
  {
    id: 5,
    title: "Zero Copula & Dummy Subjects (It is / There are)",
    trap: "Translating 'It is' or 'There is' mechanically into clunky Bangla ('সে হয়...', 'সেখানে আছে...').",
    fix: "Drop dummy subjects and present-tense copulas in E→B for natural Cholito cadence.",
    example:
      "There is none else like my mother → আমার মায়ের মতো কেউ নেই।",
  },
  {
    id: 6,
    title: "Proverbs, Metaphors & Literary Cadence",
    trap: "Literal translation stripping away tone ('who study ride in cars').",
    fix: "Equivalence: preserve the ethos gracefully in formal academic register.",
    example:
      "লেখাপড়া করে যে, গাড়ি ঘোড়া চড়ে সে (46th BCS) → education is merely a ladder to material affluence.",
  },
];

export const FIVE_PROMITO_RULES = [
  {
    rule: "1. অ-তৎসম শব্দে হ্রস্ব ই-কার (ি) ও উ-কার (ু)",
    detail:
      "তদ্ভব, দেশি, বিদেশি, ভাষা/জাতি ও -আলি প্রত্যয়যুক্ত শব্দে সর্বদা ই-কার হবে।",
    wrong: "সরকারী, বাঙ্গালী, একাডেমী, ইংরেজী, বাড়ী, সোনালী",
    right: "সরকারি, বাঙালি, একাডেমি, ইংরেজি, বাড়ি, সোনালি",
  },
  {
    rule: "2. রেফ (র্)-এর পর ব্যঞ্জনবর্ণের দ্বিত্ব বর্জন",
    detail: "রেফের পর কখনোই একই ব্যঞ্জনবর্ণ দুবার লেখা যাবে না।",
    wrong: "ধর্ম্ম, কর্ম্ম, কার্য্য, সূর্য্য, শর্ত্ত",
    right: "ধর্ম, কর্ম, কার্য, সূর্য, শর্ত",
  },
  {
    rule: "3. অব্যয়ের শেষে বিসর্গ (ঃ) বর্জন",
    detail: "শব্দের শেষে পদান্ত বিসর্গ (ঃ) ব্যবহার করা যাবে না।",
    wrong: "মূলতঃ, প্রধানতঃ, সাধারণতঃ, কার্যতঃ, প্রায়শঃ",
    right: "মূলত, প্রধানত, সাধারণত, কার্যত, প্রায়শ",
  },
  {
    rule: "4. বিদেশি বা অ-তৎসম শব্দে মূর্ধন্য 'ণ' ও 'ষ' নয়",
    detail: "বিদেশি ও অ-তৎসম শব্দে সর্বদা দন্ত্য 'ন' ও 'স'/'শ' ব্যবহৃত হবে।",
    wrong: "কর্ণার, গবর্ণমেন্ট, ফটোষ্ট্যাট, পোষাক",
    right: "কর্নার, গভর্নমেন্ট, ফটোস্ট্যাট, পোশাক",
  },
  {
    rule: "5. কি বনাম কী, -নি যুক্ত ও না আলাদা",
    detail:
      "হ্যাঁ/না উত্তরে 'কি', বিস্তারিত প্রশ্নে 'কী'; ক্রিয়ার সাথে '-নি' যুক্ত এবং 'না' পৃথক থাকবে।",
    wrong: "কী যাবে? / করে নি / যাবেনা",
    right: "তুমি কি যাবে? / কী কারণে? / করেনি / যাবে না",
  },
];

export interface GenreBlueprintMeta {
  id: WritingGenre;
  label: string;
  subjectCode: WritingSubjectCode;
  marks: number;
  timeBudgetMin: number;
  wordMin: number;
  wordMax: number;
  workflowLabel: string;
  rules: string[];
  prompts: string[];
}

export const GENRE_BLUEPRINTS: GenreBlueprintMeta[] = [
  {
    id: "focus_250",
    label: "250w Toulmin Focus Paragraph",
    subjectCode: "003",
    marks: 15,
    timeBudgetMin: 25,
    wordMin: 220,
    wordMax: 280,
    workflowLabel: "3m Outline + 18m Draft + 4m Error Sweep",
    rules: [
      "Open with a sharp analytical Topic Claim.",
      "Cite 1 verified Late-2026 stat or Constitutional Article as Grounds.",
      "Articulate the Warrant (how/why evidence causes outcome) + Qualifier.",
    ],
    prompts: [
      "[Day-1 Baseline] Bangladesh's Extended 2029 LDC Graduation: Reform Opportunity or Complacency Trap?",
      "Non-Performing Loans (32.8%) and Banking Governance: Structural Bottlenecks to Macroeconomic Stability.",
      "Labour Migration as a Human Right vs. Remittance Sustainability ($35.59bn FY26).",
    ],
  },
  {
    id: "essay_500",
    label: "500w Analytical Essay (46th–47th BCS)",
    subjectCode: "003",
    marks: 25,
    timeBudgetMin: 30,
    wordMin: 475,
    wordMax: 525,
    workflowLabel: "4m PESTEL-C Outline + 23m Draft (22 WPM) + 3m Sweep",
    rules: [
      "5-Paragraph Model: Intro (70–80w) → 3 Toulmin Body Paragraphs (115–120w each) → Conclusion (65–75w).",
      "Honor 475–525w closely; zero decorative guidebook openings.",
      "Use PESTEL-C lenses to select your strongest 3 analytical dimensions.",
    ],
    prompts: [
      "[47th BCS] Digital Divide: Causes, Consequences, and Bridging Pathways in Bangladesh.",
      "[47th BCS] Labour Migration as a Human Right: Policy Imperatives for Bangladesh.",
      "[46th BCS] Risks in RMG Entrepreneurship in Bangladesh and Post-2029 Export Diversification.",
      "[46th BCS] Blue Economy and Quality Education for Sustainable Development.",
    ],
  },
  {
    id: "dwcf_5m",
    label: "5-Min DWCF / 10-Min Fluency Sprint",
    subjectCode: "003",
    marks: 10,
    timeBudgetMin: 5,
    wordMin: 90,
    wordMax: 160,
    workflowLabel: "5m–10m Uninterrupted Draft → Self-Audit → Error Coding",
    rules: [
      "Write continuously without dictionary lookup or mid-sentence erasing.",
      "Shorter daily bursts produce fewer errors and higher syntactic complexity (Hartshorn et al., d=1.26).",
      "Audit exclusively for your Personal Top 5 recurring errors afterward.",
    ],
    prompts: [
      "Why does Bangladesh's 6.9% tax-to-GDP ratio constrain public investment in Art. 17 education?",
      "Evaluate how climate vulnerability (Art. 18A) reshapes agricultural transformation.",
      "Explain why passive guidebook memorization fails under dual-examiner BCS marking.",
    ],
  },
  {
    id: "summary_comment",
    label: "Title + 100w Summary + 50w Comment",
    subjectCode: "003",
    marks: 20,
    timeBudgetMin: 15,
    wordMin: 135,
    wordMax: 165,
    workflowLabel: "Map 5–6 Ideas → 85–100w 3rd-Person Summary → 45–50w Comment",
    rules: [
      "Title (3m) + 100w Summary (10m) + 50w Analytical Comment (7m).",
      "Zero verbatim sentence copying, zero passage stats/examples, zero 'I think' in summary.",
      "Use objective third-person paraphrase throughout the summary paragraph.",
    ],
    prompts: [
      "Summarize today's Daily Star / Prothom Alo editorial with a sharp Title, 95w Summary & 50w Comment.",
      "[47th BCS Style] Compress an opinion column on AI governance and digital sovereignty into Title + 100w + 50w.",
    ],
  },
  {
    id: "post_editorial",
    label: "Post-Editorial Feature + Forwarding Note",
    subjectCode: "003",
    marks: 20,
    timeBudgetMin: 25,
    wordMin: 300,
    wordMax: 380,
    workflowLabel: "Compact 4-Line Forwarding Note → Headline + Byline → 300–350w Op-Ed",
    rules: [
      "Left page: 4–5 line formal forwarding note to The Editor (e.g., The Daily Star, Dhaka-1215).",
      "Right page: Centered Headline + Byline + 300–350w op-ed answering EVERY sub-question explicitly.",
      "Maintain authoritative, evidence-grounded journalistic voice.",
    ],
    prompts: [
      "[47th BCS] Is AI a threat or a colonial tool, and how can developing nations decolonize AI?",
      "Urban air pollution, wetland encroachment, and enforcing Constitutional Art. 18A in Dhaka.",
    ],
  },
  {
    id: "bangla_freehand",
    label: "Bangla Freehand (002)",
    subjectCode: "002",
    marks: 20,
    timeBudgetMin: 25,
    wordMin: 180,
    wordMax: 500,
    workflowLabel: "ভাবসম্প্রসারণ (3 Para) / সারমর্ম / সংলাপ / গ্রন্থ সমালোচনা / রচনা",
    rules: [
      "ভাবসম্প্রসারণ: ঠিক ৩টি অনুচ্ছেদ (মূলভাব → সম্প্রসারণ ২–৩টি উদাহরণসহ → উপসংহার)।",
      "চিঠি/প্রতিবেদনে নিজ নামের বদলে 'ক' / 'খ' ব্যবহার করুন; কল্পিত তথ্য দেবেন না।",
      "বাংলা একাডেমি প্রমিত বানান ও চলিত রীতি কঠোরভাবে বজায় রাখুন।",
    ],
    prompts: [
      "[৪৬তম বিসিএস] সংলাপ: জুলাই ২০২৪ গণ-অভ্যুত্থানের গ্রাফিতি ও তরুণ প্রজন্মের নাগরিক চেতনা।",
      "ভাবসম্প্রসারণ: দুর্নীতি ও সুশাসনের অভাবে অর্থনৈতিক প্রবৃদ্ধি টেকসই হয় না।",
      "রচনা আউটলাইন + ২ অনুচ্ছেদ: বাংলাদেশের এলডিসি উত্তরণ বিলম্ব (২০২৯) ও রপ্তানি বহুমুখীকরণ।",
    ],
  },
  {
    id: "affairs_analytical",
    label: "BD & Intl Affairs Analytical (005 / 007)",
    subjectCode: "005",
    marks: 20,
    timeBudgetMin: 22,
    wordMin: 240,
    wordMax: 400,
    workflowLabel: "3-Line Intro → Subheaded Analysis + Table/Map → Policy Recommendation",
    rules: [
      "BD Affairs (20m Q): cap at 22.5 min; weave in Constitutional Articles (Arts. 15, 18A, 25, 27).",
      "Intl Affairs (15m Problem-Solving): Diagnosis → Key Actors & Interests → 3-Tier Diplomatic Strategy.",
      "Intl Conceptual Notes (4m): Definition → Theorist/Origin → Contemporary Example in 6.5 min.",
    ],
    prompts: [
      "[005 BD Affairs] Assess Bangladesh's macro-fiscal challenges (inflation, 32.8% NPLs, 6.9% tax-to-GDP) and institutional reform roadmap.",
      "[007 Intl Affairs] Problem-Solving: Managing Rohingya repatriation diplomacy amid shifting Myanmar and regional power dynamics.",
    ],
  },
];

export interface StarterTranslationPassage {
  id: string;
  title: string;
  register: string;
  examEcho: string;
  sourceEnglish: string;
  hintBn: string;
}

export const STARTER_TRANSLATION_PASSAGES: StarterTranslationPassage[] = [
  {
    id: "ldc-2029",
    title: "LDC Graduation Extension: Reform or Complacency?",
    register: "Economic Editorial",
    examEcho: "46th BCS RMG & Trade Register",
    sourceEnglish:
      "Although the United Nations General Assembly extended Bangladesh's graduation from the Least Developed Country category until November 2029, policymakers must not mistake a temporary reprieve for structural immunity. With ready-made garments still accounting for over four-fifths of merchandise exports, losing preferential market access without securing bilateral free-trade agreements would expose domestic industries to steep tariff barriers. True resilience requires broadening the export basket, curbing non-performing bank loans, and raising the chronically low tax-to-GDP ratio.",
    hintBn:
      "মূল ক্রিয়া ও 'Although' দিয়ে শুরু হওয়া অধীনস্থ বাক্যগুলো প্রমিত চলিত বাংলায় ভেঙে সাজান।",
  },
  {
    id: "plato-governance",
    title: "Institutional Integrity & Public Trust",
    register: "Governance & Banking",
    examEcho: "46th BCS Plato / Banking Register",
    sourceEnglish:
      "As classical political thinkers warned, the decay of public institutions rarely begins with an external invasion; rather, it sets in when oversight mechanisms yield to private expediency. When regulatory bodies overlook reckless lending or selective enforcement, financial distress ceases to be a technical anomaly and becomes a prolonged predicament that erodes citizens' trust in the rule of law. Sustainable recovery demands transparent accountability rather than cosmetic assurances.",
    hintBn:
      "'prolonged predicament', 'erodes trust', 'cosmetic assurances' — ভাবানুবাদ করুন, আক্ষরিক অনুবাদ নয়।",
  },
  {
    id: "russell-philosophy",
    title: "Reason, Doubt & Intellectual Humility",
    register: "Literary-Philosophical",
    examEcho: "45th BCS Bertrand Russell Register",
    sourceEnglish:
      "One of the persistent misfortunes of modern public debate is that certainty is frequently mistaken for wisdom, whereas measured doubt is dismissed as weakness. Those who refuse to examine their own assumptions rarely pause to ask whether inherited prejudices have blinded them to plain evidence. Civilized progress depends not upon shouting louder than one's opponents, but upon cultivating the patience to test every belief against verifiable reality.",
    hintBn:
      "Russell-ধর্মী দার্শনিক গদ্য: 'measured doubt', 'inherited prejudices' চলিত বাংলায় স্বাভাবিক ছন্দে আনুন।",
  },
  {
    id: "democratic-science",
    title: "Democratic Accountability & Scientific Temper",
    register: "Political Theory",
    examEcho: "47th BCS Political Philosophy Register",
    sourceEnglish:
      "Democracy and scientific inquiry share an essential procedural virtue: both treat present conclusions as provisional and subject to public scrutiny. Whenever dissent is silenced in the name of administrative convenience, errors compound unchecked until minor miscalculations escalate into systemic crises. Free expression, guaranteed under constitutional order, is therefore not an ornament of governance but its primary self-correcting mechanism.",
    hintBn:
      "'provisional', 'self-correcting mechanism', 'errors compound unchecked' — যথার্থ বাংলা প্রতিশব্দ ব্যবহার করুন।",
  },
  {
    id: "climate-art18a",
    title: "Climate Justice & Constitutional Stewardship",
    register: "Environment & Law",
    examEcho: "Art. 18A Focus Writing Register",
    sourceEnglish:
      "For a deltaic nation situated on the frontline of rising sea levels, environmental protection is inseparable from human survival and economic equity. Constitutional mandates pledging to safeguard biodiversity for future generations remain hollow if river encroachment and unplanned industrialization continue unabated. Integrating climate adaptation into local governance is no longer an optional charity; it is a binding legal and moral obligation.",
    hintBn:
      "'deltaic nation', 'river encroachment', 'binding obligation' — আইনি ও পরিবেশগত পরিভাষা মিলিয়ে নিন।",
  },
  {
    id: "digital-divide",
    title: "Bridging the Digital Divide Beyond Connectivity",
    register: "Tech & Policy",
    examEcho: "47th BCS Essay Register",
    sourceEnglish:
      "Expanding fiber-optic cables across rural districts solves only the visible half of the digital divide. Unless marginalized students acquire critical digital literacy, affordable devices, and localized educational content, high-speed networks will merely widen existing socio-economic disparities. Equitable technological transformation requires pairing physical infrastructure with sustained investment in public schooling and teacher training.",
    hintBn:
      "'merely widen disparities', 'digital literacy' — অহেতুক ইংরেজি শব্দ না রেখে প্রমিত বাংলায় লিখুন।",
  },
];

export const SENTENCE_COMBINING_DRILLS = [
  {
    id: "sc-1",
    technique: "Concessive Subordinate + Participial",
    choppy: [
      "Bangladesh received a three-year LDC graduation extension.",
      "Export concentration in RMG remains very high.",
      "Policymakers must accelerate trade diversification immediately.",
    ],
    model:
      "Although Bangladesh received a three-year LDC graduation extension, persistent export concentration in RMG compels policymakers to accelerate trade diversification immediately.",
  },
  {
    id: "sc-2",
    technique: "Relative Clause + Nominalized Contrast",
    choppy: [
      "Non-performing loans reached 32.8% in late 2026.",
      "This weakened commercial banks.",
      "Weakened banks cannot finance productive SMEs effectively.",
    ],
    model:
      "Non-performing loans, which reached 32.8% in late 2026, have weakened commercial banks, thereby undermining their capacity to finance productive SMEs.",
  },
  {
    id: "sc-3",
    technique: "Appositive + Constitutional Anchor",
    choppy: [
      "Article 18A of the Constitution mandates environmental protection.",
      "It binds the state to protect biodiversity.",
      "Urban river encroachment still continues unchecked.",
    ],
    model:
      "Despite Article 18A of the Constitution—a binding mandate to protect the environment and biodiversity—urban river encroachment continues largely unchecked.",
  },
  {
    id: "sc-4",
    technique: "Prepositional Spine + Result Clause",
    choppy: [
      "Many candidates memorize guidebook essays.",
      "Dual examiners penalize repetitive scripts.",
      "Candidates lose marks under strict comparative grading.",
    ],
    model:
      "Because dual examiners penalize repetitive scripts, candidates who rely on memorized guidebook essays routinely lose marks under comparative grading.",
  },
  {
    id: "sc-5",
    technique: "Active Modulation (Fixing Bangla Passive)",
    choppy: [
      "Observers have noticed a rise in remittance inflows.",
      "FY26 remittances reached $35.59 billion.",
      "Skilled migration policies still require urgent reform.",
    ],
    model:
      "Even though FY26 remittances surged to $35.59 billion, observers emphasize that skilled-migration policies still require urgent institutional reform.",
  },
];

export const PARALLEL_CORPORA_LINKS = [
  {
    name: "Banglapedia (EN ↔ BN)",
    urlEn: "https://en.banglapedia.org",
    urlBn: "https://bn.banglapedia.org",
    payoff: "Cultural, historical & heritage register (45th BCS নৌকা বাইচ style).",
  },
  {
    name: "The Daily Star (EN ↔ BN)",
    urlEn: "https://www.thedailystar.net/opinion",
    urlBn: "https://bangla.thedailystar.net",
    payoff: "Policy idioms, op-ed transitions & post-editorial features.",
  },
  {
    name: "Prothom Alo (BN ↔ EN)",
    urlEn: "https://en.prothomalo.com",
    urlBn: "https://www.prothomalo.com",
    payoff: "Journalistic Cholito Bangla & clean English editorial prose.",
  },
  {
    name: "Constitution of Bangladesh (bdlaws)",
    urlEn: "https://bdlaws.minlaw.gov.bd/act-367.html",
    urlBn: "https://bdlaws.minlaw.gov.bd/act-print-367.html",
    payoff: "Official parallel legal equivalence (আইনের শাসন ↔ rule of law).",
  },
  {
    name: "Bangladesh Economic Review (MoF)",
    urlEn: "https://mof.gov.bd",
    urlBn: "https://mof.gov.bd",
    payoff: "Dual-language macroeconomic terminology & verified indicators.",
  },
];

export const TWENTY_SIX_WEEK_PHASES = [
  {
    phase: "Phase 1: Foundation & Schema Building",
    weeks: "Weeks 1–4",
    weekRange: [1, 4] as [number, number],
    objective: "Build structural schemas via worked examples; diagnose Top 5 L1 errors.",
    translation: "Dissect 20 solved 35th–47th BCS passages (Break–Translate–Rearrange); 100w/day.",
    writing: "5–10m DWCF paragraphs (120–150w), Sentence Combining, Summary & Letter formats.",
    milestone: "Establish baseline Error Tally + calibrate exact words-per-page density.",
  },
  {
    phase: "Phase 2: Contrastive Fluency & Architecture",
    weeks: "Weeks 5–12",
    weekRange: [5, 12] as [number, number],
    objective: "Automate SOV↔SVO unpacking; transition to independent Toulmin prose.",
    translation: "4-Stage Back-Translation (3×/wk) + fresh Bangla editorials & Banglapedia (3×/wk).",
    writing: "250w daily Focus Writing + weekly timed 500w essay & Bangla ভাবসম্প্রসারণ/সংলাপ.",
    milestone: "Cut treatable [SVA]/[TNS]/[FRAG] error rate by ≥40%; build 300+ collocation cards.",
  },
  {
    phase: "Phase 3: Interleaved Synthesis & Speed",
    weeks: "Weeks 13–20",
    weekRange: [13, 20] as [number, number],
    objective: "Mix genres & registers under strict exam timing (interleaving + fluency).",
    translation: "Rotate literary, philosophical, macroeconomic & diplomatic texts under 27-min limits.",
    writing: "Interleave 500w essays, Post-Editorials, Bangla রচনা, and BD/Intl Affairs 20m answers.",
    milestone: "Sustain ≥21.7 handwritten WPM legibly; peer-review 1 essay + 1 translation weekly.",
  },
  {
    phase: "Phase 4: Exam Simulation & Consolidation",
    weeks: "Weeks 21–26",
    weekRange: [21, 26] as [number, number],
    objective: "Lock in 4-hour physical & cognitive stamina; polish residual weak spots.",
    translation: "Full 55-min bilingual translation blocks from unseen mocks & 44th–47th BCS papers.",
    writing: "Two full 4-hour timed simulations weekly rotating Codes 003, 002, 005 & 007.",
    milestone: "Final 7 days: zero new essays; revise only Error Context Log, Living Data & Promito rules.",
  },
];

export const EXAM_HALL_CUTOFFS = [
  {
    code: "003",
    subject: "English Compulsory",
    totalTime: "240 min (200m)",
    rate: "1.20 min/mark",
    breakdown:
      "Comprehension & Grammar 75m · Title/Summary/Comment 15m · Post-Editorial 25m · Both Translations 55m · Two 500w Essays 60m (30m each) · Buffer 10m.",
  },
  {
    code: "002",
    subject: "Bangla Compulsory",
    totalTime: "240 min (200m)",
    rate: "1.20 min/mark",
    breakdown:
      "Part I Grammar/Lit 65m · ভাবসম্প্রসারণ + সারমর্ম 45m · E→B Translation 20m · Dialogue + Letter + Book Review 55m · রচনা (40m) 45m · Buffer 10m.",
  },
  {
    code: "005",
    subject: "Bangladesh Affairs",
    totalTime: "240 min (200m)",
    rate: "1.20 min/mark",
    breakdown:
      "Cap every 20-mark analytical question strictly at 22.5 minutes (225m total + 15m proofreading & map-labeling buffer).",
  },
  {
    code: "007",
    subject: "International Affairs",
    totalTime: "180 min (100m)",
    rate: "1.80 min/mark",
    breakdown:
      "10 Conceptual Notes (40m): 6.5m each (65m) · 3 Analytical Qs (45m): 26m each (78m) · 1 Problem-Solving (15m): 27m · Buffer 10m.",
  },
];
