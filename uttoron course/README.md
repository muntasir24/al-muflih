# উত্তরণ (Uttoron) — 53rd BCS Pioneer Batch (1-Year Full Course)

> **Folder Purpose:** Living registry for all uploaded **Uttoron 53rd BCS Pioneer Batch** routine PDFs, cross-mapped directly to **`বিসিএস প্রিলি ডাইজেস্ট`** (`pp. 03–1038`) and synced into **Al-Muflih** (`/syllabus` & `/exams`).

---

## 1. Course Rules & Exam Format (`53rdBCSPioneerFullP01a.pdf`)

- **Start Date:** `30.12.2026` (`৩০.১২.২৬`, বুধবার / Wednesday) — **`বাংলা সাহিত্য-০১` (`BL-01`)**
- **Live Classes:** **Sunday, Tuesday, Wednesday @ 7:00 PM** (`রবি, মঙ্গল, বুধবার সন্ধ্যা ৭:০০ টায়`)
- **Daily Practice Exam:** Post-lecture day **`08:00 AM – next day 08:00 AM`** (`20 MCQs · 20 Marks · 12 Mins`)
- **Weekly Live Exam:** Every **Thursday `08:00 AM – Friday 08:00 AM`** (`50 MCQs · 50 Marks · 25 Mins` on the week's 3 lectures)
- **Monthly Live Exam - 01:** **`11.02.2027` (Thursday)** (`100 MCQs · 100 Marks · 60 Mins` covering all 18 Part-01 lectures)
- **Negative Marking Rule:** **`-0.50` per wrong answer** (official 50th+ BCS & Uttoron rule)
  - **Skip** 4-option blind guesses ($EV = -0.125$) and 3-option guesses ($EV = 0.00$, high variance).
  - **Take** 100% certain answers ($EV = +1.00$) and genuine 50/50 two-option eliminations ($EV = +0.25$).

---

## 2. Uploaded Parts Registry

| Part | PDF File | Date Span | Coverage | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Part-01** | `53rdBCSPioneerFullP01a.pdf` | `30.12.2026 – 11.02.2027` | 18 Lectures + 6 Weekly + 1 Monthly Exam | **Active & Synced in Al-Muflih** |
| **Part-02** | *(Upload next PDF here)* | `Mid Feb 2027 – ...` | Pending upload | Upcoming |
| **Part-03** | *(Upload next PDF here)* | `...` | Pending upload | Upcoming |
| **Part-04** | *(Upload next PDF here)* | `...` | Pending upload | Upcoming |
| **Part-05** | *(Upload next PDF here)* | `...` | Pending upload | Upcoming |
| **Part-06** | *(Upload next PDF here)* | `...` | Pending upload | Upcoming |
| **Part-07** | *(Upload next PDF here)* | `...` | Pending upload | Upcoming |
| **Part-08** | *(Upload next PDF here)* | `...` | Pending upload | Upcoming |

### How to Plug In Future Parts (Part-02 .. Part-08)
1. Drop the new Uttoron routine PDF into `d:\al-muflih\uttoron course\`.
2. Add a new blueprint file (e.g., `src/lib/uttoron/part2-blueprint.ts`) following `UttoronPartBlueprint` in `src/lib/uttoron/types.ts`.
3. Register it inside `ALL_UTTORON_PARTS` in `src/lib/uttoron/part1-blueprint.ts` (or a central `index.ts`).
4. Update the Uploaded Parts Registry table and schedule section in this `README.md`.

---

## 3. Part-01 Master Schedule & `বিসিএস প্রিলি ডাইজেস্ট` Cross-Walk

> **4-Stage Loop per Lecture:** `1. Digest Pre-Read` → `2. 7:00 PM Live Class` → `3. Daily 20-MCQ Exam` → `4. FSRS Encode (15–25 cards/day cap)`

| Date & Day | Code | Subject & Verbatim Uttoron Syllabus (+ Memorizing Part) | `বিসিএস প্রিলি ডাইজেস্ট` Pages | Cognitive Triage | Written Bridge Tie-In |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **30.12.26** (Wed) | **BL-01** | **বাংলা সাহিত্য-০১:** যুগবিভাগ, প্রাচীন যুগ (চর্যাপদ), মধ্যযুগ (শ্রীকৃষ্ণকীর্তন, মঙ্গলকাব্য, বৈষ্ণব পদাবলি, জীবনী সাহিত্য) | **pp. 104–115** | High-SRS (60%) | ১টি প্রাচীন/মধ্যযুগীয় কাব্যবৈশিষ্ট্য সংক্ষিপ্ত টীকা |
| **31.12.26** (Thu) | **WLE-01** | **Daily BL-01 (20)** + **Weekly Live Exam-01 (50 MCQs, 25m, -0.50)** on `BL-01` | pp. 104–115 | Error-Log Audit | 4-category mistake review |
| **03.01.27** (Sun) | **BA-01** | **বাংলাদেশ বিষয়াবলি-০১:** প্রাচীন যুগ ও মধ্যযুগ (সুলতানী ও মুঘল আমল পর্যন্ত) | **pp. 370–378** | High-SRS (76%) | সুলতানি ও মুঘল বাংলার শাসনকাঠামো ১০-লাইন নোট |
| **05.01.27** (Tue) | **EL-01** | **English Literature-01:** Old English to Renaissance Period (+ Literary Terms foundation) | **pp. 325–341** | High-SRS (63%) | 3 Shakespearean quotes + literary term definitions |
| **06.01.27** (Wed) | **MR-01** | **গাণিতিক যুক্তি-০১:** বাস্তব সংখ্যা, ল.সা.গু ও গ.সা.গু | **pp. 799–814** | Procedural Drill-First (15% SRS) | ৫টি মৌলিক ও ল.সা.গু/গ.সা.গু লিখিত ধাপে সমাধান |
| **07.01.27** (Thu) | **WLE-02** | **Daily MR-01 (20)** + **Weekly Live Exam-02 (50 MCQs, 25m, -0.50)** on `BA-01, EL-01, MR-01` | pp. 370–378, 325–341, 799–814 | Error-Log Audit | Parallel Universe on weak options |
| **10.01.27** (Sun) | **IA-01** | **আন্তর্জাতিক বিষয়াবলি-০১:** বৈশ্বিক ইতিহাস (প্রাচীন সভ্যতা, বিপ্লব ও যুদ্ধবিগ্রহ, ১ম ও ২য় বিশ্বযুদ্ধ, স্নায়ুযুদ্ধ, উপনিবেশ ও চুক্তিসমূহ), বিভিন্ন মতবাদ | **pp. 496–500, 548–563** | Hybrid + SRS (64%) | স্নায়ুযুদ্ধ ও প্রধান আন্তর্জাতিক চুক্তির কারণ-ফলাফল ছক |
| **12.01.27** (Tue) | **EG-01** | **English Language-01:** Parts of Speech, Noun, Determiner, Number, Gender; *Memorizing:* Preposition (A–C), Idioms & Phrases (A–C), Spelling | **pp. 219–230, 248–250, 288–291, 306–308** | Hybrid Rule + High-SRS Vocab | 10-sentence Bangla → English translation using A–C idioms |
| **13.01.27** (Wed) | **MR-02** | **গাণিতিক যুক্তি-০২:** শতকরা, লাভ-ক্ষতি | **pp. 823–828, 840–845** | Procedural Drill-First | ৫টি শতকরা ও লাভ-ক্ষতির লিখিত অঙ্ক (Written format) |
| **14.01.27** (Thu) | **WLE-03** | **Daily MR-02 (20)** + **Weekly Live Exam-03 (50 MCQs, 25m, -0.50)** on `IA-01, EG-01, MR-02` | pp. 496–500, 548–563, 219–230, 823–845 | Error-Log Audit | Contrastive rule cards for errors |
| **17.01.27** (Sun) | **BG-01** | **বাংলা ব্যাকরণ-০১:** ভাষা ও বাংলা ভাষা, ব্যাকরণ, ধ্বনিতত্ত্ব, ধ্বনির পরিবর্তন; *মুখস্থ অংশ:* সমার্থক শব্দ ও বাগধারা | **pp. 03–16, 81–85, 88–93** | Hybrid Rule + High-SRS Vocab | ৫টি বাংলা ভাবসম্প্রসারণ/অনুবাদ বাক্যে বাগধারা প্রয়োগ |
| **19.01.27** (Tue) | **BA-02** | **বাংলাদেশ বিষয়াবলি-০২:** ইউরোপীয়দের আগমন ও ব্রিটিশ শাসন, সংস্কার ও আন্দোলনসমূহ | **pp. 379–386** | High-SRS (76%) | সিপাহী বিদ্রোহ ও বঙ্গভঙ্গের বিশ্লেষণাত্মক ১৫-লাইন আউটলাইন |
| **20.01.27** (Wed) | **GS-01** | **সাধারণ বিজ্ঞান-০১:** জীববিজ্ঞান-০১ (মৌলিক বিষয়সমূহ, উদ্ভিদবিজ্ঞান ও প্রাণিবিজ্ঞান) | **pp. 688–704** | High-SRS (73%) | কোষ ও উদ্ভিদ-প্রাণি পার্থক্য ৫টি সংক্ষিপ্ত লিখিত প্রশ্ন |
| **21.01.27** (Thu) | **WLE-04** | **Daily GS-01 (20)** + **Weekly Live Exam-04 (50 MCQs, 25m, -0.50)** on `BG-01, BA-02, GS-01` | pp. 03–16, 379–386, 688–704 | Error-Log Audit | Leech check & contrastive cards |
| **24.01.27** (Sun) | **MR-03** | **গাণিতিক যুক্তি-০৩:** সরল ও যৌগিক মুনাফা, ঐকিক নিয়ম, অনুপাত-সমানুপাত | **pp. 815–822, 829–839** | Procedural Drill-First | ৫টি সরল/চক্রবৃদ্ধি মুনাফা ও অনুপাতের লিখিত সমাধান |
| **26.01.27** (Tue) | **EG-02** | **English Language-02:** Pronoun, Verb (Finite & Non-Finite: Infinitive, Participle, Gerund); *Memorizing:* Preposition (D–F), Idioms (D–G), Group Verbs | **pp. 231–244, 250–252, 308–310** | Hybrid Rule + High-SRS Vocab | 10-sentence English → Bangla comprehension & précis drills |
| **27.01.27** (Wed) | **BL-02** | **বাংলা সাহিত্য-০২:** মধ্যযুগ (অনুবাদ, রোমান্টিক প্রণয়োপাখ্যান, আরাকান রাজসভা, নাথ, মর্সিয়া, লোকসাহিত্য, শায়ের, কবিওয়ালা ও পুঁথি সাহিত্য) | **pp. 114–118** | High-SRS (60%) | আরাকান রাজসভার কবিদের তুলনামূলক ছক (আলাওল বনাম দৌলত কাজী) |
| **28.01.27** (Thu) | **WLE-05** | **Daily BL-02 (20)** + **Weekly Live Exam-05 (50 MCQs, 25m, -0.50)** on `MR-03, EG-02, BL-02` | pp. 815–839, 231–244, 114–118 | Error-Log Audit | Contrastive poet-work disambiguation |
| **31.01.27** (Sun) | **IA-02** | **আন্তর্জাতিক বিষয়াবলি-০২:** মহাদেশ পরিচিতি (এশিয়া ও আফ্রিকা), ভূ-রাজনীতি (দক্ষিণ এশিয়া, মধ্যপ্রাচ্য, দূরপ্রাচ্য, দক্ষিণ-পূর্ব এশিয়া, মধ্য এশিয়া, ককেশাস ও আফ্রিকা) | **pp. 501–522, 541–545** | Hybrid Map + SRS (64%) | দক্ষিণ এশিয়া ও মধ্যপ্রাচ্যের ভূ-রাজনৈতিক সংকটের Written নোট |
| **02.02.27** (Tue) | **GS-02** | **সাধারণ বিজ্ঞান-০২:** জীববিজ্ঞান-০২ (মানবদেহ, রোগব্যাধি ও চিকিৎসা, খাদ্য ও পুষ্টি) | **pp. 705–716, 726–729** | High-SRS (73%) | ভিটামিন-রোগ ও মানবদেহ তন্ত্রের চিত্র ও তুলনামূলক ছক |
| **03.02.27** (Wed) | **BG-02** | **বাংলা ব্যাকরণ-০২:** ণ-ত্ব ও ষ-ত্ব বিধান, বানান ও বাক্য শুদ্ধিকরণ, সন্ধি; *মুখস্থ অংশ:* বিপরীতার্থক শব্দ ও পারিভাষিক শব্দ | **pp. 17–26, 75–80, 86–87, 96–99** | Hybrid Rule + High-SRS | ১০টি অশুদ্ধ বাক্য শুদ্ধিকরণ ও ১০টি পারিভাষিক অনুবাদ |
| **04.02.27** (Thu) | **WLE-06** | **Daily BG-02 (20)** + **Weekly Live Exam-06 (50 MCQs, 25m, -0.50)** on `IA-02, GS-02, BG-02` | pp. 501–545, 705–729, 17–26 | Error-Log Audit | Map pin + spelling trap review |
| **07.02.27** (Sun) | **BA-03** | **বাংলাদেশ বিষয়াবলি-০৩:** পাকিস্তান আমল (১৯৪৭–১৯৭০), ভাষা আন্দোলন থেকে ১৯৭০-এর নির্বাচন | **pp. 387–393** | High-SRS (76%) | ১৯৫২, ১৯৫৪, ১৯৬৬, ১৯৬৯ ও ১৯৭০-এর ধারাবাহিক Written টাইমলাইন |
| **09.02.27** (Tue) | **ICT-01** | **কম্পিউটার ও তথ্যপ্রযুক্তি-০১:** কম্পিউটারের অঙ্গসংগঠন (CPU, হার্ডওয়্যার, ইনপুট-আউটপুট, মেমোরি/স্টোরেজ, বাস আর্কিটেকচার ও মাদারবোর্ড) | **pp. 734–752** | High-SRS (80%) | Memory hierarchy & CPU cycle diagram |
| **10.02.27** (Wed) | **CONSOL** | **Daily ICT-01 (20)** + Full Part-01 Error-Log & Leech Consolidation Day | All Part-01 | Pre-Monthly Sweep | Zero FSRS backlog + Leech rewrite |
| **11.02.27** (Thu) | **MLE-01** | **Monthly Live Exam - 01 (100 MCQs · 60 Mins · -0.50 neg)** covering all 18 Part-01 lectures | All Part-01 | 2-Pass OMR Protocol | Target: **68–75+ / 100** |
