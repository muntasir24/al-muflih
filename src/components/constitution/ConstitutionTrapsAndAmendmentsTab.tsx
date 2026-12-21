"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Play, Scale } from "lucide-react";
import {
  INSTITUTIONS_MATRIX_B,
  LIVE_2024_2026_TRACKER,
  SEVENTEEN_AMENDMENTS_ERAS,
  TRAP_MATRIX_A,
} from "@/lib/constitution/blueprint-data";
import type { ConstitutionCardDTO } from "@/lib/constitution/types";

interface ConstitutionTrapsAndAmendmentsTabProps {
  cards: ConstitutionCardDTO[];
  onRefresh: () => Promise<void>;
}

interface DrillQuestion {
  card: ConstitutionCardDTO;
  prompt: string;
  options: string[];
  correctIdx: number;
}

function buildConstitutionTrapDrill(
  cards: ConstitutionCardDTO[],
  count = 15
): DrillQuestion[] {
  const pool = cards.filter(
    (c) => c.tier === 1 && c.backAnswer && c.backAnswer.length > 8
  );
  if (pool.length < 4) return [];

  const prioritized = [...pool].sort((a, b) => {
    const aTrap = a.trapClusterKey ? 1 : 0;
    const bTrap = b.trapClusterKey ? 1 : 0;
    if (bTrap !== aTrap) return bTrap - aTrap;
    return b.fsrsLapses - a.fsrsLapses || a.queueOrder - b.queueOrder;
  });

  const selected = prioritized.slice(0, Math.min(count, prioritized.length));

  const generated = selected.map((card, idx) => {
    const sameCluster = pool.filter(
      (other) =>
        other.id !== card.id &&
        other.articleRef !== card.articleRef &&
        card.trapClusterKey &&
        other.trapClusterKey === card.trapClusterKey
    );
    const otherPool = pool.filter(
      (other) => other.id !== card.id && other.articleRef !== card.articleRef
    );

    const distractors: string[] = [];
    for (const d of [...sameCluster, ...otherPool]) {
      if (distractors.length >= 3) break;
      const label = `${d.articleRef} — ${d.backAnswer.slice(0, 95)}`;
      if (!distractors.includes(label)) {
        distractors.push(label);
      }
    }

    const correctLabel = `${card.articleRef} — ${card.backAnswer.slice(0, 95)}`;
    const insertAt = idx % 4;
    const options = [...distractors];
    options.splice(insertAt, 0, correctLabel);

    return {
      card,
      prompt: card.frontPrompt.replace(/\{\{c\d+::([^}]+)\}\}/g, "[ ___ ]"),
      options,
      correctIdx: insertAt,
    };
  });

  // Inject 4-Block Tier-3 Range-Elimination Drills (Docx p. 35)
  const rangeEliminationSamples: Array<{
    prompt: string;
    options: string[];
    correctIdx: number;
  }> = [
    {
      prompt:
        "[4-Block Range Elimination] Which article governs an unfamiliar Supreme Court (Judiciary, Part VI: 94–117) rule?",
      options: ["Art. 73", "Art. 88", "Art. 110", "Art. 131"],
      correctIdx: 2,
    },
    {
      prompt:
        "[4-Block Range Elimination] Which article belongs to Part V (The Legislature: 65–93) for Consolidated Fund / legislative procedure?",
      options: ["Art. 51", "Art. 85", "Art. 104", "Art. 134"],
      correctIdx: 1,
    },
    {
      prompt:
        "[4-Block Range Elimination] Which article belongs to Part VIII (CAG: 127–132) without memorizing Tier-3 numbers?",
      options: ["Art. 61", "Art. 90", "Art. 114", "Art. 131"],
      correctIdx: 3,
    },
  ];

  const fallbackCard = selected[0];
  if (fallbackCard) {
    for (let i = 0; i < rangeEliminationSamples.length; i += 1) {
      const sample = rangeEliminationSamples[i];
      if (generated.length >= 15) {
        generated[generated.length - 1 - i] = {
          card: fallbackCard,
          prompt: sample.prompt,
          options: sample.options,
          correctIdx: sample.correctIdx,
        };
      }
    }
  }

  return generated;
}

export function ConstitutionTrapsAndAmendmentsTab({
  cards,
  onRefresh,
}: ConstitutionTrapsAndAmendmentsTabProps) {
  const [drillActive, setDrillActive] = useState(false);
  const [questions, setQuestions] = useState<DrillQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [eraFilter, setEraFilter] = useState<number>(0);

  const scoreSummary = useMemo(() => {
    if (!submitted) return null;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    questions.forEach((q, idx) => {
      const chosen = answers[idx];
      if (chosen === undefined) skipped += 1;
      else if (chosen === q.correctIdx) correct += 1;
      else wrong += 1;
    });
    const net = Math.round((correct - wrong * 0.5) * 100) / 100;
    return { correct, wrong, skipped, net, total: questions.length };
  }, [submitted, questions, answers]);

  const handleStartDrill = () => {
    setQuestions(buildConstitutionTrapDrill(cards, 15));
    setAnswers({});
    setSubmitted(false);
    setDrillActive(true);
  };

  const handleSubmitDrill = async () => {
    setSubmitted(true);
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const chosen = answers[i];
      if (chosen !== undefined && chosen !== q.correctIdx) {
        await fetch("/api/constitution/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: q.card.id,
            rating: "again",
            reviewKind: "trap_drill",
          }),
        });
      }
    }
    await onRefresh();
  };

  const filteredAmendments = useMemo(
    () =>
      eraFilter === 0
        ? SEVENTEEN_AMENDMENTS_ERAS
        : SEVENTEEN_AMENDMENTS_ERAS.filter((a) => a.era === eraFilter),
    [eraFilter]
  );

  return (
    <div className="space-y-6">
      {/* 1. -0.50 Interleaved Trap Speed Drill */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              Pillar 4: -0.50 Interleaved Trap &amp; Range-Elimination Drill (0 API)
            </h2>
            <p className="text-xs text-[#52525B]">
              EV Rule: 100% Certain (+1.00) &amp; 50/50 (+0.25) → Mark; 1-of-3 (0.00) &amp; Blind (-0.125) → Skip! Missed items auto-trigger FSRS Again.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartDrill}
            className="btn-primary px-4 py-2 text-xs"
          >
            <Play className="w-3.5 h-3.5" />
            <span>
              {drillActive
                ? "Restart 15-Q Trap Drill"
                : "Start 15-Q Trap Drill (-0.50)"}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px]">
          <div className="border border-[#16A34A] bg-[#DCFCE7] p-2">
            <strong>100% Certain:</strong> EV = +1.00 (Mark)
          </div>
          <div className="border border-[#16A34A] bg-[#ECFDF3] p-2">
            <strong>50/50 (2 Left):</strong> EV = +0.25 (Mark)
          </div>
          <div className="border border-[#D97706] bg-[#FEF3C7] p-2">
            <strong>1-of-3 (3 Left):</strong> EV = 0.00 (Skip)
          </div>
          <div className="border border-[#DC2626] bg-[#FEE2E2] p-2">
            <strong>Blind (4 Left):</strong> EV = -0.125 (Never)
          </div>
        </div>

        {drillActive && questions.length > 0 && (
          <div className="space-y-3 border-t border-[#E4E4DF] pt-4">
            {scoreSummary && (
              <div className="border-2 border-[#111111] bg-[#ECFDF3] p-3 font-mono text-xs font-bold text-[#14532D]">
                Net Score: {scoreSummary.net} / {scoreSummary.total} (
                {scoreSummary.correct}✓ · {scoreSummary.wrong}✗ ·{" "}
                {scoreSummary.skipped} skipped · -
                {(scoreSummary.wrong * 0.5).toFixed(2)} neg)
              </div>
            )}

            {questions.map((q, idx) => {
              const chosen = answers[idx];
              return (
                <div
                  key={q.card.id}
                  className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-2"
                >
                  <div className="text-xs font-bold text-[#111111] font-bangla">
                    {idx + 1}. {q.prompt}
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isRight = q.correctIdx === oIdx;
                      let cls = "border-[#D4D4CE] bg-white text-[#111111]";
                      if (submitted) {
                        if (isRight)
                          cls =
                            "border-[#16A34A] bg-[#DCFCE7] font-bold text-[#14532D]";
                        else if (isChosen)
                          cls = "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]";
                      } else if (isChosen) {
                        cls =
                          "border-[#111111] bg-[#111111] text-white font-bold";
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                          }
                          className={`border px-2.5 py-1.5 text-left text-xs font-bangla cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {!submitted && (
              <button
                type="button"
                onClick={() => void handleSubmitDrill()}
                className="btn-emerald-flat px-5 py-2.5 text-xs"
              >
                Submit &amp; Grade (-0.50 Negative)
              </button>
            )}
          </div>
        )}
      </section>

      {/* 2. Critical Dec 2026 Judicial Verdicts vs. Pending 18th Amendment */}
      <section className="card-ink bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
          <h2 className="text-base font-extrabold text-[#111111]">
            Critical December 2026 Exam-Trap Tracker: SC Verdicts vs. Pending 18th Amendment
          </h2>
        </div>
        <p className="text-xs text-[#52525B]">
          Because <code className="font-mono">bdlaws.minlaw.gov.bd</code> still prints pre-judgment text, separate operative 2024–2026 Supreme Court outcomes from the July Charter / pending Jan 2027 18th Amendment Bill.
        </p>

        <div className="grid gap-3 md:grid-cols-2">
          {LIVE_2024_2026_TRACKER.map((item) => (
            <div
              key={item.id}
              className={`border-2 p-3.5 space-y-1.5 ${
                item.tag.includes("PENDING")
                  ? "border-[#D97706] bg-[#FEFCE8]"
                  : item.tag.includes("STAYED")
                    ? "border-[#2563EB] bg-[#EFF6FF]"
                    : "border-[#16A34A] bg-[#ECFDF3]/70"
              }`}
            >
              <span className="inline-block font-mono text-[10px] font-extrabold border border-[#111111] bg-white px-2 py-0.5">
                {item.tag}
              </span>
              <h3 className="text-xs sm:text-sm font-extrabold text-[#111111]">
                {item.title}
              </h3>
              <div className="font-mono text-[10px] text-[#52525B]">
                {item.timeline}
              </div>
              <p className="text-xs text-[#111111]">{item.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Matrix A (Trap Pairs) & Matrix B (Institutions) */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card-crisp bg-white p-4 space-y-3">
          <h3 className="font-mono text-xs font-extrabold uppercase text-[#111111]">
            Matrix A: High-Frequency BCS Preli Trap-Pairs
          </h3>
          <div className="space-y-2">
            {TRAP_MATRIX_A.map((tr) => (
              <div
                key={tr.id}
                className="border border-[#E4E4DF] bg-[#FBFBF8] p-3 text-xs space-y-1"
              >
                <div className="font-extrabold text-[#111111]">{tr.title}</div>
                <div className="text-[#52525B]">
                  <strong>A:</strong> {tr.itemA}
                </div>
                <div className="text-[#52525B]">
                  <strong>B:</strong> {tr.itemB}
                </div>
                <div className="font-semibold text-[#15803D] font-bangla">
                  ★ {tr.decisiveDistinction}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-crisp bg-white p-4 space-y-3">
          <h3 className="font-mono text-xs font-extrabold uppercase text-[#111111]">
            Matrix B: Constitutional Institutions &amp; Offices (Dec 2026)
          </h3>
          <div className="space-y-2">
            {INSTITUTIONS_MATRIX_B.map((inst) => (
              <div
                key={inst.office}
                className="border border-[#E4E4DF] bg-[#FBFBF8] p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <strong className="text-[#111111]">
                    {inst.office}{" "}
                    <span className="font-bangla font-normal text-[#52525B]">
                      ({inst.officeBn})
                    </span>
                  </strong>
                  <span className="font-mono text-[10px] font-bold border border-[#111111] bg-white px-1.5 py-0.5">
                    {inst.partAndArticles}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#15803D] font-bold">
                  {inst.tenureOrAge}
                </div>
                <div className="text-[#3F3F46]">{inst.keyAnchor2026}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. 17 Amendments in 4 Historical Eras */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#16A34A]" />
            17 Constitutional Amendments in 4 Historical Eras (Dec 2026 Status)
          </h2>
          <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
            {[
              { id: 0, label: "All 17" },
              { id: 1, label: "Era 1 (1–4)" },
              { id: 2, label: "Era 2 (5–10)" },
              { id: 3, label: "Era 3 (11–14)" },
              { id: 4, label: "Era 4 (15–17)" },
            ].map((ef) => (
              <button
                key={ef.id}
                type="button"
                onClick={() => setEraFilter(ef.id)}
                className={`border px-2 py-1 font-bold cursor-pointer ${
                  eraFilter === ef.id
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
                }`}
              >
                {ef.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2.5 md:grid-cols-2">
          {filteredAmendments.map((am) => (
            <div
              key={am.number}
              className="border border-[#111111] bg-[#FBFBF8] p-3 text-xs space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-mono font-extrabold text-[#111111]">
                  {am.number} Amendment ({am.dateEnacted})
                </span>
                <span
                  className={`font-mono text-[10px] font-bold px-1.5 py-0.5 border ${
                    am.status2026 === "in_force" || am.status2026 === "revived"
                      ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                      : am.status2026 === "struck_down" ||
                          am.status2026 === "partly_void"
                        ? "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                        : "border-[#D4D4CE] bg-white text-[#52525B]"
                  }`}
                >
                  {am.statusLabel}
                </span>
              </div>
              <div className="text-[11px] text-[#52525B]">{am.eraLabel}</div>
              <div className="text-[#111111]">{am.coreProvisions}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
