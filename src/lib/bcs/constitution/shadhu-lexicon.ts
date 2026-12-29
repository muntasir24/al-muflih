import type {
  Art153DivergenceItem,
  ShadhuGrammarMarker,
  ShadhuLexiconItem,
} from "../constitution-types";

/**
 * 12-Marker Shadhu Bhasha Statutory Grammar Key (Week 1 Beginner Accelerator).
 * Mastering these 12 forms removes 90% of archaic-Bangla reading friction in 3 days.
 */
export const SHADHU_GRAMMAR_KEY: readonly ShadhuGrammarMarker[] = [
  {
    id: "sg_01",
    shadhuBn: "হইবে",
    cholitoBn: "হবে",
    englishLegal: "shall be",
    exampleBn: "রাষ্ট্রভাষা বাংলা হইবে (অনু. ৩)",
  },
  {
    id: "sg_02",
    shadhuBn: "থাকিবে",
    cholitoBn: "থাকবে",
    englishLegal: "there shall be",
    exampleBn: "একজন রাষ্ট্রপতি থাকিবেন (অনু. ৪৮)",
  },
  {
    id: "sg_03",
    shadhuBn: "সত্ত্বেও",
    cholitoBn: "তা সত্ত্বেও / থাকা সত্ত্বেও",
    englishLegal: "notwithstanding",
    exampleBn: "এই অনুচ্ছেদে যাহা বলা হইয়াছে, তাহা সত্ত্বেও",
  },
  {
    id: "sg_04",
    shadhuBn: "সাপেক্ষে",
    cholitoBn: "অধীনে / শর্তে",
    englishLegal: "subject to",
    exampleBn: "যুক্তিসঙ্গত বাধানিষেধ সাপেক্ষে (অনু. ৩৬–৩৯)",
  },
  {
    id: "sg_05",
    shadhuBn: "ব্যতীত",
    cholitoBn: "ছাড়া / ব্যতিরেকে",
    englishLegal: "save as / except",
    exampleBn: "আইনানুযায়ী ব্যতীত বঞ্চিত করা যাইবে না (অনু. ৩২)",
  },
  {
    id: "sg_06",
    shadhuBn: "বলিয়া গণ্য হইবে",
    cholitoBn: "বলে বিবেচিত হবে",
    englishLegal: "shall be deemed to be",
    exampleBn: "অর্থবিল বলিয়া গণ্য হইবে (অনু. ৮১)",
  },
  {
    id: "sg_07",
    shadhuBn: "প্রযোজ্য হইবে না",
    cholitoBn: "খাটুবে না / প্রযোজ্য হবে না",
    englishLegal: "shall not apply",
    exampleBn: "সরকারি কর্মের ক্ষেত্রে প্রযোজ্য হইবে না",
  },
  {
    id: "sg_08",
    shadhuBn: "হইতে",
    cholitoBn: "থেকে",
    englishLegal: "from",
    exampleBn: "বিচার বিভাগের পৃথকীকরণ হইতে (অনু. ২২)",
  },
  {
    id: "sg_09",
    shadhuBn: "উদ্দেশ্যকল্পে",
    cholitoBn: "উদ্দেশ্যে / জন্য",
    englishLegal: "for the purposes of",
    exampleBn: "এই অনুচ্ছেদের উদ্দেশ্যকল্পে",
  },
  {
    id: "sg_10",
    shadhuBn: "বলবৎ",
    cholitoBn: "কার্যকর / চালু থাকা",
    englishLegal: "in force / enforceable",
    exampleBn: "মৌলিক অধিকার বলবৎকরণ (অনু. ৪৪)",
  },
  {
    id: "sg_11",
    shadhuBn: "তদতিরিক্তকাল",
    cholitoBn: "তার চেয়ে বেশি সময়",
    englishLegal: "period in excess thereof",
    exampleBn: "উক্ত তদতিরিক্তকাল আটক রাখিবার (অনু. ৩৩)",
  },
  {
    id: "sg_12",
    shadhuBn: "ক্ষুণ্ণ না করিয়া",
    cholitoBn: "ক্ষতি না করে / প্রভাবিত না করে",
    englishLegal: "without prejudice to",
    exampleBn: "হাইকোর্ট বিভাগের ক্ষমতার হানি/ক্ষুণ্ণ না করিয়া",
  },
] as const;

/**
 * 120-Term Fixed Bilingual Institutional & Statutory Lexicon (Pillar 2 of Mastery Strategy).
 */
export const SHADHU_LEXICON_120: readonly ShadhuLexiconItem[] = [
  { id: "lx_001", termBn: "গণপ্রজাতন্ত্রী বাংলাদেশ", cholitoBn: "বাংলাদেশ প্রজাতন্ত্র", termEn: "People's Republic of Bangladesh", articleAnchor: "Art. 1" },
  { id: "lx_002", termBn: "একক রাষ্ট্র", cholitoBn: "অখণ্ড একক কেন্দ্রশাসিত রাষ্ট্র", termEn: "Unitary Republic", articleAnchor: "Art. 1" },
  { id: "lx_003", termBn: "সার্বভৌম", cholitoBn: "সর্বোচ্চ ও স্বাধীন", termEn: "Sovereign", articleAnchor: "Art. 1" },
  { id: "lx_004", termBn: "রাষ্ট্রীয় সীমানা", cholitoBn: "দেশের ভূখণ্ড", termEn: "Territory of the Republic", articleAnchor: "Art. 2" },
  { id: "lx_005", termBn: "রাষ্ট্রধর্ম", cholitoBn: "রাষ্ট্রীয় ধর্ম", termEn: "State religion", articleAnchor: "Art. 2A" },
  { id: "lx_006", termBn: "সমান মর্যাদা ও সমান অধিকার", cholitoBn: "সমান সম্মান ও অধিকার", termEn: "Equal status and equal right", articleAnchor: "Art. 2A" },
  { id: "lx_007", termBn: "প্রস্তাবনা", cholitoBn: "ভূমিকা বা সূচনা-অংশ", termEn: "Preamble", articleAnchor: "Preamble" },
  { id: "lx_008", termBn: "গণপরিষদ", cholitoBn: "সংবিধান প্রণয়নকারী পরিষদ", termEn: "Constituent Assembly", articleAnchor: "Preamble" },
  { id: "lx_009", termBn: "সংবিধানের প্রাধান্য", cholitoBn: "সংবিধানের সর্বোচ্চ অবস্থান", termEn: "Supremacy of the Constitution", articleAnchor: "Art. 7" },
  { id: "lx_010", termBn: "সকল ক্ষমতার মালিক জনগণ", cholitoBn: "সব ক্ষমতার উৎস জনগণ", termEn: "All powers belong to the people", articleAnchor: "Art. 7(1)", examTrap: "Art. 153(3): Bangla uses 'মালিক' (owner)" },
  { id: "lx_011", termBn: "জনগণের অভিপ্রায়ের পরম অভিব্যক্তি", cholitoBn: "জনগণের ইচ্ছার চূড়ান্ত প্রকাশ", termEn: "Solemn expression of the will of the people", articleAnchor: "Art. 7(2)" },
  { id: "lx_012", termBn: "অসমঞ্জস / পরিপন্থী", cholitoBn: "বিরোধপূর্ণ / অসঙ্গতিপূর্ণ", termEn: "Inconsistent with / repugnant to", articleAnchor: "Arts. 7(2), 26", examTrap: "Invalid 'to the extent of inconsistency' (যতখানি অসমঞ্জস, ততখানি বাতিল)" },
  { id: "lx_013", termBn: "যতখানি অসামঞ্জস্যপূর্ণ, ততখানি বাতিল", cholitoBn: "যতটুকু সাংঘর্ষিক, ততটুকু বাতিল", termEn: "Void to the extent of inconsistency", articleAnchor: "Arts. 7(2), 26" },
  { id: "lx_014", termBn: "রাষ্ট্র পরিচালনার মূলনীতি", cholitoBn: "রাষ্ট্র পরিচালনার দিকনির্দেশনা", termEn: "Fundamental Principles of State Policy (FPSP)", articleAnchor: "Part II (Arts. 8–25)" },
  { id: "lx_015", termBn: "আদালতের মাধ্যমে বলবৎযোগ্য নহে", cholitoBn: "আদালতে মামলা করে আদায়যোগ্য নয়", termEn: "Not judicially enforceable", articleAnchor: "Art. 8(2)" },
  { id: "lx_016", termBn: "ধর্মনিরপেক্ষতা", cholitoBn: "ধর্মীয় নিরপেক্ষতা", termEn: "Secularism", articleAnchor: "Arts. 8, 12" },
  { id: "lx_017", termBn: "জাতীয়তাবাদ", cholitoBn: "বাঙালি জাতীয়তাবাদ", termEn: "Nationalism", articleAnchor: "Arts. 8, 9" },
  { id: "lx_018", termBn: "সমাজতন্ত্র ও শোষণমুক্তি", cholitoBn: "অর্থনৈতিক ও সামাজিক ন্যায়বিচার", termEn: "Socialism and freedom from exploitation", articleAnchor: "Arts. 8, 10" },
  { id: "lx_019", termBn: "মৌলিক প্রয়োজনের ব্যবস্থা", cholitoBn: "অন্ন, বস্ত্র, আশ্রয়, শিক্ষা, চিকিৎসা", termEn: "Provision of basic necessities", articleAnchor: "Art. 15" },
  { id: "lx_020", termBn: "গ্রামীণ উন্নয়ন ও কৃষি বিপ্লব", cholitoBn: "গ্রাম ও কৃষির উন্নয়ন", termEn: "Rural development and agricultural revolution", articleAnchor: "Art. 16" },
  { id: "lx_021", termBn: "অবৈতনিক ও বাধ্যতামূলক শিক্ষা", cholitoBn: "বিনা খরচে বাধ্যতামূলক শিক্ষা", termEn: "Free and compulsory education", articleAnchor: "Art. 17" },
  { id: "lx_022", termBn: "পরিবেশ ও জীববৈচিত্র্য সংরক্ষণ", cholitoBn: "পরিবেশ ও প্রকৃতি রক্ষা", termEn: "Protection and improvement of environment and biodiversity", articleAnchor: "Art. 18A" },
  { id: "lx_023", termBn: "সুযোগের সমতা", cholitoBn: "সমান সুযোগ", termEn: "Equality of opportunity", articleAnchor: "Arts. 19, 29" },
  { id: "lx_024", termBn: "উপজাতীয় ও ক্ষুদ্র জাতিসত্তা", cholitoBn: "ক্ষুদ্র নৃগোষ্ঠীর সংস্কৃতি", termEn: "Tribes, minor races, ethnic sects and communities", articleAnchor: "Art. 23A" },
  { id: "lx_025", termBn: "প্রজাতন্ত্রের কর্মে নিযুক্ত ব্যক্তি", cholitoBn: "সরকারি কর্মচারী", termEn: "Person in the service of the Republic", articleAnchor: "Art. 21(2)" },
  { id: "lx_026", termBn: "নির্বাহী বিভাগ হইতে বিচার বিভাগের পৃথকীকরণ", cholitoBn: "প্রশাসন থেকে আদালত আলাদা করা", termEn: "Separation of Judiciary from the executive", articleAnchor: "Art. 22" },
  { id: "lx_027", termBn: "আন্তর্জাতিক শান্তি, নিরাপত্তা ও সংহতি", cholitoBn: "পররাষ্ট্রনীতির মূলভিত্তি", termEn: "Promotion of international peace, security and solidarity", articleAnchor: "Art. 25" },
  { id: "lx_028", termBn: "মৌলিক অধিকার", cholitoBn: "আদালতে সুরক্ষিত নাগরিক অধিকার", termEn: "Fundamental Rights", articleAnchor: "Part III (Arts. 26–47A)" },
  { id: "lx_029", termBn: "প্রচলিত আইন", cholitoBn: "পূর্ব থেকে চালু আইন", termEn: "Existing law", articleAnchor: "Arts. 26(1), 152" },
  { id: "lx_030", termBn: "আইনের দৃষ্টিতে সমতা", cholitoBn: "আইনের চোখে সবাই সমান", termEn: "Equality before law", articleAnchor: "Art. 27" },
  { id: "lx_031", termBn: "আইনের সমান আশ্রয়", cholitoBn: "আইনের সমান সুরক্ষা", termEn: "Equal protection of law", articleAnchor: "Art. 27" },
  { id: "lx_032", termBn: "বৈষম্য", cholitoBn: "পক্ষপাতমূলক আচরণ", termEn: "Discrimination", articleAnchor: "Art. 28" },
  { id: "lx_033", termBn: "নারীপুরুষভেদ", cholitoBn: "লিঙ্গভেদ (নারী-পুরুষ)", termEn: "Sex", articleAnchor: "Art. 28(1)", examTrap: "Art. 153(3): Bangla phrasing is binary" },
  { id: "lx_034", termBn: "অনগ্রসর অংশ", cholitoBn: "পিছিয়ে পড়া জনগোষ্ঠী", termEn: "Backward section of citizens", articleAnchor: "Arts. 28(4), 29(3)" },
  { id: "lx_035", termBn: "বিদেশী খেতাব প্রভৃতি গ্রহণ নিষিদ্ধ", cholitoBn: "রাষ্ট্রপতির অনুমোদন ছাড়া বিদেশি সম্মাননা নয়", termEn: "Prohibition of foreign titles, etc.", articleAnchor: "Art. 30" },
  { id: "lx_036", termBn: "জীবন ও ব্যক্তি-স্বাধীনতার অধিকার", cholitoBn: "বেঁচে থাকা ও স্বাধীনতার অধিকার", termEn: "Right to life and personal liberty", articleAnchor: "Art. 32" },
  { id: "lx_037", termBn: "নিবর্তনমূলক আটক", cholitoBn: "ভবিষ্যৎ অপরাধ ঠেকাতে বিনা বিচারে আটক", termEn: "Preventive detention", articleAnchor: "Art. 33(4)-(5)" },
  { id: "lx_038", termBn: "উপদেষ্টা-পর্ষদ", cholitoBn: "৩ সদস্যের পর্যালোচনা বোর্ড", termEn: "Advisory Board", articleAnchor: "Art. 33(4)", examTrap: "2 SC Judges/qualified + 1 Senior Officer; 6-month limit" },
  { id: "lx_039", termBn: "জবরদস্তি-শ্রম নিষিদ্ধ", cholitoBn: "জোর করে কাজ করানো নিষিদ্ধ", termEn: "Prohibition of forced labour", articleAnchor: "Art. 34" },
  { id: "lx_040", termBn: "ভূতাপেক্ষ দণ্ড", cholitoBn: "অতীতের কাজের জন্য নতুন আইনে শাস্তি", termEn: "Ex post facto punishment", articleAnchor: "Art. 35(1)" },
  { id: "lx_041", termBn: "একই অপরাধের জন্য একাধিকবার বিচার", cholitoBn: "দুইবার শাস্তি / ডাবল জেওপার্ডি", termEn: "Double jeopardy", articleAnchor: "Art. 35(2)" },
  { id: "lx_042", termBn: "নিজের বিরুদ্ধে সাক্ষ্যদান", cholitoBn: "আত্ম-অপরাধস্বীকার", termEn: "Self-incrimination", articleAnchor: "Art. 35(4)" },
  { id: "lx_043", termBn: "যুক্তিসঙ্গত বাধানিষেধ", cholitoBn: "জনস্বার্থে ন্যায়সঙ্গত সীমা", termEn: "Reasonable restrictions", articleAnchor: "Arts. 36–39" },
  { id: "lx_044", termBn: "চলাফেরার স্বাধীনতা", cholitoBn: "সারা দেশে অবাধে যাতায়াত", termEn: "Freedom of movement", articleAnchor: "Art. 36" },
  { id: "lx_045", termBn: "সমাবেশের স্বাধীনতা", cholitoBn: "শান্তিপূর্ণভাবে একত্র হওয়ার অধিকার", termEn: "Freedom of assembly", articleAnchor: "Art. 37" },
  { id: "lx_046", termBn: "সংগঠনের স্বাধীনতা", cholitoBn: "সংঘ/দল গঠনের অধিকার", termEn: "Freedom of association", articleAnchor: "Art. 38" },
  { id: "lx_047", termBn: "চিন্তা ও বিবেকের স্বাধীনতা", cholitoBn: "মুক্তচিন্তার স্বাধীনতা", termEn: "Freedom of thought and conscience", articleAnchor: "Art. 39(1)" },
  { id: "lx_048", termBn: "সংবাদক্ষেত্রের স্বাধীনতা", cholitoBn: "গণমাধ্যম ও সংবাদপত্রের স্বাধীনতা", termEn: "Freedom of the press", articleAnchor: "Art. 39(2)(b)" },
  { id: "lx_049", termBn: "গৃহ ও যোগাযোগের রক্ষণ", cholitoBn: "বাড়ি ও চিঠিপত্রের গোপনীয়তা", termEn: "Protection of home and correspondence", articleAnchor: "Art. 43" },
  { id: "lx_050", termBn: "মৌলিক অধিকার বলবৎকরণ", cholitoBn: "অধিকার আদায়ে হাইকোর্টে যাওয়া", termEn: "Enforcement of fundamental rights", articleAnchor: "Art. 44" },
  { id: "lx_051", termBn: "দায়মুক্তি বিধান", cholitoBn: "আইনি সুরক্ষা / ইনডেমনিটি", termEn: "Power to provide indemnity", articleAnchor: "Art. 46" },
  { id: "lx_052", termBn: "নির্বাহী বিভাগ", cholitoBn: "শাসন বিভাগ", termEn: "The Executive", articleAnchor: "Part IV (Arts. 48–64)" },
  { id: "lx_053", termBn: "অগ্রগণ্যতা / ঊর্ধ্বে স্থান", cholitoBn: "সবার ওপর মর্যাদা", termEn: "Precedence over all other persons", articleAnchor: "Art. 48(2)" },
  { id: "lx_054", termBn: "ক্ষমা প্রদর্শনের অধিকার", cholitoBn: "দণ্ড মওকুফ করার ক্ষমতা", termEn: "Prerogative of mercy", articleAnchor: "Art. 49" },
  { id: "lx_055", termBn: "অভিশংসন", cholitoBn: "সংসদীয় বিচারে অপসারণ", termEn: "Impeachment", articleAnchor: "Art. 52", examTrap: "Applies to President for violation/misconduct (vs Art. 53 incapacity)" },
  { id: "lx_056", termBn: "অপসারণ", cholitoBn: "পদ থেকে সরানো", termEn: "Removal", articleAnchor: "Arts. 53, 96" },
  { id: "lx_057", termBn: "গুরুতর অসদাচরণ", cholitoBn: "গুরুতর অন্যায় আচরণ", termEn: "Gross misconduct", articleAnchor: "Arts. 52, 96" },
  { id: "lx_058", termBn: "শারীরিক বা মানসিক অসামর্থ্য", cholitoBn: "শারীরিক বা মানসিক অক্ষমতা", termEn: "Physical or mental incapacity", articleAnchor: "Arts. 53, 96" },
  { id: "lx_059", termBn: "প্রজাতন্ত্রের নির্বাহী কর্তৃত্ব", cholitoBn: "সরকারের শাসন-ক্ষমতা", termEn: "Executive power of the Republic", articleAnchor: "Art. 55(2)" },
  { id: "lx_060", termBn: "যৌথভাবে সংসদের নিকট দায়ী", cholitoBn: "সম্মিলিতভাবে সংসদের কাছে জবাবদিহি", termEn: "Collectively responsible to Parliament", articleAnchor: "Art. 55(3)" },
  { id: "lx_061", termBn: "সংসদের সংখ্যাগরিষ্ঠ সদস্যের আস্থাভাজন", cholitoBn: "অর্ধেকের বেশি এমপির সমর্থনপুষ্ট", termEn: "Commands the support of the majority of MPs", articleAnchor: "Art. 56(3)" },
  { id: "lx_062", termBn: "নির্দলীয় তত্ত্বাবধায়ক সরকার", cholitoBn: "নির্বাচনকালীন অন্তর্বর্তী নির্দলীয় সরকার", termEn: "Non-Party Care-taker Government", articleAnchor: "Ch. IIA (Arts. 58B–58E)" },
  { id: "lx_063", termBn: "প্রধান উপদেষ্টা", cholitoBn: "তত্ত্বাবধায়ক সরকারের প্রধান", termEn: "Chief Adviser", articleAnchor: "Art. 58C" },
  { id: "lx_064", termBn: "স্থানীয় শাসন", cholitoBn: "স্থানীয় সরকার (ইউপি/উপজেলা/পৌর)", termEn: "Local government", articleAnchor: "Arts. 59–60" },
  { id: "lx_065", termBn: "প্রশাসনিক একাংশ", cholitoBn: "জেলা, উপজেলা ইত্যাদি প্রশাসনিক ইউনিট", termEn: "Administrative unit", articleAnchor: "Arts. 59, 152" },
  { id: "lx_066", termBn: "সর্বাধিনায়কতা", cholitoBn: "প্রতিরক্ষা বাহিনীর সর্বোচ্চ নেতৃত্ব", termEn: "Supreme command of the defence services", articleAnchor: "Art. 61" },
  { id: "lx_067", termBn: "অ্যাটর্নি-জেনারেল", cholitoBn: "রাষ্ট্রের প্রধান আইন কর্মকর্তা", termEn: "Attorney-General", articleAnchor: "Art. 64" },
  { id: "lx_068", termBn: "রাষ্ট্রপতির সন্তোষানুযায়ী", cholitoBn: "রাষ্ট্রপতি যতদিন চাইবেন", termEn: "During the pleasure of the President", articleAnchor: "Art. 64(3)" },
  { id: "lx_069", termBn: "আইনসভা / জাতীয় সংসদ", cholitoBn: "আইন প্রণয়নকারী সংসদ", termEn: "The Legislature / House of the Nation", articleAnchor: "Part V (Art. 65)" },
  { id: "lx_070", termBn: "একক আঞ্চলিক নির্বাচনী এলাকা", cholitoBn: "একটি আসন ভিত্তিক নির্বাচনী এলাকা", termEn: "Single territorial constituencies", articleAnchor: "Art. 65(2)" },
  { id: "lx_071", termBn: "সংরক্ষিত মহিলা আসন", cholitoBn: "নারীদের জন্য নির্ধারিত আসন (৫০টি)", termEn: "Reserved seats exclusively for women", articleAnchor: "Art. 65(3)" },
  { id: "lx_072", termBn: "অপ্রকৃতিস্থ / দেউলিয়া", cholitoBn: "মানসিক ভারসাম্যহীন / ঋণ পরিশোধে অক্ষম", termEn: "Unsound mind / undischarged insolvent", articleAnchor: "Art. 66(2)" },
  { id: "lx_073", termBn: "নৈতিক স্খলনজনিত অপরাধ", cholitoBn: "চরিত্র ও সততাবিরোধী ফৌজদারি অপরাধ", termEn: "Criminal offence involving moral turpitude", articleAnchor: "Art. 66(2)(d)", examTrap: ">=2 years prison + 5-year post-release bar" },
  { id: "lx_074", termBn: "লাভজনক পদ", cholitoBn: "সরকারি বেতনভুক্ত পদ", termEn: "Office of profit", articleAnchor: "Arts. 66(2)(f), 147" },
  { id: "lx_075", termBn: "আসন শূন্য হওয়া", cholitoBn: "সদস্যপদ বাতিল হওয়া", termEn: "Vacation of seats", articleAnchor: "Arts. 67, 70" },
  { id: "lx_076", termBn: "দলের বিপক্ষে ভোটদান", cholitoBn: "ফ্লোর ক্রসিং / দলীয় সিদ্ধান্তের বিরুদ্ধে ভোট", termEn: "Voting against party (Anti-defection)", articleAnchor: "Art. 70" },
  { id: "lx_077", termBn: "দ্বৈত সদস্যতায় বাধা", cholitoBn: "এক সাথে একাধিক আসনের এমপি না থাকা", termEn: "Bar against double membership", articleAnchor: "Art. 71" },
  { id: "lx_078", termBn: "অধিবেশন", cholitoBn: "সংসদের একটি পূর্ণ সেশন", termEn: "Session of Parliament", articleAnchor: "Art. 72" },
  { id: "lx_079", termBn: "বৈঠক", cholitoBn: "মুলতবি ছাড়া সংসদের একটি সভাদিন", termEn: "Sitting of Parliament", articleAnchor: "Arts. 72, 152", examTrap: "Art. 67: 90 consecutive sitting days absence vacates MP seat!" },
  { id: "lx_080", termBn: "মুলতবী", cholitoBn: "সভা সাময়িকভাবে স্থগিত রাখা", termEn: "Adjournment", articleAnchor: "Art. 72" },
  { id: "lx_081", termBn: "কোরাম", cholitoBn: "সভা পরিচালনার ন্যূনতম উপস্থিতি (৬০ জন)", termEn: "Quorum", articleAnchor: "Art. 75(2)" },
  { id: "lx_082", termBn: "ন্যায়পাল", cholitoBn: "প্রশাসনিক অনিয়ম তদন্তকারী কর্মকর্তা", termEn: "Ombudsman", articleAnchor: "Art. 77" },
  { id: "lx_083", termBn: "সংসদের বিশেষ অধিকার ও দায়মুক্তি", cholitoBn: "সংসদে বক্তৃতার আইনি সুরক্ষা", termEn: "Privileges and immunities of Parliament", articleAnchor: "Art. 78" },
  { id: "lx_084", termBn: "সংসদ-সচিবালয়", cholitoBn: "সংসদের নিজস্ব প্রশাসন", termEn: "Secretariat of Parliament", articleAnchor: "Art. 79" },
  { id: "lx_085", termBn: "আইন প্রণয়ন পদ্ধতি", cholitoBn: "বিল থেকে আইন হওয়ার ধাপ", termEn: "Legislative procedure", articleAnchor: "Art. 80" },
  { id: "lx_086", termBn: "অর্থবিল", cholitoBn: "কর ও সরকারি তহবিল সংক্রান্ত বিল", termEn: "Money Bill", articleAnchor: "Art. 81", examTrap: "Speaker's certificate under 81(3) is conclusive; President cannot return (80(5))" },
  { id: "lx_087", termBn: "সংযুক্ত তহবিল", cholitoBn: "রাষ্ট্রের মূল রাজস্ব ও ঋণ তহবিল", termEn: "Consolidated Fund", articleAnchor: "Art. 84(1)" },
  { id: "lx_088", termBn: "প্রজাতন্ত্রের সরকারী হিসাব", cholitoBn: "আমানত/জামানতের সরকারি তহবিল", termEn: "Public Account of the Republic", articleAnchor: "Art. 84(2)" },
  { id: "lx_089", termBn: "বার্ষিক আর্থিক বিবৃতি", cholitoBn: "জাতীয় বাজেট", termEn: "Annual Financial Statement", articleAnchor: "Art. 87" },
  { id: "lx_090", termBn: "দায়যুক্ত ব্যয়", cholitoBn: "ভোট ছাড়াই সংযুক্ত তহবিল থেকে নির্ধারিত ব্যয়", termEn: "Expenditure charged upon Consolidated Fund", articleAnchor: "Arts. 88, 89(1)", examTrap: "Debatable in Parliament, NON-VOTABLE" },
  { id: "lx_091", termBn: "মঞ্জুরী-দাবী", cholitoBn: "বাজেটে মন্ত্রণালয়ের বরাদ্দ প্রস্তাব", termEn: "Demands for grants", articleAnchor: "Art. 89(2)" },
  { id: "lx_092", termBn: "নির্দিষ্টকরণ আইন", cholitoBn: "তহবিল থেকে ব্যয়ের চূড়ান্ত অনুমোদন আইন", termEn: "Appropriation Act", articleAnchor: "Art. 90" },
  { id: "lx_093", termBn: "সম্পূরক ও অতিরিক্ত মঞ্জুরী", cholitoBn: "সংশোধিত/অতিরিক্ত বাজেট অনুমোদন", termEn: "Supplementary and excess grants", articleAnchor: "Art. 91" },
  { id: "lx_094", termBn: "হিসাবের ওপর ভোট / ঋণ-মঞ্জুরী", cholitoBn: "অগ্রিম বা আকস্মিক ব্যয় অনুমোদন", termEn: "Votes on account / Votes of credit", articleAnchor: "Art. 92" },
  { id: "lx_095", termBn: "অধ্যাদেশ প্রণয়ন ক্ষমতা", cholitoBn: "সংসদ না থাকলে রাষ্ট্রপতির জরুরি আইন", termEn: "Ordinance making power", articleAnchor: "Art. 93", examTrap: "Expires after 30 days of Parliament's 1st sitting (93(2))" },
  { id: "lx_096", termBn: "সুপ্রিম কোর্ট", cholitoBn: "দেশের সর্বোচ্চ আদালত (আপিল + হাইকোর্ট)", termEn: "Supreme Court", articleAnchor: "Art. 94" },
  { id: "lx_097", termBn: "সুপ্রিম জুডিশিয়াল কাউন্সিল", cholitoBn: "CJ + জ্যেষ্ঠ ২ বিচারপতির তদন্ত পরিষদ", termEn: "Supreme Judicial Council (SJC)", articleAnchor: "Art. 96(3)", examTrap: "Permanently restored 20 Oct 2024; covers SC Judges, CEC, CAG, PSC, ACC, NHRC" },
  { id: "lx_098", termBn: "স্থায়ী আসন", cholitoBn: "মূল অবস্থান (ঢাকা)", termEn: "Permanent seat", articleAnchor: "Art. 100" },
  { id: "lx_099", termBn: "রিট এখতিয়ার", cholitoBn: "মৌলিক অধিকার ও ন্যায়বিচারের বিশেষ আদেশ ক্ষমতা", termEn: "Writ jurisdiction of High Court Division", articleAnchor: "Art. 102" },
  { id: "lx_100", termBn: "যে কোন সংক্ষুব্ধ ব্যক্তি", cholitoBn: "ক্ষতিগ্রস্ত বা জনস্বার্থে আবেদনকারী", termEn: "Any person aggrieved", articleAnchor: "Art. 102(2)(a)", examTrap: "Required for Prohibition, Mandamus, Certiorari (expanded to PIL in Farooque)" },
  { id: "lx_101", termBn: "নিষেধাজ্ঞা (বিরত রাখিবার নির্দেশ)", cholitoBn: "অবৈধ কার্যক্রম শুরু বা চালানো থামানো", termEn: "Writ of Prohibition", articleAnchor: "Art. 102(2)(a)(i)" },
  { id: "lx_102", termBn: "পরমাদেশ (করণীয় কার্য করিবার নির্দেশ)", cholitoBn: "আইনি দায়িত্ব পালনের আদেশ", termEn: "Writ of Mandamus", articleAnchor: "Art. 102(2)(a)(i)" },
  { id: "lx_103", termBn: "উৎপ্রেষণ (আইনগত কার্যকরতা নাই)", cholitoBn: "বেআইনি আদেশ/রায় বাতিল ঘোষণা", termEn: "Writ of Certiorari", articleAnchor: "Art. 102(2)(a)(ii)" },
  { id: "lx_104", termBn: "বন্দী প্রদর্শন (প্রহরায় আটক ব্যক্তিকে আনয়ন)", cholitoBn: "বেআইনি আটক ব্যক্তিকে আদালতে হাজির করা", termEn: "Writ of Habeas Corpus", articleAnchor: "Art. 102(2)(b)(i)", examTrap: "Standing: 'Any person' (যে কোন ব্যক্তি), NOT just aggrieved!" },
  { id: "lx_105", termBn: "কারণ দর্শাও / অধিকার পৃচ্ছা (কোন্ কর্তৃত্ববলে)", cholitoBn: "সরকারি পদ ধারণের বৈধতা প্রশ্ন করা", termEn: "Writ of Quo Warranto", articleAnchor: "Art. 102(2)(b)(ii)" },
  { id: "lx_106", termBn: "সুপ্রিম কোর্টের রায়ের বাধ্যতামূলক কার্যকারিতা", cholitoBn: "আপিল ও হাইকোর্টের নজির মানার বাধ্যবাধকতা", termEn: "Binding effect of Supreme Court judgments", articleAnchor: "Art. 111" },
  { id: "lx_107", termBn: "প্রশাসনিক ট্রাইব্যুনাল", cholitoBn: "সরকারি চাকুরী সংক্রান্ত বিশেষ আদালত", termEn: "Administrative Tribunals", articleAnchor: "Art. 117" },
  { id: "lx_108", termBn: "নির্বাচন কমিশন", cholitoBn: "ভোট পরিচালনাকারী সাংবিধানিক সংস্থা", termEn: "Election Commission", articleAnchor: "Arts. 118–126" },
  { id: "lx_109", termBn: "প্রাপ্তবয়স্কের ভোটাধিকার", cholitoBn: "১৮ বছর হলে ভোট দেওয়ার অধিকার", termEn: "Adult franchise", articleAnchor: "Art. 122(1)" },
  { id: "lx_110", termBn: "মহা হিসাব-নিরীক্ষক ও নিয়ন্ত্রক", cholitoBn: "রাষ্ট্রের আয়-ব্যয়ের প্রধান অডিটর (সিএজি)", termEn: "Comptroller and Auditor-General (CAG)", articleAnchor: "Arts. 127–132" },
  { id: "lx_111", termBn: "সরকারী কর্ম কমিশন", cholitoBn: "বিসিএস ও ক্যাডার নিয়োগ কমিশন (পিএসসি)", termEn: "Public Service Commission (PSC)", articleAnchor: "Arts. 137–141" },
  { id: "lx_112", termBn: "জরুরি-অবস্থা ঘোষণা", cholitoBn: "যুদ্ধ বা সংকটে জরুরি শাসন জারি", termEn: "Proclamation of Emergency", articleAnchor: "Art. 141A" },
  { id: "lx_113", termBn: "একশত কুড়ি দিন", cholitoBn: "১২০ দিন (৪ মাস)", termEn: "One hundred and twenty days", articleAnchor: "Art. 141A(2)(c)" },
  { id: "lx_114", termBn: "গণভোট", cholitoBn: "জনগণের সরাসরি হ্যাঁ/না ভোট", termEn: "Referendum", articleAnchor: "Art. 142(1A)", examTrap: "Restored July 2026 for Preamble, Arts. 8, 48, 56, 142" },
  { id: "lx_115", termBn: "আন্তর্জাতিক চুক্তি", cholitoBn: "বিদেশি রাষ্ট্রের সাথে সন্ধি বা চুক্তি", termEn: "International treaties", articleAnchor: "Art. 145A" },
  { id: "lx_116", termBn: "শপথ ও ঘোষণা", cholitoBn: "দায়িত্ব গ্রহণের শপথবাক্য", termEn: "Oaths and Affirmations", articleAnchor: "Art. 148 & 3rd Sched." },
  { id: "lx_117", termBn: "ক্রান্তিকালীন ও অস্থায়ী বিধানাবলী", cholitoBn: "সংবিধান শুরুর সময়ের অস্থায়ী নিয়ম", termEn: "Transitional and temporary provisions", articleAnchor: "Art. 150 & 4th Sched." },
  { id: "lx_118", termBn: "সংবিধিবদ্ধ সরকারী কর্তৃপক্ষ", cholitoBn: "আইন দ্বারা গঠিত সরকারি সংস্থা", termEn: "Statutory public authority", articleAnchor: "Art. 152" },
  { id: "lx_119", termBn: "নির্ভরযোগ্য পাঠ ও প্রাধান্য", cholitoBn: "বিরোধে বাংলা পাঠের অগ্রাধিকার", termEn: "Authentic text and precedence", articleAnchor: "Art. 153(2)–(3)" },
  { id: "lx_120", termBn: "তফসিল", cholitoBn: "সংবিধানের পরিশিষ্ট তালিকা (১ম–৭ম)", termEn: "Schedule", articleAnchor: "Schedules 1–7" },
] as const;

export const ART_153_DIVERGENCES: readonly Art153DivergenceItem[] = [
  {
    id: "div_preamble",
    articleKey: "preamble",
    provisionLabel: "Preamble (Paras 3–4)",
    banglaWording: "প্রতিষ্ঠা করিবার... সাম্য... অন্যতম মূল লক্ষ্য... দৃঢ়ভাবে ঘোষণা করিতেছি যে",
    englishWording: "to realise a socialist society... equality... a fundamental aim... Affirming that",
    prevailingMeaning:
      "Bangla 'প্রতিষ্ঠা' (concrete establishment) is stronger than English 'realise'; Preamble uses 'সাম্য' (substantive equity) whereas Arts. 19/27/29 use 'সমতা' (formal legal equality); 'অন্যতম মূল লক্ষ্য' translates 'a fundamental aim'.",
    examDeploymentTip:
      "Cite in 20-mark essays on the Preamble (45th BCS Q) to show Art. 153(3) depth.",
  },
  {
    id: "div_art7_1",
    articleKey: "art_7",
    provisionLabel: "Article 7(1) — Popular Sovereignty",
    banglaWording: "প্রজাতন্ত্রের সকল ক্ষমতার মালিক জনগণ",
    englishWording: "All powers in the Republic belong to the people",
    prevailingMeaning:
      "Bangla 'মালিক' (owner/proprietor) vests stronger direct ownership sovereignty in the people than 'belong to'.",
    examDeploymentTip:
      "Anchor thesis statement in essays contrasting Constituent Popular Sovereignty vs Parliamentary Authority.",
  },
  {
    id: "div_art19_2",
    articleKey: "art_19",
    provisionLabel: "Article 19(2) — Social & Economic Equality",
    banglaWording: "মানুষে মানুষে সামাজিক ও অর্থনৈতিক অসাম্য বিলোপ... সমতা অর্জন",
    englishWording: "remove social and economic inequality... equitable distribution of wealth",
    prevailingMeaning:
      "Under Art. 153(3), Bangla 'সমতা' (equality) prevails where English uses 'equitable distribution'.",
    examDeploymentTip:
      "High-value point in FPSP & Economic Justice Written essays.",
  },
  {
    id: "div_art28_1",
    articleKey: "art_28",
    provisionLabel: "Article 28(1) — Binary Sex Wording",
    banglaWording: "ধর্ম, গোষ্ঠী, বর্ণ, নারীপুরুষভেদ বা জন্মস্থানের কারণে",
    englishWording: "on grounds only of religion, race, caste, sex or place of birth",
    prevailingMeaning:
      "English 'sex' is rendered binarily in Bangla as 'নারী-পুরুষভেদ' (male-female distinction), raising third-gender/hijra interpretive debate where Bangla controls under Art. 153(3).",
    examDeploymentTip:
      "Standout constitutional nuance in Gender & Non-Discrimination (Art. 28) answers!",
  },
  {
    id: "div_art48_3",
    articleKey: "art_48",
    provisionLabel: "Article 48(3) — Mandatory Advice Exceptions",
    banglaWording: "কেবল প্রধানমন্ত্রী [৫৬(৩)] ও প্রধান বিচারপতি [৯৫(১)] নিয়োগ ব্যতীত",
    englishWording: "except that of appointing the Prime Minister and the Chief Justice",
    prevailingMeaning:
      "Strictly 2 exceptions ONLY—not Governors, not Judges broadly, not CEC. Every other executive act requires PM advice.",
    examDeploymentTip:
      "Classic Preli trap: 'Which of the following is NOT outside PM advice?'",
  },
  {
    id: "div_art102_2",
    articleKey: "art_102",
    provisionLabel: "Article 102(2)(a) vs (b) — Writ Standing (Farooque Art. 153(3) Proviso)",
    banglaWording: "(ক) যে কোন সংক্ষুব্ধ ব্যক্তির আবেদনক্রমে vs (খ) যে কোন ব্যক্তির আবেদনক্রমে",
    englishWording: "(a) on the application of any person aggrieved vs (b) on the application of any person",
    prevailingMeaning:
      "In Dr. Mohiuddin Farooque (1997) 49 DLR AD 1, the Appellate Division expressly invoked the Art. 153(3) proviso to adopt an expansive PIL reading of 'যে কোন সংক্ষুব্ধ ব্যক্তি' for Prohibition/Mandamus/Certiorari (while Habeas Corpus & Quo Warranto allow ANY person).",
    examDeploymentTip:
      "Must-know distinction & precedent linking Art. 102(2) directly to Art. 153(3)!",
  },
  {
    id: "div_art141a",
    articleKey: "art_141a",
    provisionLabel: "Article 141A(1) & (2)(c) — Live Bangla vs English PDF Divergence (Fn. 92)",
    banglaWording: "১৪১ক(১): 'অনধিক একশত কুড়ি দিনের জন্য' এবং ১৪১ক(২)(গ): 'একশত কুড়ি দিন [***] সময়ের অবসানে কার্যকর থাকিবে না' (ফুটনোট ৯২)",
    englishWording: "141A(1): 'for one hundred twenty days'; 141A(2)(c): 'unless before the expiration of that period it has been approved by a resolution of Parliament'",
    prevailingMeaning:
      "In the Bangla PDF (act-957, fn. 92), the 15th Amendment omitted the parliamentary-approval extension phrase—reading as a strict 120-day ceiling ('অনধিক') unless Parliament is dissolved; under Art. 153(3), the Bangla text prevails!",
    examDeploymentTip:
      "Elite Written/Viva point verified directly across act-367 p.65 vs act-957 p.66; contrast 120d Emergency vs 30d Ordinance (93(2)) vs 90d Election (123).",
  },
] as const;

const BENGALI_WORD_CHAR = /[\u0980-\u09FF\u200C\u200D]/;

export interface ShadhuTextSegment {
  text: string;
  term?: ShadhuLexiconItem;
}

function findWordBoundaryMatch(
  text: string,
  token: string,
  fromIndex = 0
): number {
  let pos = fromIndex;
  while (pos <= text.length - token.length) {
    const idx = text.indexOf(token, pos);
    if (idx === -1) return -1;
    if (idx === 0 || !BENGALI_WORD_CHAR.test(text[idx - 1])) {
      return idx;
    }
    pos = idx + 1;
  }
  return -1;
}

export function findShadhuTermsInText(textBn: string): ShadhuLexiconItem[] {
  if (!textBn) return [];
  const matches: ShadhuLexiconItem[] = [];
  for (const item of SHADHU_LEXICON_120) {
    const variants = item.termBn
      .split("/")
      .map((s) => s.trim())
      .filter((s) => s.length >= 3);
    if (variants.some((v) => findWordBoundaryMatch(textBn, v) !== -1)) {
      matches.push(item);
    }
  }
  return matches.slice(0, 12);
}

/**
 * Segment Bengali legal prose so Shadhu glossary highlights ALWAYS expand to
 * the end of the enclosing Bengali word (preventing dotted-circle `◌` breaks
 * between stems and inflections like `কর্তৃপক্ষ` + `ের`).
 */
export function segmentShadhuText(
  text: string,
  terms: readonly ShadhuLexiconItem[]
): ShadhuTextSegment[] {
  if (!text || terms.length === 0) return [{ text }];

  const candidates = terms
    .flatMap((item) =>
      item.termBn
        .split("/")
        .map((s) => s.trim())
        .filter((token) => token.length >= 3)
        .map((token) => ({ item, token }))
    )
    .sort((a, b) => b.token.length - a.token.length);

  const usedItemIds = new Set<string>();
  const ranges: Array<{ start: number; end: number; item: ShadhuLexiconItem }> =
    [];

  for (const { item, token } of candidates) {
    if (usedItemIds.has(item.id)) continue;
    let searchFrom = 0;
    while (searchFrom <= text.length - token.length) {
      const idx = findWordBoundaryMatch(text, token, searchFrom);
      if (idx === -1) break;
      let end = idx + token.length;
      while (end < text.length && BENGALI_WORD_CHAR.test(text[end])) {
        end += 1;
      }
      const overlaps = ranges.some((r) => idx < r.end && end > r.start);
      if (!overlaps) {
        ranges.push({ start: idx, end, item });
        usedItemIds.add(item.id);
        break;
      }
      searchFrom = idx + 1;
    }
  }

  if (ranges.length === 0) return [{ text }];
  ranges.sort((a, b) => a.start - b.start);

  const segments: ShadhuTextSegment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({ text: text.slice(cursor, r.start) });
    }
    segments.push({ text: text.slice(r.start, r.end), term: r.item });
    cursor = r.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }
  return segments;
}
