"use client";

import { useMemo, useState } from "react";
import { Castle, CheckCircle2, Eye, Home, KeyRound, Shuffle } from "lucide-react";
import {
  FOUR_ARCHITECTURAL_BLOCKS,
  HOME_MEMORY_PALACE_STATIONS,
  MNEMONIC_PEGS_AND_LADDERS,
} from "@/lib/constitution/blueprint-data";
import { normalizeBnDigitsToAscii } from "@/lib/constitution/types";

export function ConstitutionPalaceTab() {
  const [blankMode, setBlankMode] = useState(false);
  const [rangeInputs, setRangeInputs] = useState<
    Record<string, { start: string; end: string }>
  >({});
  const [rangeChecked, setRangeChecked] = useState(false);

  // Home Palace Random Cue Quiz
  const allPalaceArticles = useMemo(
    () =>
      HOME_MEMORY_PALACE_STATIONS.flatMap((st) =>
        st.articles.map((a) => ({
          ...a,
          stationName: st.stationName,
        }))
      ),
    []
  );
  const [quizActive, setQuizActive] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [quizOrder, setQuizOrder] = useState<number[]>([]);

  const startPalaceQuiz = (random: boolean) => {
    const indices = allPalaceArticles.map((_, i) => i);
    if (random) {
      for (let i = indices.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
    }
    setQuizOrder(indices);
    setQuizIdx(0);
    setQuizRevealed(false);
    setQuizActive(true);
  };

  const currentQuizItem =
    quizActive && quizOrder.length > 0
      ? allPalaceArticles[quizOrder[quizIdx]]
      : null;

  const blankScore = useMemo(() => {
    if (!rangeChecked) return null;
    let correct = 0;
    let total = 0;
    for (const blk of FOUR_ARCHITECTURAL_BLOCKS) {
      for (const p of blk.parts) {
        total += 1;
        const inp = rangeInputs[p.partCode];
        const s = Number(normalizeBnDigitsToAscii(inp?.start ?? "").trim());
        const e = Number(normalizeBnDigitsToAscii(inp?.end ?? "").trim());
        if (s === p.rangeStart && e === p.rangeEnd) {
          correct += 1;
        }
      }
    }
    return { correct, total };
  }, [rangeChecked, rangeInputs]);

  return (
    <div className="space-y-6">
      {/* 1. 4-Block Architectural Concept Map + Closed-Book Blank-Page Recall */}
      <section className="card-ink bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
              <Castle className="w-4 h-4 text-[#16A34A]" />
              Pillar 1: 4-Block Architectural Palace (11 Parts + Part IXA = 153 Articles)
            </h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              Compresses 153 articles into Cowan&apos;s 4 working-memory blocks so you can eliminate Tier-3 distractors (+0.25 EV) instantly.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setBlankMode((prev) => !prev);
              setRangeChecked(false);
            }}
            className={`border-2 px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
              blankMode
                ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                : "border-[#111111] bg-white text-[#111111]"
            }`}
          >
            {blankMode ? "Exit Blank-Page Test" : "Test Blank-Page Recall"}
          </button>
        </div>

        {blankMode && blankScore && (
          <div className="border-2 border-[#111111] bg-[#ECFDF3] p-3 font-mono text-xs font-bold text-[#14532D]">
            Closed-Book Range Accuracy: {blankScore.correct} / {blankScore.total} Parts matched!
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {FOUR_ARCHITECTURAL_BLOCKS.map((blk) => (
            <div
              key={blk.blockNumber}
              className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold bg-[#111111] text-white px-2 py-0.5">
                    BLOCK {blk.blockNumber}
                  </span>
                  <span className="text-xs font-bold text-[#15803D] font-bangla">
                    {blk.titleBn}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-extrabold text-[#111111]">
                  {blk.titleEn}
                </h3>
                <p className="text-[11px] text-[#52525B]">{blk.summary}</p>
              </div>

              <div className="space-y-2">
                {blk.parts.map((p) => {
                  const inp = rangeInputs[p.partCode] ?? { start: "", end: "" };
                  const isOk =
                    rangeChecked &&
                    Number(normalizeBnDigitsToAscii(inp.start)) === p.rangeStart &&
                    Number(normalizeBnDigitsToAscii(inp.end)) === p.rangeEnd;
                  return (
                    <div
                      key={p.partCode}
                      className="border border-[#D4D4CE] bg-white p-2.5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#111111]">
                          {p.partCode}: {p.titleEn}{" "}
                          <span className="font-bangla font-normal text-[#52525B]">
                            ({p.titleBn})
                          </span>
                        </span>
                        {blankMode ? (
                          <div className="flex items-center gap-1 font-mono text-xs">
                            <input
                              type="text"
                              value={inp.start}
                              onChange={(e) =>
                                setRangeInputs((prev) => ({
                                  ...prev,
                                  [p.partCode]: {
                                    ...inp,
                                    start: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Start"
                              className={`w-12 border px-1 py-0.5 text-center ${
                                rangeChecked
                                  ? isOk
                                    ? "border-[#16A34A] bg-[#DCFCE7]"
                                    : "border-[#DC2626] bg-[#FEE2E2]"
                                  : "border-[#111111]"
                              }`}
                            />
                            <span>–</span>
                            <input
                              type="text"
                              value={inp.end}
                              onChange={(e) =>
                                setRangeInputs((prev) => ({
                                  ...prev,
                                  [p.partCode]: { ...inp, end: e.target.value },
                                }))
                              }
                              placeholder="End"
                              className={`w-12 border px-1 py-0.5 text-center ${
                                rangeChecked
                                  ? isOk
                                    ? "border-[#16A34A] bg-[#DCFCE7]"
                                    : "border-[#DC2626] bg-[#FEE2E2]"
                                  : "border-[#111111]"
                              }`}
                            />
                            {rangeChecked && !isOk && (
                              <span className="text-[10px] text-[#DC2626] font-bold">
                                ({p.rangeStart}–{p.rangeEnd})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="font-mono text-[11px] font-extrabold border border-[#111111] bg-[#FACC15] px-1.5 py-0.5">
                            Art. {p.articleRange}
                          </span>
                        )}
                      </div>

                      {!blankMode && (
                        <>
                          <div className="flex flex-wrap gap-1">
                            {p.tier1Articles.map((art) => (
                              <span
                                key={art}
                                className="border border-[#E4E4DF] bg-[#FBFBF8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111111]"
                              >
                                {art}
                              </span>
                            ))}
                          </div>
                          <div className="text-[11px] text-[#52525B]">
                            Digest p.{p.digestPages} · {p.writtenRelevance}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {blankMode && (
          <button
            type="button"
            onClick={() => setRangeChecked(true)}
            className="btn-emerald-flat px-4 py-2 text-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Check Closed-Book Ranges</span>
          </button>
        )}

        <p className="text-[11px] font-mono text-[#52525B]">
          Note: Part VIA (Single National Party, Art. 117A) was omitted and is no longer operative.
        </p>
      </section>

      {/* 2. 4-Station Home Memory Palace (Part III: Art. 26–44) */}
      <section className="card-featured bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
              <Home className="w-4 h-4 text-[#16A34A]" />
              Pillar 2: 4-Station Home Memory Palace (Part III: Art. 26–44)
            </h2>
            <p className="text-xs text-[#52525B]">
              Walk your home mentally from Front Gate → Entry Hallway → Living Room → Bedroom Safe to lock all 19 Fundamental Rights.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => startPalaceQuiz(false)}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              Walk Sequential Quiz
            </button>
            <button
              type="button"
              onClick={() => startPalaceQuiz(true)}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Random Cue Quiz</span>
            </button>
          </div>
        </div>

        {currentQuizItem && (
          <div className="border-2 border-[#111111] bg-[#ECFDF3] p-4 space-y-3">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="font-bold text-[#15803D]">
                PALACE WALK ({quizIdx + 1}/{quizOrder.length}) ·{" "}
                {currentQuizItem.stationName}
              </span>
              <button
                type="button"
                onClick={() => setQuizActive(false)}
                className="underline cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="text-sm font-extrabold text-[#111111]">
              Visual Cue: {currentQuizItem.visualCue}
            </div>
            {!quizRevealed ? (
              <button
                type="button"
                onClick={() => setQuizRevealed(true)}
                className="btn-outline-ink px-3 py-1.5 text-xs"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Reveal Article</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#16A34A] pt-2">
                <div className="text-xs font-bold text-[#14532D]">
                  Art. {currentQuizItem.article} — {currentQuizItem.title}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (quizIdx + 1 < quizOrder.length) {
                      setQuizIdx((prev) => prev + 1);
                      setQuizRevealed(false);
                    } else {
                      setQuizActive(false);
                    }
                  }}
                  className="btn-emerald-flat px-3 py-1 text-xs"
                >
                  {quizIdx + 1 < quizOrder.length ? "Next Station →" : "Finish Walk"}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          {HOME_MEMORY_PALACE_STATIONS.map((st) => (
            <div
              key={st.stationNumber}
              className="border border-[#111111] bg-[#FBFBF8] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-extrabold text-[#111111] font-bangla">
                  {st.stationNameBn}
                </span>
                <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold">
                  {st.articleRange}
                </span>
              </div>
              <div className="space-y-1.5">
                {st.articles.map((a) => (
                  <div
                    key={a.article}
                    className="border-t border-[#E4E4DF] pt-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="font-mono text-[#15803D]">
                        Art. {a.article}
                      </strong>
                      {a.examAnchor && (
                        <span className="font-mono text-[10px] bg-white border border-[#D4D4CE] px-1.5">
                          {a.examAnchor}
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-[#111111]">
                      {a.title}
                    </div>
                    <div className="text-[#52525B] text-[11px]">
                      {a.visualCue}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Watchdog Ladder, Major-System Pegs & 7-Schedule/Founding Ladders */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card-crisp bg-white p-4 space-y-3">
          <div className="font-mono text-xs font-extrabold uppercase text-[#111111] flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-[#16A34A]" />
            Watchdog Ladder (+9 / +10) &amp; Pegs
          </div>
          <div className="space-y-1.5 text-xs">
            {MNEMONIC_PEGS_AND_LADDERS.watchdogLadder.map((w) => (
              <div
                key={w.step}
                className="flex items-center justify-between border border-[#E4E4DF] bg-[#FBFBF8] px-2.5 py-1.5"
              >
                <span className="font-bangla font-bold">
                  <strong className="font-mono text-[#16A34A] mr-1.5">
                    {w.step}
                  </strong>
                  {w.body}
                </span>
                <span className="font-mono text-[10px] font-bold border border-[#111111] bg-white px-1.5">
                  {w.delta}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#E4E4DF] pt-2 space-y-1.5 text-xs">
            {MNEMONIC_PEGS_AND_LADDERS.majorSystemPegs.map((peg) => (
              <div key={peg.article} className="bg-[#FBFBF8] p-2 border border-[#E4E4DF]">
                <div className="font-mono font-bold text-[#111111]">
                  Art. {peg.article} ({peg.phonetic}) — {peg.title}
                </div>
                <div className="text-[11px] text-[#52525B]">{peg.hook}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-crisp bg-white p-4 space-y-2.5">
          <div className="font-mono text-xs font-extrabold uppercase text-[#111111]">
            7 Schedules Chronological Ladder
          </div>
          <div className="space-y-1.5 text-xs">
            {MNEMONIC_PEGS_AND_LADDERS.sevenSchedulesLadder.map((s) => (
              <div
                key={s.num}
                className="border border-[#E4E4DF] bg-[#FBFBF8] px-2.5 py-1.5 font-bangla"
              >
                <strong className="font-mono text-[#16A34A] mr-1.5">
                  {s.num}:
                </strong>
                {s.title}
              </div>
            ))}
          </div>
        </div>

        <div className="card-crisp bg-white p-4 space-y-2.5">
          <div className="font-mono text-xs font-extrabold uppercase text-[#111111]">
            7 Founding &amp; Drafting Dates (1971–1972)
          </div>
          <div className="space-y-1.5 text-xs">
            {MNEMONIC_PEGS_AND_LADDERS.sevenFoundingDates.map((d) => (
              <div
                key={d.date}
                className="border border-[#E4E4DF] bg-[#FBFBF8] px-2.5 py-1.5"
              >
                <div className="font-mono text-[11px] font-extrabold text-[#15803D]">
                  {d.date}
                </div>
                <div className="text-[11px] text-[#111111]">{d.event}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
