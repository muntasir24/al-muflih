import type { VivaSpokenErrorCategory } from "./types";

export interface StarterDossierSeed {
  entryKey: string;
  pillar: 1 | 2 | 3 | 4;
  title: string;
  bulletsEn: string;
  bulletsBn: string;
}

export const STARTER_DOSSIER_ENTRIES: StarterDossierSeed[] = [
  {
    entryKey: "p1-self-intro",
    pillar: 1,
    title: "35-Second Self-Introduction, Name Meaning & Hobbies",
    bulletsEn:
      "• Name meaning + hometown/upazila\n• Graduation/Post-grad university & year ('I completed...')\n• 1 key strength/hobby linked to public service discipline\n• Keep strictly 35–45 seconds (zero memorized literary essay)",
    bulletsBn:
      "• নামের অর্থ ও নিজ জেলা/উপজেলা\n• স্নাতক/স্নাতকোত্তর বিশ্ববিদ্যালয় ও পাশের সাল\n• জনসেবায় সহায়ক ১টি শখ বা দক্ষতা (৩৫–৪৫ সেকেন্ড)",
  },
  {
    entryKey: "p1-home-district",
    pillar: 1,
    title: "Home District & Upazila Command",
    bulletsEn:
      "• Naming history & Liberation War Sector # + Commander\n• Main rivers, famous personalities & economic base\n• Current DC & UNO names (re-verify 10 days pre-viva)\n• 2 local challenges + practical administrative solutions",
    bulletsBn:
      "• নামকরণের ইতিহাস ও ১৯৭১ মুক্তিযুদ্ধের সেক্টর ও কমান্ডার\n• প্রধান নদ-নদী, বিশিষ্ট ব্যক্তিত্ব ও অর্থনৈতিক ভিত্তি\n• বর্তমান ডিসি ও ইউএনও-র নাম · ২টি স্থানীয় সমস্যা ও বাস্তবসম্মত সমাধান",
  },
  {
    entryKey: "p2-academic-bridge",
    pillar: 2,
    title: "Academic Major → Public Service Bridge",
    bulletsEn:
      "• Core definition of your honours/master's subject in 2 plain sentences\n• How analytical/technical training helps field administration, budgeting, or e-governance\n• Honest, calm answer if asked about study gap or switching to General Cadre",
    bulletsBn:
      "• নিজ বিষয়ের সহজ ২-বাক্যের সংজ্ঞা\n• প্রশাসনিক দক্ষতা, বাজেট বিশ্লেষণ বা ই-গভর্ন্যান্সে বিষয়ের প্রয়োগ\n• জেনারেল ক্যাডারে আসার যৌক্তিক কারণ",
  },
  {
    entryKey: "p2-cadre-choices",
    pillar: 2,
    title: "Top 3 Cadre Justifications (Foreign / Admin / Police)",
    bulletsEn:
      "• Foreign Affairs: Embassy hierarchy (3rd→2nd→1st Sec→Counsellor), UN/OIC/SAARC/BIMSTEC, export & remittance diplomacy\n• Admin: Field administration, executive magistracy, local govt tiers, disaster coordination\n• Police: Public safety, community & humane policing, cybercrime",
    bulletsBn:
      "• পররাষ্ট্র: দূতাবাস পদক্রম, বহুপাক্ষিক সংস্থা ও অর্থনৈতিক কূটনীতি\n• প্রশাসন: মাঠ প্রশাসন, নির্বাহী ম্যাজিস্ট্রেসি ও স্থানীয় সরকার\n• পুলিশ: জননিরাপত্তা ও মানবিক পুলিশিং",
  },
  {
    entryKey: "p3-history-reforms",
    pillar: 3,
    title: "1971 Liberation War & July 2024 Reform Commissions",
    bulletsEn:
      "• 1971: Mujibnagar Govt, 7 Bir Sreshthos, 11 Sectors, inclusive national leadership\n• July 2024 Mass Uprising & 6 Reform Commissions (Constitution, Judiciary, Police, Public Admin, ACC, Election)\n• Frame every answer as politically neutral servant of the Republic",
    bulletsBn:
      "• ১৯৭১: মুজিবনগর সরকার, ৭ বীরশ্রেষ্ঠ, ১১ সেক্টর\n• জুলাই ২০২৪ গণ-অভ্যুত্থান ও ৬ সংস্কার কমিশন\n• সংবিধান ও আইনের প্রতি অনুগত নিরপেক্ষ অবস্থান",
  },
  {
    entryKey: "p3-constitution-2026",
    pillar: 3,
    title: "Constitutional Neutrality & 9 July 2026 15th Amendment Verdict",
    bulletsEn:
      "• Preamble & Fundamental Rights (Arts. 27, 28, 32, 39)\n• 9 July 2026 AD verdict upholding 17 Dec 2024 HC ruling: Caretaker Govt (Arts. 58A–58E) & Referendum (Art. 142) restored; Arts. 7A, 7B, 44(2) struck down",
    bulletsBn:
      "• প্রস্তাবনা ও মৌলিক অধিকার (অনু. ২৭, ২৮, ৩২, ৩৯)\n• ৯ জুলাই ২০২৬ আপিল বিভাগের রায়: তত্ত্বাবধায়ক সরকার (৫৮ক–৫৮ঙ) ও গণভোট (১৪২) পুনর্বহাল; ৭ক, ৭খ, ৪৪(২) বাতিল",
  },
  {
    entryKey: "p4-officeholders-rules",
    pillar: 4,
    title: "Late-2026 Officeholders & Updated BCS Civil Service Rules",
    bulletsEn:
      "• 13th Election (Feb 2026): PM Tarique Rahman (17 Feb 2026), President Mirza Fakhrul Islam Alamgir (Aug 2026), Speaker Hafiz Uddin Ahmad, LoP Shafiqur Rahman\n• Rules: 93% Merit / 7% Quota (5% FF, 1% Ethnic, 1% Disabled/3rd Gender); Max age 32 (Apr 2026 Act); 4-attempt limit",
    bulletsBn:
      "• ত্রয়োদশ সংসদ (ফেব্রুয়ারি ২০২৬): প্রধানমন্ত্রী তারেক রহমান, রাষ্ট্রপতি মির্জা ফখরুল ইসলাম আলমগীর, স্পিকার হাফিজ উদ্দিন আহমদ, বিরোধীদলীয় নেতা শফিকুর রহমান\n• বিধি: ৯৩% মেধা / ৭% কোটা · সর্বোচ্চ বয়স ৩২ বছর · ৪ বার অংশগ্রহণ",
  },
  {
    entryKey: "p4-ldc-diplomacy-2026",
    pillar: 4,
    title: "LDC Deferral (Nov 2029) & 'Bangladesh First' Diplomacy",
    bulletsEn:
      "• 29 Oct 2026 UNGA (President Khalilur Rahman) deferred BD LDC graduation to 24 Nov 2029 — preserving EU EBA + 3y transition (~Nov 2032)\n• 'Bangladesh First' diversification: China '2+2' dialogue, India reset, Rohingya repatriation, $1bn IsDB Eastern Refinery deal",
    bulletsBn:
      "• ২৯ অক্টোবর ২০২৬ জাতিসংঘ সাধারণ পরিষদ এলডিসি উত্তরণ ২৪ নভেম্বর ২০২৯ পর্যন্ত পিছিয়েছে (ইইউ ইবিএ ~২০৩২ পর্যন্ত)\n• 'বাংলাদেশ ফার্স্ট' পররাষ্ট্রনীতি, রোহিঙ্গা প্রত্যাবাসন ও ইস্টার্ন রিফাইনারি প্রকল্প",
  },
];

export interface StarterSpokenErrorSeed {
  category: VivaSpokenErrorCategory;
  slipText: string;
  targetFix: string;
  drillPhrase: string;
}

export const STARTER_SPOKEN_ERRORS: StarterSpokenErrorSeed[] = [
  {
    category: "auxiliary_tense",
    slipText: "Sir, I am completed my honours in 2025.",
    targetFix: "Sir, I completed my honours in 2025.",
    drillPhrase: "I completed my honours and I am preparing for BCS.",
  },
  {
    category: "article",
    slipText: "I graduated from an university / I got an information.",
    targetFix: "I graduated from a university / I received information.",
    drillPhrase: "A university graduate needs verified information.",
  },
  {
    category: "preposition",
    slipText: "We must discuss about this issue and emphasize on reform.",
    targetFix: "We must discuss this issue and emphasize reform.",
    drillPhrase: "Let us discuss the issue, focus on solutions, and cope with pressure.",
  },
  {
    category: "phonetics",
    slipText: "Pronouncing 'very' as 'bheri' and 'fight' as 'pait'.",
    targetFix: "Upper teeth lightly on lower lip for /v/ and /f/.",
    drillPhrase: "Five verified officials voiced firm fiscal reforms.",
  },
  {
    category: "phonetics",
    slipText: "Pronouncing 'youth/ethics' with Bengali /t̪/ ('yout/etics').",
    targetFix: "Rest tongue tip gently between front teeth for /θ/ and /ð/.",
    drillPhrase: "Through transparent ethics, both the youth and authorities thrive.",
  },
  {
    category: "sva",
    slipText: "The policy help rural citizens.",
    targetFix: "The policy helps rural citizens.",
    drillPhrase: "The strategy strengthens exports and protects employment.",
  },
];
