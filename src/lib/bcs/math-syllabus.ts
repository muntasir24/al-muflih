/**
 * Official 53rd BCS Pioneer Syllabus (Strategy/53rdBCSPioneerSyllabus1a.pdf, page 6)
 * "গাণিতিক যুক্তি" (17 lectures) + "মানসিক দক্ষতা" (5 lectures).
 * Every sub-topic is mapped to the study week(s) that teach it, plus a keyword that
 * MUST appear in those weeks' curriculum text (enforced by math.test.ts).
 */

export type SyllabusGroup = "math" | "ma";

export interface OfficialSyllabusTopic {
  id: string; // <= 30 chars (stored as JSON key in week progress)
  group: SyllabusGroup;
  lecture: number;
  topicBn: string;
  topicEn: string;
  weeks: number[];
  keyword: string; // case-insensitive, must appear in one mapped week's text
}

export interface OfficialSyllabusLecture {
  group: SyllabusGroup;
  lecture: number;
  titleBn: string;
}

export const OFFICIAL_SYLLABUS_LECTURES: readonly OfficialSyllabusLecture[] = [
  { group: "math", lecture: 1, titleBn: "বাস্তব সংখ্যা ও জটিল সংখ্যা, ল.সা.গু ও গ.সা.গু" },
  { group: "math", lecture: 2, titleBn: "ভগ্নাংশ, অনুপাত ও সমানুপাত, শতকরা" },
  { group: "math", lecture: 3, titleBn: "ঐকিক নিয়ম, লাভ-ক্ষতি" },
  { group: "math", lecture: 4, titleBn: "পাটিগাণিতিক সরলীকরণ, সরল ও যৌগিক মুনাফা" },
  { group: "math", lecture: 5, titleBn: "বীজগাণিতিক সূত্রাবলি, বীজগাণিতিক সরলীকরণ" },
  { group: "math", lecture: 6, titleBn: "সরল সহসমীকরণ, সরল ও দ্বিপদী সমীকরণ, দ্বিঘাত সমীকরণ, দুই ও তিন চলকবিশিষ্ট সমীকরণ" },
  { group: "math", lecture: 7, titleBn: "উৎপাদকে বিশ্লেষণ, দ্বিপদী বিস্তৃতি, অসমতা" },
  { group: "math", lecture: 8, titleBn: "অনুক্রম, সমান্তর ও গুণোত্তর ধারা" },
  { group: "math", lecture: 9, titleBn: "সূচক ও লগারিদম এবং তাদের ফাংশনসমূহ" },
  { group: "math", lecture: 10, titleBn: "বিন্যাস, সমাবেশ" },
  { group: "math", lecture: 11, titleBn: "সেট তত্ত্ব ও ভেনচিত্র, সম্ভাব্যতা" },
  { group: "math", lecture: 12, titleBn: "স্থানাঙ্ক জ্যামিতি, পরিসংখ্যান" },
  { group: "math", lecture: 13, titleBn: "ত্রিকোণমিতিক অনুপাত, দূরত্ব ও উচ্চতা নির্ণয়" },
  { group: "math", lecture: 14, titleBn: "পরিমিতি: সমতল ও ক্ষেত্রফল সংক্রান্ত সমস্যা" },
  { group: "math", lecture: 15, titleBn: "পরিমিতি: ঘনবস্তু সংক্রান্ত সমস্যা" },
  { group: "math", lecture: 16, titleBn: "রেখা, কোণ, ত্রিভুজ সংক্রান্ত উপপাদ্য ও পিথাগোরাসের উপপাদ্য" },
  { group: "math", lecture: 17, titleBn: "বৃত্ত ও চতুর্ভুজ সংক্রান্ত উপপাদ্য" },
  { group: "ma", lecture: 1, titleBn: "যান্ত্রিক দক্ষতা" },
  { group: "ma", lecture: 2, titleBn: "স্থানাঙ্ক সম্পর্ক" },
  { group: "ma", lecture: 3, titleBn: "সংখ্যাগত ক্ষমতা" },
  { group: "ma", lecture: 4, titleBn: "ভাষাগত যৌক্তিক বিচার, বানান ও ভাষা" },
  { group: "ma", lecture: 5, titleBn: "সমস্যা সমাধান" },
];

export const OFFICIAL_SYLLABUS_TOPICS: readonly OfficialSyllabusTopic[] = [
  // ===================== গাণিতিক যুক্তি =====================
  { id: "syl_m01_real", group: "math", lecture: 1, topicBn: "বাস্তব সংখ্যা", topicEn: "Real numbers", weeks: [9], keyword: "Real Numbers" },
  { id: "syl_m01_complex", group: "math", lecture: 1, topicBn: "জটিল সংখ্যা", topicEn: "Complex numbers", weeks: [9], keyword: "Complex Numbers" },
  { id: "syl_m01_lcmgcd", group: "math", lecture: 1, topicBn: "ল.সা.গু ও গ.সা.গু", topicEn: "LCM & GCD", weeks: [10], keyword: "LCM/GCD" },
  { id: "syl_m02_fraction", group: "math", lecture: 2, topicBn: "ভগ্নাংশ", topicEn: "Fractions", weeks: [1, 2], keyword: "Fractions" },
  { id: "syl_m02_ratio", group: "math", lecture: 2, topicBn: "অনুপাত ও সমানুপাত", topicEn: "Ratio & proportion", weeks: [2, 3, 9], keyword: "Proportion" },
  { id: "syl_m02_percent", group: "math", lecture: 2, topicBn: "শতকরা", topicEn: "Percentage", weeks: [2], keyword: "Percentage" },
  { id: "syl_m03_unitary", group: "math", lecture: 3, topicBn: "ঐকিক নিয়ম", topicEn: "Unitary method", weeks: [3], keyword: "Unitary" },
  { id: "syl_m03_profit", group: "math", lecture: 3, topicBn: "লাভ-ক্ষতি", topicEn: "Profit & loss", weeks: [3], keyword: "Profit" },
  { id: "syl_m04_simplify", group: "math", lecture: 4, topicBn: "পাটিগাণিতিক সরলীকরণ", topicEn: "Arithmetic simplification", weeks: [2], keyword: "Arithmetic Simplification" },
  { id: "syl_m04_interest", group: "math", lecture: 4, topicBn: "সরল ও যৌগিক মুনাফা", topicEn: "Simple & compound interest", weeks: [4], keyword: "Compound" },
  { id: "syl_m05_formula", group: "math", lecture: 5, topicBn: "বীজগাণিতিক সূত্রাবলি", topicEn: "Algebraic formulas / identities", weeks: [5, 11], keyword: "identities" },
  { id: "syl_m05_algsimp", group: "math", lecture: 5, topicBn: "বীজগাণিতিক সরলীকরণ", topicEn: "Algebraic simplification", weeks: [5], keyword: "algebraic fractions" },
  { id: "syl_m06_simul", group: "math", lecture: 6, topicBn: "সরল সহসমীকরণ", topicEn: "Simple simultaneous equations", weeks: [6, 15], keyword: "Simultaneous" },
  { id: "syl_m06_binom_eq", group: "math", lecture: 6, topicBn: "সরল ও দ্বিপদী সমীকরণ", topicEn: "Simple & binomial equations", weeks: [14, 15], keyword: "Binomial Equations" },
  { id: "syl_m06_quad", group: "math", lecture: 6, topicBn: "দ্বিঘাত সমীকরণ", topicEn: "Quadratic equations", weeks: [14, 30], keyword: "Quadratic" },
  { id: "syl_m06_three_var", group: "math", lecture: 6, topicBn: "দুই ও তিন চলকবিশিষ্ট সমীকরণ", topicEn: "Two- & three-variable equations", weeks: [15], keyword: "Three-Variable" },
  { id: "syl_m07_factor", group: "math", lecture: 7, topicBn: "উৎপাদকে বিশ্লেষণ", topicEn: "Factorization", weeks: [12], keyword: "Factorization" },
  { id: "syl_m07_binomial", group: "math", lecture: 7, topicBn: "দ্বিপদী বিস্তৃতি", topicEn: "Binomial expansion", weeks: [32], keyword: "Binomial Expansion" },
  { id: "syl_m07_ineq", group: "math", lecture: 7, topicBn: "অসমতা", topicEn: "Inequalities", weeks: [31], keyword: "Inequalities" },
  { id: "syl_m08_ap_gp", group: "math", lecture: 8, topicBn: "অনুক্রম, সমান্তর ও গুণোত্তর ধারা", topicEn: "Sequence, AP & GP", weeks: [18, 32], keyword: "Progression" },
  { id: "syl_m09_exp", group: "math", lecture: 9, topicBn: "সূচক ও তার ফাংশন", topicEn: "Exponents & exponential function", weeks: [16, 32], keyword: "Exponents" },
  { id: "syl_m09_log", group: "math", lecture: 9, topicBn: "লগারিদম ও তার ফাংশন", topicEn: "Logarithms & log function", weeks: [17, 32], keyword: "Logarithms" },
  { id: "syl_m10_permcomb", group: "math", lecture: 10, topicBn: "বিন্যাস ও সমাবেশ", topicEn: "Permutation & combination", weeks: [34], keyword: "Permutations" },
  { id: "syl_m11_sets", group: "math", lecture: 11, topicBn: "সেট তত্ত্ব", topicEn: "Set theory", weeks: [19], keyword: "Sets" },
  { id: "syl_m11_venn", group: "math", lecture: 11, topicBn: "ভেনচিত্র", topicEn: "Venn diagrams", weeks: [20], keyword: "Venn" },
  { id: "syl_m11_prob", group: "math", lecture: 11, topicBn: "সম্ভাব্যতা", topicEn: "Probability", weeks: [34], keyword: "Probability" },
  { id: "syl_m12_coord", group: "math", lecture: 12, topicBn: "স্থানাঙ্ক জ্যামিতি", topicEn: "Coordinate geometry", weeks: [33], keyword: "Coordinate Geometry" },
  { id: "syl_m12_stats", group: "math", lecture: 12, topicBn: "পরিসংখ্যান", topicEn: "Statistics", weeks: [26], keyword: "Statistics" },
  { id: "syl_m13_trig", group: "math", lecture: 13, topicBn: "ত্রিকোণমিতিক অনুপাত", topicEn: "Trigonometric ratios", weeks: [27], keyword: "Trigonometric Ratios" },
  { id: "syl_m13_height", group: "math", lecture: 13, topicBn: "দূরত্ব ও উচ্চতা নির্ণয়", topicEn: "Distance & height", weeks: [28], keyword: "Distance & Height" },
  { id: "syl_m14_plane", group: "math", lecture: 14, topicBn: "সমতল পরিমিতি ও ক্ষেত্রফল", topicEn: "Plane mensuration & area", weeks: [24], keyword: "Plane Mensuration" },
  { id: "syl_m15_solid", group: "math", lecture: 15, topicBn: "ঘনবস্তুর পরিমিতি", topicEn: "Solid mensuration", weeks: [25], keyword: "Solid Mensuration" },
  { id: "syl_m16_lines", group: "math", lecture: 16, topicBn: "রেখা, কোণ ও ত্রিভুজের উপপাদ্য", topicEn: "Line, angle & triangle theorems", weeks: [21], keyword: "Lines, Angles, Triangles" },
  { id: "syl_m16_pythag", group: "math", lecture: 16, topicBn: "পিথাগোরাসের উপপাদ্য", topicEn: "Pythagoras theorem", weeks: [7, 23], keyword: "Pythagoras" },
  { id: "syl_m17_circle", group: "math", lecture: 17, topicBn: "বৃত্ত সংক্রান্ত উপপাদ্য", topicEn: "Circle theorems", weeks: [22], keyword: "Circles" },
  { id: "syl_m17_quad", group: "math", lecture: 17, topicBn: "চতুর্ভুজ সংক্রান্ত উপপাদ্য", topicEn: "Quadrilateral theorems", weeks: [7, 22], keyword: "quadrilateral" },

  // ===================== মানসিক দক্ষতা =====================
  { id: "syl_a01_mirror", group: "ma", lecture: 1, topicBn: "দর্পণ ও পানিতে প্রতিবিম্ব", topicEn: "Mirror & water image", weeks: [5], keyword: "Water Image" },
  { id: "syl_a01_force", group: "ma", lecture: 1, topicBn: "বল বিভাজন নীতি", topicEn: "Force division principle", weeks: [27], keyword: "Force Division" },
  { id: "syl_a01_machines", group: "ma", lecture: 1, topicBn: "সরল যন্ত্র ও জটিল যন্ত্র", topicEn: "Simple & complex machines", weeks: [28], keyword: "Complex Machines" },
  { id: "syl_a01_parts", group: "ma", lecture: 1, topicBn: "যন্ত্রাংশ ও সরঞ্জাম", topicEn: "Machine parts & tools", weeks: [28], keyword: "Parts & Tools" },
  { id: "syl_a02_coordsys", group: "ma", lecture: 2, topicBn: "স্থানাঙ্ক ব্যবস্থা", topicEn: "Coordinate system", weeks: [21], keyword: "Coordinate System" },
  { id: "syl_a02_count", group: "ma", lecture: 2, topicBn: "চিত্র গণনা", topicEn: "Figure counting", weeks: [21], keyword: "Counting" },
  { id: "syl_a02_select", group: "ma", lecture: 2, topicBn: "প্রাসঙ্গিক চিত্র বাছাই", topicEn: "Relevant figure selection", weeks: [24], keyword: "Relevant-Figure" },
  { id: "syl_a03_sequence", group: "ma", lecture: 3, topicBn: "অনুক্রম সম্পর্কিত সমস্যা", topicEn: "Sequence problems", weeks: [2], keyword: "Number Series" },
  { id: "syl_a03_sumseries", group: "ma", lecture: 3, topicBn: "ধারার সমষ্টি নির্ণয়", topicEn: "Sum of series", weeks: [18], keyword: "sum of series" },
  { id: "syl_a03_figpos", group: "ma", lecture: 3, topicBn: "চিত্রে সংখ্যার যৌক্তিক অবস্থান", topicEn: "Logical position of numbers in figures", weeks: [15], keyword: "logical position" },
  { id: "syl_a03_fracdec", group: "ma", lecture: 3, topicBn: "ভগ্নাংশ, দশমিক ও অনুপাত", topicEn: "Fractions, decimals & ratio", weeks: [14], keyword: "fractions & decimals" },
  { id: "syl_a03_roots", group: "ma", lecture: 3, topicBn: "বর্গমূল ও ঘনমূল নির্ণয়", topicEn: "Square & cube root", weeks: [14], keyword: "cube root" },
  { id: "syl_a03_numconcept", group: "ma", lecture: 3, topicBn: "সংখ্যার ধারণা", topicEn: "Number concepts", weeks: [14], keyword: "number concepts" },
  { id: "syl_a03_equation", group: "ma", lecture: 3, topicBn: "সমীকরণ সম্পর্কিত সমস্যা", topicEn: "Equation-based problems", weeks: [15], keyword: "equation-based" },
  { id: "syl_a04_coding", group: "ma", lecture: 4, topicBn: "সাংকেতিক বিন্যাস", topicEn: "Coding–decoding", weeks: [4], keyword: "Coding" },
  { id: "syl_a04_wordform", group: "ma", lecture: 4, topicBn: "শব্দ ও বাক্য গঠন", topicEn: "Word & sentence formation", weeks: [17], keyword: "sentence formation" },
  { id: "syl_a04_meaning", group: "ma", lecture: 4, topicBn: "ভাবার্থ অনুধাবন ও সঠিক শব্দ", topicEn: "Meaning comprehension & correct word", weeks: [20], keyword: "correct-word" },
  { id: "syl_a04_similar", group: "ma", lecture: 4, topicBn: "সাদৃশ্য ও বৈসাদৃশ্য বিচার", topicEn: "Similarity & difference (analogy)", weeks: [3], keyword: "Analogies" },
  { id: "syl_a04_blood", group: "ma", lecture: 4, topicBn: "রক্তের সম্পর্ক", topicEn: "Blood relations", weeks: [6], keyword: "Blood Relations" },
  { id: "syl_a04_special", group: "ma", lecture: 4, topicBn: "বিশেষত্ব নির্ণয়", topicEn: "Speciality determination", weeks: [13], keyword: "Speciality" },
  { id: "syl_a04_decision", group: "ma", lecture: 4, topicBn: "সিদ্ধান্ত গ্রহণ ও বিচার দক্ষতা", topicEn: "Decision making & judgment", weeks: [13, 31], keyword: "Decision making" },
  { id: "syl_a04_banan", group: "ma", lecture: 4, topicBn: "আধুনিক বাংলা বানান ও শনাক্তকরণ", topicEn: "Modern Bangla spelling", weeks: [16], keyword: "Pramit Banan" },
  { id: "syl_a04_spelling", group: "ma", lecture: 4, topicBn: "Spelling ও বাক্য প্রকরণ", topicEn: "English spelling & sentence types", weeks: [19], keyword: "sentence classification" },
  { id: "syl_a04_synant", group: "ma", lecture: 4, topicBn: "সমার্থক ও বিপরীতার্থক শব্দ", topicEn: "Synonyms & antonyms", weeks: [20], keyword: "synonyms/antonyms" },
  { id: "syl_a05_clock", group: "ma", lecture: 5, topicBn: "ঘড়ি বিষয়ক অভীক্ষা", topicEn: "Clock problems", weeks: [8], keyword: "Clocks" },
  { id: "syl_a05_calendar", group: "ma", lecture: 5, topicBn: "বার ও তারিখ নির্ণয়", topicEn: "Day & date (calendar)", weeks: [8], keyword: "Calendars" },
  { id: "syl_a05_boat", group: "ma", lecture: 5, topicBn: "নৌকা ও স্রোত", topicEn: "Boat & stream", weeks: [10], keyword: "Boat" },
  { id: "syl_a05_pipe", group: "ma", lecture: 5, topicBn: "নল ও চৌবাচ্চা", topicEn: "Pipes & cisterns", weeks: [10], keyword: "Pipes" },
  { id: "syl_a05_work", group: "ma", lecture: 5, topicBn: "সময় ও কাজ", topicEn: "Time & work", weeks: [10], keyword: "Time & Work" },
  { id: "syl_a05_percent", group: "ma", lecture: 5, topicBn: "শতকরা ও ঐকিক", topicEn: "Percentage & unitary", weeks: [2, 3], keyword: "Unitary" },
  { id: "syl_a05_geom", group: "ma", lecture: 5, topicBn: "জ্যামিতিক সমস্যা", topicEn: "Geometric problems", weeks: [23], keyword: "Geometric problems" },
] as const;
