export interface StarterCollocationSeed {
  cardKey: string;
  domain: string;
  divergenceTrap: string;
  banglaCue: string;
  englishTarget: string;
  literalTrap: string;
  contextSentence: string;
  examTag: string;
}

export interface StarterDataBankSeed {
  itemKey: string;
  domain: string;
  headline: string;
  verifiedFacts: string;
  sourceCitation: string;
  bcsApplication: string;
  vintageLabel: string;
}

export const STARTER_COLLOCATION_CARDS: StarterCollocationSeed[] = [
  {
    cardKey: "col-protracted-predicament",
    domain: "Policy & Economy",
    divergenceTrap: "Lexical Precision",
    banglaCue: "অস্বাভাবিক দীর্ঘস্থায়ী সংকট",
    englishTarget: "unusually protracted predicament",
    literalTrap: "unusually long problem",
    contextSentence:
      "Regulatory forbearance turned a liquidity shortfall into an unusually protracted predicament for commercial banks.",
    examTag: "46th BCS Editorial",
  },
  {
    cardKey: "col-unceasing-hemorrhage",
    domain: "Banking & Governance",
    divergenceTrap: "Metaphorical Collocation",
    banglaCue: "অবিরাম আর্থিক রক্তক্ষরণ ঘটানো",
    englishTarget: "cause unceasing hemorrhage",
    literalTrap: "make nonstop bleeding",
    contextSentence:
      "Unchecked loan defaults continue to cause an unceasing hemorrhage in state-owned financial institutions.",
    examTag: "46th BCS Banking",
  },
  {
    cardKey: "col-compounded-by",
    domain: "Policy & Economy",
    divergenceTrap: "Conjunct Verb Compression",
    banglaCue: "আরও জটিলতর হওয়া / বেড়ে যাওয়া",
    englishTarget: "compounded by",
    literalTrap: "made worse by",
    contextSentence:
      "Supply-chain disruptions were compounded by persistently elevated headline inflation.",
    examTag: "BCS Written",
  },
  {
    cardKey: "col-needless-to-say",
    domain: "Academic Discourse",
    divergenceTrap: "Impersonal ja-Passive",
    banglaCue: "বলা বাহুল্য যে / বলার অপেক্ষা রাখে না",
    englishTarget: "needless to say",
    literalTrap: "it is unnecessary to tell",
    contextSentence:
      "Needless to say, this institutional safeguard was hardly enforced in the distant past.",
    examTag: "45th BCS B→E",
  },
  {
    cardKey: "col-observe-verb",
    domain: "Academic Discourse",
    divergenceTrap: "Conjunct Light Verb",
    banglaCue: "পর্যবেক্ষণ করা",
    englishTarget: "observe / scrutinize",
    literalTrap: "do observation",
    contextSentence:
      "Independent economists closely observe quarterly fiscal consolidation targets.",
    examTag: "Dash Light Verb",
  },
  {
    cardKey: "col-disregard-verb",
    domain: "Governance & Law",
    divergenceTrap: "Conjunct Light Verb",
    banglaCue: "অবজ্ঞা করা / উপেক্ষা করা",
    englishTarget: "disregard / overlook",
    literalTrap: "do neglect",
    contextSentence:
      "No regulatory authority can afford to disregard early warning indicators of systemic risk.",
    examTag: "Dash Light Verb",
  },
  {
    cardKey: "col-alleviate-resolve",
    domain: "Policy & Economy",
    divergenceTrap: "Conjunct Light Verb",
    banglaCue: "নিরসন করা / লাঘব করা",
    englishTarget: "alleviate / resolve",
    literalTrap: "do removal / make solve",
    contextSentence:
      "Targeted social safety nets help alleviate inflationary pressure on low-income households.",
    examTag: "Dash Light Verb",
  },
  {
    cardKey: "col-discuss-transitive",
    domain: "Academic Discourse",
    divergenceTrap: "Prepositionless Transitive",
    banglaCue: "সংকট নিয়ে আলোচনা করা",
    englishTarget: "discuss the crisis",
    literalTrap: "discuss about the crisis",
    contextSentence:
      "The committee convened to discuss the crisis without any further procedural delay.",
    examTag: "Dash Structural Rule",
  },
  {
    cardKey: "col-emphasize-transitive",
    domain: "Academic Discourse",
    divergenceTrap: "Prepositionless Transitive",
    banglaCue: "গুরুত্বারোপ করা",
    englishTarget: "emphasize institutional reform",
    literalTrap: "emphasize on institutional reform",
    contextSentence:
      "Development partners consistently emphasize institutional reform ahead of LDC graduation.",
    examTag: "Dash Structural Rule",
  },
  {
    cardKey: "col-comprise-transitive",
    domain: "Academic Discourse",
    divergenceTrap: "Prepositionless Transitive",
    banglaCue: "নিয়ে গঠিত হওয়া",
    englishTarget: "comprise five pillars",
    literalTrap: "comprised of five pillars",
    contextSentence:
      "The Smooth Transition Strategy comprises five interconnected policy pillars.",
    examTag: "Dash Structural Rule",
  },
  {
    cardKey: "col-rule-of-law",
    domain: "Constitution & Law",
    divergenceTrap: "Legal Equivalence",
    banglaCue: "আইনের শাসন",
    englishTarget: "rule of law",
    literalTrap: "rule by law",
    contextSentence:
      "An independent judiciary remains the cornerstone of the rule of law.",
    examTag: "bdlaws Constitution",
  },
  {
    cardKey: "col-equality-before-law",
    domain: "Constitution & Law",
    divergenceTrap: "Legal Equivalence",
    banglaCue: "আইনের দৃষ্টিতে সমতা (অনু. ২৭)",
    englishTarget: "equality before law",
    literalTrap: "sameness in eye of law",
    contextSentence:
      "Article 27 guarantees equality before law and equal protection of law to every citizen.",
    examTag: "Constitution Art. 27",
  },
  {
    cardKey: "col-temporary-reprieve",
    domain: "Policy & Economy",
    divergenceTrap: "Lexical Precision",
    banglaCue: "সাময়িক অবকাশ / স্বস্তি",
    englishTarget: "temporary reprieve",
    literalTrap: "short rest time",
    contextSentence:
      "The three-year extension to November 2029 offers a temporary reprieve, not an excuse for inertia.",
    examTag: "LDC 2029",
  },
  {
    cardKey: "col-export-diversification",
    domain: "Policy & Economy",
    divergenceTrap: "Economic Register",
    banglaCue: "রপ্তানি বহুমুখীকরণ",
    englishTarget: "export diversification",
    literalTrap: "making many export items",
    contextSentence:
      "Pharmaceutical APIs, leather, and ICT services are vital for export diversification beyond RMG.",
    examTag: "LDC 2029",
  },
  {
    cardKey: "col-preferential-access",
    domain: "Policy & Economy",
    divergenceTrap: "Trade Diplomacy",
    banglaCue: "শুল্কমুক্ত / অগ্রাধিকারমূলক বাজার সুবিধা",
    englishTarget: "preferential market access",
    literalTrap: "special market entry",
    contextSentence:
      "Post-graduation tariff exposure threatens preferential market access across European destinations.",
    examTag: "Trade Diplomacy",
  },
  {
    cardKey: "col-fiscal-space",
    domain: "Policy & Economy",
    divergenceTrap: "Macroeconomics",
    banglaCue: "রাজস্ব সক্ষমতা / অর্থনৈতিক পরিসর",
    englishTarget: "constrained fiscal space",
    literalTrap: "small government money room",
    contextSentence:
      "A 6.9% tax-to-GDP ratio leaves Bangladesh with severely constrained fiscal space for human capital.",
    examTag: "CPD Nov 2026",
  },
  {
    cardKey: "col-cosmetic-assurances",
    domain: "Governance & Law",
    divergenceTrap: "Modulation",
    banglaCue: "লোকদেখানো আশ্বাস",
    englishTarget: "cosmetic assurances",
    literalTrap: "show-off promises",
    contextSentence:
      "Structural accountability cannot be substituted with cosmetic assurances.",
    examTag: "Editorial Register",
  },
  {
    cardKey: "col-systemic-vulnerability",
    domain: "Banking & Governance",
    divergenceTrap: "Academic Collocation",
    banglaCue: "কাঠামোগত দুর্বলতা / ঝুঁকি",
    englishTarget: "systemic vulnerability",
    literalTrap: "system weakness",
    contextSentence:
      "Concentrated default culture exposes the banking sector to systemic vulnerability.",
    examTag: "BCS Written",
  },
  {
    cardKey: "col-unabated",
    domain: "Environment & Climate",
    divergenceTrap: "Adverbial Compression",
    banglaCue: "নিরবচ্ছিন্নভাবে / অবাধে চলমান",
    englishTarget: "continue unabated",
    literalTrap: "keep going without stopping",
    contextSentence:
      "Wetland encroachment continues unabated unless municipal zoning laws are strictly enforced.",
    examTag: "Art. 18A Essay",
  },
  {
    cardKey: "col-provisional-scrutiny",
    domain: "Political Philosophy",
    divergenceTrap: "47th BCS Register",
    banglaCue: "জনপর্যালোচনার অধীন ও পরিবর্তনযোগ্য",
    englishTarget: "provisional and subject to public scrutiny",
    literalTrap: "temporary and under people's look",
    contextSentence:
      "Democratic policy, like scientific inquiry, remains provisional and subject to public scrutiny.",
    examTag: "47th BCS Register",
  },
  {
    cardKey: "col-socioeconomic-disparities",
    domain: "Society & Tech",
    divergenceTrap: "Academic Collocation",
    banglaCue: "আর্থ-সামাজিক বৈষম্য",
    englishTarget: "widen socio-economic disparities",
    literalTrap: "make rich-poor gap big",
    contextSentence:
      "Unequal digital literacy threatens to widen existing socio-economic disparities.",
    examTag: "47th BCS Digital Divide",
  },
  {
    cardKey: "col-ladder-affluence",
    domain: "Literary & Cultural",
    divergenceTrap: "Proverb Equivalence",
    banglaCue: "ভৌত সমৃদ্ধির সোপান মাত্র",
    englishTarget: "a ladder to material affluence",
    literalTrap: "ride in cars after study",
    contextSentence:
      "Education loses its civic soul when reduced to a mere ladder to material affluence.",
    examTag: "46th BCS B→E",
  },
  {
    cardKey: "col-human-dignity",
    domain: "Constitution & Law",
    divergenceTrap: "Legal Equivalence",
    banglaCue: "মানবসত্তার মর্যাদা ও মূল্যবোধ (অনু. ১১)",
    englishTarget: "fundamental human rights and dignity",
    literalTrap: "human respect value",
    contextSentence:
      "Article 11 anchors the Republic in democracy and respect for human dignity.",
    examTag: "Constitution Art. 11",
  },
  {
    cardKey: "col-diplomatic-leverage",
    domain: "International Affairs",
    divergenceTrap: "IR Register",
    banglaCue: "কূটনৈতিক দরকষাকষির সক্ষমতা",
    englishTarget: "diplomatic leverage",
    literalTrap: "diplomatic bargaining power",
    contextSentence:
      "Multilateral coalition-building strengthens Bangladesh's diplomatic leverage on climate finance.",
    examTag: "007 Intl Affairs",
  },
  {
    cardKey: "col-bilateral-repatriation",
    domain: "International Affairs",
    divergenceTrap: "IR Register",
    banglaCue: "নিরাপদ, স্বেচ্ছামূলক ও মর্যাদাপূর্ণ প্রত্যাবাসন",
    englishTarget: "safe, voluntary, and dignified repatriation",
    literalTrap: "sending back safely by choice",
    contextSentence:
      "Regional mediation must prioritize the safe, voluntary, and dignified repatriation of displaced Rohingyas.",
    examTag: "007 Problem-Solving",
  },
  {
    cardKey: "col-erode-public-trust",
    domain: "Governance & Law",
    divergenceTrap: "Verb Precision",
    banglaCue: "জনআস্থা ক্ষয় করা",
    englishTarget: "erode public trust",
    literalTrap: "break people's belief",
    contextSentence:
      "Selective enforcement of accountability norms rapidly erodes public trust.",
    examTag: "BCS Written",
  },
  {
    cardKey: "col-measured-doubt",
    domain: "Literary & Cultural",
    divergenceTrap: "45th BCS Russell",
    banglaCue: "পরিমিত সংশয় / যুক্তিনিষ্ঠ জিজ্ঞাসা",
    englishTarget: "measured doubt",
    literalTrap: "calculated confusion",
    contextSentence:
      "In philosophical inquiry, measured doubt guards against dogmatic prejudice.",
    examTag: "45th BCS Register",
  },
  {
    cardKey: "col-catalyze-growth",
    domain: "Policy & Economy",
    divergenceTrap: "Verb Precision",
    banglaCue: "টেকসই প্রবৃদ্ধি ত্বরান্বিত করা",
    englishTarget: "catalyze inclusive growth",
    literalTrap: "make fast growth",
    contextSentence:
      "Targeted vocational upskilling can catalyze inclusive growth across semi-urban corridors.",
    examTag: "BCS Written",
  },
  {
    cardKey: "col-frontline-delta",
    domain: "Environment & Climate",
    divergenceTrap: "Climate Register",
    banglaCue: "জলবায়ু ঝুঁকির সম্মুখসারিতে থাকা বদ্বীপ",
    englishTarget: "frontline deltaic nation",
    literalTrap: "front-row delta country",
    contextSentence:
      "As a frontline deltaic nation, Bangladesh faces acute salinity intrusion and coastal displacement.",
    examTag: "46th BCS Climate",
  },
  {
    cardKey: "col-conditional-upon",
    domain: "Academic Discourse",
    divergenceTrap: "Toulmin Qualifier",
    banglaCue: "সাপেক্ষে / শর্তাধীন",
    englishTarget: "conditional upon institutional capacity",
    literalTrap: "depending if institution can",
    contextSentence:
      "Long-term export competitiveness remains conditional upon institutional capacity and energy reliability.",
    examTag: "Toulmin Qualifier",
  },
];

export const STARTER_DATA_BANK_ITEMS: StarterDataBankSeed[] = [
  {
    itemKey: "db-ldc-2029-unga",
    domain: "LDC Graduation & Trade",
    headline: "UNGA Postpones Bangladesh's LDC Graduation to 24 Nov 2029",
    verifiedFacts:
      "On 29 Oct 2026, UNGA postponed Bangladesh's LDC graduation by 3 years (from 24 Nov 2026 to 24 Nov 2029) on an 'exceptional basis'. 73% of exports enter 38 markets under LDC preferences; FY25–26 exports $48.0bn (RMG $38.7bn = 81%); 9–12% EU tariff exposure post-transition without GSP+ or FTA.",
    sourceCitation: "UNGA (Oct 29, 2026) · Mika Securities / CPD (Oct–Nov 2026)",
    bcsApplication:
      "Economic diplomacy, export diversification (APIs, leather, ICT), Smooth Transition Strategy, RMG risks (46th BCS).",
    vintageLabel: "Late-2026",
  },
  {
    itemKey: "db-macro-bbs-mcci",
    domain: "Macroeconomic & Banking",
    headline: "FY2025–26 GDP Growth (4.14%), Per Capita GNI ($3,020) & BoP Surplus",
    verifiedFacts:
      "BBS provisional FY25–26: GDP growth 4.14% (up from 3.49% in FY25); Per Capita Income (GNI) $3,020; Per Capita GDP $2,866. Bangladesh Bank / MCCI (Sept 2026): FY26 remittances $35.59bn, imports $75.24bn, BoP surplus $6.61bn.",
    sourceCitation: "BBS Provisional FY25–26 · Bangladesh Bank / MCCI (Sept 2026)",
    bcsApplication:
      "Macroeconomic stabilization, remittance sustainability, labour migration (47th BCS essay) & external-sector resilience.",
    vintageLabel: "Late-2026",
  },
  {
    itemKey: "db-inflation-npl-tax",
    domain: "Macroeconomic & Banking",
    headline: "Inflation (~8.5%), Banking NPLs (32.8%) & Tax-to-GDP (6.9%)",
    verifiedFacts:
      "ADB (Apr 2026): 10.0% headline inflation in FY25, moderating to ~8.5% across first 8 months of FY26. CPD (Nov 2026): 32.8% Non-Performing Loans (NPLs) and 6.9% tax-to-GDP ratio flagged as urgent structural bottlenecks.",
    sourceCitation: "ADB ADO (Apr 2026) · CPD Review (Nov 2026)",
    bcsApplication:
      "Banking sector governance (46th BCS E→B Plato passage), fiscal mobilization, and inflation control essays.",
    vintageLabel: "Late-2026",
  },
  {
    itemKey: "db-const-mandates-focus",
    domain: "Constitutional Mandates",
    headline: "High-Yield Constitutional Articles for Focus Writing (bdlaws)",
    verifiedFacts:
      "Art. 15 (basic necessities); Art. 17 (free & compulsory education); Art. 18A (environment & biodiversity); Art. 19 (equality of opportunity); Art. 25 (international peace & solidarity); Art. 27 (equality before law); Art. 28 (non-discrimination & women); Art. 32 (life & personal liberty); Art. 39 (freedom of thought, speech & press).",
    sourceCitation: "Constitution of Bangladesh (bdlaws.minlaw.gov.bd)",
    bcsApplication:
      "Grounds essays on Climate (18A), Education (17), Digital Divide (19, 39), Human Rights (27, 28, 32), and Foreign Policy (25).",
    vintageLabel: "Statutory",
  },
  {
    itemKey: "db-bcs-written-weight",
    domain: "BPSC Merit Structure",
    headline: "Post-47th BCS Reform: Written Controls 90.0% of Merit (900/1,000)",
    verifiedFacts:
      "Dec 2024 reform cut Viva from 200 to 100 marks (effective 47th BCS+). Written (900m) now determines 90.0% of General Cadre merit; 610/900 marks (67.78%) across 003 (170), 002 (140), 005 (200), 007 (100) rely directly on translation, freehand & focus writing. Shared pace: 1.20 min/mark.",
    sourceCitation: "BPSC Official Syllabus & SRO Reform (Dec 2024)",
    bcsApplication:
      "Justifies daily 60–90m output discipline, dual-examiner script clarity & hard minute-per-mark cutoffs.",
    vintageLabel: "2024–2026",
  },
  {
    itemKey: "db-human-capital-digital",
    domain: "Human Capital & Tech",
    headline: "Digital Divide, Education Quality & Workforce Upskilling",
    verifiedFacts:
      "Connecting rural regions without critical digital literacy, affordable devices, and STEM/TVET alignment widens socio-economic inequality. Tie arguments to Constitutional Art. 17 (education) & Art. 19 (equality of opportunity).",
    sourceCitation: "47th BCS Written Prompt & Policy Synthesis",
    bcsApplication:
      "Digital Divide (47th BCS), Quality Education for SDGs (46th BCS), and 4IR readiness essays.",
    vintageLabel: "2025–2026",
  },
];
