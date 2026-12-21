"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, PenTool, Sparkles } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import {
  detectInflectedUsage,
  type VocabCardDTO,
  type VocabOutputDrillDTO,
} from "@/lib/vocab/types";

interface VocabOutputTabProps {
  cards: VocabCardDTO[];
  outputDrills: VocabOutputDrillDTO[];
  freeAiConfigured: boolean;
  onRefresh: () => Promise<void>;
}

const PROMPTS_BY_MODE: Record<
  | "bn_to_en_translation"
  | "bcs_sentences"
  | "bcs_summary_letter"
  | "bcs_paragraph",
  string
> = {
  bn_to_en_translation:
    "Contrastive BN ↔ EN Translation (50m Written): «দ্রব্যমূল্যের ঊর্ধ্বগতি ও বাজার অস্থিরতা প্রশমনে কার্যকর নীতিমালা প্রণয়ন করা জরুরি। কেবল স্বল্পমেয়াদি পদক্ষেপে টেকসই সমাধান আসে না; বরং প্রাতিষ্ঠানিক জবাবদিহিতা নিশ্চিত করতে হবে।»",
  bcs_sentences:
    "Grammar & Sentence-Making (30m Written): Write 3 original Bangladesh/BCS-relevant sentences (governance, economy, or climate) deploying at least 3 target words below naturally with proper prepositions.",
  bcs_summary_letter:
    "100-Word Summary / Letter to Editor (20m+20m Written): Draft a concise Letter to the Editor (The Daily Star / TBS style) on urban climate resilience or fiscal accountability using 3+ target words.",
  bcs_paragraph:
    "250-Word BCS Essay / Bank Focus Writing (50m Written): Write a formal analytical passage on Public Sector Reform, Inflation Control, or Climate Resilience deploying as many target words below as possible.",
};

export function VocabOutputTab({
  cards,
  outputDrills,
  freeAiConfigured,
  onRefresh,
}: VocabOutputTabProps) {
  const [drillType, setDrillType] = useState<
    | "bn_to_en_translation"
    | "bcs_sentences"
    | "bcs_summary_letter"
    | "bcs_paragraph"
  >("bcs_sentences");
  const [allowEarlyPreview, setAllowEarlyPreview] = useState(false);
  const [userText, setUserText] = useState("");
  const [saving, setSaving] = useState(false);
  const [useAiCoach, setUseAiCoach] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const matureBatch = useMemo(() => {
    const mature = cards
      .filter((c) => c.fsrsStability >= 7)
      .sort((a, b) => a.productiveUsesCount - b.productiveUsesCount);
    if (mature.length >= 3) return mature.slice(0, 5);
    if (!allowEarlyPreview) return [];
    return cards
      .filter((c) => c.fsrsState > 0)
      .sort((a, b) => b.fsrsStability - a.fsrsStability)
      .slice(0, 5);
  }, [cards, allowEarlyPreview]);

  const usedSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of matureBatch) {
      if (detectInflectedUsage(userText, c.term)) {
        set.add(c.id);
      }
    }
    return set;
  }, [matureBatch, userText]);

  const wordCount = useMemo(
    () => userText.trim().split(/\s+/).filter(Boolean).length,
    [userText]
  );

  const handleSave = async (withAi: boolean) => {
    if (saving || userText.trim().length < 10) return;
    setSaving(true);
    setUseAiCoach(withAi);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/vocab/output", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drillType,
          promptText: PROMPTS_BY_MODE[drillType],
          targetCardIds: matureBatch.map((c) => c.id),
          userText,
          useAiCoach: withAi,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        usedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setStatusMsg(data.error ?? "Failed to save drill.");
        return;
      }
      setStatusMsg(
        `Saved! Detected ${data.usedCount ?? usedSet.size} target word(s) and synced to Study Rating.`
      );
      setUserText("");
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
              <PenTool className="w-4 h-4 text-[#16A34A]" />
              Stage-2 Productive Written Lab (Day 7+ Mature Words)
            </h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              Protects Barcroft&apos;s spelling rule: only words with FSRS Stability ≥ 7 days enter sentence/translation production.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "bcs_sentences", label: "3 Sentences (30m)" },
                { id: "bn_to_en_translation", label: "BN↔EN Trans (50m)" },
                { id: "bcs_summary_letter", label: "Summary/Letter (40m)" },
                { id: "bcs_paragraph", label: "Essay/Focus (50m)" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDrillType(m.id)}
                className={`border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer ${
                  drillType === m.id
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {matureBatch.length === 0 ? (
          <div className="border border-[#111111] bg-[#FEF9C3] p-4 space-y-2 text-xs">
            <p className="font-bold text-[#111111]">
              ⏳ Stage-2 Output unlocks automatically once 3+ words reach 7-day FSRS stability!
            </p>
            <p className="text-[#52525B]">
              During Week 1, focus on Stage-1 Receptive + Stage-2 Cloze in the Daily FSRS tab so word spellings stabilize first.
            </p>
            <button
              type="button"
              onClick={() => setAllowEarlyPreview(true)}
              className="border border-[#111111] bg-white px-3 py-1 font-mono text-[11px] font-bold cursor-pointer"
            >
              Preview Early Practice with Top Active Words
            </button>
          </div>
        ) : (
          <>
            {/* Target Word Chips (Live Inflection Highlighting) */}
            <div className="space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                Target Words (chips turn green automatically as you use them):
              </div>
              <div className="flex flex-wrap gap-2">
                {matureBatch.map((c) => {
                  const used = usedSet.has(c.id);
                  return (
                    <span
                      key={c.id}
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-bold transition-colors ${
                        used
                          ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                          : "border-[#111111] bg-[#FBFBF8] text-[#111111]"
                      }`}
                    >
                      {used && <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />}
                      <span>{c.term}</span>
                      <span className="font-bangla font-normal text-[#52525B]">
                        ({c.meaningBn})
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>

          <div className="border-l-4 border-[#16A34A] bg-[#FBFBF8] p-3 text-xs text-[#111111] font-bangla">
            {PROMPTS_BY_MODE[drillType]}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px] border border-[#E4E4DF] bg-[#FBFBF8] p-2.5">
            <div><strong>25% Input:</strong> Daily Star / TBS</div>
            <div><strong>25% FSRS+Roots:</strong> Anki &amp; 118 Affixes</div>
            <div><strong>25% Output:</strong> Sentences &amp; Trans</div>
            <div><strong>25% Fluency:</strong> 36s/MCQ &amp; Timed Write</div>
          </div>

            <textarea
              rows={5}
              value={userText}
              onChange={(e) => setUserText(e.target.value)}
              placeholder="Write your formal BCS sentences, translation, or paragraph here..."
              className="input-minimal font-sans leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-[#52525B]">
                {wordCount} words · {usedSet.size}/{matureBatch.length} targets deployed
              </span>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving || userText.trim().length < 10}
                  onClick={() => void handleSave(false)}
                  className="btn-outline-ink px-4 py-2 text-xs disabled:opacity-40"
                >
                  {saving && !useAiCoach ? (
                    <AlMuflihSpinner size="xs" />
                  ) : null}
                  <span>Save Output (0 API)</span>
                </button>

                {freeAiConfigured && (
                  <button
                    type="button"
                    disabled={saving || userText.trim().length < 10}
                    onClick={() => void handleSave(true)}
                    className="btn-primary px-4 py-2 text-xs disabled:opacity-40"
                  >
                    {saving && useAiCoach ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Save + Free AI Written Coach</span>
                  </button>
                )}
              </div>
            </div>

            {statusMsg && (
              <div className="border border-[#16A34A] bg-[#ECFDF3] px-3 py-2 text-xs font-bold text-[#14532D]">
                {statusMsg}
              </div>
            )}
          </>
        )}
      </section>

      {/* Recent Output Drills */}
      {outputDrills.length > 0 && (
        <section className="card-crisp bg-white p-5 space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
            Recent Written Output Portfolio ({outputDrills.length})
          </h3>
          <div className="space-y-3">
            {outputDrills.slice(0, 6).map((d) => (
              <div key={d.id} className="border border-[#E4E4DF] bg-[#FBFBF8] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="font-bold text-[#111111]">
                    {d.drillDate} · {d.drillType.toUpperCase()}
                  </span>
                  <span className="text-[#16A34A] font-bold">
                    {d.usedCardIds.length} target(s) deployed
                  </span>
                </div>
                <p className="text-xs text-[#111111] whitespace-pre-wrap">
                  {d.userText}
                </p>
                {d.aiFeedback && (
                  <div className="border-t border-[#E4E4DF] pt-2 text-xs space-y-1">
                    <div className="font-mono font-bold text-[#15803D]">
                      AI Examiner Score: {d.aiFeedback.score}/10
                    </div>
                    <ul className="list-disc pl-4 text-[#3F3F46] space-y-0.5">
                      {d.aiFeedback.tips.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                    <div className="bg-white border border-[#E4E4DF] p-2 text-[#111111]">
                      <strong>Model BCS Rewrite:</strong> {d.aiFeedback.modelRewrite}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
