"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  Check,
  Eye,
  EyeOff,
  Hammer,
  Scale,
  Search,
  Sparkles,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  ALL_17_AMENDMENTS,
  COMPARISON_MATRICES_7,
  LANDMARK_18_CASES,
} from "@/lib/bcs/constitution/jurisprudence-and-matrices";
import {
  ART_153_DIVERGENCES,
  SHADHU_GRAMMAR_KEY,
  SHADHU_LEXICON_120,
} from "@/lib/bcs/constitution/shadhu-lexicon";
import type {
  ArticleIndexItemDTO,
  ConstitutionCardDTO,
  LivingLawStatus,
} from "@/lib/bcs/constitution-types";

interface MatricesAndLivingLawTabProps {
  articleIndex: ArticleIndexItemDTO[];
  activeCardsSample: ConstitutionCardDTO[];
  leechCards: ConstitutionCardDTO[];
  onRefreshWorkspace: () => Promise<void>;
}

const LIVING_BADGE_MAP: Record<
  LivingLawStatus,
  { label: string; cls: string }
> = {
  ACTIVE_INTACT: {
    label: "OPERATIVE",
    cls: "bg-[#ECFDF3] text-[#15803D] border-[#16A34A]",
  },
  VOID_STRUCK_DOWN: {
    label: "VOID / STRUCK DOWN",
    cls: "bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]",
  },
  RESTORED_LIVE: {
    label: "1972 TEXT RESTORED",
    cls: "bg-[#EFF6FF] text-[#1D4ED8] border-[#2563EB]",
  },
  RESTORED_PROSPECTIVE_DORMANT: {
    label: "PROSPECTIVELY REVIVED",
    cls: "bg-[#FAF5FF] text-[#7E22CE] border-[#9333EA]",
  },
  SUB_JUDICE_CONTESTED: {
    label: "SUB-JUDICE / AD STAY",
    cls: "bg-[#FFF7ED] text-[#C2410C] border-[#EA580C]",
  },
  HISTORICAL_OMITTED: {
    label: "OMITTED",
    cls: "bg-[#F4F4F5] text-[#52525B] border-[#A1A1AA]",
  },
};

export function MatricesAndLivingLawTab({
  articleIndex,
  activeCardsSample,
  leechCards,
  onRefreshWorkspace,
}: MatricesAndLivingLawTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [subView, setSubView] = useState<
    "matrices" | "shadhu" | "cases" | "amendments" | "living_law"
  >("matrices");

  // 7 Comparison Matrices + Quiz Blank-Cell Mode
  const [selectedMatrixId, setSelectedMatrixId] = useState<string>(
    COMPARISON_MATRICES_7[0].id
  );
  const [blankCellMode, setBlankCellMode] = useState(false);
  const [revealedCells, setRevealedCells] = useState<Record<string, boolean>>(
    {}
  );

  // Shadhu Lexicon search
  const [lexQuery, setLexQuery] = useState("");

  // Cases filter
  const [caseFilter, setCaseFilter] = useState<"all" | "living_2024_2027">(
    "all"
  );

  // HIST-PRE-2027 Supersession Form + Leech inline repair
  const [supersedeCardId, setSupersedeCardId] = useState<string>("");
  const [newBackBn, setNewBackBn] = useState("");
  const [newBackEn, setNewBackEn] = useState("");
  const [newBadge, setNewBadge] = useState("2027_UPDATE");
  const [newWhyHook, setNewWhyHook] = useState("");
  const [superseding, setSuperseding] = useState(false);
  const [supersedeFeedback, setSupersedeFeedback] = useState<string | null>(
    null
  );

  const [repairCues, setRepairCues] = useState<Record<string, string>>({});
  const [repairingId, setRepairingId] = useState<string | null>(null);

  const selectedMatrix =
    COMPARISON_MATRICES_7.find((m) => m.id === selectedMatrixId) ??
    COMPARISON_MATRICES_7[0];

  const filteredLexicon = useMemo(() => {
    const q = lexQuery.trim().toLowerCase();
    if (!q) return SHADHU_LEXICON_120;
    return SHADHU_LEXICON_120.filter(
      (item) =>
        item.termBn.toLowerCase().includes(q) ||
        item.cholitoBn.toLowerCase().includes(q) ||
        item.termEn.toLowerCase().includes(q) ||
        item.articleAnchor.toLowerCase().includes(q)
    );
  }, [lexQuery]);

  const livingLawItems = useMemo(() => {
    return articleIndex.filter(
      (a) =>
        a.livingLawStatus !== "ACTIVE_INTACT" || Boolean(a.redPenBannerEn)
    );
  }, [articleIndex]);

  const filteredCases = useMemo(() => {
    if (caseFilter === "living_2024_2027") {
      return LANDMARK_18_CASES.filter((c) => c.isLivingLaw2024_2027);
    }
    return LANDMARK_18_CASES;
  }, [caseFilter]);

  function toggleCellReveal(key: string) {
    setRevealedCells((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSupersedeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supersedeCardId || !newBackBn.trim() || !newBackEn.trim()) return;
    setSuperseding(true);
    setSupersedeFeedback(null);
    try {
      const res = await fetch(
        `/api/bcs/constitution/cards/${supersedeCardId}/supersede-2027`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            newBackAnswerBn: newBackBn.trim(),
            newBackAnswerEn: newBackEn.trim(),
            livingLawBadge: newBadge.trim() || "2027_UPDATE",
            elaborationWhyHook: newWhyHook.trim() || undefined,
          }),
        }
      );
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(d.error ?? "Supersession failed.");
      setSupersedeFeedback(
        "Old rule archived as HIST-PRE-2027 (revlogs preserved) & new 2027_UPDATE card unlocked at top of your queue!"
      );
      setSupersedeCardId("");
      setNewBackBn("");
      setNewBackEn("");
      setNewWhyHook("");
      await onRefreshWorkspace();
    } catch (err) {
      setSupersedeFeedback(
        err instanceof Error ? err.message : "Supersession failed."
      );
    } finally {
      setSuperseding(false);
    }
  }

  async function handleClearLeech(card: ConstitutionCardDTO) {
    setRepairingId(card.id);
    try {
      const cue =
        repairCues[card.id] ?? card.personalMemoryCue ?? "";
      const res = await fetch(`/api/bcs/constitution/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personalMemoryCue: cue,
          clearLeechRepair: true,
        }),
      });
      if (res.ok) {
        await onRefreshWorkspace();
      }
    } finally {
      setRepairingId(null);
    }
  }

  const subViews = [
    {
      id: "matrices" as const,
      labelEn: "7 Comparison Matrices",
      labelBn: "৭টি তুলনামূলক ছক",
    },
    {
      id: "shadhu" as const,
      labelEn: "Shadhu Key & 120 Lexicon",
      labelBn: "সাধু চাবি ও ১২০ শব্দকোষ",
    },
    {
      id: "cases" as const,
      labelEn: "18 Landmark Cases",
      labelBn: "১৮টি যুগান্তকারী মামলা",
    },
    {
      id: "amendments" as const,
      labelEn: "17 Amendments Timeline",
      labelBn: "১৭টি সংশোধনী টাইমলাইন",
    },
    {
      id: "living_law" as const,
      labelEn: "2024–2027 Living Law & HIST-PRE-2027",
      labelBn: "২০২৪–২৭ জীবন্ত আইন ও সুপারসিডার",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Beginner Usage Guide */}
      <section className="card-crisp bg-[#F0FDF4] border border-[#16A34A] p-3.5 text-xs font-bangla space-y-1">
        <p className="text-[#111111]">
          <strong>এই অংশে ৫টি রেফারেন্স টুল আছে:</strong> ① <strong>৭টি তুলনামূলক ছক</strong> (শুক্রবার <code>Blank-Cell Mode</code> অন করে না দেখে বলার অনুশীলন করুন) • ② <strong>১২টি সাধু ভাষার চাবি ও ১২০ শব্দকোষ</strong> • ③ <strong>১৮টি মামলা</strong> • ④ <strong>১৭টি সংশোধনী</strong> • ⑤ <strong>২০২৪–২৭ জীবন্ত আইন</strong> (নতুন হলে <code>HIST-PRE-2027</code> ফর্মে এখনই হাত দেওয়ার দরকার নেই—২০২৭ সালে নতুন সংশোধনী পাশ হলে তখন ব্যবহার করবেন)।
        </p>
        <p className="text-[#52525B]">
          <strong>How to use:</strong> Use Sub-tabs ①–⑤ for quick look-up, blank-cell table practice on Day 6, Shadhu word decoding, and 18 SC case citations. Leave <code>HIST-PRE-2027</code> untouched until Parliament passes a new 2027 amendment.
        </p>
      </section>

      {/* Sub-navigation bar */}
      <div className="flex flex-wrap gap-2">
        {subViews.map((sv) => {
          const active = subView === sv.id;
          return (
            <button
              key={sv.id}
              type="button"
              onClick={() => setSubView(sv.id)}
              className={`px-3.5 py-2 text-xs font-bold border-2 transition-all cursor-pointer ${
                active
                  ? "bg-[#111111] text-white border-[#111111] shadow-[3px_3px_0px_#16A34A]"
                  : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              {isEn ? sv.labelEn : sv.labelBn}
            </button>
          );
        })}
      </div>

      {/* 1. 7 Comparison Matrices + Quiz Blank-Cell Mode */}
      {subView === "matrices" && (
        <div className="space-y-4">
          <div className="card-crisp p-4 bg-[#FBFBF8] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {COMPARISON_MATRICES_7.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => {
                    setSelectedMatrixId(mat.id);
                    setRevealedCells({});
                  }}
                  className={`px-3 py-1.5 text-xs font-mono font-bold border-2 cursor-pointer ${
                    selectedMatrix.id === mat.id
                      ? "bg-[#16A34A] text-white border-[#111111]"
                      : "bg-white text-[#111111] border-[#D4D4CE] hover:border-[#111111]"
                  }`}
                >
                  {isEn
                    ? mat.titleEn.split(".")[0] +
                      ". " +
                      mat.titleEn.split(".")[1]?.split("(")[0].trim()
                    : mat.titleBn.split("(")[0].trim()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setBlankCellMode((p) => !p);
                setRevealedCells({});
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-2 cursor-pointer ${
                blankCellMode
                  ? "bg-[#111111] text-[#4ADE80] border-[#111111] shadow-[2px_2px_0px_#16A34A]"
                  : "bg-white text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
              }`}
            >
              {blankCellMode ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span>
                {blankCellMode
                  ? "Quiz Blank-Cell Mode: ON (Click any cell to reveal)"
                  : "Toggle Quiz Blank-Cell Mode (Day 6 Recall)"}
              </span>
            </button>
          </div>

          <section className="card-featured p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111111]">
                  {isEn ? selectedMatrix.titleEn : selectedMatrix.titleBn}
                </h3>
                <p className="text-xs text-[#52525B] font-bangla">
                  {isEn ? selectedMatrix.titleBn : selectedMatrix.titleEn}
                </p>
              </div>
              <span className="badge-emerald text-[10px]">
                {selectedMatrix.articleScope}
              </span>
            </div>

            <div className="overflow-x-auto border-2 border-[#111111]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#111111] text-white font-mono">
                    {selectedMatrix.headers.map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 border-r border-[#27272A] last:border-r-0"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedMatrix.rows.map((row, rIdx) => (
                    <tr
                      key={row.id}
                      className={
                        rIdx % 2 === 0
                          ? "bg-white border-t border-[#E4E4DF]"
                          : "bg-[#FBFBF8] border-t border-[#E4E4DF]"
                      }
                    >
                      {row.cells.map((cell, cIdx) => {
                        const cellKey = `${selectedMatrix.id}_${row.id}_${cIdx}`;
                        const hidden =
                          blankCellMode && cIdx > 0 && !revealedCells[cellKey];
                        return (
                          <td
                            key={cellKey}
                            className={`px-3 py-2.5 border-r border-[#E4E4DF] last:border-r-0 align-top ${
                              cIdx === 0
                                ? "font-bold text-[#111111]"
                                : "text-[#27272A]"
                            }`}
                          >
                            {hidden ? (
                              <button
                                type="button"
                                onClick={() => toggleCellReveal(cellKey)}
                                className="w-full text-left px-2 py-1 bg-[#FEF3C7] border border-dashed border-[#D97706] text-[#92400E] font-mono text-[11px] hover:bg-[#FDE68A] cursor-pointer"
                              >
                                [ Click to reveal from memory ]
                              </button>
                            ) : (
                              <span>{cell}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedMatrix.rows.some((r) => r.trapNote) && (
              <div className="bg-[#FEF2F2] border-l-4 border-[#DC2626] p-3 space-y-1 text-xs">
                <p className="font-mono font-bold text-[#B91C1C] uppercase text-[10px]">
                  HIGH-YIELD TRAP NOTES IN THIS MATRIX
                </p>
                {selectedMatrix.rows
                  .filter((r) => r.trapNote)
                  .map((r) => (
                    <p key={r.id} className="text-[#7F1D1D]">
                      • <strong>{r.cells[0]}:</strong> {r.trapNote}
                    </p>
                  ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* 2. 12-Marker Shadhu Grammar Key + 120 Term Lexicon + Art. 153(3) Divergences */}
      {subView === "shadhu" && (
        <div className="space-y-6">
          <section className="card-featured p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-bold text-[#111111]">
                Week 1 Accelerator: 12-Marker{" "}
                <span className="italic">Shadhu Bhasha</span> Statutory
                Grammar Key
              </h3>
              <span className="badge-emerald">90% Reading Speed Unlock</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SHADHU_GRAMMAR_KEY.map((m) => (
                <div
                  key={m.id}
                  className="p-3 bg-[#FBFBF8] border-2 border-[#111111] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bangla font-bold text-sm text-[#15803D]">
                      {m.shadhuBn}
                    </span>
                    <span className="text-[11px] font-mono font-bold bg-[#111111] text-white px-2 py-0.5">
                      {m.englishLegal}
                    </span>
                  </div>
                  <p className="text-xs text-[#27272A] font-bangla">
                    চলিত: <strong>{m.cholitoBn}</strong>
                  </p>
                  <p className="text-[11px] text-[#52525B] font-bangla">
                    উদাহরণ: {m.exampleBn}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="card-crisp p-5 space-y-3 bg-[#FFFBEB] border-2 border-[#D97706]">
            <h3 className="font-serif text-base font-bold text-[#92400E] flex items-center gap-2">
              <Scale className="w-4 h-4" />
              <span>
                Article 153(3) Divergence Master List (Bangla Prevails Over
                English)
              </span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ART_153_DIVERGENCES.map((div) => (
                <div
                  key={div.id}
                  className="bg-white border border-[#D97706] p-3 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#B45309]">
                      {div.provisionLabel}
                    </span>
                    <span className="text-[10px] font-mono bg-[#FEF3C7] text-[#92400E] px-1.5 py-0.5">
                      153(3)
                    </span>
                  </div>
                  <p className="font-bangla text-[#111111]">
                    <strong>BN:</strong> {div.banglaWording}
                  </p>
                  <p className="text-[#27272A]">
                    <strong>EN:</strong> {div.englishWording}
                  </p>
                  <p className="text-[11px] text-[#15803D] font-medium">
                    Prevailing Rule: {div.prevailingMeaning}
                  </p>
                  <p className="text-[11px] text-[#52525B]">
                    BCS Tip: {div.examDeploymentTip}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="card-crisp p-5 space-y-3 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-[#16A34A]" />
                <span>
                  120-Term Constitutional Legal Glossary (সাধু ↔ চলিত ↔
                  English)
                </span>
              </h3>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lexQuery}
                  onChange={(e) => setLexQuery(e.target.value)}
                  placeholder="Search term, article, English..."
                  className="input-minimal pl-8 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto border border-[#D4D4CE] max-h-[520px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[#111111] text-white font-mono">
                  <tr>
                    <th className="px-3 py-2">Shadhu Term (BN)</th>
                    <th className="px-3 py-2">Cholito Meaning</th>
                    <th className="px-3 py-2">English Constitutional Term</th>
                    <th className="px-3 py-2">Anchor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLexicon.map((item, idx) => (
                    <tr
                      key={item.id}
                      className={
                        idx % 2 === 0
                          ? "bg-white border-t border-[#E4E4DF]"
                          : "bg-[#FBFBF8] border-t border-[#E4E4DF]"
                      }
                    >
                      <td className="px-3 py-2 font-bangla font-bold text-[#111111]">
                        {item.termBn}
                      </td>
                      <td className="px-3 py-2 font-bangla text-[#27272A]">
                        {item.cholitoBn}
                      </td>
                      <td className="px-3 py-2 text-[#15803D] font-semibold">
                        {item.termEn}
                        {item.examTrap && (
                          <span className="block text-[10px] text-[#B91C1C] font-normal">
                            Trap: {item.examTrap}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-[#52525B]">
                        {item.articleAnchor}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* 3. 18 Landmark Supreme Court Cases */}
      {subView === "cases" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#111111]">
                18 Landmark Supreme Court Cases (BCS Written & Viva Shield)
              </h3>
              <p className="text-xs text-[#52525B]">
                Includes the 4 cornerstone 2024–2026 Appellate Division
                decisions alongside classical Basic Structure precedents.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCaseFilter("all")}
                className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
                  caseFilter === "all"
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111]"
                }`}
              >
                All 18 Cases
              </button>
              <button
                type="button"
                onClick={() => setCaseFilter("living_2024_2027")}
                className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
                  caseFilter === "living_2024_2027"
                    ? "bg-[#DC2626] text-white border-[#111111]"
                    : "bg-white text-[#B91C1C] border-[#DC2626]"
                }`}
              >
                2024–2027 Red-Pen Holdings Only
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredCases.map((c) => (
              <div
                key={c.id}
                className={`card-crisp p-4 space-y-2 ${
                  c.isLivingLaw2024_2027
                    ? "border-2 border-[#DC2626] bg-[#FFFDFB]"
                    : "bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-[#16A34A]">
                      CASE #{String(c.rank).padStart(2, "0")} • {c.articles}
                    </span>
                    <h4 className="font-serif text-base font-bold text-[#111111]">
                      {c.caseName}
                    </h4>
                    <p className="text-[11px] font-mono text-[#52525B]">
                      {c.citation}
                    </p>
                  </div>
                  {c.isLivingLaw2024_2027 && (
                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FEF2F2] text-[#B91C1C] border border-[#DC2626] shrink-0">
                      2024–2027
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#27272A] leading-relaxed">
                  {c.ratioDecidendiEn}
                </p>
                <p className="text-xs font-bangla text-[#3F3F46] leading-relaxed bg-[#FBFBF8] p-2 border border-[#E4E4DF]">
                  {c.ratioDecidendiBn}
                </p>
                <p className="text-[11px] font-mono text-[#15803D]">
                  BCS Cue: {c.bcsDeploymentCue}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. 17 Amendments Timeline */}
      {subView === "amendments" && (
        <section className="space-y-4">
          <div className="card-crisp p-4 bg-[#FBFBF8]">
            <h3 className="font-serif text-lg font-bold text-[#111111]">
              All 17 Constitutional Amendments (1973–2018) + Judicial Status
            </h3>
            <p className="text-xs text-[#52525B]">
              Verified through the July 2026 Appellate Division judgment (5th,
              7th, 8th partially, 13th revived, 15th key clauses struck down,
              16th void). Watch Jan 2027 for expected 18th Amendment Bill.
            </p>
          </div>

          <div className="space-y-2.5">
            {ALL_17_AMENDMENTS.map((amd) => {
              const statusCls =
                amd.judicialStatus === "ACTIVE"
                  ? "bg-[#ECFDF3] text-[#15803D] border-[#16A34A]"
                  : amd.judicialStatus === "RESTORED_2025"
                    ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#2563EB]"
                    : amd.judicialStatus === "VOID_STRUCK_DOWN"
                      ? "bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]"
                      : amd.judicialStatus === "PARTIALLY_VOIDED"
                        ? "bg-[#FFF7ED] text-[#C2410C] border-[#EA580C]"
                        : "bg-[#F4F4F5] text-[#52525B] border-[#A1A1AA]";

              return (
                <div
                  key={amd.number}
                  className="card-crisp p-4 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 bg-[#111111] text-white">
                        #{String(amd.number).padStart(2, "0")} • {amd.year}
                      </span>
                      <h4 className="font-serif text-base font-bold text-[#111111]">
                        {isEn ? amd.titleEn : amd.titleBn}
                      </h4>
                    </div>
                    <p className="text-xs text-[#27272A]">
                      {amd.keyProvisionsEn}
                    </p>
                    <p className="text-xs font-bangla text-[#52525B]">
                      {amd.keyProvisionsBn}
                    </p>
                    <p className="text-[11px] font-mono text-[#15803D]">
                      Status Note: {amd.statusNoteEn}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-[10px] font-mono font-bold border self-start shrink-0 ${statusCls}`}
                  >
                    {amd.judicialStatus.replace(/_/g, " ")}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. 2024-2027 Living-Law Status Board + HIST-PRE-2027 Superseder + Leech Surgery */}
      {subView === "living_law" && (
        <div className="space-y-6">
          <section className="card-featured p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
                <span>
                  2024–2027 Living-Law Divergence & Reform Watchlist
                </span>
              </h3>
              <span className="badge-black">12 JAN 2027 ART. 116 & 18TH AMD</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {livingLawItems.map((item) => {
                const badge = LIVING_BADGE_MAP[item.livingLawStatus];
                return (
                  <div
                    key={item.articleKey}
                    className="p-3.5 border-2 border-[#111111] bg-white space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-[#111111]">
                        Art. {item.numberEn} — {item.marginalTitleEn}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#27272A]">
                      {item.redPenBannerEn ?? item.plainEnglishSummary}
                    </p>
                    <p className="text-xs font-bangla text-[#52525B]">
                      {item.redPenBannerBn ?? item.plainCholitoSummaryBn}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 1-Click HIST-PRE-2027 Card Superseder */}
          <section className="card-crisp p-5 bg-[#FFFBEB] border-2 border-[#111111] space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#D97706]" />
                <span>
                  1-Click{" "}
                  <code className="font-mono bg-[#111111] text-white px-1.5 py-0.5 text-sm">
                    HIST-PRE-2027
                  </code>{" "}
                  Card Superseder (18th Amendment / Art. 116 Delta)
                </span>
              </h3>
              <p className="text-xs text-[#52525B] mt-1">
                When Parliament passes the expected 18th Amendment or the AD
                rules on 12 Jan 2027, select the affected unlocked card below:
                its full FSRS-6 revlog history is preserved under{" "}
                <code>HIST-PRE-2027</code> (suspended) while a fresh unlocked{" "}
                <code>2027_UPDATE</code> card enters your deck.
              </p>
            </div>

            {activeCardsSample.length === 0 ? (
              <p className="text-xs font-mono text-[#92400E] bg-white p-3 border border-[#D97706]">
                Decode and unlock at least 1 unit first so active cards appear
                here for safe supersession.
              </p>
            ) : (
              <form
                onSubmit={handleSupersedeSubmit}
                className="grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                <div className="md:col-span-2">
                  <label className="block text-xs font-mono font-bold mb-1">
                    Select Active Unlocked Card to Supersede
                  </label>
                  <select
                    value={supersedeCardId}
                    onChange={(e) => setSupersedeCardId(e.target.value)}
                    className="input-minimal text-xs"
                    required
                  >
                    <option value="">
                      -- Choose an unlocked card ({activeCardsSample.length}{" "}
                      loaded) --
                    </option>
                    {activeCardsSample.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.cardTag}] {c.articleKey} — {c.frontPromptEn.slice(0, 75)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold mb-1">
                    New Operative Rule (English)
                  </label>
                  <textarea
                    rows={2}
                    value={newBackEn}
                    onChange={(e) => setNewBackEn(e.target.value)}
                    placeholder="Exact post-18th Amd / Jan 2027 ruling answer (EN)"
                    className="input-minimal text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold mb-1">
                    নতুন কার্যকর বিধান (বাংলা)
                  </label>
                  <textarea
                    rows={2}
                    value={newBackBn}
                    onChange={(e) => setNewBackBn(e.target.value)}
                    placeholder="সংশোধিত বা ২০২৭ সালের নতুন বিধান (বাংলা)"
                    className="input-minimal text-xs font-bangla"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold mb-1">
                    Living-Law Badge
                  </label>
                  <input
                    type="text"
                    value={newBadge}
                    onChange={(e) => setNewBadge(e.target.value)}
                    className="input-minimal text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold mb-1">
                    Elaboration / Citation Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={newWhyHook}
                    onChange={(e) => setNewWhyHook(e.target.value)}
                    placeholder="e.g., 18th Amendment Act 2027 / AD Final Order"
                    className="input-minimal text-xs"
                  />
                </div>

                <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="submit"
                    disabled={superseding}
                    className="btn-primary text-xs px-4 py-2 disabled:opacity-50"
                  >
                    {superseding ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Tag Old as HIST-PRE-2027 & Spawn 2027 Update</span>
                  </button>
                  {supersedeFeedback && (
                    <span className="text-xs font-mono font-bold text-[#15803D]">
                      {supersedeFeedback}
                    </span>
                  )}
                </div>
              </form>
            )}
          </section>

          {/* 3-Lapse Leech Repair Bench */}
          <section className="card-crisp p-5 bg-white space-y-3">
            <h3 className="font-serif text-lg font-bold text-[#111111] flex items-center gap-2">
              <Hammer className="w-4 h-4 text-[#D97706]" />
              <span>
                Day 7 Leech Repair Queue ({leechCards.length} flagged at 3+
                lapses)
              </span>
            </h3>
            {leechCards.length === 0 ? (
              <p className="text-xs text-[#15803D] font-mono">
                ✓ Zero un-repaired leech cards right now. Your FSRS-6 confusion
                boundaries are clean!
              </p>
            ) : (
              <div className="space-y-3">
                {leechCards.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 border-2 border-[#D97706] bg-[#FFFBEB] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-[#B45309]">
                        [{c.cardTag}] {c.articleKey} • {c.lapses} lapses
                      </span>
                      <span className="text-[11px] text-[#52525B]">
                        Contrast Twin: {c.trapContrastNote ?? "Compare twin article"}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#111111]">
                      {c.frontPromptEn} — <span className="text-[#15803D]">{c.backAnswerEn}</span>
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={
                          repairCues[c.id] ?? c.personalMemoryCue ?? ""
                        }
                        onChange={(e) =>
                          setRepairCues((prev) => ({
                            ...prev,
                            [c.id]: e.target.value,
                          }))
                        }
                        placeholder="Write a 1-line contrast mnemonic separating this from its twin..."
                        className="input-minimal text-xs flex-1"
                      />
                      <button
                        type="button"
                        disabled={repairingId === c.id}
                        onClick={() => void handleClearLeech(c)}
                        className="btn-primary text-xs px-3 py-1.5 shrink-0"
                      >
                        {repairingId === c.id ? (
                          <AlMuflihSpinner size="xs" invert />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Save Cue & Clear Leech Flag</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
