import type { VivaDayKey, VivaPhaseNumber, VivaSettingsDTO } from "./types";

export const VIVA_PHASES: Array<{
  phase: VivaPhaseNumber;
  title: string;
  months: string;
  weeks: string;
  minutesPerDay: number;
  totalHours: number;
  focus: string;
}> = [
  {
    phase: 1,
    title: "Phase 1: Phonetic Defossilization & Grammar Cleanup",
    months: "Months 1–2",
    weeks: "Weeks 1–8",
    minutesPerDay: 45,
    totalHours: 36,
    focus:
      "Halt Bengali-L1 sound swaps (/f, v, θ, ð, z, ʒ/), fix preposition/article slips, run Yoodli #1 baseline & 5m cyclic sighing.",
  },
  {
    phase: 2,
    title: "Phase 2: Fluency Proceduralization & 4-Pillar Architecture",
    months: "Months 3–4",
    weeks: "Weeks 9–16",
    minutesPerDay: 60,
    totalHours: 48,
    focus:
      "Build keyword-bullet Four-Pillar Dossier, run 4/3/2 fluency loops + PowerPoint Web Speaker Coach (125–150 WPM).",
  },
  {
    phase: 3,
    title: "Phase 3: High-Pressure AI Panel & Public Exposure",
    months: "Months 5–6",
    weeks: "Weeks 17–24",
    minutesPerDay: 75,
    totalHours: 60,
    focus:
      "15m bilingual 3-member AI boards, Viva Compression (2m→90s→45s), 3-3-3 gaze, Toastmasters guest visits & Friday peer panels.",
  },
  {
    phase: 4,
    title: "Phase 4: Full-Dress Human Mock Vivas & Peak Readiness",
    months: "Months 7–8",
    weeks: "Weeks 25–32",
    minutesPerDay: 90,
    totalHours: 72,
    focus:
      "Dress-rehearsal 3–5 human mock vivas, 20m muted/audio video audits, Yoodli #4 & #5, and 14-day Agargaon countdown.",
  },
];

export const VIVA_WEEKLY_ROUTINE: Array<{
  dayKey: VivaDayKey;
  label: string;
  morningBlock: string;
  eveningBlock: string;
}> = [
  {
    dayKey: "monday",
    label: "Monday (Phonetics + Fluency)",
    morningBlock:
      "15m Microsoft Reading Coach / ELSA minimal pairs or shadowing.",
    eveningBlock:
      "30–45m 4/3/2 or 2m→90s→45s drill + AI transcript audit + 5m cyclic sighing.",
  },
  {
    dayKey: "tuesday",
    label: "Tuesday (Board + Webcam)",
    morningBlock: "10m Dossier bullet rehearsal aloud.",
    eveningBlock:
      "25m 3-member AI board (3-3-3 gaze) + 20m PowerPoint Web Speaker Coach.",
  },
  {
    dayKey: "wednesday",
    label: "Wednesday (Phonetics + Fluency)",
    morningBlock:
      "15m Reading Coach on custom biodata/LDC passage or shadowing.",
    eveningBlock:
      "30–45m 4/3/2 fluency cycle + Prompt 2/3 grammar audit + 5m cyclic sighing.",
  },
  {
    dayKey: "thursday",
    label: "Thursday (Board + Webcam)",
    morningBlock: "10m Current Affairs Flash Sheet oral summary.",
    eveningBlock:
      "25m Golla.ai / Gemini Live 3-member board + 20m webcam WPM/filler check.",
  },
  {
    dayKey: "friday",
    label: "Friday (Live Human Exposure)",
    morningBlock: "Light vocal warmup + excitement reappraisal ('I am excited').",
    eveningBlock:
      "60–90m 4-person Friday Peer Panel, Toastmasters guest visit, or Human Mock + 15m video audit.",
  },
  {
    dayKey: "saturday",
    label: "Saturday (Cadre Stress + Error Review)",
    morningBlock: "Review weekly Spoken Error Log (mark mastered slips).",
    eveningBlock:
      "45–60m Prompt 4 Cadre Neutrality Stress-Tester + patch factual dossier gaps.",
  },
  {
    dayKey: "sunday",
    label: "Sunday (Vocal Rest)",
    morningBlock: "Full vocal rest.",
    eveningBlock: "15m passive English news listening (BBC/Al Jazeera/Daily Star).",
  },
];

export function getVivaDayKey(isoDate: string): VivaDayKey {
  const dt = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return "monday";
  const map: VivaDayKey[] = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  return map[dt.getUTCDay()] ?? "monday";
}

export const FORENSIC_PHONETIC_MATRIX = [
  {
    area: "Labiodentals /f/ & /v/",
    slip: "fight → pait (/p/), very → bheri (/bʰ/), people → fifol",
    target:
      "Touch upper front teeth lightly to lower lip; steady airflow (never close both lips).",
    drill: "pin/fin · pat/fat · berry/very · ban/van · vote/boat",
    sentence:
      "Five verified officials voiced firm fiscal reforms for vulnerable villages.",
  },
  {
    area: "Sibilants /z/ & /ʒ/",
    slip: "Merging zoo and measure into /dʒ/ (jew, mejar)",
    target:
      "Sustain continuous buzzing airflow without stopping tongue tip (/z/ zero, /ʒ/ vision).",
    drill: "zoo/jew · zeal/jealous · vision/pigeon · division/religion",
    sentence:
      "Citizens demand transparent decisions, zero delays, and measurable administrative vision.",
  },
  {
    area: "Dental Fricatives /θ/ & /ð/",
    slip: "thank → tank (/t̪/), youth → yout, the → da",
    target:
      "Rest tongue tip gently between front teeth for soft friction (think, ethics, youth, therefore).",
    drill: "think/tink · thin/tin · path/pat · they/day · both/boat",
    sentence:
      "Through transparent ethics, both the youth and authorities thrive together.",
  },
  {
    area: "Long vs. Short Vowels & /eɪ/",
    slip: "Flattening full/fool (/ʊ/-/uː/), pin/eat (/ɪ/-/iː/), state/trade (/eɪ/ → /e/)",
    target:
      "Glide /eɪ/ from /e/ toward /ɪ/ (state, trade, nation); keep /ʊ/ short and /uː/ long.",
    drill: "bet/bate · pepper/paper · test/taste · full/fool · pull/pool",
    sentence:
      "Stable state trade policies pull full value from global supply chains.",
  },
  {
    area: "Initial Clusters /sp, st, sm/ & Silent h",
    slip: "Inserting leading vowel (is-tate, is-chool, is-pecial) or voicing h in what/where",
    target:
      "Begin directly on a crisp hiss /s/ before /p, t, m/; drop h in wh- words (what = /wɒt/).",
    drill: "state · strategy · special · stability · smart · school",
    sentence:
      "Smart strategic planning strengthens state stability and special economic zones.",
  },
  {
    area: "Prepositions & Auxiliaries",
    slip: "'Listen my advice', 'I studying regularly', 'Sir, I am completed'",
    target:
      "Use simple past ('I completed'), include am/is/are before -ing, drop prepositions after discuss/emphasize.",
    drill: "listen to · focus on · cope with · discuss [no about] · emphasize [no on]",
    sentence:
      "I completed my graduation in 2025, and I am focusing on economic diplomacy.",
  },
  {
    area: "Article Traps (a / an / the)",
    slip: "'An university', 'an unique cadre', 'an information', omitting 'the' before Constitution",
    target:
      "Select a/an by sound (a university /juː/, an honest officer); zero a/an before information/advice.",
    drill: "a university · a unique role · an honest officer · the Constitution · the UN",
    sentence:
      "As a university graduate, I uphold the Constitution of the People's Republic.",
  },
  {
    area: "Subject-Verb Agreement & Rhythm",
    slip: "Dropping 3rd-person -s ('The policy help') & giving every syllable equal weight",
    target:
      "Inflect singular present verbs ('The policy helps'); soften function words (to, of, for) toward schwa /ə/.",
    drill: "the policy helps · the ministry ensures · the treaty strengthens",
    sentence:
      "The smooth transition strategy strengthens export competitiveness and protects jobs.",
  },
];

export const DIPLOMATIC_RECOVERY_PHRASES = [
  {
    situation: "Unknown factual question",
    mistake: "Guessing wildly, freezing, or blurting 'Excuse me sir, I don't know.'",
    responseEn:
      "I beg your pardon, Sir, I am afraid I cannot recall the exact detail at the moment, but I will certainly read up on it.",
    responseBn:
      "দুঃখিত স্যার/ম্যাডাম, এই বিষয়টি এই মুহূর্তে আমার ঠিক মনে পড়ছে না। আমি অবশ্যই জেনে নেব।",
  },
  {
    situation: "Misheard or unclear question",
    mistake: "Answering the wrong topic or saying 'What?'",
    responseEn: "Beg your pardon, Sir, could you please repeat the question?",
    responseBn: "ক্ষমা করবেন স্যার, প্রশ্নটি যদি আরেকবার বলতেন?",
  },
  {
    situation: "Asked in English, tempted to switch",
    mistake: "Switching back into Bangla without board permission.",
    responseEn:
      "Stay in short, grammatically clean English sentences unless a panelist explicitly invites you to answer in Bangla.",
    responseBn: "বোর্ড অনুমতি না দিলে ইংরেজি প্রশ্নের উত্তর ইংরেজিতেই দিন।",
  },
  {
    situation: "Overlapping or rapid follow-ups",
    mistake: "Freezing or ignoring one evaluator.",
    responseEn:
      "With your permission, Sir, let me address this point first and then respond directly to your question.",
    responseBn: "স্যার, আপনার অনুমতি নিয়ে প্রথম বিষয়টি শেষ করেই আপনার প্রশ্নে আসছি।",
  },
  {
    situation: "Corruption or political pressure",
    mistake: "Unrealistic heroics ('I will remove all corruption alone') or criticizing the state.",
    responseEn:
      "I will listen respectfully to all sides, follow existing laws and government rules strictly, document decisions transparently, and seek senior guidance when needed.",
    responseBn:
      "আমি সবার কথা মনোযোগ দিয়ে শুনব, প্রচলিত আইন ও সরকারি বিধিবিধান কঠোরভাবে অনুসরণ করব, স্বচ্ছভাবে নথিবদ্ধ করব এবং প্রয়োজনে ঊর্ধ্বতন কর্তৃপক্ষের নির্দেশনা নেব।",
  },
];

export const ENTRY_TO_EXIT_PROTOCOL = [
  {
    step: "1. Pre-Board Readiness",
    detail:
      "6–7h sleep; monitor bpsc.gov.bd for pre-viva scanned uploads; carry clean folder (Admit Card, NID, Certificates/Transcripts, BPSC forms, Character certificate).",
  },
  {
    step: "2. Formal Dress Code",
    detail:
      "Avoid jeans, T-shirts, bright red/orange/magenta, noisy bangles, or clicking heels. Rubber-soled shoes keep footsteps silent.",
  },
  {
    step: "3. Entry, Greeting & Seating",
    detail:
      "Ask softly ('May I come in, Sir?' / 'আসতে পারি, স্যার?'), offer clear Assalamu Alaikum sweeping all 3 evaluators, wait to be invited to sit, say 'Thank you, Sir/Madam', hands on lap/table edge.",
  },
  {
    step: "4. 1-Second Pause & 3-3-3 Gaze",
    detail:
      "Pause 1 full second after every question. Look 3s at questioner → 2–4s at each other panelist on key points → return to questioner on close.",
  },
  {
    step: "5. Graceful Exit",
    detail:
      "Smile politely, say 'Thank you very much, Sir/Madam', offer salam, stand smoothly without scraping the chair, and close the door quietly.",
  },
];

export const FREE_2026_AI_STACK = [
  {
    name: "Google Gemini Live & BD Student Offer",
    role: "Bilingual EN+BN live voice/camera sparring & NotebookLM 200-page dossier Q&A",
    tier: "Free Gemini 4 Live · 12m Google AI Plus free for BD students (gemini.google/bd/students)",
    url: "https://gemini.google.com",
  },
  {
    name: "Microsoft PowerPoint Speaker Coach (Web)",
    role: "Webcam WPM (100–165), monotony/pitch, fillers, eye contact & posture",
    tier: "100% Free via PowerPoint for the Web (enable 'Show body language feedback'; screenshot report before exit!)",
    url: "https://www.office.com/launch/powerpoint",
  },
  {
    name: "Microsoft Reading Coach",
    role: "Custom-text phonetic accuracy & syllable breakdown on your 45s BCS answers",
    tier: "100% Free web & Windows app",
    url: "https://coach.microsoft.com",
  },
  {
    name: "Golla.ai BPSC Board Simulator",
    role: "3-member BPSC viva layout (Chairman, External 1, External 2) + syllabus drills",
    tier: "100% Free (email signup)",
    url: "https://golla.ai/en/exams/bcs",
  },
  {
    name: "ChatGPT Voice (GPT-Live-1.2)",
    role: "High-pressure follow-up interrogation & unlimited text transcript grammar audits",
    tier: "Free text + rolling free audio (turn off Data Controls training before biodata!)",
    url: "https://chatgpt.com",
  },
  {
    name: "ELSA Speak Free",
    role: "Sound-by-sound phoneme repair (/f, v, θ, ð, z, ʒ/)",
    tier: "Permanent free daily warmups",
    url: "https://elsaspeak.com",
  },
  {
    name: "Google Interview Warmup",
    role: "Zero-pressure Q&A warmup & backup voice sparring",
    tier: "100% Free",
    url: "https://grow.google/certificates/interview-warmup/",
  },
];

export const YOODLI_FIVE_MILESTONES = [
  { slot: 1, timing: "Month 1 Day 1", purpose: "Baseline 2m self-intro + cadre #1" },
  { slot: 2, timing: "End of Month 3", purpose: "Measure pause & filler drop" },
  { slot: 3, timing: "End of Month 5", purpose: "Mid-pressure fluency & pacing check" },
  { slot: 4, timing: "End of Month 7", purpose: "Pre-final polish scorecard" },
  { slot: 5, timing: "10 Days Pre-Viva", purpose: "Final 125–150 WPM confirmation" },
];

export const HUMAN_EXPOSURE_LADDER = [
  {
    rung: "Rung 1 (Months 1–4): Private Video Self-Audits",
    detail:
      "Record 2m smartphone video 2×/week. Watch muted for slumping/fidgeting/gaze, then with sound for WPM & fillers.",
  },
  {
    rung: "Rung 2 (Months 4–6): Free Toastmasters Guest Visits ($0)",
    detail:
      "Dhaka Toastmasters (BSK Banglamotor, 1st/3rd Sat 6pm) · Dhaka Bangladesh (Malibagh/Online, 1st/3rd Fri 5:30pm) · Uttara Toastmasters (1st/3rd Wed 7:30pm, Online) · Uttara Speakers (Nikunja 2/Online, 2nd/4th Sat 7pm) · Dhaka North (Baridhara DOHS/Online, 2nd/4th Tue 7:30pm).",
  },
  {
    rung: "Rung 3 (Months 5–7): Friday 4-Person Peer 3-Member Panel",
    detail:
      "1 candidate dresses formally while 3 peers play Chairman, Joint Secretary & Subject Expert for a strict 15-min board.",
  },
  {
    rung: "Rung 4 (Months 7–8): 3–5 Formal Human Mock Vivas",
    detail:
      "Sit formal mocks with serving cadre seniors or established BCS institutes (BCS Confidence, P2A, Uttoron, Oracle) + observe peers' mocks.",
  },
];

export const PHASE_BENCHMARKS = [
  {
    dim: "Speaking Rate",
    m2: "110–160 WPM (prepared)",
    m4: "120–155 WPM (unscripted)",
    m6: "125–150 WPM (AI follow-ups)",
    m8: "Steady 125–150 WPM (live)",
  },
  {
    dim: "Filler Rate",
    m2: "Baseline logged (-30%)",
    m4: "≤3 fillers / min",
    m6: "≤1–2 fillers / min",
    m8: "<1 / min (1-sec pause)",
  },
  {
    dim: "Phonetics",
    m2: "≥85% on /f,v,z,ʒ,θ,ð/",
    m4: "≥90% on custom dossier",
    m6: "High clarity in 45s answers",
    m8: "≥93% clarity, zero L1 swaps",
  },
  {
    dim: "Spoken Grammar",
    m2: "Top 3 slips logged",
    m4: "≤2 slips / 45s answer",
    m6: "Zero major tense/aux slips",
    m8: "≤1 minor slip in 15m viva",
  },
  {
    dim: "Presence & Calm",
    m2: "Upright posture + 5m sighing",
    m4: "Steady webcam gaze; 0 unpermitted BN switch",
    m6: "Smooth 3-3-3 sweep; 2+ Toastmasters + 4 peer boards",
    m8: "3–5 human mocks + calm 'cannot recall' recovery",
  },
];

export const FOURTEEN_DAY_COUNTDOWN = [
  {
    key: "d14_uploads",
    window: "Days 14–10",
    task: "Complete BPSC pre-viva online scanned uploads & arrange physical folder in notice order.",
  },
  {
    key: "d14_officials",
    window: "Days 14–10",
    task: "Re-verify current names of your District DC, UNO, Cabinet Ministers & latest headlines.",
  },
  {
    key: "d9_mock",
    window: "Days 9–5",
    task: "Sit final full-dress human mock viva & spend Yoodli Free Audit #5 (confirm 125–150 WPM).",
  },
  {
    key: "d9_shoes",
    window: "Days 9–5",
    task: "Walk at home in polished rubber-soled viva shoes to confirm silent steps & comfort.",
  },
  {
    key: "d4_dossier",
    window: "Days 4–2",
    task: "Review only concise 4-Pillar bullet notes (zero new memorized paragraphs).",
  },
  {
    key: "d4_warmup",
    window: "Days 4–2",
    task: "Run two light 10m warmups practicing greeting, 1-sec pause & 'Sorry Sir, I cannot recall'.",
  },
  {
    key: "d1_prep",
    window: "Night Before",
    task: "Lay out ironed attire & document folder by 9:00 PM; sleep 6–7 uninterrupted hours.",
  },
  {
    key: "d0_morning",
    window: "Viva Morning",
    task: "5m cyclic sighing at home → arrive early at Agargaon → 2 quiet sighs outside → 'I am excited'.",
  },
];

export const OFFLINE_BOARD_QUESTIONS: Array<{
  role: "Chairman" | "Joint Secretary" | "Subject Expert";
  question: string;
}> = [
  {
    role: "Chairman",
    question:
      "Please introduce yourself in 35 seconds, highlighting your academic background and motivation for joining the civil service.",
  },
  {
    role: "Chairman",
    question:
      "Why did you place your first-choice cadre ahead of the others, and what if you are recommended for your third choice?",
  },
  {
    role: "Joint Secretary",
    question:
      "Suppose a sudden flash flood hits three unions in your upazila at midnight. Walk me through your immediate response using First, Second, Finally.",
  },
  {
    role: "Subject Expert",
    question:
      "How does your academic major equip you to solve real administrative or policy bottlenecks in Bangladesh?",
  },
  {
    role: "Chairman",
    question:
      "What are the core constitutional implications of the 9 July 2026 Appellate Division verdict on the 15th Amendment?",
  },
  {
    role: "Joint Secretary",
    question:
      "If an influential local political figure pressures you to bypass tender rules for a flood-relief contract, how will you handle it?",
  },
  {
    role: "Subject Expert",
    question:
      "Bangladesh's LDC graduation was deferred to 24 November 2029. Is this an opportunity or a complacency trap for our export sector?",
  },
  {
    role: "Chairman",
    question:
      "Name two key socio-economic challenges in your home district and propose practical administrative interventions.",
  },
  {
    role: "Joint Secretary",
    question:
      "Tell me about a time you faced a difficult team conflict or setback. How did you resolve it? (Use STAR)",
  },
];

export function buildVivaExternalPrompts(settings: VivaSettingsDTO) {
  return [
    {
      id: "prompt1",
      title: "Prompt 1 — Authentic 3-Member BPSC Competency Board (Months 5–8)",
      text: `Act as a formal 3-member Bangladesh Public Service Commission (BPSC) BCS Viva Board conducting a 15-minute 100-mark competency-based interview. Play three distinct roles in turn and announce who is speaking: (1) Board Chairman (formal, testing integrity, constitutional neutrality, and composure), (2) External Member 1—a Joint Secretary (practical field administration, service rules, crisis management), and (3) External Member 2—a University Professor in ${settings.majorSubject} (conceptual depth and applied civil-service links). My top 3 cadre choices are: 1. ${settings.cadre1}, 2. ${settings.cadre2}, 3. ${settings.cadre3}. My home district is ${settings.homeDistrict}, upazila ${settings.homeUpazila}. Rules: Ask ONE question at a time and wait for my spoken response. Switch unpredictably between English and Bangla—if you ask in English, penalize me if I switch to Bangla without permission. Occasionally interrupt politely or challenge my reasoning to test emotional control. Give zero praise during the interview. After 15 minutes, stop and grade me out of 100 across: (a) Composure & Constitutional Neutrality, (b) Conciseness (30–45s target), (c) English Grammatical Accuracy (flagging preposition, article, and auxiliary verb errors), (d) Logical Structure, and (e) Specific factual gaps to study.`,
    },
    {
      id: "prompt2",
      title: "Prompt 2 — Bengali-to-English Grammar & Conciseness Auditor (Months 1–4)",
      text: `I am a Bangladeshi BCS viva candidate. Below is the raw transcript of my spoken English answer to: '[INSERT QUESTION]'. Do NOT turn this into heavy literary prose. Instead: (1) Flag every preposition error, article error (a/an/the), auxiliary verb/tense mistake, and literal Bangla-to-English phrasing; (2) Count my filler words and repeated phrases; (3) Rewrite my answer into a crisp, polite, 35-to-45-second spoken response in plain, officer-grade English organized with clear markers (First, Second, Finally); and (4) Give me 3 tough follow-up questions a BPSC Joint Secretary would ask next.`,
    },
    {
      id: "prompt3",
      title: "Prompt 3 — Between-Round 4/3/2 Accuracy Coach (Months 3–5)",
      text: `I am running a 4/3/2 fluency drill on [TOPIC]. Here is my Round 1 (4-minute) transcript. Give me ONLY the top 3 grammatical errors, 2 filler habits, and 1 structural detour to cut—in 5 short bullet points—so I can scan them in 30 seconds and immediately re-deliver the exact same ideas cleaner in 3 minutes.`,
    },
    {
      id: "prompt4",
      title: "Prompt 4 — Cadre-Specific Pressure & Neutrality Stress-Tester (Months 6–8)",
      text: `Act as a tough but polite BPSC viva panelist stress-testing my political neutrality and presence of mind for ${settings.cadre1} cadre. Ask me 5 high-pressure situational or policy questions covering: local political pressure, the July 2024 state reforms and 15th Amendment verdict, Bangladesh's deferred 2029 LDC graduation strategy, Bangladesh–India–China diplomatic balancing, and an administrative crisis in my home district ${settings.homeDistrict}. After each answer, critique whether I sounded partisan, overly idealistic, defensive, or calmly grounded in law and service rules.`,
    },
  ];
}
