export type SpeakingSessionMode =
  | "weekday_30m"
  | "day6_audio_lab"
  | "day7_interleaved"
  | "mvd_5m";

export type VivaDomainKey =
  | "personal_cadre"
  | "star_competency"
  | "home_district"
  | "constitution_liberation"
  | "economy_global"
  | "ethics_crisis"
  | "impromptu_speech";

export type SpeakingErrorCategory =
  | "sva_3rd_person"
  | "missing_plural"
  | "tense_shift"
  | "he_she_gender"
  | "missing_dummy_subject"
  | "preposition_article"
  | "wordy_bangla_idiom"
  | "prosody_fricatives"
  | "formulaic_chunk";

export type ScriptKind = "identity" | "star_story";

export interface NewspaperSpeakingCandidate {
  id: string;
  label: string;
  logDate: string;
  isToday: boolean;
  lang: "en" | "bn";
  title: string;
  source: string | null;
  themeTab: number | null;
  suggestedDomain: VivaDomainKey;
  collocations: string[];
  khataNoteSummary: string | null;
}

export function mapNewsThemeTabToVivaDomain(
  themeTab: number | null | undefined,
  fallback: VivaDomainKey
): VivaDomainKey {
  if (
    themeTab === 1 ||
    themeTab === 3 ||
    themeTab === 4 ||
    themeTab === 5 ||
    themeTab === 7
  ) {
    return "economy_global";
  }
  if (themeTab === 2 || themeTab === 9 || themeTab === 10) {
    return "constitution_liberation";
  }
  if (themeTab === 6 || themeTab === 8) {
    return "ethics_crisis";
  }
  return fallback;
}

export type CompetencyCategory =
  | "identity"
  | "leadership"
  | "teamwork_conflict"
  | "problem_solving"
  | "adaptability"
  | "fixing_mistake";

export interface VivaPersonalProfile {
  honorsSubject: string;
  degreeTitle: string;
  homeDistrict: string;
  firstCadre: string;
  secondCadre: string;
}

export const DEFAULT_VIVA_PROFILE: VivaPersonalProfile = {
  honorsSubject: "",
  degreeTitle: "",
  homeDistrict: "",
  firstCadre: "",
  secondCadre: "",
};

export const SPACED_INTERVAL_DAYS = [1, 3, 7, 21, 60] as const;

export const ERROR_CATEGORY_LABELS: Record<
  SpeakingErrorCategory,
  { labelEn: string; labelBn: string }
> = {
  sva_3rd_person: {
    labelEn: "3rd-Person -s / Verb Agreement",
    labelBn: "Verb-এর শেষে -s বা am/is/are বাদ পড়া",
  },
  missing_plural: {
    labelEn: "Missing Plural (-s after many/several)",
    labelBn: "many/several-এর পর বহুবচন (-s) বাদ পড়া",
  },
  tense_shift: {
    labelEn: "Tense Shift / Past after 'to'",
    labelBn: "Tense অদলবদল বা 'to'-এর পর Past ফর্ম",
  },
  he_she_gender: {
    labelEn: "He / She Pronoun Swap",
    labelBn: "He / She সর্বনাম গুলিয়ে ফেলা",
  },
  missing_dummy_subject: {
    labelEn: "Missing 'It / There' Subject",
    labelBn: "বাক্যের শুরুতে It / There বাদ পড়া",
  },
  preposition_article: {
    labelEn: "Bangla-Transfer Preposition / Article",
    labelBn: "বাংলা থেকে আক্ষরিক Preposition বা a/an/the ভুল",
  },
  wordy_bangla_idiom: {
    labelEn: "Wordy / Literal Bangla Phrasing",
    labelBn: "বাংলা থেকে সরাসরি অনুবাদ (অস্বাভাবিক ইংরেজি)",
  },
  prosody_fricatives: {
    labelEn: "Word Stress & /f, v, z, th/ Sound",
    labelBn: "শব্দের জোর (Stress) ও /f, v, z, th/ উচ্চারণ",
  },
  formulaic_chunk: {
    labelEn: "Officer Phrase / Rescue Chunk",
    labelBn: "অফিসার-সুলভ বাক্যের ফ্রেম ও ফ্রেজ",
  },
};

export const VIVA_DOMAIN_LABELS: Record<
  VivaDomainKey,
  { labelEn: string; labelBn: string }
> = {
  personal_cadre: {
    labelEn: "Personal Profile & Cadre Choice",
    labelBn: "নিজের পরিচয় ও ক্যাডার পছন্দ",
  },
  star_competency: {
    labelEn: "STAR Competency Behavioral Story",
    labelBn: "STAR দক্ষতা ও বাস্তব অভিজ্ঞতা",
  },
  home_district: {
    labelEn: "Home District & Local Reality",
    labelBn: "নিজ জেলা ও স্থানীয় চ্যালেঞ্জ",
  },
  constitution_liberation: {
    labelEn: "Liberation War, Constitution & Admin",
    labelBn: "মুক্তিযুদ্ধ, সংবিধান ও প্রশাসন",
  },
  economy_global: {
    labelEn: "Economy, LDC 2029 & Global Affairs",
    labelBn: "অর্থনীতি, এলডিসি ২০২৯ ও আন্তর্জাতিক",
  },
  ethics_crisis: {
    labelEn: "Ethics, Governance & Field Dilemma",
    labelBn: "নৈতিকতা, সুশাসন ও মাঠ পর্যায়ের সংকট",
  },
  impromptu_speech: {
    labelEn: "60s Impromptu & Unknowns",
    labelBn: "তাৎক্ষণিক ৬০ সেকেন্ড বক্তৃতা",
  },
};

export interface SpeakingPhaseSpec {
  phaseNumber: 1 | 2 | 3 | 4;
  title: string;
  shortTitle: string;
  monthsLabel: string;
  dayStart: number;
  dayEnd: number;
  defaultRung: number;
  defaultEngine: "gemini_live_mobile" | "ai_studio_live_webcam";
  targetWpm: string;
  minutesSplit: {
    warmup: number;
    shadow: number;
    live: number;
    neon: number;
  };
  focusEn: string;
  focusBn: string;
  humanTransferRule: string;
}

export const SPEAKING_PHASES: readonly SpeakingPhaseSpec[] = [
  {
    phaseNumber: 1,
    title: "Phase 1: Fluency De-Blocking & Rhythm Calibration",
    shortTitle: "Phase 1 • De-Blocking",
    monthsLabel: "Months 1–2",
    dayStart: 1,
    dayEnd: 60,
    defaultRung: 1,
    defaultEngine: "gemini_live_mobile",
    targetWpm: "85–100 WPM",
    minutesSplit: { warmup: 3, shadow: 5, live: 14, neon: 6 },
    focusEn:
      "Break the introvert freeze privately in Mobile Gemini Live. Speak 3/2/1 on familiar personal, district & daily topics without stopping mid-sentence. Fix only your top 2 grammar slips.",
    focusBn:
      "সম্পূর্ণ নিরিবিলিতে ফোন ইয়ারফোনে কথা বলার জড়তা কাটান। মাঝপথে না থেমে ৩/২/১ স্পিকিং করুন এবং কেবল সেরা ২–৩টি গ্রামার ভুল ঠিক করুন।",
    humanTransferRule: "100% Private Sanctuary (Earphones, Zero Eyes)",
  },
  {
    phaseNumber: 2,
    title: "Phase 2: Closed-Book BCS Briefings & 15-STAR Armor",
    shortTitle: "Phase 2 • CLIL & STAR",
    monthsLabel: "Months 3–5",
    dayStart: 61,
    dayEnd: 150,
    defaultRung: 3,
    defaultEngine: "gemini_live_mobile",
    targetWpm: "100–115 WPM",
    minutesSplit: { warmup: 3, shadow: 3, live: 16, neon: 6 },
    focusEn:
      "Close your BCS book after studying and brief Gemini Live for 2m in English (Constitution, Economy, IA), then answer 8–10m follow-ups. Build your 4 Identity & 15 STAR cards.",
    focusBn:
      "প্রতিদিন বিসিএস পড়া শেষে বই বন্ধ করে ২ মিনিট ইংরেজিতে মূল বিষয় বলুন এবং ৮–১০ মিনিট প্রশ্নের উত্তর দিন। নিজের ৪টি পরিচয় ও ১৫টি STAR গল্পের বুলেট সাজিয়ে ফেলুন।",
    humanTransferRule: "Private Live + Structured 4-Bullet Identity/STAR Vault",
  },
  {
    phaseNumber: 3,
    title: "Phase 3: Analytical Defense, Webcam & First Human Transfer",
    shortTitle: "Phase 3 • Webcam & SIT",
    monthsLabel: "Months 6–8",
    dayStart: 151,
    dayEnd: 240,
    defaultRung: 4,
    defaultEngine: "ai_studio_live_webcam",
    targetWpm: "110–122 WPM",
    minutesSplit: { warmup: 3, shadow: 2, live: 17, neon: 6 },
    focusEn:
      "Move to Desktop Google AI Studio Live with Webcam ON. Defend 1st/2nd cadre choice, solve upazila crisis cases, handle sudden Bangla↔English switches, and do 1 friendly peer mock/month.",
    focusBn:
      "ল্যাপটপে Webcam চালু করে AI Studio Live-এ যান। ক্যাডার পছন্দ যুক্তিসহ ব্যাখ্যা, মাঠ পর্যায়ের সংকট সমাধান, হুট করে বাংলা↔ইংরেজি সুইচ এবং মাসে ১টি বন্ধুর সাথে মক ভাইভা দিন।",
    humanTransferRule: "Webcam Posture + 1 Live Human Peer Mock / Month",
  },
  {
    phaseNumber: 4,
    title: "Phase 4: Full 3-Member BPSC Board & Agargaon Readiness",
    shortTitle: "Phase 4 • Full Boardroom",
    monthsLabel: "Months 9–10",
    dayStart: 241,
    dayEnd: 300,
    defaultRung: 5,
    defaultEngine: "ai_studio_live_webcam",
    targetWpm: "110–130 WPM",
    minutesSplit: { warmup: 3, shadow: 2, live: 17, neon: 6 },
    focusEn:
      "Run full 12m 3-member BPSC board simulations (2×/week in formal viva attire), practice 60s standing impromptu speeches, and complete 2 live human panel mocks/month.",
    focusBn:
      "সপ্তাহে ২ দিন ফরমাল ভাইভা পোশাকে ৩ সদস্যের বোর্ড সিমুলেশন, দাঁড়িয়ে ৬০ সেকেন্ড তাৎক্ষণিক বক্তৃতা এবং মাসে ২টি সরাসরি মানব বোর্ড মক ভাইভা দিন।",
    humanTransferRule: "Formal Attire + 2 Live Human Panel Mocks / Month",
  },
] as const;

export interface IntrovertRungSpec {
  rung: 1 | 2 | 3 | 4 | 5;
  titleEn: string;
  titleBn: string;
  monthsLabel: string;
  descEn: string;
  descBn: string;
}

export const INTROVERT_RUNGS: readonly IntrovertRungSpec[] = [
  {
    rung: 1,
    titleEn: "Rung 1 • Solo Voice Sanctuary",
    titleBn: "ধাপ ১ • নিরিবিলি ভয়েস প্র্যাকটিস",
    monthsLabel: "Month 1",
    descEn:
      "Private room, earphones, phone face-down. Speak 3/2/1 on familiar life & district topics without ever stopping mid-sentence.",
    descBn:
      "নিজের ঘরে একা ইয়ারফোন দিয়ে প্র্যাকটিস। কারো চোখের চাপ ছাড়া সহজ বিষয়ে থামা ছাড়া ৩/২/১ বলার অভ্যাস।",
  },
  {
    rung: 2,
    titleEn: "Rung 2 • Officer Rescue Frames",
    titleBn: "ধাপ ২ • অফিসার রেসকিউ ফ্রেম আয়ত্ত",
    monthsLabel: "Month 2",
    descEn:
      "Lock in the 5 polite rescue phrases so you never say 'umm' or panic when surprised by a question or an unknown fact.",
    descBn:
      "আটকে গেলে বা উত্তর না জানলে কীভাবে 'umm' না বলে ভদ্রভাবে সামাল দেবেন, সেই ৫টি রেসকিউ ফ্রেজ মুখস্থ নয়—অভ্যাসে আনুন।",
  },
  {
    rung: 3,
    titleEn: "Rung 3 • Syllabus CLIL & 15-STAR Armor",
    titleBn: "ধাপ ৩ • সিলেবাস ব্রিফিং ও ১৫টি STAR গল্প",
    monthsLabel: "Months 3–5",
    descEn:
      "Explain BCS chapters closed-book in English and pre-structure 4 Identity + 15 STAR stories as short 4-bullet cues.",
    descBn:
      "বিসিএস পড়া বই বন্ধ করে ইংরেজিতে বোঝানো এবং নিজের ৪টি পরিচয় ও ১৫টি STAR গল্প ৪টি ছোট বুলেটে তৈরি করে ফেলা।",
  },
  {
    rung: 4,
    titleEn: "Rung 4 • Webcam Lens & Friendly Peer Mock",
    titleBn: "ধাপ ৪ • ওয়েবক্যাম ও বন্ধুর সাথে মক ভাইভা",
    monthsLabel: "Months 6–8",
    descEn:
      "Turn ON Desktop AI Studio Webcam + handle sudden Bangla↔English switches + 1 low-stress 15m peer mock per month.",
    descBn:
      "কম্পিউটারে ওয়েবক্যাম চালু করে চোখের যোগাযোগ প্র্যাকটিস, বাংলা↔ইংরেজি সুইচ ও মাসে ১টি বন্ধুর সাথে ১৫ মি মক ভাইভা।",
  },
  {
    rung: 5,
    titleEn: "Rung 5 • Full BPSC Boardroom Simulation",
    titleBn: "ধাপ ৫ • পূর্ণাঙ্গ ৩-সদস্য বিপিএসসি বোর্ড মক",
    monthsLabel: "Months 9–10",
    descEn:
      "3-member skeptical board in formal attire 2×/week + 60s standing speech + 2 live human panel mocks per month before Agargaon.",
    descBn:
      "ফরমাল পোশাকে ৩ সদস্যের বোর্ড, দাঁড়িয়ে ৬০ সেকেন্ড বক্তৃতা ও মাসে ২টি লাইভ হিউম্যান মক ভাইভা—আগারগাঁওয়ের জন্য সম্পূর্ণ প্রস্তুত।",
  },
] as const;

export interface WeeklyRotationItem {
  dow: number; // 0=Sun..6=Sat
  dayName: string;
  studyLinkEn: string;
  vivaDomain: VivaDomainKey;
  suggestedTopicEn: string;
  suggestedMode: SpeakingSessionMode;
  whyEn: string;
}

export const WEEKLY_SPEAKING_ROTATION: readonly WeeklyRotationItem[] = [
  {
    dow: 0,
    dayName: "Sunday",
    studyLinkEn: "Bangladesh Affairs (History 1952–71, Constitution)",
    vivaDomain: "constitution_liberation",
    suggestedTopicEn:
      "Constitutional Supremacy (Article 7), Fundamental Rights & 1952–71 Legacy",
    suggestedMode: "weekday_30m",
    whyEn: "Turns today's BD Affairs reading into spoken BCS Viva recall.",
  },
  {
    dow: 1,
    dayName: "Monday",
    studyLinkEn: "International Affairs & Global Economy",
    vivaDomain: "economy_global",
    suggestedTopicEn:
      "Bangladesh LDC Graduation (Nov 24, 2029), EU GSP+ & Regional Diplomacy",
    suggestedMode: "weekday_30m",
    whyEn: "Practices calm 2–4 sentence policy synthesis under follow-ups.",
  },
  {
    dow: 2,
    dayName: "Tuesday",
    studyLinkEn: "Academic Honors Subject + Cadre Choice",
    vivaDomain: "personal_cadre",
    suggestedTopicEn:
      "Why My Academic Background Fits My 1st & 2nd BCS Cadre Preferences",
    suggestedMode: "weekday_30m",
    whyEn: "Defends degree-to-cadre switches logically without emotion.",
  },
  {
    dow: 3,
    dayName: "Wednesday",
    studyLinkEn: "Ethics, Values & Good Governance",
    vivaDomain: "ethics_crisis",
    suggestedTopicEn:
      "Handling Local Political Pressure & Sudden Upazila Flood Emergency by Rule",
    suggestedMode: "weekday_30m",
    whyEn: "Trains calm, rule-bound Grade-9 administrative decision-making.",
  },
  {
    dow: 4,
    dayName: "Thursday",
    studyLinkEn: "BD Economy, Climate, ICT + STAR Competency",
    vivaDomain: "star_competency",
    suggestedTopicEn:
      "Inflation, Banking/Climate Reform & 1 Concrete STAR Problem-Solving Story",
    suggestedMode: "weekday_30m",
    whyEn:
      "Pairs Page-20 Economy/Climate/ICT problem-solving with BPSC's April 2026 STAR framework.",
  },
  {
    dow: 5,
    dayName: "Friday",
    studyLinkEn: "Day 6 • Raw-Audio Prosody & Intelligibility Lab",
    vivaDomain: "home_district",
    suggestedTopicEn:
      "90-Second Unscripted Voice Memo: District Profile or STAR Story (.m4a)",
    suggestedMode: "day6_audio_lab",
    whyEn: "Targets /f, v, z, th/ fricatives & stress-timed rhythm directly.",
  },
  {
    dow: 6,
    dayName: "Saturday",
    studyLinkEn: "Day 7 • Interleaved Error Retrieval + 60s Standing Speech",
    vivaDomain: "impromptu_speech",
    suggestedTopicEn:
      "Interleaved 3-Week Rapid-Fire + 60-Second Standing Impromptu Speech",
    suggestedMode: "day7_interleaved",
    whyEn: "Mixes past topics & spaced errors so nothing fades by Month 10.",
  },
] as const;

export interface OfficerRescueFrame {
  id: string;
  functionTitleEn: string;
  functionTitleBn: string;
  frameText: string;
  whenToUseEn: string;
}

export const OFFICER_RESCUE_FRAMES: readonly OfficerRescueFrame[] = [
  {
    id: "sequential_3_step",
    functionTitleEn: "1. Three-Step Structure",
    functionTitleBn: "১. উত্তর ৩ ধাপে সাজানোর ফ্রেম",
    frameText:
      "Sir, I would approach this in three steps: first..., second..., and finally...",
    whenToUseEn:
      "Use for any policy, crisis, or administrative question so you never lose your thread.",
  },
  {
    id: "thinking_cushion",
    functionTitleEn: "2. 2-Second Thinking Cushion",
    functionTitleBn: "২. 'umm' না বলে ২ সেকেন্ড ভাবার ফ্রেম",
    frameText:
      "That is an important policy question, Sir. Looking at it from a practical field perspective...",
    whenToUseEn:
      "Replaces 'umm/err' while buying 2–3 seconds for your brain to organize.",
  },
  {
    id: "balanced_stance",
    functionTitleEn: "3. Balanced Non-Partisan Stance",
    functionTitleBn: "৩. নিরপেক্ষ ও ভারসাম্যপূর্ণ মতের ফ্রেম",
    frameText:
      "While there are genuine challenges regarding [X], the broader priority should be [Y] because...",
    whenToUseEn:
      "Keeps you calm, objective, and non-emotional on controversial topics.",
  },
  {
    id: "star_bridge",
    functionTitleEn: "4. STAR Behavioral Bridge",
    functionTitleBn: "৪. STAR অভিজ্ঞতা বলার ফ্রেম",
    frameText:
      "In that situation, my specific responsibility was to... I took two concrete actions..., which resulted in...",
    whenToUseEn:
      "Answers BPSC's competency probes (leadership, teamwork, fixing mistakes).",
  },
  {
    id: "honest_unknown",
    functionTitleEn: "5. Graceful 'I Don't Know' Shield",
    functionTitleBn: "৫. উত্তর না জানলে ভদ্রভাবে স্বীকারের ফ্রেম",
    frameText:
      "Sorry Sir, I cannot recall the exact figure right now, though I know the core mechanism—I will certainly read up on it.",
    whenToUseEn:
      "Kills 50% of Viva panic: boards respect honesty over bluffing!",
  },
] as const;

export interface VivaScriptTemplate {
  slotCode: string;
  scriptKind: ScriptKind;
  competencyCategory: CompetencyCategory;
  title: string;
  labels: [string, string, string, string];
  placeholders: [string, string, string, string];
}

export const VIVA_SCRIPT_TEMPLATES: readonly VivaScriptTemplate[] = [
  {
    slotCode: "id_intro_45s",
    scriptKind: "identity",
    competencyCategory: "identity",
    title: "1. My 30–45s Crisp Self-Introduction",
    labels: [
      "Opening (Name + Home District)",
      "Academic Background (Degree + Key Focus)",
      "Key Strength / Practical Experience",
      "Closing Cadre Motivation (1 line)",
    ],
    placeholders: [
      "e.g. Sir, I am [Name] from [District].",
      "e.g. I completed B.Sc. in [Subject] from [University].",
      "e.g. Coordinated departmental seminar / community tutoring.",
      "e.g. Seeking to serve at field level through BCS Admin.",
    ],
  },
  {
    slotCode: "id_cadre_1st_2nd",
    scriptKind: "identity",
    competencyCategory: "identity",
    title: "2. 1st & 2nd Cadre Choice Logic (+ Field Switch)",
    labels: [
      "Why 1st Choice Cadre (Practical Scope)",
      "How My Degree Connects (Even if Switching)",
      "Why 2nd Choice Cadre (Logical Fit)",
      "Commitment to Rule-Bound Public Service",
    ],
    placeholders: [
      "e.g. Field coordination, land & disaster management in Admin.",
      "e.g. Quantitative & analytical training helps monitor public funds.",
      "e.g. Law & order / revenue transparency aligns with 2nd choice.",
      "e.g. Ready to serve diligently in any rural posting.",
    ],
  },
  {
    slotCode: "id_home_district",
    scriptKind: "identity",
    competencyCategory: "identity",
    title: "3. Home District Profile & 2 Realistic Fixes",
    labels: [
      "Economy & Notable Heritage / Figures",
      "Key Local Bottleneck #1 + Fix",
      "Key Local Bottleneck #2 + Fix",
      "1 Verified Local Fact / River / Industry",
    ],
    placeholders: [
      "e.g. Agro-processing, remittance hub, Liberation War sector.",
      "e.g. Seasonal river erosion -> embankment & dredging audit.",
      "e.g. Youth skill mismatch -> upazila technical training links.",
      "e.g. Key GI product / river / historical landmark.",
    ],
  },
  {
    slotCode: "id_honors_major",
    scriptKind: "identity",
    competencyCategory: "identity",
    title: "4. Academic Subject in Simple Officer English",
    labels: [
      "Plain 1-Line Explanation of My Subject",
      "2 Core Concepts Linked to Governance",
      "Favorite Course / Thesis / Project",
      "60s Impromptu Angle if Asked Unexpectedly",
    ],
    placeholders: [
      "e.g. How my discipline solves real resource/tech problems.",
      "e.g. Data-driven policy evaluation & cost-benefit checks.",
      "e.g. Final-year project in simple non-jargon terms.",
      "e.g. How this subject helps digital public service delivery.",
    ],
  },
  // 15 STAR Competency Stories (3 per BPSC April 2026 category)
  ...(["leadership", "teamwork_conflict", "problem_solving", "adaptability", "fixing_mistake"] as const).flatMap(
    (cat) => {
      const catNames: Record<string, string> = {
        leadership: "Leadership",
        teamwork_conflict: "Teamwork & Conflict",
        problem_solving: "Problem-Solving",
        adaptability: "Adaptability",
        fixing_mistake: "Fixing a Mistake",
      };
      return [1, 2, 3].map((idx): VivaScriptTemplate => ({
        slotCode: `star_${cat}_${idx}`,
        scriptKind: "star_story",
        competencyCategory: cat,
        title: `${catNames[cat]} Story #${idx}`,
        labels: [
          "S • Situation (Where & What)",
          "T • My Specific Responsibility",
          "A • 2 Concrete Actions I Took",
          "R • Measured Outcome / Lesson",
        ],
        placeholders: [
          "e.g. Final-year lab team missed deadline 3 days before review.",
          "e.g. Responsible for coordinating data & final slides.",
          "e.g. Split tasks into 12h milestones; ran 20m check-in.",
          "e.g. Submitted on time; scored A; learned early buffer.",
        ],
      }));
    }
  ),
];

export const UNSEEN_BENCHMARK_PROMPTS: readonly string[] = [
  "Introduce yourself concisely and explain why you chose your first BCS cadre preference.",
  "Why does Bangladesh's deferred LDC graduation to November 24, 2029 require urgent export and banking reforms?",
  "If a local influential figure pressures you to bend a relief-distribution rule during a flood, what exact steps will you take?",
  "Describe one mistake or difficult setback from university life and how you resolved it (STAR).",
  "How can digital public services reduce corruption and delays at the upazila level?",
  "What are the two biggest economic bottlenecks in your home district, and how would you address them?",
] as const;

export const MONTHLY_SPEAKING_TARGETS = [
  {
    key: "wpm",
    label: "1. Speech Rate (2-Min Unseen Clip)",
    m0: "65–80 WPM",
    m3: "95–108 WPM",
    m6: "108–118 WPM",
    m10: "110–130 WPM (Crisp Officer)",
  },
  {
    key: "pauses",
    label: "2. Long Mid-Clause Pauses (>2 sec)",
    m0: "8–12+ freezes",
    m3: "4–6 freezes",
    m6: "2–3 freezes",
    m10: "0–2 freezes per 2 min",
  },
  {
    key: "fillers",
    label: "3. 'Umm / Uhh' Fillers & Restarts / Min",
    m0: "10–14 / min",
    m3: "< 8 / min",
    m6: "< 6 / min",
    m10: "< 6 / min (Ideal < 4, silent breath)",
  },
  {
    key: "accuracy",
    label: "4. Error-Free Independent Clauses (%)",
    m0: "35%–45%",
    m3: "55%–62%",
    m6: "65%–72%",
    m10: "75%+ steady grammar",
  },
  {
    key: "humanMocks",
    label: "5. Live Human Peer / Panel Mock Vivas",
    m0: "0 (AI Sanctuary)",
    m3: "0 (Rung 3 STAR)",
    m6: "1 / month (Rung 4)",
    m10: "2 / month (4 total in M9–10)",
  },
] as const;

export interface SpeakingCampaignInfo {
  isPreCampaign: boolean;
  daysUntilStart: number;
  campaignDay: number;
  phase: SpeakingPhaseSpec;
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

export function computeSpeakingCampaignPhase(
  campaignStartDate: string,
  todayLogical: string
): SpeakingCampaignInfo {
  const diff = diffDaysIso(campaignStartDate, todayLogical);

  if (diff < 0) {
    return {
      isPreCampaign: true,
      daysUntilStart: Math.abs(diff),
      campaignDay: 0,
      phase: SPEAKING_PHASES[0],
    };
  }

  const campaignDay = diff + 1;
  const phase =
    SPEAKING_PHASES.find(
      (p) => campaignDay >= p.dayStart && campaignDay <= p.dayEnd
    ) ?? SPEAKING_PHASES[SPEAKING_PHASES.length - 1];

  return {
    isPreCampaign: false,
    daysUntilStart: 0,
    campaignDay,
    phase,
  };
}

export interface SpeakingDailyLogDTO {
  logDate: string;
  sessionMode: SpeakingSessionMode;
  comfortRung: number;
  vivaDomain: VivaDomainKey;
  topicTitle: string | null;
  threeBulletCues: string[];
  spacedErrorsReviewed: number;
  rescueFrameId: string | null;
  warmupDone: boolean;
  shadowingSource: string;
  shadowingPasses: number;
  shadowingSecs: number;
  shadowingDone: boolean;
  engineSurface: string;
  monologue321Done: boolean;
  liveVivaQaDone: boolean;
  webcamPostureActive: boolean;
  banglaSwitchHandled: boolean;
  standingImpromptu60sDone: boolean;
  speakingDurationSecs: number;
  speakingDone: boolean;
  neonAuditDone: boolean;
  spokenRepairs3xDone: boolean;
  vivaSubstanceNote: string | null;
  rawAudioUploadedDone: boolean;
  prosodyStressNotes: string | null;
  asrMismatchCheckDone: boolean;
}

export interface SpeakingErrorItemDTO {
  id: string;
  createdLogDate: string;
  errorCategory: SpeakingErrorCategory;
  originalSlip: string;
  selfRepairHint: string | null;
  officerUpgrade: string;
  whyReason: string | null;
  intervalStage: number;
  nextDueLogDate: string;
  timesSpoken3x: number;
  isMastered: boolean;
  lastPracticedDate: string | null;
}

export interface VivaScriptDTO {
  slotCode: string;
  scriptKind: ScriptKind;
  competencyCategory: CompetencyCategory;
  title: string;
  cueSituation: string;
  cueTask: string;
  cueActions: string;
  cueResult: string;
  rehearsedCount: number;
  lastRehearsedDate: string | null;
}

export interface SpeakingBenchmarkDTO {
  id: string;
  benchmarkMonth: string;
  benchmarkDate: string;
  promptUsed: string;
  totalWords2Min: number | null;
  speechRateWpm: number | null;
  midClausePauses2s: number | null;
  fillersPerMin: number | null;
  errorFreeClausePct: number | null;
  humanMocksCompletedThisMonth: number;
  comfortScore1To5: number | null;
  notes: string | null;
}

export interface SpeakingStatsDTO {
  totalSessionsCompleted: number;
  estimatedSpeakingHours: number;
  totalDueErrors: number;
  totalActiveErrors: number;
  totalMasteredErrors: number;
  starStoriesCompleted: number;
  identityCardsCompleted: number;
  latestWpm: number | null;
  latestErrorFreePct: number | null;
  totalHumanMocks: number;
}

export interface SpeakingWorkspacePayload {
  todayLogical: string;
  campaign: SpeakingCampaignInfo;
  vivaProfile: VivaPersonalProfile;
  weeklySuggestion: WeeklyRotationItem;
  rescueFrameOfDay: OfficerRescueFrame;
  dailyLog: SpeakingDailyLogDTO;
  dueErrors: SpeakingErrorItemDTO[];
  allErrors: SpeakingErrorItemDTO[];
  scripts: VivaScriptDTO[];
  benchmarks: SpeakingBenchmarkDTO[];
  newspaperTopics: NewspaperSpeakingCandidate[];
  constitutionTopics?: Array<{
    unitNumber: number;
    titleEn: string;
    articleKeys: string[];
    summaryEn: string;
  }>;
  topicAutoFilledFromNewspaper: boolean;
  todayNewspaperTitle: string | null;
  todayActiveVocabWords: string[];
  stats: SpeakingStatsDTO;
}

export interface ParsedSpeakingAuditImport {
  vivaSubstanceNote: string;
  errors: Array<{
    errorCategory: SpeakingErrorCategory;
    originalSlip: string;
    selfRepairHint: string;
    officerUpgrade: string;
    whyReason: string;
  }>;
}
