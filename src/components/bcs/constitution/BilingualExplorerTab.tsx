"use client";

import { useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type {
  ArticleFullDetailDTO,
  ArticleIndexItemDTO,
  ConstCardTag,
  ConstitutionUnitProgressDTO,
} from "@/lib/bcs/constitution-types";
import {
  SplitBilingualReader,
  type FoldMode,
} from "./SplitBilingualReader";

interface BilingualExplorerTabProps {
  articleIndex: ArticleIndexItemDTO[];
  unitProgressMap: Record<number, ConstitutionUnitProgressDTO>;
  initialArticles: ArticleFullDetailDTO[];
  onRefreshWorkspace: () => Promise<void>;
}

export function BilingualExplorerTab({
  articleIndex,
  unitProgressMap,
  initialArticles,
  onRefreshWorkspace,
}: BilingualExplorerTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [query, setQuery] = useState("");
  const [partFilter, setPartFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedKey, setSelectedKey] = useState<string>(
    initialArticles[0]?.articleKey ?? "art_7"
  );
  const [loadedArticle, setLoadedArticle] =
    useState<ArticleFullDetailDTO | null>(initialArticles[0] ?? null);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [foldMode, setFoldMode] = useState<FoldMode>("split");
  const [serverMatches, setServerMatches] = useState<string[] | null>(null);

  // Add custom trap card modal
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTag, setCustomTag] = useState<ConstCardTag>("TRP");
  const [customQBn, setCustomQBn] = useState("");
  const [customQEn, setCustomQEn] = useState("");
  const [customABn, setCustomABn] = useState("");
  const [customAEn, setCustomAEn] = useState("");
  const [customMsg, setCustomMsg] = useState<string | null>(null);
  const [savingCustom, setSavingCustom] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articleIndex.filter((item) => {
      if (partFilter === "schedules" && !item.isSchedule) return false;
      if (partFilter === "preamble" && item.articleKey !== "preamble")
        return false;
      if (
        /^\d+$/.test(partFilter) &&
        item.partNumber !== Number(partFilter)
      ) {
        return false;
      }
      if (tierFilter !== "all" && item.tier !== tierFilter) return false;
      if (statusFilter === "modified") {
        if (item.livingLawStatus === "ACTIVE_INTACT" && !item.redPenBannerEn) {
          return false;
        }
      } else if (statusFilter === "divergence") {
        if (!item.hasArt153Divergence) return false;
      } else if (statusFilter === "decoded") {
        if (!item.unitNumber || !unitProgressMap[item.unitNumber]?.cardsUnlocked) {
          return false;
        }
      }

      if (!q) return true;
      if (serverMatches) return serverMatches.includes(item.articleKey);
      return (
        item.numberEn.toLowerCase().includes(q) ||
        item.numberBn.includes(q) ||
        item.marginalTitleEn.toLowerCase().includes(q) ||
        item.marginalTitleBn.includes(q) ||
        item.plainEnglishSummary.toLowerCase().includes(q) ||
        item.plainCholitoSummaryBn.includes(q)
      );
    });
  }, [
    articleIndex,
    partFilter,
    tierFilter,
    statusFilter,
    query,
    serverMatches,
    unitProgressMap,
  ]);

  async function selectArticle(articleKey: string) {
    setSelectedKey(articleKey);
    setLoadingArticle(true);
    setShowCustomForm(false);
    setCustomMsg(null);
    try {
      const res = await fetch(
        `/api/bcs/constitution/article?key=${encodeURIComponent(articleKey)}`
      );
      if (res.ok) {
        const json = (await res.json()) as { article: ArticleFullDetailDTO };
        setLoadedArticle(json.article);
      }
    } finally {
      setLoadingArticle(false);
    }
  }

  async function runServerFullTextSearch() {
    const q = query.trim();
    if (!q) {
      setServerMatches(null);
      return;
    }
    const res = await fetch(
      `/api/bcs/constitution/article?q=${encodeURIComponent(q)}`
    );
    if (res.ok) {
      const json = (await res.json()) as { items: ArticleIndexItemDTO[] };
      setServerMatches(json.items.map((i) => i.articleKey));
    }
  }

  async function handleSaveCustomCard(e: React.FormEvent) {
    e.preventDefault();
    if (!loadedArticle || savingCustom) return;
    setSavingCustom(true);
    setCustomMsg(null);
    try {
      const res = await fetch("/api/bcs/constitution/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitNumber: loadedArticle.unitNumber ?? 1,
          articleKey: loadedArticle.articleKey,
          partNumber: loadedArticle.partNumber,
          cardTag: customTag,
          direction: "minimal_pair_trap",
          frontPromptBn: customQBn,
          frontPromptEn: customQEn,
          backAnswerBn: customABn,
          backAnswerEn: customAEn,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCustomMsg(json.error || "Failed to add card.");
      } else {
        setCustomMsg(
          json.ceilingWarning ??
            "✓ Custom trap card added directly to your FSRS-6 queue!"
        );
        setCustomQBn("");
        setCustomQEn("");
        setCustomABn("");
        setCustomAEn("");
        await onRefreshWorkspace();
      }
    } finally {
      setSavingCustom(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Beginner Explorer Usage Guide */}
      <section className="card-crisp bg-[#F0FDF4] border border-[#16A34A] p-3.5 text-xs font-bangla space-y-1">
        <p className="text-[#111111]">
          <strong>সংবিধান এক্সপ্লোরার কীভাবে ব্যবহার করবেন:</strong> সার্চ বক্সে সংখ্যা (<code>70</code> বা <code>৭০</code>) বা শব্দ (<code>ন্যায়পাল</code>, <code>Certiorari</code>) লিখে খুঁজুন; ড্রপডাউন দিয়ে ভাগ (Part) ফিল্টার করুন। নিচে বাংলা পাঠে <span className="underline decoration-dotted decoration-[#16A34A] font-bold">সবুজ দাগযুক্ত</span> সাধু শব্দে ক্লিক করলে সহজ অর্থ ও ইংরেজি দেখতে পাবেন।
        </p>
        <p className="text-[#52525B]">
          <strong>How to use:</strong> Search by number/keyword, filter by Part/Tier/Living-Law, click green underlined Bangla terms for meanings, or click <code>BN PDF / EN PDF</code> to jump to the exact page.
        </p>
      </section>

      {/* Search & Filters */}
      <section className="card-crisp bg-white p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value.trim()) setServerMatches(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") void runServerFullTextSearch();
              }}
              placeholder="Search Article # (70 / ৭০), Shadhu term (ন্যায়পাল / উৎপ্রেষণ), or English keyword (Certiorari)..."
              className="input-minimal pl-9 text-xs font-bangla"
            />
          </div>
          <button
            type="button"
            onClick={() => void runServerFullTextSearch()}
            className="btn-primary px-4 py-2 text-xs shrink-0"
          >
            Full-Text Search
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <select
            value={partFilter}
            onChange={(e) => setPartFilter(e.target.value)}
            className="input-minimal text-xs font-mono py-1 w-auto"
          >
            <option value="all">All Parts &amp; Schedules ({articleIndex.length})</option>
            <option value="preamble">Preamble</option>
            <option value="1">Part I: Republic (1–7B)</option>
            <option value="2">Part II: FPSP (8–25)</option>
            <option value="3">Part III: Rights (26–47A)</option>
            <option value="4">Part IV: Executive (48–64)</option>
            <option value="5">Part V: Legislature (65–93)</option>
            <option value="6">Part VI: Judiciary (94–117A)</option>
            <option value="7">Part VII: Elections (118–126)</option>
            <option value="8">Part VIII: CAG (127–132)</option>
            <option value="9">Part IX/IXA: Services &amp; Emergency (133–141C)</option>
            <option value="10">Part X: Amendment (142)</option>
            <option value="11">Part XI: Misc (143–153)</option>
            <option value="schedules">Schedules 1–7</option>
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="input-minimal text-xs font-mono py-1 w-auto"
          >
            <option value="all">All Tiers</option>
            <option value="A">Tier A (Core Verbatim)</option>
            <option value="B">Tier B (Mechanism)</option>
            <option value="C">Tier C (Cluster)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-minimal text-xs font-mono py-1 w-auto"
          >
            <option value="all">All Statuses</option>
            <option value="modified">Living-Law Modified (2024–27)</option>
            <option value="divergence">Art. 153(3) Divergences</option>
            <option value="decoded">Decoded ✓</option>
          </select>
        </div>
      </section>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Article List */}
        <aside className="lg:col-span-4 border-2 border-[#111111] bg-white max-h-[75vh] overflow-y-auto divide-y divide-[#E4E4DF]">
          <div className="sticky top-0 bg-[#111111] text-white px-3 py-2 text-[11px] font-mono font-bold">
            {filtered.length} ARTICLES / SCHEDULES
          </div>
          {filtered.map((item) => {
            const active = item.articleKey === selectedKey;
            const decoded = Boolean(
              item.unitNumber && unitProgressMap[item.unitNumber]?.cardsUnlocked
            );
            return (
              <button
                key={item.articleKey}
                type="button"
                onClick={() => void selectArticle(item.articleKey)}
                className={`w-full text-left px-3 py-2.5 transition-colors cursor-pointer ${
                  active
                    ? "bg-[#ECFDF3] border-l-4 border-[#16A34A]"
                    : "hover:bg-[#FBFBF8]"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                  <span className="text-[#111111]">
                    {item.numberEn} • {item.numberBn}
                  </span>
                  <div className="flex items-center gap-1">
                    {item.livingLawStatus !== "ACTIVE_INTACT" && (
                      <span className="px-1 bg-[#FEF2F2] text-[#B91C1C] border border-[#DC2626]">
                        LIVE
                      </span>
                    )}
                    <span className="px-1 bg-[#F4F4F0] border border-[#E4E4DF]">
                      T-{item.tier}
                    </span>
                    {decoded && <span className="text-[#16A34A]">✓</span>}
                  </div>
                </div>
                <div className="text-xs font-bold text-[#111111] mt-0.5 truncate">
                  {item.marginalTitleEn}
                </div>
                <div className="text-[11px] font-bangla text-[#52525B] truncate">
                  {item.marginalTitleBn}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Full Bilingual Reader */}
        <div className="lg:col-span-8 space-y-4">
          {loadingArticle ? (
            <div className="py-20 flex justify-center bg-white border-2 border-[#111111]">
              <AlMuflihSpinner label="Loading authentic bilingual text..." />
            </div>
          ) : loadedArticle ? (
            <>
              <SplitBilingualReader
                article={loadedArticle}
                foldMode={foldMode}
                onChangeFoldMode={setFoldMode}
                isEn={isEn}
              />

              {/* Custom Card Creator */}
              <div className="bg-white border border-[#111111] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#111111]">
                    CREATE CUSTOM PERSONAL TRAP CARD FOR {loadedArticle.numberEn}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm((v) => !v)}
                    className="btn-outline-ink px-3 py-1 text-xs"
                  >
                    {showCustomForm ? (
                      <>
                        <X className="w-3.5 h-3.5" />
                        <span>Close</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Custom Card</span>
                      </>
                    )}
                  </button>
                </div>

                {showCustomForm && (
                  <form onSubmit={handleSaveCustomCard} className="space-y-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <label className="font-mono font-bold">Tag:</label>
                      <select
                        value={customTag}
                        onChange={(e) =>
                          setCustomTag(e.target.value as ConstCardTag)
                        }
                        className="input-minimal text-xs font-mono py-1 w-32"
                      >
                        {["TRP", "ART", "NUM", "OFF", "LEX", "AMD", "CAS"].map(
                          (t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        required
                        value={customQBn}
                        onChange={(e) => setCustomQBn(e.target.value)}
                        placeholder="Bangla Front Prompt..."
                        className="input-minimal text-xs font-bangla"
                      />
                      <input
                        required
                        value={customQEn}
                        onChange={(e) => setCustomQEn(e.target.value)}
                        placeholder="English Front Prompt..."
                        className="input-minimal text-xs"
                      />
                      <input
                        required
                        value={customABn}
                        onChange={(e) => setCustomABn(e.target.value)}
                        placeholder="Atomic Bangla Answer (<= 22 words)..."
                        className="input-minimal text-xs font-bangla"
                      />
                      <input
                        required
                        value={customAEn}
                        onChange={(e) => setCustomAEn(e.target.value)}
                        placeholder="Atomic English Answer (<= 22 words)..."
                        className="input-minimal text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingCustom}
                      className="btn-primary px-4 py-1.5 text-xs"
                    >
                      {savingCustom ? "Saving..." : "Save to FSRS-6 Queue ✓"}
                    </button>
                  </form>
                )}

                {customMsg && (
                  <div className="text-xs font-bold text-[#15803D]">
                    {customMsg}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
