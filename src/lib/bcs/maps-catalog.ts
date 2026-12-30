import {
  CEPEDA_LEITNER_SLOTS,
  type BangladeshAnchorPoint,
  type BaseMapCode,
  type BaseMapSpec,
  type CadreAuditDefectSpec,
  type ColdBcsPromptSpec,
  type ExamTimeEconomicsRow,
  type MapCampaignInfo,
  type MapCardDTO,
  type MapGeoGuideSpec,
  type MapPhaseSpec,
  type MapTemplateCode,
  type OverlayCode,
  type OverlaySpec,
  type ScheduledDailyMapTarget,
} from "./maps-types";

export const MERIDIAN_92E_X_PCT = 85.4;

export const EXAM_TIME_ECONOMICS: readonly ExamTimeEconomicsRow[] = [
  {
    labelEn: "IA 4-Mark Short Note",
    labelBn: "আন্তর্জাতিক ৪-নম্বর সংক্ষিপ্ত টীকা",
    budgetDescEn: "7.2 min budget (432s)",
    freehandPct: 6.9,
    gridPct: 41.7,
  },
  {
    labelEn: "BA 10-Mark Question",
    labelBn: "বাংলাদেশ বিষয়াবলি ১০-নম্বর প্রশ্ন",
    budgetDescEn: "12.0 min budget (720s)",
    freehandPct: 4.2,
    gridPct: 25.0,
  },
  {
    labelEn: "IA 15-Mark Analytical Q",
    labelBn: "আন্তর্জাতিক ১৫-নম্বর বিশ্লেষণধর্মী প্রশ্ন",
    budgetDescEn: "27.0 min budget (1,620s)",
    freehandPct: 1.9,
    gridPct: 11.1,
  },
];

export const MAP_PHASES: readonly MapPhaseSpec[] = [
  {
    phaseNumber: 1,
    titleEn: "Phase 1: Cognitive Encoding & Distortion Kill",
    titleBn: "ধাপ ১: আকার বোঝা ও ম্যাপের ভুল সংশোধন",
    monthsLabel: "Months 1–2",
    daysLabel: "Days 1–60",
    startDay: 1,
    endDay: 60,
    motorStageEn: "Cognitive (Declarative schema & proportion)",
    motorStageBn: "কগনিটিভ ধাপ (সঠিক অনুপাত ও ৯২° পূর্ব সংশোধন)",
    mapsAndOverlaysEn:
      "Introduce all 7 Reference Maps (M1 BD, M2 Maritime, M3 SAARC, M4 Israel–Palestine, M5 World, M6 Persian Gulf, M7 Indo-Pacific/Malacca)",
    mapsAndOverlaysBn:
      "আপনার ৭টি মূল রেফারেন্স ম্যাপ (M1–M7) ধাপে ধাপে শুরু",
    scaffoldRuleEn:
      "Days 1–2 of each map: Copy from reference on light grid/crosshair (NEVER trace). Days 3–4: Fade to 4 corner dots.",
    scaffoldRuleBn:
      "প্রতি ম্যাপের ১ম–২য় দিন: রেফারেন্স দেখে হালকা গ্রিডে আঁকুন (কখনো ট্রেস নয়)। ৩য়–৪র্থ দিন: শুধু ৪ কোণার ডট।",
    krFrequencyLabelEn: "100% KR (check transparent overlay after EVERY sketch)",
    krFrequencyLabelBn: "১০০% যাচাই (প্রতিবার আঁকার পর স্বচ্ছ ওভারলে দিয়ে মেলান)",
    krCheckEveryN: 1,
    targetSpeedSecs: 120,
    drawsPerDay: 4,
    phaseTotalDraws: 240,
    interleavePct: 15,
    graduationBenchmarkEn:
      "Sketch M1–M7 from 4 corner dots with zero major Tversky tilt/alignment errors and corrected 92°E & UNCLOS terms.",
    graduationBenchmarkBn:
      "৪ কোণার ডট দেখে M1–M7 আঁকতে পারা — সঠিক ৯২° পূর্ব রেখা, UNCLOS টার্ম ও সঠিক বাঁকা কোণসহ।",
  },
  {
    phaseNumber: 2,
    titleEn: "Phase 2: Early Associative & Grid Exit",
    titleBn: "ধাপ ২: গ্রিড ছাড়া সাদা কাগজে দক্ষতা",
    monthsLabel: "Months 3–4",
    daysLabel: "Days 61–120",
    startDay: 61,
    endDay: 120,
    motorStageEn: "Early Associative (Error detection & grid exit)",
    motorStageBn: "গ্রিড সম্পূর্ণ বাদ দিয়ে ফ্রিহ্যান্ড",
    mapsAndOverlaysEn:
      "Review all 7 Reference Maps (M1–M7) on Cepeda lags (+2/+4/+7/+14/+21d) with zero physical grids",
    mapsAndOverlaysBn:
      "সব ৭টি ম্যাপ (M1–M7) সেপেদা (+2/+4/+7/+14/+21 দিন) রিভিশনে অনুশীলন",
    scaffoldRuleEn:
      "ZERO grids. Fade from 4 corner dots (Month 3) to 100% blank unruled white paper (Month 4).",
    scaffoldRuleBn:
      "গ্রিড সম্পূর্ণ নিষিদ্ধ! মাস ৩-এ ৪ ডট → মাস ৪-এ ১০০% সাদা দাগবিহীন কাগজে ফ্রিহ্যান্ড।",
    krFrequencyLabelEn:
      "50% Faded KR (overlay check after every 2nd draw; self-critique 5s first)",
    krFrequencyLabelBn:
      "৫০% যাচাই (প্রতি ২য় আঁকার পর ওভারলে মেলান; আগে ৫ সেকেন্ড নিজে ভুল খুঁজুন)",
    krCheckEveryN: 2,
    targetSpeedSecs: 75,
    drawsPerDay: 6,
    phaseTotalDraws: 360,
    interleavePct: 40,
    graduationBenchmarkEn:
      "Draw all 7 reference outlines cold on blank paper within 75 sec with recognizable concavities and clean proportion.",
    graduationBenchmarkBn:
      "৭টি মূল ম্যাপের সবগুলো সাদা কাগজে না দেখে ৭৫ সেকেন্ডের মধ্যে সঠিক ভাঁজ ও অনুপাতে আঁকা।",
  },
  {
    phaseNumber: 3,
    titleEn: "Phase 3: Late Associative & Direct Ink Chunking",
    titleBn: "ধাপ ৩: সরাসরি বলপেন ও ৪৫ সেকেন্ড স্পিড",
    monthsLabel: "Months 5–6",
    daysLabel: "Days 121–180",
    startDay: 121,
    endDay: 180,
    motorStageEn: "Late Associative (Motor chunking & SAF speed shift)",
    motorStageBn: "মোটর চাংকিং ও সরাসরি নীল/কালো কলম",
    mapsAndOverlaysEn:
      "All 7 Reference Outlines (M1–M7) executed in locked 3–4 stroke choreographies",
    mapsAndOverlaysBn:
      "সব ৭টি ম্যাপ (M1–M7) নির্ধারিত ৩–৪ স্ট্রোকে না থেমে আঁকা",
    scaffoldRuleEn:
      "Pure freehand blank paper using blue or black ballpoint pen ONLY (ban pencil and eraser).",
    scaffoldRuleBn:
      "পেন্সিল ও রাবার নিষিদ্ধ! সাদা কাগজে শুধু নীল বা কালো বলপেনে সরাসরি ফ্রিহ্যান্ড।",
    krFrequencyLabelEn:
      "50% Faded KR (audit stroke fluidity & trial-to-trial trajectory consistency)",
    krFrequencyLabelBn:
      "৫০% যাচাই (স্ট্রোকের গতি ও ধারাবাহিকতা যাচাই)",
    krCheckEveryN: 2,
    targetSpeedSecs: 45,
    drawsPerDay: 9,
    phaseTotalDraws: 540,
    interleavePct: 70,
    graduationBenchmarkEn:
      "Draw any 3 random maps from M1–M7 back-to-back in <=45 sec each in direct ink without mid-stroke pauses.",
    graduationBenchmarkBn:
      "M1–M7 থেকে যে কোনো ৩টি এলোমেলো ম্যাপ সরাসরি কলমে পরপর <=৪৫ সেকেন্ড করে আঁকা।",
  },
  {
    phaseNumber: 4,
    titleEn: "Phase 4: Early Autonomous + 6 Overlays & Labels",
    titleBn: "ধাপ ৪: ৬×৮ সেমি বক্স + ৬ ওভারলে + লেবেল",
    monthsLabel: "Months 7–8",
    daysLabel: "Days 181–240",
    startDay: 181,
    endDay: 240,
    motorStageEn: "Early Autonomous (Dual-task labeling & overlays)",
    motorStageBn: "বক্স, ওভারলে, তীর ও ক্যাপশন",
    mapsAndOverlaysEn:
      "All 7 Reference Outlines (M1–M7) + all 6 Modular Overlays (O1–O6)",
    mapsAndOverlaysBn:
      "৭টি মূল ম্যাপ + ৬টি মডিউলার ওভারলে (নদী, ৭১ সেক্টর, বিভাগ, বন্দর, চোকপয়েন্ট, জাতিসংঘ)",
    scaffoldRuleEn:
      "Pure freehand inside a crisp 6×8 cm box, adding 5–7 labels (one language), North arrow & analytical caption.",
    scaffoldRuleBn:
      "৬×৮ সেমি বক্সের ভেতর ৫–৭টি এক-ভাষার লেবেল, উত্তর তীর (↑N) ও বিশ্লেষণমূলক ক্যাপশনসহ আঁকা।",
    krFrequencyLabelEn:
      "25% Faded KR (overlay check once every 4 draws; audit factual label accuracy)",
    krFrequencyLabelBn:
      "২৫% যাচাই (প্রতি ৪ বার আঁকার পর ১ বার ওভারলে ও তথ্যের সঠিকতা যাচাই)",
    krCheckEveryN: 4,
    targetSpeedSecs: 35,
    drawsPerDay: 10,
    phaseTotalDraws: 600,
    interleavePct: 90,
    graduationBenchmarkEn:
      "Complete outline + overlay + 5–7 labels + box + caption in <=35 sec on at least 6 of 7 maps.",
    graduationBenchmarkBn:
      "৭টির মধ্যে অন্তত ৬টি ম্যাপে আউটলাইন + ওভারলে + ৫–৭ লেবেল + বক্স + ক্যাপশন <=৩৫ সেকেন্ডে সম্পন্ন করা।",
  },
  {
    phaseNumber: 5,
    titleEn: "Phase 5: Autonomous 28-Sec Exam-Hall Mastery",
    titleBn: "ধাপ ৫: ২৮ সেকেন্ডে পরীক্ষার হলের পূর্ণ প্রস্তুতি",
    monthsLabel: "Months 9–10",
    daysLabel: "Days 241–300",
    startDay: 241,
    endDay: 300,
    motorStageEn: "Autonomous & Stress-Proof (Transfer under constraint)",
    motorStageBn: "সম্পূর্ণ স্বয়ংক্রিয় ও চাপমুক্ত",
    mapsAndOverlaysEn:
      "Full 7-Map + 6-Overlay repertoire (13 templates) + current 2026–2027 flashpoints",
    mapsAndOverlaysBn:
      "সম্পূর্ণ ৭টি ম্যাপ + ৬টি ওভারলে (১৩ টেমপ্লেট) + সাম্প্রতিক ইস্যু",
    scaffoldRuleEn:
      "Cold BCS Prompt Simulation: Read a past BA/IA question, pick best map in 3 sec, draw + label beside live prose.",
    scaffoldRuleBn:
      "বাস্তব বিসিএস প্রশ্নের সামনে ৩ সেকেন্ডে ম্যাপ বেছে ২৮ সেকেন্ডে উত্তরপত্রে সরাসরি আঁকা ও প্যারাগ্রাফে যুক্ত করা।",
    krFrequencyLabelEn:
      "Bandwidth KR (check master overlay ONLY when your own self-audit flags visible drift)",
    krFrequencyLabelBn:
      "ব্যান্ডউইথ যাচাই (শুধুমাত্র নিজের চোখে কোনো বিচ্যুতি ধরা পড়লেই ওভারলে দিয়ে যাচাই)",
    krCheckEveryN: 0,
    targetSpeedSecs: 28,
    drawsPerDay: 12,
    phaseTotalDraws: 720,
    interleavePct: 100,
    graduationBenchmarkEn:
      "Cold-prompt execution of any of the 7 maps + relevant labels in 25–30 sec during timed full-length BCS mock writing.",
    graduationBenchmarkBn:
      "ফুল-লেংথ বিসিএস রিটেন মকে ৭টি ম্যাপের যে কোনোটি ২৫–৩০ সেকেন্ডে নির্ভুলভাবে আঁকা ও লেবেল দেওয়া।",
  },
];

export const BANGLADESH_12_ANCHORS: readonly BangladeshAnchorPoint[] = [
  {
    id: "banglabandha",
    nameEn: "Banglabandha (Panchagarh N tip)",
    nameBn: "বাংলাবান্ধা (পঞ্চগড় উত্তর শীর্ষ)",
    xPct: 7.1,
    yPct: 0.0,
    geodetic: "26°38'N, 88°21'E",
    isConcavity: false,
    eastOf92E: false,
    drawingRoleEn: "Top-left starting vertex for Strokes 1 & 2",
    drawingRoleBn: "স্ট্রোক ১ ও ২-এর শুরু করার বাম-উপরের বিন্দু",
  },
  {
    id: "manakosa",
    nameEn: "Manakosa / Chapainawabganj (W nose)",
    nameBn: "মনাকষা / চাঁপাইনবাবগঞ্জ (পশ্চিম নাক)",
    xPct: 0.1,
    yPct: 32.7,
    geodetic: "24°39'N, 88°01'E",
    isConcavity: false,
    eastOf92E: false,
    drawingRoleEn: "Far-left westernmost bulge (one-third down)",
    drawingRoleBn: "এক-তৃতীয়াংশ নিচে সর্বপশ্চিমের নাক",
  },
  {
    id: "kurigram_elbow",
    nameEn: "Kurigram–Meghalaya Elbow (Concavity #1)",
    nameBn: "কুড়িগ্রাম–মেঘালয় কনুই (খাঁজ #১)",
    xPct: 39.3,
    yPct: 24.0,
    geodetic: "25°11'N, 89°51'E",
    isConcavity: true,
    eastOf92E: false,
    drawingRoleEn:
      "Sharp inward turn transitioning into flat northern Meghalaya line",
    drawingRoleBn: "ভেতরের তীক্ষ্ণ বাঁক, যেখান থেকে মেঘালয়ের সোজা রেখা শুরু",
  },
  {
    id: "zakiganj",
    nameEn: "Zakiganj (Sylhet E beak)",
    nameBn: "জকিগঞ্জ (সিলেট পূর্ব ঠোঁট)",
    xPct: 95.6,
    yPct: 28.9,
    geodetic: "24°53'N, 92°29'E",
    isConcavity: false,
    eastOf92E: true,
    drawingRoleEn: "Eastern Sylhet tip — MUST sit east of 92°E (X=85.4%)",
    drawingRoleBn:
      "পূর্ব সিলেটের ঠোঁট — অবশ্যই ৯২° পূর্ব রেখার (৮৫.৪%) ডানে থাকবে",
  },
  {
    id: "bhanga",
    nameEn: "Bhanga, Faridpur (23.5°N × 90°E)",
    nameBn: "ভাঙ্গা, ফরিদপুর (২৩.৫° উত্তর × ৯০° পূর্ব)",
    xPct: 42.5,
    yPct: 51.6,
    geodetic: "23°30'N, 90°00'E",
    isConcavity: false,
    eastOf92E: false,
    drawingRoleEn: "Invisible central proportion crosshair (just left of midline)",
    drawingRoleBn: "ম্যাপের অদৃশ্য মধ্য-ক্রসহেয়ার (মাঝরেখার সামান্য বামে)",
  },
  {
    id: "tripura_notch",
    nameEn: "Tripura Inward Notch (Concavity #2)",
    nameBn: "ত্রিপুরার ভেতরের খাঁজ (খাঁজ #২)",
    xPct: 73.6,
    yPct: 57.4,
    geodetic: "23°09'N, 91°27'E",
    isConcavity: true,
    eastOf92E: false,
    drawingRoleEn:
      "Highest-information shape cue on Bangladesh's eastern border",
    drawingRoleBn:
      "পূর্ব সীমান্তের সবচেয়ে গুরুত্বপূর্ণ ভেতরের খাঁজ — এটি ঠিক হলেই ম্যাপ চেনা যায়",
  },
  {
    id: "khagrachhari_shoulder",
    nameEn: "Khagrachhari / CHT North Shoulder",
    nameBn: "খাগড়াছড়ি / পার্বত্য চট্টগ্রামের উত্তর কাঁধ",
    xPct: 89.6,
    yPct: 48.4,
    geodetic: "23°42'N, 92°12'E",
    isConcavity: false,
    eastOf92E: true,
    drawingRoleEn: "Rises NE out of Tripura Notch, crossing east of 92°E",
    drawingRoleBn:
      "ত্রিপুরা খাঁজ থেকে উত্তর-পূর্বে উঠে ৯২° পূর্ব রেখার ডানে যায়",
  },
  {
    id: "meghna_apex",
    nameEn: "Meghna Estuary Apex (Concavity #3)",
    nameBn: "মেঘনা মোহনার ত্রিভুজ খাঁজ (খাঁজ #৩)",
    xPct: 56.4,
    yPct: 61.5,
    geodetic: "22°54'N, 90°39'E",
    isConcavity: true,
    eastOf92E: false,
    drawingRoleEn:
      "Sharp inverted-V coastal notch separating western delta from Chattogram",
    drawingRoleBn:
      "উল্টানো-V খাঁজ যা পশ্চিম ব-দ্বীপ ও চট্টগ্রাম উপকূলকে আলাদা করে",
  },
  {
    id: "sundarbans_sw",
    nameEn: "Sundarbans SW Corner (Hariabhanga)",
    nameBn: "সুন্দরবনের দক্ষিণ-পশ্চিম কোণা (হাড়িয়াভাঙ্গা)",
    xPct: 24.3,
    yPct: 82.1,
    geodetic: "21°39'N, 89°09'E",
    isConcavity: false,
    eastOf92E: false,
    drawingRoleEn: "Bottom-left coastal turn where Stroke 1 ends and Stroke 4 begins",
    drawingRoleBn: "বাম-নিচের কোণা যেখানে স্ট্রোক ১ শেষ ও স্ট্রোক ৪ শুরু",
  },
  {
    id: "akhainthong",
    nameEn: "Akhainthong, Thanchi (Bandarban E edge)",
    nameBn: "আখাইনঠং, থানচি (বান্দরবান সর্বপূর্ব প্রান্ত)",
    xPct: 99.9,
    yPct: 80.0,
    geodetic: "21°47'N, 92°41'E",
    isConcavity: false,
    eastOf92E: true,
    drawingRoleEn: "Easternmost point of Bangladesh — 69.7 km east of 92°E",
    drawingRoleBn:
      "বাংলাদেশের সর্বপূর্ব বিন্দু — ৯২° পূর্ব রেখার ৬৯.৭ কিমি পূর্বে",
  },
  {
    id: "teknaf",
    nameEn: "Shah Porir Dwip / Teknaf (Mainland S tip)",
    nameBn: "শাহ পরীর দ্বীপ / টেকনাফ (মূল ভূখণ্ডের দক্ষিণ)",
    xPct: 92.2,
    yPct: 97.3,
    geodetic: "20°44'N, 92°19'E",
    isConcavity: false,
    eastOf92E: true,
    drawingRoleEn: "Slender SE tail ending clearly east of 92°E",
    drawingRoleBn: "সরু দক্ষিণ-পূর্ব লেজ — ৯২° পূর্ব রেখার স্পষ্ট ডানে",
  },
  {
    id: "st_martins",
    nameEn: "Chhera Dwip / St. Martin's Island",
    nameBn: "ছেঁড়া দ্বীপ / সেন্ট মার্টিন দ্বীপ",
    xPct: 92.6,
    yPct: 99.8,
    geodetic: "20°34'–20°37'N, 92°19'–92°20'E",
    isConcavity: false,
    eastOf92E: true,
    drawingRoleEn:
      "Southernmost coral-island dot — 33.7 km east of 92°E (92°E sits at X=85.4%)",
    drawingRoleBn:
      "টেকনাফের নিচে ১টি স্পষ্ট বিন্দু — ৯২° পূর্ব রেখার ৩৩.৭ কিমি পূর্বে",
  },
];

export const CADRE_6_MAP_AUDIT: readonly CadreAuditDefectSpec[] = [
  {
    id: "cadre_img1",
    imageLabel: "Cadre Ref 1 (Bangladesh Outline)",
    upgradesTo: "M1 (15–20 sec)",
    scopeEn: "Full Bangladesh political outline on a 6×8 pencil grid",
    strengthsEn:
      "Faithful ~6:8 (0.75) proportion near Bangladesh's true 5:7 bounding box; crisp Panchagarh, Chapainawabganj, Sylhet, Tripura & Teknaf.",
    errorsToFixEn:
      "Too slow (~3 min for 6×8 ruled grid + intricate Sundarbans creeks & Meghna islands). Omission: St. Martin's Island dot missing below Teknaf.",
    errorsToFixBn:
      "খুব ধীরগতি (৬×৮ গ্রিড ও জটিল সুন্দরবন-মেঘনা দ্বীপ আঁকতে ~৩ মিনিট নষ্ট)। ভুল: টেকনাফের নিচে সেন্ট মার্টিনের বিন্দু নেই।",
    upgrade30sEn:
      "Drop 6×8 grid by Month 3. Simplify Sundarbans into 3 clean M-notches and Meghna delta into 1 inverted-V + 2 ovals; add St. Martin's dot.",
    upgrade30sBn:
      "মাস ৩-এ গ্রিড বাদ দিন। সুন্দরবনে মাত্র ৩টি M-খাঁজ ও মেঘনায় ১টি উল্টানো-V আঁকুন; নিচে সেন্ট মার্টিনের ১টি ডট যোগ করুন (১৫–২০ সেকেন্ড)।",
  },
  {
    id: "cadre_img2",
    imageLabel: "Cadre Ref 2 (Israel–Palestine & Gaza)",
    upgradesTo: "M4 (25–30 sec)",
    scopeEn:
      "Israel–Palestine, neighbors + enlarged Gaza inset on 4×6 pencil grid",
    strengthsEn:
      "Strong exam instinct pairing regional context with Gaza callout & Morag Axis (মোরাগ অ্যাক্সিস).",
    errorsToFixEn:
      "Egypt/Sinai (মিশর/সিনাই) & West Bank (পশ্চিম তীর) left unlabeled; Magen Oz (July 2025) & Oct 2025 ceasefire missing; Gaza inset verticalized (true tilt 41.5° NE–SW); prohibited red/magenta ink.",
    errorsToFixBn:
      "মিশর/সিনাই ও পশ্চিম তীর লেবেলহীন; Magen Oz (জুলাই ২০২৫) নেই; গাজা ইনসেট সোজা খাড়া করা (আসল কোণ ৪১.৫° NE–SW); লাল/ম্যাজেন্টা কালি ব্যবহার।",
    upgrade30sEn:
      "Draw single 25–30s schematic: 22.9°-tilted Levant coast, labeled West Bank + Egypt/Sinai, 41.5° slanted NE–SW Gaza bar in blue/black pen only.",
    upgrade30sBn:
      "শুধু নীল/কালো কলমে ২২.৯° বাঁকা লেভান্ট উপকূল, পশ্চিম তীর ও মিশর/সিনাই লেবেল এবং ৪১.৫° হেলানো গাজা কলআউট বার আঁকুন।",
  },
  {
    id: "cadre_img3",
    imageLabel: "Cadre Ref 3 (Bay of Bengal / Indo-Pacific)",
    upgradesTo: "M7 (25–30 sec)",
    scopeEn: "Iran to Thailand on an 8×5 pencil grid",
    strengthsEn:
      "Clearly shows Bangladesh wedged between India's Seven Sisters & Myanmar's Rakhine coast for BIMSTEC & Rohingya.",
    errorsToFixEn:
      "Major omissions: Sri Lanka, Maldives, and Andaman & Nicobar Islands cut off at bottom; over-broad (Iran & Laos waste time on Bay of Bengal prompts); maroon/red ink.",
    errorsToFixBn:
      "শ্রীলঙ্কা, মালদ্বীপ ও আন্দামান-নিকোবর নিচে কাটা পড়েছে; বঙ্গোপসাগর প্রশ্নে ইরান ও লাওস অযথা সময় নষ্ট করে; মেরুন/লাল কালি।",
    upgrade30sEn:
      "Use M3 for SAARC/South Asia, and use M7 (String of Pearls / Bay of Bengal–Malacca) tightly framing India–Bangladesh–Myanmar–Andaman–Malacca without Iran/Laos.",
    upgrade30sBn:
      "সার্ক-এর জন্য M3, আর বঙ্গোপসাগর/বিমসটেক/মালাক্কার জন্য ইরান-লাওস বাদ দিয়ে শুধু M7 (ভারত–বাংলাদেশ–মিয়ানমার–আন্দামান–মালাক্কা) আঁকুন।",
  },
  {
    id: "cadre_img4",
    imageLabel: "Cadre Ref 4 (BD Coordinates & Rivers)",
    upgradesTo: "M1 + O1/O3 (Fixed 92°E)",
    scopeEn: "Bangladesh outline, 20°–26°N × 88°–92°E grid & pencil rivers",
    strengthsEn:
      "23.5°N × 90°E crosshair anchors Bhanga, Faridpur; includes St. Martin's dot & fast 5-sec river Y-network.",
    errorsToFixEn:
      "CRITICAL ERROR #1: Misplaces 92°E so eastern Sylhet, CHT, Teknaf & St. Martin's appear west of 92°E (14.6% = 69.7 km lies EAST of 92°E, up to 92°41'E!). Unequal 23.5°–26° latitude spacing; unlabeled rivers; magenta pen.",
    errorsToFixBn:
      "মারাত্মক ভুল #১: ৯২° পূর্ব রেখা ডানে সরিয়ে দেওয়ায় সিলেট, পার্বত্য চট্টগ্রাম, টেকনাফ ও সেন্ট মার্টিন ৯২°-এর পশ্চিমে পড়ে গেছে (বাস্তবে দেশের ১৪.৬% = ৬৯.৭ কিমি ৯২°E-এর পূর্বে!)। অসমান অক্ষাংশ, নদীর নাম নেই, ম্যাজেন্টা কালি।",
    upgrade30sEn:
      "Keep 23.5°N × 90°E as invisible anchor; drop 92°E straight through eastern Sylhet & Chattogram (X=85.4%) so Zakiganj, Rangamati, Bandarban, Teknaf & St. Martin's sit clearly east of it; label rivers in blue pen.",
    upgrade30sBn:
      "৯২° পূর্ব রেখাটি X=৮৫.৪% দিয়ে নামান যেন জকিগঞ্জ, রাঙ্গামাটি, বান্দরবান, টেকনাফ ও সেন্ট মার্টিন স্পষ্টভাবে ডানে থাকে; নদীর নাম নীল কলমে লিখুন।",
  },
  {
    id: "cadre_img5",
    imageLabel: "Cadre Ref 5 (Maritime Boundary)",
    upgradesTo: "M2 (20–25 sec)",
    scopeEn:
      "Freehand Bay of Bengal delimitation (India 2014 + Myanmar 2012 + UNCLOS)",
    strengthsEn:
      "Structurally closest to exam-ready: zero internal grid, captures near-vertical India line (177°30') & SW Myanmar line (215°) V-apex.",
    errorsToFixEn:
      "CRITICAL: 200 NM EEZ (একচ্ছত্র অর্থনৈতিক অঞ্চল) left unlabeled; Zone 3 garbled (মুক্ত/যুক্ত জোন) instead of UNCLOS Art. 33 সংলগ্ন অঞ্চল (Contiguous Zone, 24 NM); zero NM values; missing 118,813 sq km, St. Martin's 12 NM arc & both Grey Areas (ধূসর অঞ্চল).",
    errorsToFixBn:
      "মারাত্মক ভুল: ২০০ নটিক্যাল মাইল EEZ-এর নামই লেখা নেই; ৩য় জোন 'মুক্ত/যুক্ত জোন' লেখা (সঠিক শব্দ: সংলগ্ন অঞ্চল / Contiguous Zone, ২৪ NM); কোনো NM মান নেই; ১,১৮,৮১৩ বর্গ কিমি, সেন্ট মার্টিনের ১২ NM বৃত্ত ও ২টি ধূসর অঞ্চল অনুপস্থিত।",
    upgrade30sEn:
      "Keep fast 2-line V-skeleton, label all 4 zones (12 / 24 / 200 / 350 NM) with legal Bangla/English terms, shade both Grey Area triangles & put 118,813 sq km in caption.",
    upgrade30sBn:
      "দ্রুত ২-লাইনের V কঙ্কাল রাখুন, ৪টি জোনের সঠিক নাম ও মান (১২ / ২৪ / ২০০ / ৩৫০ NM) লিখুন, ২টি ধূসর অঞ্চল হ্যাচ করুন এবং ক্যাপশনে ১,১৮,৮১৩ বর্গ কিমি লিখুন।",
  },
  {
    id: "cadre_img6",
    imageLabel: "Cadre Ref 6 (South Asia / SAARC)",
    upgradesTo: "M3 (25–30 sec)",
    scopeEn:
      "Grid-free regional frame (দক্ষিণ এশিয়া) with 8 SAARC + China, Myanmar, Indonesia",
    strengthsEn:
      "Best overall regional template: zero grid; accurately offsets Sri Lanka ESE (+356 km) & Maldives SW (-446 km) of Kanyakumari.",
    errorsToFixEn:
      "Mixed script ('Bay of Bengal' in English inside Bangla map); prohibited red pen for title box/underlines; Sri Lanka slightly oversized; Andaman–Nicobar dots missing.",
    errorsToFixBn:
      "মিশ্র ভাষা (বাংলা ম্যাপে ইংরেজিতে 'Bay of Bengal'); শিরোনামে নিষিদ্ধ লাল কালি; শ্রীলঙ্কা একটু বেশি বড়; আন্দামান-নিকোবর ডট নেই।",
    upgrade30sEn:
      "Draw inside crisp freehand box in blue/black pen only, keep 100% single language matching script, shrink Sri Lanka ~20%, add 3 vertical Andaman–Nicobar dots.",
    upgrade30sBn:
      "শুধু নীল/কালো কলমে ফ্রিহ্যান্ড বক্সের ভেতর এক ভাষায় (সব বাংলা বা সব ইংরেজি) লিখুন, শ্রীলঙ্কা ২০% ছোট করুন এবং আন্দামানের ৩টি খাড়া ডট দিন।",
  },
];

export const BASE_MAPS_7: readonly BaseMapSpec[] = [
  {
    code: "M1",
    introDay: 1,
    tier: 1,
    orientation: "portrait_6x8",
    boxSizeCm: "6 × 8 cm",
    nameEn: "Bangladesh Outline (5:7 Skeleton)",
    nameBn: "বাংলাদেশ মূল মানচিত্র (৫:৭ ফ্রেম)",
    paperFitEn: "Tier 1 — BA (200 marks), Bangla/Eng Essays",
    paperFitBn: "টিয়ার ১ — বাংলাদেশ বিষয়াবলি (২০০), বাংলা ও ইংরেজি রচনা",
    relationToUploadsEn:
      "Ref: Blank-Map-of-Bangladesh.gif & bd map.png (drops 6×8 grid; fixes 92°E at X=85.4%)",
    relationToUploadsBn:
      "রেফারেন্স: বাংলাদেশের সাদা ও বিভাগীয় ম্যাপ (৬×৮ গ্রিড বাদ + ৯২° পূর্ব রেখা X=৮৫.৪%-এ সংশোধিত)",
    referenceImageUrl: "/maps/m1-bangladesh-blank.gif",
    referenceCaptionEn:
      "Blank Bangladesh Reference Outline (map/Blank-Map-of-Bangladesh.gif)",
    referenceCaptionBn:
      "বাংলাদেশের খালি আউটলাইন রেফারেন্স (map/Blank-Map-of-Bangladesh.gif)",
    secondaryImageUrl: "/maps/m1-bangladesh-divisions.png",
    secondaryImageLabelEn: "8 Divisions View",
    secondaryImageLabelBn: "৮ বিভাগসহ দেখুন",
    targetExamSpeedLabel: "15–20 sec (+10s overlay)",
    targetExamMinSecs: 15,
    targetExamMaxSecs: 20,
    mustShowAnchorsEn: [
      "Tall 5:7 vertical frame (0.706 ratio)",
      "Bhanga (23.5°N × 90°E) invisible center crosshair",
      "3 inward concavities: Kurigram, Tripura Notch, Meghna Apex",
      "4 extreme points (Banglabandha, Chhera Dwip, Akhainthong, Manakosa)",
      "92°E meridian leaving Zakiganj, CHT, Teknaf & St. Martin's EAST of it",
    ],
    mustShowAnchorsBn: [
      "খাড়া ৫:৭ আয়তাকার ফ্রেম (মোটা বর্গাকার নয়!)",
      "মাঝে ভাঙ্গা (২৩.৫°N × ৯০°E) অদৃশ্য ক্রসহেয়ার",
      "৩টি ভেতরের খাঁজ: কুড়িগ্রাম, ত্রিপুরা খাঁজ, মেঘনা উল্টানো-V",
      "৪ প্রান্ত: বাংলাবান্ধা, ছেঁড়া দ্বীপ, আখাইনঠং, মনাকষা",
      "৯২° পূর্ব রেখার ডানে জকিগঞ্জ, বান্দরবান, টেকনাফ ও সেন্ট মার্টিন",
    ],
    antiTverskyTrapsEn: [
      "Squaring bias: never draw Bangladesh fat/square—keep tall 5:7 vertical box.",
      "Rotation heuristic: Chattogram–Teknaf coast tilts ~20.2° SE, NOT straight vertical.",
      "92°E error: 14.6% (69.7 km) of width sits east of 92°E (St. Martin's is 33.7 km east).",
    ],
    antiTverskyTrapsBn: [
      "বর্গাকার ভুল: বাংলাদেশকে চওড়া/বর্গাকার আঁকবেন না—লম্বাটে ৫:৭ বক্স রাখুন।",
      "সোজা করার ভুল: চট্টগ্রাম–টেকনাফ উপকূল ২০.২° দক্ষিণ-পূর্বে বাঁকা, সোজা খাড়া নয়।",
      "৯২° পূর্ব ভুল: জকিগঞ্জ, রাঙ্গামাটি, বান্দরবান, টেকনাফ ও সেন্ট মার্টিন ৯২°E-এর পূর্বে।",
    ],
    lockedStrokes: [
      {
        strokeNumber: 1,
        secondsBudget: 4,
        instructionEn:
          "Start at Panchagarh (top-left), curve down-right, swing far left to Chapainawabganj nose (1/3 down), drop SSE to Sundarbans SW corner.",
        instructionBn:
          "স্ট্রোক ১ (৪ সে.): পঞ্চগড় থেকে নিচে-ডানে নেমে ১/৩ নিচে চাঁপাইনবাবগঞ্জ নাকে বাঁয়ে ঘোরান, তারপর সুন্দরবনের দক্ষিণ-পশ্চিম কোণায় নামান।",
      },
      {
        strokeNumber: 2,
        secondsBudget: 5,
        instructionEn:
          "Return to Panchagarh, drop SE to Kurigram elbow, sweep straight east along Meghalaya to Sylhet beak (east of 92°E), curve SW deep into Tripura Notch.",
        instructionBn:
          "স্ট্রোক ২ (৫ সে.): আবার পঞ্চগড় থেকে কুড়িগ্রাম খাঁজে নেমে মেঘালয় বরাবর সোজা পূর্বে জকিগঞ্জ (৯২°E-এর ডানে) যান, তারপর গভীরভাবে ভেতরে ত্রিপুরা খাঁজ কাটুন।",
      },
      {
        strokeNumber: 3,
        secondsBudget: 4,
        instructionEn:
          "Rise NE from Tripura Notch over CHT shoulder (east of 92°E), drop down eastern Bandarban border to slender Teknaf tip, add 1 crisp dot for St. Martin's.",
        instructionBn:
          "স্ট্রোক ৩ (৪ সে.): ত্রিপুরা খাঁজ থেকে খাগড়াছড়ি কাঁধে উঠে বান্দরবান সীমান্ত হয়ে সরু টেকনাফ নামান + নিচে সেন্ট মার্টিনের ১টি ডট দিন।",
      },
      {
        strokeNumber: 4,
        secondsBudget: 4,
        instructionEn:
          "Connect Sundarbans SW corner east via 3 clean M-notches, rise sharply into Meghna inverted-V, glide down 20°-tilted Chattogram–Teknaf coast to close.",
        instructionBn:
          "স্ট্রোক ৪ (৪ সে.): সুন্দরবন থেকে ৩টি M-খাঁজ কেটে মেঘনা মোহনার উল্টানো-V তুলুন এবং ২০° হেলানো চট্টগ্রাম–টেকনাফ উপকূল ধরে লুপ বন্ধ করুন।",
      },
    ],
    examLabelsEn: [
      "Panchagarh",
      "Sylhet",
      "Dhaka (23.5°N×90°E)",
      "Tripura Notch",
      "Sundarbans",
      "Chattogram",
      "St. Martin's",
    ],
    examLabelsBn: [
      "পঞ্চগড়",
      "সিলেট",
      "ভাঙ্গা/ঢাকা",
      "ত্রিপুরা খাঁজ",
      "সুন্দরবন",
      "চট্টগ্রাম",
      "সেন্ট মার্টিন",
    ],
    analyticalCaptionEn:
      "Fig: Bangladesh 5:7 Geodetic Schematic (20°34'–26°38'N, 88°01'–92°41'E)",
    analyticalCaptionBn:
      "চিত্র: বাংলাদেশের ভৌগোলিক কাঠামো (২০°৩৪'–২৬°৩৮' উ., ৮৮°০১'–৯২°৪১' পূ.)",
    proseAnchorEn:
      "As mapped above, Bangladesh's 5:7 deltaic frame places 14.6% of its eastern belt—including Sylhet's Zakiganj and St. Martin's—east of 92°E.",
    proseAnchorBn:
      "উপরের মানচিত্রে দৃশ্যমান, ৯২° পূর্ব দ্রাঘিমার পূর্বেই সিলেট, পার্বত্য চট্টগ্রাম ও সেন্ট মার্টিন অবস্থিত।",
    auditCheckpoints: [
      "Tall 5:7 vertical frame (not square)",
      "Three concavities visible: Kurigram elbow, Tripura inward notch, Meghna inverted-V",
      "Chattogram–Teknaf coast tilted ~20° SE",
      "St. Martin's Island dot present below Teknaf",
      "If 92°E drawn: Zakiganj, CHT, Teknaf & St. Martin's sit EAST of 92°E",
    ],
  },
  {
    code: "M2",
    introDay: 10,
    tier: 1,
    orientation: "portrait_6x8",
    boxSizeCm: "6 × 8 cm",
    nameEn: "Bangladesh Maritime Boundary (UNCLOS)",
    nameBn: "বাংলাদেশের সমুদ্রসীমা (UNCLOS)",
    paperFitEn: "Tier 1 — BA (Geography, Blue Economy) & IA (Law of Sea)",
    paperFitBn: "টিয়ার ১ — বাংলাদেশ (ব্লু ইকোনমি) ও আন্তর্জাতিক (সমুদ্র আইন)",
    relationToUploadsEn:
      "Ref: Maritime-area-of-Bangladesh-MoFA-2014c.webp (adds 12/24/200/350 NM values, 118,813 sq km, Grey Areas)",
    relationToUploadsBn:
      "রেফারেন্স: পররাষ্ট্র মন্ত্রণালয় (MoFA ২০১৪) সমুদ্রসীমা ম্যাপ (১২/২৪/২০০/৩৫০ NM, ১,১৮,৮১৩ বর্গ কিমি, ধূসর অঞ্চলসহ)",
    referenceImageUrl: "/maps/m2-maritime-unclos.webp",
    referenceCaptionEn:
      "Official MoFA 2014 Maritime Boundary Chart (map/Maritime-area-of-Bangladesh-MoFA-2014c.webp)",
    referenceCaptionBn:
      "বাংলাদেশ সমুদ্রসীমা অফিশিয়াল চার্ট (map/Maritime-area-of-Bangladesh-MoFA-2014c.webp)",
    targetExamSpeedLabel: "20–25 sec (with labels)",
    targetExamMinSecs: 20,
    targetExamMaxSecs: 25,
    mustShowAnchorsEn: [
      "177°30' near-vertical India line (PCA 7 July 2014: 19,467 of 25,602 sq km)",
      "215° SW Myanmar line (ITLOS 14 March 2012: 111,631 sq km relevant area)",
      "Total settled sovereign sea: 118,813 sq km (NOT 111,631 + 19,467!)",
      "All 4 stacked UNCLOS zones: 12 / 24 / 200 / 350 NM + Art. 5 baseline",
      "St. Martin's 12 NM arc + 2 hatched Grey Areas beyond 200 NM",
    ],
    mustShowAnchorsBn: [
      "১৭৭°৩০' প্রায়-খাড়া ভারত রেখা (PCA ৭ জুলাই ২০১৪: ২৫,৬০২-এর মধ্যে ১৯,৪৬৭ বর্গ কিমি)",
      "২১৫° দক্ষিণ-পশ্চিম মিয়ানমার রেখা (ITLOS ১৪ মার্চ ২০১২: ১,১১,৬৩১ বর্গ কিমি প্রাসঙ্গিক এলাকা)",
      "মোট নিষ্পত্তিকৃত সমুদ্রসীমা: ১,১৮,৮১৩ বর্গ কিমি (১১১,৬৩১ + ১৯,৪৬৭ যোগ করবেন না!)",
      "৪টি জোন: ১২ NM আঞ্চলিক সমুদ্র, ২৪ NM সংলগ্ন অঞ্চল, ২০০ NM EEZ, ৩৫০ NM মহীসোপান",
      "সেন্ট মার্টিনের ১২ NM বৃত্ত + ২০০ NM-এর বাইরে ২টি ধূসর অঞ্চল (Grey Area)",
    ],
    antiTverskyTrapsEn: [
      "Never write 'মুক্ত/যুক্ত জোন'—use exact UNCLOS Art. 33 term 'সংলগ্ন অঞ্চল (Contiguous Zone, 24 NM)'.",
      "Never omit the massive central 200 NM EEZ (একচ্ছত্র অর্থনৈতিক অঞ্চল) label.",
      "Do NOT add 111,631 + 19,467 = 131,098; each tribunal used separate bilateral relevant areas, yielding 118,813 sq km net.",
    ],
    antiTverskyTrapsBn: [
      "'মুক্ত/যুক্ত জোন' ভুল—লিখবেন 'সংলগ্ন অঞ্চল (Contiguous Zone, 24 NM)'।",
      "মাঝের বিশাল ২০০ NM EEZ (একচ্ছত্র অর্থনৈতিক অঞ্চল) অবশ্যই লেবেল করবেন।",
      "১১১,৬৩১ + ১৯,৪৬৭ যোগ করলে ১,৩১,০৯৮ হয়—মোট স্বীকৃত সমুদ্রসীমা ১,১৮,৮১৩ বর্গ কিমি।",
    ],
    lockedStrokes: [
      {
        strokeNumber: 1,
        secondsBudget: 5,
        instructionEn:
          "Sketch only the southern coastal arc: Indian west coast, 3 Sundarbans notches, Meghna V, Chattogram–Teknaf slant, St. Martin's dot & Rakhine coast.",
        instructionBn:
          "স্ট্রোক ১ (৫ সে.): শুধু উপকূলরেখা আঁকুন—সুন্দরবনের ৩ খাঁজ, মেঘনা V, চট্টগ্রাম–টেকনাফ, সেন্ট মার্টিন ডট ও রাখাইন উপকূল।",
      },
      {
        strokeNumber: 2,
        secondsBudget: 5,
        instructionEn:
          "Drop near-vertical line south from Hariabhanga (177°30') and bold SW diagonal from below St. Martin's (215°) meeting at a clean V-apex.",
        instructionBn:
          "স্ট্রোক ২ (৫ সে.): হাড়িয়াভাঙ্গা থেকে প্রায়-খাড়া ভারত রেখা (১৭৭°৩০') ও সেন্ট মার্টিনের নিচ থেকে ২১৫° মিয়ানমার রেখা নামিয়ে V-আকারে মেলান।",
      },
      {
        strokeNumber: 3,
        secondsBudget: 12,
        instructionEn:
          "Draw 3 curved horizontal bands (12 NM Territorial, 24 NM Contiguous, 200 NM EEZ), label lower wedge Continental Shelf (350 NM), hatch 2 Grey Area triangles.",
        instructionBn:
          "স্ট্রোক ৩ (১২ সে.): ৩টি বাঁকা রেখায় ১২ / ২৪ / ২০০ NM ভাগ করুন, নিচে মহীসোপান (৩৫০ NM) ও ২ পাশে ২টি ছোট ত্রিভুজে ধূসর অঞ্চল (Grey Area) দেখান।",
      },
    ],
    examLabelsEn: [
      "12 NM Territorial",
      "24 NM Contiguous",
      "200 NM EEZ",
      "350 NM Shelf",
      "177°30' PCA (2014)",
      "215° ITLOS (2012)",
      "Grey Areas (2)",
    ],
    examLabelsBn: [
      "১২ NM আঞ্চলিক সমুদ্র",
      "২৪ NM সংলগ্ন অঞ্চল",
      "২০০ NM EEZ",
      "৩৫০ NM মহীসোপান",
      "ভারত ১৭৭°৩০'",
      "মিয়ানমার ২১৫°",
      "ধূসর অঞ্চল (২টি)",
    ],
    analyticalCaptionEn:
      "Fig: Bangladesh Settled Maritime Area (118,813 sq km) & UNCLOS Zones (ITLOS 2012, PCA 2014)",
    analyticalCaptionBn:
      "চিত্র: বাংলাদেশের সমুদ্রসীমা (১,১৮,৮১৩ বর্গ কিমি) ও UNCLOS জোনসমূহ (ITLOS ২০১২, PCA ২০১৪)",
    proseAnchorEn:
      "As illustrated in the maritime schematic, coastal concavity caused an equidistance cut-off, prompting ITLOS (215°) and PCA (177°30') to secure 118,813 sq km plus two Grey Areas.",
    proseAnchorBn:
      "উপরের চিত্রে দেখা যায়, উপকূলীয় খাঁজের কারণে সমদূরত্ব রেখা বাদ দিয়ে ITLOS ও PCA বাংলাদেশকে ১,১৮,৮১৩ বর্গ কিমি সমুদ্রসীমা দিয়েছে।",
    auditCheckpoints: [
      "Clean V-apex: India ~177°30' near-vertical & Myanmar 215° SW slant",
      "All 4 UNCLOS zones labeled with NM values (12 / 24 / 200 / 350 NM)",
      "Legal Art. 33 term 'সংলগ্ন অঞ্চল / Contiguous Zone' (never মুক্ত/যুক্ত)",
      "Central 200 NM EEZ explicitly labeled + St. Martin's 12 NM arc",
      "Both Grey Area triangles beyond 200 NM shaded + 118,813 sq km in caption",
    ],
  },
  {
    code: "M3",
    introDay: 19,
    tier: 1,
    orientation: "landscape_8x6",
    boxSizeCm: "8 × 6 cm",
    nameEn: "South Asia / SAARC & Indian Ocean",
    nameBn: "দক্ষিণ এশিয়া / সার্ক ও ভারত মহাসাগর",
    paperFitEn: "Tier 1 — IA (Regional Politics) & BA (Foreign Policy)",
    paperFitBn: "টিয়ার ১ — আন্তর্জাতিক (আঞ্চলিক রাজনীতি) ও বাংলাদেশ (পররাষ্ট্রনীতি)",
    relationToUploadsEn:
      "Ref: saarc_south_asia.jpg (keeps 8 SAARC states + Sri Lanka ESE + Maldives SW + Andaman dots; unified language, zero red ink)",
    relationToUploadsBn:
      "রেফারেন্স: সার্ক ও দক্ষিণ এশিয়া ম্যাপ (৮টি সার্ক দেশ, শ্রীলঙ্কা ESE, মালদ্বীপ SW, আন্দামান ডট ও এক ভাষা)",
    referenceImageUrl: "/maps/m3-saarc-south-asia.jpg",
    referenceCaptionEn: "South Asia (SAARC) Reference Map (map/saarc_south_asia.jpg)",
    referenceCaptionBn: "দক্ষিণ এশিয়া (সার্ক) রেফারেন্স ম্যাপ (map/saarc_south_asia.jpg)",
    targetExamSpeedLabel: "25–30 sec",
    targetExamMinSecs: 25,
    targetExamMaxSecs: 30,
    mustShowAnchorsEn: [
      "All 8 SAARC states (AFG, PAK, IND, NPL, BTN, BGD, LKA, MDV) + Myanmar",
      "Sri Lanka offset ESE (+356 km east) of Kanyakumari — NOT directly underneath!",
      "Maldives dot chain offset SW (-446 km west) of Kanyakumari",
      "3 vertical dots for Andaman & Nicobar Islands in Bay of Bengal",
    ],
    mustShowAnchorsBn: [
      "সার্কভুক্ত ৮টি দেশ + মিয়ানমার",
      "কন্যাকুমারী থেকে শ্রীলঙ্কা পূর্ব-দক্ষিণ-পূর্বে (+৩৫৬ কিমি ডানে) — ঠিক নিচে নয়!",
      "মালদ্বীপ ডট সারি দক্ষিণ-পশ্চিমে (-৪৪৬ কিমি বামে)",
      "বঙ্গোপসাগরে আন্দামান ও নিকোবর দ্বীপপুঞ্জের ৩টি খাড়া ডট",
    ],
    antiTverskyTrapsEn: [
      "Alignment heuristic: never align Sri Lanka directly below India's tip—shift it ESE (+356 km E).",
      "Never mix Bangla & English labels inside the same map (100% consistent script).",
      "Never use red ink for title box or underlines.",
    ],
    antiTverskyTrapsBn: [
      "সোজা নিচে বসানোর ভুল: শ্রীলঙ্কাকে কন্যাকুমারীর ঠিক নিচে নয়, ডানে-নিচে (+৩৫৬ কিমি পূর্বে) রাখুন।",
      "মিশ্র ভাষা নিষেধ: সব বাংলা অথবা সব ইংরেজি লিখুন।",
      "শিরোনাম বক্সে লাল কালি সম্পূর্ণ নিষিদ্ধ।",
    ],
    lockedStrokes: [
      {
        strokeNumber: 1,
        secondsBudget: 8,
        instructionEn:
          "Draw India's spine: Kashmir crown top-center, sweep SW to Gujarat twin bumps, drop SE to Kanyakumari, sweep NE up Bay of Bengal coast.",
        instructionBn:
          "স্ট্রোক ১ (৮ সে.): ভারতের মেরুদণ্ড আঁকুন—কাশ্মীর থেকে গুজরাটের দুই ভাঁজ হয়ে কন্যাকুমারী ও পূর্বে বঙ্গোপসাগর উপকূল।",
      },
      {
        strokeNumber: 2,
        secondsBudget: 6,
        instructionEn:
          "Pinch narrow Siliguri Corridor, loop clockwise around Seven Sisters, tuck Bangladesh under Meghalaya, drop Myanmar down right margin.",
        instructionBn:
          "স্ট্রোক ২ (৬ সে.): শিলিগুড়ি করিডোর চেপে সেভেন সিস্টার্স ঘুরিয়ে বাংলাদেশ ও ডানে মিয়ানমার নামান।",
      },
      {
        strokeNumber: 3,
        secondsBudget: 6,
        instructionEn:
          "Tuck Nepal & Bhutan along Himalayan shoulder; step Pakistan & Afghanistan NW from Gujarat/Kashmir.",
        instructionBn:
          "স্ট্রোক ৩ (৬ সে.): হিমালয়ের কাঁধে নেপাল-ভুটান এবং উত্তর-পশ্চিমে পাকিস্তান ও আফগানিস্তান আঁকুন।",
      },
      {
        strokeNumber: 4,
        secondsBudget: 5,
        instructionEn:
          "Place compact Sri Lanka ESE of Kanyakumari, oval dot chain for Maldives SW, and 3 vertical dots for Andaman–Nicobar.",
        instructionBn:
          "স্ট্রোক ৪ (৫ সে.): কন্যাকুমারীর পূর্বে শ্রীলঙ্কা (ছোট আকারে), পশ্চিমে মালদ্বীপ ও বঙ্গোপসাগরে আন্দামানের ৩টি ডট দিন।",
      },
    ],
    examLabelsEn: [
      "India",
      "Bangladesh",
      "Pakistan",
      "Nepal/Bhutan",
      "Sri Lanka",
      "Maldives",
      "Andaman–Nicobar",
    ],
    examLabelsBn: [
      "ভারত",
      "বাংলাদেশ",
      "পাকিস্তান",
      "নেপাল/ভুটান",
      "শ্রীলঙ্কা",
      "মালদ্বীপ",
      "আন্দামান-নিকোবর",
    ],
    analyticalCaptionEn:
      "Fig: South Asia (SAARC) & Indian Ocean Geostrategic Offset Schematic",
    analyticalCaptionBn:
      "চিত্র: দক্ষিণ এশিয়া (সার্ক) ও ভারত মহাসাগরের ভূকৌশলগত অবস্থান",
    proseAnchorEn:
      "As depicted in the South Asia schematic, Bangladesh sits at the overland hinge between mainland India and its northeastern states while Sri Lanka and Maldives flank key Indian Ocean sea lanes.",
    proseAnchorBn:
      "দক্ষিণ এশিয়ার মানচিত্রে স্পষ্ট যে বাংলাদেশ স্থলভাবে ভারতের মূল ভূখণ্ড ও উত্তর-পূর্বাঞ্চলের মধ্যবর্তী কৌশলগত সংযোগস্থলে অবস্থিত।",
    auditCheckpoints: [
      "All 8 SAARC countries visible",
      "Sri Lanka shifted ESE (not straight under Kanyakumari) and compactly sized",
      "Maldives dot chain SW + 3 vertical Andaman–Nicobar dots included",
      "100% single language labels & blue/black ink only",
    ],
  },
  {
    code: "M4",
    introDay: 28,
    tier: 1,
    orientation: "portrait_6x8",
    boxSizeCm: "6 × 8 cm",
    nameEn: "Israel–Palestine & Gaza Strip Inset",
    nameBn: "ইসরায়েল–ফিলিস্তিন ও গাজা ইনসেট",
    paperFitEn: "Tier 1 — IA (Middle East Conflict, UN/ICJ)",
    paperFitBn: "টিয়ার ১ — আন্তর্জাতিক বিষয়াবলি (মধ্যপ্রাচ্য সংকট, জাতিসংঘ/ICJ)",
    relationToUploadsEn:
      "Ref: Israel–Palestine.png (adds 22.9° Levant & 41.5° Gaza tilt, West Bank/Egypt labels, Magen Oz & Morag corridors)",
    relationToUploadsBn:
      "রেফারেন্স: ইসরায়েল–ফিলিস্তিন ও গাজা ম্যাপ (২২.৯° লেভান্ট ও ৪১.৫° গাজা কোণ, পশ্চিম তীর/মিশর লেবেল ও ২০২৫ করিডোর)",
    referenceImageUrl: "/maps/m4-israel-palestine-gaza.png",
    referenceCaptionEn:
      "Israel–Palestine & Gaza Strip Reference Map (map/Israel–Palestine.png)",
    referenceCaptionBn:
      "ইসরায়েল–ফিলিস্তিন ও গাজা রেফারেন্স ম্যাপ (map/Israel–Palestine.png)",
    targetExamSpeedLabel: "25–30 sec",
    targetExamMinSecs: 25,
    targetExamMaxSecs: 30,
    mustShowAnchorsEn: [
      "22.9°-tilted Levant coast (Lebanon down-SW to Rafah, bending left into Egypt)",
      "Jordan River–Dead Sea–Wadi Araba line to Gulf of Aqaba (Red Sea) apex",
      "Labeled West Bank (kidney shape), Lebanon, Syria, Jordan, Egypt/Sinai",
      "41.5° NE–SW slanted Gaza callout bar with Netzarim, Khan Yunis (Magen Oz), Morag, Rafah, Philadelphi",
    ],
    mustShowAnchorsBn: [
      "২২.৯° বাঁকা লেভান্ট উপকূল (লেবানন থেকে দক্ষিণ-পশ্চিমে রাফাহ হয়ে মিশরে বাঁক)",
      "জর্ডান নদী–মৃত সাগর–লোহিত সাগর (আকাবা উপসাগর) সরলরেখা",
      "লেবেলযুক্ত পশ্চিম তীর, লেবানন, সিরিয়া, জর্ডান ও মিশর/সিনাই",
      "৪১.৫° NE–SW হেলানো গাজা ইনসেট বার: নেৎজারিম, খান ইউনিস (ম্যাগেন ওজ), মোরাগ, রাফাহ ও ফিলাডেলফি করিডোর",
    ],
    antiTverskyTrapsEn: [
      "Rotation heuristic: NEVER draw Gaza or Levant straight vertical—Levant tilts 22.9°, Gaza tilts 41.5° NE–SW.",
      "Never leave Egypt/Sinai or West Bank unlabeled.",
      "Blue/black ballpoint pen ONLY (no red/magenta ink).",
    ],
    antiTverskyTrapsBn: [
      "সোজা খাড়া করার ভুল: লেভান্ট উপকূল ২২.৯° এবং গাজা ৪১.৫° উত্তর-পূর্ব থেকে দক্ষিণ-পশ্চিমে হেলানো!",
      "মিশর/সিনাই ও পশ্চিম তীর অবশ্যই লেবেল করবেন।",
      "লাল বা ম্যাজেন্টা কালি ব্যবহার করবেন না।",
    ],
    lockedStrokes: [
      {
        strokeNumber: 1,
        secondsBudget: 7,
        instructionEn:
          "Draw smooth 23°-tilted coastline from Lebanon (top-right) down-SW to Rafah, then bend left along Egypt's Mediterranean shore.",
        instructionBn:
          "স্ট্রোক ১ (৭ সে.): উপর-ডান লেবানন থেকে ২৩° বাঁকা উপকূল টেনে রাফাহ হয়ে বাঁয়ে মিশরের ভূমধ্যসাগর তীরে নিন।",
      },
      {
        strokeNumber: 2,
        secondsBudget: 8,
        instructionEn:
          "Drop straight Jordan River–Dead Sea–Wadi Araba line to Red Sea apex; tuck kidney-shaped West Bank against its west edge + borders for Lebanon, Syria, Jordan, Egypt.",
        instructionBn:
          "স্ট্রোক ২ (৮ সে.): জর্ডান নদী-মৃত সাগর রেখা আকাবা শীর্ষে নামিয়ে কিডনি আকারের পশ্চিম তীর ও প্রতিবেশী সীমানা (সিরিয়া, জর্ডান, মিশর) আঁকুন।",
      },
      {
        strokeNumber: 3,
        secondsBudget: 10,
        instructionEn:
          "Pull 2 callout lines from Gaza to an enlarged 41.5° NE–SW slanted Gaza bar sliced N→S: Netzarim, Khan Yunis (Magen Oz), Morag Axis, Rafah & Philadelphi Corridor.",
        instructionBn:
          "স্ট্রোক ৩ (১০ সে.): গাজা থেকে কলআউট টেনে ৪১.৫° হেলানো গাজা বারে নেৎজারিম, খান ইউনিস (ম্যাগেন ওজ), মোরাগ অ্যাক্সিস, রাফাহ ও ফিলাডেলফি দেখান।",
      },
    ],
    examLabelsEn: [
      "West Bank",
      "Egypt / Sinai",
      "Jordan",
      "Syria / Lebanon",
      "Netzarim",
      "Magen Oz / Morag",
      "Philadelphi",
    ],
    examLabelsBn: [
      "পশ্চিম তীর",
      "মিশর / সিনাই",
      "জর্ডান",
      "সিরিয়া / লেবানন",
      "নেৎজারিম",
      "ম্যাগেন ওজ / মোরাগ",
      "ফিলাডেলফি",
    ],
    analyticalCaptionEn:
      "Fig: Levant Theater & 41.5° Gaza Tactical Corridors (Netzarim, Magen Oz, Morag, Philadelphi)",
    analyticalCaptionBn:
      "চিত্র: লেভান্ট ও ৪১.৫° গাজা করিডোরসমূহ (নেৎজারিম, ম্যাগেন ওজ, মোরাগ, ফিলাডেলফি)",
    proseAnchorEn:
      "As mapped in the Levant schematic, control over the Philadelphi border strip and internal Magen Oz–Morag corridors fragments southern Gaza between Khan Yunis and Rafah.",
    proseAnchorBn:
      "চিত্রে দৃশ্যমান, ফিলাডেলফি ও অভ্যন্তরীণ মোরাগ-ম্যাগেন ওজ করিডোর গাজাকে উত্তর-দক্ষিণে বিভক্ত করে কৌশলগত নিয়ন্ত্রণ প্রতিষ্ঠা করেছে।",
    auditCheckpoints: [
      "Levant coast visibly tilted ~23° NE–SW (not vertical)",
      "West Bank & Egypt/Sinai explicitly labeled",
      "Gaza inset bar slanted ~41.5° NE–SW with updated 2025 corridors",
      "Blue/black ink only (zero red/magenta pen)",
    ],
  },
  {
    code: "M5",
    introDay: 37,
    tier: 1,
    orientation: "landscape_8x6",
    boxSizeCm: "8 × 6 cm",
    nameEn: "World Map (6 Continents on 3 Latitude Rails)",
    nameBn: "বিশ্ব মানচিত্র (৩-অক্ষরেখা ৬-মহাদেশ)",
    paperFitEn: "Tier 1 — IA Universal Fallback, Essays, Climate/UN",
    paperFitBn: "টিয়ার ১ — যে কোনো আন্তর্জাতিক প্রশ্ন, রচনা, জলবায়ু ও জাতিসংঘ",
    relationToUploadsEn:
      "Ref: world.jpg (universal 25–30s fallback map on 3 horizontal latitude rails)",
    relationToUploadsBn:
      "রেফারেন্স: বিশ্ব মানচিত্র (map/world.jpg — ৩টি অক্ষরেখা রেলের ওপর ২৫–৩০ সেকেন্ডের সর্বজনীন ম্যাপ)",
    referenceImageUrl: "/maps/m5-world-continents.jpg",
    referenceCaptionEn: "World Continents Reference Map (map/world.jpg)",
    referenceCaptionBn: "বিশ্ব মহাদেশ রেফারেন্স ম্যাপ (map/world.jpg)",
    targetExamSpeedLabel: "25–30 sec",
    targetExamMinSecs: 25,
    targetExamMaxSecs: 30,
    mustShowAnchorsEn: [
      "3 horizontal latitude rails: Tropic of Cancer (upper 1/3), Equator (just below center), Tropic of Capricorn (lower 1/4)",
      "Africa dead-center crossing ALL 3 rails (Sahara on Cancer, Congo notch on Equator, Cape below Capricorn)",
      "Australia bottom-right bisected squarely by Capricorn",
      "South America shifted distinctly EAST of North America (anti-alignment rule)",
    ],
    mustShowAnchorsBn: [
      "৩টি অনুভূমিক রেল: কর্কটক্রান্তি (উপরের ১/৩), বিষুবরেখা (মাঝের সামান্য নিচে), মকরক্রান্তি (নিচের ১/৪)",
      "মাঝে আফ্রিকা ৩টি রেখাকেই ছেদ করে (সাহারা কর্কটে, কঙ্গো খাঁজ বিষুবে, কেপ মকরের নিচে)",
      "ডান-নিচে অস্ট্রেলিয়াকে মকরক্রান্তি মাঝবরাবর কাটে",
      "দক্ষিণ আমেরিকা উত্তর আমেরিকার স্পষ্ট পূর্বে (ডানে) সরানো — ঠিক নিচে নয়!",
    ],
    antiTverskyTrapsEn: [
      "Alignment heuristic: NEVER drop South America directly beneath North America—shift S. America clearly east!",
      "Keep all 3 latitude rails straight so Eurasia, Africa & Australia align accurately.",
    ],
    antiTverskyTrapsBn: [
      "সোজা নিচে নামানোর ভুল: দক্ষিণ আমেরিকাকে উত্তর আমেরিকার ঠিক নিচে আঁকবেন না—স্পষ্টভাবে ডানে (পূর্বে) সরিয়ে আঁকুন!",
      "৩টি অক্ষরেখার ওপর মহাদেশগুলোর সঠিক অবস্থান বজায় রাখুন।",
    ],
    lockedStrokes: [
      {
        strokeNumber: 1,
        secondsBudget: 7,
        instructionEn:
          "Mentally place 3 rails (Cancer, Equator, Capricorn). Sketch Africa dead-center crossing all 3 (Sahara on Cancer, Congo notch on Equator, Cape below Capricorn).",
        instructionBn:
          "স্ট্রোক ১ (৭ সে.): মনে মনে ৩টি রেখা ধরে মাঝে আফ্রিকা আঁকুন যেন ৩টি রেখাই অতিক্রম করে।",
      },
      {
        strokeNumber: 2,
        secondsBudget: 8,
        instructionEn:
          "Sweep Eurasia across top: compact Europe, Arabian wedge pointing SE at Cancer, India straddling Cancer, SE Asia/Indonesia on Equator, smooth Siberian arc.",
        instructionBn:
          "স্ট্রোক ২ (৮ সে.): উপরে ইউরেশিয়া—ইউরোপ, কর্কটে আরব উপদ্বীপ ও ভারত, বিষুবরেখায় ইন্দোনেশিয়া ও সাইবেরিয়া।",
      },
      {
        strokeNumber: 3,
        secondsBudget: 5,
        instructionEn:
          "Drop Australia bottom-right, bisected squarely by the Tropic of Capricorn.",
        instructionBn:
          "স্ট্রোক ৩ (৫ সে.): ডান-নিচে অস্ট্রেলিয়া আঁকুন যেন মকরক্রান্তি মাঝখান দিয়ে যায়।",
      },
      {
        strokeNumber: 4,
        secondsBudget: 7,
        instructionEn:
          "On the left, draw North America (Mexico on Cancer) and shift South America distinctly EAST of North America crossing Equator & Capricorn.",
        instructionBn:
          "স্ট্রোক ৪ (৭ সে.): বামে উত্তর আমেরিকা (মেক্সিকো কর্কটে) এবং তার ডানে-নিচে দক্ষিণ আমেরিকা (বিষুব ও মকর অতিক্রমী) আঁকুন।",
      },
    ],
    examLabelsEn: [
      "Tropic of Cancer",
      "Equator",
      "Tropic of Capricorn",
      "Africa",
      "Eurasia",
      "N. America",
      "S. America / Aus",
    ],
    examLabelsBn: [
      "কর্কটক্রান্তি",
      "বিষুবরেখা",
      "মকরক্রান্তি",
      "আফ্রিকা",
      "ইউরেশিয়া",
      "উ. আমেরিকা",
      "দ. আমেরিকা / অস্ট্রেলিয়া",
    ],
    analyticalCaptionEn:
      "Fig: 6-Continent World Schematic on 3 Latitude Rails (Cancer, Equator, Capricorn)",
    analyticalCaptionBn:
      "চিত্র: ৩ অক্ষরেখা ভিত্তিক ৬-মহাদেশের বিশ্ব মানচিত্র",
    proseAnchorEn:
      "As mapped on the global schematic, shifting trade and climate pressures cluster predominantly along the tropical belt bounded by Cancer and Capricorn.",
    proseAnchorBn:
      "উপরের বিশ্ব মানচিত্রে দৃশ্যমান, বৈশ্বিক বাণিজ্য ও জলবায়ু ঝুঁকির মূল কেন্দ্র কর্কট থেকে মকরক্রান্তির মধ্যবর্তী অঞ্চল।",
    auditCheckpoints: [
      "Africa crosses all 3 latitude rails (Cancer, Equator, Capricorn)",
      "South America shifted distinctly EAST of North America",
      "Australia bottom-right bisected by Capricorn",
      "Arabia, India & Indonesia in recognizable positions",
    ],
  },
  {
    code: "M6",
    introDay: 46,
    tier: 1,
    orientation: "landscape_8x6",
    boxSizeCm: "8 × 6 cm",
    nameEn: "Persian Gulf, Strait of Hormuz & Middle East",
    nameBn: "পারস্য উপসাগর, হরমুজ প্রণালী ও মধ্যপ্রাচ্য",
    paperFitEn: "Tier 1 — IA (Energy Security, Iran–Gulf, Chokepoints)",
    paperFitBn: "টিয়ার ১ — আন্তর্জাতিক (জ্বালানি নিরাপত্তা, ইরান–উপসাগর, হরমুজ প্রণালী)",
    relationToUploadsEn:
      "Ref: gulf and middle east.png (Iraq, Kuwait, Iran, Saudi Arabia, Qatar, Bahrain, UAE, Oman, Strait of Hormuz, Gulf of Oman)",
    relationToUploadsBn:
      "রেফারেন্স: পারস্য উপসাগর ও মধ্যপ্রাচ্য ম্যাপ (ইরাক, কুয়েত, ইরান, সৌদি, কাতার, আমিরাত, ওমান ও হরমুজ প্রণালী)",
    referenceImageUrl: "/maps/m6-persian-gulf-hormuz.png",
    referenceCaptionEn:
      "Persian Gulf & Strait of Hormuz Reference Map (map/gulf and middle east.png)",
    referenceCaptionBn:
      "পারস্য উপসাগর ও হরমুজ প্রণালী রেফারেন্স ম্যাপ (map/gulf and middle east.png)",
    targetExamSpeedLabel: "20–25 sec",
    targetExamMinSecs: 20,
    targetExamMaxSecs: 25,
    mustShowAnchorsEn: [
      "NW–SE slanted Persian Gulf corridor from Kuwait/Iraq down to Strait of Hormuz",
      "Strait of Hormuz pinch connecting Persian Gulf to Gulf of Oman",
      "Iran along entire north shore; Saudi Arabia, Qatar thumb, UAE & Oman along south shore",
      "Optional exam extension: tick Suez/Red Sea–Bab el-Mandeb on far left for broader Middle East prompts",
    ],
    mustShowAnchorsBn: [
      "উত্তর-পশ্চিম থেকে দক্ষিণ-পূর্বে হেলানো পারস্য উপসাগর (ইরাক/কুয়েত থেকে হরমুজ)",
      "পারস্য উপসাগর ও ওমান উপসাগরের মাঝে সরু হরমুজ প্রণালী",
      "উত্তরে ইরান; দক্ষিণে সৌদি আরব, কাতার উপদ্বীপ, সংযুক্ত আরব আমিরাত ও ওমান",
      "বৃহত্তর মধ্যপ্রাচ্য প্রশ্নে বামে সুয়েজ–লোহিত সাগর–বাব এল-মান্দেব তীর যোগ করুন",
    ],
    antiTverskyTrapsEn: [
      "Keep the Persian Gulf slanted NW–SE (do not draw it pure horizontal or pure vertical).",
      "Show Qatar jutting northward and Musandam/Oman pinching Iran across the Strait of Hormuz.",
    ],
    antiTverskyTrapsBn: [
      "পারস্য উপসাগরটি উত্তর-পশ্চিম থেকে দক্ষিণ-পূর্বে হেলানো রাখবেন।",
      "দক্ষিণ তীরে ছোট কাতার উপদ্বীপ ও হরমুজ প্রণালীতে ওমান–ইরানের সরু মুখ স্পষ্ট দেখাবেন।",
    ],
    lockedStrokes: [
      {
        strokeNumber: 1,
        secondsBudget: 6,
        instructionEn:
          "Draw Iran's southern shore sweeping NW→SE from Iraq/Kuwait down to a sharp bend at the Strait of Hormuz, then east along Gulf of Oman.",
        instructionBn:
          "স্ট্রোক ১ (৬ সে.): ইরাক/কুয়েত থেকে দক্ষিণ-পূর্বে ইরানের উপকূল টেনে হরমুজ প্রণালীতে ভাঁজ দিয়ে ওমান উপসাগরের দিকে নিন।",
      },
      {
        strokeNumber: 2,
        secondsBudget: 8,
        instructionEn:
          "Draw the opposite Arab shore: Kuwait pocket, Saudi coast, small Qatar peninsula, UAE curve, and Oman's Musandam tip pinching Hormuz.",
        instructionBn:
          "স্ট্রোক ২ (৮ সে.): বিপরীতে কুয়েত, সৌদি উপকূল, ছোট কাতার থাম্ব, আমিরাত ও ওমানের অগ্রভাগ দিয়ে হরমুজ প্রণালী সরু করুন।",
      },
      {
        strokeNumber: 3,
        secondsBudget: 6,
        instructionEn:
          "Box in Iraq/Kuwait NW, Saudi Arabia SW, Iran N, and add shipping arrows through Strait of Hormuz into Gulf of Oman.",
        instructionBn:
          "স্ট্রোক ৩ (৬ সে.): ইরাক, কুয়েত, সৌদি আরব ও ইরানের নাম লিখে হরমুজ প্রণালীতে জাহাজ চলাচলের তীর দিন।",
      },
    ],
    examLabelsEn: [
      "Iran",
      "Iraq / Kuwait",
      "Saudi Arabia",
      "Persian Gulf",
      "Qatar / UAE",
      "Strait of Hormuz",
      "Oman / Gulf of Oman",
    ],
    examLabelsBn: [
      "ইরান",
      "ইরাক / কুয়েত",
      "সৌদি আরব",
      "পারস্য উপসাগর",
      "কাতার / আমিরাত",
      "হরমুজ প্রণালী",
      "ওমান / ওমান উপসাগর",
    ],
    analyticalCaptionEn:
      "Fig: Persian Gulf, Strait of Hormuz & Gulf of Oman Energy Chokepoint",
    analyticalCaptionBn:
      "চিত্র: পারস্য উপসাগর, হরমুজ প্রণালী ও ওমান উপসাগর জ্বালানি করিডোর",
    proseAnchorEn:
      "As illustrated in the Persian Gulf schematic, any closure of the narrow Strait of Hormuz between Iran and Oman immediately disrupts global LNG and crude supplies.",
    proseAnchorBn:
      "উপরের চিত্রে দৃশ্যমান, ইরান ও ওমানের মধ্যবর্তী সরু হরমুজ প্রণালী বন্ধ হলে বিশ্ব ও বাংলাদেশের জ্বালানি সরবরাহ সরাসরি ঝুঁকিতে পড়ে।",
    auditCheckpoints: [
      "Persian Gulf slanted NW–SE (not flat horizontal)",
      "Strait of Hormuz pinch clearly connecting Persian Gulf & Gulf of Oman",
      "Iran, Iraq/Kuwait, Saudi Arabia, Qatar/UAE & Oman labeled",
    ],
  },
  {
    code: "M7",
    introDay: 55,
    tier: 2,
    orientation: "landscape_8x6",
    boxSizeCm: "8 × 6 cm",
    nameEn: "Bay of Bengal, String of Pearls & Strait of Malacca",
    nameBn: "বঙ্গোপসাগর, স্ট্রিং অব পার্লস ও মালাক্কা (ইন্দো-প্যাসিফিক)",
    paperFitEn:
      "Tier 2 — BA & IA (BIMSTEC, Rohingya, String of Pearls, US–China, Malacca)",
    paperFitBn:
      "টিয়ার ২ — বাংলাদেশ ও আন্তর্জাতিক (বিমসটেক, রোহিঙ্গা, স্ট্রিং অব পার্লস, চীন–ভারত, মালাক্কা)",
    relationToUploadsEn:
      "Ref: stringsof_pearls_nad malacca.webp (Bay of Bengal, India, Sri Lanka, Myanmar, Andaman–Nicobar, Strait of Malacca, South China Sea, Taiwan, Japan)",
    relationToUploadsBn:
      "রেফারেন্স: স্ট্রিং অব পার্লস ও মালাক্কা ম্যাপ (বঙ্গোপসাগর, শ্রীলঙ্কা, মিয়ানমার, আন্দামান, মালাক্কা প্রণালী, দক্ষিণ চীন সাগর ও তাইওয়ান–জাপান)",
    referenceImageUrl: "/maps/m7-indo-pacific-malacca.webp",
    referenceCaptionEn:
      "String of Pearls & Strait of Malacca Reference Map (map/stringsof_pearls_nad malacca.webp)",
    referenceCaptionBn:
      "স্ট্রিং অব পার্লস ও মালাক্কা প্রণালী রেফারেন্স ম্যাপ (map/stringsof_pearls_nad malacca.webp)",
    targetExamSpeedLabel: "25–30 sec",
    targetExamMinSecs: 25,
    targetExamMaxSecs: 30,
    mustShowAnchorsEn: [
      "India + Sri Lanka (ESE) + Maldives (SW) + Bangladesh wedged beside Myanmar/Rakhine",
      "Andaman & Nicobar Islands guarding Bay of Bengal mouth",
      "Malay Peninsula–Sumatra pinch forming Strait of Malacca",
      "South China Sea, China/Vietnam coast, Taiwan & Japan–Philippines arc + shipping lane",
    ],
    mustShowAnchorsBn: [
      "ভারত + শ্রীলঙ্কা + মালদ্বীপ + মিয়ানমার/রাখাইনের পাশে বাংলাদেশ",
      "বঙ্গোপসাগরের মুখে আন্দামান ও নিকোবর দ্বীপপুঞ্জ",
      "মালয় উপদ্বীপ ও সুমাত্রার মাঝে সরু মালাক্কা প্রণালী",
      "দক্ষিণ চীন সাগর, চীন/ভিয়েতনাম উপকূল ও তাইওয়ান–ফিলিপাইন–জাপান দ্বীপশৃঙ্খল",
    ],
    antiTverskyTrapsEn: [
      "Never waste time drawing Iran or Afghanistan on Bay of Bengal / BIMSTEC prompts.",
      "Always show Andaman–Nicobar dots and the narrow pinch between Malay Peninsula and Sumatra.",
    ],
    antiTverskyTrapsBn: [
      "বঙ্গোপসাগর বা মালাক্কা প্রশ্নে অযথা ইরান বা আফগানিস্তান আঁকবেন না।",
      "আন্দামান-নিকোবর ডট এবং মালয় উপদ্বীপ ও সুমাত্রার মধ্যবর্তী সরু মালাক্কা প্রণালী স্পষ্ট দেখাবেন।",
    ],
    lockedStrokes: [
      {
        strokeNumber: 1,
        secondsBudget: 8,
        instructionEn:
          "Draw India's peninsula + Sri Lanka (ESE) + Maldives (SW), sweep up Bay of Bengal past Bangladesh & Myanmar's Rakhine coast.",
        instructionBn:
          "স্ট্রোক ১ (৮ সে.): ভারতের উপদ্বীপ (ডানে শ্রীলঙ্কা, বামে মালদ্বীপ) থেকে বঙ্গোপসাগর ঘুরে বাংলাদেশ ও মিয়ানমারের রাখাইন উপকূল তুলুন।",
      },
      {
        strokeNumber: 2,
        secondsBudget: 8,
        instructionEn:
          "Drop Malay Peninsula SE, trace Sumatra beneath it (pinching Strait of Malacca), and sweep Vietnam & China coast north.",
        instructionBn:
          "স্ট্রোক ২ (৮ সে.): মালয় উপদ্বীপ নিচে নামিয়ে নিচে সুমাত্রা (মালাক্কা প্রণালী) দিন এবং ভিয়েতনাম ও চীন উপকূল উপরে তুলুন।",
      },
      {
        strokeNumber: 3,
        secondsBudget: 6,
        instructionEn:
          "Add 3 Andaman–Nicobar dots in Bay of Bengal + Taiwan, Philippines & Japan arc + shipping lane line through Malacca.",
        instructionBn:
          "স্ট্রোক ৩ (৬ সে.): বঙ্গোপসাগরে আন্দামানের ৩টি ডট, পূর্বে তাইওয়ান–ফিলিপাইন–জাপান এবং মালাক্কা দিয়ে নৌবাণিজ্য রেখা টানুন।",
      },
    ],
    examLabelsEn: [
      "Bay of Bengal",
      "Bangladesh / Myanmar",
      "Andaman–Nicobar",
      "Strait of Malacca",
      "South China Sea",
      "China / Taiwan",
      "Sri Lanka / Singapore",
    ],
    examLabelsBn: [
      "বঙ্গোপসাগর",
      "বাংলাদেশ / মিয়ানমার",
      "আন্দামান-নিকোবর",
      "মালাক্কা প্রণালী",
      "দক্ষিণ চীন সাগর",
      "চীন / তাইওয়ান",
      "শ্রীলঙ্কা / সিঙ্গাপুর",
    ],
    analyticalCaptionEn:
      "Fig: Bay of Bengal, String of Pearls & Strait of Malacca Maritime Axis",
    analyticalCaptionBn:
      "চিত্র: বঙ্গোপসাগর, স্ট্রিং অব পার্লস ও মালাক্কা প্রণালী সমুদ্র রুট",
    proseAnchorEn:
      "As shown in the Indo-Pacific schematic, Andaman–Nicobar and the Strait of Malacca sit at the maritime choke linking the Bay of Bengal to the South China Sea.",
    proseAnchorBn:
      "উপরের চিত্রে স্পষ্ট, আন্দামান-নিকোবর ও মালাক্কা প্রণালী বঙ্গোপসাগর এবং দক্ষিণ চীন সাগরের সংযোগপথের মূল নিয়ন্ত্রক।",
    auditCheckpoints: [
      "Bay of Bengal + Bangladesh + Myanmar + Sri Lanka + Andaman dots visible",
      "Malay Peninsula + Sumatra clearly pinching Strait of Malacca",
      "South China Sea + Taiwan/Philippines/Japan arc visible",
    ],
  },
];

export const MODULAR_OVERLAYS_6: readonly OverlaySpec[] = [
  {
    code: "O1",
    introDay: 181,
    compatibleBases: ["M1"],
    nameEn: "Transboundary Rivers & Hydro-Politics",
    nameBn: "আন্তঃসীমান্ত নদী ও পানি রাজনীতি (৩-স্ট্রোক Y-নেটওয়ার্ক)",
    targetOverlaySecs: 8,
    drawStepsEn: [
      "Stroke 1: Padma/Ganges entering at Chapainawabganj (mark Farakka point — Dec 2026 Ganges Water Sharing Treaty expiry/renewal!).",
      "Stroke 2: Jamuna/Brahmaputra descending south from Kurigram (with Teesta joining from NW).",
      "Stroke 3: Meghna/Surma–Kushiyara entering diagonally from Sylhet to meet Padma near Chandpur.",
    ],
    drawStepsBn: [
      "১. চাঁপাইনবাবগঞ্জ দিয়ে পদ্মা/গঙ্গা প্রবেশ (ফারাক্কা পয়েন্ট — ডিসেম্বর ২০২৬ গঙ্গা চুক্তি নবায়ন ইস্যু!)।",
      "২. কুড়িগ্রাম দিয়ে যমুনা/ব্রহ্মপুত্র নেমে আসা + উত্তর-পশ্চিম থেকে তিস্তা যুক্ত হওয়া।",
      "৩. সিলেট থেকে সুরমা–কুশিয়ারা/মেঘনা কোনাকুনি এসে চাঁদপুরের কাছে পদ্মায় মিলিত হওয়া।",
    ],
    keyFactsEn: [
      "57 transboundary rivers (54 with India, 3 with Myanmar)",
      "1996 Ganges Water Sharing Treaty 30-year expiry in Dec 2026",
      "Padma + Jamuna meet at Goalanda; Padma + Meghna meet near Chandpur",
    ],
    keyFactsBn: [
      "মোট ৫৭টি আন্তঃসীমান্ত নদী (ভারত ৫৪, মিয়ানমার ৩)",
      "১৯৯৬ সালের ৩০-বছর মেয়াদি গঙ্গা চুক্তির মেয়াদ ডিসেম্বর ২০২৬-এ শেষ/নবায়ন",
      "পদ্মা+যমুনা = গোয়ালন্দ; পদ্মা+মেঘনা = চাঁদপুর",
    ],
  },
  {
    code: "O2",
    introDay: 184,
    compatibleBases: ["M1"],
    nameEn: "1971 Liberation War 11 Sectors",
    nameBn: "১৯৭১ মুক্তিযুদ্ধের ১১টি সেক্টর",
    targetOverlaySecs: 10,
    drawStepsEn: [
      "Write quick numeric sector tags 1→11 across M1 (counter-clockwise SE → N → W → S).",
      "Draw Sector 10 as wavy maritime arrows along coast & inland rivers (no regular sector commander).",
    ],
    drawStepsBn: [
      "M1-এর ওপর দ্রুত ১→১১ নম্বর বসান: ১ (চট্টগ্রাম/CHT), ২ (ঢাকা–কুমিল্লা–ফরিদপুর–নোয়াখালী), ৩ (হবিগঞ্জ–কিশোরগঞ্জ–উ.পূ. ঢাকা), ৪–৫ (পূর্ব ও পশ্চিম সিলেট), ৬ (রংপুর–ঠাকুরগাঁও), ৭ (রাজশাহী–বগুড়া–পাবনা), ৮ (কুষ্টিয়া–যশোর–খুলনা), ৯ (বরিশাল–পটুয়াখালী), ১১ (ময়মনসিংহ–টাঙ্গাইল)।",
      "সেক্টর ১০: উপকূল ও নৌপথে ঢেউখেলানো তীর আঁকুন (নিয়মিত সেক্টর কমান্ডার ছিলেন না)।",
    ],
    keyFactsEn: [
      "Sectors 1–11 rapid zoning (4–5 in Sylhet; 2 Dhaka-Cumilla; 6 Rangpur-Thakurgaon)",
      "Sector 10 = Naval/Inland Waterways (no regular commander)",
    ],
    keyFactsBn: [
      "১–১১ সেক্টরের দ্রুত অবস্থান (৪ ও ৫ সিলেট; ২ ঢাকা–কুমিল্লা; ৬ রংপুর)",
      "সেক্টর ১০ = নৌ কমান্ডো ও অভ্যন্তরীণ নৌপথ (নিয়মিত সেক্টর কমান্ডারবিহীন)",
    ],
  },
  {
    code: "O3",
    introDay: 187,
    compatibleBases: ["M1"],
    nameEn: "Divisions, Tropic of Cancer & 4 Extreme Points",
    nameBn: "৮ বিভাগ, কর্কটক্রান্তি ও ৪ প্রান্তবিন্দু",
    targetOverlaySecs: 9,
    drawStepsEn: [
      "Place 8 divisional dots (Rangpur, Rajshahi, Mymensingh, Sylhet, Dhaka, Khulna, Barishal, Chattogram).",
      "Draw 23.5°N Tropic of Cancer × 90°E crosshair at Bhanga, Faridpur + 4 extreme points (Banglabandha N, Chhera Dwip S, Akhainthong E, Manakosa W).",
    ],
    drawStepsBn: [
      "৮টি বিভাগের সংক্ষিপ্ত ডট দিন (রংপুর, রাজশাহী, ময়মনসিংহ, সিলেট, ঢাকা, খুলনা, বরিশাল, চট্টগ্রাম)।",
      "ভাঙ্গায় ২৩.৫°N × ৯০°E ক্রসহেয়ার + ৪ প্রান্তবিন্দু (বাংলাবান্ধা, ছেঁড়া দ্বীপ, আখাইনঠং, মনাকষা) দেখান।",
    ],
    keyFactsEn: [
      "Bhanga, Faridpur = 23.5°N × 90°E intersection",
      "4 Extremities: N Banglabandha, S Chhera Dwip, E Akhainthong, W Manakosa",
    ],
    keyFactsBn: [
      "ভাঙ্গা, ফরিদপুর = ২৩.৫° উত্তর অক্ষরেখা × ৯০° পূর্ব দ্রাঘিমা ছেদবিন্দু",
      "উ. বাংলাবান্ধা, দ. ছেঁড়া দ্বীপ, পূ. আখাইনঠং (থানচি), প. মনাকষা",
    ],
  },
  {
    code: "O4",
    introDay: 190,
    compatibleBases: ["M1"],
    nameEn: "Economic Ports & Delta Plan 2100 Hotspots",
    nameBn: "সমুদ্রবন্দর ও ব-দ্বীপ পরিকল্পনা ২১০০ হটস্পট",
    targetOverlaySecs: 10,
    drawStepsEn: [
      "Mark 4 coastal/deep-sea ports: Mongla, Payra, Chattogram, and Matarbari.",
      "Lightly hatch 4 Delta Plan 2100 hazard pockets: Sundarbans cyclone belt, Sylhet Haor flash-flood pocket, Padma–Jamuna erosion corridor, NW drought belt.",
    ],
    drawStepsBn: [
      "৪টি বন্দর চিহ্নিত করুন: মোংলা, পায়রা, চট্টগ্রাম ও মাতারবাড়ি গভীর সমুদ্রবন্দর।",
      "ডেল্টা প্ল্যান ২১০০-এর ৪টি ঝুঁকি অঞ্চল হালকা দাগ দিন: সুন্দরবন ঘূর্ণিঝড় বলয়, সিলেট হাওর আকস্মিক বন্যা, পদ্মা–যমুনা ভাঙন, বরেন্দ্র খরা অঞ্চল।",
    ],
    keyFactsEn: [
      "Ports: Chattogram, Mongla, Payra, under-development Matarbari",
      "Aligned with Bangladesh Delta Plan 2100's 6 core water-and-flood goals",
    ],
    keyFactsBn: [
      "৪ বন্দর: চট্টগ্রাম, মোংলা, পায়রা ও মাতারবাড়ি",
      "ব-দ্বীপ পরিকল্পনা ২১০০-এর ৬টি মূল পানি ও বন্যা-সুরক্ষা লক্ষ্য",
    ],
  },
  {
    code: "O5",
    introDay: 193,
    compatibleBases: ["M5", "M6", "M7"],
    nameEn: "Global Maritime Chokepoints & Connectivity",
    nameBn: "বৈশ্বিক সামুদ্রিক চোকপয়েন্ট ও বাণিজ্য রুট",
    targetOverlaySecs: 9,
    drawStepsEn: [
      "Draw arrow-choked pinch points on M5 (or M6/M7): Panama Canal, Suez Canal / Bab el-Mandeb, Strait of Hormuz, Strait of Malacca.",
      "Connect Europe ↔ Middle East ↔ Bay of Bengal ↔ East Asia shipping arc.",
    ],
    drawStepsBn: [
      "M5 (বা M6/M7)-এর ওপর ৪টি প্রণালীতে তীর দিন: পানামা খাল, সুয়েজ/বাব এল-মান্দেব, হরমুজ প্রণালী ও মালাক্কা প্রণালী।",
      "ইউরোপ ↔ মধ্যপ্রাচ্য ↔ বঙ্গোপসাগর ↔ পূর্ব এশিয়া নৌবাণিজ্য রেখা টানুন।",
    ],
    keyFactsEn: [
      "4 pinch points: Panama, Suez/Bab el-Mandeb, Hormuz, Malacca",
      "Links global energy/container chokepoints to Bay of Bengal",
    ],
    keyFactsBn: [
      "৪ প্রধান চোকপয়েন্ট: পানামা, সুয়েজ/বাব এল-মান্দেব, হরমুজ, মালাক্কা",
      "বৈশ্বিক জ্বালানি ও কন্টেইনার বাণিজ্যের মূল নিয়ন্ত্রক",
    ],
  },
  {
    code: "O6",
    introDay: 196,
    compatibleBases: ["M5"],
    nameEn: "Diplomatic, Climate & UN Peacekeeping Footprint",
    nameBn: "কূটনীতি, জলবায়ু ঝুঁকি ও জাতিসংঘ শান্তিরক্ষা",
    targetOverlaySecs: 9,
    drawStepsEn: [
      "Shade target regions on M5 (World): UN peacekeeping belts (Africa/Middle East), climate-vulnerable delta/island belt, or multilateral blocs (EU, ASEAN, BIMSTEC, SAARC).",
    ],
    drawStepsBn: [
      "M5 (বিশ্ব মানচিত্র)-এর ওপর প্রশ্নের বিষয় অনুযায়ী অঞ্চল শেড করুন: জাতিসংঘ শান্তিরক্ষা মিশন, জলবায়ু ঝুঁকি বলয় বা জোট (EU, ASEAN, BIMSTEC, SAARC)।",
    ],
    keyFactsEn: [
      "Adapts universal M5 World fallback to UN Peacekeeping, Climate Loss & Damage, or multilateral blocs",
    ],
    keyFactsBn: [
      "জাতিসংঘ শান্তিরক্ষা, জলবায়ু তহবিল বা আঞ্চলিক জোটের যেকোনো প্রশ্নে M5-এ ৮ সেকেন্ডে ব্যবহারযোগ্য",
    ],
  },
];

export const COLD_BCS_PROMPT_BANK: readonly ColdBcsPromptSpec[] = [
  {
    id: "p_maritime",
    paper: "BA_10",
    marks: 10,
    timeBudgetLabel: "12.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M2",
    recommendedOverlay: null,
    promptEn:
      "Assess the economic significance of Bangladesh's maritime boundary verdicts (ITLOS 2012 & PCA 2014) for the Blue Economy.",
    promptBn:
      "ব্লু ইকোনমির প্রেক্ষাপটে বাংলাদেশের সমুদ্রসীমা রায়ের (ITLOS ২০১২ ও PCA ২০১৪) অর্থনৈতিক গুরুত্ব মূল্যায়ন করুন।",
    modelProseAnchorEn:
      "As shown in the schematic below, Bangladesh's coastal concavity triggered a 130 NM equidistance cut-off, prompting ITLOS (215°) and PCA (177°30') to secure 118,813 sq km.",
    modelProseAnchorBn:
      "নিচের চিত্রে দৃশ্যমান, উপকূলীয় খাঁজের কারণে সমদূরত্ব রেখার পরিবর্তে ন্যায্যতা নীতিতে ১,১৮,৮১৩ বর্গ কিমি ও ২টি ধূসর অঞ্চল অর্জিত হয়েছে।",
    returnOnTimeNoteEn:
      "Deploy M2 (25s = 3.5% of 12m budget). Must show 118,813 sq km, 12/24/200/350 NM & Grey Areas.",
    returnOnTimeNoteBn:
      "M2 আঁকুন (২৫ সে. = ১২ মিনিটের মাত্র ৩.৫%)। ১,১৮,৮১৩ বর্গ কিমি, ১২/২৪/২০০/৩৫০ NM ও ধূসর অঞ্চল দিন।",
  },
  {
    id: "p_ganges_rivers",
    paper: "BA_10",
    marks: 10,
    timeBudgetLabel: "12.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M1",
    recommendedOverlay: "O1",
    promptEn:
      "Discuss Bangladesh's transboundary river challenges in light of the December 2026 expiry of the 1996 Ganges Water Sharing Treaty and Teesta deadlock.",
    promptBn:
      "১৯৯৬ সালের গঙ্গা পানি বণ্টন চুক্তির মেয়াদোত্তীর্ণ ও তিস্তা সংকটের আলোকে বাংলাদেশের আন্তঃসীমান্ত নদী ব্যবস্থাপনার চ্যালেঞ্জ আলোচনা করুন।",
    modelProseAnchorEn:
      "As depicted in the river schematic, the Padma–Jamuna–Meghna basin relies on dry-season inflows entering via Farakka and Teesta before converging near Chandpur.",
    modelProseAnchorBn:
      "উপরের নদী মানচিত্রে স্পষ্ট, পদ্মা–যমুনা–মেঘনা অববাহিকার শুষ্ক মৌসুমের প্রবাহ ফারাক্কা ও তিস্তার উজানের ওপর নির্ভরশীল।",
    returnOnTimeNoteEn:
      "Deploy M1 + O1 (25s). Mark Farakka, Teesta, Jamuna, Padma, Meghna & Chandpur confluence.",
    returnOnTimeNoteBn:
      "M1 + O1 আঁকুন (২৫ সে.)। ফারাক্কা, তিস্তা, যমুনা, পদ্মা, মেঘনা ও চাঁদপুর দেখান।",
  },
  {
    id: "p_1971_sectors",
    paper: "BA_10",
    marks: 10,
    timeBudgetLabel: "12.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M1",
    recommendedOverlay: "O2",
    promptEn:
      "Explain the strategic organization of the 11 Liberation War Sectors of 1971 and the unique operational role of Sector 10.",
    promptBn:
      "১৯৭১ সালের মুক্তিযুদ্ধের ১১টি সেক্টরের কৌশলগত বিন্যাস ও ১০নং সেক্টরের স্বতন্ত্র ভূমিকা আলোচনা করুন।",
    modelProseAnchorEn:
      "As plotted on the 11-sector schematic, Sectors 1–9 and 11 divided territorial defense while Sector 10 operated across inland rivers and maritime ports without a regular sector commander.",
    modelProseAnchorBn:
      "মানচিত্রে প্রদর্শিত ১–১১ সেক্টরের মধ্যে ১০নং সেক্টর ছিল নিয়মিত সেক্টর কমান্ডারবিহীন নৌ কমান্ডো ও উপকূলীয় অঞ্চল।",
    returnOnTimeNoteEn:
      "Deploy M1 + O2 (25s). Use wavy arrows for Sector 10 along the coast.",
    returnOnTimeNoteBn:
      "M1 + O2 আঁকুন (২৫ সে.)। সেক্টর ১০-এ উপকূল ও নদীতে ঢেউখেলানো তীর দিন।",
  },
  {
    id: "p_delta_ports",
    paper: "BA_10",
    marks: 10,
    timeBudgetLabel: "12.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M1",
    recommendedOverlay: "O4",
    promptEn:
      "How do Bangladesh's Delta Plan 2100 hotspots interact with coastal port development at Chattogram, Mongla, Payra, and Matarbari?",
    promptBn:
      "বাংলাদেশ ব-দ্বীপ পরিকল্পনা ২১০০-এর ঝুঁকি অঞ্চলগুলোর সাথে চট্টগ্রাম, মোংলা, পায়রা ও মাতারবাড়ি বন্দরের সম্পর্ক বিশ্লেষণ করুন।",
    modelProseAnchorEn:
      "As shown in the Delta schematic, port expansion along the cyclone-prone coast balances climate resilience with river-erosion and haor flood goals.",
    modelProseAnchorBn:
      "ডেল্টা মানচিত্রে দৃশ্যমান, উপকূলীয় বন্দর উন্নয়ন ও ঘূর্ণিঝড়-হাওর ঝুঁকি মোকাবিলা পরস্পর সংযুক্ত।",
    returnOnTimeNoteEn:
      "Deploy M1 + O4 (25s). Mark 4 ports + 4 shaded Delta Plan hazard pockets.",
    returnOnTimeNoteBn: "M1 + O4 আঁকুন (২৫ সে.)। ৪ বন্দর ও ৪টি ঝুঁকি অঞ্চল দেখান।",
  },
  {
    id: "p_bimstec_rohingya",
    paper: "IA_15",
    marks: 15,
    timeBudgetLabel: "27.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M7",
    recommendedOverlay: null,
    promptEn:
      "Evaluate Bangladesh's strategic leverage at the Bay of Bengal amid BIMSTEC connectivity, the Rakhine crisis, and China's String of Pearls / Malacca approach.",
    promptBn:
      "বিমসটেক কানেক্টিভিটি, রাখাইন সংকট ও চীনের স্ট্রিং অব পার্লস/মালাক্কা নীতির প্রেক্ষাপটে বঙ্গোপসাগর অঞ্চলে বাংলাদেশের ভূকৌশলগত গুরুত্ব বিশ্লেষণ করুন।",
    modelProseAnchorEn:
      "As illustrated in the Bay of Bengal–Malacca schematic, Bangladesh sits between India's northeastern corridor and Myanmar's Rakhine coast facing Andaman–Nicobar and the Strait of Malacca.",
    modelProseAnchorBn:
      "বঙ্গোপসাগর–মালাক্কা চিত্রে স্পষ্ট, বাংলাদেশ ভারতের উত্তর-পূর্বাঞ্চল ও মিয়ানমারের রাখাইন উপকূলের মধ্যবর্তী প্রধান সামুদ্রিক সংযোগস্থল।",
    returnOnTimeNoteEn:
      "Deploy M7 (25–30s = 1.9% of 27m budget). Include Sri Lanka, Andaman dots & Malacca pinch.",
    returnOnTimeNoteBn:
      "M7 আঁকুন (২৫–৩০ সে. = ২৭ মিনিটের মাত্র ১.৯%)। শ্রীলঙ্কা, আন্দামান ও মালাক্কা প্রণালী দেখান।",
  },
  {
    id: "p_saarc",
    paper: "IA_15",
    marks: 15,
    timeBudgetLabel: "27.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M3",
    recommendedOverlay: null,
    promptEn:
      "Why has South Asian regionalism stalled under SAARC, and how do sub-regional corridors reshape Indian Ocean diplomacy?",
    promptBn:
      "সার্কের স্থবিরতার কারণ কী এবং উপ-আঞ্চলিক কানেক্টিভিটি কীভাবে ভারত মহাসাগরের কূটনীতি বদলে দিচ্ছে?",
    modelProseAnchorEn:
      "As mapped across the 8 SAARC states, bilateral bottlenecks along northern corridors contrast with maritime ties spanning Sri Lanka, Maldives, and the Bay of Bengal.",
    modelProseAnchorBn:
      "সার্কের ৮টি দেশের মানচিত্রে দৃশ্যমান যে স্থলবেষ্টিত উত্তরাঞ্চলের পাশাপাশি শ্রীলঙ্কা ও মালদ্বীপ সামুদ্রিক বাণিজ্যের কেন্দ্র।",
    returnOnTimeNoteEn:
      "Deploy M3 (25–30s). Offset Sri Lanka ESE (+356 km) & Maldives SW (-446 km).",
    returnOnTimeNoteBn:
      "M3 আঁকুন (২৫–৩০ সে.)। শ্রীলঙ্কা পূর্ব-দক্ষিণ-পূর্বে ও মালদ্বীপ দক্ষিণ-পশ্চিমে বসান।",
  },
  {
    id: "p_gaza_levant",
    paper: "IA_15",
    marks: 15,
    timeBudgetLabel: "27.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M4",
    recommendedOverlay: null,
    promptEn:
      "Analyze the humanitarian and legal implications of territorial fragmentation across Gaza's military corridors and the West Bank before the ICJ/UN.",
    promptBn:
      "গাজার সামরিক করিডোর ও পশ্চিম তীরের বিভাজনের মানবিক ও আন্তর্জাতিক আইনি (ICJ/জাতিসংঘ) প্রভাব বিশ্লেষণ করুন।",
    modelProseAnchorEn:
      "As shown in the 41.5°-tilted Gaza inset, sequential east–west corridors (Netzarim, Magen Oz, Morag) alongside the Philadelphi border divide civilian movement.",
    modelProseAnchorBn:
      "৪১.৫° হেলানো গাজা চিত্রে দেখা যায়, নেৎজারিম, ম্যাগেন ওজ, মোরাগ ও ফিলাডেলফি করিডোর গাজাকে বিচ্ছিন্ন অংশে ভাগ করেছে।",
    returnOnTimeNoteEn:
      "Deploy M4 (25–30s). Keep 22.9° Levant & 41.5° Gaza tilt; label West Bank + Egypt/Sinai; blue/black pen ONLY.",
    returnOnTimeNoteBn:
      "M4 আঁকুন (২৫–৩০ সে.)। গাজা ৪১.৫° বাঁকা, পশ্চিম তীর ও মিশর লেবেলসহ শুধু নীল/কালো কলমে আঁকুন।",
  },
  {
    id: "p_hormuz_short",
    paper: "IA_4",
    marks: 4,
    timeBudgetLabel: "7.2 min budget",
    shouldDrawMap: true,
    recommendedBase: "M6",
    recommendedOverlay: null,
    promptEn:
      "Short Note (4 Marks): Strategic Significance of the Strait of Hormuz & Persian Gulf Energy Security.",
    promptBn:
      "সংক্ষিপ্ত টীকা (৪ নম্বর): হরমুজ প্রণালী ও পারস্য উপসাগরের জ্বালানি নিরাপত্তায় কৌশলগত গুরুত্ব।",
    modelProseAnchorEn:
      "As sketched in the Persian Gulf schematic, the narrow Strait of Hormuz between Iran and Oman channels roughly one-fifth of global petroleum trade.",
    modelProseAnchorBn:
      "মানচিত্রে প্রদর্শিত হরমুজ প্রণালী ইরান ও ওমানের মধ্য দিয়ে পারস্য উপসাগর থেকে ওমান উপসাগরে জ্বালানি পরিবহন নিয়ন্ত্রণ করে।",
    returnOnTimeNoteEn:
      "Inherently geographic 4-mark prompt -> Deploy tight M6 strictly <=25 sec (6.9% of 7.2m clock).",
    returnOnTimeNoteBn:
      "ভৌগোলিক ৪-নম্বর প্রশ্ন → ২৫ সেকেন্ডের কম সময়ে ছোট M6 আঁকুন।",
  },
  {
    id: "p_malacca_indo",
    paper: "IA_15",
    marks: 15,
    timeBudgetLabel: "27.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M7",
    recommendedOverlay: null,
    promptEn:
      "Examine US–China strategic competition in the South China Sea, Taiwan Strait, and the Strait of Malacca.",
    promptBn:
      "দক্ষিণ চীন সাগর, তাইওয়ান প্রণালী ও মালাক্কা প্রণালীতে যুক্তরাষ্ট্র–চীন কৌশলগত প্রতিযোগিতা আলোচনা করুন।",
    modelProseAnchorEn:
      "As shown in the Indo-Pacific schematic, the First Island Chain and the narrow Strait of Malacca define energy-transit chokepoints.",
    modelProseAnchorBn:
      "ইন্দো-প্যাসিফিক মানচিত্রে দেখা যায়, প্রথম দ্বীপশৃঙ্খল ও মালাক্কা প্রণালী জ্বালানি ও নৌনিরাপত্তার মূল কেন্দ্র।",
    returnOnTimeNoteEn:
      "Deploy M7 (25–30s). Show Malacca pinch, South China Sea, Taiwan & Japan–Philippines arc.",
    returnOnTimeNoteBn:
      "M7 আঁকুন (২৫–৩০ সে.)। মালাক্কা, দক্ষিণ চীন সাগর, তাইওয়ান ও দ্বীপশৃঙ্খল দেখান।",
  },
  {
    id: "p_global_climate",
    paper: "IA_15",
    marks: 15,
    timeBudgetLabel: "27.0 min budget",
    shouldDrawMap: true,
    recommendedBase: "M5",
    recommendedOverlay: "O6",
    promptEn:
      "Evaluate Bangladesh's diplomatic leadership in UN Climate Loss & Damage negotiations and UN Peacekeeping Operations.",
    promptBn:
      "জাতিসংঘ জলবায়ু ক্ষতিপূরণ (Loss & Damage) কূটনীতি ও শান্তিরক্ষা মিশনে বাংলাদেশের ভূমিকা মূল্যায়ন করুন।",
    modelProseAnchorEn:
      "As shaded on the global schematic, Bangladesh bridges climate-vulnerable tropical deltas with active UN peacekeeping deployments across Africa and the Middle East.",
    modelProseAnchorBn:
      "বিশ্ব মানচিত্রে দৃশ্যমান, বাংলাদেশ জলবায়ু ঝুঁকিপূর্ণ দেশের কণ্ঠস্বর ও আফ্রিকা–মধ্যপ্রাচ্যে শান্তিরক্ষার প্রধান অংশীদার।",
    returnOnTimeNoteEn:
      "Deploy M5 + O6 (25–30s). Use 3 latitude rails + anti-alignment S. America.",
    returnOnTimeNoteBn:
      "M5 + O6 আঁকুন (২৫–৩০ সে.)। ৩টি অক্ষরেখা ও দক্ষিণ আমেরিকার পূর্বে সরে থাকা অবস্থান ঠিক রাখুন।",
  },
  {
    id: "p_trap_softpower",
    paper: "IA_4",
    marks: 4,
    timeBudgetLabel: "7.2 min budget",
    shouldDrawMap: false,
    recommendedBase: null,
    recommendedOverlay: null,
    promptEn:
      "Short Note (4 Marks): Soft Power vs. Smart Power in Contemporary International Relations.",
    promptBn:
      "সংক্ষিপ্ত টীকা (৪ নম্বর): সমসাময়িক আন্তর্জাতিক সম্পর্কে সফট পাওয়ার বনাম স্মার্ট পাওয়ার।",
    modelProseAnchorEn:
      "SKIP MAP! Use a 2-column comparison box or Joseph Nye triangle instead—save your 7.2-minute clock for sharp conceptual examples.",
    modelProseAnchorBn:
      "ম্যাপ আঁকবেন না! এটি তাত্ত্বিক ৪-নম্বর প্রশ্ন—ম্যাপ এঁকে সময় নষ্ট না করে ২-কলাম ছক বা জোসেফ নাই-এর সংজ্ঞা দিন।",
    returnOnTimeNoteEn:
      "RETURN-ON-TIME TRAP: Non-geographic 4-mark short note -> DO NOT draw a map; use prose + quick 2-col table.",
    returnOnTimeNoteBn:
      "সময় বাঁচানোর নিয়ম: অ-ভৌগোলিক ৪ নম্বরের টীকায় ম্যাপ নিষিদ্ধ—ছোট ২-কলাম ছক দিন।",
  },
  {
    id: "p_trap_bretton",
    paper: "IA_4",
    marks: 4,
    timeBudgetLabel: "7.2 min budget",
    shouldDrawMap: false,
    recommendedBase: null,
    recommendedOverlay: null,
    promptEn:
      "Short Note (4 Marks): IMF Special Drawing Rights (SDR) & Bretton Woods Reform.",
    promptBn:
      "সংক্ষিপ্ত টীকা (৪ নম্বর): IMF-এর SDR এবং ব্রেটন উডস সংস্কার।",
    modelProseAnchorEn:
      "SKIP MAP! Draw a 3-line SDR currency basket breakdown (USD, EUR, CNY, JPY, GBP) instead of forcing a world map on a 7.2-minute note.",
    modelProseAnchorBn:
      "ম্যাপ আঁকবেন না! ৭.২ মিনিটের প্রশ্নে বিশ্ব মানচিত্র না এঁকে SDR-এর ৫ মুদ্রার ঝুড়ি লিখে দ্রুত উত্তর শেষ করুন।",
    returnOnTimeNoteEn:
      "RETURN-ON-TIME TRAP: Economic concept 4-mark note -> Skip map, write crisp definitions & SDR basket.",
    returnOnTimeNoteBn:
      "সময় বাঁচানোর নিয়ম: অর্থনৈতিক তত্ত্বের ৪-নম্বর টীকায় ম্যাপ বাদ দিয়ে মূল তথ্য লিখুন।",
  },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export function addDaysToIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.round((endUtc - startUtc) / 86400000);
}

export function getPhaseSpec(phaseNumber: number): MapPhaseSpec {
  const clamped = Math.min(5, Math.max(1, Math.round(phaseNumber)));
  return MAP_PHASES[clamped - 1] ?? MAP_PHASES[0];
}

export function getBaseMapSpec(code: BaseMapCode | string): BaseMapSpec {
  return BASE_MAPS_7.find((m) => m.code === code) ?? BASE_MAPS_7[0];
}

export function getOverlaySpec(code: OverlayCode | string): OverlaySpec {
  return (
    MODULAR_OVERLAYS_6.find((o) => o.code === code) ?? MODULAR_OVERLAYS_6[0]
  );
}

export function computeMapCampaignState(
  campaignStartDate: string,
  todayLogical: string
): MapCampaignInfo {
  const diff = diffDaysIso(campaignStartDate, todayLogical);
  if (diff < 0) {
    return {
      isPreCampaign: true,
      daysUntilStart: Math.abs(diff),
      campaignDay: 1,
      phase: MAP_PHASES[0],
    };
  }
  const campaignDay = Math.min(300, diff + 1);
  const phase =
    MAP_PHASES.find(
      (p) => campaignDay >= p.startDay && campaignDay <= p.endDay
    ) ?? MAP_PHASES[4];

  return {
    isPreCampaign: false,
    daysUntilStart: 0,
    campaignDay,
    phase,
  };
}

/**
 * Cepeda 5-Slot Leitner Progression:
 * Slot 1 (+2d) -> Slot 2 (+4d) -> Slot 3 (+7d) -> Slot 4 (+14d) -> Slot 5 (+21d).
 */
export function computeNextCepedaState(params: {
  currentSlot: number;
  passed: boolean;
  todayLogical: string;
}): { nextSlot: number; nextDueLogDate: string; lagDays: number } {
  const clampedCurrent = Math.min(
    5,
    Math.max(1, Math.round(params.currentSlot))
  );
  const nextSlot = params.passed ? Math.min(5, clampedCurrent + 1) : 1;
  const lagDays = CEPEDA_LEITNER_SLOTS[nextSlot - 1] ?? 2;
  return {
    nextSlot,
    lagDays,
    nextDueLogDate: addDaysToIso(params.todayLogical, lagDays),
  };
}

/**
 * Resolves a single logged map attempt against the 4-day acquisition window
 * (Days 1–4 stay at Slot 1 with +1d spacing; max +1 acquisition day per distinct
 * logDate) AND enforces a 1-slot-per-day ceiling once in the Cepeda Leitner loop
 * so Step 1 + 3 Gauntlet rounds + Neon audit on the same day cannot catapult a
 * map from Slot 1 straight to Slot 5 (+21d).
 */
export function resolveMapCardAttemptTransition(params: {
  currentSlot: number;
  acquisitionDaysDone: number;
  lastPracticedDate: string | null;
  currentNextDueLogDate: string;
  logDate: string;
  passed: boolean;
  updateCardSlot: boolean;
}): {
  nextSlot: number;
  nextDueLogDate: string;
  nextAcquisitionDaysDone: number;
} {
  const isNewPracticeDay = params.lastPracticedDate !== params.logDate;
  const nextAcquisitionDaysDone =
    params.passed && isNewPracticeDay && params.acquisitionDaysDone < 4
      ? params.acquisitionDaysDone + 1
      : params.acquisitionDaysDone;

  if (!params.passed && params.updateCardSlot) {
    return {
      nextSlot: 1,
      nextDueLogDate:
        nextAcquisitionDaysDone < 4
          ? addDaysToIso(params.logDate, 1)
          : addDaysToIso(params.logDate, 2),
      nextAcquisitionDaysDone,
    };
  }

  if (nextAcquisitionDaysDone < 4) {
    const needsNextDayDue =
      isNewPracticeDay || params.currentNextDueLogDate <= params.logDate;
    return {
      nextSlot: 1,
      nextDueLogDate: needsNextDayDue
        ? addDaysToIso(params.logDate, 1)
        : params.currentNextDueLogDate,
      nextAcquisitionDaysDone,
    };
  }

  // Just completed Day 4 of acquisition today -> enter Cepeda Slot 1 (+2d)
  if (params.acquisitionDaysDone < 4 && nextAcquisitionDaysDone === 4) {
    return {
      nextSlot: 1,
      nextDueLogDate: addDaysToIso(params.logDate, 2),
      nextAcquisitionDaysDone,
    };
  }

  if (!params.updateCardSlot) {
    return {
      nextSlot: params.currentSlot,
      nextDueLogDate: params.currentNextDueLogDate,
      nextAcquisitionDaysDone,
    };
  }

  // Post-acquisition Cepeda 1-slot-per-day guard
  const tomorrowIso = addDaysToIso(params.logDate, 1);
  const alreadyAdvancedToday =
    !isNewPracticeDay && params.currentNextDueLogDate > tomorrowIso;

  if (alreadyAdvancedToday) {
    return {
      nextSlot: params.currentSlot,
      nextDueLogDate: params.currentNextDueLogDate,
      nextAcquisitionDaysDone,
    };
  }

  const { nextSlot, nextDueLogDate } = computeNextCepedaState({
    currentSlot: params.currentSlot,
    passed: true,
    todayLogical: params.logDate,
  });

  return {
    nextSlot,
    nextDueLogDate,
    nextAcquisitionDaysDone,
  };
}

/**
 * Winstein & Schmidt (1990) Faded KR Schedule:
 * Phase 1: 100%, Phase 2 & 3: 50%, Phase 4: 25%, Phase 5: Bandwidth self-audit only.
 */
export function shouldCheckKrOverlay(
  phaseNumber: number,
  drawOrdinalOneBased: number
): { checkRecommended: boolean; ruleLabelEn: string; ruleLabelBn: string } {
  const phase = getPhaseSpec(phaseNumber);
  const n = Math.max(1, Math.round(drawOrdinalOneBased));
  if (phase.krCheckEveryN === 0) {
    return {
      checkRecommended: false,
      ruleLabelEn:
        "Self-Check First: Use your Clear Check Sheet (OHP / tracing sheet) ONLY if your eyes catch a mistake!",
      ruleLabelBn:
        "আগে নিজে দেখুন: নিজের চোখে ভুল ধরা পড়লেই কেবল স্বচ্ছ যাচাই শিট (Clear Check Sheet) মেলান!",
    };
  }
  const checkRecommended = n % phase.krCheckEveryN === 0;
  if (checkRecommended) {
    return {
      checkRecommended: true,
      ruleLabelEn: `Draw #${n} — CHECK WITH CLEAR SHEET NOW (Look 5s yourself first, then place Clear Check Sheet over drawing or check Neon Pro!)`,
      ruleLabelBn: `আঁকা #${n} — এখন স্বচ্ছ যাচাই শিট মেলান (আগে ৫ সেকেন্ড নিজে ভুল দেখুন, তারপর খাতার ওপর স্বচ্ছ শিট বসান বা Neon Pro ব্যবহার করুন)`,
    };
  }
  return {
    checkRecommended: false,
    ruleLabelEn: `Draw #${n} — NO CHECK SHEET THIS TURN (Self-check 5s only so your brain learns to spot errors!)`,
    ruleLabelBn: `আঁকা #${n} — এবার স্বচ্ছ শিট নয় (শুধু ৫ সেকেন্ড নিজে ভুল খুঁজুন, পরের বার শিট মেলান)`,
  };
}

/**
 * Picks 3 rounds for the Min 10–13 Speed Sprint using ONLY unlocked maps.
 * If fewer than 3 maps are unlocked, repeats unlocked maps instead of leaking locked ones.
 */
export function pickInterleavedGauntlet(
  unlockedCodes: readonly MapTemplateCode[],
  excludeCode?: MapTemplateCode
): MapTemplateCode[] {
  const safeUnlocked: MapTemplateCode[] =
    unlockedCodes.length > 0 ? [...unlockedCodes] : ["M1"];
  const pool = safeUnlocked.filter((c) => c !== excludeCode);
  const source = pool.length >= 3 ? [...pool] : [...safeUnlocked];
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  const picked = source.slice(0, 3);
  let padIdx = 0;
  while (picked.length < 3) {
    picked.push(safeUnlocked[padIdx % safeUnlocked.length]);
    padIdx += 1;
  }
  return picked;
}

// ============================================================================
// LATITUDE, LONGITUDE, TROPIC OF CANCER & KEY MERIDIAN GUIDES (M1–M7)
// ============================================================================

export const MAP_GEO_GUIDES: Record<BaseMapCode, MapGeoGuideSpec> = {
  M1: {
    extentLatEn: "20°34'N – 26°38'N",
    extentLonEn: "88°01'E – 92°41'E",
    lines: [
      {
        id: "m1-25n",
        axis: "lat",
        posPct: 27.3,
        labelEn: "25°N",
        labelBn: "২৫° উ.",
        kind: "grid",
      },
      {
        id: "m1-tropic",
        axis: "lat",
        posPct: 51.6,
        labelEn: "23.5°N Tropic of Cancer",
        labelBn: "২৩.৫° উ. কর্কটক্রান্তি",
        kind: "tropic",
      },
      {
        id: "m1-22n",
        axis: "lat",
        posPct: 74.8,
        labelEn: "22°N",
        labelBn: "২২° উ.",
        kind: "grid",
      },
      {
        id: "m1-89e",
        axis: "lon",
        posPct: 22.5,
        labelEn: "89°E",
        labelBn: "৮৯° পূ.",
        kind: "grid",
      },
      {
        id: "m1-90e",
        axis: "lon",
        posPct: 42.5,
        labelEn: "90°E",
        labelBn: "৯০° পূ.",
        kind: "meridian",
      },
      {
        id: "m1-91e",
        axis: "lon",
        posPct: 64.0,
        labelEn: "91°E",
        labelBn: "৯১° পূ.",
        kind: "grid",
      },
      {
        id: "m1-92e",
        axis: "lon",
        posPct: 85.4,
        labelEn: "92°E",
        labelBn: "৯২° পূ.",
        kind: "meridian",
      },
    ],
    points: [
      {
        id: "m1-bhanga",
        xPct: 42.5,
        yPct: 51.6,
        labelEn: "Bhanga (23.5°N × 90°E)",
        labelBn: "ভাঙ্গা (২৩.৫°উ × ৯০°পূ)",
      },
    ],
    notesEn: [
      "Latitude 20°34'N–26°38'N | Longitude 88°01'E–92°41'E",
      "Tropic of Cancer (23.5°N) cuts right across middle Bangladesh (Chuadanga–Bhanga–Cumilla).",
      "23.5°N × 90°E meets at Bhanga (Faridpur); both Zakiganj (Sylhet) & CHT/Teknaf extend east of 92°E.",
    ],
    notesBn: [
      "অক্ষাংশ ২০°৩৪'উ–২৬°৩৮'উ | দ্রাঘিমা ৮৮°০১'পূ–৯২°৪১'পূ",
      "কর্কটক্রান্তি রেখা (২৩.৫° উ.) দেশের মাঝ বরাবর চুয়াডাঙ্গা–ভাঙ্গা–কুমিল্লা হয়ে গেছে।",
      "২৩.৫° উ. ও ৯০° পূ. মিলেছে ফরিদপুরের ভাঙ্গায়; জকিগঞ্জ ও পার্বত্য চট্টগ্রাম/টেকনাফ ৯২° পূর্বের ডানে।",
    ],
  },
  M2: {
    extentLatEn: "17°30'N – 22°20'N",
    extentLonEn: "89°00'E – 92°40'E",
    lines: [
      {
        id: "m2-21n",
        axis: "lat",
        posPct: 18.0,
        labelEn: "21°N Coastline",
        labelBn: "২১° উ. উপকূল",
        kind: "grid",
      },
      {
        id: "m2-18n",
        axis: "lat",
        posPct: 78.0,
        labelEn: "18°N Outer EEZ",
        labelBn: "১৮° উ. বহিঃ EEZ",
        kind: "grid",
      },
      {
        id: "m2-90e",
        axis: "lon",
        posPct: 35.0,
        labelEn: "90°E",
        labelBn: "৯০° পূ.",
        kind: "meridian",
      },
      {
        id: "m2-92e",
        axis: "lon",
        posPct: 82.0,
        labelEn: "92°E",
        labelBn: "৯২° পূ.",
        kind: "meridian",
      },
    ],
    points: [
      {
        id: "m2-stmartin",
        xPct: 89.0,
        yPct: 35.0,
        labelEn: "St. Martin's Baseline",
        labelBn: "সেন্টমার্টিন বেজলাইন",
      },
    ],
    notesEn: [
      "12 NM Territorial Sea · 24 NM Contiguous Zone · 200 NM EEZ · 354 NM Continental Shelf.",
      "Total maritime area: 118,813 sq km (ITLOS 2012 Myanmar & PCA 2014 India awards).",
    ],
    notesBn: [
      "১২ নটিক্যাল মাইল টেরিটোরিয়াল সি · ২৪ নটিক্যাল মাইল কনটিগুয়াস জোন · ২০০ EEZ · ৩৫৪ মহীসোপান।",
      "মোট সমুদ্রসীমা: ১,১৮,৮১৩ বর্গ কিমি (ITLOS ২০১২ মায়ানমার ও PCA ২০১৪ ভারত রায়)।",
    ],
  },
  M3: {
    extentLatEn: "0° – 37°N",
    extentLonEn: "60°E – 97°E",
    lines: [
      {
        id: "m3-tropic",
        axis: "lat",
        posPct: 38.5,
        labelEn: "23.5°N Tropic of Cancer",
        labelBn: "২৩.৫° উ. কর্কটক্রান্তি",
        kind: "tropic",
      },
      {
        id: "m3-82-5e",
        axis: "lon",
        posPct: 51.0,
        labelEn: "82.5°E (IST)",
        labelBn: "৮২.৫° পূ. (IST)",
        kind: "grid",
      },
      {
        id: "m3-90e",
        axis: "lon",
        posPct: 81.2,
        labelEn: "90°E (BD • UTC+6)",
        labelBn: "৯০° পূ. (বাংলাদেশ • +৬)",
        kind: "meridian",
      },
    ],
    points: [
      {
        id: "m3-dhaka",
        xPct: 81.2,
        yPct: 38.2,
        labelEn: "Dhaka (23.8°N, 90.4°E)",
        labelBn: "ঢাকা (২৩.৮°উ, ৯০.৪°পূ)",
      },
    ],
    notesEn: [
      "Tropic of Cancer (23.5°N) cuts across central India & Bangladesh.",
      "90°E passes through Bangladesh (BST = UTC+6); 82.5°E is Indian Standard Time (UTC+5:30).",
    ],
    notesBn: [
      "কর্কটক্রান্তি রেখা (২৩.৫° উ.) মধ্য ভারত ও বাংলাদেশের ভেতর দিয়ে গেছে।",
      "৯০° পূর্ব বাংলাদেশ সময় (BST = UTC+6); ৮২.৫° পূর্ব ভারতের প্রমাণ সময়।",
    ],
  },
  M4: {
    extentLatEn: "31°13'N – 31°35'N (Gaza)",
    extentLonEn: "34°13'E – 34°33'E (Gaza)",
    lines: [
      {
        id: "m4-31-5n",
        axis: "lat",
        posPct: 48.0,
        labelEn: "31.5°N (Gaza City)",
        labelBn: "৩১.৫° উ. (গাজা সিটি)",
        kind: "grid",
      },
      {
        id: "m4-34-4e",
        axis: "lon",
        posPct: 68.0,
        labelEn: "34.4°E",
        labelBn: "৩৪.৪° পূ.",
        kind: "meridian",
      },
    ],
    points: [
      {
        id: "m4-rafah",
        xPct: 39.0,
        yPct: 79.5,
        labelEn: "Rafah Border (Egypt)",
        labelBn: "রাফাহ সীমান্ত (মিশর)",
      },
    ],
    notesEn: [
      "Gaza Strip is ~41 km long × 6–12 km wide; West = Mediterranean, SW = Egypt (~12 km), E/N = Israel.",
      "Keep Inset top-left (Lebanon N, Syria NE, Jordan E, West Bank interior, Egypt SW).",
    ],
    notesBn: [
      "গাজা ~৪১ কিমি লম্বা ও ৬–১২ কিমি চওড়া; পশ্চিমে ভূমধ্যসাগর, দ.পশ্চিমে মিশর (~১২ কিমি), পূর্বে ও উত্তরে ইসরায়েল।",
      "বাম-উপরের ইনসেটে লেবানন (উ.), সিরিয়া (উ.পূ.), জর্ডান (পূ.) ও পশ্চিম তীর পরিষ্কার রাখুন।",
    ],
  },
  M5: {
    extentLatEn: "66.5°S – 66.5°N",
    extentLonEn: "180°W – 180°E",
    lines: [
      {
        id: "m5-arctic",
        axis: "lat",
        posPct: 12.6,
        labelEn: "66.5°N Arctic Circle",
        labelBn: "৬৬.৫° উ. সুমেরু বৃত্ত",
        kind: "grid",
      },
      {
        id: "m5-tropic-n",
        axis: "lat",
        posPct: 35.3,
        labelEn: "23.5°N Tropic of Cancer",
        labelBn: "২৩.৫° উ. কর্কটক্রান্তি",
        kind: "tropic",
      },
      {
        id: "m5-equator",
        axis: "lat",
        posPct: 45.8,
        labelEn: "0° Equator",
        labelBn: "০° বিষুবরেখা",
        kind: "equator",
      },
      {
        id: "m5-tropic-s",
        axis: "lat",
        posPct: 56.5,
        labelEn: "23.5°S Tropic of Capricorn",
        labelBn: "২৩.৫° দ. মকরক্রান্তি",
        kind: "tropic",
      },
      {
        id: "m5-antarctic",
        axis: "lat",
        posPct: 79.3,
        labelEn: "66.5°S Antarctic Circle",
        labelBn: "৬৬.৫° দ. কুমেরু বৃত্ত",
        kind: "grid",
      },
      {
        id: "m5-gmt",
        axis: "lon",
        posPct: 50.0,
        labelEn: "0° Prime Meridian (GMT)",
        labelBn: "০° মূল মধ্যরেখা",
        kind: "meridian",
      },
      {
        id: "m5-90e",
        axis: "lon",
        posPct: 75.0,
        labelEn: "90°E (BD)",
        labelBn: "৯০° পূ. (বাংলাদেশ)",
        kind: "meridian",
      },
    ],
    points: [
      {
        id: "m5-bd",
        xPct: 75.0,
        yPct: 35.3,
        labelEn: "Bangladesh (23.5°N, 90°E)",
        labelBn: "বাংলাদেশ (২৩.৫°উ, ৯০°পূ)",
      },
    ],
    notesEn: [
      "Equator (0°) bisects South America & Central Africa; Tropic of Cancer (23.5°N) crosses Mexico, Sahara & Bangladesh.",
      "Tropic of Capricorn (23.5°S) crosses Brazil, Southern Africa & Australia; Prime Meridian (0°) passes London & W Africa.",
    ],
    notesBn: [
      "বিষুবরেখা (০°) দক্ষিণ আমেরিকা ও মধ্য আফ্রিকার মাঝ বরাবর; কর্কটক্রান্তি (২৩.৫° উ.) মেক্সিকো, সাহারা ও বাংলাদেশ ছুঁয়ে গেছে।",
      "মকরক্রান্তি (২৩.৫° দ.) ব্রাজিল, দক্ষিণ আফ্রিকা ও অস্ট্রেলিয়ার মাঝ দিয়ে; ০° মূল মধ্যরেখা লন্ডন ও পশ্চিম আফ্রিকা হয়ে গেছে।",
    ],
  },
  M6: {
    extentLatEn: "22°N – 30°N",
    extentLonEn: "47°E – 60°E",
    lines: [
      {
        id: "m6-hormuz-lat",
        axis: "lat",
        posPct: 53.0,
        labelEn: "26.5°N (Hormuz)",
        labelBn: "২৬.৫° উ. (হরমুজ)",
        kind: "grid",
      },
      {
        id: "m6-tropic",
        axis: "lat",
        posPct: 80.0,
        labelEn: "23.5°N Tropic of Cancer",
        labelBn: "২৩.৫° উ. কর্কটক্রান্তি",
        kind: "tropic",
      },
      {
        id: "m6-56e",
        axis: "lon",
        posPct: 66.0,
        labelEn: "56°E (Strait of Hormuz)",
        labelBn: "৫৬° পূ. (হরমুজ প্রণালি)",
        kind: "meridian",
      },
    ],
    points: [
      {
        id: "m6-hormuz-pt",
        xPct: 66.0,
        yPct: 53.0,
        labelEn: "Strait of Hormuz (~33 km choke)",
        labelBn: "হরমুজ প্রণালি (~৩৩ কিমি)",
      },
    ],
    notesEn: [
      "Strait of Hormuz (~26.5°N, 56°E) links Persian Gulf to Gulf of Oman between Iran (N) and Oman's Musandam (S).",
      "Tropic of Cancer (23.5°N) runs just near Muscat (Oman) & southern Arabian Peninsula.",
    ],
    notesBn: [
      "হরমুজ প্রণালি (~২৬.৫° উ., ৫৬° পূ.) পারস্য উপসাগর ও ওমান উপসাগরকে যুক্ত করেছে (উত্তরে ইরান, দক্ষিণে ওমান/আরব আমিরাত)।",
      "কর্কটক্রান্তি রেখা (২৩.৫° উ.) ওমানের মাস্কটের কাছ দিয়ে অতিক্রম করেছে।",
    ],
  },
  M7: {
    extentLatEn: "5°S – 38°N",
    extentLonEn: "65°E – 145°E",
    lines: [
      {
        id: "m7-tropic",
        axis: "lat",
        posPct: 38.5,
        labelEn: "23.5°N Tropic of Cancer",
        labelBn: "২৩.৫° উ. কর্কটক্রান্তি",
        kind: "tropic",
      },
      {
        id: "m7-equator",
        axis: "lat",
        posPct: 72.5,
        labelEn: "0° Equator",
        labelBn: "০° বিষুবরেখা",
        kind: "equator",
      },
      {
        id: "m7-90e",
        axis: "lon",
        posPct: 35.5,
        labelEn: "90°E (Bay of Bengal)",
        labelBn: "৯০° পূ. (বঙ্গোপসাগর)",
        kind: "meridian",
      },
      {
        id: "m7-104e",
        axis: "lon",
        posPct: 48.0,
        labelEn: "104°E (Malacca / SG)",
        labelBn: "১০৪° পূ. (মালাক্কা/সিঙ্গাপুর)",
        kind: "grid",
      },
    ],
    points: [
      {
        id: "m7-malacca",
        xPct: 47.0,
        yPct: 70.5,
        labelEn: "Strait of Malacca (~1.3°N, 103.8°E)",
        labelBn: "মালাক্কা প্রণালি (~১.৩°উ, ১০৩.৮°পূ)",
      },
    ],
    notesEn: [
      "90°E drops straight from Bangladesh through Bay of Bengal & Andaman–Nicobar corridor.",
      "Equator (0°) runs just south of Singapore & Strait of Malacca (~103.8°E); Tropic of Cancer crosses Bangladesh & Taiwan.",
    ],
    notesBn: [
      "৯০° পূর্ব রেখা বাংলাদেশ থেকে সোজা বঙ্গোপসাগর ও আন্দামান–নিকোবর বরাবর নেমেছে।",
      "বিষুবরেখা (০°) সিঙ্গাপুর ও মালাক্কা প্রণালির ঠিক দক্ষিণে; কর্কটক্রান্তি (২৩.৫° উ.) বাংলাদেশ ও তাইওয়ান দিয়ে গেছে।",
    ],
  },
};

const PHASE4_ROTATION: ReadonlyArray<{
  mapCode: BaseMapCode;
  overlayCode: OverlayCode | null;
}> = [
  { mapCode: "M1", overlayCode: "O1" },
  { mapCode: "M2", overlayCode: null },
  { mapCode: "M1", overlayCode: "O2" },
  { mapCode: "M3", overlayCode: null },
  { mapCode: "M1", overlayCode: "O3" },
  { mapCode: "M4", overlayCode: null },
  { mapCode: "M1", overlayCode: "O4" },
  { mapCode: "M5", overlayCode: null },
  { mapCode: "M6", overlayCode: "O5" },
  { mapCode: "M5", overlayCode: "O6" },
  { mapCode: "M7", overlayCode: "O5" },
];

/**
 * Pure deterministic scheduler that decides today's exact Step 2 map (and Phase 4+ overlay)
 * from the 300-day campaign day + Cepeda Revision Box state so the user never has to guess.
 */
export function computeScheduledDailyTarget(params: {
  campaign: MapCampaignInfo;
  baseCards: readonly MapCardDTO[];
  overlayCards: readonly MapCardDTO[];
  todayLogical: string;
}): ScheduledDailyMapTarget {
  const { campaign, baseCards, overlayCards, todayLogical } = params;
  const day = campaign.campaignDay;

  if (campaign.isPreCampaign) {
    return {
      mapCode: "M1",
      overlayCode: null,
      scheduleBadge: `PRE-START • ${campaign.daysUntilStart}D UNTIL DAY 1`,
      reasonEn:
        "Headstart schedule: master M1 Bangladesh Outline (5:7 skeleton + 92°E east) before Day 1 begins.",
      reasonBn:
        "শুরুর আগে প্রস্তুতি: মূল ক্যাম্পেইন শুরুর আগেই আজ অটো-নির্ধারিত M1 বাংলাদেশের খালি ম্যাপ প্র্যাকটিস করুন।",
      nextScheduledEn: "Next scheduled map: M2 Maritime Boundary opens on Day 10.",
      nextScheduledBn: "পরবর্তী শিডিউল: M2 সমুদ্রসীমা খুলবে Day 10-এ।",
    };
  }

  // Phase 1 (Days 1–60): Sequential 9-day acquisition windows per base map M1–M7
  if (day <= 60) {
    let activeIdx = 0;
    for (let i = 0; i < BASE_MAPS_7.length; i++) {
      if (BASE_MAPS_7[i].introDay <= day) activeIdx = i;
    }
    const spec = BASE_MAPS_7[activeIdx];
    const nextSpec = BASE_MAPS_7[activeIdx + 1] ?? null;
    const windowEnd = nextSpec ? nextSpec.introDay - 1 : 60;
    const dayInWindow = day - spec.introDay + 1;
    const totalWindowDays = Math.max(1, windowEnd - spec.introDay + 1);

    return {
      mapCode: spec.code,
      overlayCode: null,
      scheduleBadge: `DAY ${day}/60 • AUTO SCHEDULE (${spec.code})`,
      reasonEn: `Day ${dayInWindow} of ${totalWindowDays} on ${spec.code} (${spec.nameEn}) — automatically assigned by your 300-day plan.`,
      reasonBn: `শিডিউল অনুযায়ী আজ ${spec.code} (${spec.nameBn})-এর ${dayInWindow}/${totalWindowDays} তম দিন — আপনার ম্যাপ বাছাই করতে হবে না।`,
      nextScheduledEn: nextSpec
        ? `Next up: ${nextSpec.code} (${nextSpec.nameEn}) opens automatically on Day ${nextSpec.introDay}.`
        : "Next milestone: Phase 2 (Grid Exit & 75s speed) begins on Day 61.",
      nextScheduledBn: nextSpec
        ? `পরবর্তী ম্যাপ: Day ${nextSpec.introDay}-এ অটোমেটিক ${nextSpec.code} শুরু হবে।`
        : "পরবর্তী ধাপ: Day 61 থেকে Phase 2 (গ্রিড ছাড়া ৭৫ সেকেন্ডে আঁকা) শুরু।",
    };
  }

  // Phase 4 (Days 181–240): Roll out O1–O6 cleanly then rotate map+overlay pairs
  if (day >= 181 && day <= 240) {
    if (day <= 198) {
      let ovIdx = 0;
      for (let i = 0; i < MODULAR_OVERLAYS_6.length; i++) {
        if (MODULAR_OVERLAYS_6[i].introDay <= day) ovIdx = i;
      }
      const ov = MODULAR_OVERLAYS_6[ovIdx];
      const nextOv = MODULAR_OVERLAYS_6[ovIdx + 1] ?? null;
      const baseCode = ov.compatibleBases[0] ?? "M1";
      const dayInOv = day - ov.introDay + 1;

      return {
        mapCode: baseCode,
        overlayCode: ov.code,
        scheduleBadge: `DAY ${day}/240 • PHASE 4 OVERLAY (${baseCode}+${ov.code})`,
        reasonEn: `Day ${dayInOv}/3 learning topic layer ${ov.code} (${ov.nameEn}) on ${baseCode}.`,
        reasonBn: `Phase 4 অনুযায়ী আজ ${baseCode}-এর ওপর ${ov.code} (${ov.nameBn}) যোগ করে আঁকার ${dayInOv}/৩য় দিন।`,
        nextScheduledEn: nextOv
          ? `Next layer: ${nextOv.code} starts on Day ${nextOv.introDay}.`
          : "All 6 topic layers unlocked on Day 199 — daily mixed rotation starts next!",
        nextScheduledBn: nextOv
          ? `পরবর্তী স্তর: Day ${nextOv.introDay}-এ ${nextOv.code} শুরু হবে।`
          : "Day 199 থেকে ৬টি স্তরসহ মিশ্র রোটেশন শুরু হবে।",
      };
    }

    const dueOverlay = overlayCards.find(
      (c) => c.unlocked && c.nextDueLogDate <= todayLogical
    );
    if (dueOverlay) {
      const ov = getOverlaySpec(dueOverlay.templateCode);
      const baseCode = ov.compatibleBases[0] ?? "M1";
      return {
        mapCode: baseCode,
        overlayCode: ov.code,
        scheduleBadge: `DAY ${day}/240 • BOX ${dueOverlay.leitnerSlot} DUE (${baseCode}+${ov.code})`,
        reasonEn: `${ov.code} (${ov.nameEn}) is due in Box ${dueOverlay.leitnerSlot} today — paired on ${baseCode}.`,
        reasonBn: `রিভিশন বক্স ${dueOverlay.leitnerSlot}-এ আজ ${ov.code} বাকি আছে — ${baseCode}-এর সাথে প্র্যাকটিস করুন।`,
        nextScheduledEn: "Phase 5 (28s Exam Prompt Mastery) begins on Day 241.",
        nextScheduledBn: "Day 241 থেকে Phase 5 (২৮ সেকেন্ড পরীক্ষার হল প্রস্তুতি) শুরু।",
      };
    }

    const slot = PHASE4_ROTATION[(day - 199) % PHASE4_ROTATION.length];
    const spec = getBaseMapSpec(slot.mapCode);
    return {
      mapCode: slot.mapCode,
      overlayCode: slot.overlayCode,
      scheduleBadge: `DAY ${day}/240 • PHASE 4 ROTATION (${slot.mapCode}${
        slot.overlayCode ? `+${slot.overlayCode}` : ""
      })`,
      reasonEn: `Daily rotation picked ${slot.mapCode} (${spec.nameEn})${
        slot.overlayCode ? ` + ${slot.overlayCode}` : ""
      } in a crisp 6×8 cm exam box.`,
      reasonBn: `আজকের রোটেশনে ${slot.mapCode} (${spec.nameBn})${
        slot.overlayCode ? ` + ${slot.overlayCode}` : ""
      } নির্ধারিত হয়েছে।`,
      nextScheduledEn: "Phase 5 (<=28s cold exam prompt drill) begins on Day 241.",
      nextScheduledBn: "Day 241 থেকে <=২৮ সেকেন্ডে পরীক্ষার প্রশ্নভিত্তিক ড্রিল শুরু।",
    };
  }

  // Phase 2 & 3 (Days 61–180): Prioritize earliest/most-due unlocked card, else rotate cleanly
  if (day >= 61 && day <= 180) {
    const unlockedPool = baseCards.filter((c) => c.unlocked);
    const pool = unlockedPool.length > 0 ? unlockedPool : baseCards;
    const duePool = pool
      .filter((c) => c.nextDueLogDate <= todayLogical)
      .sort((a, b) => {
        if (a.leitnerSlot !== b.leitnerSlot) {
          return a.leitnerSlot - b.leitnerSlot;
        }
        if (a.nextDueLogDate !== b.nextDueLogDate) {
          return a.nextDueLogDate.localeCompare(b.nextDueLogDate);
        }
        return a.totalDraws - b.totalDraws;
      });

    if (duePool.length > 0) {
      const picked = duePool[0];
      const spec = getBaseMapSpec(picked.templateCode);
      return {
        mapCode: spec.code,
        overlayCode: null,
        scheduleBadge: `DAY ${day}/180 • REVISION BOX ${picked.leitnerSlot} DUE`,
        reasonEn: `Auto-picked ${spec.code} (${spec.nameEn}) because it is due in Revision Box ${picked.leitnerSlot} today.`,
        reasonBn: `আজ রিভিশন বক্স ${picked.leitnerSlot}-এ ${spec.code} (${spec.nameBn}) ডিউ থাকায় অটো-নির্বাচিত হয়েছে।`,
        nextScheduledEn:
          duePool.length > 1
            ? `Also due next: ${duePool[1].templateCode} (Step 1 warm-up).`
            : day <= 120
            ? "Phase 3 (Direct ink 45s) begins on Day 121."
            : "Phase 4 (Overlays O1–O6 & labels) begins on Day 181.",
        nextScheduledBn:
          duePool.length > 1
            ? `এরপর বাকি: ${duePool[1].templateCode}।`
            : day <= 120
            ? "Day 121 থেকে সরাসরি কলমে ৪৫ সেকেন্ডের ধাপ শুরু।"
            : "Day 181 থেকে O1–O6 ওভারলে ও লেবেল যোগ হবে।",
      };
    }

    const rotatedCard = pool[(day - 61) % pool.length];
    const spec = getBaseMapSpec(rotatedCard?.templateCode ?? "M1");
    return {
      mapCode: spec.code,
      overlayCode: null,
      scheduleBadge: `DAY ${day}/180 • DAILY ROTATION (${spec.code})`,
      reasonEn: `All boxes caught up! Auto-rotating today to ${spec.code} (${spec.nameEn}) for speed building.`,
      reasonBn: `সব বক্স আপ-টু-ডেট! গতি বাড়াতে আজ রোটেশনে ${spec.code} (${spec.nameBn}) দেওয়া হয়েছে।`,
      nextScheduledEn:
        day <= 120
          ? "Phase 3 (Direct ink <=45s) begins on Day 121."
          : "Phase 4 (O1–O6 + 5–7 labels) begins on Day 181.",
      nextScheduledBn:
        day <= 120
          ? "Day 121 থেকে সরাসরি কলমে ৪৫ সেকেন্ডে প্র্যাকটিস শুরু।"
          : "Day 181 থেকে O1–O6 লেয়ার ও লেবেল শুরু।",
    };
  }

  // Phase 5 (Days 241–300): Target slowest map (>28s or missing) or rotate M1–M7
  const unlockedPool = baseCards.filter((c) => c.unlocked);
  const pool = unlockedPool.length > 0 ? unlockedPool : baseCards;
  const slowest = [...pool]
    .filter((c) => c.bestTimeSecs === null || c.bestTimeSecs > 28)
    .sort((a, b) => (b.bestTimeSecs ?? 999) - (a.bestTimeSecs ?? 999))[0];

  const chosenCode = (slowest?.templateCode ??
    pool[(day - 241) % pool.length]?.templateCode ??
    "M1") as BaseMapCode;
  const spec = getBaseMapSpec(chosenCode);
  const defaultOv: OverlayCode | null =
    day % 2 === 0
      ? MODULAR_OVERLAYS_6.find((o) => o.compatibleBases.includes(chosenCode))
          ?.code ?? null
      : null;

  return {
    mapCode: chosenCode,
    overlayCode: defaultOv,
    scheduleBadge: `DAY ${day}/300 • PHASE 5 SUB-28S TARGET`,
    reasonEn:
      slowest && slowest.bestTimeSecs !== null
        ? `Auto-targeting ${chosenCode} (${spec.nameEn}) — current best is ${slowest.bestTimeSecs}s vs 28s exam goal.`
        : `Phase 5 cold exam mastery: ${chosenCode} (${spec.nameEn})${
            defaultOv ? ` + ${defaultOv}` : ""
          } in <=28s.`,
    reasonBn:
      slowest && slowest.bestTimeSecs !== null
        ? `পরীক্ষার ২৮ সেকেন্ড লক্ষ্য ছুঁতে আজ দুর্বলতম ${chosenCode} (সেরা ${slowest.bestTimeSecs}s) অটো-নির্ধারিত হয়েছে।`
        : `Phase 5 লক্ষ্য: ২৮ সেকেন্ডের মধ্যে ${chosenCode} (${spec.nameBn})${
            defaultOv ? ` + ${defaultOv}` : ""
          } সম্পন্ন করুন।`,
    nextScheduledEn: "Use Exam Prompt Sim (top button) for 3-sec cold question drills.",
    nextScheduledBn: "উপরের Exam Prompt Sim বাটনে প্রশ্ন দেখে ৩ সেকেন্ডে ম্যাপ বাছা অনুশীলন করুন।",
  };
}
