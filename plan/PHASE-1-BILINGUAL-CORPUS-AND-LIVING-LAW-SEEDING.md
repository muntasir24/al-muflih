# Phase 1: Bilingual Constitutional Corpus, PDF Extraction & Living-Law Seeding Architecture

> **Goal of Phase 1:** Transform `constitution-english.pdf`, `consitiuion-bangla.pdf`, the missing Seven Schedules, the *Shadhu Bhasha* legal lexicon, the 2024–2026 Supreme Court / July Charter Living-Law updates, and the ~830 atomic FSRS-6 flashcards into strongly typed, deterministic TypeScript/JSON corpus modules inside `src/lib/bcs/constitution/`—so the app loads **instantly offline with zero runtime PDF parsing lag and zero AI hallucination**.

---

## 1. Deep Audit of Your Two PDF Files & Why Offline Build-Time Seeding Is Essential

| File | Pages & Size | Source Footer | Text Layer Audit | Missing / Outdated Elements Discovered |
| :--- | :--- | :--- | :--- | :--- |
| [constitution-english.pdf](file:///d:/al-muflih/constituion/constitution-english.pdf) | `81 pages` (`1.08 MB`) | `https://bdlaws.minlaw.gov.bd/act-print-367.html` (`28/12/2026`) | **100% clean UTF-8 selectable text** across Preamble, Parts I–XI (`Arts. 1–153`), and Footnotes `1–106`. | 1. **Omits Schedules 1–7** (ends at Art. 153 + Footnotes).<br>2. Prints `[OMITTED]` for `58A` & `Chapter IIA (58B–58E)`.<br>3. Prints voided `7A`, `7B`, `44(2)`, voided 16th-Amd `96(2)–(8)`, and pre-verdict `142` (missing `142(1A)`). |
| [consitiuion-bangla.pdf](file:///d:/al-muflih/constituion/consitiuion-bangla.pdf) | `83 pages` (`28.3 MB`) | `https://bdlaws.minlaw.gov.bd/act-print-957.html` (`28/12/2026`) | **ZERO embedded UTF-8 text stream** (Chrome-printed vector glyph outlines / raster layers). | 1. Standard `pdf-parse` yields `0` characters.<br>2. **Omits Schedules 1–7** (`১ম–৭ম তফসিল`, ends at Art. `১৫৩` + Footnotes `১–১০৭`).<br>3. Same pre-2024 statutory text lag as the English print. |

### How the Agent Will Extract & Verify 100% Authentic Bilingual Text (Offline Build Script: `scripts/build-constitution-corpus.ts`)
1. **Step 1A — English Statutory Parser (`constitution-english.pdf`):**
   - Extract all 81 pages of UTF-8 text, segmenting cleanly into:
     - `preamble` (4 paragraphs)
     - `parts` (`Part I` through `Part XI`, preserving chapters like `Chapter I`, `Chapter IIA [Non-Party Caretaker Government]`, `Chapter III`, etc.)
     - `articles` (all **~180 constitutional article slots**: base articles `1..153` plus inserted/lettered articles `2A`, `4A`, `7A`, `7B`, `18A`, `23A`, `47A`, `58A`, `58B`, `58C`, `58D`, `58E`, `73A`, `92A`, `116A`, `117A`, `141A`, `141B`, `141C`, `145A`)
     - `footnotesEn` (`1..106`, preserving bracketed amendment markers `[1..106]` and PDF page number `enPdfPage: 1..81`).
2. **Step 1B — Bangla Authentic *Shadhu Bhasha* Extraction & 1-to-1 Cross-Verification:**
   - **Primary Fetch:** Fetch UTF-8 DOM directly from `https://bdlaws.minlaw.gov.bd/act-print-957.html` (the exact source URL printed at the bottom-left of every page of `consitiuion-bangla.pdf`).
   - **Fallback / Page-Number Synchronization via `consitiuion-bangla.pdf`:** Map every Bangla Article (`১`..`১৫৩`) and Footnote (`১`..`১০৭`) to its exact page number (`bnPdfPage: 1..83`) in `consitiuion-bangla.pdf` (using multimodal vision/OCR verification on any page or clause where `bdlaws` HTML is unreachable or has formatting quirks).
   - **Automated Invariant Check:** Assert that **every single Article ID** has non-empty `titleEn`, `titleBn`, `clausesEn[]`, `clausesBn[]`, `enPdfPage`, and `bnPdfPage`, and that zero Bangla conjuncts (*যুক্তবর্ণ*) are broken!
3. **Step 1C — Copy Public PDFs or Serve Official Page Viewer (Optional Local Asset Link):**
   - Expose an authenticated streaming route (`/api/bcs/constitution/pdf?lang=en|bn`) reading directly from `d:\al-muflih\constituion\constitution-english.pdf` and `consitiuion-bangla.pdf` in local dev (or external `bdlaws` link on Vercel if the 28 MB Bangla PDF is git-ignored for bundle size), opening at `#page={enPdfPage|bnPdfPage}` on 1 click!
4. **Step 1D — Seeding the Missing Seven Schedules (`Schedules 1–7` / `১ম–৭ম তফসিল`):**
   - Fetch/seed authentic bilingual summaries + verbatim exam-tested texts for all 7 Schedules:
     - **1st Schedule (`প্রথম তফসিল`):** Laws effective notwithstanding other provisions (`Article 47(2)`, incl. War Crimes / 1973 International Crimes Tribunals Act anchor).
     - **2nd Schedule (`দ্বিতীয় তফসিল`):** `[Omitted by 4th Amendment, 1975]` (formerly Presidential election procedure — classic Preli trap!).
     - **3rd Schedule (`তৃতীয় তফসিল`):** **Oaths and Affirmations (`Article 148`)** — complete 9-office matrix (*Who administers oath to whom?* + `Article 148(2A)` 3-day CEC fallback used in **Feb 2026**!).
     - **4th Schedule (`চতুর্থ তফসিল`):** Transitional and Temporary Provisions (`Article 150`).
     - **5th Schedule (`পঞ্চম তফসিল`):** Historic 7th March 1971 Speech (`150(2)`).
     - **6th Schedule (`ষষ্ঠ তফসিল`):** Declaration of Independence (`25 March midnight / 26 March 1971`, `150(2)`).
     - **7th Schedule (`সপ্তম তফসিল`):** **Proclamation of Independence (`10 April 1971`, Mujibnagar, effective retroactively from `26 March 1971`)** — Bangladesh's first interim constitution (`150(2)`).

---

## 2. Multi-Version "Living Law" Data Model (`2024–2027` Jurisprudence Overlay)

Because BPSC Written and Viva examiners reward candidates who distinguish **1972 Original Design**, **Printed Statutory Text**, **2024–2026 Supreme Court Judgments**, and **2026–2027 Reform Proposals**, every article in our corpus carries a `livingLaw` metadata block:

```typescript
export type LivingLawStatus =
  | "ACTIVE_INTACT"                 // Printed PDF text is currently operative law
  | "VOID_STRUCK_DOWN"              // Struck down by AD/HCD (e.g., Arts. 7A, 7B)
  | "RESTORED_LIVE"                 // Prior text restored & active NOW (e.g., Art. 44(2), Art. 96 SJC, Art. 142(1A) Referendum)
  | "RESTORED_PROSPECTIVE_DORMANT"  // Restored by AD, activates upon 13th Parliament dissolution (e.g., Arts. 58A, 58B–58E Caretaker)
  | "SUB_JUDICE_CONTESTED"          // HCD judgment stayed by AD pending final appeal (e.g., Art. 116 Secretariat)
  | "HISTORICAL_OMITTED";           // Repealed/omitted historically (e.g., Art. 92A, 2nd Schedule)

export interface ConstitutionalArticleCorpusItem {
  articleKey: string;               // e.g. "art_70", "art_58c", "art_96", "preamble", "sched_3"
  articleNumberEn: string;          // e.g. "70", "58C", "96"
  articleNumberBn: string;          // e.g. "৭০", "৫৮গ", "৯৬"
  partNumber: number | null;        // 1..11 (null for Preamble / Schedules)
  partTitleEn: string;
  partTitleBn: string;
  chapterTitleEn?: string;
  chapterTitleBn?: string;
  tier: "A" | "B" | "C";            // Tier A (~80 deep), Tier B (~55 mechanism), Tier C (~18 cluster)
  marginalTitleEn: string;
  marginalTitleBn: string;
  enPdfPage: number | null;
  bnPdfPage: number | null;

  // 1. Exact bdlaws 2019/2026 PDF text (so PDF comparison is 100% transparent)
  printedTextEn: string;
  printedTextBn: string;

  // 2. Operative Living-Law Overlay (2024–2026 Judgments & 2026–2027 Watchlist)
  livingLawStatus: LivingLawStatus;
  operativeTextEn?: string;         // Restored text for 58B-58E, 96(2)-(8), 142(1A)-(1C), 44(2)
  operativeTextBn?: string;
  redPenBannerEn?: string;          // Crisp 1-2 sentence warning shown in bright crimson/amber above printed text
  redPenBannerBn?: string;
  threeLayerWrittenBrief?: {
    layer1Statutory1972: string;    // Original 1972 / textual baseline
    layer2Judicial2024_2026: string;// Exact case citation, bench, date & holding
    layer3Reform2026_2027: string;  // July Charter / Feb 2026 Referendum / 18th Amendment status
  };

  // 3. Bilingual Precision & Cognitive Anchors
  plainCholitoSummaryBn: string;    // Zero-jargon beginner explanation in modern সহজ বাংলা
  plainEnglishSummary: string;      // Zero-jargon beginner explanation in crisp English
  whyClauseExistsNote: string;      // Historical/structural "Why?" anchor (Elaborative Interrogation)
  shadhuGlossaryKeys: string[];     // Keys into SHADHU_LEXICON highlighted inline in Bangla text
  art153DivergenceNote?: {          // Present on Arts. 7(1), 19(2), 27/28, 48(3), 102(2), 141A(2)(c)
    banglaNuance: string;
    englishNuance: string;
    examTrapExplanation: string;
  };
  confusionPairIds?: string[];      // Links to Minimal-Pair Trap matrices (e.g. ["trap_52_53_96", "trap_27_28_29"])
  footnoteRefs: number[];           // Links to amendment footnotes
}
```

### Mandatory Pre-Seeded Living-Law Overlays (Verified Through Dec 2026)

| Provision | `livingLawStatus` | Exact Seeded Operative Rule & Case Citation |
| :--- | :--- | :--- |
| **`Articles 7A & 7B`** | `VOID_STRUCK_DOWN` | Struck down as unconstitutional by HCD (`17 Dec 2024`) and affirmed by 4-judge Appellate Division bench (`9 July 2026`). `7B`'s blanket unamendability bar is void; basic-structure scrutiny reverts to judicial review under *Anwar Hossain Chowdhury (1989)*. |
| **`Article 44(2)`** | `VOID_STRUCK_DOWN` | Struck down by HCD (`17 Dec 2024`) & 4-judge Appellate Division bench (`9 July 2026`): clause `44(2)` allowing Parliament to empower other courts with Art. 102 writ powers is **VOID**, restoring **exclusive writ jurisdiction to the High Court Division** (`44(1)` intact). |
| **`Articles 58A & 58B–58E` (`Chapter IIA`)** | `RESTORED_PROSPECTIVE_DORMANT` | Revived unanimously by 7-member Appellate Division on **`20 Nov 2025`** (*Dr. Badiul Alam Mojumder v. Abdul Mannan Khan*, CJ Syed Refaat Ahmed) & reaffirmed `9 July 2026`. Seeded with **full 13th Amendment Bangla & English text** (`10` Advisers + Chief Adviser, `90-day` election mandate, `Art. 58C` 5-tier CA selection cascade, policy-restraint under `58D`). Operates **prospectively** from dissolution of the 13th Parliament. |
| **`Article 96(2)–(8)`** | `RESTORED_LIVE` | **Supreme Judicial Council (SJC)** (Chief Justice + 2 next senior Appellate Judges) unanimously reaffirmed on **`20 Oct 2024`** (*Bangladesh v. Advocate Asaduzzaman Siddiqui*, `71 DLR AD 52`, review dismissal). Covers SC Judges AND specified constitutional/statutory officeholders removable in like manner (**CEC, Election Commissioners, CAG, PSC Chair/Members, ACC, NHRC**). Seeded with full restored clauses `(2)–(8)` in EN & BN; 16th Amendment parliamentary removal text shown with red strikethrough. |
| **`Article 116`** | `SUB_JUDICE_CONTESTED` | In *Mohammad Saddam Hossen v. Bangladesh* (`WP No. 10356 of 2024`), HCD (`2 Sept 2025`) restored 1972 `Art. 116` (SC control over subordinate courts) and ordered a Separate Secretariat; Interim Govt issued the *SC Secretariat Ordinance (`30 Nov 2025`)*. Crucially, the 13th Parliament **repealed that Ordinance on `9–10 April 2026` (`Act No. 47 of 2026`, saving 25 appointed judges)**, and on **`9 June 2026`** the Appellate Division (CJ Zubayer Rahman Chowdhury) **stayed** the HCD verdict pending the appeal hearing listed for **`12 January 2027`**. **Operative rule right now:** Pre-2025 `Art. 116` text & Law Ministry administration remain in force pending the `12 Jan 2027` AD appeal! |
| **`Article 142(1A)–(1C)`** | `RESTORED_LIVE` | Appellate Division (`July 2026`) restored **`Article 142(1A)` national referendum** across its **full pre-15th-Amendment scope** (`Preamble`, `Articles 8`, `48`, `56`, and `142` itself) after `2/3` of **total MPs** (`234 of 350`, not merely members present!). |
| **`Article 148(2A) & (3)` + `Article 93(2)`** | `ACTIVE_INTACT` (+ `2026` Live Precedents) | Highlighted with **two 2026 real-world precedents**: (1) post-`12 Feb 2026` 13th General Election, CEC AMM Nasir Uddin administered MPs' oaths under `Article 148(2A)/(3)`; (2) the *2025 ACC Amendment Ordinance* lapsed automatically 30 days after the 13th Parliament's first sitting under `Article 93(2)`. |
| **July National Charter & 18th Amendment Watchlist** | Cross-Article Reform Banner (`Arts. 48, 55, 56, 65, 70, 95, 118, 141A`) | Tracks **`17 Oct 2025` July National Charter (84 proposals)** -> **`12 Feb 2026` Referendum (~68.26–68.59% Yes)** -> **Constitution Reform Council never formed** (BNP MPs declined second oath; Law Minister termed 2025 Implementation Order *ex facie* unconstitutional on `1 Dec 2026`; **March 2026 HCD Rule Nisi** pending) -> expected **January 2027 18th Constitutional Amendment Bill** (100-member Upper House/Senate, PM 10-year tenure limit, Art. 70 limited to Money Bills & confidence votes, Art. 141A emergency safeguards).Politically mandated, **NOT** yet enacted text! |

---

## 3. Pre-Seeded *Shadhu Bhasha* Legal Lexicon & Article 153(3) Divergence Bank

### 3.1 Beginner *Shadhu Bhasha* Statutory Grammar Key + 120-Term Institutional Lexicon (`src/lib/bcs/constitution/shadhu-lexicon.ts`)
1. **1-Page Recurring *Shadhu Bhasha* Statutory Verb & Connector Key (Week 1 Beginner Accelerator):** Decodes the 12 recurring statutory grammar markers once (`হইবে` = *shall be*, `থাকিবে` = *there shall be*, `সত্ত্বেও` = *notwithstanding*, `সাপেক্ষে` = *subject to*, `ব্যতীত` = *save as / except*, `বলিয়া গণ্য হইবে` = *shall be deemed to be*, `প্রযোজ্য হইবে না` = *shall not apply*, `হইতে` = *from*, `উদ্দেশ্যকল্পে` = *for the purposes of*, `বলবৎ` = *in force*) so archaic verb endings stop slowing down a zero-knowledge reader within days.
2. **120-Term Fixed Bilingual Institutional Glossary (Inline Clickable Tooltips):** Expands the core *Shadhu* pairs to **120 fixed Bangla–English statutory conventions** (grounded in Kroll & Stewart's Revised Hierarchical Model & Šarčević's parallel legal equivalence) so the reader never improvises clumsy word-by-word translations under exam pressure:
- Core seeded entries include every term from both blueprints (`অসমঞ্জস / পরিপন্থী` = inconsistent with / repugnant to [`7(2), 26`]; `নিবর্তনমূলক আটক` = preventive detention [`33(4)-(5)`]; `উপদেষ্টা-পর্ষদ` = Advisory Board; `অভিশংসন` = impeachment [`52`]; `অপসারণ` = removal on incapacity [`53, 96`]; `অন্যূন` = not less than / minimum floor; `অনধিক` = not exceeding / maximum ceiling; `সংযুক্ত তহবিল` = Consolidated Fund [`84(1)`]; `প্রজাতন্ত্রের সরকারী হিসাব` = Public Account of the Republic [`84(2)`]; `দায়যুক্ত ব্যয়` = Charged Expenditure — debated, **non-votable** [`88`]; `নির্দিষ্টকরণ আইন` = Appropriation Act [`90`]; `অধ্যাদেশ` = Ordinance [`93`]; `ন্যায়পাল` = Ombudsman [`77`]; `মহা হিসাব-নিরীক্ষক ও নিয়ন্ত্রক` = Comptroller and Auditor-General [`127`]; `অধিবেশন` vs `বৈঠক` = Session vs Sitting [`72, 152`]; `অপ্রকৃতিস্থ / দেউলিয়া` = unsound mind / undischarged bankrupt [`66(2)`]; `নৈতিক স্খলনজনিত অপরাধ` = criminal offence involving moral turpitude [`66(2)(d)` — `>=2yr` + `5yr` post-release bar]; `তদতিরিক্তকাল` = period in excess thereof; `সংবিধিবদ্ধ সরকারী কর্তৃপক্ষ` = statutory public authority [`152`]; `ক্রান্তিকালীন ও অস্থায়ী বিধানাবলী` = transitional and temporary provisions [`150`]; `জনগণের অভিপ্রায়ের পরম অভিব্যক্তি` = solemn expression of the will of the people [`7(2)`]; plus all **5 Writ equivalents** under `Art. 102(2)` without using Latin in the statutory text: *Prohibition* = `নিষেধাজ্ঞা / বিরত রাখিবার নির্দেশ`, *Mandamus* = `পরমাদেশ / করণীয় কার্য করিবার নির্দেশ`, *Certiorari* = `উৎপ্রেষণ / আইনগত কার্যকরতা নাই ঘোষণা`, *Habeas Corpus* = `বন্দী প্রদর্শন / প্রহরায় আটক ব্যক্তিকে আনয়ন`, *Quo Warranto* = `কারণ দর্শাও / কোন্ কর্তৃত্ববলে`).

### 3.2 Article 153(3) Bangla-Prevails Divergence Cards
Explicit side-by-side divergence cards (`LEX` + `TRP`) for:
1. **`Preamble (Paras 3–4)`:** Bangla `প্রতিষ্ঠা করিবার` (*concrete establishment* of a socialist society) vs English *"realise"* (progressive fulfillment).
2. **`Article 7(1)`:** `সকল ক্ষমতার মালিক জনগণ` (*মালিক* = owner, stronger ownership nuance) vs English *"belong to the people"*.
3. **`Article 19(2)`:** `মানুষে মানুষে সামাজিক ও অর্থনৈতিক অসাম্য বিলোপ... সমতা` (*সাম্য/সমতা*) vs English *"equitable distribution"* — `153(3)` makes Bangla `সমতা` prevail.
4. **`Article 27` vs `Article 28(1)`:** `সমতা` (Equality before law) vs `বৈষম্য` (Non-discrimination); plus in **`Article 28(1)`**, English *"sex"* is rendered binarily in Bangla as `নারী-পুরুষভেদ` (*male-female*), raising third-gender interpretive debate where `Article 153(3)` makes Bangla controlling!
5. **`Article 48(3)`:** Mandatory advice exception limited strictly to **2 appointments**: Prime Minister (`56(3)`) and Chief Justice (`95(1)`).
6. **`Article 102(2)(a)` vs `(b)`:** *"Person aggrieved"* (`যে কোন সংক্ষুব্ধ ব্যক্তি` — expanded to PIL in *Dr. Mohiuddin Farooque, 49 DLR AD 1*) required for Prohibition/Mandamus/Certiorari vs **"any person"** (`যে কোন ব্যক্তি`) for *Habeas Corpus* & *Quo Warranto*!
7. **`Article 141A(1) & (2)(c)` (`১৪১ক`):** Bangla PDF (`act-957`, Footnote 92) dropped the parliamentary-approval extension clause, leaving a strict `অনধিক একশত কুড়ি দিন` (`120-day`) ceiling where Bangla prevails under `Art. 153(3)`.

### 3.3 The Complete 18-Case Landmark Jurisprudence Matrix (`corpus-schedules-amendments.ts`)
Upgrades our case bank from 6 cases to the **full 18 core Supreme Court precedents** with exact DLR/BLD citations, *ratio decidendi*, and BCS Written `IRAC-BD` deployment cues:
1. *Anwar Hossain Chowdhury v. Bangladesh* (`41 DLR AD 165`, 1989 — Basic Structure, 8th Amd)
2. *Sheikh Abdus Sabur v. Returning Officer* (`41 DLR AD 30`, 1989 — `Art. 27` Reasonable Classification)
3. *Kudrat-E-Elahi Panir v. Bangladesh* (`44 DLR AD 319`, 1992 — `Art. 8(2)` FPSP non-justiciability)
4. *Dr. Mohiuddin Farooque v. Bangladesh (FAP-20)* (`49 DLR AD 1`, 1997 — `Art. 102` PIL standing & `Art. 32` Right to Life)
5. *Dr. Mohiuddin Farooque (Industrial Pollution)* (`55 DLR HCD 69`, 2003 — Clean environment within `Art. 32` + `Art. 18A`)
6. *ASK v. Bangladesh (Slum Eviction)* (`19 BLD 488`, 1999 — Harmonious reading of `Art. 15` livelihood/shelter into `Art. 32`)
7. *Secretary, Ministry of Finance v. Md. Masdar Hossain* (`52 DLR AD 82`, 1999 — `Arts. 22, 115–116A` separation of judiciary)
8. *BLAST v. Bangladesh (s. 54 Arrest & s. 167 Remand)* (`55 DLR HCD 363`, 2003; `AD 2016` — `Arts. 31–33, 35` arrest safeguards)
9. *Rabia Bhuiyan v. Ministry of LGRD* (`59 DLR AD 176` — Safe arsenic-free water under `Arts. 18(1) & 32`)
10. *Idrisur Rahman v. Bangladesh* (`61 DLR 523`, 2009 — `Art. 116A` judicial independence as basic pillar)
11. *Khondker Delwar Hossain (5th Amendment Case)* (`62 DLR AD 298`, 2010 — Martial law unconstitutionality)
12. *Abdul Mannan Khan (13th Amendment 2011 Baseline)* (`64 DLR AD 169`, 2011 — Historical baseline overturned Nov 2025)
13. *Siddique Ahmed v. Bangladesh (7th Amendment Case)* (`33 BLD AD 129`, 2013 — Ershad martial law ultra vires)
14. *BLAST v. Bangladesh (Shukur Ali Case)* (`68 DLR AD 1`, 2015 — `Arts. 32, 35(5)` mandatory death penalty struck down)
15. *Bangladesh v. Advocate Asaduzzaman Siddiqui (16th Amendment)* (`71 DLR AD 52`; Review dismissed `20 Oct 2024` — `Art. 96` SJC restored)
16. *15th Amendment Case* (`WP 12431/2024`; HCD `17 Dec 2024`; AD appeals dismissed `9 Jul 2026` — voided `7A, 7B, 44(2)` restoring HCD exclusivity, restored `142` referendum)
17. *Dr. Badiul Alam Mojumder v. Abdul Mannan Khan (13th Amendment Review)* (`CA 112–113/2025`; AD `20 Nov 2025` — prospective revival of `Ch. IIA: 58B–58E`)
18. *Mohammad Saddam Hossen v. Bangladesh (Art. 116 & SC Secretariat)* (`WP 10356/2024`; HCD `2 Sep 2025`; Act 47 repeal `Apr 2026`; AD Stay `9 Jun 2026`; listed `12 Jan 2027`).

---

## 4. 10-Month 150-Unit Decoding Syllabus & ~830 Atomic Seed Cards

### 4.1 150-Unit Guided Decoding Ladder (`src/lib/bcs/constitution/curriculum.ts`)
- Maps **Months 1–7 (`30 weeks × 5 decoding days = 150 units`)** in the exact Beginner-Friendly pedagogical sequence from the Mastery Plan:
  - **Phase 1 (Months 1–2 · Units `001–040` · ~250 cards):** Historical Genesis (`7 Mar`, `26 Mar`, `10 Apr Proclamation`, `4 Nov 1972` adoption, `16 Dec 1972` commencement, 34-member Drafting Committee) -> Preamble -> **Part I (`Arts. 1–7`, minus dead `7A/7B` noted as void)** -> **Part XI (`Arts. 152, 153`)** -> **Part II (`Arts. 8–25` FPSP)** -> **Part III (`Arts. 26–47A` Fundamental Rights + `Art. 102` Writs)**.
  - **Phase 2 (Months 3–5 · Units `041–105` · ~390 cards):** **Part IV Executive** (`48–54` President, `55–58` PM & Cabinet, `58A–58E` Restored Prospective Caretaker, `59–60` Local Gov, `61–64` Defence & AG) -> **Part V Legislature** (`65–79` Parliament, Art. 70, Speaker, Ombudsman `77`, `80–92` Legislative & Financial/Money Bill Procedure, `93` Ordinance) -> **Part VI Judiciary** (`94–113` SC, `96` SJC, `102` Writs, `114–116A` Subordinate Courts & *Mazdar Hossain* + `116` *sub-judice*, `117` Administrative Tribunals).
  - **Phase 3A (Months 6–7 · Units `106–150` · ~190 cards -> Total ~830 cards):** **Part VII Elections (`118–126`)** -> **Part VIII CAG (`127–132`)** -> **Part IX Services & PSC (`133–141`)** + **Part IXA Emergency (`141A–141C`)** -> **Part X Amendment (`142` + restored `142(1A)`)** -> **Part XI Miscellaneous (`143–151`, incl. `145A` Treaties, `148` Oaths)** -> **Schedules 1–7** -> **17 Amendments (`1973–2018`) + 6 Landmark Cases + 2024–2026 Verdicts**.
  - **Phase 3B (Month 8 · `0` new cards):** Cross-Part Synthesis, 12 Written Analytical Essays/Short-Notes, and Full Comparison Matrix drills.
  - **Phase 4 (Months 9–10 · `<=30` Living-Update delta cards in M9, `0` new cards in M10):** Preli Speed (`<20s/MCQ`, `-0.50` expected-value discipline), Written 12-min Short-Note Sprints, Viva Spoken Constitution Defense, and Final 14-Day Taper.

### 4.2 Atomic Seed Card Design Rules (`src/lib/bcs/constitution/seed-cards.ts`)
Every single card obeys **Piotr Wozniak's Minimum Information Principle**:
- **Max 1 atomic fact per card** (`<= 22 words` on answer back; **ZERO** multi-bullet *"List all 6 disqualifications under Art. 66(2)"* monster cards!).
- **Every card tagged with 1 of the 7 Archetypes (`ART`, `NUM`, `OFF`, `LEX`, `AMD`, `TRP`, `CAS`)** + `tier` (`A|B|C`) + `articleKey` + `unitNumber` (`1..150`).
- **Bidirectional Pair Separation:** Tier-A articles generate separate `number_to_rule` (*"What does Article 77 provide in BN & EN?"*) and `rule_to_number` (*"Which Article provides for an Ombudsman / ন্যায়পাল?"*) cards sharing `articleKey = "art_77"` so FSRS-6 sibling burying spaces them onto separate days!
