import type { SubjectCode } from "./types";

export interface BlueprintNode {
  title: string;
  priority?: "low" | "medium" | "high" | "urgent";
  notesMd?: string;
  children?: BlueprintNode[];
}

export interface BlueprintRoot {
  subjectCode: SubjectCode;
  fallbackTitle: string;
  sortOrder: number;
  folders: BlueprintNode[];
}

/**
 * Complete Bangladesh Govt IT & Non-Departmental Exam Syllabus Blueprint
 * Synthesized from:
 * - Non_Department_Topics.pdf (BUET / Bank Pattern: GK, Bangla, English, Math)
 * - IT_Topics_Subject_Wise.pdf (CSE/IT 15-Subject Departmental Syllabus)
 * - BCS, Bangladesh Bank AD (ICT), NSI, Petrobangla, and NTRCA (ICT) alignment
 */
export const BD_GOVT_IT_SYLLABUS_BLUEPRINT: BlueprintRoot[] = [
  // =========================================================================
  // 1. GK (GENERAL KNOWLEDGE) — বাংলাদেশ বিষয়াবলি + আন্তর্জাতিক বিষয়াবলি
  // =========================================================================
  {
    subjectCode: "gk",
    fallbackTitle: "GK (General Knowledge)",
    sortOrder: 3,
    folders: [
      {
        title: "বাংলাদেশ বিষয়াবলি (Bangladesh Affairs)",
        priority: "high",
        children: [
          {
            title: "ইতিহাস, ভাষা আন্দোলন ও মুক্তিযুদ্ধ (1947–1971)",
            priority: "urgent",
            notesMd:
              "ঢাকার প্রাচীন নাম, বাংলা সনের প্রবর্তক, আহসান মঞ্জিল, প্রাচীন জনপদ ও শাসনামল, ভাষা আন্দোলন (১৯৫২), ৬ দফা, ৬৯-এর গণঅভ্যুত্থান ও মহান মুক্তিযুদ্ধ (১৯৪৭–১৯৭১)।",
          },
          {
            title: "সংবিধান (Constitution of Bangladesh)",
            priority: "urgent",
            notesMd:
              "সংবিধান রচনার ইতিহাস, সকল সংশোধনী, গুরুত্বপূর্ণ অনুচ্ছেদ/ধারা (মৌলিক অধিকার, রাষ্ট্র পরিচালনার মূলনীতি) ও তফসিলসমূহ।",
          },
          {
            title: "সরকার ব্যবস্থা, প্রশাসন ও নির্বাচন",
            priority: "high",
            notesMd:
              "আইনসভা, জাতীয় সংসদ, বঙ্গভবন, নির্বাচন ব্যবস্থা ও নির্বাচন কমিশন, হাইকমিশনার, মন্ত্রণালয় ও বিচার বিভাগ।",
          },
          {
            title: "বাংলাদেশের ভূগোল, সীমানা ও গুরুত্বপূর্ণ অবস্থান",
            priority: "high",
            notesMd:
              "ভৌগোলিক রেখা, বড়-ছোট জেলা, স্থানভেদে জেলা, স্থলবন্দর, পর্বত, ঝরনা, সীমারেখা, ছিটমহল, উষ্ণতম স্থান, সীমান্তবর্তী জেলা; অবস্থান: আর্সেনিক ট্রিটমেন্ট প্লান্ট, হাইটেক পার্ক, হালদা ভ্যালি, ষাট গম্বুজ মসজিদ, মনপুরা, উত্তরা গণভবন, হ্রদ, নিচু ভূমি।",
          },
          {
            title: "নদ-নদী, হ্রদ, সাগর, দ্বীপ, হাওর ও সেতু",
            priority: "high",
            notesMd:
              "প্রধান নদ-নদী ও উৎপত্তিস্থল, হ্রদ, বঙ্গোপসাগর, দ্বীপসমূহ, হাওর-বাঁওড় ও প্রধান সেতু।",
          },
          {
            title: "প্রতিরক্ষা ও তিন বাহিনী (Defence)",
            priority: "medium",
            notesMd:
              "বাংলাদেশ সেনা, নৌ ও বিমান বাহিনী, প্রধান কার্যালয়, পদবি, NSI ও প্রতিরক্ষা প্রতিষ্ঠানসমূহ।",
          },
          {
            title: "যোগাযোগ ও পরিবহন খাত (Transport Sector)",
            priority: "medium",
            notesMd:
              "রেলপথ ও কমলাপুর স্টেশন, পদ্মা/যমুনা সেতু, জাতীয় মহাসড়ক, মেট্রোরেল, এলিভেটেড এক্সপ্রেসওয়ে ও কর্ণফুলী টানেল।",
          },
          {
            title: "কৃষি ও কৃষিজ সম্পদ (Agriculture)",
            priority: "high",
            notesMd:
              "কৃষির প্রকারভেদ, উচ্চফলনশীল ফসলের বিভিন্ন জাত (ধান, গম, পাট, চা), অন্য নাম (হোয়াইট গোল্ড = চিংড়ি, সোনালি আঁশ) ও চাষের উপযোগী স্থান।",
          },
          {
            title: "শিল্প, সমুদ্রবন্দর ও জ্বালানি খাত (Industry & Energy)",
            priority: "high",
            notesMd:
              "সমুদ্রবন্দর (চট্টগ্রাম, মোংলা, পায়রা, মাতারবাড়ী), গ্যাসফিল্ড ও পেট্রোবাংলা, বিদ্যুৎকেন্দ্র, শিল্পপ্রতিষ্ঠান (Dano Milk Powder, পাট, গার্মেন্টস, সার কারখানা)।",
          },
          {
            title: "জাতীয় সম্পদ ও ব্লু ইকোনমি (Natural Resources)",
            priority: "medium",
            notesMd:
              "খনিজ সম্পদ (গ্যাস, কয়লা, চুনাপাথর, কঠিন শিলা), সমুদ্র অর্থনীতি (Blue Economy) ও বনজ সম্পদ।",
          },
          {
            title: "অর্থনীতি, ব্যাংকিং ও আর্থিক ব্যবস্থা (Economy & Finance)",
            priority: "urgent",
            notesMd:
              "কেন্দ্রীয় ব্যাংক (বাংলাদেশ ব্যাংক), ভ্যাট, সিকিউরিটি প্রিন্টিং কর্পোরেশন, GDP, আমদানি-রপ্তানি, SDGs, জাতীয় বাজেট, মাথাপিছু আয়, মোবাইল ব্যাংকিং, রেমিট্যান্স ও LDC উত্তরণ।",
          },
          {
            title: "জাতীয় দিবসসমূহ (National Days)",
            priority: "medium",
            notesMd:
              "জাতীয় শিশু দিবস, শিক্ষা দিবস, পরিবেশ দিবস, ২১ ফেব্রুয়ারি, ২৬ মার্চ, ১৬ ডিসেম্বর ও অন্যান্য গুরুত্বপূর্ণ জাতীয় দিবস।",
          },
          {
            title: "ভাস্কর্য, স্থাপত্য, পতাকা ও জাতীয় প্রতীক",
            priority: "high",
            notesMd:
              "শহীদ মিনার, ডাকটিকিট, জাতীয় পতাকা, জাতীয় স্মৃতিসৌধ, ঐতিহাসিক মসজিদ, অপরাজেয় বাংলা, কমলাপুর স্টেশন, একাত্তরের স্মরণে ও মুক্তিযুদ্ধের ভাস্কর্য।",
          },
          {
            title: "শিক্ষা, সাহিত্য ও সাংস্কৃতিক প্রতিষ্ঠান",
            priority: "medium",
            notesMd:
              "ঢাকা বিশ্ববিদ্যালয় (ঢাবি), বাংলা একাডেমি, বিশ্বসাহিত্য কেন্দ্র, বাংলাপিডিয়া, মুক্তিযুদ্ধভিত্তিক চলচ্চিত্র (মুক্তির গান, মুজিব)।",
          },
          {
            title: "জনসংখ্যা ও উপজাতি (Population & Ethnic Groups)",
            priority: "medium",
            notesMd:
              "জনসংখ্যার অবস্থান, বৃদ্ধির হার, সর্বশেষ আদমশুমারি, ক্ষুদ্র নৃগোষ্ঠী ও উপজাতিদের বসবাস ও সংস্কৃতি।",
          },
          {
            title: "রাজনীতি, শান্তি চুক্তি ও জাতীয় অর্জন",
            priority: "medium",
            notesMd:
              "পার্বত্য চট্টগ্রাম শান্তি চুক্তি, রাজনৈতিক দল ও ইতিহাস, Mother of Humanity, জাতীয় ও আন্তর্জাতিক অর্জন।",
          },
          {
            title: "বাংলাদেশী সংস্থা ও প্রতিষ্ঠান (BD Organizations)",
            priority: "high",
            notesMd:
              "CAAB, EPZ, BGMEA, Tea Board, Press Club, BFRI, BAEC, BIDA — প্রতিষ্ঠাকাল, সদর দপ্তর, চেয়ারম্যান ও গভর্নিং বডি।",
          },
          {
            title: "জাতীয় পুরস্কার ও সম্মাননা",
            priority: "medium",
            notesMd:
              "স্বাধীনতা দিবস পুরস্কার, একুশে পদক, বাংলা একাডেমি সাহিত্য পুরস্কার ও জাতীয় চলচ্চিত্র পুরস্কার।",
          },
        ],
      },
      {
        title: "আন্তর্জাতিক বিষয়াবলি (International Affairs)",
        priority: "high",
        children: [
          {
            title: "বিশ্ব ঐতিহ্য (UNESCO World Heritage)",
            priority: "medium",
            notesMd:
              "ইউনেস্কো ঘোষিত বাংলাদেশ ও বিশ্বের প্রধান ঐতিহ্যবাহী স্থান ও সাংস্কৃতিক ঐতিহ্য।",
          },
          {
            title: "বিশ্ব ইতিহাস ও ভূগোল (World History & Geography)",
            priority: "high",
            notesMd:
              "সর্বাধিক ব্যবহৃত ভাষা, বৃহত্তম মুসলিম রাষ্ট্র, তাজমহল, মেক্সিকো, সর্বোচ্চ পর্বত, দুই মহাদেশে অবস্থিত দেশ, প্রণালী ও সীমারেখা, Elysee Palace, Greenland, মহাদেশ ও মহাসাগর।",
          },
          {
            title: "বিভিন্ন দেশের রাজধানী ও মুদ্রা (Capitals & Currencies)",
            priority: "high",
            notesMd:
              "এশিয়া, ইউরোপ, আফ্রিকা, আমেরিকা ও ওশেনিয়ার গুরুত্বপূর্ণ দেশের রাজধানী, মুদ্রা ও পার্লামেন্টের নাম।",
          },
          {
            title: "জাতিসংঘ ও এর অঙ্গসংস্থা (United Nations)",
            priority: "urgent",
            notesMd:
              "জাতিসংঘের প্রতিষ্ঠা, ৬টি মূল অঙ্গসংস্থা, নিরাপত্তা পরিষদের স্থায়ী/অস্থায়ী সদস্য, মহাসচিব ও শান্তিরক্ষা মিশনে বাংলাদেশ।",
          },
          {
            title: "আন্তর্জাতিক সংস্থা ও জোট (International Organizations)",
            priority: "urgent",
            notesMd:
              "World Bank, IMF, ESCAP, ILO, BREXIT, SAARC, BRICS, FAO, EU, AU, WHO, NATO, BIMSTEC, OIC, ASEAN, E-8, D-8, NAM — সদর দপ্তর, প্রতিষ্ঠাকাল ও সংস্থাপ্রধান।",
          },
          {
            title: "আন্তর্জাতিক সংস্থায় বাংলাদেশের সদস্যপদ",
            priority: "medium",
            notesMd:
              "জাতিসংঘ, কমনওয়েলথ, OIC, SAARC, BIMSTEC, WTO ও অন্যান্য সংস্থায় বাংলাদেশের সদস্যপদ লাভের সাল।",
          },
          {
            title: "বিশ্ব নিরাপত্তা, গোয়েন্দা সংস্থা, সম্পর্ক ও চুক্তি",
            priority: "high",
            notesMd:
              "বিদ্রোহী ও গেরিলা বাহিনী, বিশ্বখ্যাত গোয়েন্দা সংস্থা (CIA, Mossad, RAW, ISI, MI6), যুদ্ধ মধ্যস্থতা, আন্তর্জাতিক শান্তি চুক্তি ও ভূরাজনীতি।",
          },
          {
            title: "খেলাধুলা (Sports — National & International)",
            priority: "high",
            notesMd:
              "Cricket, FIFA World Cup, Olympics, বিভিন্ন দেশের জাতীয় খেলা, UEFA Champions League, সাম্প্রতিক টুর্নামেন্ট ও বাংলাদেশের অর্জন।",
          },
          {
            title: "আন্তর্জাতিক পুরস্কার ও সম্মাননা (Global Awards)",
            priority: "high",
            notesMd:
              "নোবেল পুরস্কার, অস্কার, বুকার, পুলিৎজার ও র‍্যামন ম্যাগসেসে পুরস্কার (সাম্প্রতিক ও ঐতিহাসিক)।",
          },
          {
            title: "গুরুত্বপূর্ণ ব্যক্তিত্ব, আবিষ্কার ও বিখ্যাত গ্রন্থ",
            priority: "medium",
            notesMd:
              "কে কী আবিষ্কার করেছে, বিভিন্ন দেশের প্রধানমন্ত্রী/রাষ্ট্রপ্রধান এবং বিশ্বখ্যাত বইয়ের লেখক।",
          },
          {
            title: "আন্তর্জাতিক র‍্যাংকিং ও বৈশ্বিক অর্জন (Int. Rank)",
            priority: "medium",
            notesMd:
              "উৎপাদন, আমদানি ও রপ্তানিতে শীর্ষ দেশ (কয়লা, তেল, খাদ্যশস্য), নিরাপত্তা পরিষদের সদস্য ও বৈশ্বিক সূচক।",
          },
          {
            title: "বিশ্ব স্বাস্থ্য, চিকিৎসা ও পরিবেশ (Health & Climate)",
            priority: "medium",
            notesMd:
              "WHO সম্পর্কিত তথ্য, COVID-19, EVD (Ebola), HIV, ভ্যাকসিন ও বৈশ্বিক জলবায়ু সম্মেলন (COP)।",
          },
          {
            title: "বিশ্ব শিল্পকলা, সাহিত্য ও চলচ্চিত্র (Arts & Literature)",
            priority: "low",
            notesMd:
              "The Last Supper ও বিখ্যাত চিত্রকর্ম, বিশ্বসাহিত্য, বিখ্যাত চলচ্চিত্র ও পরিচালক।",
          },
          {
            title: "সাম্প্রতিক বিশ্ব ও বাংলাদেশ (Current Affairs)",
            priority: "urgent",
            notesMd:
              "BCS, Bank, NSI, Petrobangla ও NTRCA-এর জন্য মাসিক সাম্প্রতিক জাতীয় ও আন্তর্জাতিক ঘটনাবলি।",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. BANGLA — ব্যাকরণ + সাহিত্য (Bank / BUET / BCS / NTRCA Pattern)
  // =========================================================================
  {
    subjectCode: "bangla",
    fallbackTitle: "Bangla",
    sortOrder: 1,
    folders: [
      {
        title: "ব্যাকরণ (Bangla Grammar)",
        priority: "urgent",
        children: [
          { title: "এক কথায় প্রকাশ", priority: "urgent" },
          {
            title: "বাগধারা, প্রবাদ-প্রবচন ও পারিভাষিক শব্দ",
            priority: "urgent",
          },
          { title: "বিপরীতার্থক শব্দ", priority: "high" },
          {
            title: "বানান শুদ্ধি ও প্রয়োগ-অপপ্রয়োগ",
            priority: "urgent",
            notesMd: "বাংলা একাডেমির প্রমিত বানান নিয়ম, বানান শুদ্ধি ও শব্দের প্রয়োগ-অপপ্রয়োগ।",
          },
          { title: "সমার্থক শব্দ", priority: "high" },
          {
            title: "ভাষা, ব্যাকরণ ও ধ্বনিতত্ত্ব (ধ্বনি, বর্ণ ও ধ্বনি পরিবর্তন)",
            priority: "urgent",
            notesMd: "ভাষা, ব্যাকরণের আলোচ্য বিষয়, ধ্বনি, বর্ণ, যুক্তবর্ণ ও ধ্বনি পরিবর্তন।",
          },
          { title: "সন্ধি বিচ্ছেদ (Sondhi)", priority: "urgent" },
          {
            title: "শব্দ প্রকরণ, উপসর্গ, অনুসর্গ ও দ্বিরুক্ত শব্দ",
            priority: "urgent",
            notesMd: "উৎস/গঠন/অর্থ অনুযায়ী শব্দ, বাংলা-তৎসম-বিদেশি উপসর্গ, অনুসর্গ ও দ্বিরুক্ত শব্দ।",
          },
          { title: "কারক ও বিভক্তি (Karok)", priority: "urgent" },
          { title: "সমাস (Samas)", priority: "urgent" },
          { title: "পদ প্রকরণ", priority: "urgent" },
          { title: "বাক্য প্রকরণ ও বাক্যশুদ্ধি", priority: "high" },
          { title: "প্রকৃতি ও প্রত্যয়", priority: "high" },
          { title: "ণত্ব ও ষত্ব বিধান", priority: "high" },
        ],
      },
      {
        title: "সাহিত্য (Bangla Literature)",
        priority: "high",
        children: [
          { title: "প্রাচীন যুগ (চর্যাপদ)", priority: "high" },
          {
            title: "মধ্যযুগ (শ্রীকৃষ্ণকীর্তন, মঙ্গলকাব্য ও বৈষ্ণব পদাবলি)",
            priority: "high",
          },
          { title: "রবীন্দ্রনাথ ঠাকুর", priority: "urgent" },
          { title: "কাজী নজরুল ইসলাম", priority: "urgent" },
          { title: "শরৎচন্দ্র চট্টোপাধ্যায়", priority: "high" },
          { title: "শামসুর রাহমান", priority: "high" },
          { title: "সৈয়দ ওয়ালীউল্লাহ", priority: "high" },
          { title: "মীর মশাররফ হোসেন", priority: "high" },
          {
            title: "বঙ্কিমচন্দ্র চট্টোপাধ্যায় ও মাইকেল মধুসূদন দত্ত",
            priority: "high",
          },
          { title: "ড. মুহম্মদ শহীদুল্লাহ", priority: "medium" },
          { title: "শওকত ওসমান", priority: "medium" },
          { title: "জহির রায়হান ও বেগম রোকেয়া", priority: "high" },
          { title: "জসীমউদ্দীন", priority: "high" },
          { title: "সৈয়দ মুজতবা আলী", priority: "medium" },
          { title: "অমিয় চক্রবর্তী ও দীনবন্ধু মিত্র", priority: "medium" },
          {
            title: "সাহিত্যিক জীবনী, ছদ্মনাম ও উপাধি",
            priority: "urgent",
          },
          {
            title: "ভাষা আন্দোলন ও মুক্তিযুদ্ধভিত্তিক বাংলা গান ও সাহিত্য",
            priority: "urgent",
          },
          { title: "বিখ্যাত পঙক্তি ও পত্র-পত্রিকা", priority: "high" },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. ENGLISH — Grammar + Vocabulary & Usage + Written (Bank/BUET/BCS)
  // =========================================================================
  {
    subjectCode: "english",
    fallbackTitle: "English",
    sortOrder: 2,
    folders: [
      {
        title: "Grammar",
        priority: "urgent",
        children: [
          { title: "Parts of Speech", priority: "urgent" },
          { title: "Article & Determiner", priority: "high" },
          { title: "Number", priority: "urgent" },
          { title: "Gender", priority: "urgent" },
          { title: "Preposition & Appropriate Preposition", priority: "urgent" },
          { title: "Tense & Right Form of Verb", priority: "urgent" },
          {
            title: "Sentence Correction & Subject-Verb Agreement",
            priority: "high",
          },
          { title: "Voice Change", priority: "high" },
          { title: "Clause & Phrase", priority: "high" },
          { title: "Subjunctive & Conditionals", priority: "medium" },
          { title: "Narration (Direct & Indirect Speech)", priority: "medium" },
          { title: "Transformation of Sentences & Degree", priority: "medium" },
        ],
      },
      {
        title: "Vocabulary & Usage",
        priority: "urgent",
        children: [
          { title: "Synonym", priority: "urgent" },
          { title: "Antonym", priority: "urgent" },
          { title: "Word Meaning & Core Vocabulary", priority: "high" },
          { title: "Phrase and Idioms", priority: "urgent" },
          { title: "One Word Substitution", priority: "urgent" },
          { title: "Spelling", priority: "high" },
          { title: "Analogy", priority: "high" },
        ],
      },
      {
        title: "Written & Comprehension (Bank / BCS / NSI)",
        priority: "high",
        children: [
          { title: "Reading Comprehension", priority: "high" },
          { title: "Translation (Bangla ↔ English)", priority: "high" },
          { title: "Focus Writing, Essay & Precis", priority: "medium" },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. MATH — পাটিগণিত + বীজগণিত + জ্যামিতি ও ত্রিকোণমিতি + মানসিক দক্ষতা
  // =========================================================================
  {
    subjectCode: "math",
    fallbackTitle: "Math",
    sortOrder: 4,
    folders: [
      {
        title: "পাটিগণিত (Arithmetic)",
        priority: "urgent",
        children: [
          { title: "সংখ্যা পদ্ধতি (Number System)", priority: "high" },
          { title: "ল.সা.গু ও গ.সা.গু (LCM & HCF)", priority: "high" },
          { title: "ঐকিক নিয়ম ও Chain Rule", priority: "high" },
          { title: "শতকরা (Percentage)", priority: "urgent" },
          {
            title: "সুদ-আসল ও লাভ-ক্ষতি (Interest & Profit-Loss)",
            priority: "urgent",
          },
          { title: "অনুপাত-সমানুপাত (Ratio & Proportion)", priority: "urgent" },
          { title: "গড় (Average)", priority: "urgent" },
          { title: "বয়স সংক্রান্ত সমস্যা (Problems on Age)", priority: "urgent" },
          { title: "মিশ্রণ (Mixture and Alligation)", priority: "high" },
          {
            title: "সময় ও কাজ, নল ও চৌবাচ্চা (Time & Work, Pipe & Cistern)",
            priority: "high",
          },
          {
            title: "সময়, দূরত্ব, ট্রেন ও নৌকার বেগ (Time & Speed, Train & Boat)",
            priority: "high",
          },
        ],
      },
      {
        title: "বীজগণিত (Algebra)",
        priority: "high",
        children: [
          { title: "মান নির্ণয় ও বীজগাণিতিক সূত্র", priority: "high" },
          { title: "উৎপাদকে বিশ্লেষণ (Factorization)", priority: "high" },
          { title: "ধারা (Series & Progression)", priority: "high" },
          { title: "বিন্যাস ও সমাবেশ (Permutation & Combination)", priority: "high" },
          { title: "সম্ভাব্যতা (Probability)", priority: "high" },
          {
            title: "সূচক, লগারিদম, সেট ও সমীকরণ (BCS / Bank)",
            priority: "medium",
          },
        ],
      },
      {
        title: "জ্যামিতি ও ত্রিকোণমিতি (Geometry & Trigonometry)",
        priority: "high",
        children: [
          {
            title: "জ্যামিতি (রেখা, কোণ, ত্রিভুজ, চতুর্ভুজ, বৃত্ত ও পরিমিতি)",
            priority: "high",
          },
          { title: "ত্রিকোণমিতি (Trigonometry)", priority: "medium" },
        ],
      },
      {
        title: "মানসিক দক্ষতা (Mental Ability & Reasoning)",
        priority: "high",
        children: [
          { title: "ঘড়ি সংক্রান্ত সমস্যা (Clock Problems)", priority: "high" },
          { title: "আয়না ও প্রতিবিম্ব (Mirror & Water Image)", priority: "high" },
          { title: "Hidden Figure & Spatial Puzzles", priority: "medium" },
          { title: "Mechanical Reasoning", priority: "medium" },
          { title: "Verbal & Analytical Reasoning", priority: "high" },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. DEPARTMENTAL TOPIC (CSE / IT) — Full 15-Subject BUET / BB AD ICT / NSI / Petrobangla
  // =========================================================================
  {
    subjectCode: "departmental",
    fallbackTitle: "Departmental Topic",
    sortOrder: 5,
    folders: [
      {
        title: "01. Computer Fundamentals",
        priority: "high",
        children: [
          { title: "Computer Memory System", priority: "high" },
          {
            title: "Number Systems, Interrupts & Computer Generations",
            priority: "medium",
          },
        ],
      },
      {
        title: "02. C Programming",
        priority: "urgent",
        children: [
          { title: "Recursion", priority: "urgent" },
          { title: "Pointers", priority: "urgent" },
          { title: "Increment & Decrement Operators", priority: "high" },
          {
            title: "Dynamic Memory Allocation (malloc, calloc, realloc)",
            priority: "high",
          },
        ],
      },
      {
        title: "03. OOP (Java / C++)",
        priority: "high",
        children: [
          { title: "Inheritance & Polymorphism", priority: "urgent" },
          { title: "Overloading & Overriding", priority: "urgent" },
          { title: "Constructor vs Destructor", priority: "high" },
          { title: "Abstraction, Encapsulation & Interface", priority: "high" },
          { title: "Virtual Function & MVC Architecture", priority: "high" },
        ],
      },
      {
        title: "04. Data Structures",
        priority: "urgent",
        children: [
          { title: "Time Complexity (Big-O Analysis)", priority: "urgent" },
          { title: "Stack, Queue & Priority Queue", priority: "urgent" },
          { title: "Linked List", priority: "high" },
          { title: "Searching & Sorting Algorithms", priority: "urgent" },
          {
            title: "Tree (Binary Tree, BST, AVL, B, B+, Tree Traversal)",
            priority: "urgent",
          },
          {
            title: "Expression Evaluation (Infix, Postfix, Prefix)",
            priority: "high",
          },
          { title: "Heap", priority: "high" },
          {
            title: "Graph (BFS, DFS, Bipartite Graph, DAG)",
            priority: "urgent",
          },
        ],
      },
      {
        title: "05. Algorithms",
        priority: "urgent",
        children: [
          {
            title: "Divide & Conquer, Dynamic Programming & Greedy Approach",
            priority: "urgent",
          },
          {
            title: "Minimum Spanning Tree (Kruskal's & Prim's Algorithm)",
            priority: "urgent",
          },
          {
            title: "Shortest Path (Dijkstra, Bellman-Ford, Floyd-Warshall)",
            priority: "urgent",
          },
          { title: "Knapsack Problem (0/1 & Fractional)", priority: "high" },
          { title: "Hashing & Huffman Coding", priority: "high" },
          { title: "DAG & Hamiltonian Cycle", priority: "medium" },
          { title: "P, NP, NP-Hard & NP-Complete", priority: "high" },
          { title: "Recurrence Relations", priority: "high" },
        ],
      },
      {
        title: "06. Database Management System (DBMS)",
        priority: "urgent",
        children: [
          { title: "Keys (Primary, Foreign, Candidate, Super)", priority: "urgent" },
          { title: "Normalization (1NF, 2NF, 3NF, BCNF)", priority: "urgent" },
          {
            title: "ER Diagram (Association, Aggregation, Composition, Generalization vs Specialization)",
            priority: "urgent",
          },
          { title: "SQL Queries", priority: "urgent" },
          { title: "Relational Algebra", priority: "urgent" },
          {
            title: "RAID & ACID Properties (Transactions & Concurrency)",
            priority: "high",
          },
          {
            title: "Truncate vs Delete vs Drop & DBMS vs File System",
            priority: "high",
          },
          { title: "View, Cursor & Trigger", priority: "high" },
        ],
      },
      {
        title: "07. Data Communication",
        priority: "urgent",
        children: [
          {
            title: "Noise Related Math & Analog-to-Digital Conversion",
            priority: "high",
          },
          { title: "Line Coding, PCM Math & DM Math", priority: "high" },
          {
            title: "Modulation Math (AM, FM) & Multiplexing Math",
            priority: "high",
          },
          { title: "Optical Fibre & Antenna Math", priority: "high" },
          { title: "Transmission Modes, Media & Topology", priority: "medium" },
          { title: "FDMA vs TDMA vs CDMA", priority: "high" },
        ],
      },
      {
        title: "08. Computer Networks",
        priority: "urgent",
        children: [
          { title: "OSI & TCP/IP Model & Core Protocols", priority: "urgent" },
          { title: "Multiple Access Protocols", priority: "high" },
          { title: "Flow Control (Stop & Wait, Go-Back-N)", priority: "high" },
          {
            title: "Error Detection & Control (CRC, Checksum)",
            priority: "high",
          },
          {
            title: "Network Devices (Hub, Switch, Router, Repeater)",
            priority: "high",
          },
          {
            title: "IPv4 vs IPv6, Routing Algorithms & Longest Prefix Match",
            priority: "urgent",
          },
          {
            title: "Subnetting, VLSM & Loopback Address",
            priority: "urgent",
          },
          {
            title: "DNS, DHCP, NAT, PAT, ARP, Firewall & VPN",
            priority: "urgent",
          },
        ],
      },
      {
        title: "09. Microprocessor & Computer Architecture",
        priority: "urgent",
        children: [
          { title: "Memory Hierarchy & Cache", priority: "high" },
          {
            title: "8086 Architecture (EU, BIU, ALU) & Memory Addressing Modes",
            priority: "urgent",
          },
          {
            title: "RISC vs CISC & Von Neumann vs Harvard Architecture",
            priority: "high",
          },
          { title: "Microprocessor vs Microcontroller", priority: "high" },
          {
            title: "Architecture Performance & CPU Time Calculation Math",
            priority: "high",
          },
          {
            title: "Computer Organization Terms, Data Path & Data Hazard Math",
            priority: "high",
          },
          { title: "Pipelining & Pipeline Hazards", priority: "high" },
        ],
      },
      {
        title: "10. Operating System & Linux",
        priority: "urgent",
        children: [
          {
            title: "Process, Process State Diagram & Thread vs Program vs Process",
            priority: "high",
          },
          {
            title: "Types of OS & Multitasking vs Multithreading vs Multiprocessing",
            priority: "high",
            notesMd:
              "Batch, Multiprogramming, Multiprocessing, Multitasking, Distributed, Clustered OS comparisons.",
          },
          { title: "CPU Scheduling Algorithms", priority: "urgent" },
          { title: "Deadlock & Banker's Algorithm", priority: "urgent" },
          {
            title: "Memory Management (Paging Math, Segmentation, Virtual Memory, First/Best/Worst Fit)",
            priority: "urgent",
          },
          { title: "Page Replacement Algorithms", priority: "urgent" },
          { title: "Disk Architecture Math (HDD Math)", priority: "high" },
          { title: "Semaphore & File Systems (FAT, NTFS)", priority: "high" },
          { title: "Essential Linux Commands", priority: "high" },
        ],
      },
      {
        title: "11. Computer & Network Security",
        priority: "urgent",
        children: [
          {
            title: "CIA Model & All Kinds of Cyber Attacks",
            priority: "urgent",
          },
          { title: "GET vs POST Method", priority: "high" },
          {
            title: "Caesar Cipher & Symmetric vs Asymmetric Cryptography (AES, DES, RSA)",
            priority: "urgent",
          },
          {
            title: "Digital Signature, Hash Functions & Blockchain",
            priority: "high",
          },
        ],
      },
      {
        title: "12. Software Engineering",
        priority: "high",
        children: [
          {
            title: "SDLC & Different Process Models (Waterfall, Agile, Scrum)",
            priority: "urgent",
          },
          { title: "Requirement Analysis & Data Flow Diagram (DFD)", priority: "high" },
          {
            title: "UML Diagrams (Class Diagram, Use Case Diagram)",
            priority: "urgent",
          },
          { title: "Design Patterns", priority: "high" },
          {
            title: "Testing Methods & Validation vs Verification",
            priority: "urgent",
          },
        ],
      },
      {
        title: "13. DLD & DSD (Digital Logic & System Design)",
        priority: "high",
        children: [
          { title: "K-Map & Boolean Simplification", priority: "high" },
          { title: "Adder, BCD Adder & Multiplexer (Mux)", priority: "high" },
          { title: "Flip-Flop, Register & Counter", priority: "high" },
          {
            title: "Decoder, Encoder (7-Segment Display), ROM & PLA",
            priority: "high",
          },
        ],
      },
      {
        title: "14. Compiler & Theory of Computation (TOC)",
        priority: "medium",
        children: [
          { title: "NFA, DFA & NFA-to-DFA Conversion", priority: "high" },
          { title: "Regular Expressions", priority: "medium" },
          { title: "Context-Free Grammar (CFG)", priority: "medium" },
        ],
      },
      {
        title: "15. Discrete Math, AI & Emerging Tech",
        priority: "high",
        children: [
          {
            title: "Discrete Math (Propositional & Predicate Logic, Tautology, Induction, Converse/Inverse/Contrapositive)",
            priority: "high",
          },
          { title: "AI Agents & PEAS Framework", priority: "medium" },
          {
            title: "ML vs DL & Supervised / Unsupervised / Reinforcement Learning",
            priority: "high",
          },
          { title: "Neural Networks (ANN, RNN, CNN)", priority: "medium" },
          {
            title: "Optimization Algorithms (Genetic Algorithm, PSO, ACO, Gradient Descent)",
            priority: "medium",
          },
          {
            title: "Cloud Computing, Data Center, Server & Virtualization",
            priority: "high",
          },
          {
            title: "Telecom (2G, 3G, 4G, 5G), VPN & MOSFET (CMOS)",
            priority: "medium",
          },
        ],
      },
    ],
  },
];
