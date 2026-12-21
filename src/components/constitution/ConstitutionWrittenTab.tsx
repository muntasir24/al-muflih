"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Eye, PenTool, Sparkles } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { WRITTEN_WHY_THEMES } from "@/lib/constitution/blueprint-data";
import {
  detectConstitutionCitations,
  type ConstitutionWrittenDrillDTO,
} from "@/lib/constitution/types";

interface ConstitutionWrittenTabProps {
  writtenDrills: ConstitutionWrittenDrillDTO[];
  freeAiConfigured: boolean;
  onRefresh: () => Promise<void>;
}

export function ConstitutionWrittenTab({
  writtenDrills,
  freeAiConfigured,
  onRefresh,
}: ConstitutionWrittenTabProps) {
  const [selectedThemeKey, setSelectedThemeKey] = useState<string>(
    WRITTEN_WHY_THEMES[0].themeKey
  );
  const [showHint, setShowHint] = useState(false);
  const [userText, setUserText] = useState("");
  const [saving, setSaving] = useState(false);
  const [useAiCoach, setUseAiCoach] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const activeTheme = useMemo(
    () =>
      WRITTEN_WHY_THEMES.find((t) => t.themeKey === selectedThemeKey) ??
      WRITTEN_WHY_THEMES[0],
    [selectedThemeKey]
  );

  const detectedCitations = useMemo(
    () => detectConstitutionCitations(userText, activeTheme.targetArticles),
    [userText, activeTheme]
  );

  const wordCount = useMemo(
    () => userText.trim().split(/\s+/).filter(Boolean).length,
    [userText]
  );

  const handleSave = async (withAi: boolean) => {
    if (saving || userText.trim().length < 15) return;
    setSaving(true);
    setUseAiCoach(withAi);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/constitution/written", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          themeKey: activeTheme.themeKey,
          themeTitle: activeTheme.title,
          promptText: activeTheme.promptText,
          targetArticles: activeTheme.targetArticles,
          userText,
          useAiCoach: withAi,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        detectedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setStatusMsg(data.error ?? "Failed to save written outline.");
        return;
      }
      setStatusMsg(
        `Saved! Detected ${data.detectedCount ?? detectedCitations.length} Blue-Ink citation(s) and synced to Study Rating.`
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
              Pillar 5: Elaborative &quot;Why?&quot; &amp; 200-Mark Written Lab (Code 005)
            </h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              Convert Preli articles into 3-sentence causal chains and 10-mark analytical outlines with exact blue-ink Article citations.
            </p>
          </div>
        </div>

        {/* Theme Selector */}
        <div className="flex flex-wrap gap-1.5">
          {WRITTEN_WHY_THEMES.map((theme) => (
            <button
              key={theme.themeKey}
              type="button"
              onClick={() => {
                setSelectedThemeKey(theme.themeKey);
                setShowHint(false);
              }}
              className={`border px-2.5 py-1.5 font-mono text-[11px] font-bold cursor-pointer ${
                selectedThemeKey === theme.themeKey
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
              }`}
            >
              {theme.title}
            </button>
          ))}
        </div>

        {/* Live Blue-Ink Citation Chips */}
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
            Blue-Ink Target Citations (chips highlight in blue automatically as you cite them in BN or EN):
          </div>
          <div className="flex flex-wrap gap-2">
            {activeTheme.targetArticles.map((art) => {
              const cited = detectedCitations.includes(art);
              return (
                <span
                  key={art}
                  className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-xs font-bold transition-colors ${
                    cited
                      ? "border-[#1D4ED8] bg-[#DBEAFE] text-[#1E3A8A]"
                      : "border-[#111111] bg-[#FBFBF8] text-[#111111]"
                  }`}
                >
                  {cited && <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                  <span>{art}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="border-l-4 border-[#16A34A] bg-[#FBFBF8] p-3.5 space-y-1.5 text-xs">
          <div className="font-mono text-[10px] font-bold text-[#15803D]">
            {activeTheme.preliArticlesLinked} · {activeTheme.landmarkCases}
          </div>
          <div className="font-bold text-[#111111] text-sm">
            {activeTheme.promptText}
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowHint((prev) => !prev)}
            className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-1 font-mono text-[11px] font-bold cursor-pointer hover:bg-[#F4F4F0]"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {showHint
                ? "Hide 30-Sec 'Why?' Bridge Hint"
                : "Show 30-Sec 'Why?' Bridge Hint"}
            </span>
          </button>
          {showHint && (
            <div className="mt-2 border border-[#16A34A] bg-[#ECFDF3] p-3 text-xs text-[#14532D]">
              <strong>Analytical Bridge:</strong> {activeTheme.whyBridgeHint}
            </div>
          )}
        </div>

        <textarea
          rows={6}
          value={userText}
          onChange={(e) => setUserText(e.target.value)}
          placeholder="Write your 3-sentence 'Why?' causal chain or 10-mark Written outline here (cite Art. 70, Art. 96, Masdar, 15th, etc. in English or Bangla)..."
          className="input-minimal font-sans leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-[#52525B]">
            {wordCount} words · {detectedCitations.length}/
            {activeTheme.targetArticles.length} blue-ink citations detected
          </span>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving || userText.trim().length < 15}
              onClick={() => void handleSave(false)}
              className="btn-outline-ink px-4 py-2 text-xs disabled:opacity-40"
            >
              {saving && !useAiCoach ? <AlMuflihSpinner size="xs" /> : null}
              <span>Save Outline (0 API)</span>
            </button>

            {freeAiConfigured && (
              <button
                type="button"
                disabled={saving || userText.trim().length < 15}
                onClick={() => void handleSave(true)}
                className="btn-primary px-4 py-2 text-xs disabled:opacity-40"
              >
                {saving && useAiCoach ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Save + Free AI Code-005 Examiner</span>
              </button>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="border border-[#16A34A] bg-[#ECFDF3] px-3 py-2 text-xs font-bold text-[#14532D]">
            {statusMsg}
          </div>
        )}
      </section>

      {/* Written Portfolio */}
      {writtenDrills.length > 0 && (
        <section className="card-crisp bg-white p-5 space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
            Written Constitution Portfolio ({writtenDrills.length})
          </h3>
          <div className="space-y-3">
            {writtenDrills.slice(0, 8).map((d) => (
              <div
                key={d.id}
                className="border border-[#E4E4DF] bg-[#FBFBF8] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="font-bold text-[#111111]">
                    {d.drillDate} · {d.themeKey}
                  </span>
                  <span className="text-[#1D4ED8] font-bold">
                    Blue-Ink Citations: {d.detectedCitations.join(", ") || "—"}
                  </span>
                </div>
                <p className="text-xs text-[#111111] whitespace-pre-wrap">
                  {d.userText}
                </p>
                {d.aiFeedback && (
                  <div className="border-t border-[#E4E4DF] pt-2 text-xs space-y-1">
                    <div className="font-mono font-bold text-[#15803D]">
                      Code-005 Examiner Score: {d.aiFeedback.score}/10
                    </div>
                    <ul className="list-disc pl-4 text-[#3F3F46] space-y-0.5">
                      {d.aiFeedback.tips.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                    <div className="bg-white border border-[#E4E4DF] p-2 text-[#111111]">
                      <strong>Model Blue-Ink Paragraph:</strong>{" "}
                      {d.aiFeedback.modelParagraph}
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
