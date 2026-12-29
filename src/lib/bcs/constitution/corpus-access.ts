import rawBdlaws from "./bdlaws-raw.json";
import { CONSTITUTION_150_UNITS, getUnitSpec } from "./curriculum-150-units";
import {
  buildBeginnerSummaries,
  getArticleTier,
  getLivingLawStatus,
  JULY_CHARTER_BANNER_BN,
  JULY_CHARTER_BANNER_EN,
  JULY_CHARTER_WATCHLIST_KEYS,
  LIVING_LAW_OVERLAYS,
  SCHEDULES_1_TO_7,
} from "./living-law-overlays";
import {
  ART_153_DIVERGENCES,
  findShadhuTermsInText,
} from "./shadhu-lexicon";
import type {
  ArticleFullDetailDTO,
  ArticleIndexItemDTO,
  ConstArticleTier,
  LivingLawStatus,
} from "../constitution-types";

interface RawBdlawsArticle {
  articleKey: string;
  numberEn: string;
  numberBn: string;
  partNumber: number | null;
  partTitleEn: string;
  partTitleBn: string;
  chapterTitleEn?: string;
  chapterTitleBn?: string;
  marginalTitleEn: string;
  marginalTitleBn: string;
  printedTextEn: string;
  printedTextBn: string;
  footnoteRefsEn: number[];
  footnoteRefsBn: number[];
  enPdfPage: number;
  bnPdfPage: number;
}

interface RawBdlawsCorpus {
  preambleEn: string;
  preambleBn: string;
  articles: Record<string, RawBdlawsArticle>;
  footnotesEn: Record<string, string>;
  footnotesBn: Record<string, string>;
}

const CORPUS = rawBdlaws as RawBdlawsCorpus;

const ARTICLE_TO_UNIT_MAP = new Map<string, number>();
for (const u of CONSTITUTION_150_UNITS) {
  for (const k of u.articleKeys) {
    if (!ARTICLE_TO_UNIT_MAP.has(k)) {
      ARTICLE_TO_UNIT_MAP.set(k, u.unitNumber);
    }
  }
}

const DIVERGENCE_BY_KEY = new Map(
  ART_153_DIVERGENCES.map((d) => [d.articleKey, d])
);

const SCHEDULE_MAP = new Map(
  SCHEDULES_1_TO_7.map((s) => [s.articleKey, s])
);

function buildIndexEntryForArticle(a: RawBdlawsArticle): ArticleIndexItemDTO {
  const overlay = LIVING_LAW_OVERLAYS[a.articleKey];
  const summary = buildBeginnerSummaries(
    a.articleKey,
    a.marginalTitleEn,
    a.marginalTitleBn,
    a.partNumber
  );
  const julyWatch = JULY_CHARTER_WATCHLIST_KEYS.has(a.articleKey);

  return {
    articleKey: a.articleKey,
    numberEn: a.numberEn,
    numberBn: a.numberBn,
    partNumber: a.partNumber,
    partTitleEn: a.partTitleEn,
    partTitleBn: a.partTitleBn,
    chapterTitleEn: a.chapterTitleEn,
    chapterTitleBn: a.chapterTitleBn,
    marginalTitleEn: a.marginalTitleEn,
    marginalTitleBn: a.marginalTitleBn,
    tier: getArticleTier(a.articleKey),
    livingLawStatus: getLivingLawStatus(a.articleKey),
    redPenBannerEn:
      overlay?.redPenBannerEn ?? (julyWatch ? JULY_CHARTER_BANNER_EN : undefined),
    redPenBannerBn:
      overlay?.redPenBannerBn ?? (julyWatch ? JULY_CHARTER_BANNER_BN : undefined),
    hasArt153Divergence: DIVERGENCE_BY_KEY.has(a.articleKey),
    enPdfPage: a.enPdfPage,
    bnPdfPage: a.bnPdfPage,
    plainCholitoSummaryBn: summary.bn,
    plainEnglishSummary: summary.en,
    unitNumber: ARTICLE_TO_UNIT_MAP.get(a.articleKey) ?? null,
    isSchedule: false,
  };
}

let cachedIndex: ArticleIndexItemDTO[] | null = null;

export function getAllArticleIndexItems(): ArticleIndexItemDTO[] {
  if (cachedIndex) return cachedIndex;

  const preambleSummary = buildBeginnerSummaries(
    "preamble",
    "Preamble",
    "প্রস্তাবনা",
    null
  );
  const preambleItem: ArticleIndexItemDTO = {
    articleKey: "preamble",
    numberEn: "Preamble",
    numberBn: "প্রস্তাবনা",
    partNumber: null,
    partTitleEn: "PREAMBLE",
    partTitleBn: "প্রস্তাবনা",
    marginalTitleEn: "Preamble of the Constitution",
    marginalTitleBn: "গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধানের প্রস্তাবনা",
    tier: "A",
    livingLawStatus: "ACTIVE_INTACT",
    hasArt153Divergence: true,
    enPdfPage: 1,
    bnPdfPage: 1,
    plainCholitoSummaryBn: preambleSummary.bn,
    plainEnglishSummary: preambleSummary.en,
    unitNumber: ARTICLE_TO_UNIT_MAP.get("preamble") ?? 2,
    isSchedule: false,
  };

  const articleItems = Object.values(CORPUS.articles).map(
    buildIndexEntryForArticle
  );

  const scheduleItems: ArticleIndexItemDTO[] = SCHEDULES_1_TO_7.map((s) => ({
    articleKey: s.articleKey,
    numberEn: s.numberEn,
    numberBn: s.numberBn,
    partNumber: null,
    partTitleEn: "SCHEDULES (1st–7th)",
    partTitleBn: "তফসিলসমূহ (১ম–৭ম)",
    marginalTitleEn: s.marginalTitleEn,
    marginalTitleBn: s.marginalTitleBn,
    tier: getArticleTier(s.articleKey),
    livingLawStatus: s.livingLawStatus,
    redPenBannerEn: s.redPenBannerEn,
    redPenBannerBn: s.redPenBannerBn,
    hasArt153Divergence: false,
    enPdfPage: null,
    bnPdfPage: null,
    plainCholitoSummaryBn: s.plainCholitoSummaryBn,
    plainEnglishSummary: s.plainEnglishSummary,
    unitNumber: ARTICLE_TO_UNIT_MAP.get(s.articleKey) ?? 114,
    isSchedule: true,
  }));

  cachedIndex = [preambleItem, ...articleItems, ...scheduleItems];
  return cachedIndex;
}

export function getFullArticleDetail(
  articleKey: string
): ArticleFullDetailDTO | null {
  const indexItem = getAllArticleIndexItems().find(
    (item) => item.articleKey === articleKey
  );
  if (!indexItem) return null;

  if (articleKey === "preamble") {
    const sum = buildBeginnerSummaries("preamble", "Preamble", "প্রস্তাবনা", null);
    const div = DIVERGENCE_BY_KEY.get("preamble");
    return {
      ...indexItem,
      printedTextEn: CORPUS.preambleEn,
      printedTextBn: CORPUS.preambleBn,
      whyClauseExistsNote: sum.why,
      art153DivergenceNote: div
        ? {
            banglaNuance: div.banglaWording,
            englishNuance: div.englishWording,
            examTrapExplanation: div.prevailingMeaning,
          }
        : undefined,
      shadhuTermsInArticle: findShadhuTermsInText(CORPUS.preambleBn),
      footnotesEn: [1, 2, 3]
        .filter((n) => CORPUS.footnotesEn[String(n)])
        .map((n) => ({ num: n, text: CORPUS.footnotesEn[String(n)] })),
      footnotesBn: [1, 2, 3]
        .filter((n) => CORPUS.footnotesBn[String(n)])
        .map((n) => ({ num: n, text: CORPUS.footnotesBn[String(n)] })),
      confusionPairIds: [],
    };
  }

  const sched = SCHEDULE_MAP.get(articleKey);
  if (sched) {
    return {
      ...indexItem,
      printedTextEn: sched.printedTextEn,
      printedTextBn: sched.printedTextBn,
      whyClauseExistsNote: sched.whyClauseExistsNote,
      shadhuTermsInArticle: findShadhuTermsInText(sched.printedTextBn),
      footnotesEn: [],
      footnotesBn: [],
      confusionPairIds: [],
    };
  }

  const raw = CORPUS.articles[articleKey];
  if (!raw) return null;

  const overlay = LIVING_LAW_OVERLAYS[articleKey];
  const summary = buildBeginnerSummaries(
    articleKey,
    raw.marginalTitleEn,
    raw.marginalTitleBn,
    raw.partNumber
  );
  const div = DIVERGENCE_BY_KEY.get(articleKey);

  return {
    ...indexItem,
    printedTextEn: raw.printedTextEn,
    printedTextBn: raw.printedTextBn,
    operativeTextEn: overlay?.operativeTextEn,
    operativeTextBn: overlay?.operativeTextBn,
    whyClauseExistsNote: summary.why,
    threeLayerWrittenBrief: overlay?.threeLayerWrittenBrief,
    art153DivergenceNote: div
      ? {
          banglaNuance: div.banglaWording,
          englishNuance: div.englishWording,
          examTrapExplanation: div.prevailingMeaning,
        }
      : undefined,
    shadhuTermsInArticle: findShadhuTermsInText(
      `${raw.printedTextBn}\n${overlay?.operativeTextBn ?? ""}`
    ),
    footnotesEn: raw.footnoteRefsEn
      .filter((n) => CORPUS.footnotesEn[String(n)])
      .map((n) => ({ num: n, text: CORPUS.footnotesEn[String(n)] })),
    footnotesBn: raw.footnoteRefsBn
      .filter((n) => CORPUS.footnotesBn[String(n)])
      .map((n) => ({ num: n, text: CORPUS.footnotesBn[String(n)] })),
    confusionPairIds: [],
  };
}

export function getArticlesForUnit(unitNumber: number): ArticleFullDetailDTO[] {
  const unit = getUnitSpec(unitNumber);
  return unit.articleKeys
    .map((k) => getFullArticleDetail(k))
    .filter((d): d is ArticleFullDetailDTO => d !== null);
}

export function searchCorpusArticles(params: {
  q?: string;
  part?: string;
  tier?: string;
  status?: string;
}): ArticleIndexItemDTO[] {
  const all = getAllArticleIndexItems();
  const q = (params.q ?? "").trim().toLowerCase();

  return all.filter((item) => {
    if (params.part === "schedules" && !item.isSchedule) return false;
    if (params.part === "preamble" && item.articleKey !== "preamble") return false;
    if (params.part && /^\d+$/.test(params.part)) {
      if (item.partNumber !== Number(params.part)) return false;
    }
    if (params.tier && (["A", "B", "C"] as ConstArticleTier[]).includes(params.tier as ConstArticleTier)) {
      if (item.tier !== params.tier) return false;
    }
    if (params.status === "modified") {
      if (item.livingLawStatus === "ACTIVE_INTACT" && !item.redPenBannerEn) {
        return false;
      }
    } else if (params.status === "divergence") {
      if (!item.hasArt153Divergence) return false;
    } else if (params.status && params.status !== "all") {
      if (item.livingLawStatus !== (params.status as LivingLawStatus)) return false;
    }

    if (!q) return true;

    if (
      item.numberEn.toLowerCase().includes(q) ||
      item.numberBn.includes(q) ||
      item.marginalTitleEn.toLowerCase().includes(q) ||
      item.marginalTitleBn.toLowerCase().includes(q) ||
      item.plainEnglishSummary.toLowerCase().includes(q) ||
      item.plainCholitoSummaryBn.includes(q)
    ) {
      return true;
    }

    // Server-side body text match
    if (item.articleKey === "preamble") {
      return (
        CORPUS.preambleEn.toLowerCase().includes(q) ||
        CORPUS.preambleBn.includes(q)
      );
    }
    const sched = SCHEDULE_MAP.get(item.articleKey);
    if (sched) {
      return (
        sched.printedTextEn.toLowerCase().includes(q) ||
        sched.printedTextBn.includes(q)
      );
    }
    const raw = CORPUS.articles[item.articleKey];
    if (!raw) return false;
    return (
      raw.printedTextEn.toLowerCase().includes(q) ||
      raw.printedTextBn.includes(q)
    );
  });
}

export function getBdlawsFootnotesCount(): { en: number; bn: number } {
  return {
    en: Object.keys(CORPUS.footnotesEn).length,
    bn: Object.keys(CORPUS.footnotesBn).length,
  };
}
