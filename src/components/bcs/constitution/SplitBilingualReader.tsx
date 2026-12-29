"use client";

import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BookOpen,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Scale,
  Sparkles,
} from "lucide-react";
import type {
  ArticleFullDetailDTO,
  ShadhuLexiconItem,
} from "@/lib/bcs/constitution-types";

export type FoldMode = "split" | "fold_en" | "fold_bn";

interface SplitBilingualReaderProps {
  article: ArticleFullDetailDTO;
  foldMode: FoldMode;
  onChangeFoldMode?: (mode: FoldMode) => void;
  showFoldControls?: boolean;
  onInspectShadhuTerm?: () => void;
  isEn?: boolean;
}

const STATUS_BADGE: Record<
  ArticleFullDetailDTO["livingLawStatus"],
  { label: string; cls: string }
> = {
  ACTIVE_INTACT: {
    label: "OPERATIVE LAW",
    cls: "bg-[#ECFDF3] text-[#15803D] border-[#16A34A]",
  },
  VOID_STRUCK_DOWN: {
    label: "VOID / STRUCK DOWN (JULY 2026)",
    cls: "bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]",
  },
  RESTORED_LIVE: {
    label: "RESTORED LIVE BY AD (2024–2026)",
    cls: "bg-[#EFF6FF] text-[#1D4ED8] border-[#2563EB]",
  },
  RESTORED_PROSPECTIVE_DORMANT: {
    label: "REVIVED PROSPECTIVELY (NOV 2025)",
    cls: "bg-[#FAF5FF] text-[#7E22CE] border-[#9333EA]",
  },
  SUB_JUDICE_CONTESTED: {
    label: "SUB-JUDICE / AD STAYED (9 JUN 2026)",
    cls: "bg-[#FFF7ED] text-[#C2410C] border-[#EA580C]",
  },
  HISTORICAL_OMITTED: {
    label: "HISTORICALLY OMITTED",
    cls: "bg-[#F4F4F5] text-[#52525B] border-[#A1A1AA]",
  },
};

function highlightShadhuText(
  text: string,
  terms: ShadhuLexiconItem[],
  onSelectTerm: (term: ShadhuLexiconItem) => void
): ReactNode {
  if (!text || terms.length === 0) return text;
  const tokens = terms
    .map((t) => ({ item: t, token: t.termBn.split("/")[0].trim() }))
    .filter((x) => x.token.length >= 3)
    .sort((a, b) => b.token.length - a.token.length);

  if (tokens.length === 0) return text;

  const first = tokens.find((x) => text.includes(x.token));
  if (!first) return text;

  const idx = text.indexOf(first.token);
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + first.token.length);
  const after = text.slice(idx + first.token.length);
  const remainingTerms = terms.filter((t) => t.id !== first.item.id);

  return (
    <>
      {highlightShadhuText(before, remainingTerms, onSelectTerm)}
      <button
        type="button"
        onClick={() => onSelectTerm(first.item)}
        title={`${first.item.cholitoBn} (${first.item.termEn})`}
        className="underline decoration-dotted decoration-2 decoration-[#16A34A] underline-offset-4 font-semibold text-[#111111] hover:bg-[#ECFDF3] px-0.5 cursor-pointer"
      >
        {match}
      </button>
      {highlightShadhuText(after, remainingTerms, onSelectTerm)}
    </>
  );
}

export function SplitBilingualReader({
  article,
  foldMode,
  onChangeFoldMode,
  showFoldControls = true,
  onInspectShadhuTerm,
  isEn = true,
}: SplitBilingualReaderProps) {
  const [selectedTerm, setSelectedTerm] = useState<ShadhuLexiconItem | null>(
    null
  );
  const [showFootnotes, setShowFootnotes] = useState(false);
  const [showPrintedBehindOverlay, setShowPrintedBehindOverlay] =
    useState(false);
  const [revealedFold, setRevealedFold] = useState(false);

  const badge = STATUS_BADGE[article.livingLawStatus];
  const hasOperativeOverlay = Boolean(
    article.operativeTextEn || article.operativeTextBn
  );

  const displayedBn =
    hasOperativeOverlay && !showPrintedBehindOverlay && article.operativeTextBn
      ? article.operativeTextBn
      : article.printedTextBn;

  const displayedEn =
    hasOperativeOverlay && !showPrintedBehindOverlay && article.operativeTextEn
      ? article.operativeTextEn
      : article.printedTextEn;

  function handleSelectTerm(t: ShadhuLexiconItem) {
    setSelectedTerm(t);
    onInspectShadhuTerm?.();
  }

  return (
    <div className="border-2 border-[#111111] bg-white">
      {/* Article Header Bar */}
      <div className="bg-[#FBFBF8] border-b-2 border-[#111111] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono font-bold">
            <span className="px-2 py-0.5 bg-[#111111] text-white">
              {article.numberEn} • {article.numberBn}
            </span>
            <span className="px-2 py-0.5 bg-white border border-[#111111]">
              TIER {article.tier}
            </span>
            <span className={`px-2 py-0.5 border ${badge.cls}`}>
              {badge.label}
            </span>
            {article.hasArt153Divergence && (
              <span className="px-2 py-0.5 bg-[#FEF9C3] text-[#854D0E] border border-[#CA8A04]">
                ART. 153(3) DIVERGENCE
              </span>
            )}
          </div>
          <h4 className="text-sm sm:text-base font-extrabold text-[#111111]">
            {article.marginalTitleEn}
          </h4>
          <p className="text-xs font-bold font-bangla text-[#52525B]">
            {article.marginalTitleBn}
          </p>
        </div>

        {/* Direct PDF Jump Links */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
          {article.bnPdfPage && (
            <a
              href={`/api/bcs/constitution/pdf?lang=bn#page=${article.bnPdfPage}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] bg-white hover:bg-[#ECFDF3] font-bold"
            >
              <FileText className="w-3 h-3 text-[#16A34A]" />
              <span>BN PDF p.{article.bnPdfPage}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
          {article.enPdfPage && (
            <a
              href={`/api/bcs/constitution/pdf?lang=en#page=${article.enPdfPage}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] bg-white hover:bg-[#ECFDF3] font-bold"
            >
              <FileText className="w-3 h-3 text-[#16A34A]" />
              <span>EN PDF p.{article.enPdfPage}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      </div>

      {/* Zero-Knowledge Beginner Plain Summary */}
      <div className="px-4 py-3 bg-[#ECFDF3] border-b border-[#16A34A] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div>
          <span className="font-mono text-[10px] font-extrabold text-[#15803D] uppercase">
            সহজ বাংলা সারসংক্ষেপ (Beginner Anchor)
          </span>
          <p className="mt-0.5 font-bangla text-[#111111] font-medium leading-relaxed">
            {article.plainCholitoSummaryBn}
          </p>
        </div>
        <div>
          <span className="font-mono text-[10px] font-extrabold text-[#15803D] uppercase">
            Plain English Concept
          </span>
          <p className="mt-0.5 text-[#111111] font-medium leading-relaxed">
            {article.plainEnglishSummary}
          </p>
        </div>
      </div>

      {/* Red-Pen Living-Law Banner */}
      {(article.redPenBannerEn || article.redPenBannerBn) && (
        <div
          className={`px-4 py-2.5 border-b text-xs space-y-1 ${
            article.livingLawStatus === "VOID_STRUCK_DOWN"
              ? "bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]"
              : article.livingLawStatus === "SUB_JUDICE_CONTESTED"
              ? "bg-[#FFF7ED] border-[#EA580C] text-[#9A3412]"
              : "bg-[#EFF6FF] border-[#2563EB] text-[#1E3A8A]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              RED-PEN LIVING LAW CHECK (2024–2027)
            </span>
            {hasOperativeOverlay && (
              <button
                type="button"
                onClick={() => setShowPrintedBehindOverlay((v) => !v)}
                className="text-[10px] font-mono font-bold underline cursor-pointer"
              >
                {showPrintedBehindOverlay
                  ? "Show Operative Living Text"
                  : "Compare Old Printed bdlaws Text"}
              </button>
            )}
          </div>
          <p className="font-semibold">
            {isEn ? article.redPenBannerEn : article.redPenBannerBn}
          </p>
        </div>
      )}

      {/* Art. 153(3) Divergence Alert */}
      {article.art153DivergenceNote && (
        <div className="px-4 py-2.5 bg-[#FFFDF0] border-b border-[#CA8A04] text-xs space-y-0.5">
          <div className="font-mono text-[10px] font-extrabold text-[#854D0E] flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" />
            ART. 153(3) BANGLA-PREVAILS DIVERGENCE
          </div>
          <div className="text-[#111111]">
            <strong className="font-bangla">
              বাংলা: &ldquo;{article.art153DivergenceNote.banglaNuance}&rdquo;
            </strong>{" "}
            vs{" "}
            <strong>
              EN: &ldquo;{article.art153DivergenceNote.englishNuance}&rdquo;
            </strong>{" "}
            — {article.art153DivergenceNote.examTrapExplanation}
          </div>
        </div>
      )}

      {/* Two-Column Fold Bar */}
      {showFoldControls && onChangeFoldMode && (
        <div className="px-4 py-2 bg-[#F4F4F0] border-b border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[10px] font-bold text-[#52525B]">
            TWO-COLUMN FOLD RECALL:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { k: "split", label: "Split View (BN + EN)" },
                { k: "fold_en", label: "Fold English (Recall EN)" },
                { k: "fold_bn", label: "Fold বাংলা (Recall BN)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.k}
                type="button"
                onClick={() => {
                  onChangeFoldMode(opt.k);
                  setRevealedFold(false);
                }}
                className={`px-2.5 py-1 text-[11px] font-mono font-bold border cursor-pointer ${
                  foldMode === opt.k
                    ? "bg-[#111111] text-[#FACC15] border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Side-by-Side Clauses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E4E4DF]">
        {/* Bangla Column */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#52525B]">
            <span>বাংলা নির্ভরযোগ্য পাঠ (ACT-957 • SHADHU)</span>
            {foldMode === "fold_bn" && (
              <button
                type="button"
                onClick={() => setRevealedFold((v) => !v)}
                className="inline-flex items-center gap-1 text-[#16A34A] cursor-pointer"
              >
                {revealedFold ? (
                  <EyeOff className="w-3 h-3" />
                ) : (
                  <Eye className="w-3 h-3" />
                )}
                <span>{revealedFold ? "Hide" : "Reveal বাংলা"}</span>
              </button>
            )}
          </div>

          {foldMode === "fold_bn" && !revealedFold ? (
            <button
              type="button"
              onClick={() => setRevealedFold(true)}
              className="w-full py-10 px-4 border-2 border-dashed border-[#111111] bg-[#FBFBF8] text-center text-xs font-mono font-bold text-[#52525B] hover:bg-[#ECFDF3] cursor-pointer"
            >
              [ বাংলা পাঠ ভাঁজ করা ] ইংরেজি পড়ে মনে মনে বাংলা সাধু পাঠ ও মূল কথা বলুন — তারপর ক্লিক করুন
            </button>
          ) : (
            <div className="text-sm font-bangla leading-relaxed text-[#111111] whitespace-pre-line">
              {highlightShadhuText(
                displayedBn,
                article.shadhuTermsInArticle,
                handleSelectTerm
              )}
            </div>
          )}
        </div>

        {/* English Column */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[#52525B]">
            <span>AUTHORIZED ENGLISH TEXT (ACT-367)</span>
            {foldMode === "fold_en" && (
              <button
                type="button"
                onClick={() => setRevealedFold((v) => !v)}
                className="inline-flex items-center gap-1 text-[#16A34A] cursor-pointer"
              >
                {revealedFold ? (
                  <EyeOff className="w-3 h-3" />
                ) : (
                  <Eye className="w-3 h-3" />
                )}
                <span>{revealedFold ? "Hide" : "Reveal EN"}</span>
              </button>
            )}
          </div>

          {foldMode === "fold_en" && !revealedFold ? (
            <button
              type="button"
              onClick={() => setRevealedFold(true)}
              className="w-full py-10 px-4 border-2 border-dashed border-[#111111] bg-[#FBFBF8] text-center text-xs font-mono font-bold text-[#52525B] hover:bg-[#ECFDF3] cursor-pointer"
            >
              [ ENGLISH FOLDED ] Read বাংলা on the left &amp; recall the exact English rule — click to reveal
            </button>
          ) : (
            <div className="text-xs sm:text-sm leading-relaxed text-[#111111] whitespace-pre-line">
              {displayedEn}
            </div>
          )}
        </div>
      </div>

      {/* Inline Shadhu Tooltip Box */}
      {(selectedTerm || article.shadhuTermsInArticle.length > 0) && (
        <div className="px-4 py-2.5 bg-[#FBFBF8] border-t border-[#E4E4DF] space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-bold text-[#52525B]">
              SHADHU GLOSSARY IN THIS CLAUSE:
            </span>
            {article.shadhuTermsInArticle.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTerm(t)}
                className={`px-2 py-0.5 border font-bangla text-[11px] cursor-pointer ${
                  selectedTerm?.id === t.id
                    ? "bg-[#16A34A] text-white border-[#111111] font-bold"
                    : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                }`}
              >
                {t.termBn}
              </button>
            ))}
          </div>
          {selectedTerm && (
            <div className="p-2.5 bg-white border border-[#16A34A] flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="font-bangla text-[#111111]">
                  {selectedTerm.termBn}
                </strong>{" "}
                <span className="text-[#52525B]">
                  (সহজ বাংলা: {selectedTerm.cholitoBn})
                </span>{" "}
                →{" "}
                <strong className="text-[#15803D]">
                  {selectedTerm.termEn}
                </strong>
                {selectedTerm.examTrap && (
                  <span className="ml-2 text-[11px] text-[#B45309] font-semibold">
                    · Trap: {selectedTerm.examTrap}
                  </span>
                )}
              </div>
              <span className="font-mono text-[10px] text-[#52525B]">
                {selectedTerm.articleAnchor}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Structural "Why?" + 3-Layer Written Brief + Footnotes */}
      <div className="px-4 py-2.5 bg-[#FBFBF8] border-t border-[#E4E4DF] space-y-2 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-[#52525B]">
            <strong className="text-[#111111] inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#16A34A]" />
              Why this clause exists:
            </strong>{" "}
            {article.whyClauseExistsNote}
          </p>
          {(article.footnotesEn.length > 0 || article.footnotesBn.length > 0) && (
            <button
              type="button"
              onClick={() => setShowFootnotes((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#111111] underline cursor-pointer shrink-0"
            >
              <BookOpen className="w-3 h-3 text-[#16A34A]" />
              <span>
                {showFootnotes ? "Hide" : "Show"} Amendment Footnotes (
                {Math.max(article.footnotesEn.length, article.footnotesBn.length)}
                )
              </span>
            </button>
          )}
        </div>

        {article.threeLayerWrittenBrief && (
          <div className="p-2.5 bg-white border border-[#111111] grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
            <div>
              <span className="font-mono font-bold text-[#52525B]">
                1. STATUTORY BASELINE:
              </span>
              <p className="text-[#111111] mt-0.5">
                {article.threeLayerWrittenBrief.layer1Statutory1972}
              </p>
            </div>
            <div>
              <span className="font-mono font-bold text-[#1D4ED8]">
                2. OPERATIVE SC LAW (2024–26):
              </span>
              <p className="text-[#111111] mt-0.5">
                {article.threeLayerWrittenBrief.layer2Judicial2024_2026}
              </p>
            </div>
            <div>
              <span className="font-mono font-bold text-[#15803D]">
                3. 2026–27 REFORM HORIZON:
              </span>
              <p className="text-[#111111] mt-0.5">
                {article.threeLayerWrittenBrief.layer3Reform2026_2027}
              </p>
            </div>
          </div>
        )}

        {showFootnotes && (
          <div className="p-2.5 bg-white border border-[#E4E4DF] grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
            <div className="space-y-1">
              <div className="font-mono font-bold text-[#52525B]">
                BN FOOTNOTES (act-957)
              </div>
              {article.footnotesBn.map((f) => (
                <div key={f.num} className="font-bangla text-[#111111]">
                  <span className="font-mono font-bold">[{f.num}]</span> {f.text}
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <div className="font-mono font-bold text-[#52525B]">
                EN FOOTNOTES (act-367)
              </div>
              {article.footnotesEn.map((f) => (
                <div key={f.num} className="text-[#111111]">
                  <span className="font-mono font-bold">[{f.num}]</span> {f.text}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
