import type {
  ArticleIndexItemDTO,
  ConstArticleTier,
  LivingLawStatus,
  ThreeLayerWrittenBrief,
} from "../constitution-types";

export const TIER_A_ARTICLE_KEYS = new Set<string>([
  "preamble",
  "art_1", "art_2", "art_2a", "art_3", "art_4", "art_4a", "art_6", "art_7",
  "art_7a", "art_7b",
  "art_8", "art_11", "art_12", "art_15", "art_17", "art_18", "art_18a", "art_19", "art_21", "art_22", "art_25",
  "art_26", "art_27", "art_28", "art_29", "art_31", "art_32", "art_33", "art_35", "art_36", "art_37", "art_38", "art_39", "art_41", "art_44", "art_47", "art_47a",
  "art_48", "art_49", "art_50", "art_52", "art_53", "art_55", "art_56", "art_58a", "art_58b", "art_58c", "art_58d", "art_58e", "art_59", "art_64",
  "art_65", "art_66", "art_67", "art_70", "art_72", "art_74", "art_77", "art_81", "art_84", "art_87", "art_88", "art_90", "art_93",
  "art_94", "art_95", "art_96", "art_100", "art_102", "art_109", "art_111", "art_115", "art_116", "art_116a",
  "art_118", "art_119", "art_122", "art_123", "art_127", "art_137", "art_140",
  "art_141a", "art_141b", "art_141c", "art_142", "art_145a", "art_148", "art_150", "art_152", "art_153",
  "sched_3", "sched_5", "sched_6", "sched_7",
]);

export const TIER_B_ARTICLE_KEYS = new Set<string>([
  "art_5", "art_9", "art_10", "art_13", "art_14", "art_16", "art_20", "art_23", "art_23a", "art_24",
  "art_30", "art_34", "art_40", "art_42", "art_43", "art_45", "art_46",
  "art_51", "art_54", "art_57", "art_58", "art_60", "art_61", "art_62", "art_63",
  "art_68", "art_69", "art_71", "art_73", "art_73a", "art_75", "art_76", "art_78", "art_79", "art_80", "art_82", "art_83", "art_85", "art_86", "art_89", "art_91", "art_92", "art_92a",
  "art_97", "art_98", "art_99", "art_101", "art_103", "art_104", "art_105", "art_107", "art_108", "art_110", "art_112", "art_113", "art_114", "art_117",
  "art_120", "art_121", "art_124", "art_125", "art_126", "art_128", "art_129", "art_130", "art_131", "art_132",
  "art_133", "art_134", "art_135", "art_136", "art_138", "art_139", "art_141",
  "art_143", "art_144", "art_145", "art_146", "art_147", "art_149", "art_151",
  "sched_1", "sched_2", "sched_4",
]);

export function getArticleTier(articleKey: string): ConstArticleTier {
  if (TIER_A_ARTICLE_KEYS.has(articleKey)) return "A";
  if (TIER_B_ARTICLE_KEYS.has(articleKey)) return "B";
  return "C";
}

export interface LivingLawOverlayEntry {
  status: LivingLawStatus;
  redPenBannerEn: string;
  redPenBannerBn: string;
  operativeTextEn?: string;
  operativeTextBn?: string;
  threeLayerWrittenBrief: ThreeLayerWrittenBrief;
}

export const LIVING_LAW_OVERLAYS: Record<string, LivingLawOverlayEntry> = {
  art_7a: {
    status: "VOID_STRUCK_DOWN",
    redPenBannerEn:
      "VOID / STRUCK DOWN (HCD 17 Dec 2024; AD appeals dismissed 9 Jul 2026): Inserted by the 15th Amendment (2011), Article 7A was annulled for vagueness and chilling dissent.",
    redPenBannerBn:
      "বাতিল ও অসাংবিধানিক ঘোষিত (HCD ১৭ ডিসে ২০২৪; AD ৯ জুলাই ২০২৬): পঞ্চদশ সংশোধনীতে যুক্ত ৭ক অনুচ্ছেদ সর্বোচ্চ আদালত কর্তৃক বাতিল।",
    operativeTextEn:
      "[STRUCK DOWN AS VOID — HCD 17 Dec 2024; AD 9 July 2026]\nArticle 7A (criminalising abrogation/suspension as sedition) is no longer operative constitutional law, though printed bdlaws copies still display the 2011 insertion.",
    operativeTextBn:
      "[বাতিল ও অকার্যকর — HCD ১৭ ডিসে ২০২৪; AD ৯ জুলাই ২০২৬]\n৭ক অনুচ্ছেদ (সংবিধান বাতিল/স্থগিতকরণে রাষ্ট্রদ্রোহ ও সর্বোচ্চ দণ্ড) সুপ্রিম কোর্ট কর্তৃক অসাংবিধানিক ঘোষিত হওয়ায় বর্তমানে কার্যকর নয়।",
    threeLayerWrittenBrief: {
      layer1Statutory1972:
        "Not in the original 1972 Constitution; inserted by the 15th Amendment Act, 2011 (s. 7).",
      layer2Judicial2024_2026:
        "Struck down by High Court Division (17 Dec 2024, WP 12431/2024) and upheld by 4-judge Appellate Division bench led by CJ Zubayer Rahman Chowdhury (9 July 2026).",
      layer3Reform2026_2027:
        "Protects democratic constitutional evolution while unconstitutional usurpation remains checked by rule of law & Art. 7 supremacy.",
    },
  },
  art_7b: {
    status: "VOID_STRUCK_DOWN",
    redPenBannerEn:
      "VOID / STRUCK DOWN (HCD 17 Dec 2024; AD 9 Jul 2026): Blanket unamendability ('eternity clause') of Parts I–III and Art. 150 struck down; Basic Structure protection reverts to judicial review.",
    redPenBannerBn:
      "বাতিল ও অসাংবিধানিক ঘোষিত (HCD ১৭ ডিসে ২০২৪; AD ৯ জুলাই ২০২৬): মৌলিক বিধানাবলি চিরতরে অসংশোধনযোগ্য করার ৭খ অনুচ্ছেদ বাতিল; মৌলিক কাঠামো তত্ত্ব বিচারিক পর্যালোচনায় ফিরেছে।",
    operativeTextEn:
      "[STRUCK DOWN AS VOID — HCD 17 Dec 2024; AD 9 July 2026]\nArticle 7B's blanket ban on amending Preamble, Part I, Part II, Part III, and Article 150 is void. Constitutional amendment limits rest on the judicial Basic Structure Doctrine (Anwar Hossain Chowdhury, 41 DLR AD 165) and restored Article 142(1A) referendums.",
    operativeTextBn:
      "[বাতিল ও অকার্যকর — HCD ১৭ ডিসে ২০২৪; AD ৯ জুলাই ২০২৬]\nপ্রস্তাবনা, ১ম–৩য় ভাগ ও ১৫০ অনুচ্ছেদ সংশোধনে নিষেধাজ্ঞা (৭খ) অসাংবিধানিক। সংশোধনের সীমা এখন 'মৌলিক কাঠামো তত্ত্ব' ও পুনরুজ্জীবিত ১৪২(১ক) গণভোট দ্বারা নির্ধারিত।",
    threeLayerWrittenBrief: {
      layer1Statutory1972:
        "1972 Constitution relied on Art. 142 & judicial Basic Structure rather than an express eternity clause; 7B was added in 2011.",
      layer2Judicial2024_2026:
        "AD (9 July 2026) upheld HCD voiding of Art. 7B for curtailing future Parliaments and judicial review.",
      layer3Reform2026_2027:
        "Directly enables lawful parliamentary consideration of the July National Charter reforms via Art. 142 + referendum.",
    },
  },
  art_44: {
    status: "VOID_STRUCK_DOWN",
    redPenBannerEn:
      "CLAUSE 44(2) VOID / HCD EXCLUSIVITY RESTORED (HCD 17 Dec 2024; AD 9 Jul 2026): Clause 44(2) letting Parliament vest writ power in other courts was struck down; writ jurisdiction rests SOLELY with the High Court Division under intact Art. 44(1) & Art. 102.",
    redPenBannerBn:
      "৪৪(২) দফা বাতিল / হাইকোর্টের একচেটিয়া রিট এখতিয়ার পুনর্বহাল (HCD ১৭ ডিসে ২০২৪; AD ৯ জুলাই ২০২৬): অন্য আদালতকে রিট ক্ষমতা দেওয়ার ৪৪(২) দফা বাতিল; কেবল হাইকোর্ট বিভাগেই রিট দায়ের করা যাবে (৪৪(১) বহাল)!",
    operativeTextEn:
      "44. (1) The right to move the High Court Division in accordance with clause (1) of article 102, for the enforcement of the rights conferred by this Part is guaranteed.\n(2) [STRUCK DOWN AS VOID — HCD 17 Dec 2024; AD 9 July 2026]: Clause (2) permitting Parliament to empower other courts with Art. 102 powers was annulled, restoring EXCLUSIVE writ jurisdiction to the High Court Division.",
    operativeTextBn:
      "৪৪। (১) এই ভাগে প্রদত্ত অধিকারসমূহ বলবৎ করিবার জন্য এই সংবিধানের ১০২ অনুচ্ছেদের (১) দফা অনুযায়ী হাইকোর্ট বিভাগের নিকট মামলা রুজু করিবার অধিকারের নিশ্চয়তা দান করা হইল।\n(২) [বাতিল — HCD ১৭ ডিসে ২০২৪; AD ৯ জুলাই ২০২৬]: অন্য কোনো আদালতকে ১০২ অনুচ্ছেদের রিট ক্ষমতা প্রদানের (২) দফা বাতিল ঘোষিত হওয়ায় রিট এখতিয়ার একচেটিয়াভাবে হাইকোর্ট বিভাগেই ন্যস্ত।",
    threeLayerWrittenBrief: {
      layer1Statutory1972:
        "1972 Art. 44 & 15th Amendment (s. 18) both printed Art. 44(2) allowing subordinate courts to be empowered locally (note printed bdlaws PDF still shows 44(2)).",
      layer2Judicial2024_2026:
        "HCD (17 Dec 2024) & AD (9 July 2026) struck down Art. 44(2), restoring exclusive constitutional writ jurisdiction solely to the High Court Division while keeping Art. 44(1) intact.",
      layer3Reform2026_2027:
        "Directly links to 50th BCS Written Q2: centralized Dhaka writ jurisdiction (Anwar Hossain Chowdhury) leaves access-to-justice bottlenecks addressed via Legal Aid Act 2000 & pre-case mediation (62.02% reduction), not Art. 44(2).",
    },
  },
  art_58a: {
    status: "RESTORED_PROSPECTIVE_DORMANT",
    redPenBannerEn:
      "REVIVED PROSPECTIVELY (20 Nov 2025 AD & July 2026 AD): Chapter IIA (Arts. 58A–58E) Non-Party Caretaker Government is legally restored, operative prospectively from dissolution of the 13th Parliament.",
    redPenBannerBn:
      "ভবিষ্যতের জন্য পুনর্বহাল (২০ নভে ২০২৫ ও জুলাই ২০২৬ AD রায়): ত্রয়োদশ সংসদ বিলুপ্তির পর থেকে চতুর্দশ সংসদ নির্বাচনের জন্য নির্দলীয় তত্ত্বাবধায়ক সরকার পুনরায় কার্যকর হবে।",
    operativeTextEn:
      "58A. [Revived Prospectively by AD 20 Nov 2025]: In Chapter IIA, references to the Prime Minister, Ministers, Ministers of State and Deputy Ministers shall apply mutatis mutandis during the period of the Non-Party Care-taker Government.",
    operativeTextBn:
      "৫৮ক। [২০ নভে ২০২৫ আপিল বিভাগের রায়ে ভবিষ্যতের জন্য পুনর্বহাল]: ২ক পরিচ্ছেদে প্রদত্ত মেয়াদে নির্দলীয় তত্ত্বাবধায়ক সরকারের ক্ষেত্রে প্রধানমন্ত্রী ও মন্ত্রীদের সংক্রান্ত বিধানাবলি প্রয়োজনীয় উপযোগীকরণসহ প্রযোজ্য হইবে।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "Inserted by 13th Amendment (1996); omitted by 15th Amendment (2011).",
      layer2Judicial2024_2026:
        "On 20 Nov 2025, 7-member AD (CJ Syed Refaat Ahmed) in Badiul Alam Mojumder v. Abdul Mannan Khan set aside the 2011 judgment and revived Ch. IIA prospectively.",
      layer3Reform2026_2027:
        "July Charter & 18th Amendment talks examine refining Art. 58C's Chief Adviser selection to avoid dragging sitting/retired SC judges into politics.",
    },
  },
  art_58b: {
    status: "RESTORED_PROSPECTIVE_DORMANT",
    redPenBannerEn:
      "REVIVED PROSPECTIVELY (20 Nov 2025 AD): Establishes Non-Party Care-taker Government upon dissolution of Parliament until a new PM enters office (dormant until end of 13th Parliament).",
    redPenBannerBn:
      "ভবিষ্যতের জন্য পুনর্বহাল (২০ নভে ২০২৫ AD): সংসদ ভাঙিয়া দেওয়ার পর হইতে নূতন প্রধানমন্ত্রী কার্যভার গ্রহণ না করা পর্যন্ত নির্দলীয় তত্ত্বাবধায়ক সরকার থাকিবে (১৪তম নির্বাচন হইতে কার্যকর)।",
    operativeTextEn:
      "58B. The Non-Party Care-taker Government (Restored by AD 20 Nov 2025):\n(1) There shall be a Non-Party Care-taker Government during the period from the date on which a Chief Adviser enters upon office after Parliament is dissolved or stands dissolved by reason of expiration of its term till the date on which a new Prime Minister enters upon his office after the constitution of Parliament.\n(2) The Non-Party Care-taker Government shall be collectively responsible to the President.\n(3) The executive power of the Republic shall be exercised by or on the authority of the Chief Adviser in accordance with this Constitution.",
    operativeTextBn:
      "৫৮খ। নির্দলীয় তত্ত্বাবধায়ক সরকার (২০ নভে ২০২৫ AD রায়ে পুনর্বহাল):\n(১) সংসদ ভাঙ্গিয়া যাওয়ার বা মেয়াদ অবসানে ভঙ্গ হইবার পর প্রধান উপদেষ্টা কার্যভার গ্রহণ করিবার তারিখ হইতে নূতন সংসদ গঠিত হইবার পর নূতন প্রধানমন্ত্রী কার্যভার গ্রহণ করিবার তারিখ পর্যন্ত একটি নির্দলীয় তত্ত্বাবধায়ক সরকার থাকিবে।\n(২) নির্দলীয় তত্ত্বাবধায়ক সরকার যৌথভাবে রাষ্ট্রপতির নিকট দায়ী থাকিবেন।\n(৩) প্রজাতন্ত্রের নির্বাহী ক্ষমতা প্রধান উপদেষ্টা কর্তৃক বা তাঁহার কর্তৃত্বে প্রযুক্ত হইবে।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "Added by 13th Amendment Act 1996 (Act I of 1996).",
      layer2Judicial2024_2026: "Revived prospectively on 20 Nov 2025 (Badiul Alam Mojumder) & 15th Amendment verdict July 2026.",
      layer3Reform2026_2027: "Operates for 14th parliamentary election cycle; 18th Amendment may update selection mechanism.",
    },
  },
  art_58c: {
    status: "RESTORED_PROSPECTIVE_DORMANT",
    redPenBannerEn:
      "REVIVED PROSPECTIVELY (20 Nov 2025 AD): Composition (Chief Adviser + <=10 Advisers), 15-day appointment window, 5-tier Chief Adviser cascade, and max age 72 / non-party criteria.",
    redPenBannerBn:
      "ভবিষ্যতের জন্য পুনর্বহাল (২০ নভে ২০২৫ AD): প্রধান উপদেষ্টা + অনধিক ১০ জন উপদেষ্টা, ১৫ দিনের মধ্যে নিয়োগ, ৫-স্তরের বাছাই ক্রম ও ৭২ বছর বয়সসীমা।",
    operativeTextEn:
      "58C. Composition & Appointment of Non-Party Care-taker Government (Restored Text):\n(1) Consists of the Chief Adviser at its head and not more than ten other Advisers, all appointed by the President.\n(2) Chief Adviser and other Advisers shall be appointed within 15 days after Parliament is dissolved.\n(3)–(5) Classic 5-tier cascade for Chief Adviser: (a) most recently retired Chief Justice -> (b) next prior retired CJ -> (c) most recently retired Appellate Division Judge -> (d) next prior retired AD Judge -> (e) citizen agreed upon by President after consulting major political parties -> (f) as last resort, President assumes Chief Adviser functions in addition to Presidency.\n(7) Advisers: qualified to be MP, non-party, written undertaking not to contest the ensuing election, and not more than 72 years of age.",
    operativeTextBn:
      "৫৮গ। নির্দলীয় তত্ত্বাবধায়ক সরকারের গঠন (পুনর্বহালকৃত পাঠ):\n(১) প্রধান উপদেষ্টা এবং অনধিক দশজন অন্যান্য উপদেষ্টাকে লইয়া গঠিত হইবে, যাঁহারা রাষ্ট্রপতি কর্তৃক নিযুক্ত হইবেন।\n(২) সংসদ ভঙ্গ হইবার পনের দিনের মধ্যে নিয়োগ সম্পন্ন হইবে।\n(৩)–(৫) প্রধান উপদেষ্টা বাছাইয়ের ৫টি ধাপ: (ক) অবসরপ্রাপ্ত সর্বশেষ প্রধান বিচারপতি -> পূর্ববর্তী অবসরপ্রাপ্ত প্রধান বিচারপতি -> আপিল বিভাগের অবসরপ্রাপ্ত জ্যেষ্ঠ বিচারক -> রাজনৈতিক দলসমূহের সহিত আলোচনাক্রমে সর্বজনগ্রাহ্য ব্যক্তি -> অন্যথায় রাষ্ট্রপতি নিজে অতিরিক্ত দায়িত্ব পালন করিবেন।\n(৭) উপদেষ্টা: সংসদ-সদস্য নির্বাচিত হইবার যোগ্য, নির্দলীয়, আসন্ন নির্বাচনে প্রার্থী না হইবার অঙ্গীকার ও বয়স অনধিক ৭২ বৎসর।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "13th Amendment (1996) Art. 58C.",
      layer2Judicial2024_2026: "Restored prospectively Nov 2025; note how 14th Amendment (2004) previously raised SC retirement age from 65 to 67, sparking the 2006 crisis.",
      layer3Reform2026_2027: "July Charter proposes cross-party parliamentary committee selection instead of retired Chief Justices to protect judicial neutrality.",
    },
  },
  art_58d: {
    status: "RESTORED_PROSPECTIVE_DORMANT",
    redPenBannerEn:
      "REVIVED PROSPECTIVELY (20 Nov 2025 AD): Caretaker Government is strictly restricted to routine day-to-day functions and makes NO policy decisions unless indispensable.",
    redPenBannerBn:
      "ভবিষ্যতের জন্য পুনর্বহাল (২০ নভে ২০২৫ AD): তত্ত্বাবধায়ক সরকার কেবল রুটিন দৈনন্দিন কার্যাবলি সম্পাদন করিবে; অপরিহার্য না হইলে কোনো নীতিগত সিদ্ধান্ত গ্রহণ করিবে না।",
    operativeTextEn:
      "58D. Functions of Non-Party Care-taker Government (Restored Text):\n(1) It shall discharge its functions as an interim government and shall carry on the routine functions of such government with the aid and assistance of persons in the services of the Republic; and, except in the case of necessity for the discharge of such routine functions, it shall not make any policy decision.\n(2) It shall give to the Election Commission all possible aid and assistance that may be required for holding the general election of members of Parliament peacefully, fairly and impartially.",
    operativeTextBn:
      "৫৮ঘ। নির্দলীয় তত্ত্বাবধায়ক সরকারের কার্যাবলি (পুনর্বহালকৃত পাঠ):\n(১) অন্তর্বর্তীকালীন সরকার হিসাবে প্রজাতন্ত্রের কর্মে নিযুক্ত ব্যক্তিদের সহায়তায় দৈনন্দিন রুটিন কার্যাবলি সম্পাদন করিবে এবং উক্ত রুটিন কার্য সম্পাদনের প্রয়োজন ব্যতীত কোন নীতিগত সিদ্ধান্ত গ্রহণ করিবে না।\n(২) শান্তিপূর্ণ, সুষ্ঠু ও নিরপেক্ষভাবে সংসদ-সদস্যদের সাধারণ নির্বাচন অনুষ্ঠানের জন্য নির্বাচন কমিশনকে সম্ভাব্য সকল সাহায্য ও সহায়তা প্রদান করিবে।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "13th Amendment (1996) Art. 58D.",
      layer2Judicial2024_2026: "Revived prospectively Nov 2025 alongside Art. 58E (inapplicability of certain parliamentary provisions).",
      layer3Reform2026_2027: "Key contrast in Viva: 1996 Caretaker (90-day routine caretaker under 58D) vs 2024–2026 Post-Uprising Interim Government (broad reform mandate).",
    },
  },
  art_58e: {
    status: "RESTORED_PROSPECTIVE_DORMANT",
    redPenBannerEn:
      "REVIVED PROSPECTIVELY (20 Nov 2025 AD): Suspends Art. 48(3) advice-binding & Cabinet parliamentary responsibility clauses during Caretaker tenure (90-day election timeline under Art. 123(3)).",
    redPenBannerBn:
      "ভবিষ্যতের জন্য পুনর্বহাল (২০ নভে ২০২৫ AD): তত্ত্বাবধায়ক আমলে ৪৮(৩) ও ৫৫–৫৭ অনুচ্ছেদের কিছু অংশ প্রযোজ্য না থাকিবার বিধান পুনরুজ্জীবিত।",
    operativeTextEn:
      "58E. Certain provisions of the Constitution to remain ineffective (Restored Text): Notwithstanding anything contained in articles 48(3), 141A(1) and 141C(1), during the period of the Non-Party Care-taker Government, provisions requiring the President to act on the advice of the Prime Minister or upon his prior counter-signature shall be ineffective.",
    operativeTextBn:
      "৫৮ঙ। সংবিধানের কতিপয় বিধান অকার্যকর থাকা (পুনর্বহালকৃত পাঠ): অনুচ্ছেদ ৪৮(৩), ১৪১ক(১) ও ১৪১গ(১) যাহা কিছুই থাকুক না কেন, নির্দলীয় তত্ত্বাবধায়ক সরকারের মেয়াদে প্রধানমন্ত্রীর পরামর্শ বা প্রতিস্বাক্ষরের বাধ্যবাধকতা কার্যকর থাকিবে না।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "13th Amendment (1996) Art. 58E.",
      layer2Judicial2024_2026: "Revived prospectively on 20 Nov 2025 (Badiul Alam Mojumder).",
      layer3Reform2026_2027: "Protects presidential/caretaker emergency & administrative independence during election window.",
    },
  },
  art_93: {
    status: "ACTIVE_INTACT",
    redPenBannerEn:
      "2026 LIVE PRECEDENT on Art. 93(2): Ordinances automatically cease to have effect after 30 days from Parliament's first sitting unless passed into an Act—illustrated in 2026 when the 2025 ACC Amendment Ordinance lapsed under Art. 93(2).",
    redPenBannerBn:
      "২০২৬ জীবন্ত নজির [৯৩(২)]: সংসদের প্রথম বৈঠকের ৩০ দিনের মধ্যে আইন হিসাবে গৃহীত না হইলে অধ্যাদেশ স্বয়ংক্রিয়ভাবে অকার্যকর হয়—২০২৬ সালে ২০২৫-এর দুদক সংশোধন অধ্যাদেশ এই ধারায় বাতিল হয়।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "President may promulgate Ordinances when Parliament stands dissolved or is not in session; expires after 30 days of first sitting (93(2)).",
      layer2Judicial2024_2026: "2026 Parliament allowed select 2025 Ordinances to lapse under Art. 93(2) and enacted/repealed others (e.g., Act No. 47 of 2026).",
      layer3Reform2026_2027: "Also restricted by Art. 93(1) proviso: cannot alter Constitution or make provisions Parliament cannot enact.",
    },
  },
  art_96: {
    status: "RESTORED_LIVE",
    redPenBannerEn:
      "SUPREME JUDICIAL COUNCIL PERMANENTLY RESTORED (20 Oct 2024 AD): Review dismissed in Asaduzzaman Siddiqui (71 DLR AD 52). SJC removes SC Judges AND constitutional officeholders (CEC, ECs, CAG, PSC, ACC, NHRC)!",
    redPenBannerBn:
      "সুপ্রিম জুডিশিয়াল কাউন্সিল স্থায়ীভাবে পুনর্বহাল (২০ অক্টো ২০২৪ AD রায়): রিভিউ খারিজ। সুপ্রিম কোর্টের বিচারপতি এবং সমমর্যাদার সাংবিধানিক পদধারীদের (সিইসি, সিএজি, পিএসসি চেয়ারম্যান/সদস্য) অপসারণে SJC প্রযোজ্য।",
    operativeTextEn:
      "96. Tenure of office of Judges (Restored Clauses 2–8 via AD Review Dismissal, 20 Oct 2024):\n(1) Subject to the other provisions of this article, a Judge shall hold office until he attains the age of sixty-seven years.\n(2) A Judge shall not be removed from office except in accordance with the following provisions of this article.\n(3) There shall be a Supreme Judicial Council (SJC) consisting of the Chief Justice of Bangladesh, and the two next senior Judges.\n(4) Functions of SJC: (a) prescribe a Code of Conduct for Judges; (b) inquire into the capacity or conduct of a Judge or any other functionary removable in like manner as a Judge.\n(5)–(6) If upon President's direction SJC reports physical/mental incapacity or gross misconduct, the President shall by order remove the Judge.\n(7) SJC regulates its own procedure with Supreme Court powers of process.\n(8) A Judge may resign by writing under his hand addressed to the President.",
    operativeTextBn:
      "৯৬। বিচারকদের পদের মেয়াদ (২০ অক্টো ২০২৪ আপিল বিভাগের রায়ে ২–৮ দফা পুনর্বহাল):\n(১) ৬৭ বৎসর বয়স পূর্ণ হওয়া পর্যন্ত কোন বিচারক স্বীয় পদে বহাল থাকিবেন।\n(২) এই অনুচ্ছেদের বিধানাবলী অনুযায়ী ব্যতীত কোন বিচারককে অপসারিত করা যাইবে না।\n(৩) বাংলাদেশের প্রধান বিচারপতি এবং অন্যান্য বিচারকের মধ্যে পরবর্তী যে দুইজন কর্মে প্রবীণতম, তাঁহাদের লইয়া 'সুপ্রিম জুডিশিয়াল কাউন্সিল' গঠিত হইবে।\n(৪) কাউন্সিলের দায়িত্ব: (ক) বিচারকদের পালনীয় আচরণবিধি নির্ধারণ; এবং (খ) কোন বিচারক বা বিচারকের ন্যায় অপসারণযোগ্য অন্য কোন পদধারীর সামর্থ্য বা আচরণ সম্পর্কে তদন্ত করা।\n(৫)–(৬) রাষ্ট্রপতির নির্দেশে তদন্ত করিয়া কাউন্সিল অসামর্থ্য বা গুরুতর অসদাচরণের রিপোর্ট দিলে রাষ্ট্রপতি আদেশ দ্বারা অপসারণ করিবেন।\n(৮) রাষ্ট্রপতির উদ্দেশ্যে স্বাক্ষরযুক্ত পত্রযোগে বিচারক পদত্যাগ করিতে পারিবেন।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "1972 had parliamentary removal (2/3); 4th Amd (1975) gave President power; 5th Amd (1979) created SJC; 16th Amd (2014) restored parliamentary removal.",
      layer2Judicial2024_2026: "AD struck down 16th Amendment in 2017/2019 (71 DLR AD 52) & permanently dismissed review on 20 Oct 2024, restoring SJC clauses (2)–(8).",
      layer3Reform2026_2027: "Settled constitutional law; SJC also governs removal of CEC/ECs (Art. 118), CAG (129), PSC (139), ACC & NHRC Commissioners.",
    },
  },
  art_116: {
    status: "SUB_JUDICE_CONTESTED",
    redPenBannerEn:
      "SUB-JUDICE / AD STAYED (9 June 2026): HCD (2 Sep 2025) restored 1972 Art. 116 & ordered Separate SC Secretariat; Parliament repealed the 2025 Ordinance (Act 47 of Apr 2026); AD stayed HCD verdict on 9 Jun 2026 pending appeal listed 12 Jan 2027!",
    redPenBannerBn:
      "বিচারাধীন ও স্থগিত (৯ জুন ২০২৬ AD স্থগিতাদেশ): HCD (২ সেপ্টে ২০২৫) ১৯৭২-এর ১১৬ ও পৃথক সচিবালয় নির্দেশ দিলেও সংসদ ২০২৬ সালের এপ্রিলে অধ্যাদেশ বাতিল করে (আইন নং ৪৭) এবং ৯ জুন ২০২৬ আপিল বিভাগ রায় স্থগিত করে ১২ জানু ২০২৭ শুনানি ধার্য করে।",
    operativeTextEn:
      "[OPERATIVE STATUS AS OF DEC 2026 — Pre-2025 Art. 116 + Law Ministry Admin Currently Active Pending 12 Jan 2027 AD Hearing]\n• 2 Sept 2025 (WP 10356/2024, Saddam Hossen v. Bangladesh): HCD restored 1972 Art. 116 (control & discipline of subordinate judicial officers solely in Supreme Court) & ordered Separate Secretariat within 3 months.\n• 30 Nov 2025: Interim Govt promulgated Supreme Court Secretariat Ordinance 2025.\n• 9–10 April 2026: 13th Parliament passed Act No. 47 of 2026 repealing the Secretariat Ordinance (while saving 25 appointed judges).\n• 9 June 2026: 4-member AD (CJ Zubayer Rahman Chowdhury) STAYED HCD verdict pending appeal listed 12 Jan 2027.",
    operativeTextBn:
      "[ডিসে ২০২৬ পর্যন্ত কার্যকর অবস্থা — ১২ জানু ২০২৭ আপিল শুনানি পর্যন্ত প্রাক-২০২৫ ১১৬ ও আইন মন্ত্রণালয়ের প্রশাসনিক নিয়ন্ত্রণ বহাল]\n• ২ সেপ্টে ২০২৫: হাইকোর্ট ১৯৭২-এর ১১৬ পুনর্বহাল ও পৃথক সচিবালয়ের নির্দেশ দেন।\n• ৩০ নভে ২০২৫: অন্তর্বর্তী সরকার সুপ্রিম কোর্ট সচিবালয় অধ্যাদেশ জারি করে।\n• ৯–১০ এপ্রিল ২০২৬: ত্রয়োদশ সংসদ ২০২৬ সালের ৪৭ নং আইন দ্বারা অধ্যাদেশটি বাতিল করে।\n• ৯ জুন ২০২৬: আপিল বিভাগ (প্রধান বিচারপতি জুবায়ের রহমান চৌধুরী) হাইকোর্টের রায় স্থগিত করেন (শুনানি: ১২ জানু ২০২৭)।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "1972 Art. 116 vested control, posting, promotion & discipline solely in the Supreme Court; 4th & 15th Amendments shifted it to President 'in consultation with SC'.",
      layer2Judicial2024_2026: "Distinguish Art. 116A (adjudicatory independence per Masdar Hossain) from Art. 116 (administrative control) — HCD 2025 restored 1972 text, but AD Stayed it 9 Jun 2026.",
      layer3Reform2026_2027: "Watch 12 January 2027 Appellate Division hearing & 18th Amendment judicial independence proposals!",
    },
  },
  art_142: {
    status: "RESTORED_LIVE",
    redPenBannerEn:
      "REFERENDUM CLAUSE 142(1A) RESTORED (HCD 17 Dec 2024; AD 9 Jul 2026): Any Bill amending the Preamble or Arts. 8, 48, 56, or 142 requires BOTH 2/3 of total MPs (234/350) AND a National Referendum!",
    redPenBannerBn:
      "১৪২(১ক) গণভোটের বিধান পুনর্বহাল (HCD ১৭ ডিসে ২০২৪; AD ৯ জুলাই ২০২৬): প্রস্তাবনা বা ৮, ৪৮, ৫৬ ও ১৪২ অনুচ্ছেদ সংশোধনে মোট সংসদ-সদস্যের ২/৩ (২৩৪/৩৫০) ভোটের পর জাতীয় গণভোট বাধ্যতামূলক!",
    operativeTextEn:
      "142. Power to amend any provision of the Constitution (with Court-Restored Clause 1A–1C):\n(1) Subject to clause (1A), Parliament may amend any provision by Act passed by votes of not less than two-thirds of the TOTAL number of members of Parliament (234 of 350).\n(1A) [Restored by AD 9 July 2026]: When a Bill seeks to amend the Preamble or any provisions of articles 8, 48, 56 or this article (142), the President shall, within seven days after presentation for assent, cause it to be referred to a REFERENDUM; and assent depends on whether the majority of total votes cast in the referendum are in favour.",
    operativeTextBn:
      "১৪২। সংবিধানের বিধান সংশোধনের ক্ষমতা [AD ৯ জুলাই ২০২৬ রায়ে ১ক–১গ দফা পুনর্বহাল]:\n(১) (১ক) দফার বিধান সাপেক্ষে সংসদের মোট সদস্য-সংখ্যার অন্যূন দুই-তৃতীয়াংশের (৩৫০-এর ২৩৪) ভোটে গৃহীত আইনের দ্বারা সংবিধানের যে কোন বিধান সংশোধন করা যাইবে।\n(১ক) [পুনর্বহাল]: প্রস্তাবনা অথবা ৮, ৪৮, ৫৬ বা ১৪২ অনুচ্ছেদ সংশোধনকারী কোন বিল রাষ্ট্রপতির সম্মতির জন্য উপস্থাপনের সাত দিনের মধ্যে রাষ্ট্রপতি উহা গণভোটে প্রেরণ করিবেন; গণভোটে প্রদত্ত মোট ভোটের সংখ্যাগরিষ্ঠতা বিলের পক্ষে হইলে রাষ্ট্রপতি সম্মতিদান করিয়াছেন বলিয়া গণ্য হইবে।",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "Referendum clause 142(1A) added in 1978/79; extended in 12th Amd (1991) to Arts. 48 & 56; abolished by 15th Amd (2011).",
      layer2Judicial2024_2026: "Restored in full by HCD (17 Dec 2024) & AD (9 July 2026) alongside voiding of Arts. 7A, 7B & 44(2).",
      layer3Reform2026_2027: "Directly governs how the expected Jan 2027 18th Constitutional Amendment Bill must be ratified if it touches Preamble/Arts. 8/48/56/142.",
    },
  },
  art_148: {
    status: "ACTIVE_INTACT",
    redPenBannerEn:
      "FEBRUARY 2026 LIVE PRECEDENT on Art. 148(2A): When the designated authority fails/is unable within 3 days of gazette, the Chief Election Commissioner administers the MP oath — executed by CEC AMM Nasir Uddin in Feb 2026!",
    redPenBannerBn:
      "ফেব্রুয়ারি ২০২৬ জীবন্ত নজির [১৪৮(২ক)]: গেজেটের ৩ দিনের মধ্যে নির্ধারিত ব্যক্তি শপথ পড়াতে না পারিলে প্রধান নির্বাচন কমিশনার (CEC) শপথ পড়ান—ফেব্রু ২০২৬-এ CEC এ এম এম নাসির উদ্দিন এভাবেই শপথ পাঠ করান!",
    threeLayerWrittenBrief: {
      layer1Statutory1972: "Art. 148 links directly to the Third Schedule Oaths Matrix; clause (2A) inserted by 15th Amendment to prevent oath deadlocks.",
      layer2Judicial2024_2026: "Used practically in Feb 2026 after the 13th General Election when previous Speaker/Deputy Speaker offices were absent.",
      layer3Reform2026_2027: "High-yield 53rd BCS Preli & Viva link between Art. 148(2A), Third Schedule, and Feb 2026 transition.",
    },
  },
};

export const JULY_CHARTER_WATCHLIST_KEYS = new Set<string>([
  "art_48", "art_55", "art_56", "art_65", "art_70", "art_95", "art_118", "art_141a",
]);

export const JULY_CHARTER_BANNER_EN =
  "2026–2027 REFORM WATCH (NOT YET ENACTED): Signed 17 Oct 2025 (84 proposals) -> 12 Feb 2026 Referendum (~68.59% Yes) -> HCD Rule Nisi (Mar 2026) & Law Minister critique (1 Dec 2026) -> Expected Jan 2027 18th Amendment Bill (100-seat Upper House, 10-yr PM cap, Art. 70 reform).";
export const JULY_CHARTER_BANNER_BN =
  "২০২৬–২০২৭ সংস্কার নজরের তালিকা (এখনও সংবিধানে গৃহীত নয়): ১৭ অক্টো ২০২৫ জুলাই জাতীয় সনদ (৮৪ প্রস্তাব) -> ১২ ফেব্রু ২০২৬ গণভোট (~৬৮.৫৯% হ্যাঁ) -> জানু ২০২৭ সম্ভাব্য ১৮তম সংশোধনী বিল (উচ্চকক্ষ, প্রধানমন্ত্রীর ১০ বছর মেয়াদ, ৭০ অনুচ্ছেদ সংস্কার)।";

export interface ScheduleSeedItem {
  articleKey: string;
  numberEn: string;
  numberBn: string;
  marginalTitleEn: string;
  marginalTitleBn: string;
  printedTextEn: string;
  printedTextBn: string;
  plainCholitoSummaryBn: string;
  plainEnglishSummary: string;
  whyClauseExistsNote: string;
  livingLawStatus: LivingLawStatus;
  redPenBannerEn?: string;
  redPenBannerBn?: string;
}

export const SCHEDULES_1_TO_7: ScheduleSeedItem[] = [
  {
    articleKey: "sched_1",
    numberEn: "1st Schedule",
    numberBn: "১ম তফসিল",
    marginalTitleEn: "First Schedule [Article 47(2)] — Laws Effective Notwithstanding Other Provisions",
    marginalTitleBn: "প্রথম তফসিল [৪৭(২) অনুচ্ছেদ] — অন্যান্য বিধান সত্ত্বেও কার্যকর আইনসমূহ",
    printedTextEn:
      "Lists protected reform & accountability laws insulated under Article 47(2) from invalidation under Part III—including State Acquisition & Tenancy enactments and the International Crimes (Tribunals) Act, 1973 (Act XIX of 1973).",
    printedTextBn:
      "৪৭(২) অনুচ্ছেদের অধীনে তৃতীয় ভাগের (মৌলিক অধিকার) সাথে অসামঞ্জস্যের কারণে বাতিল না হওয়া সুরক্ষিত আইনসমূহের তালিকা—যেমন রাষ্ট্রীয় অধিগ্রহণ ও প্রজাস্বত্ব আইন এবং আন্তর্জাতিক অপরাধ (ট্রাইব্যুনালস) আইন, ১৯৭৩।",
    plainCholitoSummaryBn:
      "সংবিধানের ৪৭(২) অনুচ্ছেদে উল্লিখিত সুরক্ষিত আইনসমূহ (বিশেষত ভূমি সংস্কার ও ১৯৭৩ সালের আন্তর্জাতিক অপরাধ ট্রাইব্যুনাল আইন) ১ম তফসিলে রক্ষিত আছে।",
    plainEnglishSummary:
      "Protects specified socio-economic reform statutes and the 1973 International Crimes (Tribunals) Act via Article 47(2).",
    whyClauseExistsNote:
      "Prevents procedural constitutional challenges from blocking land-reform legislation or war-crimes accountability.",
    livingLawStatus: "ACTIVE_INTACT",
  },
  {
    articleKey: "sched_2",
    numberEn: "2nd Schedule",
    numberBn: "২য় তফসিল",
    marginalTitleEn: "Second Schedule — [Omitted by 4th Amendment, 1975]",
    marginalTitleBn: "দ্বিতীয় তফসিল — [৪র্থ সংশোধনী, ১৯৭৫ দ্বারা বিলুপ্ত]",
    printedTextEn:
      "[OMITTED] Originally prescribed the procedure for Election of President by secret ballot under the 1972 Constitution; omitted by the Constitution (Fourth Amendment) Act, 1975 (Act II of 1975), s. 31.",
    printedTextBn:
      "[বিলুপ্ত] ১৯৭২ সালের মূল সংবিধানে রাষ্ট্রপতি নির্বাচনের গোপন ব্যালট পদ্ধতি এখানে বর্ণিত ছিল; ১৯৭৫ সালের চতুর্থ সংশোধনীর ৩১ ধারাবলে বিলুপ্ত।",
    plainCholitoSummaryBn:
      "২য় তফসিলে মূলত রাষ্ট্রপতি নির্বাচন পদ্ধতি ছিল, যা ১৯৭৫ সালের ৪র্থ সংশোধনীতে বিলুপ্ত হয় (বিসিএস প্রিলির জনপ্রিয় প্রশ্ন!)।",
    plainEnglishSummary:
      "Classic BCS Prelim trap: The 2nd Schedule (original Presidential election rules) was omitted in 1975 (4th Amendment).",
    whyClauseExistsNote:
      "4th Amendment switched Bangladesh to a presidential system with direct presidential elections, rendering the 1972 parliamentary-electoral-college procedure obsolete.",
    livingLawStatus: "HISTORICAL_OMITTED",
  },
  {
    articleKey: "sched_3",
    numberEn: "3rd Schedule",
    numberBn: "৩য় তফসিল",
    marginalTitleEn: "Third Schedule [Article 148] — Oaths and Affirmations (9 Constitutional Offices)",
    marginalTitleBn: "তৃতীয় তফসিল [১৪৮ অনুচ্ছেদ] — শপথ ও ঘোষণা (৯টি সাংবিধানিক পদ)",
    printedTextEn:
      "Prescribes exact Oaths of Office & Secrecy for 9 authorities:\n1. President -> Administered by Speaker\n2. Prime Minister & Ministers -> Administered by President\n3. Speaker & Deputy Speaker -> Administered by President\n4. Members of Parliament -> Administered by Speaker (or CEC after 3 days under Art. 148(2A) — executed Feb 2026!)\n5. Chief Justice -> Administered by President\n6. Judges of Supreme Court -> Administered by Chief Justice\n7. Chief Election Commissioner & ECs -> Administered by Chief Justice\n8. Comptroller and Auditor-General (CAG) -> Administered by Chief Justice\n9. Chairman & Members of PSC -> Administered by Chief Justice",
    printedTextBn:
      "৯টি সাংবিধানিক পদের শপথ ও গোপনীয়তার শপথের বয়ান:\n১. রাষ্ট্রপতি -> স্পিকার\n২. প্রধানমন্ত্রী ও মন্ত্রীগণ -> রাষ্ট্রপতি\n৩. স্পিকার ও ডেপুটি স্পিকার -> রাষ্ট্রপতি\n৪. সংসদ-সদস্যগণ -> স্পিকার (৩ দিনের মধ্যে না হলে ১৪৮(২ক) অনুসারে CEC — ফেব্রু ২০২৬-এ প্রয়োগ!)\n৫. প্রধান বিচারপতি -> রাষ্ট্রপতি\n৬. সুপ্রিম কোর্টের অন্যান্য বিচারপতি -> প্রধান বিচারপতি\n৭. সিইসি ও নির্বাচন কমিশনারগণ -> প্রধান বিচারপতি\n৮. মহা হিসাব-নিরীক্ষক ও নিয়ন্ত্রক (CAG) -> প্রধান বিচারপতি\n৯. পিএসসি চেয়ারম্যান ও সদস্যগণ -> প্রধান বিচারপতি",
    plainCholitoSummaryBn:
      "রাষ্ট্রপতিকে শপথ পড়ান স্পিকার; প্রধানমন্ত্রী, স্পিকার ও প্রধান বিচারপতিকে শপথ পড়ান রাষ্ট্রপতি; এবং অন্য বিচারপতি, সিইসি, সিএজি ও পিএসসিকে শপথ পড়ান প্রধান বিচারপতি।",
    plainEnglishSummary:
      "Memorize the 3-anchor rule: Speaker swears President & MPs (CEC fallback 148(2A)); President swears PM, Speaker & CJ; CJ swears Judges, CEC, CAG & PSC.",
    whyClauseExistsNote:
      "Mutual oath administration visibly reflects constitutional separation of powers and checks & balances.",
    livingLawStatus: "ACTIVE_INTACT",
    redPenBannerEn:
      "FEB 2026 LIVE EXAM LINK: CEC AMM Nasir Uddin administered 13th Parliament MP oaths under Art. 148(2A)/(3) when the Speaker/Deputy Speaker seats were vacant.",
    redPenBannerBn:
      "ফেব্রু ২০২৬ লাইভ নজির: স্পিকার ও ডেপুটি স্পিকার অনুপস্থিত থাকায় ১৪৮(২ক) ধারায় CEC এ এম এম নাসির উদ্দিন ত্রয়োদশ সংসদের সদস্যদের শপথ পড়ান।",
  },
  {
    articleKey: "sched_4",
    numberEn: "4th Schedule",
    numberBn: "৪র্থ তফসিল",
    marginalTitleEn: "Fourth Schedule [Article 150(1)] — Transitional and Temporary Provisions",
    marginalTitleBn: "চতুর্থ তফসিল [১৫০(১) অনুচ্ছেদ] — ক্রান্তিকালীন ও অস্থায়ী বিধানাবলী",
    printedTextEn:
      "Provides continuity from the 1971–1972 Constituent Assembly Order to the first Parliament, first President, existing laws, and pending court/service proceedings (paragraphs 1–18+, incl. later amendment validation clauses largely invalidated by the 5th & 7th Amendment cases).",
    printedTextBn:
      "১৯৭২ সালের ১৬ ডিসেম্বর সংবিধান প্রবর্তনের সময় গণপরিষদ হইতে প্রথম সংসদ, প্রথম রাষ্ট্রপতি ও প্রচলিত আইনের ধারাবাহিকতা রক্ষার ক্রান্তিকালীন বিধানাবলি (১৫০ অনুচ্ছেদ)।",
    plainCholitoSummaryBn:
      "সংবিধান চালু হওয়ার মুহূর্তে রাষ্ট্র যেন আইনি শূন্যতায় না পড়ে, সেজন্য প্রথম সংসদ ও চলমান আইনের ধারাবাহিকতা ৪র্থ তফসিলে রাখা হয়েছে।",
    plainEnglishSummary:
      "Ensures legal continuity across the 1972 transition from Constituent Assembly to elected Parliament; later martial-law validation insertions were voided by 5th/7th Amendment verdicts.",
    whyClauseExistsNote:
      "Every new constitution needs a bridge clause so courts, contracts, and civil services keep functioning on Day 1.",
    livingLawStatus: "ACTIVE_INTACT",
  },
  {
    articleKey: "sched_5",
    numberEn: "5th Schedule",
    numberBn: "পঞ্চম তফসিল",
    marginalTitleEn: "Fifth Schedule [Article 150(2)] — Historic Speech of 7th March, 1971",
    marginalTitleBn: "পঞ্চম তফসিল [১৫০(২) অনুচ্ছেদ] — ৭ই মার্চ, ১৯৭১-এর ঐতিহাসিক ভাষণ",
    printedTextEn:
      "Inserted by the Fifteenth Amendment Act, 2011 (s. 55): Incorporates the verbatim text of the historic 7th March 1971 Racecourse Maidan speech ('The struggle this time is a struggle for our emancipation, the struggle this time is a struggle for independence'). UNESCO Memory of the World Register (30 Oct 2017).",
    printedTextBn:
      "পঞ্চদশ সংশোধনী (২০১১)-এর ৫৫ ধারাবলে সংযোজিত: ৭ই মার্চ ১৯৭১ রেসকোর্স ময়দানে প্রদত্ত ঐতিহাসিক ভাষণ ('এবারের সংগ্রাম আমাদের মুক্তির সংগ্রাম, এবারের সংগ্রাম স্বাধীনতার সংগ্রাম')।",
    plainCholitoSummaryBn:
      "পঞ্চম তফসিলে ৭ই মার্চ ১৯৭১-এর ঐতিহাসিক ভাষণ স্থান পেয়েছে (১৫০(২) অনুচ্ছেদ অনুসারে পঞ্চদশ সংশোধনীতে যুক্ত)।",
    plainEnglishSummary:
      "Houses the historic 7 March 1971 speech under Art. 150(2). Note: July 2026 AD left non-7A/7B/58B-E/142 15th Amendment clauses to Parliament.",
    whyClauseExistsNote:
      "Anchored the moral & political mobilization leading to the Liberation War.",
    livingLawStatus: "ACTIVE_INTACT",
  },
  {
    articleKey: "sched_6",
    numberEn: "6th Schedule",
    numberBn: "ষষ্ঠ তফসিল",
    marginalTitleEn: "Sixth Schedule [Article 150(2)] — Declaration of Independence (26th March, 1971)",
    marginalTitleBn: "ষষ্ঠ তফসিল [১৫০(২) অনুচ্ছেদ] — স্বাধীনতার ঘোষণা (২৬শে মার্চ, ১৯৭১)",
    printedTextEn:
      "Inserted by the Fifteenth Amendment Act, 2011 (s. 55): Records the Declaration of Independence transmitted after midnight of 25 March / early hours of 26 March 1971 ('Today Bangladesh is a sovereign and independent country...').",
    printedTextBn:
      "পঞ্চদশ সংশোধনী (২০১১)-এর ৫৫ ধারাবলে সংযোজিত: ২৫শে মার্চ মধ্যরাতের পর / ২৬শে মার্চ প্রথম প্রহরে প্রচারিত স্বাধীনতার ঘোষণা ('ইহাই হয়তো আমার শেষ বার্তা, আজ হইতে বাংলাদেশ স্বাধীন...')।",
    plainCholitoSummaryBn:
      "ষষ্ঠ তফসিলে ২৬শে মার্চ ১৯৭১-এর স্বাধীনতার ঘোষণা সংরক্ষিত আছে।",
    plainEnglishSummary:
      "Records the 26 March 1971 Declaration of Independence under Article 150(2).",
    whyClauseExistsNote:
      "Provides the textual declaration referenced in the Preamble ('having proclaimed our independence on the 26th day of March, 1971').",
    livingLawStatus: "ACTIVE_INTACT",
  },
  {
    articleKey: "sched_7",
    numberEn: "7th Schedule",
    numberBn: "সপ্তম তফসিল",
    marginalTitleEn: "Seventh Schedule [Article 150(2)] — Proclamation of Independence (10th April, 1971)",
    marginalTitleBn: "সপ্তম তফসিল [১৫০(২) অনুচ্ছেদ] — স্বাধীনতার ঘোষণাপত্র (১০ই এপ্রিল, ১৯৭১)",
    printedTextEn:
      "Inserted by the Fifteenth Amendment Act, 2011 (s. 55): Full text of the Proclamation of Independence issued at Mujibnagar on 10 April 1971 (deemed to have come into effect from 26 March 1971), pledging equality, human dignity, and social justice (সাম্য, মানবিক মর্যাদা ও সামাজিক সুবিচার) — Bangladesh's first interim constitution!",
    printedTextBn:
      "পঞ্চদশ সংশোধনী (২০১১)-এর ৫৫ ধারাবলে সংযোজিত: ১০ই এপ্রিল ১৯৭১ মুজিবনগর থেকে জারিকৃত স্বাধীনতার ঘোষণাপত্র (যা ২৬শে মার্চ ১৯৭১ হতে কার্যকর বলে গণ্য)—বাংলাদেশের প্রথম অন্তর্বর্তীকালীন সংবিধান ('সাম্য, মানবিক মর্যাদা ও সামাজিক সুবিচার')।",
    plainCholitoSummaryBn:
      "সপ্তম তফসিলে ১০ই এপ্রিল ১৯৭১-এর মুজিবনগর 'স্বাধীনতার ঘোষণাপত্র' রয়েছে—যা বাংলাদেশের প্রথম অন্তর্বর্তীকালীন সংবিধান ও এর মূল ত্রয়ী নীতি 'সাম্য, মানবিক মর্যাদা ও সামাজিক সুবিচার'।",
    plainEnglishSummary:
      "Houses the 10 April 1971 Proclamation of Independence (effective retroactively from 26 March 1971), enshrining Equality, Human Dignity & Social Justice.",
    whyClauseExistsNote:
      "Frequently tested in Preli & Written: Bangladesh's 1st interim constitutional instrument (10 Apr 1971, oath taken 17 Apr 1971 at Baidyanathtala/Mujibnagar).",
    livingLawStatus: "ACTIVE_INTACT",
  },
];

// Curated concise beginner summaries for high-frequency articles (others get structured auto-synthesis from marginal title + Part)
export const CURATED_PLAIN_SUMMARIES: Record<
  string,
  { bn: string; en: string; why: string }
> = {
  preamble: {
    bn: "সংবিধানের আত্মা: ১৯৭১-এর ২৬ মার্চ স্বাধীনতা ও ৪ নভেম্বর ১৯৭২ গণপরিষদে গৃহীত হওয়ার অঙ্গীকার, ৪ মূলনীতি (জাতীয়তাবাদ, সমাজতন্ত্র, গণতন্ত্র, ধর্মনিরপেক্ষতা) ও নাগরিক অধিকার প্রতিষ্ঠার ঘোষণা।",
    en: "The soul of the Constitution: records 26 March 1971 independence, 4 Nov 1972 Constituent Assembly adoption, and 4 core principles (Nationalism, Socialism, Democracy, Secularism).",
    why: "Anwar Hossain Chowdhury (1989) held the Preamble is part of the unbreakable Basic Structure—it guides interpretation whenever statutory text is ambiguous.",
  },
  art_1: {
    bn: "বাংলাদেশ একটি একক (unitary), স্বাধীন ও সার্বভৌম প্রজাতন্ত্র—এর সাংবিধানিক নাম 'গণপ্রজাতন্ত্রী বাংলাদেশ'।",
    en: "Bangladesh is a unitary, independent, sovereign Republic known as the People's Republic of Bangladesh.",
    why: "Establishes a unitary state (no federal provinces) so national sovereignty and Parliament's legislative authority are indivisible.",
  },
  art_2: {
    bn: "প্রজাতন্ত্রের রাষ্ট্রীয় সীমানায় ১৯৭১-এর ২৬ মার্চের পূর্ব পাকিস্তান এবং আইনের মাধ্যমে অন্তর্ভুক্ত অন্যান্য অঞ্চল (যেমন ২০১৫-এর ছিটমহল বিনিময়) থাকবে।",
    en: "Defines the territory of Bangladesh as territories of 26 March 1971 plus territories subsequently included by law (e.g., 2015 LBA enclaves).",
    why: "3rd Amendment (1974) & 2015 Land Boundary implementation depend on Art. 2's 'territories included by law' clause.",
  },
  art_2a: {
    bn: "প্রজাতন্ত্রের রাষ্ট্রধর্ম ইসলাম, তবে হিন্দু, বৌদ্ধ, খ্রিস্টানসহ অন্যান্য সকল ধর্ম পালনে সমান মর্যাদা ও সমান অধিকার নিশ্চিত করতে হবে।",
    en: "State religion is Islam, but the State must ensure equal status and equal right in the practice of Hindu, Buddhist, Christian and other religions.",
    why: "Introduced by 8th Amendment (1988) and expanded with 'equal status & equal right' for all faiths by the 15th Amendment (2011).",
  },
  art_3: {
    bn: "প্রজাতন্ত্রের একমাত্র রাষ্ট্রভাষা বাংলা (১৯৫২ সালের ভাষা আন্দোলনের সাংবিধানিক স্বীকৃতি)।",
    en: "The state language of the Republic is Bangla.",
    why: "Direct constitutional fruit of the 1952 Language Movement, reinforced by Art. 153(3).",
  },
  art_4: {
    bn: "জাতীয় সংগীত ('আমার সোনার বাংলা' প্রথম ১০ চরণ), জাতীয় পতাকা (সবুজের মাঝে লাল বৃত্ত) এবং জাতীয় প্রতীক (ভাসমান শাপলা) নির্ধারণ করে।",
    en: "Fixes the National Anthem (first 10 lines of Amar Sonar Bangla), National Flag (red disc on bottle green), and National Emblem (water lily/shapla).",
    why: "Protects core symbols of state identity in Part I.",
  },
  art_4a: {
    bn: "জাতির পিতার প্রতিকৃতি প্রদর্শন সংক্রান্ত ১৫তম সংশোধনীর বিধান (৫০তম ও ৫৩তম বিসিএসে সংস্কার-পরবর্তী প্রেক্ষাপটে সাংবিধানিক ইতিহাস অংশ হিসেবে পঠিত)।",
    en: "Added by 15th Amendment (2011) on preservation/display of Father of the Nation's portrait; subject to legislative review post-2024.",
    why: "Important amendment-tracking anchor under Part I.",
  },
  art_6: {
    bn: "নাগরিকত্ব আইন দ্বারা নির্ধারিত হবে; বাংলাদেশের জনগণ জাতি হিসাবে বাঙালী এবং নাগরিকগণ বাংলাদেশী বলিয়া পরিচিত হবেন।",
    en: "Citizenship is regulated by law; people are 'Bangalee' as a nation and citizens are known as 'Bangladeshis'.",
    why: "Balances cultural/linguistic identity with inclusive civic nationality (further supplemented by Art. 23A on ethnic minorities).",
  },
  art_7: {
    bn: "সবচেয়ে গুরুত্বপূর্ণ ভিত্তি: প্রজাতন্ত্রের সকল ক্ষমতার মালিক জনগণ (৭(১)) এবং এই সংবিধান প্রজাতন্ত্রের সর্বোচ্চ আইন—কোনো আইন সংবিধানের সাথে অসমঞ্জস হলে যতখানি অসমঞ্জস, ততখানি বাতিল (৭(২))।",
    en: "Cornerstone clause: All powers belong to the people (7(1)), and the Constitution is the supreme law—any inconsistent law is void to that extent (7(2)).",
    why: "Unlike British parliamentary supremacy, Bangladesh practices Constitutional Supremacy empowering courts to strike down ultra vires Acts of Parliament.",
  },
  art_8: {
    bn: "রাষ্ট্র পরিচালনার মূলনীতি: জাতীয়তাবাদ, সমাজতন্ত্র, গণতন্ত্র ও ধর্মনিরপেক্ষতা (৮(১)), তবে এই ২য় ভাগের নীতিসমূহ আদালতের মাধ্যমে বলবৎযোগ্য নয় (৮(২))।",
    en: "Four Fundamental Principles (Nationalism, Socialism, Democracy, Secularism) guide lawmaking (8(1)), but Part II is NOT judicially enforceable (8(2)).",
    why: "Explains why socio-economic rights (food, shelter, jobs) are aspirational goals under Part II rather than immediately actionable writs under Part III (Kudrat-E-Elahi Panir).",
  },
  art_11: {
    bn: "প্রজাতন্ত্র হইবে একটি গণতন্ত্র, যেখানে মৌলিক মানবাধিকার ও প্রশাসনের সকল পর্যায়ে নির্বাচিত প্রতিনিধিদের মাধ্যমে জনগণের কার্যকর অংশগ্রহণ নিশ্চিত হইবে।",
    en: "Republic shall be a democracy guaranteeing human rights and effective citizen participation through elected representatives at all administrative levels.",
    why: "Connects democracy directly with elected local government (Arts. 59–60).",
  },
  art_15: {
    bn: "অন্ন, বস্ত্র, আশ্রয়, শিক্ষা ও চিকিৎসাসহ জীবনধারণের মৌলিক উপকরণ, কর্মের অধিকার, যুক্তিসঙ্গত বিশ্রাম ও সামাজিক নিরাপত্তার দায়িত্ব রাষ্ট্রের মূলনীতি।",
    en: "State policy duty to secure basic necessities (food, clothing, shelter, education, medical care), work, leisure, and social security.",
    why: "Read harmoniously into Art. 32 Right to Life in ASK v. Bangladesh (19 BLD 488).",
  },
  art_17: {
    bn: "একই পদ্ধতির গণমুখী ও সার্বজনীন শিক্ষা ব্যবস্থা প্রতিষ্ঠা এবং আইনের দ্বারা নির্ধারিত স্তর পর্যন্ত সকল বালক-বালিকাকে অবৈতনিক ও বাধ্যতামূলক শিক্ষা দান।",
    en: "Uniform, mass-oriented, universal education and free, compulsory education up to a stage determined by law.",
    why: "Backbone for Primary Education (Compulsory) Act 1990 & SDG-4 Written essays.",
  },
  art_18a: {
    bn: "বর্তমান ও ভবিষ্যৎ নাগরিকদের জন্য রাষ্ট্র পরিবেশ সংরক্ষণ ও উন্নয়ন করিবেন এবং প্রাকৃতিক সম্পদ, জীববৈচিত্র্য, জলাভূমি ও বন্যপ্রাণীর নিরাপত্তা বিধান করিবেন।",
    en: "State shall endeavour to protect and improve the environment and preserve natural resources, biodiversity, wetlands, forests and wildlife (15th Amd).",
    why: "Frequent 50th BCS Written/Viva bridge with Farooque Industrial Pollution (55 DLR HCD 69) & Climate essays.",
  },
  art_21: {
    bn: "সংবিধান ও আইন মানা প্রত্যেক নাগরিকের কর্তব্য (২১(১)) এবং জনগণের সেবা করিবার চেষ্টা করা প্রজাতন্ত্রের কর্মে নিযুক্ত প্রত্যেক ব্যক্তির কর্তব্য (২১(২))।",
    en: "Every citizen's duty to observe the Constitution and laws (21(1)); every public servant's duty at all times to strive to serve the people (21(2)).",
    why: "Tested directly in 50th BCS Written Q5 on civil servants vs political leadership & administrative neutrality!",
  },
  art_22: {
    bn: "রাষ্ট্রের নির্বাহী অঙ্গসমূহ হইতে বিচার বিভাগের পৃথকীকরণ রাষ্ট্র নিশ্চিত করিবেন (Masdar Hossain মামলার ভিত্তি ও Art. 116 বিতর্কের মূল)।",
    en: "The State shall ensure the separation of the judiciary from the executive organs of the State.",
    why: "Foundation of the 1999 Masdar Hossain judgment (implemented Nov 2007) separating magistracy from executive.",
  },
  art_25: {
    bn: "বাংলাদেশের পররাষ্ট্রনীতির ভিত্তি: জাতীয় সার্বভৌমত্ব ও সমতার প্রতি শ্রদ্ধা, অভ্যন্তরীণ বিষয়ে হস্তক্ষেপ না করা, আন্তর্জাতিক বিরোধের শান্তিপূর্ণ সমাধান, ও নিপীড়িত জনগণের ন্যায়সঙ্গত সংগ্রামে সমর্থন।",
    en: "Foreign policy pillars: sovereign equality, non-interference in internal affairs, peaceful settlement of disputes, UN Charter respect, and supporting oppressed peoples.",
    why: "Mandatory Blue-Ink citation in Foreign Cadre Viva & International Affairs Written papers!",
  },
  art_26: {
    bn: "মৌলিক অধিকারের (৩য় ভাগ) সাথে অসমঞ্জস কোনো প্রচলিত বা ভবিষ্যৎ আইন যতখানি অসমঞ্জস, ততখানি বাতিল—এবং রাষ্ট্র মৌলিক অধিকারের পরিপন্থী কোনো আইন প্রণয়ন করিতে পারিবে না।",
    en: "Existing or future laws inconsistent with Part III Fundamental Rights are void to the extent of inconsistency (note Art. 26(3): constitutional amendments under Art. 142 are excluded from 'law' here).",
    why: "Statutory shield enabling Judicial Review of legislation alongside Art. 7(2) and Art. 102(1).",
  },
  art_27: {
    bn: "সকল নাগরিক আইনের দৃষ্টিতে সমান এবং আইনের সমান আশ্রয় লাভের অধিকারী।",
    en: "All citizens are equal before law and are entitled to equal protection of law.",
    why: "Allows 'reasonable classification' (Sheikh Abdus Sabur, 41 DLR AD 30) while barring arbitrary state action.",
  },
  art_28: {
    bn: "কেবল ধর্ম, গোষ্ঠী, বর্ণ, নারীপুরুষভেদ বা জন্মস্থানের কারণে রাষ্ট্র কোনো নাগরিকের প্রতি বৈষম্য প্রদর্শন করিবেন না (২৮(৪): নারী, শিশু ও অনগ্রসর নাগরিকদের জন্য বিশেষ বিধান করা যাবে)।",
    en: "No discrimination only on religion, race, caste, sex or place of birth (28(4) permits affirmative action for women, children, or backward sections).",
    why: "Check Art. 153(3) trap: Bangla uses binary 'নারী-পুরুষভেদ' vs English 'sex'; 28(4) justifies affirmative quotas/protections.",
  },
  art_29: {
    bn: "প্রজাতন্ত্রের কর্মে নিয়োগ বা পদ-লাভের ক্ষেত্রে সকল নাগরিকের জন্য সুযোগের সমতা থাকিবে (২৯(৩): অনগ্রসর অংশের জন্য বিশেষ বিধান সম্ভব)।",
    en: "Equality of opportunity in public employment (29(3) permits special representation provisions for backward sections & reserved posts).",
    why: "Core constitutional test for BCS recruitment & quota jurisprudence.",
  },
  art_31: {
    bn: "আইনের আশ্রয় লাভের অধিকার প্রত্যেক নাগরিক এবং বাংলাদেশে অবস্থানরত প্রত্যেক ব্যক্তির অবিচ্ছেদ্য অধিকার (জীবন, স্বাধীনতা, দেহ, সুনাম বা সম্পত্তির হানি কেবল আইনানুযায়ী)।",
    en: "Right to protection of law belongs to every citizen AND every person for the time being in Bangladesh — no detriment to life, liberty, body, reputation or property save in accordance with law.",
    why: "Notice Art. 31 & 32 protect ANY PERSON in Bangladesh (not only citizens!).",
  },
  art_32: {
    bn: "আইনানুযায়ী ব্যতীত জীবন ও ব্যক্তি-স্বাধীনতা হইতে কোনো ব্যক্তিকে বঞ্চিত করা যাইবে না (আদালতের ব্যাখ্যায় পরিবেশ, নিরাপদ পানি ও মর্যাদাপূর্ণ জীবন অন্তর্ভুক্ত)।",
    en: "No person shall be deprived of life or personal liberty save in accordance with law (expanded to clean environment, safe water & dignified livelihood).",
    why: "Broadest living bridge between Part II socioeconomic goals & Part III enforceable rights (Farooque, ASK, Rabia Bhuiyan, Shukur Ali).",
  },
  art_33: {
    bn: "গ্রেপ্তার ও আটক সম্পর্কে রক্ষাকবচ: কারণ না জানাইয়া আটক রাখা যাইবে না, আইনজীবীর পরামর্শের অধিকার, ২৪ ঘণ্টার মধ্যে ম্যাজিস্ট্রেটের নিকট হাজির (৩৩(২)); তবে নিবর্তনমূলক আটকে ৬ মাসের বেশি রাখতে ৩ সদস্যের উপদেষ্টা-পর্ষদের অনুমোদন লাগিবে (৩৩(৪))।",
    en: "Safeguards on arrest & detention: grounds + counsel + magistrate within 24 hours (33(2)); preventive detention > 6 months requires 3-member Advisory Board (33(4)).",
    why: "Perennial Preli numerical trap: 24 hours (ordinary arrest) vs 6 months + 3-member Advisory Board (preventive detention, 2nd Amendment 1973).",
  },
  art_35: {
    bn: "বিচার ও দণ্ড সম্পর্কে রক্ষণ: (১) ভূতাপেক্ষ দণ্ড নিষিদ্ধ, (২) এক অপরাধে একাধিকবার বিচার নয় (Double Jeopardy), (৩) দ্রুত ও প্রকাশ্য বিচার, (৪) নিজের বিরুদ্ধে সাক্ষ্য দিতে বাধ্য করা যাবে না, (৫) অমানুষিক নির্যাতন নিষিদ্ধ।",
    en: "Protections in trial/punishment: no ex post facto criminal law (1), no double jeopardy (2), speedy public trial (3), no self-incrimination (4), no torture/cruel punishment (5).",
    why: "Shukur Ali (2015) applied Art. 35(5) + 32 to void mandatory death penalty.",
  },
  art_36: {
    bn: "জনস্বার্থে আইনের দ্বারা আরোপিত যুক্তিসঙ্গত বাধানিষেধ সাপেক্ষে চলাফেরার স্বাধীনতা, দেশে পুনঃপ্রবেশ ও বিদেশে গমনের অধিকার।",
    en: "Freedom of movement throughout Bangladesh, residence, and right to leave/re-enter subject to reasonable statutory restrictions in public interest.",
    why: "First of the 4 'reasonable restriction' Articles (36–39) tested heavily in 50th BCS Q2.",
  },
  art_37: {
    bn: "শান্তিপূর্ণভাবে ও নিরস্ত্র অবস্থায় সমবেত হইবার এবং জনসভা ও শোভাযাত্রায় যোগদান করিবার অধিকার (যুক্তিসঙ্গত বাধানিষেধ সাপেক্ষে)।",
    en: "Freedom of peaceful, unarmed assembly and participation in public meetings and processions (subject to reasonable restrictions).",
    why: "Directly tested as a 5-mark Short Note in 50th BCS Written Q10!",
  },
  art_38: {
    bn: "সংগঠন বা সংঘ গঠনের স্বাধীনতা—তবে ধর্মীয় সাম্প্রদায়িকতা, রাষ্ট্রীয় নিরাপত্তা বা গণতান্ত্রিক সংবিধানবিরোধী সংঘ নিষিদ্ধ।",
    en: "Freedom of association/unions, subject to reasonable restrictions against communal hatred, sabotage, or undermining democratic order.",
    why: "Governs political parties, trade unions, and professional associations.",
  },
  art_39: {
    bn: "চিন্তা ও বিবেকের স্বাধীনতা নিঃশর্তভাবে স্বীকৃত (৩৯(১)); এবং বাক্ ও ভাবপ্রকাশের স্বাধীনতা ও সংবাদপত্রের স্বাধীনতা যুক্তিসঙ্গত বাধানিষেধ সাপেক্ষে নিশ্চিত (৩৯(২))।",
    en: "Unconditional freedom of thought and conscience (39(1)); freedom of speech, expression & press subject to reasonable restrictions (39(2)).",
    why: "RTI Act 2009 & press freedom essays anchor directly on Art. 39(1)-(2) (50th BCS Q10).",
  },
  art_48: {
    bn: "রাষ্ট্রপতি রাষ্ট্রপ্রধান ও অন্য সকলের ঊর্ধ্বে স্থান লাভ করিবেন; সংসদ-সদস্যদের ভোটে ৫ বছরের জন্য নির্বাচিত; প্রধানমন্ত্রী ও প্রধান বিচারপতি নিয়োগ ছাড়া সকল কাজে প্রধানমন্ত্রীর পরামর্শ অনুযায়ী কাজ করিবেন (৪৮(৩))।",
    en: "President is Head of State taking precedence over all; elected by MPs for 5 years; acts in accordance with PM's advice EXCEPT appointing PM (56(3)) and Chief Justice (95(1)).",
    why: "48(3)'s exact two-exception rule is one of the highest-frequency Preli & Viva traps.",
  },
  art_49: {
    bn: "রাষ্ট্রপতির ক্ষমা প্রদর্শনের অধিকার: যে কোন দণ্ড মার্জনা, বিলম্বিত, বিরাম, বা হ্রাস করিতে পারিবেন।",
    en: "Prerogative of mercy: President may grant pardons, reprieves, respites, or remit/suspend/commute any sentence.",
    why: "Frequently contrasted with PM advice under Art. 48(3).",
  },
  art_50: {
    bn: "রাষ্ট্রপতির পদের মেয়াদ ৫ বৎসর; কোনো ব্যক্তি একাদিক্রমে হোক বা না হোক, দুই মেয়াদের অধিক রাষ্ট্রপতি পদে অধিষ্ঠিত থাকিতে পারিবেন না।",
    en: "President's term is 5 years; no person shall hold office as President for more than two terms, whether or not the terms are consecutive.",
    why: "Strict 2-term lifetime ceiling ('whether consecutive or not') — tested often!",
  },
  art_52: {
    bn: "সংবিধান লঙ্ঘন বা গুরুতর অসদাচরণের অভিযোগে রাষ্ট্রপতিকে অভিশংসন (Impeachment): মোট সংসদের সংখ্যাগরিষ্ঠের স্বাক্ষরিত নোটিশ, ১৪ দিন পর আলোচনা ও অনধিক ৩০ দিনে, এবং মোট সদস্যের ২/৩ ভোটে অপসারণ।",
    en: "Impeachment of President (Art. 52): notice signed by majority of total MPs, debated 14–30 days later, passed by >= 2/3 of total MPs.",
    why: "Classic Minimal-Pair Trap vs Art. 53 (Incapacity removal via Medical Board) and Art. 96 (SJC for Judges).",
  },
  art_53: {
    bn: "শারীরিক বা মানসিক অসামর্থ্যের কারণে রাষ্ট্রপতিকে অপসারণ: সংখ্যাগরিষ্ঠের নোটিশ -> মেডিকেল পর্ষদ কর্তৃক পরীক্ষা -> মোট সদস্যের ২/৩ ভোটে অপসারণ।",
    en: "Removal of President on physical/mental incapacity (Art. 53): majority notice -> Medical Board examination -> >= 2/3 of total MPs vote.",
    why: "Notice: Art. 52 = Impeachment (misconduct); Art. 53 = Removal (incapacity + Medical Board).",
  },
  art_55: {
    bn: "প্রধানমন্ত্রীর নেতৃত্বে মন্ত্রিসভা থাকবে, নির্বাহী ক্ষমতা প্রধানমন্ত্রীর কর্তৃত্বে প্রযুক্ত হবে এবং মন্ত্রিসভা যৌথভাবে সংসদের নিকট দায়ী থাকবে (৫৫(৩))।",
    en: "Cabinet headed by PM exercises executive power under Constitution and is collectively responsible to Parliament (55(3)).",
    why: "Core Westminister parliamentary accountability mechanism; compare with Art. 58B(2) Caretaker responsibility to President.",
  },
  art_56: {
    bn: "সংসদের সংখ্যাগরিষ্ঠ সদস্যের আস্থাভাজন সংসদ-সদস্যকে রাষ্ট্রপতি প্রধানমন্ত্রী নিয়োগ করিবেন; মন্ত্রিসভার অন্যূন ৯/১০ অংশ সংসদ-সদস্য এবং অনধিক ১/১০ অংশ (১০% টেকনোক্র্যাট) বাইরে থেকে নিয়োগ করা যাবে।",
    en: "President appoints MP commanding majority support as PM; at least 9/10 of Cabinet must be MPs (max 1/10 technocrat non-MPs qualified to be MPs).",
    why: "Protected by restored Art. 142(1A) Referendum clause! Technocrat cap = 1/10 (10%).",
  },
  art_59: {
    bn: "প্রজাতন্ত্রের প্রত্যেক প্রশাসনিক একাংশে আইনানুযায়ী নির্বাচিত ব্যক্তিদের সমন্বয়ে গঠিত প্রতিষ্ঠানসমূহের উপর স্থানীয় শাসনের ভার প্রদান করা হইবে।",
    en: "Local government in every administrative unit shall be entrusted to bodies composed of persons elected in accordance with law.",
    why: "Tested in 43rd & 50th BCS Written (Q10 Short Note) alongside Art. 60 taxing/budget powers & Kudrat-E-Elahi Panir.",
  },
  art_64: {
    bn: "প্রজাতন্ত্রের অ্যাটর্নি-জেনারেল রাষ্ট্রপতি কর্তৃক সুপ্রিম কোর্টের বিচারক হওয়ার যোগ্য ব্যক্তিদের মধ্য থেকে নিযুক্ত হবেন, রাষ্ট্রপতির সন্তোষ অনুযায়ী পদে বহাল থাকবেন ও সংসদে বক্তব্য রাখতে পারবেন (ভোট ছাড়া)।",
    en: "Attorney-General appointed by President (qualified as SC Judge), holds office during President's pleasure, has right of audience in all courts (and Parliament without vote under Art. 73A via Ministers, while AG is legal adviser).",
    why: "Key distinction: AG holds office at President's pleasure (no SJC protection unlike CAG/CEC/PSC).",
  },
  art_65: {
    bn: "বাংলাদেশের 'জাতীয় সংসদ' (এককক্ষ বিশিষ্ট): ৩০০ সাধারণ আসন (একক আঞ্চলিক নির্বাচনী এলাকা হতে প্রত্যক্ষ ভোটে) + ৫০টি সংরক্ষিত মহিলা আসন (আনুপাতিক প্রতিনিধিত্ব)।",
    en: "Establishes Parliament ('House of the Nation'): 300 directly elected general seats + 50 reserved women's seats elected by MPs (proportional representation).",
    why: "Total = 350 MPs (so 2/3 of total MPs under Art. 142 = 234!). Watch 2027 July Charter upper-house proposals.",
  },
  art_66: {
    bn: "সংসদ-সদস্য হওয়ার যোগ্যতা (অন্যূন ২৫ বছর বয়স) ও অযোগ্যতা (অপ্রকৃতিস্থ, দেউলিয়া, দ্বৈত/বিদেশি নাগরিকত্ব, নৈতিক স্খলনজনিত অপরাধে >=২ বছর দণ্ডে মুক্তিলাভের পর ৫ বছর অতিবাহিত না হওয়া)।",
    en: "MP Qualifications (age >= 25) & Disqualifications (unsound mind, undischarged bankrupt, foreign citizenship, >=2-yr conviction for moral turpitude until 5 yrs post-release).",
    why: "Classic numerical traps: age 25, >=2 years jail, 5 years post-release bar; dual citizens who relinquish citizenship may contest.",
  },
  art_70: {
    bn: "দলত্যাগের কারণে আসন শূন্য হওয়া: কোনো রাজনৈতিক দলের মনোনয়নে নির্বাচিত সংসদ-সদস্য যদি (ক) দল থেকে পদত্যাগ করেন বা (খ) সংসদে দলের বিপক্ষে ভোট দেন, তবে তাঁর আসন শূন্য হইবে।",
    en: "Vacation of seat on resignation or voting against party: an MP elected on a party ticket vacates their seat if they resign from or vote in Parliament against that party.",
    why: "Most debated Article in BCS Written essays — balances coalition stability against MPs' legislative conscience & July Charter reform proposals.",
  },
  art_72: {
    bn: "সংসদের অধিবেশন: এক অধিবেশনের সমাপ্তি ও পরবর্তী অধিবেশনের প্রথম বৈঠকের মধ্যে ৬০ দিনের অতিরিক্ত বিরতি থাকিবে না; কোরাম ৬০ জন (৭৫(২)); সংসদের মেয়াদ ৫ বছর।",
    en: "Sessions of Parliament: max 60 days gap between two sessions; 5-year term from first sitting; Quorum = 60 members (Art. 75(2)).",
    why: "Numbers trap: 60 days gap between sessions (72(1) proviso) AND 60 MPs quorum (75(2)); 30 days max first sitting after election results.",
  },
  art_77: {
    bn: "সংসদ আইনের দ্বারা 'ন্যায়পাল' (Ombudsman) পদ প্রতিষ্ঠার বিধান করিতে পারিবেন—যিনি মন্ত্রণালয়, সরকারি কর্মচারী বা সংবিধিবদ্ধ কর্তৃপক্ষের বিরুদ্ধে তদন্ত করিতে পারিবেন।",
    en: "Parliament may by law establish the office of an Ombudsman to investigate ministries, public officers, and statutory public authorities.",
    why: "1980 Ombudsman Act was passed but never practically operationalized — a prime BCS Written & Viva accountability topic!",
  },
  art_81: {
    bn: "অর্থবিলের সংজ্ঞা ও স্পিকারের চূড়ান্ত সার্টিফিকেট (৮১(৩)): কেবল কর আরোপ, সংযুক্ত তহবিল বা সরকারি হিসাব সংক্রান্ত বিলই অর্থবিল; রাষ্ট্রপতির সুপারিশ ছাড়া উত্থাপন করা যায় না (৮২)।",
    en: "Definition of Money Bill: Speaker's certificate (Art. 81(3)) is conclusive and cannot be questioned in any court; requires President's prior recommendation (Art. 82).",
    why: "Check Art. 80(5): President CANNOT return a Money Bill to Parliament for reconsideration!",
  },
  art_84: {
    bn: "সরকারের সকল রাজস্ব ও ঋণ 'সংযুক্ত তহবিলে' (Consolidated Fund, ৮৪(১)) এবং অন্যান্য সকল সরকারি অর্থ 'প্রজাতন্ত্রের সরকারী হিসাবে' (Public Account, ৮৪(২)) জমা হইবে।",
    en: "All revenues, loans & repayments go to the Consolidated Fund (84(1)); all other public moneys go to the Public Account of the Republic (84(2)).",
    why: "High-frequency Preli pair: Consolidated Fund (84(1)) vs Public Account (84(2)) vs Charged Expenditure (88).",
  },
  art_88: {
    bn: "সংযুক্ত তহবিলের ওপর দায়যুক্ত ব্যয় (রাষ্ট্রপতি, স্পিকার, বিচারপতি, সিএজি, নির্বাচন কমিশন, পিএসসির বেতন-ভাতা): সংসদে আলোচনা করা যায়, কিন্তু ভোটের জন্য উপস্থাপন করা যায় না (৮৯(১))।",
    en: "Charged Expenditure on Consolidated Fund (President, Speaker, SC Judges, CAG, EC, PSC salaries/debt): may be discussed in Parliament, NOT submitted to vote!",
    why: "Protects constitutional offices from partisan budget cuts.",
  },
  art_94: {
    bn: "বাংলাদেশের 'সুপ্রিম কোর্ট' (আপিল বিভাগ ও হাইকোর্ট বিভাগ লইয়া গঠিত); প্রধান বিচারপতি 'বাংলাদেশের প্রধান বিচারপতি' নামে অভিহিত হবেন; বিচারপতিগণ বিচারকার্য পালনে স্বাধীন থাকবেন (৯৪(৪))।",
    en: "Establishes the Supreme Court of Bangladesh (Appellate Division + High Court Division); Chief Justice + Judges are independent in judicial functions (94(4)).",
    why: "Apex constitutional court; Art. 111 makes Appellate Division law binding on HCD & all courts.",
  },
  art_100: {
    bn: "সুপ্রিম কোর্টের স্থায়ী আসন রাজধানীতে (ঢাকা) থাকিবে, তবে রাষ্ট্রপতির অনুমোদন লইয়া প্রধান বিচারপতি সময়ে সময়ে অন্য যে কোন স্থানে হাইকোর্ট বিভাগের অধিবেশন বসাইতে পারিবেন।",
    en: "Permanent seat of Supreme Court is in the capital (Dhaka), though HCD sessions may sit temporarily elsewhere with CJ + President's approval.",
    why: "8th Amendment's 6 permanent HCD benches violated unitary judicial structure and triggered Anwar Hossain Chowdhury (1989)!",
  },
  art_102: {
    bn: "হাইকোর্ট বিভাগের রিট এখতিয়ার: ১০২(১) মৌলিক অধিকার বলবৎকরণ; ১০২(২)(ক) নিষেধাজ্ঞা, পরমাদেশ ও উৎপ্রেষণ ('সংক্ষুব্ধ ব্যক্তি'-র আবেদনে); ১০২(২)(খ) বন্দী প্রদর্শন ও কারণ দর্শাও ('যে কোন ব্যক্তি'-র আবেদনে)।",
    en: "High Court writ jurisdiction: 102(1) Part III enforcement; 102(2)(a) Prohibition/Mandamus/Certiorari on 'person aggrieved' (PIL via Farooque); 102(2)(b) Habeas Corpus/Quo Warranto on 'any person'.",
    why: "Master all 5 writ pairs in authentic Bangla + English and the 'person aggrieved' vs 'any person' standing distinction!",
  },
  art_118: {
    bn: "প্রধান নির্বাচন কমিশনার ও অনধিক ৪ জন নির্বাচন কমিশনার লইয়া নির্বাচন কমিশন; মেয়াদ ৫ বৎসর; বিচারপতির ন্যায় (Art. 96 SJC) ছাড়া অপসারণযোগ্য নহেন।",
    en: "Election Commission: CEC + max 4 Election Commissioners; 5-year term; independent and removable only like a SC Judge (Art. 96 SJC).",
    why: "Check maximum cap: CEC + up to 4 ECs (= max 5 total). Must follow Art. 118(4) independence.",
  },
  art_122: {
    bn: "প্রাপ্তবয়স্কের ভোটাধিকার (অন্যূন ১৮ বৎসর বয়স, নাগরিক, অপ্রকৃতিস্থ নহেন, এবং ভোটার-তালিকার অধিবাসী) ভিত্তিতে সংসদের নির্বাচন অনুষ্ঠিত হইবে।",
    en: "Universal adult suffrage: citizen, >= 18 years old, not unsound mind, resident of constituency, not disqualified under Collaborators/ICT laws.",
    why: "Minimum voter age = 18 years (contrast: MP = 25, President = 35).",
  },
  art_123: {
    bn: "নির্বাচন-অনুষ্ঠানের সময়: মেয়াদ অবসানের পূর্ববর্তী ৯০ দিনের মধ্যে (স্বাভাবিক) অথবা সংসদ ভাঙিয়া গেলে পরবর্তী ৯০ দিনের মধ্যে সাধারণ নির্বাচন অনুষ্ঠিত হইবে।",
    en: "Election timing: within 90 days BEFORE expiration of term, or within 90 days AFTER premature dissolution.",
    why: "Also notice Art. 123(4) for casual by-elections within 90 days of a seat falling vacant.",
  },
  art_127: {
    bn: "বাংলাদেশের একজন মহা হিসাব-নিরীক্ষক ও নিয়ন্ত্রক (CAG) থাকিবেন, যাঁহাকে রাষ্ট্রপতি নিয়োগ করিবেন; মেয়াদ দায়িত্ব গ্রহণের তারিখ থেকে ৫ বছর অথবা বয়স ৬৫ বছর (যেটি আগে ঘটে, ১২৯(১))।",
    en: "Comptroller and Auditor-General (CAG) appointed by President; holds office for 5 years from entry OR until age 65, whichever is earlier (129(1)); removable via Art. 96 SJC.",
    why: "CAG reports go to the President who lays them before Parliament (Public Accounts Committee scrutiny, Art. 132).",
  },
  art_137: {
    bn: "আইনের দ্বারা বাংলাদেশের জন্য এক বা একাধিক সরকারী কর্ম কমিশন (PSC) প্রতিষ্ঠার বিধান করা যাইবে (চেয়ারম্যান ও সদস্যগণ রাষ্ট্রপতি কর্তৃক নিযুক্ত, মেয়াদ ৫ বছর বা ৬৫ বছর বয়স, ১৩৯)।",
    en: "Establishes one or more Public Service Commissions (BPSC) by law; Chair & members appointed for 5 years or until age 65 (Art. 139); >= 50% must have 20+ years government service (138(2)).",
    why: "Your own BCS exam's constitutional parent article! Remember the 20-year service rule for at least half of PSC members.",
  },
  art_141a: {
    bn: "জরুরি অবস্থা ঘোষণা: যুদ্ধ, বহিরাক্রমণ বা অভ্যন্তরীণ গোলযোগে নিরাপত্তা বা অর্থনৈতিক জীবন বিপন্ন হইলে রাষ্ট্রপতি (প্রধানমন্ত্রীর প্রতিস্বাক্ষরে) জরুরি অবস্থা ঘোষণা করিবেন; ১৫৩(৩) অনুযায়ী বাংলা পাঠে ('অনধিক একশত কুড়ি দিন', ফুটনোট ৯২) কঠোর ১২০ দিনের সীমা রয়েছে।",
    en: "Proclamation of Emergency requires PM counter-signature (141A(1)). Art. 153(3) live divergence: English PDF 141A(2)(c) allows parliamentary extension past 120d, whereas Bangla PDF (act-957 fn. 92) dropped that clause leaving a strict 'অনধিক একশত কুড়ি দিন' (120-day) cap unless Parliament is dissolved!",
    why: "Part IXA (141A–C) added by 2nd Amendment (1973); verified directly across your act-367 p.65 & act-957 p.66 PDFs! July Charter also proposes replacing vague 'internal disturbance' triggers.",
  },
  art_141b: {
    bn: "জরুরি অবস্থা চলাকালে মৌলিক অধিকারের ৬টি অনুচ্ছেদ (৩৬, ৩৭, ৩৮, ৩৯, ৪০ ও ৪২) স্বয়ংক্রিয়ভাবে স্থগিত থাকে—আইন প্রণয়নে সংবিধানের বাধ্যবাধকতা শিথিল হয়।",
    en: "During Emergency, Articles 36, 37, 38, 39, 40, and 42 (movement, assembly, association, speech, profession, property) are suspended for lawmaking/executive action.",
    why: "Memorize the exact 6 numbers (`36–40, 42`); notice Right to Life (32) and Equality (27–28) are NOT in Art. 141B!",
  },
  art_141c: {
    bn: "জরুরি অবস্থা চলাকালে রাষ্ট্রপতি আদেশের দ্বারা যে কোন মৌলিক অধিকার বলবৎ করার জন্য আদালতে যাওয়ার অধিকার (Art. 44 / 102(1)) স্থগিত করিতে পারিবেন।",
    en: "During Emergency, President (on PM advice) may by order suspend the right to move any court to enforce specified Part III rights (placed before Parliament).",
    why: "Distinguish 141B (automatic suspension of Arts. 36–40, 42) from 141C (Presidential order suspending judicial enforcement of named rights).",
  },
  art_145a: {
    bn: "বিদেশি রাষ্ট্রের সাথে সম্পাদিত সকল আন্তর্জাতিক চুক্তি রাষ্ট্রপতির নিকট পেশ করতে হবে এবং রাষ্ট্রপতি তা সংসদে পেশ করার ব্যবস্থা করিবেন (জাতীয় নিরাপত্তা-সংশ্লিষ্ট চুক্তি গোপন অধিবেশনে পেশ হইবে)।",
    en: "All international treaties with foreign countries shall be submitted to the President, who shall cause them to be laid before Parliament (secret session if national security).",
    why: "High-yield Bangladesh + International Affairs bridge; note Bangladesh lacks an automatic treaty-ratification veto in Art. 145A.",
  },
  art_153: {
    bn: "প্রবর্তন, উল্লেখ ও নির্ভরযোগ্য পাঠ: ১৬ ডিসেম্বর ১৯৭২ থেকে কার্যকর; বাংলা ও ইংরেজি নির্ভরযোগ্য পাঠ থাকবে এবং দুই পাঠের মধ্যে বিরোধের ক্ষেত্রে বাংলা পাঠ প্রাধান্য পাইবে (১৫৩(৩))।",
    en: "Commencement 16 Dec 1972; authentic Bangla text and authorized English text—in the event of conflict between the two, the Bangla text prevails (153(3)).",
    why: "Anchors your entire bilingual study strategy!",
  },
};

export function getLivingLawStatus(articleKey: string): LivingLawStatus {
  if (LIVING_LAW_OVERLAYS[articleKey]) {
    return LIVING_LAW_OVERLAYS[articleKey].status;
  }
  if (articleKey === "art_92a" || articleKey === "art_117a" || articleKey === "sched_2") {
    return "HISTORICAL_OMITTED";
  }
  return "ACTIVE_INTACT";
}

export function buildBeginnerSummaries(
  articleKey: string,
  marginalTitleEn: string,
  marginalTitleBn: string,
  partNumber: number | null
): { bn: string; en: string; why: string } {
  const curated = CURATED_PLAIN_SUMMARIES[articleKey];
  if (curated) return curated;

  const cleanBn = marginalTitleBn.replace(/\[.*?\]/g, "").trim();
  const cleanEn = marginalTitleEn.replace(/\[.*?\]/g, "").trim();
  const partLabel = partNumber ? `Part ${partNumber}` : "Constitution";

  return {
    bn: `${cleanBn || "এই অনুচ্ছেদে"} সম্পর্কিত ${partLabel}-এর কাঠামোগত বিধান ও প্রক্রিয়া এখানে নির্ধারিত হয়েছে।`,
    en: `Defines the constitutional mechanism and procedural rules for "${cleanEn || articleKey}" within ${partLabel}.`,
    why: `Anchor this clause inside its ${partLabel} cluster so you can locate it immediately in Preliminary and Written exams without rote chanting.`,
  };
}

export type ArticleIndexBuilderFn = (item: ArticleIndexItemDTO) => void;
