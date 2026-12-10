import type { SubjectCode } from "./types";

export interface SyllabusBlueprintNode {
  title: string;
  marksWeight?: number;
  bookPage?: string;
  priority?: "low" | "medium" | "high" | "urgent";
  examTags?: string[];
  notesMd?: string;
  children?: SyllabusBlueprintNode[];
}

export interface RootSubjectBlueprint {
  subjectCode: Exclude<SubjectCode, "other" | "departmental">;
  rootMarks: number;
  children: SyllabusBlueprintNode[];
}

/**
 * Complete Unified Non-Departmental Syllabus Blueprint
 * Grounded 100% in:
 *  1) Official BPSC BCS Preliminary Syllabus (200 marks total)
 *  2) Complete সূচীপত্র (Table of Contents, pp. 03–1038) of "বিসিএস প্রিলি ডাইজেস্ট"
 *
 * Every chapter and leaf topic includes exact `bookPage` ranges ("from-to" or single page)
 * so you can target exact pages to read and tick off directly.
 */
export const BCS_NON_DEPT_BLUEPRINT: RootSubjectBlueprint[] = [
  // =========================================================================
  // 1. BANGLA — Official PSC Total: 30 Marks (Language 15 + Literature 15)
  // =========================================================================
  {
    subjectCode: "bangla",
    rootMarks: 30,
    children: [
      {
        title: "বাংলা ভাষা (Language & Grammar)",
        marksWeight: 15,
        bookPage: "03-103",
        children: [
          {
            title: "অধ্যায় ০১: বাংলা ভাষা ও ব্যাকরণ",
            marksWeight: 1,
            bookPage: "03-07",
            children: [
              { title: "০১. বাংলা ভাষা ও বাংলা ভাষার উৎপত্তি", bookPage: "03-04" },
              { title: "০২. বাংলা ব্যাকরণের ইতিহাস ও আলোচ্য বিষয়", bookPage: "05-07" },
            ],
          },
          {
            title: "অধ্যায় ০২: ধ্বনিতত্ত্ব",
            marksWeight: 3,
            bookPage: "08-26",
            children: [
              { title: "০১. ধ্বনি ও বর্ণ", bookPage: "08-13" },
              { title: "০২. ধ্বনির পরিবর্তন", bookPage: "14-16" },
              { title: "০৩. সন্ধি", bookPage: "17-20" },
              { title: "০৪. বাংলা বানানের নিয়ম", bookPage: "21-26" },
            ],
          },
          {
            title: "অধ্যায় ০৩: শব্দতত্ত্ব / রূপতত্ত্ব",
            marksWeight: 5,
            bookPage: "27-56",
            children: [
              { title: "০১. শব্দ ও শব্দের শ্রেণিবিভাগ", bookPage: "27-30" },
              { title: "০২. পদ", bookPage: "31-35" },
              { title: "০৩. উপসর্গ", bookPage: "36-38" },
              { title: "০৪. ধাতু", bookPage: "39-40" },
              { title: "০৫. প্রকৃতি ও প্রত্যয়", bookPage: "41-44" },
              { title: "০৬. সমাস", bookPage: "45-49" },
              { title: "০৭. পদাশ্রিত নির্দেশক", bookPage: "50" },
              { title: "০৮. বচন", bookPage: "51" },
              { title: "০৯. নরবাচক ও নারীবাচক শব্দ", bookPage: "52" },
              { title: "১০. ক্রিয়ার কাল ও বাংলা অনুজ্ঞা", bookPage: "53-54" },
              { title: "১১. শব্দদ্বিত্ব", bookPage: "55-56" },
            ],
          },
          {
            title: "অধ্যায় ০৪: বাক্যতত্ত্ব / পদক্রম",
            marksWeight: 4,
            bookPage: "57-80",
            children: [
              { title: "০১. কারক ও বিভক্তি", bookPage: "57-60" },
              { title: "০২. বাক্য", bookPage: "61-64" },
              { title: "০৩. বাচ্য", bookPage: "65-66" },
              { title: "০৪. উক্তি", bookPage: "67" },
              { title: "০৫. যতিচিহ্ন/ছেদ চিহ্ন", bookPage: "68-69" },
              { title: "০৬. এক কথায় প্রকাশ", bookPage: "70-74" },
              { title: "০৭. প্রয়োগ-অপপ্রয়োগ ও বাক্যশুদ্ধি", bookPage: "75-80" },
            ],
          },
          {
            title: "অধ্যায় ০৫: অর্থতত্ত্ব / বাগর্থতত্ত্ব",
            marksWeight: 2,
            bookPage: "81-103",
            children: [
              { title: "০১. সমার্থক শব্দ", bookPage: "81-85" },
              { title: "০২. বিপরীতার্থক শব্দ", bookPage: "86-87" },
              { title: "০৩. বাগধারা", bookPage: "88-93" },
              { title: "০৪. প্রবাদ-প্রবচন", bookPage: "94-95" },
              { title: "০৫. পারিভাষিক শব্দ", bookPage: "96-99" },
              { title: "০৬. ছন্দ ও অলংকার", bookPage: "100-103" },
            ],
          },
        ],
      },
      {
        title: "বাংলা সাহিত্য (Literature)",
        marksWeight: 15,
        bookPage: "104-218",
        children: [
          {
            title: "ক. প্রাচীন ও মধ্যযুগ",
            marksWeight: 5,
            bookPage: "104-118",
            children: [
              {
                title: "অধ্যায় ০১: বাংলা সাহিত্যের প্রাচীন যুগ",
                marksWeight: 2,
                bookPage: "104-110",
                notesMd: "বাংলা সাহিত্যের যুগবিভাগ; প্রাচীন যুগ পরিচিতি; চর্যাপদ; ডাক ও খনার বচন",
              },
              {
                title: "অধ্যায় ০২: বাংলা সাহিত্যের মধ্যযুগ",
                marksWeight: 3,
                bookPage: "111-118",
                notesMd: "শ্রীকৃষ্ণকীর্তন; বৈষ্ণব সাহিত্য; অনুবাদ সাহিত্য; মঙ্গলকাব্য; আরাকান/রোসাঙ্গ রাজসভায় বাংলা সাহিত্য; রোমান্টিক প্রণয়োপাখ্যান; মর্সিয়া সাহিত্য; লোকসাহিত্য; কবিওয়ালা ও শায়ের; পুঁথি সাহিত্য বা দোভাষী পুঁথি সাহিত্য",
              },
            ],
          },
          {
            title: "খ. আধুনিক যুগ (১৮০০–বর্তমান)",
            marksWeight: 10,
            bookPage: "119-218",
            children: [
              {
                title: "অধ্যায় ০৩: আধুনিক যুগের উন্মেষ ও সংশ্লিষ্ট প্রতিষ্ঠান",
                bookPage: "119-122",
                notesMd: "হিন্দু কলেজ; ইয়ং বেঙ্গল; শ্রীরামপুর মিশন; ফোর্ট উইলিয়াম কলেজ; মোহামেডান লিটারেরি সোসাইটি; বঙ্গীয় মুসলমান সাহিত্য সমিতি; ঢাকা মুসলিম সাহিত্য সমাজ; এশিয়াটিক সোসাইটি; বাংলা একাডেমি",
              },
              {
                title: "অধ্যায় ০৪: আধুনিক বাংলা সাহিত্যের শাখা",
                bookPage: "123-129",
                notesMd: "উপন্যাস; কাব্য; ছোটগল্প; নাটক; প্রবন্ধ; ভ্রমণকাহিনি; রম্যরচনা; মহাকাব্য",
              },
              {
                title: "অধ্যায় ০৫: আধুনিক যুগের পথিকৃৎ",
                marksWeight: 1,
                bookPage: "130-134",
                notesMd: "রাজা রামমোহন রায়; ঈশ্বরচন্দ্র গুপ্ত; ঈশ্বরচন্দ্র বিদ্যাসাগর; মদনমোহন তর্কালঙ্কার; দেবেন্দ্রনাথ ঠাকুর; অক্ষয়কুমার দত্ত; রঙ্গলাল বন্দ্যোপাধ্যায়; কালীপ্রসন্ন ঘোষ; হরপ্রসাদ শাস্ত্রী; ড. দীনেশচন্দ্র সেন; আবদুল করিম সাহিত্য বিশারদ; দক্ষিণারঞ্জন মিত্র মজুমদার",
              },
              {
                title: "অধ্যায় ০৬: উল্লেখযোগ্য পত্রিকা ও সাময়িকী",
                marksWeight: 1,
                bookPage: "135-137",
                notesMd: "বাংলা পত্রিকায় যা কিছু প্রথম; বিখ্যাত পত্রিকা/সাময়িকপত্র",
              },
              {
                title: "অধ্যায় ০৭: উপন্যাস, নাটক ও পশ্চিমা ধারার উন্মেষ",
                marksWeight: 1,
                bookPage: "138-144",
                notesMd: "প্যারীচাঁদ মিত্র; বঙ্কিমচন্দ্র চট্টোপাধ্যায়; শরৎচন্দ্র চট্টোপাধ্যায়; মাইকেল মধুসূদন দত্ত; দীনবন্ধু মিত্র; রামনারায়ণ তর্করত্ন; সঞ্জীবচন্দ্র চট্টোপাধ্যায়; কালীপ্রসন্ন সিংহ; বলাইচাঁদ মুখোপাধ্যায়",
              },
              {
                title: "অধ্যায় ০৮: বাংলা সাহিত্যে রবীন্দ্রবলয়",
                marksWeight: 1,
                bookPage: "145-150",
                notesMd: "রবীন্দ্রনাথ ঠাকুর; প্রমথ চৌধুরী; অন্নদাশঙ্কর রায়",
              },
              {
                title: "অধ্যায় ০৯: গীতিধারা, মহাকাব্য ও গান",
                marksWeight: 1,
                bookPage: "151-154",
                notesMd: "বিহারীলাল চক্রবর্তী; সত্যেন্দ্রনাথ দত্ত; কৃষ্ণচন্দ্র মজুমদার; দ্বিজেন্দ্রলাল রায়; সুকুমার রায়; মহাদেব সাহা; হেমচন্দ্র বন্দ্যোপাধ্যায়; নবীনচন্দ্র সেন; কায়কোবাদ; লালন শাহ",
              },
              {
                title: "অধ্যায় ১০: রবীন্দ্রোত্তর সাহিত্যধারা",
                marksWeight: 1,
                bookPage: "155-161",
                notesMd: "কাজী নজরুল ইসলাম; জসীম উদ্দীন; জীবনানন্দ দাশ; বুদ্ধদেব বসু; সুধীন্দ্রনাথ দত্ত; অমিয় চক্রবর্তী; বিষ্ণু দে; মোহিতলাল মজুমদার; অচিন্ত্যকুমার সেনগুপ্ত; প্রেমেন্দ্র মিত্র; বন্দে আলী মিয়া",
              },
              {
                title: "অধ্যায় ১১: বাংলা উপন্যাসে আধুনিকতা",
                marksWeight: 1,
                bookPage: "162-166",
                notesMd: "বিভূতিভূষণ বন্দ্যোপাধ্যায়; তারাশঙ্কর বন্দ্যোপাধ্যায়; মানিক বন্দ্যোপাধ্যায়; সৈয়দ ওয়ালীউল্লাহ; প্রমথনাথ বিশী; নীহাররঞ্জন গুপ্ত; অদ্বৈত মল্লবর্মণ; সৈয়দ মুস্তাফা সিরাজ; সমরেশ বসু; সুনীল গঙ্গোপাধ্যায়",
              },
              {
                title: "অধ্যায় ১২: বাংলা সাহিত্যে ইসলামি ভাবধারা",
                marksWeight: 1,
                bookPage: "167-173",
                notesMd: "গিরিশচন্দ্র সেন; মীর মশাররফ হোসেন; মোহাম্মদ মোজাম্মেল হক; মোহাম্মদ নজিবর রহমান; সৈয়দ ইসমাইল হোসেন সিরাজী; কাজী ইমদাদুল হক; ডা. মোহাম্মদ লুৎফর রহমান; মোহাম্মদ এয়াকুব আলী চৌধুরী; এস ওয়াজেদ আলী; কাজী মোতাহার হোসেন; কাজী আবদুল ওদুদ; আবদুল কাদির; আবুল ফজল; মোতাহের হোসেন চৌধুরী; মওলানা মোহাম্মদ আকরম খাঁ; প্রিন্সিপাল ইবরাহিম খাঁ; মোহাম্মদ ওয়াজেদ আলী; মোহাম্মদ বরকতুল্লাহ; গোলাম মোস্তফা; ফররুখ আহমদ",
              },
              {
                title: "অধ্যায় ১৩: রাজনীতি ও ইতিহাসভিত্তিক সাহিত্যকর্ম",
                marksWeight: 1,
                bookPage: "174-181",
                notesMd: "আবুল কালাম শামসুদ্দীন; শওকত ওসমান; সিকানদার আবু জাফর; রশীদ করীম; শহীদুল্লা কায়সার; আনোয়ার পাশা; জাহানারা ইমাম; হাসান হাফিজুর রহমান; আবু জাফর ওবায়দুল্লাহ; আবদুল গাফফার চৌধুরী; জহির রায়হান; সৈয়দ শামসুল হক; শওকত আলী; হাসান আজিজুল হক; মাহমুদুল হক; আহমদ ছফা; আখতারুজ্জামান ইলিয়াস; নির্মলেন্দু গুণ; সেলিনা হোসেন; হুমায়ূন আহমেদ; শহীদুল জহির; রুদ্র মুহম্মদ শহীদুল্লাহ; আনিসুল হক",
              },
              {
                title: "অধ্যায় ১৪: কথাসাহিত্য, নাটক ও প্রবন্ধ",
                marksWeight: 1,
                bookPage: "182-188",
                notesMd: "ড. আলাউদ্দিন আল আজাদ; শামসুর রাহমান; সৈয়দ মুজতবা আলী; আবু ইসহাক; মুনীর চৌধুরী; সেলিম আল দীন; ড. মুহম্মদ শহীদুল্লাহ; আবুল মনসুর আহমদ; সৈয়দ আলী আহসান; বিপ্রদাশ বড়ুয়া; সাঈদ আহমদ; মমতাজউদদীন আহমদ; আবদুল্লাহ আল মামুন; ড. আনিসুজ্জামান; আহমদ শরীফ; ফয়েজ আহমদ; হুমায়ুন কবির; মুহম্মদ জাফর ইকবাল; ইমদাদুল হক মিলন; নূরুল মোমেন; মামুনুর রশীদ; মুহম্মদ আবদুল হাই; মোহাম্মদ মনিরুজ্জামান; নীরদচন্দ্র চৌধুরী; আবদুল্লাহ আল-মুতী শরফুদ্দীন; ড. আশরাফ সিদ্দিকী; ড. মুহম্মদ এনামুল হক",
              },
              {
                title: "অধ্যায় ১৫: বাংলাদেশের কবিতায় আধুনিকতা",
                bookPage: "189-192",
                notesMd: "আহসান হাবীব; শামসুর রাহমান; আল মাহমুদ; হুমায়ুন আজাদ; হেলাল হাফিজ; শঙ্খ ঘোষ; রফিক আজাদ; শহীদ কাদরী; আবদুল মান্নান সৈয়দ; আবুল হাসান; দাউদ হায়দার",
              },
              {
                title: "অধ্যায় ১৬: মার্কসবাদী ধারার সাহিত্যকর্ম",
                bookPage: "193-194",
                notesMd: "সুকান্ত ভট্টাচার্য; আবু জাফর শামসুদ্দীন; বিজন ভট্টাচার্য; সত্যেন সেন; সমর সেন; বিনয় ঘোষ; সোমেন কুমার চন্দ; বদরুদ্দীন উমর",
              },
              {
                title: "অধ্যায় ১৭: আধুনিক সাহিত্যে নারীদের অবদান",
                bookPage: "195-197",
                notesMd: "বেগম রোকেয়া সাখাওয়াত হোসেন; বেগম সুফিয়া কামাল; স্বর্ণকুমারী দেবী; কামিনী রায়; শামসুন নাহার মাহমুদ; ড. নীলিমা ইব্রাহিম; রাবেয়া খাতুন; নওয়াব ফয়জুন্নেসা চৌধুরাণী; কুসুমকুমারী দাশ; রাজিয়া খান",
              },
              {
                title: "অধ্যায় ১৮: উপাধি ও ছদ্মনাম",
                bookPage: "198-200",
                notesMd: "উপাধি; ছদ্মনাম",
              },
              {
                title: "অধ্যায় ১৯: সাহিত্যিকদের বিখ্যাত পঙক্তি ও উক্তি",
                bookPage: "201-205",
                notesMd: "কাজী নজরুল ইসলাম; রবীন্দ্রনাথ ঠাকুর; অন্যান্য সাহিত্যিক",
              },
              {
                title: "অধ্যায় ২০: কিছু গুরুত্বপূর্ণ তালিকা",
                bookPage: "206-218",
                notesMd: "বাংলা সাহিত্যে যা কিছু প্রথম; ইতিহাস বিষয়ক গ্রন্থ; ভাষা আন্দোলন ও মুক্তিযুদ্ধভিত্তিক সাহিত্যকর্ম; উপন্যাসে মিথ-ঐতিহ্য; উল্লেখযোগ্য চরিত্র; নামের সাদৃশ্য; বোর্ড বইয়ের সাহিত্যকর্ম",
              },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. ENGLISH — Official PSC Total: 30 Marks (Language 15 + Literature 15)
  // =========================================================================
  {
    subjectCode: "english",
    rootMarks: 30,
    children: [
      {
        title: "Part-I: English Language",
        marksWeight: 15,
        bookPage: "219-324",
        children: [
          {
            title: "Chapter 01: Parts of Speech",
            marksWeight: 5,
            bookPage: "219-262",
            children: [
              { title: "01. The Noun", bookPage: "219-224" },
              { title: "02. The Gender", bookPage: "225-227" },
              { title: "03. The Number", bookPage: "228-230" },
              { title: "04. The Pronoun", bookPage: "231-233" },
              { title: "05. The Adjective", bookPage: "234-235" },
              { title: "06. Verbs & Phrasal verbs", bookPage: "236-244" },
              { title: "07. The Adverb", bookPage: "245-247" },
              { title: "08. The Preposition", bookPage: "248-256" },
              { title: "09. The Conjunction", bookPage: "257-259" },
              { title: "10. Interchange of Parts of Speech", bookPage: "260-262" },
            ],
          },
          {
            title: "Chapter 02: Clauses and Uses of Verbs",
            marksWeight: 3,
            bookPage: "263-270",
            children: [
              { title: "01. The Clause", bookPage: "263-264" },
              { title: "02. Subject Verb Agreement", bookPage: "265-267" },
              { title: "03. Right Forms of Verbs", bookPage: "268-270" },
            ],
          },
          {
            title: "Chapter 03: The Tense and Sentences",
            marksWeight: 3,
            bookPage: "271-287",
            children: [
              { title: "01. The Tense", bookPage: "271-273" },
              { title: "02. Conditional Sentence", bookPage: "274-275" },
              { title: "03. Transformation of Degree", bookPage: "276-277" },
              { title: "04. Transformation of Sentence", bookPage: "278-280" },
              { title: "05. The Voice", bookPage: "281-284" },
              { title: "06. The Narration", bookPage: "285-287" },
            ],
          },
          {
            title: "Chapter 04: Words",
            marksWeight: 4,
            bookPage: "288-324",
            children: [
              { title: "01. Spellings", bookPage: "288-291" },
              { title: "02. Synonyms and Antonyms", bookPage: "292-305" },
              { title: "03. Idioms and Phrases", bookPage: "306-315" },
              { title: "04. One Word Substitutions", bookPage: "316-320" },
              { title: "05. Composition", bookPage: "321" },
              { title: "06. Miscellaneous", bookPage: "322-324" },
            ],
          },
        ],
      },
      {
        title: "Part-II: English Literature",
        marksWeight: 15,
        bookPage: "325-369",
        children: [
          {
            title: "Chapter 01: Literary Terms",
            marksWeight: 2,
            bookPage: "325-328",
            children: [{ title: "01. Literary Terms", bookPage: "325-328" }],
          },
          {
            title: "Chapter 02: Old & Middle English Period",
            marksWeight: 1,
            bookPage: "329-331",
            children: [
              { title: "01. The Old English Period", bookPage: "329" },
              { title: "02. The Middle English Period", bookPage: "330-331" },
            ],
          },
          {
            title: "Chapter 03: The Renaissance Period",
            marksWeight: 3,
            bookPage: "332-341",
            children: [
              { title: "01. Preparation for the Renaissance", bookPage: "332" },
              { title: "02. Elizabethan Period", bookPage: "333-337" },
              { title: "03. Jacobean Period", bookPage: "338" },
              { title: "04. Caroline Period", bookPage: "338" },
              { title: "05. Commonwealth Period", bookPage: "339-341" },
            ],
          },
          {
            title: "Chapter 04: The Neoclassical Period",
            marksWeight: 2,
            bookPage: "342-347",
            children: [
              { title: "01. The Restoration Period", bookPage: "342" },
              { title: "02. Augustan Period", bookPage: "343" },
              { title: "03. The Age of Sensibility", bookPage: "344-347" },
            ],
          },
          {
            title: "Chapter 05: The Romantic Period",
            marksWeight: 2,
            bookPage: "348-352",
            children: [{ title: "01. The Romantic Period", bookPage: "348-352" }],
          },
          {
            title: "Chapter 06: The Victorian Period",
            marksWeight: 2,
            bookPage: "353-359",
            children: [{ title: "01. The Victorian Period", bookPage: "353-359" }],
          },
          {
            title: "Chapter 07: Modern & Post-Modern Period",
            marksWeight: 2,
            bookPage: "360-366",
            children: [
              {
                title: "01. The Modern Period (Edwardian & Georgian Period)",
                bookPage: "360-363",
              },
              { title: "02. The Post-Modern Period", bookPage: "364-366" },
            ],
          },
          {
            title: "Chapter 08: AT a Glance: Prominent Writers, Works, Characters & Titles",
            marksWeight: 1,
            bookPage: "367-369",
            children: [
              { title: "01. Origin of the prominent Writers", bookPage: "367" },
              { title: "02. Literary Works with Similarities/Dissimilarities", bookPage: "367" },
              { title: "03. Important Characters of Prominent Writers", bookPage: "368" },
              { title: "04. Some Important Titles of Prominent Writers", bookPage: "368-369" },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. GK — Official PSC Total: 75 Marks (BD 25 + Intl 25 + Geo 10 + Ethics 15)
  // =========================================================================
  {
    subjectCode: "gk",
    rootMarks: 75,
    children: [
      {
        title: "বাংলাদেশ বিষয়াবলি (Bangladesh Affairs)",
        marksWeight: 25,
        bookPage: "370-487",
        children: [
          {
            title: "অধ্যায় ০১: বাংলাদেশের জাতীয় বিষয়াবলি",
            marksWeight: 6,
            bookPage: "370-406",
            children: [
              {
                title: "০১. প্রাচীন যুগ ও মধ্যযুগ",
                bookPage: "370-378",
                notesMd: "বাংলার উদ্ভব ও প্রাচীনযুগ; মধ্যযুগের বাংলার রাজনৈতিক ইতিহাস",
              },
              {
                title: "০২. ইংরেজ শাসনামল",
                bookPage: "379-386",
                notesMd: "বাংলায় ইংরেজ শাসনের সূচনা পর্ব; দেশভাগ পূর্ব রাজনীতি",
              },
              {
                title: "০৩. পাকিস্তান শাসনামল",
                bookPage: "387-393",
                notesMd: "ভাষা আন্দোলন (১৯৪৭–১৯৫৬); ১৯৫৪ সালের নির্বাচন; ১৯৬৯ এর গণ অভ্যুত্থান; '৭০ এর নির্বাচন",
              },
              {
                title: "০৪. মুক্তিযুদ্ধ থেকে বর্তমান",
                bookPage: "394-406",
                notesMd: "যুদ্ধকালীন ঘটনাবলি; মুক্তিযুদ্ধের রণকৌশল; বৃহৎ শক্তির ভূমিকা; আত্মসমর্পণ ও অভ্যুদয়; স্বাধীনতা পরবর্তী ইতিহাস; জুলাই গণঅভ্যুত্থান; জাতীয় সত্তা ও পরিচায়ক",
              },
            ],
          },
          {
            title: "অধ্যায় ০২: বাংলাদেশের কৃষিজ সম্পদ",
            marksWeight: 2,
            bookPage: "407-414",
            children: [
              {
                title: "০১. কৃষি সম্পদ",
                bookPage: "407-409",
                notesMd: "খাদ্য শস্য, অর্থকরী ফসল; খাদ্য উৎপাদন ও ব্যবস্থাপনা",
              },
              { title: "০২. মৎস্য সম্পদ", bookPage: "410" },
              { title: "০৩. প্রাণিসম্পদ", bookPage: "411" },
              { title: "০৪. বনজ সম্পদ", bookPage: "411-414" },
            ],
          },
          {
            title: "অধ্যায় ০৩: বাংলাদেশের জনতত্ত্ব",
            marksWeight: 2,
            bookPage: "415-422",
            children: [
              { title: "০১. বাংলাদেশের জনসংখ্যা", bookPage: "415" },
              { title: "০২. জনশুমারি", bookPage: "416" },
              { title: "০৩. জাতি, গোষ্ঠী ও ক্ষুদ্র নৃ-গোষ্ঠী", bookPage: "417-418" },
              { title: "০৪. শিক্ষা ব্যবস্থা", bookPage: "419" },
              { title: "০৫. স্বাস্থ্য ব্যবস্থা", bookPage: "420-422" },
            ],
          },
          {
            title: "অধ্যায় ০৪: বাংলাদেশের অর্থনীতি",
            marksWeight: 2,
            bookPage: "423-432",
            children: [
              { title: "০১. অর্থনৈতিক সমীক্ষা", bookPage: "423" },
              { title: "০২. অর্থনৈতিক ব্যবস্থা", bookPage: "424" },
              {
                title: "০৩. উন্নয়ন পরিকল্পনা",
                bookPage: "425",
                notesMd: "বাংলাদেশ বদ্বীপ পরিকল্পনা-২১০০; সংস্কার ও উন্নয়নের জন্য ৫ বছর মেয়াদি কৌশলগত ফ্রেমওয়ার্ক",
              },
              {
                title: "০৪. জাতীয় আয়-ব্যয় ও রাজস্ব-নীতি",
                bookPage: "426-427",
                notesMd: "জাতীয় আয়, বাজেট",
              },
              {
                title: "০৫. দারিদ্র্য বিমোচন",
                bookPage: "428-432",
                notesMd: "SDG ভিলেজ",
              },
            ],
          },
          {
            title: "অধ্যায় ০৫: বাংলাদেশের শিল্প ও বাণিজ্য",
            marksWeight: 2,
            bookPage: "433-442",
            children: [
              { title: "০১. বাংলাদেশের শিল্প", bookPage: "433" },
              { title: "০২. বাংলাদেশের প্রধান শিল্পসমূহ", bookPage: "433-434" },
              {
                title: "০৩. বাংলাদেশের বাণিজ্য",
                bookPage: "435",
                notesMd: "ইনভেস্ট বাংলাদেশ কর্তৃপক্ষ",
              },
              { title: "০৪. বৈদেশিক লেনদেন", bookPage: "436" },
              { title: "০৫. ব্যাংক ও বিমা ব্যবস্থা", bookPage: "437-442" },
            ],
          },
          {
            title: "অধ্যায় ০৬: বাংলাদেশের সংবিধান",
            marksWeight: 3,
            bookPage: "443-452",
            children: [
              { title: "০১. সংবিধানের ধারণা", bookPage: "443", notesMd: "বাংলাদেশ গণপরিষদ আদেশ" },
              { title: "০২. প্রস্তাবনা", bookPage: "444" },
              { title: "০৩. প্রথম ভাগ: প্রজাতন্ত্র", bookPage: "444" },
              { title: "০৪. দ্বিতীয় ভাগ: রাষ্ট্র পরিচালনার মূলনীতি", bookPage: "444" },
              { title: "০৫. তৃতীয় ভাগ: মৌলিক অধিকার", bookPage: "445" },
              { title: "০৬. চতুর্থ ভাগ: নির্বাহী বিভাগ", bookPage: "445" },
              { title: "০৭. পঞ্চম ভাগ: আইন সভা", bookPage: "446" },
              { title: "০৮. ষষ্ঠ ভাগ: বিচার বিভাগ", bookPage: "447" },
              { title: "০৯. সপ্তম ভাগ: নির্বাচন", bookPage: "447" },
              { title: "১০. অষ্টম ভাগ: মহা হিসাব নিরীক্ষক ও নিয়ন্ত্রক", bookPage: "448" },
              { title: "১১. নবম ভাগ: বাংলাদেশের কর্মবিভাগ", bookPage: "448" },
              { title: "১২. দশম ভাগ: সংবিধান সংশোধন", bookPage: "449" },
              { title: "১৩. একাদশ ভাগ: বিবিধ", bookPage: "449" },
              { title: "১৪. সংবিধানের তফসিলসমূহ", bookPage: "449" },
              { title: "১৫. পদের শপথ", bookPage: "449" },
              { title: "১৬. সাংবিধানিক প্রতিষ্ঠান", bookPage: "449" },
              { title: "১৭. সাংবিধানিক পদ", bookPage: "450" },
              { title: "১৮. পদের বয়সসীমা", bookPage: "450" },
              { title: "১৯. বাংলাদেশের সংবিধানের সংশোধনীসমূহ (Amendments)", bookPage: "450-452" },
            ],
          },
          {
            title: "অধ্যায় ০৭: বাংলাদেশের রাজনৈতিক ব্যবস্থা",
            marksWeight: 3,
            bookPage: "453-457",
            children: [
              { title: "০১. রাজনৈতিক দল", bookPage: "453-454" },
              { title: "০২. সুশীল সমাজ", bookPage: "455-457" },
            ],
          },
          {
            title: "অধ্যায় ০৮: বাংলাদেশের সরকার ব্যবস্থা",
            marksWeight: 3,
            bookPage: "458-469",
            children: [
              { title: "০১. বাংলাদেশের নির্বাচন", bookPage: "458" },
              { title: "০২. বাংলাদেশের সরকারের স্বরূপ", bookPage: "459" },
              { title: "০৩. আইন বিভাগ", bookPage: "460" },
              {
                title: "০৪. শাসন বিভাগ",
                bookPage: "460-463",
                notesMd: "কেন্দ্রীয় প্রশাসন; মাঠ প্রশাসন/স্থানীয় প্রশাসন",
              },
              { title: "০৫. বিচার বিভাগ", bookPage: "464-469" },
            ],
          },
          {
            title: "অধ্যায় ০৯: বাংলাদেশ সম্পর্কিত অন্যান্য বিষয়াবলি",
            marksWeight: 2,
            bookPage: "470-487",
            children: [
              { title: "০১. বাংলাদেশের জাতীয় অর্জন", bookPage: "470" },
              { title: "০২. বাংলাদেশের বিশিষ্ট ব্যক্তিবর্গ", bookPage: "471-473" },
              { title: "০৩. গুরুত্বপূর্ণ প্রতিষ্ঠান ও স্থাপনা", bookPage: "474-475" },
              { title: "০৪. জাতীয় পদক ও পুরস্কার", bookPage: "476" },
              { title: "০৫. খেলাধুলা", bookPage: "477" },
              { title: "০৬. বাংলাদেশের চলচ্চিত্র শিল্প", bookPage: "478" },
              { title: "০৭. গণমাধ্যম", bookPage: "479" },
              { title: "০৮. বাংলাদেশের যোগাযোগ ব্যবস্থা", bookPage: "479-481" },
              { title: "০৯. ডাক ও টেলিযোগাযোগ ব্যবস্থা", bookPage: "482" },
              { title: "১০. বাংলাদেশের প্রতিরক্ষা ব্যবস্থা", bookPage: "483" },
              { title: "১১. বিবিধ", bookPage: "483-487" },
            ],
          },
        ],
      },
      {
        title: "আন্তর্জাতিক বিষয়াবলি (International Affairs)",
        marksWeight: 25,
        bookPage: "488-602",
        children: [
          {
            title: "অধ্যায় ০১: বিশ্বের সাম্প্রতিক ও চলমান ঘটনাপ্রবাহ",
            marksWeight: 5,
            bookPage: "488-495",
            children: [
              { title: "০১. বৈশ্বিক সাম্প্রতিক ঘটনাপ্রবাহ", bookPage: "488-489" },
              { title: "০২. সাম্প্রতিক ও চলমান সংকট", bookPage: "490" },
              { title: "০৩. আন্তর্জাতিক বিভিন্ন সংস্থার সাম্প্রতিক", bookPage: "491" },
              { title: "০৪. বিভিন্ন রিপোর্ট/সমীক্ষা ও সম্মেলন", bookPage: "492" },
              { title: "০৫. তথ্য প্রযুক্তি", bookPage: "493" },
              { title: "০৬. পরিবেশগত ইস্যু", bookPage: "494" },
              { title: "০৭. পুরস্কার", bookPage: "494" },
              { title: "০৮. খেলাধুলা", bookPage: "495" },
            ],
          },
          {
            title: "অধ্যায় ০২: বৈশ্বিক ইতিহাস, আঞ্চলিক ও আন্তর্জাতিক ব্যবস্থা, ভূ-রাজনীতি",
            marksWeight: 5,
            bookPage: "496-547",
            children: [
              {
                title: "০১. বিশ্ব সভ্যতা ও ইতিহাস",
                bookPage: "496-500",
                notesMd: "বিশ্ব সভ্যতা; বিশ্বের বিভিন্ন জাতি, উপজাতি ও ভাষা",
              },
              {
                title: "০২. এশিয়া মহাদেশ",
                bookPage: "501-522",
                notesMd: "দক্ষিণ এশিয়া; দক্ষিণ পূর্ব এশিয়া; পূর্ব এশিয়া (দূরপ্রাচ্য-Far East); পশ্চিম এশিয়া ও মধ্য এশিয়া",
              },
              {
                title: "০৩. ইউরোপ মহাদেশ",
                bookPage: "523-533",
                notesMd: "উত্তর ইউরোপ; পশ্চিম ইউরোপ; দক্ষিণ ইউরোপ; পূর্ব ইউরোপ; ট্রান্স ককেশিয়ান অঞ্চল",
              },
              {
                title: "০৪. উত্তর ও দক্ষিণ আমেরিকা মহাদেশ",
                bookPage: "534-540",
                notesMd: "উত্তর আমেরিকা; মধ্য আমেরিকা; দক্ষিণ আমেরিকা",
              },
              {
                title: "০৫. আফ্রিকা, ওশেনিয়া ও অ্যান্টার্কটিকা মহাদেশ",
                bookPage: "541-547",
                notesMd: "দক্ষিণাঞ্চলীয় আফ্রিকা; উত্তর আফ্রিকা; পূর্ব আফ্রিকা; মধ্য ও পশ্চিম আফ্রিকা; ওশেনিয়া মহাদেশ; অ্যান্টার্কটিকা মহাদেশ",
              },
            ],
          },
          {
            title: "অধ্যায় ০৩: আন্তর্জাতিক নিরাপত্তা ও আন্তঃরাষ্ট্রীয় ক্ষমতা সম্পর্ক",
            marksWeight: 5,
            bookPage: "548-563",
            children: [
              {
                title: "০১. ভূ-রাজনৈতিক সংঘাত ও বৈশ্বিক মতবাদ",
                bookPage: "548-554",
                notesMd: "বিশ্বব্যবস্থা; ঐতিহাসিক যুদ্ধ; গুরুত্বপূর্ণ যুদ্ধ ও সংঘাত; বিপ্লব ও গণ-আন্দোলন; আন্তর্জাতিক মতবাদসমূহ",
              },
              {
                title: "০২. আন্তর্জাতিক নিরাপত্তা চুক্তি ও সামরিক জোট",
                bookPage: "555-563",
                notesMd: "আন্তর্জাতিক নিরাপত্তা সংস্থা; গুরুত্বপূর্ণ চুক্তি ও সনদ; আন্তঃরাষ্ট্রীয় নিরাপত্তা ও সামরিক জোট; অস্ত্র নিয়ন্ত্রণ ও নিরস্ত্রীকরণ চুক্তি",
              },
            ],
          },
          {
            title: "অধ্যায় ০৪: আন্তর্জাতিক পরিবেশগত ইস্যু ও কূটনীতি",
            marksWeight: 5,
            bookPage: "564-569",
            children: [
              { title: "০১. পরিবেশ ও জলবায়ু", bookPage: "564" },
              { title: "০২. পরিবেশ বিষয়ক সম্মেলন", bookPage: "565" },
              { title: "০৩. পরিবেশ বিষয়ক প্রটোকল", bookPage: "566" },
              { title: "০৪. পরিবেশ বিষয়ক কনভেনশন", bookPage: "566" },
              { title: "০৫. পরিবেশ ও জলবায়ু সংক্রান্ত বিভিন্ন প্রতিষ্ঠান", bookPage: "567" },
              { title: "০৬. পরিবেশ সংক্রান্ত দিবস", bookPage: "568-569" },
            ],
          },
          {
            title: "অধ্যায় ০৫: আন্তর্জাতিক সংগঠনসমূহ এবং বৈশ্বিক অর্থনৈতিক প্রতিষ্ঠানাদি",
            marksWeight: 5,
            bookPage: "570-591",
            children: [
              {
                title: "০১. জাতিসংঘ এবং বৈশ্বিক উন্নয়ন লক্ষ্যমাত্রা",
                bookPage: "570-578",
                notesMd: "আন্তর্জাতিক সংগঠন; জাতিসংঘের অঙ্গসংগঠন; জাতিসংঘ শান্তিরক্ষা মিশন ও বাংলাদেশ; উন্নয়ন লক্ষ্যমাত্রা (MDGs, SDGs & LDCs)",
              },
              {
                title: "০২. বৈশ্বিক অর্থনৈতিক প্রতিষ্ঠান ও জোট",
                bookPage: "579-584",
                notesMd: "অর্থনৈতিক প্রতিষ্ঠান; অর্থনৈতিক জোট",
              },
              {
                title: "০৩. আঞ্চলিক, রাজনৈতিক ও অন্যান্য আন্তর্জাতিক সংস্থা",
                bookPage: "585-591",
                notesMd: "বৈশ্বিক আঞ্চলিক সংস্থা; আন্তর্জাতিক রাজনৈতিক সংগঠন; আন্তর্জাতিক সেবা ও মানবাধিকার সংস্থা",
              },
            ],
          },
          {
            title: "অধ্যায় ০৬: বিবিধ বিষয়াবলি",
            marksWeight: 0,
            bookPage: "592-602",
            children: [
              { title: "০১. সিভিল সার্ভিসের গোড়াপত্তন", bookPage: "592" },
              { title: "০২. বিশ্বের ভৌগোলিক পরিচিতি", bookPage: "593-595" },
              { title: "০৩. বিশ্বের বিভিন্ন দেশের বন্দর ও সংস্থা", bookPage: "596" },
              { title: "০৪. বিভিন্ন দেশের রাষ্ট্রীয় পরিচিতি", bookPage: "597" },
              { title: "০৫. সংবাদপত্র ও সংবাদ সংস্থা", bookPage: "597" },
              { title: "০৬. আন্তর্জাতিক দিবসসমূহ", bookPage: "598" },
              { title: "০৭. নোবেল পুরস্কারের ইতিবৃত্ত", bookPage: "598" },
              { title: "০৮. আন্তর্জাতিক অঙ্গনে খেলাধুলা", bookPage: "599-602" },
            ],
          },
        ],
      },
      {
        title: "ভূগোল (বাংলাদেশ ও বিশ্ব), পরিবেশ ও দুর্যোগ ব্যবস্থাপনা",
        marksWeight: 10,
        bookPage: "603-642",
        children: [
          {
            title: "অধ্যায় ০১: বাংলাদেশ ও অঞ্চলভিত্তিক ভৌগোলিক অবস্থান",
            marksWeight: 2,
            bookPage: "603-609",
            children: [
              { title: "০১. ভূগোলের পরিচয় ও প্রাথমিক ধারণা", bookPage: "603" },
              { title: "০২. মানচিত্র ও আধুনিক প্রযুক্তি", bookPage: "603" },
              { title: "০৩. কাল্পনিক রেখাসমূহ ও পৃথিবী", bookPage: "603" },
              { title: "০৪. আন্তর্জাতিক তারিখ রেখা", bookPage: "604" },
              { title: "০৫. পৃথিবীর গতি ও ঋতু পরিবর্তন", bookPage: "605" },
              { title: "০৬. বাংলাদেশের ভৌগোলিক বিবরণ", bookPage: "605" },
              { title: "০৭. বাংলাদেশের আর্থ-সামাজিক ও ভূ-রাজনৈতিক গুরুত্ব", bookPage: "606" },
              { title: "০৮. অঞ্চলভিত্তিক ভৌগোলিক অবস্থান", bookPage: "607-609" },
            ],
          },
          {
            title: "অধ্যায় ০২: অঞ্চলভিত্তিক ভৌত পরিবেশ (ভূ-প্রাকৃতিক), সম্পদের বণ্টন ও গুরুত্ব",
            marksWeight: 2,
            bookPage: "610-620",
            children: [
              { title: "০১. পৃথিবীর অভ্যন্তরীণ গঠন", bookPage: "610" },
              { title: "০২. পৃথিবীর বাহ্যিক গঠন", bookPage: "611" },
              { title: "০৩. ভূ-পৃষ্ঠের পরিবর্তন প্রক্রিয়া", bookPage: "612" },
              { title: "০৪. তৃণভূমি", bookPage: "613" },
              { title: "০৫. বারিমণ্ডল", bookPage: "614-615" },
              { title: "০৬. বায়ুমণ্ডল", bookPage: "616-620" },
            ],
          },
          {
            title: "অধ্যায় ০৩: বাংলাদেশের পরিবেশ: প্রকৃতি ও সম্পদ, প্রধান চ্যালেঞ্জসমূহ",
            marksWeight: 2,
            bookPage: "621-629",
            children: [
              { title: "০১. বাংলাদেশের ভূ-প্রকৃতি", bookPage: "621" },
              { title: "০২. বাংলাদেশের নদ-নদী", bookPage: "622-624" },
              { title: "০৩. বাংলাদেশের বনজ সম্পদ", bookPage: "625" },
              { title: "০৪. বাংলাদেশের পর্যটন শিল্প", bookPage: "625" },
              { title: "০৫. বাংলাদেশের খনিজ সম্পদ", bookPage: "626" },
              { title: "০৬. বিদ্যুৎ শক্তি", bookPage: "627-629" },
            ],
          },
          {
            title: "অধ্যায় ০৪: বাংলাদেশ ও বৈশ্বিক পরিবেশ পরিবর্তন",
            marksWeight: 2,
            bookPage: "630-635",
            children: [
              { title: "০১. পরিবেশ, আবহাওয়া ও জলবায়ু", bookPage: "630-631" },
              { title: "০২. বিশ্ব উষ্ণায়ন ও জলবায়ু পরিবর্তন", bookPage: "632-635" },
            ],
          },
          {
            title: "অধ্যায় ০৫: প্রাকৃতিক দুর্যোগ ও ব্যবস্থাপনা",
            marksWeight: 2,
            bookPage: "636-642",
            children: [
              { title: "০১. দুর্যোগের ধরন ও প্রকৃতি", bookPage: "636-638" },
              { title: "০২. দুর্যোগ ব্যবস্থাপনা", bookPage: "639-642" },
            ],
          },
        ],
      },
      {
        title: "নৈতিকতা, মূল্যবোধ ও সুশাসন (Ethics & Good Governance)",
        marksWeight: 15,
        bookPage: "1015-1038",
        children: [
          {
            title: "অধ্যায় ০১: নৈতিকতা",
            marksWeight: 4,
            bookPage: "1015-1020",
            children: [
              { title: "০১. নৈতিকতা", bookPage: "1015" },
              { title: "০২. আইন", bookPage: "1016" },
              { title: "০৩. উল্লেখযোগ্য দার্শনিক ও তত্ত্ব", bookPage: "1017-1020" },
            ],
          },
          {
            title: "অধ্যায় ০২: মূল্যবোধ",
            marksWeight: 4,
            bookPage: "1021-1026",
            children: [
              { title: "০১. মূল্যবোধ", bookPage: "1021-1022" },
              { title: "০২. সংস্কৃতি", bookPage: "1023-1026" },
            ],
          },
          {
            title: "অধ্যায় ০৩: সুশাসন",
            marksWeight: 7,
            bookPage: "1027-1038",
            children: [
              { title: "০১. শাসন", bookPage: "1027" },
              { title: "০২. সুশাসন", bookPage: "1027-1029" },
              { title: "০৩. মূল্যবোধ ও সুশাসনের সম্পর্ক", bookPage: "1030" },
              { title: "০৪. সুশাসনের গুরুত্ব ও অভাবজনিত সমস্যা", bookPage: "1030-1031" },
              { title: "০৫. গণতান্ত্রিক মূল্যবোধ ও সুশাসন", bookPage: "1032" },
              { title: "০৬. ই-গভর্নেন্স", bookPage: "1033" },
              { title: "০৭. স্বাধীনতা", bookPage: "1033" },
              { title: "০৮. সাম্য", bookPage: "1034" },
              { title: "০৯. অধিকার", bookPage: "1034-1035" },
              { title: "১০. কর্তব্য", bookPage: "1036" },
              { title: "১১. নেতৃত্ব", bookPage: "1036" },
              { title: "১২. জনমত", bookPage: "1037" },
              { title: "১৩. আমলাতন্ত্র", bookPage: "1037-1038" },
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. MATH — Official PSC Total: 35 Marks (Math 20 + Mental Ability 15)
  // =========================================================================
  {
    subjectCode: "math",
    rootMarks: 35,
    children: [
      {
        title: "গাণিতিক যুক্তি (Mathematical Reasoning)",
        marksWeight: 20,
        bookPage: "799-935",
        children: [
          {
            title: "অধ্যায় ০১: সংখ্যার ধারণা",
            marksWeight: 1,
            bookPage: "799-808",
            children: [
              { title: "০১. সংখ্যা গঠন", bookPage: "799" },
              { title: "০২. মৌলিক সংখ্যা", bookPage: "800" },
              { title: "০৩. মূলদ ও অমূলদ সংখ্যা", bookPage: "801" },
              { title: "০৪. ভগ্নাংশ সংখ্যা", bookPage: "802-803" },
              { title: "০৫. দশমিক ভগ্নাংশের সরলীকরণ", bookPage: "804" },
              { title: "০৬. সংখ্যার বর্গ ও বর্গমূল নির্ণয়", bookPage: "805" },
              { title: "০৭. সংখ্যার বিভাজ্যতা", bookPage: "806" },
              { title: "০৮. সংখ্যা বিষয়ক বিবিধ সমস্যাবলি", bookPage: "807-808" },
            ],
          },
          {
            title: "অধ্যায় ০২: ল.সা.গু. ও গ.সা.গু.",
            marksWeight: 1,
            bookPage: "809-814",
            children: [
              { title: "০১. ল.সা.গু. নির্ণয়", bookPage: "809-810" },
              { title: "০২. গ.সা.গু. নির্ণয়", bookPage: "811-812" },
              { title: "০৩. ল.সা.গু. ও গ.সা.গু. এর মিশ্র সমস্যা", bookPage: "813-814" },
            ],
          },
          {
            title: "অধ্যায় ০৩: ঐকিক নিয়ম",
            bookPage: "815-822",
            children: [
              { title: "০১. সাধারণ সমস্যাবলি", bookPage: "815" },
              { title: "০২. কাজ সংক্রান্ত সমস্যাবলি", bookPage: "816-817" },
              { title: "০৩. চৌবাচ্চা ও নল সংক্রান্ত সমস্যা", bookPage: "818" },
              { title: "০৪. গতিবেগ সংক্রান্ত সমস্যা", bookPage: "819-821" },
              { title: "০৫. নৌকা ও স্রোত বিষয়ক সমস্যা", bookPage: "822" },
            ],
          },
          {
            title: "অধ্যায় ০৪: শতকরা",
            marksWeight: 1,
            bookPage: "823-828",
            children: [
              { title: "০১. সাধারণ সমস্যাবলি", bookPage: "823-824" },
              { title: "০২. বণ্টন সংক্রান্ত সমস্যা", bookPage: "825" },
              { title: "০৩. ধারাবাহিক হ্রাস-বৃদ্ধি সংক্রান্ত", bookPage: "826" },
              { title: "০৪. মূল্য হ্রাস-বৃদ্ধিতে ব্যবহার হ্রাস-বৃদ্ধি", bookPage: "827" },
              { title: "০৫. সংখ্যা ও মিশ্রণ সংক্রান্ত সমস্যা", bookPage: "827-828" },
            ],
          },
          {
            title: "অধ্যায় ০৫: সরল ও যৌগিক মুনাফা",
            marksWeight: 1,
            bookPage: "829-834",
            children: [
              { title: "০১. সরল মুনাফা সংক্রান্ত", bookPage: "829-830" },
              { title: "০২. চক্রবৃদ্ধি মুনাফা সংক্রান্ত", bookPage: "831-832" },
              { title: "০৩. সরল ও যৌগিক মুনাফার মিশ্র সমস্যাবলি", bookPage: "833-834" },
            ],
          },
          {
            title: "অধ্যায় ০৬: অনুপাত ও সমানুপাত",
            bookPage: "835-839",
            children: [
              { title: "০১. সমানুপাত, ধারাবাহিক ও মিশ্র অনুপাত", bookPage: "835-836" },
              { title: "০২. বণ্টন সংক্রান্ত সমস্যাবলি", bookPage: "837" },
              { title: "০৩. মিশ্রণ সংক্রান্ত সমস্যাবলি", bookPage: "838" },
              { title: "০৪. বিবিধ সমস্যাবলি", bookPage: "838-839" },
            ],
          },
          {
            title: "অধ্যায় ০৭: লাভ ও ক্ষতি",
            bookPage: "840-845",
            children: [
              { title: "০১. ক্রয়মূল্য ও বিক্রয়মূল্য নির্ণয়", bookPage: "840-841" },
              { title: "০২. লাভ ও ক্ষতি নির্ণয়", bookPage: "842" },
              { title: "০৩. টাকায় ক্রয় ও বিক্রয় সংক্রান্ত", bookPage: "843-845" },
            ],
          },
          {
            title: "অধ্যায় ০৮: বীজগাণিতিক সূত্রাবলি",
            marksWeight: 1,
            bookPage: "846-853",
            children: [
              { title: "০১. সরলমান নির্ণয়", bookPage: "846" },
              { title: "০২. দুই পদের বর্গ", bookPage: "847-848" },
              { title: "০৩. পূর্ণ বর্গ আকারে প্রকাশ", bookPage: "849" },
              { title: "০৪. দুই পদের ঘন", bookPage: "849-850" },
              { title: "০৫. তিন পদের বর্গ ও ঘন", bookPage: "851" },
              { title: "০৬. বিবিধ সমস্যাবলি", bookPage: "852-853" },
            ],
          },
          {
            title: "অধ্যায় ০৯: বহুপদী উৎপাদক",
            marksWeight: 1,
            bookPage: "854-855",
            children: [
              { title: "০১. সূত্র প্রয়োগ করে উৎপাদকে বিশ্লেষণ", bookPage: "854" },
              { title: "০২. মিডল টার্মের সাহায্যে উৎপাদকে বিশ্লেষণ", bookPage: "854" },
              { title: "০৩. ভাগশেষ উপপাদ্যের সাহায্যে উৎপাদকে বিশ্লেষণ", bookPage: "855" },
            ],
          },
          {
            title: "অধ্যায় ১০: সরল ও দ্বিপদী সমীকরণ",
            marksWeight: 1,
            bookPage: "856-864",
            children: [
              { title: "০১. একঘাত ও দ্বিঘাত সমীকরণের সমাধান", bookPage: "856" },
              {
                title: "০২. দ্বিঘাত সমীকরণের মূলের প্রকৃতি ও ক্ষুদ্রতম/বৃহত্তম মান নির্ণয়",
                bookPage: "857",
              },
              { title: "০৩. সরল সহসমীকরণ", bookPage: "858" },
              { title: "০৪. সমীকরণ গঠন করে সমাধান", bookPage: "859-864" },
            ],
          },
          {
            title: "অধ্যায় ১১: অসমতা",
            marksWeight: 1,
            bookPage: "865-868",
            children: [
              { title: "০১. পরমমান সংক্রান্ত সমস্যা", bookPage: "865" },
              { title: "০২. একঘাত অসমতা", bookPage: "866" },
              { title: "০৩. দ্বিঘাত অসমতা", bookPage: "867" },
              { title: "০৪. ভগ্নাংশ আকারের অসমতা", bookPage: "868" },
            ],
          },
          {
            title: "অধ্যায় ১২: সূচক ও লগারিদম",
            marksWeight: 2,
            bookPage: "869-874",
            children: [
              { title: "০১. সূচকীয় সরল", bookPage: "869" },
              { title: "০২. সূচকীয় সমীকরণ", bookPage: "870-871" },
              { title: "০৩. লগের ভিত্তি ও ঘাত নির্ণয়", bookPage: "872" },
              { title: "০৪. লগের সরলীকরণ", bookPage: "873" },
              { title: "০৫. বিবিধ সমস্যাবলি", bookPage: "874" },
            ],
          },
          {
            title: "অধ্যায় ১৩: অনুক্রম ও ধারা",
            marksWeight: 2,
            bookPage: "875-881",
            children: [
              { title: "০১. অনুক্রম সংক্রান্ত", bookPage: "875" },
              { title: "০২. সমান্তর ধারা", bookPage: "876-877" },
              { title: "০৩. ধারার বিভিন্ন সূত্রের সাহায্যে সমষ্টি নির্ণয়", bookPage: "878" },
              { title: "০৪. গুণোত্তর ধারা", bookPage: "879-880" },
              { title: "০৫. বিবিধ সমস্যাবলি", bookPage: "881" },
            ],
          },
          {
            title: "অধ্যায় ১৪: জ্যামিতি",
            marksWeight: 2,
            bookPage: "882-894",
            children: [
              { title: "০১. কোণ ও ত্রিভুজ", bookPage: "882-885" },
              { title: "০২. পিথাগোরাসের উপপাদ্য", bookPage: "886-887" },
              { title: "০৩. চতুর্ভুজের প্রকারভেদ", bookPage: "888-890" },
              { title: "০৪. বৃত্ত সংক্রান্ত উপপাদ্য", bookPage: "891-894" },
            ],
          },
          {
            title: "অধ্যায় ১৫: পরিমিতি",
            marksWeight: 2,
            bookPage: "895-906",
            children: [
              { title: "০১. পরিমিতি - সরলক্ষেত্র", bookPage: "895-903" },
              { title: "০২. পরিমিতি - ঘনবস্তু", bookPage: "904-906" },
            ],
          },
          {
            title: "অধ্যায় ১৬: ত্রিকোণমিতি",
            bookPage: "907-911",
            children: [
              { title: "০১. কোণের মান ও অনুপাত নির্ণয়", bookPage: "907-909" },
              { title: "০২. দূরত্ব ও উচ্চতা বিষয়ক", bookPage: "910-911" },
            ],
          },
          {
            title: "অধ্যায় ১৭: সেটতত্ত্ব ও ভেনচিত্র",
            marksWeight: 1,
            bookPage: "912-916",
            children: [
              { title: "০১. সেট গঠন", bookPage: "912-913" },
              { title: "০২. উপসেট ও পাওয়ার সেট", bookPage: "914" },
              { title: "০৩. ভেনচিত্র", bookPage: "915-916" },
            ],
          },
          {
            title: "অধ্যায় ১৮: বিন্যাস ও সমাবেশ",
            marksWeight: 1,
            bookPage: "917-923",
            children: [
              { title: "০১. বিন্যাস", bookPage: "917-919" },
              { title: "০২. সমাবেশ", bookPage: "920-923" },
            ],
          },
          {
            title: "অধ্যায় ১৯: সম্ভাব্যতা",
            marksWeight: 1,
            bookPage: "924-927",
            children: [
              { title: "০১. সূত্রের সাহায্যে মান নির্ণয়", bookPage: "924" },
              { title: "০২. বিভিন্ন ক্ষেত্রে সম্ভাবনার মান নির্ণয়", bookPage: "925" },
              { title: "০৩. কোনো ঘটনা না ঘটার সম্ভাবনা", bookPage: "926-927" },
            ],
          },
          {
            title: "অধ্যায় ২০: পরিসংখ্যান",
            marksWeight: 1,
            bookPage: "928-930",
            children: [
              { title: "০১. গাণিতিক গড়", bookPage: "928" },
              { title: "০২. গড় বিচ্যুতি ও গুণোত্তর গড়", bookPage: "929" },
              { title: "০৩. মধ্যক ও প্রচুরক সম্পর্কিত সমস্যা", bookPage: "930" },
            ],
          },
          {
            title: "অধ্যায় ২১: বিবিধ",
            bookPage: "931-935",
            children: [
              { title: "০১. স্থানাঙ্ক জ্যামিতি", bookPage: "931-932" },
              { title: "০২. জটিল সংখ্যা", bookPage: "933" },
              { title: "০৩. ফাংশন", bookPage: "933" },
              { title: "০৪. দ্বিপদী বিস্তৃতি", bookPage: "934-935" },
            ],
          },
        ],
      },
      {
        title: "মানসিক দক্ষতা (Mental Ability)",
        marksWeight: 15,
        bookPage: "936-1014",
        children: [
          {
            title: "অধ্যায় ০১: ভাষাগত যৌক্তিক বিচার",
            marksWeight: 3,
            bookPage: "936-956",
            children: [
              { title: "০১. সাংকেতিক বিন্যাস", bookPage: "936-940" },
              { title: "০২. শব্দ গঠন", bookPage: "941-942" },
              { title: "০৩. সাদৃশ্য বিচার", bookPage: "943-944" },
              { title: "০৪. Analogy", bookPage: "945-947" },
              { title: "০৫. বৈসাদৃশ্য বিচার", bookPage: "948-949" },
              { title: "০৬. রক্তের সম্পর্ক", bookPage: "950-951" },
              { title: "০৭. বিশেষত্ব নির্ণয়", bookPage: "952" },
              { title: "০৮. অনুধাবন ক্ষমতা ও সিদ্ধান্ত গ্রহণ", bookPage: "953-956" },
            ],
          },
          {
            title: "অধ্যায় ০২: সমস্যা সমাধান",
            marksWeight: 2,
            bookPage: "957-961",
            children: [
              { title: "০১. ঘড়ি বিষয়ক সমস্যাবলি", bookPage: "957-958" },
              { title: "০২. সাল ও বার নির্ণয়", bookPage: "959-961" },
            ],
          },
          {
            title: "অধ্যায় ০৩: স্থানাঙ্ক সম্পর্ক",
            marksWeight: 3,
            bookPage: "962-979",
            children: [
              { title: "০১. দূরত্ব সম্পর্কিত ধারণা", bookPage: "962-964" },
              { title: "০২. দিক নির্ণয়", bookPage: "965-966" },
              { title: "০৩. সরলরৈখিক এবং চক্রাকার অবস্থান", bookPage: "967" },
              { title: "০৪. চিত্র গণনা", bookPage: "968-969" },
              { title: "০৫. প্রাসঙ্গিক চিত্র বাছাই", bookPage: "970-979" },
            ],
          },
          {
            title: "অধ্যায় ০৪: যান্ত্রিক দক্ষতা",
            marksWeight: 2,
            bookPage: "980-987",
            children: [
              { title: "০১. দর্পণে বস্তুর প্রতিবিম্ব", bookPage: "980" },
              { title: "০২. দর্পণে শব্দের প্রতিবিম্ব", bookPage: "980-981" },
              { title: "০৩. ঘড়ির দর্পণ প্রতিবিম্ব", bookPage: "982" },
              { title: "০৪. পানিতে প্রতিচ্ছবি", bookPage: "983" },
              { title: "০৫. যন্ত্র ও বল", bookPage: "983-987" },
            ],
          },
          {
            title: "অধ্যায় ০৫: বানান ও ভাষা",
            marksWeight: 3,
            bookPage: "988-995",
            children: [
              { title: "০১. শুদ্ধ ও অশুদ্ধ বানান শনাক্তকরণ", bookPage: "988-989" },
              { title: "০২. সমার্থক শব্দ", bookPage: "990" },
              { title: "০৩. বিপরীতার্থক শব্দ", bookPage: "991" },
              { title: "০৪. Spelling", bookPage: "992" },
              { title: "০৫. Synonyms", bookPage: "993" },
              { title: "০৬. Antonyms", bookPage: "994-995" },
            ],
          },
          {
            title: "অধ্যায় ০৬: সংখ্যাগত ক্ষমতা",
            marksWeight: 2,
            bookPage: "996-1013",
            children: [
              { title: "০১. অনুক্রম সম্পর্কিত সমস্যা", bookPage: "996-998" },
              { title: "০২. যুক্তি প্রয়োগ করে সমাধান", bookPage: "999" },
              { title: "০৩. চিত্রে সংখ্যার যৌক্তিক অবস্থান নির্ণয়", bookPage: "1000-1013" },
            ],
          },
          {
            title: "অধ্যায় ০৭: বিবিধ",
            bookPage: "1014",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. ACADEMIC — Official PSC Total: 30 Marks (Science 15 + Computer & IT 15)
  // =========================================================================
  {
    subjectCode: "academic",
    rootMarks: 30,
    children: [
      {
        title: "সাধারণ বিজ্ঞান (General Science)",
        marksWeight: 15,
        bookPage: "643-733",
        children: [
          {
            title: "অধ্যায় ০১: ভৌতবিজ্ঞান",
            marksWeight: 5,
            bookPage: "643-687",
            children: [
              {
                title: "পদার্থবিজ্ঞান",
                marksWeight: 3,
                bookPage: "643-667",
                children: [
                  { title: "০১. ভৌত রাশি ও পরিমাপ", bookPage: "643-645" },
                  { title: "০২. বল, কাজ ও শক্তি", bookPage: "646-649" },
                  { title: "০৩. তাপ ও তাপগতিবিদ্যা", bookPage: "650-651" },
                  { title: "০৪. তরঙ্গ ও শব্দ", bookPage: "652-653" },
                  { title: "০৫. আলোকবিজ্ঞান", bookPage: "654-657" },
                  { title: "০৬. স্থির ও চল তড়িৎ", bookPage: "658-660" },
                  { title: "০৭. চুম্বকত্ব", bookPage: "661-662" },
                  { title: "০৮. নিউক্লিয়ার পদার্থবিজ্ঞান", bookPage: "663" },
                  { title: "০৯. রোগ নির্ণয়ে ব্যবহৃত যন্ত্রপাতি", bookPage: "664-665" },
                  { title: "১০. রোগ নিরাময়ে বিজ্ঞান", bookPage: "666-667" },
                ],
              },
              {
                title: "রসায়ন",
                marksWeight: 2,
                bookPage: "668-687",
                children: [
                  { title: "০১. পদার্থের অবস্থা", bookPage: "668" },
                  { title: "০২. এটমের গঠন", bookPage: "669-670" },
                  { title: "০৩. ধাতু ও অধাতু", bookPage: "671-674" },
                  { title: "০৪. জৈব ও অজৈব যৌগ", bookPage: "675-676" },
                  { title: "০৫. কার্বন ও কার্বনের বহুমুখী ব্যবহার", bookPage: "677" },
                  { title: "০৬. পলিমার", bookPage: "678" },
                  { title: "০৭. রাসায়নিক বিক্রিয়া ও ব্যবহারিক রসায়ন", bookPage: "679" },
                  { title: "০৮. তড়িৎ কোষ", bookPage: "680-681" },
                  { title: "০৯. এসিড, ক্ষার ও লবণ", bookPage: "682-684" },
                  { title: "১০. পরিষ্কারক দ্রব্য (সাবান, ডিটারজেন্ট ও অন্যান্য)", bookPage: "685-687" },
                ],
              },
            ],
          },
          {
            title: "অধ্যায় ০২: জীববিজ্ঞান",
            marksWeight: 5,
            bookPage: "688-716",
            children: [
              { title: "০১. পদার্থের জীববিজ্ঞান বিষয়ক ধর্ম", bookPage: "688" },
              { title: "০২. এনিম্যাল ডাইভারসিটি", bookPage: "689" },
              { title: "০৩. প্লান্ট ডাইভারসিটি", bookPage: "690" },
              { title: "০৪. বোটানিক্যাল ও জুলোজিক্যাল নমেনক্লেচার", bookPage: "690" },
              { title: "০৫. কোষ", bookPage: "691-692" },
              { title: "০৬. কোষ রসায়ন", bookPage: "693" },
              { title: "০৭. টিস্যু", bookPage: "694-695" },
              { title: "০৮. জেনেটিক্স", bookPage: "696-697" },
              { title: "০৯. মাইক্রোবায়োলজি", bookPage: "698" },
              { title: "১০. ভাইরাস", bookPage: "699-700" },
              { title: "১১. ব্যাকটেরিয়া", bookPage: "701" },
              { title: "১২. উদ্ভিদবিজ্ঞান", bookPage: "702-704" },
              { title: "১৩. মানব শারীরতত্ত্ব", bookPage: "705-710" },
              { title: "১৪. খাদ্য ও পুষ্টি", bookPage: "711-716" },
            ],
          },
          {
            title: "অধ্যায় ০৩: আধুনিক বিজ্ঞান",
            marksWeight: 5,
            bookPage: "717-733",
            children: [
              { title: "০১. জ্যোতির্বিজ্ঞান ও আধুনিক পদার্থবিজ্ঞান", bookPage: "717-720" },
              { title: "০২. ভূ-বিজ্ঞান, বায়ুমণ্ডল ও প্রাকৃতিক দুর্যোগ", bookPage: "721" },
              { title: "০৩. বারিমণ্ডল", bookPage: "722-724" },
              { title: "০৪. সামুদ্রিক জীবন ও ফলিত জীববিজ্ঞান", bookPage: "725" },
              { title: "০৫. চিকিৎসাবিজ্ঞান ও জনস্বাস্থ্য", bookPage: "726-729" },
              { title: "০৬. ইলেক্ট্রনিক্স ও প্রযুক্তি", bookPage: "730-733" },
            ],
          },
        ],
      },
      {
        title: "কম্পিউটার ও তথ্য প্রযুক্তি (Computer & IT)",
        marksWeight: 15,
        bookPage: "734-798",
        children: [
          {
            title: "অধ্যায় ০১: কম্পিউটারের মৌলিক ধারণা, ইতিহাস ও প্রয়োগ",
            marksWeight: 2,
            bookPage: "734-742",
            children: [
              { title: "০১. কম্পিউটারের প্রাথমিক ধারণা", bookPage: "734" },
              { title: "০২. কম্পিউটারের ইতিহাস", bookPage: "735" },
              { title: "০৩. কম্পিউটারের প্রকারভেদ", bookPage: "736-737" },
              { title: "০৪. এমবেডেড কম্পিউটার", bookPage: "738" },
              { title: "০৫. কোয়ান্টাম কম্পিউটার", bookPage: "738" },
              { title: "০৬. কম্পিউটারের প্রজন্মসমূহ", bookPage: "738" },
              { title: "০৭. দৈনন্দিন জীবনে কম্পিউটার", bookPage: "739" },
              { title: "০৮. মাল্টিমিডিয়া", bookPage: "740-742" },
            ],
          },
          {
            title: "অধ্যায় ০২: কম্পিউটার অঙ্গসংগঠন, মেমোরি ও পেরিফেরালস",
            marksWeight: 3,
            bookPage: "743-752",
            children: [
              { title: "০১. কম্পিউটারের অঙ্গসংগঠন", bookPage: "743" },
              { title: "০২. কেন্দ্রীয় প্রক্রিয়াকরণ অংশ (CPU)", bookPage: "743" },
              { title: "০৩. কম্পিউটার পেরিফেরালস", bookPage: "744-747" },
              { title: "০৪. কম্পিউটার মেমোরি", bookPage: "748-752" },
            ],
          },
          {
            title: "অধ্যায় ০৩: কম্পিউটার সংখ্যা পদ্ধতি ও লজিক গেইট",
            marksWeight: 2,
            bookPage: "753-760",
            children: [
              { title: "০১. কম্পিউটারের সংখ্যা পদ্ধতি", bookPage: "753" },
              { title: "০২. সংখ্যা পদ্ধতির রূপান্তর", bookPage: "753-755" },
              { title: "০৩. লজিক গেইট", bookPage: "756-760" },
            ],
          },
          {
            title: "অধ্যায় ০৪: কম্পিউটার প্রোগ্রামিং, সফটওয়্যার ও অপারেটিং সিস্টেম",
            marksWeight: 2,
            bookPage: "761-768",
            children: [
              { title: "০১. কম্পিউটার প্রোগ্রামিং", bookPage: "761" },
              { title: "০২. অনুবাদক প্রোগ্রাম", bookPage: "762-763" },
              { title: "০৩. সফটওয়্যার", bookPage: "764" },
              { title: "০৪. অপারেটিং সিস্টেম", bookPage: "765-766" },
              { title: "০৫. ম্যালওয়্যার", bookPage: "767-768" },
            ],
          },
          {
            title: "অধ্যায় ০৫: ডেটাবেজ ম্যানেজমেন্ট সিস্টেম",
            marksWeight: 1,
            bookPage: "769-773",
            children: [
              { title: "০১. ডেটাবেজ", bookPage: "769" },
              { title: "০২. ডেটাবেজ সিস্টেম", bookPage: "770-773" },
            ],
          },
          {
            title: "অধ্যায় ০৬: কমিউনিকেশন সিস্টেম",
            marksWeight: 2,
            bookPage: "774-783",
            children: [
              { title: "০১. ডেটা কমিউনিকেশন", bookPage: "774-777" },
              { title: "০২. কম্পিউটার নেটওয়ার্ক", bookPage: "778-779" },
              { title: "০৩. সেলুলার ডেটা নেটওয়ার্ক", bookPage: "780-783" },
            ],
          },
          {
            title: "অধ্যায় ০৭: ইন্টারনেট",
            marksWeight: 2,
            bookPage: "784-789",
            children: [
              { title: "০১. ইন্টারনেট", bookPage: "784-786" },
              { title: "০২. ক্লাউড কম্পিউটিং", bookPage: "787" },
              { title: "০৩. চতুর্থ শিল্পবিপ্লবের প্রযুক্তিসমূহ", bookPage: "787-789" },
            ],
          },
          {
            title: "অধ্যায় ০৮: দৈনন্দিন জীবনে ব্যবহৃত তথ্য প্রযুক্তি",
            marksWeight: 1,
            bookPage: "790-798",
            children: [
              { title: "০১. দৈনন্দিন জীবনে ব্যবহৃত তথ্য ও যোগাযোগ প্রযুক্তি", bookPage: "790" },
              { title: "০২. ই-কমার্স", bookPage: "791" },
              { title: "০৩. নিত্য প্রয়োজনীয় কম্পিউটিং প্রযুক্তি", bookPage: "792" },
              { title: "০৪. সোশ্যাল নেটওয়ার্ক", bookPage: "792-793" },
              { title: "০৫. সাইবার ক্রাইম ও নিরাপত্তা", bookPage: "794" },
              { title: "০৬. তথ্য প্রযুক্তির বড় প্রতিষ্ঠানসমূহ", bookPage: "795-798" },
            ],
          },
        ],
      },
    ],
  },
];
