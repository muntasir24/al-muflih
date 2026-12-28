"use client";

import { useMemo, useState } from "react";
import {
  Award,
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Plus,
  Search,
  Star,
  Target,
  Trash2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { MATH_43_WEEK_LADDER } from "@/lib/bcs/math-curriculum";
import {
  OFFICIAL_SYLLABUS_LECTURES,
  OFFICIAL_SYLLABUS_TOPICS,
} from "@/lib/bcs/math-syllabus";
import {
  CORE_20_GEOMETRY_THEOREMS,
  KCST_CODE_SPECS,
  MATH_PHASES,
  MATH_SPIRAL_DAYS,
  MATH_SYLLABUS_CLUSTERS,
  type MathErrorCode,
  type MathErrorItemDTO,
  type MathStatsDTO,
  type MathWeekProgressDTO,
  type MathWeekSpec,
} from "@/lib/bcs/math-types";

interface CurriculumAndErrorVaultTabProps {
  todayLogical: string;
  activeWeekNumber: number;
  weekProgressMap: Record<number, MathWeekProgressDTO>;
  theoremsDoneMap: Record<string, boolean>;
  allVaultItems: MathErrorItemDTO[];
  stats: MathStatsDTO;
  onSelectActiveWeek: (weekNumber: number) => void;
  onRefresh: () => Promise<void>;
}

type VaultFilter =
  | "due"
  | "active"
  | "starred"
  | "mastered"
  | "formulas"
  | "all";

export function CurriculumAndErrorVaultTab({
  todayLogical,
  activeWeekNumber,
  weekProgressMap,
  theoremsDoneMap,
  allVaultItems,
  stats,
  onSelectActiveWeek,
  onRefresh,
}: CurriculumAndErrorVaultTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  const [subView, setSubView] = useState<"roadmap" | "vault">("roadmap");
  const [phaseFilter, setPhaseFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [showTheorems, setShowTheorems] = useState(false);
  const [showSyllabus, setShowSyllabus] = useState(true);
  const [busyWeek, setBusyWeek] = useState<number | null>(null);
  const [busyTheorem, setBusyTheorem] = useState<string | null>(null);
  const [seedingFormulaWk, setSeedingFormulaWk] = useState<number | null>(null);
  const [roadmapFeedback, setRoadmapFeedback] = useState<string | null>(null);

  // Vault filter & Cold Re-Solve Quiz state
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>("active");
  const [codeFilter, setCodeFilter] = useState<MathErrorCode | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [coldQuizMode, setColdQuizMode] = useState(true);
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  async function toggleWeekField(
    weekNumber: number,
    field: "nctbDone" | "maDone" | "formulaSheetDone" | "deliverableDone",
    nextValue: boolean
  ) {
    setBusyWeek(weekNumber);
    try {
      await fetch("/api/bcs/math/weeks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekNumber,
          [field]: nextValue,
        }),
      });
      await onRefresh();
    } finally {
      setBusyWeek(null);
    }
  }

  async function toggleTheorem(theoremId: string, nextVal: boolean) {
    setBusyTheorem(theoremId);
    try {
      await fetch("/api/bcs/math/weeks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekNumber: 21,
          theoremsPatch: { [theoremId]: nextVal },
        }),
      });
      await onRefresh();
    } finally {
      setBusyTheorem(null);
    }
  }

  async function addWeekFormulaToSpiral(w: MathWeekSpec) {
    setSeedingFormulaWk(w.weekNumber);
    setRoadmapFeedback(null);
    try {
      const res = await fetch("/api/bcs/math/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemKind: "formula_sheet",
          syllabusCluster: w.primaryClusters[0] ?? "c1_arithmetic",
          errorCode: "K",
          sourceRef: `Week ${w.weekNumber} • ${w.nctbRef}`,
          problemCue: `Blank-Sheet Formula & Trap Recall — Week ${w.weekNumber} (${w.nctbRef})`,
          selfExplanation: "1-Page-Per-Topic Blank-Sheet Retrieval Spiral",
          correctStrategy: `Math: ${w.mathFocusEn}\nMental Ability: ${w.maFocusEn}\nDeliverable: ${w.deliverableEn}`,
        }),
      });
      if (res.ok) {
        await toggleWeekField(w.weekNumber, "formulaSheetDone", true);
        setRoadmapFeedback(
          `Added Week ${w.weekNumber} (${w.nctbRef}) to your Blank-Sheet Formula Spiral (due D+1)!`
        );
      }
    } finally {
      setSeedingFormulaWk(null);
    }
  }

  async function handleVaultPatch(
    id: string,
    action:
      | "solved_cold"
      | "failed_reset_1d"
      | "toggle_star"
      | "purge_3x_mastered"
  ) {
    setBusyItemId(id);
    try {
      const res = await fetch(`/api/bcs/math/errors/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleVaultDelete(id: string) {
    setBusyItemId(id);
    try {
      const res = await fetch(`/api/bcs/math/errors/${id}`, {
        method: "DELETE",
      });
      if (res.ok) await onRefresh();
    } finally {
      setBusyItemId(null);
    }
  }

  const filteredWeeks = useMemo(() => {
    if (phaseFilter === 0) return MATH_43_WEEK_LADDER;
    return MATH_43_WEEK_LADDER.filter((w) => w.phaseNumber === phaseFilter);
  }, [phaseFilter]);

  const filteredVaultItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allVaultItems.filter((it) => {
      if (vaultFilter === "due") {
        if (it.isMastered || it.nextDueLogDate > todayLogical) return false;
      } else if (vaultFilter === "active") {
        if (it.itemKind !== "error_problem" || it.isMastered) return false;
      } else if (vaultFilter === "starred") {
        if (!it.isRedStarred) return false;
      } else if (vaultFilter === "mastered") {
        if (!it.isMastered) return false;
      } else if (vaultFilter === "formulas") {
        if (it.itemKind !== "formula_sheet") return false;
      }

      if (codeFilter !== "ALL" && it.errorCode !== codeFilter) {
        return false;
      }

      if (q) {
        const hay =
          `${it.problemCue} ${it.selfExplanation} ${it.correctStrategy} ${it.sourceRef ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allVaultItems, vaultFilter, codeFilter, searchQuery, todayLogical]);

  const totalErrorCount =
    stats.kcstCounts.K +
    stats.kcstCounts.C +
    stats.kcstCounts.S +
    stats.kcstCounts.T;

  return (
    <div className="space-y-6">
      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubView("roadmap")}
            className={`px-4 py-2 text-xs font-mono font-bold border-2 cursor-pointer ${
              subView === "roadmap"
                ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            01 • 43-Week NCTB + MA Roadmap ({stats.weeksCompletedCount}/43 Done)
          </button>
          <button
            type="button"
            onClick={() => setSubView("vault")}
            className={`px-4 py-2 text-xs font-mono font-bold border-2 cursor-pointer ${
              subView === "vault"
                ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
            }`}
          >
            02 • K/C/S/T Error &amp; Formula Spaced Vault (
            {stats.activeErrorsCount} Active · {stats.dueErrorsCount} Due)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/bcs/math/export?format=math_md"
            className="btn-outline-ink px-3 py-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .md Notebook</span>
          </a>
          <a
            href="/api/bcs/math/export?format=math_json"
            className="btn-outline-ink px-3 py-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .json</span>
          </a>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-VIEW 1: 43-WEEK NCTB + MA ROADMAP & 20 CORE THEOREMS          */}
      {/* ================================================================= */}
      {subView === "roadmap" && (
        <div className="space-y-5">
          {/* Official 53rd BCS Pioneer Syllabus Coverage */}
          <section className="card-featured p-4 sm:p-5 bg-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                  OFFICIAL SYLLABUS CHECK • গাণিতিক যুক্তি (17) + মানসিক দক্ষতা (5) •{" "}
                  {
                    OFFICIAL_SYLLABUS_TOPICS.filter((t) => theoremsDoneMap[t.id])
                      .length
                  }{" "}
                  / {OFFICIAL_SYLLABUS_TOPICS.length} TOPICS DONE
                </span>
                <h3 className="text-base font-extrabold text-[#111111] mt-1">
                  {isEn
                    ? "Every topic from the 53rd BCS Pioneer Syllabus is mapped to a study week"
                    : "১৯তম বিসিএস পায়নিয়ার সিলেবাসের প্রতিটি টপিক নির্দিষ্ট সপ্তাহে বরাদ্দ।"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSyllabus((s) => !s)}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                {showSyllabus ? "Hide Checklist" : "Open Checklist"}
              </button>
            </div>

            {showSyllabus && (
              <div className="space-y-3">
                {OFFICIAL_SYLLABUS_LECTURES.map((lec) => {
                  const topics = OFFICIAL_SYLLABUS_TOPICS.filter(
                    (t) => t.group === lec.group && t.lecture === lec.lecture
                  );
                  return (
                    <div
                      key={`${lec.group}-${lec.lecture}`}
                      className="p-3 border border-[#111111] bg-[#FBFBF8] space-y-2"
                    >
                      <div className="text-xs font-bold font-bangla text-[#111111]">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#111111] text-white mr-2">
                          {lec.group === "math" ? "MATH" : "MA"} L-
                          {String(lec.lecture).padStart(2, "0")}
                        </span>
                        {lec.titleBn}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                        {topics.map((t) => {
                          const done = !!theoremsDoneMap[t.id];
                          return (
                            <div
                              key={t.id}
                              className={`p-2 border flex items-start gap-2 ${
                                done
                                  ? "bg-[#ECFDF3] border-[#16A34A]"
                                  : "bg-white border-[#D4D4CE]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                disabled={busyTheorem === t.id}
                                onChange={(e) =>
                                  void toggleTheorem(t.id, e.target.checked)
                                }
                                className="w-4 h-4 mt-0.5 accent-[#16A34A] cursor-pointer"
                              />
                              <div className="text-xs font-bangla min-w-0">
                                <div className="font-bold text-[#111111]">
                                  {isEn ? t.topicEn : t.topicBn}
                                </div>
                                <div className="flex flex-wrap gap-1 mt-0.5">
                                  {t.weeks.map((w) => (
                                    <button
                                      key={w}
                                      type="button"
                                      onClick={() => onSelectActiveWeek(w)}
                                      className="px-1.5 py-0.5 text-[10px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
                                      title="Load this week in the cockpit"
                                    >
                                      Wk {w}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card-crisp p-4 sm:p-5 bg-[#FFFDF0] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                  CLUSTER 4 • 20 CORE BCS GEOMETRY THEOREMS SKETCHBOOK (
                  {stats.theoremsMasteredCount} / 20 MASTERED)
                </span>
                <h3 className="text-base font-extrabold text-[#111111] mt-1">
                  {isEn
                    ? "Draw Each Figure by Hand + State Theorem & Converse (Weeks 21–24 Anchor)"
                    : "প্রতিটি জ্যামিতিক চিত্র হাতে আঁকুন + উপপাদ্য ও অনুসিদ্ধান্ত আয়ত্ত করুন (সপ্তাহ ২১–২৪)"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTheorems((s) => !s)}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                {showTheorems ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Hide 20 Theorems</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Open 20 Theorems Checklist</span>
                  </>
                )}
              </button>
            </div>

            {showTheorems && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2">
                {CORE_20_GEOMETRY_THEOREMS.map((th) => {
                  const done = !!theoremsDoneMap[th.id];
                  return (
                    <label
                      key={th.id}
                      className={`p-2.5 border flex items-start gap-2.5 cursor-pointer ${
                        done
                          ? "bg-[#ECFDF3] border-[#16A34A]"
                          : "bg-white border-[#111111]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        disabled={busyTheorem === th.id}
                        onChange={(e) =>
                          void toggleTheorem(th.id, e.target.checked)
                        }
                        className="w-4 h-4 mt-0.5 accent-[#16A34A]"
                      />
                      <div className="text-xs font-bangla">
                        <div className="font-bold text-[#111111]">
                          {isEn ? th.titleEn : th.titleBn}
                        </div>
                        <div className="text-[10px] font-mono text-[#52525B]">
                          {th.category} · {th.nctbRef}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          {/* Phase Filter Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPhaseFilter(0)}
              className={`px-3 py-1.5 text-xs font-mono font-bold border cursor-pointer ${
                phaseFilter === 0
                  ? "bg-[#111111] text-white border-[#111111]"
                  : "bg-white text-[#111111] border-[#111111]"
              }`}
            >
              All 43 Weeks (387h)
            </button>
            {MATH_PHASES.map((p) => (
              <button
                key={p.phaseNumber}
                type="button"
                onClick={() => setPhaseFilter(p.phaseNumber)}
                className={`px-3 py-1.5 text-xs font-mono font-bold border cursor-pointer ${
                  phaseFilter === p.phaseNumber
                    ? "bg-[#16A34A] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111]"
                }`}
              >
                {p.shortTitle} ({p.monthsLabel} · {p.plannedHours}h)
              </button>
            ))}
          </div>

          {roadmapFeedback && (
            <div className="p-3 bg-[#ECFDF3] border border-[#16A34A] text-xs font-mono font-bold text-[#15803D]">
              ✓ {roadmapFeedback}
            </div>
          )}

          {/* 43-Week Cards */}
          <div className="space-y-3">
            {filteredWeeks.map((w) => {
              const prog = weekProgressMap[w.weekNumber];
              const isCurrent = w.weekNumber === activeWeekNumber;
              const isComplete = !!(prog?.nctbDone && prog?.maDone);

              return (
                <div
                  key={w.weekNumber}
                  className={`p-4 border-2 space-y-3 ${
                    isCurrent
                      ? "bg-[#FFFDF0] border-[#111111] shadow-[4px_4px_0px_#16A34A]"
                      : isComplete
                      ? "bg-[#ECFDF3]/60 border-[#16A34A]"
                      : "bg-white border-[#111111]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge-black text-[10px] font-mono px-2.5 py-0.5">
                        {w.weeksBadge.toUpperCase()}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#F4F4F0] border border-[#111111]">
                        {w.nctbRef}
                      </span>
                      {isCurrent && (
                        <span className="badge-emerald text-[10px] font-mono px-2 py-0.5">
                          ACTIVE IN COCKPIT
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => onSelectActiveWeek(w.weekNumber)}
                          className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
                        >
                          <Target className="w-3 h-3 inline mr-1 -mt-0.5" />
                          Load in Cockpit
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={seedingFormulaWk === w.weekNumber}
                        onClick={() => void addWeekFormulaToSpiral(w)}
                        className="px-2.5 py-1 text-[11px] font-mono font-bold border border-[#16A34A] bg-[#ECFDF3] text-[#15803D] hover:bg-[#16A34A] hover:text-white cursor-pointer disabled:opacity-50"
                      >
                        {seedingFormulaWk === w.weekNumber ? (
                          <AlMuflihSpinner size="xs" />
                        ) : (
                          <Plus className="w-3 h-3 inline mr-1 -mt-0.5" />
                        )}
                        Add Blank-Sheet Card
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-bangla">
                    <div className="p-2.5 bg-white border border-[#E4E4DF]">
                      <span className="text-[10px] font-mono font-bold text-[#15803D] uppercase">
                        Math Focus:{" "}
                      </span>
                      <span className="text-[#111111]">
                        {isEn ? w.mathFocusEn : w.mathFocusBn}
                      </span>
                    </div>
                    <div className="p-2.5 bg-white border border-[#E4E4DF]">
                      <span className="text-[10px] font-mono font-bold text-[#7E22CE] uppercase">
                        Mental Ability:{" "}
                      </span>
                      <span className="text-[#111111]">
                        {isEn ? w.maFocusEn : w.maFocusBn}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs">
                    <div className="text-[#52525B] font-mono text-[11px]">
                      <strong className="text-[#111111]">Milestone:</strong>{" "}
                      {w.deliverableEn}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold shrink-0">
                      {(
                        [
                          {
                            field: "nctbDone",
                            label: "NCTB Math",
                            val: !!prog?.nctbDone,
                          },
                          {
                            field: "maDone",
                            label: "Mental Ability",
                            val: !!prog?.maDone,
                          },
                          {
                            field: "formulaSheetDone",
                            label: "1-Page Sheet",
                            val: !!prog?.formulaSheetDone,
                          },
                          {
                            field: "deliverableDone",
                            label: "Milestone",
                            val: !!prog?.deliverableDone,
                          },
                        ] as const
                      ).map((chk) => (
                        <label
                          key={chk.field}
                          className="inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={chk.val}
                            disabled={busyWeek === w.weekNumber}
                            onChange={(e) =>
                              void toggleWeekField(
                                w.weekNumber,
                                chk.field,
                                e.target.checked
                              )
                            }
                            className="w-4 h-4 accent-[#16A34A]"
                          />
                          <span>{chk.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-VIEW 2: 4-CODE (K/C/S/T) & FORMULA SPACED RETRIEVAL VAULT     */}
      {/* ================================================================= */}
      {subView === "vault" && (
        <div className="space-y-5">
          {/* K/C/S/T Diagnostic Distribution Strip */}
          <section className="card-crisp p-4 bg-[#FBFBF8] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-extrabold uppercase text-[#111111]">
                4-CODE (K / C / S / T) FAILURE DIAGNOSTIC PROFILE (
                {totalErrorCount} TOTAL LOGGED)
              </span>
              <button
                type="button"
                onClick={() => setColdQuizMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-bold border cursor-pointer ${
                  coldQuizMode
                    ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                    : "bg-white text-[#111111] border-[#111111]"
                }`}
              >
                {coldQuizMode ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Cold Re-Solve Quiz Mode: ON (Strategies Hidden)</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Cold Re-Solve Quiz Mode: OFF</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              {(["K", "C", "S", "T"] as const).map((code) => {
                const sp = KCST_CODE_SPECS[code];
                const cnt = stats.kcstCounts[code] ?? 0;
                const pct =
                  totalErrorCount > 0
                    ? Math.round((cnt / totalErrorCount) * 100)
                    : 0;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() =>
                      setCodeFilter((curr) => (curr === code ? "ALL" : code))
                    }
                    className={`p-3 text-left border cursor-pointer ${
                      codeFilter === code
                        ? `${sp.badgeColor} border-2`
                        : "bg-white border-[#111111]"
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-xs font-extrabold">{code}</span>
                      <span className="text-xs font-bold">
                        {cnt} ({pct}%)
                      </span>
                    </div>
                    <div className="text-[11px] font-bold mt-0.5">
                      {isEn
                        ? sp.titleEn.replace(/^[KCST]\s*•\s*/, "")
                        : sp.titleBn.replace(/^[KCST]\s*•\s*/, "")}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {
                    key: "due",
                    label: `Due Today (${
                      stats.dueErrorsCount + stats.dueFormulasCount
                    })`,
                  },
                  {
                    key: "active",
                    label: `Active Errors (${stats.activeErrorsCount})`,
                  },
                  {
                    key: "starred",
                    label: `Red-Starred ★ (${stats.redStarredCount})`,
                  },
                  {
                    key: "formulas",
                    label: "1-Page Formula Sheets",
                  },
                  {
                    key: "mastered",
                    label: `Mastered 3× Cold (${stats.masteredErrorsCount})`,
                  },
                  { key: "all", label: `All (${allVaultItems.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setVaultFilter(f.key)}
                  className={`px-3 py-1.5 text-xs font-mono font-bold border cursor-pointer ${
                    vaultFilter === f.key
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-[#111111] border-[#111111] hover:bg-[#F4F4F0]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search problem, trap, chapter..."
                className="input-minimal w-full pl-8 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Vault Items List */}
          {filteredVaultItems.length === 0 ? (
            <div className="card-minimal p-8 text-center text-xs font-mono text-[#52525B]">
              No items match this filter. Log slips in Stage 04 of the Daily 60m
              Cockpit or seed 1-Page Formula Cards from the 43-Week Roadmap!
            </div>
          ) : (
            <div className="space-y-3">
              {filteredVaultItems.map((it) => {
                const codeSpec = KCST_CODE_SPECS[it.errorCode];
                const clusterSpec = MATH_SYLLABUS_CLUSTERS[it.syllabusCluster];
                const isDue =
                  !it.isMastered && it.nextDueLogDate <= todayLogical;
                const showSolution = !coldQuizMode || !!revealedMap[it.id];
                const stageDays =
                  MATH_SPIRAL_DAYS[
                    Math.min(it.intervalStage, MATH_SPIRAL_DAYS.length - 1)
                  ];

                return (
                  <div
                    key={it.id}
                    className={`p-4 border-2 space-y-2.5 ${
                      it.isMastered
                        ? "bg-[#FBFBF8] border-[#D4D4CE]"
                        : isDue
                        ? "bg-[#FFFDF0] border-[#111111]"
                        : "bg-white border-[#111111]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {it.itemKind === "formula_sheet" ? (
                          <span className="px-2 py-0.5 text-[10px] font-mono font-extrabold bg-[#ECFDF3] border border-[#16A34A] text-[#15803D]">
                            <BookMarked className="w-3 h-3 inline mr-1 -mt-0.5" />
                            1-PAGE FORMULA SHEET
                          </span>
                        ) : (
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono font-extrabold border ${codeSpec.badgeColor}`}
                          >
                            {codeSpec.titleEn}
                          </span>
                        )}

                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#F4F4F0] border border-[#111111]">
                          {clusterSpec.shortCode} • {clusterSpec.labelEn}
                        </span>

                        <span className="text-[10px] font-mono text-[#52525B]">
                          {it.isMastered
                            ? `MASTERED (3× COLD)`
                            : `Spiral D+${stageDays} · Due ${it.nextDueLogDate} · Cold Solves ${it.cleanSolveCount}/3`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyItemId === it.id}
                          onClick={() =>
                            void handleVaultPatch(it.id, "toggle_star")
                          }
                          className={`p-1.5 border cursor-pointer ${
                            it.isRedStarred
                              ? "bg-[#FEF2F2] border-[#DC2626] text-[#DC2626]"
                              : "bg-white border-[#D4D4CE] text-[#71717A]"
                          }`}
                          title="Toggle Red-Star ★ for Week 43 Final Taper"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              it.isRedStarred ? "fill-[#DC2626]" : ""
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          disabled={busyItemId === it.id}
                          onClick={() => void handleVaultDelete(it.id)}
                          className="p-1.5 border border-[#D4D4CE] bg-white text-[#71717A] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                          title="Delete item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-sm font-bold text-[#111111] font-bangla">
                      {it.problemCue}
                    </div>

                    {it.sourceRef && (
                      <div className="text-[11px] font-mono text-[#52525B]">
                        Source: {it.sourceRef}
                      </div>
                    )}

                    {!showSolution ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedMap((p) => ({ ...p, [it.id]: true }))
                        }
                        className="btn-outline-ink px-3 py-1.5 text-xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>
                          Solve Cold on Paper First → Reveal Explanation &amp;
                          Strategy
                        </span>
                      </button>
                    ) : (
                      <div className="space-y-2 pt-2 border-t border-[#E4E4DF]">
                        {it.itemKind === "error_problem" && (
                          <div className="p-2.5 bg-[#FFFDF0] border border-[#111111] text-xs font-bangla">
                            <span className="font-mono font-bold text-[#B45309] uppercase">
                              1-Sentence Self-Explanation:{" "}
                            </span>
                            {it.selfExplanation}
                          </div>
                        )}
                        <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bangla whitespace-pre-wrap">
                          <span className="font-mono font-bold text-[#15803D] uppercase">
                            {it.itemKind === "formula_sheet"
                              ? "Sheet Contents: "
                              : "Clean Strategy: "}
                          </span>
                          {it.correctStrategy}
                        </div>
                        {it.shortcutBreakNote && (
                          <div className="text-[11px] font-mono text-[#B91C1C]">
                            ⚠ Trap / Shortcut Break: {it.shortcutBreakNote}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busyItemId === it.id}
                            onClick={() =>
                              void handleVaultPatch(it.id, "solved_cold")
                            }
                            className="btn-emerald-flat px-3 py-1.5 text-xs disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Solved Cold ✓ (Advance Spiral)</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyItemId === it.id}
                            onClick={() =>
                              void handleVaultPatch(it.id, "failed_reset_1d")
                            }
                            className="px-3 py-1.5 text-xs font-mono font-bold border border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] cursor-pointer"
                          >
                            Stumbled (Reset D+1)
                          </button>

                          {!it.isMastered && (
                            <button
                              type="button"
                              disabled={busyItemId === it.id}
                              onClick={() =>
                                void handleVaultPatch(
                                  it.id,
                                  "purge_3x_mastered"
                                )
                              }
                              className="btn-outline-ink px-3 py-1.5 text-xs"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Mark 3× Cold Mastered</span>
                            </button>
                          )}

                          {coldQuizMode && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedMap((p) => ({
                                  ...p,
                                  [it.id]: false,
                                }))
                              }
                              className="px-2 py-1 text-[11px] font-mono text-[#52525B] cursor-pointer"
                            >
                              Hide
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
