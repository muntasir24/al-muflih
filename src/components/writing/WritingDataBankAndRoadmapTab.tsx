"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from "lucide-react";
import {
  EXAM_HALL_CUTOFFS,
  PARALLEL_CORPORA_LINKS,
  TWENTY_SIX_WEEK_PHASES,
} from "@/lib/writing/blueprint-data";
import type {
  WritingSettingsDTO,
  WritingWorkspacePayload,
} from "@/lib/writing/types";

interface Props {
  data: WritingWorkspacePayload;
  onRefresh: () => Promise<void>;
  onUpdateSettings: (patch: Partial<WritingSettingsDTO>) => Promise<void>;
}

export function WritingDataBankAndRoadmapTab({
  data,
  onRefresh,
  onUpdateSettings,
}: Props) {
  const [blurRecall, setBlurRecall] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [domainFilter, setDomainFilter] = useState("All");

  // Add custom Data Bank entry
  const [showAdd, setShowAdd] = useState(false);
  const [newDomain, setNewDomain] = useState("Macroeconomic & Banking");
  const [newHeadline, setNewHeadline] = useState("");
  const [newFacts, setNewFacts] = useState("");
  const [newSource, setNewSource] = useState("");
  const [newApp, setNewApp] = useState("");

  const domains = [
    "All",
    ...Array.from(new Set(data.dataBank.map((d) => d.domain))),
  ];
  const visibleBank = data.dataBank.filter(
    (d) => domainFilter === "All" || d.domain === domainFilter
  );

  const handleMarkRecalled = async (id: string) => {
    await fetch(`/api/writing/data-bank/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markRecalled: true }),
    });
    await onRefresh();
  };

  const handleAddItem = async () => {
    if (!newHeadline.trim() || !newFacts.trim()) return;
    const res = await fetch("/api/writing/data-bank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: newDomain,
        headline: newHeadline.trim(),
        verifiedFacts: newFacts.trim(),
        sourceCitation: newSource.trim() || "Official Report",
        bcsApplication: newApp.trim() || "Focus Writing",
      }),
    });
    if (res.ok) {
      setNewHeadline("");
      setNewFacts("");
      setNewSource("");
      setNewApp("");
      setShowAdd(false);
      await onRefresh();
    }
  };

  const handleDeleteItem = async (id: string) => {
    await fetch(`/api/writing/data-bank/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Living Focus-Writing Data Bank */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111]">
              Living Focus-Writing Data Bank (Verified Late-2026 Vintage)
            </h2>
            <p className="text-xs text-[#52525B]">
              Never invent statistics in the hall. Toggle Free-Recall Blur weekly
              to test active retrieval of numbers &amp; Constitutional Articles.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setBlurRecall((v) => !v);
                setRevealedIds({});
              }}
              className={`border-2 border-[#111111] px-3 py-1.5 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                blurRecall
                  ? "bg-[#FACC15] text-[#111111]"
                  : "bg-white text-[#111111]"
              }`}
            >
              {blurRecall ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> Free-Recall Blur ON
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" /> Weekly Free-Recall Test
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="btn-outline-ink px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Data Anchor
            </button>
          </div>
        </div>

        {showAdd && (
          <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                placeholder="Domain"
                className="input-minimal text-xs"
              />
              <input
                type="text"
                value={newHeadline}
                onChange={(e) => setNewHeadline(e.target.value)}
                placeholder="Headline"
                className="input-minimal text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={newFacts}
              onChange={(e) => setNewFacts(e.target.value)}
              placeholder="Verified facts, percentages, or Articles..."
              className="input-minimal text-xs"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                placeholder="Primary Source (BBS / MoF / bdlaws)"
                className="input-minimal text-xs"
              />
              <input
                type="text"
                value={newApp}
                onChange={(e) => setNewApp(e.target.value)}
                placeholder="BCS Essay / Affairs Application"
                className="input-minimal text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleAddItem()}
              className="btn-emerald-flat px-4 py-1.5 text-xs"
            >
              Save Anchor
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {domains.map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => setDomainFilter(dom)}
              className={`px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                domainFilter === dom
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#D4D4CE] bg-white text-[#52525B]"
              }`}
            >
              {dom}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleBank.map((item) => {
            const isHidden = blurRecall && !revealedIds[item.id];
            return (
              <div
                key={item.id}
                className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] px-1.5 py-0.5">
                      {item.domain} · {item.vintageLabel}
                    </span>
                    <h3 className="mt-1 font-extrabold text-sm text-[#111111]">
                      {item.headline}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteItem(item.id)}
                    className="text-[#52525B] hover:text-[#DC2626] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div
                  onClick={() =>
                    blurRecall &&
                    setRevealedIds((p) => ({ ...p, [item.id]: !p[item.id] }))
                  }
                  className={`p-2.5 border border-[#E4E4DF] bg-white leading-relaxed ${
                    isHidden ? "blur-sm select-none cursor-pointer" : ""
                  }`}
                >
                  {item.verifiedFacts}
                </div>

                <div className="text-[11px] text-[#52525B]">
                  <strong>Source:</strong> {item.sourceCitation}
                </div>
                <div className="text-[11px] text-[#14532D]">
                  <strong>BCS Use:</strong> {item.bcsApplication}
                </div>

                <div className="pt-1 flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#52525B]">
                    Recalled {item.recallCount}×{" "}
                    {item.lastRecalledDate
                      ? `(Last: ${item.lastRecalledDate})`
                      : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleMarkRecalled(item.id)}
                    className="border border-[#16A34A] bg-white px-2.5 py-1 text-[11px] font-bold text-[#15803D] hover:bg-[#ECFDF3] cursor-pointer inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Recalled Today
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Authoritative Parallel Corpora */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-3">
        <h3 className="text-sm font-extrabold text-[#111111]">
          Authoritative Parallel Corpora (Replace Unedited Guidebooks)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {PARALLEL_CORPORA_LINKS.map((c) => (
            <div
              key={c.name}
              className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-1.5"
            >
              <div className="font-extrabold text-[#111111]">{c.name}</div>
              <p className="text-[11px] text-[#52525B]">{c.payoff}</p>
              <div className="flex gap-3 pt-1 font-mono text-[11px] font-bold">
                <a
                  href={c.urlEn}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#16A34A] hover:underline inline-flex items-center gap-1"
                >
                  EN <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={c.urlBn}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#111111] hover:underline inline-flex items-center gap-1"
                >
                  BN <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 26-Week 4-Phase Progression Roadmap */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#111111]">
              26-Week (6-Month) Scientific Progression Roadmap
            </h3>
            <p className="text-xs text-[#52525B]">
              Currently tracking: <strong>Week {data.settings.currentWeek}</strong>{" "}
              of 26
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span>Week:</span>
            <input
              type="range"
              min={1}
              max={26}
              value={data.settings.currentWeek}
              onChange={(e) =>
                void onUpdateSettings({ currentWeek: Number(e.target.value) })
              }
            />
            <span className="font-bold">{data.settings.currentWeek}/26</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {TWENTY_SIX_WEEK_PHASES.map((ph) => {
            const active =
              data.settings.currentWeek >= ph.weekRange[0] &&
              data.settings.currentWeek <= ph.weekRange[1];
            return (
              <div
                key={ph.phase}
                className={`border-2 p-3.5 space-y-1.5 ${
                  active
                    ? "border-[#16A34A] bg-[#ECFDF3]"
                    : "border-[#D4D4CE] bg-[#FBFBF8]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#111111]">
                    {ph.phase}
                  </span>
                  <span className="font-mono text-[10px] font-bold bg-white border border-[#111111] px-1.5 py-0.5">
                    {ph.weeks}
                  </span>
                </div>
                <p className="text-[#52525B]">{ph.objective}</p>
                <p>
                  <strong>Translation:</strong> {ph.translation}
                </p>
                <p>
                  <strong>Writing:</strong> {ph.writing}
                </p>
                <p className="text-[#14532D]">
                  <strong>Milestone:</strong> {ph.milestone}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Exam-Hall Cutoffs & Dual-Examiner Script Readability */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#111111]">
            Exam-Hall Cutoffs &amp; Dual-Examiner Readability Rules
          </h3>
          <div className="inline-flex items-center gap-1 border border-[#111111] bg-[#FBFBF8] px-2.5 py-1 text-xs font-mono">
            <span>GK Medium:</span>
            {(["en", "bn"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => void onUpdateSettings({ gkMedium: m })}
                className={`px-2 py-0.5 font-bold cursor-pointer ${
                  data.settings.gkMedium === m
                    ? "bg-[#111111] text-white"
                    : "text-[#111111]"
                }`}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {EXAM_HALL_CUTOFFS.map((c) => (
            <div
              key={c.code}
              className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-1"
            >
              <div className="flex items-center justify-between font-mono font-bold">
                <span>
                  Code {c.code} — {c.subject}
                </span>
                <span className="text-[#16A34A]">{c.rate}</span>
              </div>
              <div className="text-[11px] text-[#52525B]">{c.totalTime}</div>
              <p className="text-[#111111] pt-1">{c.breakdown}</p>
            </div>
          ))}
        </div>

        <div className="border border-[#111111] bg-[#FEF3C7] p-3 text-xs text-[#78350F] space-y-1">
          <div className="font-extrabold">
            Dual-Examiner Script Presentation Rules:
          </div>
          <p>
            Keep margins strictly blank (put question headers top-center) ·
            Write body in black ballpoint &amp; use blue ink sparingly for
            subheadings, Constitutional citations &amp; table borders · Include
            neat pencil sketch maps in BD/Intl Affairs · Never mix Bangla and
            English sentences in the same non-language script.
          </p>
        </div>
      </section>
    </div>
  );
}
