"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Circle, Layers, Play } from "lucide-react";
import type { VocabCardDTO, VocabRootDTO } from "@/lib/vocab/types";

interface VocabRootsAndDrillTabProps {
  cards: VocabCardDTO[];
  roots: VocabRootDTO[];
  onRefresh: () => Promise<void>;
}

interface DrillQuestion {
  card: VocabCardDTO;
  prompt: string;
  options: string[];
  correctIdx: number;
}

function buildSpeedDrill(cards: VocabCardDTO[], count = 15): DrillQuestion[] {
  const pool = cards.filter((c) => c.meaningBn && !c.meaningBn.includes("বাকি"));
  if (pool.length < 4) return [];
  const shuffled = [...pool].sort((a, b) => b.fsrsLapses - a.fsrsLapses || a.term.localeCompare(b.term));
  const selected = shuffled.slice(0, Math.min(count, pool.length));

  return selected.map((card, idx) => {
    const distractors = pool
      .filter((other) => other.id !== card.id)
      .slice(idx % Math.max(1, pool.length - 4), (idx % Math.max(1, pool.length - 4)) + 3)
      .map((d) => d.meaningBn);
    while (distractors.length < 3) {
      const fallback = pool.find(
        (p) => p.id !== card.id && !distractors.includes(p.meaningBn)
      );
      if (!fallback) break;
      distractors.push(fallback.meaningBn);
    }
    const insertAt = idx % 4;
    const options = [...distractors];
    options.splice(insertAt, 0, card.meaningBn);
    return {
      card,
      prompt: `What is the meaning of "${card.term}" (${card.category})?`,
      options,
      correctIdx: insertAt,
    };
  });
}

export function VocabRootsAndDrillTab({
  cards,
  roots,
  onRefresh,
}: VocabRootsAndDrillTabProps) {
  const [busyRootId, setBusyRootId] = useState<string | null>(null);
  const [drillActive, setDrillActive] = useState(false);
  const [negPenalty, setNegPenalty] = useState<0.5 | 0.25>(0.5);
  const [questions, setQuestions] = useState<DrillQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const masteredCount = useMemo(
    () => roots.filter((r) => r.isMastered).length,
    [roots]
  );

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
    const net = Math.round((correct - wrong * negPenalty) * 100) / 100;
    return { correct, wrong, skipped, net, total: questions.length };
  }, [submitted, questions, answers, negPenalty]);

  const handleStartDrill = () => {
    const built = buildSpeedDrill(cards, 15);
    setQuestions(built);
    setAnswers({});
    setSubmitted(false);
    setDrillActive(true);
  };

  const handleSubmitDrill = async () => {
    setSubmitted(true);
    // Feed missed items straight to FSRS 'again'
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const chosen = answers[i];
      if (chosen !== undefined && chosen !== q.correctIdx) {
        await fetch("/api/vocab/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: q.card.id,
            rating: "again",
            reviewKind: "mcq_drill",
          }),
        });
      }
    }
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* -0.50 BCS Vocab Speed Drill */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              Negative-Marking BCS / Bank Speed Drill (0 API)
            </h2>
            <p className="text-xs text-[#52525B]">
              Simulates Prelims discrimination under -{negPenalty.toFixed(2)} negative marking (BCS -0.50 / Bank AD -0.25). Missed items auto-trigger FSRS Again.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[#111111] font-mono text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setNegPenalty(0.5)}
                className={`px-2 py-1.5 cursor-pointer ${
                  negPenalty === 0.5
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                -0.50 BCS/PSC
              </button>
              <button
                type="button"
                onClick={() => setNegPenalty(0.25)}
                className={`px-2 py-1.5 cursor-pointer ${
                  negPenalty === 0.25
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                -0.25 Bank/DPE
              </button>
            </div>
            <button
              type="button"
              onClick={handleStartDrill}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{drillActive ? "Restart 15-Q Drill" : `Start 15-Q Drill (-${negPenalty.toFixed(2)})`}</span>
            </button>
          </div>
        </div>

        {drillActive && questions.length > 0 && (
          <div className="space-y-3 border-t border-[#E4E4DF] pt-4">
            {scoreSummary && (
              <div className="border-2 border-[#111111] bg-[#ECFDF3] p-3 font-mono text-xs font-bold text-[#14532D]">
                Net Score: {scoreSummary.net} / {scoreSummary.total} ({scoreSummary.correct}✓ · {scoreSummary.wrong}✗ · {scoreSummary.skipped} skipped · -{ (scoreSummary.wrong * negPenalty).toFixed(2)} neg)
              </div>
            )}

            {questions.map((q, idx) => {
              const chosen = answers[idx];
              return (
                <div
                  key={q.card.id}
                  className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-2"
                >
                  <div className="text-xs font-bold text-[#111111]">
                    {idx + 1}. {q.prompt}
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isRight = q.correctIdx === oIdx;
                      let cls = "border-[#D4D4CE] bg-white text-[#111111]";
                      if (submitted) {
                        if (isRight) cls = "border-[#16A34A] bg-[#DCFCE7] font-bold text-[#14532D]";
                        else if (isChosen) cls = "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]";
                      } else if (isChosen) {
                        cls = "border-[#111111] bg-[#111111] text-white font-bold";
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
                Submit &amp; Grade (-{negPenalty.toFixed(2)} Negative)
              </button>
            )}
          </div>
        )}
      </section>

      {/* PSC Derivational Affix Matrix (Sasao & Webb 118 Affixes) */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#111111]">
          PSC Prefix/Suffix Part-of-Speech Transformation Matrix (118-Affix Core)
        </h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="border border-[#111111] bg-[#FBFBF8] p-3">
            <div className="font-mono font-bold text-[#15803D]">NOUN SUFFIXES</div>
            <div className="mt-1 text-[#111111]">-tion/-sion, -ment, -ness, -ity/-ty, -ance/-ence, -ism</div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-3">
            <div className="font-mono font-bold text-[#15803D]">VERB AFFIXES</div>
            <div className="mt-1 text-[#111111]">en-/em-, -ize/-ise, -ify, -ate, -en (strengthen)</div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-3">
            <div className="font-mono font-bold text-[#15803D]">ADJECTIVE SUFFIXES</div>
            <div className="mt-1 text-[#111111]">-ous/-ious, -able/-ible, -ive, -ic/-ical, -al, -ful/-less</div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-3">
            <div className="font-mono font-bold text-[#15803D]">ADVERB &amp; NEGATIVE</div>
            <div className="mt-1 text-[#111111]">-ly, -ward(s), -wise · un-, in-/im-/il-/ir-, dis-, non-</div>
          </div>
        </div>
      </section>

      {/* 20 Verified Greek & Latin Roots */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#16A34A]" />
              Morphological Multiplier: 20 Verified Greek &amp; Latin Roots ({masteredCount}/{roots.length})
            </h2>
            <p className="text-xs text-[#52525B]">
              One productive root unlocks 5–20 BCS &amp; Bank derivatives and directly trains PSC prefix/suffix &amp; parts-of-speech questions.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {roots.map((r) => (
            <div
              key={r.id}
              className={`border p-3.5 space-y-2 ${
                r.isMastered
                  ? "border-[#16A34A] bg-[#ECFDF3]/60"
                  : "border-[#111111] bg-[#FBFBF8]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-sm font-extrabold text-[#111111]">
                    {r.rootKey}
                  </span>
                  <span className="ml-2 border border-[#111111] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold">
                    {r.origin}
                  </span>
                  <div className="text-xs font-bold text-[#15803D] mt-0.5">
                    Meaning: {r.meaning}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyRootId === r.id}
                  onClick={async () => {
                    setBusyRootId(r.id);
                    try {
                      await fetch("/api/vocab/settings", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          rootId: r.id,
                          isMastered: !r.isMastered,
                        }),
                      });
                      await onRefresh();
                    } finally {
                      setBusyRootId(null);
                    }
                  }}
                  className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold cursor-pointer ${
                    r.isMastered
                      ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                      : "border-[#111111] bg-white text-[#111111]"
                  }`}
                >
                  {r.isMastered ? (
                    <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />
                  ) : (
                    <Circle className="w-3 h-3" />
                  )}
                  <span>{r.isMastered ? "Mastered" : "Mark"}</span>
                </button>
              </div>

              {r.affixNote && (
                <p className="text-[11px] text-[#52525B]">{r.affixNote}</p>
              )}

              <div className="space-y-1 pt-1">
                {r.derivatives.map((d, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-baseline justify-between gap-1 text-xs border-t border-[#E4E4DF] pt-1"
                  >
                    <span>
                      <strong className="text-[#111111]">{d.word}</strong>{" "}
                      <span className="font-mono text-[10px] text-[#52525B]">
                        ({d.pos}) · {d.breakdown}
                      </span>
                    </span>
                    <span className="font-bangla text-[#14532D] font-semibold">
                      {d.meaningBn}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
