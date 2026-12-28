"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Download,
  HelpCircle,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  MONTHLY_ZERO_AI_TARGETS,
  type MonthlyAuditDTO,
  type NewspaperStatsDTO,
} from "@/lib/bcs/newspaper-types";

interface NewspaperScorecardTabProps {
  todayLogical: string;
  stats: NewspaperStatsDTO;
  monthlyAudits: MonthlyAuditDTO[];
  onRefresh: () => Promise<void>;
}

export function NewspaperScorecardTab({
  todayLogical,
  stats,
  monthlyAudits,
  onRefresh,
}: NewspaperScorecardTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const [auditMonth, setAuditMonth] = useState(todayLogical.slice(0, 7));
  const [wpm, setWpm] = useState(
    stats.latestWpm ? String(stats.latestWpm) : ""
  );
  const [errorsPer100, setErrorsPer100] = useState("");
  const [essayWords, setEssayWords] = useState("");
  const [speakingSlips, setSpeakingSlips] = useState("");
  const [khataCitations, setKhataCitations] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSaveAudit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/bcs/newspaper/monthly-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          auditMonth,
          auditDate: todayLogical,
          unseenReadingWpm: wpm ? Number(wpm) : null,
          errorsPer100Words: errorsPer100 ? Number(errorsPer100) : null,
          timedEssayWords55m: essayWords ? Number(essayWords) : null,
          speaking60sSlips: speakingSlips ? Number(speakingSlips) : null,
          khataCitationsCount: khataCitations ? Number(khataCitations) : null,
          notes: notes.trim() || null,
        }),
      });
      if (res.ok) {
        setSavedMsg(`Saved Zero-AI Scorecard for ${auditMonth}!`);
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 4 Top 300-Day Outcome Meters */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-featured bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            EDITORIALS &amp; READING SPEED
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalEditorialsRead}
            <span className="text-xs text-[#52525B]">/257</span>
          </div>
          <div className="text-[11px] font-mono text-[#16A34A] mt-1">
            Latest: {stats.latestWpm ?? "—"} wpm · Avg: {stats.avgWpm ?? "—"}{" "}
            wpm
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            COLLOCATIONS &amp; TRANSLATION
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalCollocationsLogged}
            <span className="text-xs text-[#52525B]">/1,285</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            Avg B↔E Score: {stats.avgTranslation25 ?? "—"}/25
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            HANDWRITTEN DRAFTS
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalHandwrittenDrafts}
            <span className="text-xs text-[#52525B]">/257</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            Avg /10: {stats.avgWriting10 ?? "—"} · Friday Mocks:{" "}
            {stats.fridayMocksCompleted}/43
          </div>
        </div>

        <div className="card-crisp bg-white p-4">
          <div className="text-[10px] font-mono uppercase text-[#52525B]">
            SPEAKING &amp; PHYSICAL KHATA
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111] mt-1">
            {stats.totalSpeakingSessions}
            <span className="text-xs text-[#52525B]"> live</span>
          </div>
          <div className="text-[11px] font-mono text-[#52525B] mt-1">
            Physical 10-Tab Khata: {stats.khataDaysLogged} days
          </div>
        </div>
      </section>

      {/* Recent 2-Hour Sessions & Printable Notes Export */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <span className="text-xs font-mono font-extrabold uppercase">
            RECENT 2-HOUR SESSIONS &amp; COLLOCATION / KHATA LOG EXPORT
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            <a
              href="/api/bcs/newspaper/export?format=notes_md"
              className="text-[#16A34A] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              <span>Export Notes &amp; Collocations (.md)</span>
            </a>
            <a
              href="/api/bcs/newspaper/export?format=newspaper_json"
              className="text-[#52525B] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              <span>JSON Backup</span>
            </a>
          </div>
        </div>

        {stats.recentSessions.length === 0 ? (
          <p className="text-xs text-[#52525B]">
            No newspaper sessions recorded yet. Load the Dec-27 sample or start
            today&apos;s 2-hour cockpit!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse border border-[#E4E4DF]">
              <thead className="bg-[#FBFBF8] border-b border-[#111111] font-mono text-[10px] uppercase">
                <tr>
                  <th className="p-2">Date</th>
                  <th className="p-2">English Anchor Editorial</th>
                  <th className="p-2">WPM</th>
                  <th className="p-2">B↔E /25</th>
                  <th className="p-2">Write /10</th>
                  <th className="p-2">Blocks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4DF]">
                {stats.recentSessions.map((s) => (
                  <tr key={s.logDate}>
                    <td className="p-2 font-mono font-bold whitespace-nowrap">
                      {s.logDate}
                    </td>
                    <td className="p-2 font-semibold text-[#111111] max-w-xs truncate">
                      {s.englishTitle ?? "—"}
                    </td>
                    <td className="p-2 font-mono">
                      {s.readingWpm ? `${s.readingWpm}` : "—"}
                    </td>
                    <td className="p-2 font-mono">
                      {s.translationScore25 ?? "—"}
                    </td>
                    <td className="p-2 font-mono">{s.writingScore10 ?? "—"}</td>
                    <td className="p-2 font-mono font-bold text-[#15803D]">
                      {s.blocksDone}/4
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Monthly 90-Minute Zero-AI Scorecard */}
      <section className="card-crisp bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span className="text-xs font-mono font-extrabold uppercase">
              MONTHLY 90-MIN ZERO-AI SCORECARD (LAST FRIDAY AUDIT)
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#52525B]">
            Phone OFF · Pen &amp; Paper Only · Beats AI Illusion
          </span>
        </div>

        <div className="p-2.5 bg-[#FFFDF0] border border-[#E4E4DF] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bangla">
          <div>
            <HelpCircle className="w-3.5 h-3.5 inline mr-1 text-[#16A34A] -mt-0.5" />
            <strong>
              {isEn ? "Step 1 (Last Friday):" : "ধাপ ১ (মাসের শেষ শুক্রবার):"}
            </strong>{" "}
            {isEn
              ? "Turn phone OFF (90 min). Test yourself with pen, paper & zero AI."
              : "ফোন বন্ধ রেখে ৯০ মিনিট শুধু কলম ও কাগজে নিজে পরীক্ষা দিন (AI ছাড়া)।"}
          </div>
          <div>
            <strong>
              {isEn ? "Step 2 (Measure 5 Skills):" : "ধাপ ২ (৫টি দক্ষতা মাপুন):"}
            </strong>{" "}
            {isEn
              ? "Time 1 unseen editorial (WPM), 1 55m essay, errors/100w, 1 60s voice memo, and count verified Khata facts cited from memory."
              : "অদেখা লেখা পড়ার গতি (WPM), ৫৫ মি রচনা, প্রতি ১০০ শব্দে ভুল, ৬০ সেকেন্ড বলা এবং মুখস্থ লেখা খাতার তথ্যের সংখ্যা মাপুন।"}
          </div>
          <div>
            <strong>
              {isEn ? "Step 3 (Log Below):" : "ধাপ ৩ (নিচে সেভ করুন):"}
            </strong>{" "}
            {isEn
              ? "Save your real numbers below to track your climb from Month 0 to Month 10."
              : "নিচের ফর্মে আপনার আসল নম্বর সেভ করে মাসভিত্তিক উন্নতি দেখুন।"}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse border border-[#111111]">
            <thead className="bg-[#FBFBF8] border-b-2 border-[#111111] font-mono text-[10px] uppercase">
              <tr>
                <th className="p-2.5">Unaided Benchmark</th>
                <th className="p-2.5">Month 0</th>
                <th className="p-2.5">Month 3</th>
                <th className="p-2.5">Month 6</th>
                <th className="p-2.5">Month 10 Ready</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4DF]">
              {MONTHLY_ZERO_AI_TARGETS.map((row) => (
                <tr key={row.key}>
                  <td className="p-2.5 font-bold text-[#111111]">
                    {row.label}
                  </td>
                  <td className="p-2.5 font-mono text-[#52525B]">{row.m0}</td>
                  <td className="p-2.5 font-mono">{row.m3}</td>
                  <td className="p-2.5 font-mono">{row.m6}</td>
                  <td className="p-2.5 font-mono font-bold text-[#15803D]">
                    {row.m10}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Log Monthly Zero-AI Audit */}
        <form
          onSubmit={handleSaveAudit}
          className="p-4 bg-[#FBFBF8] border border-[#111111] space-y-3"
        >
          <div className="text-[11px] font-mono font-bold uppercase text-[#111111]">
            Log Your Monthly 90-Min Zero-AI Check
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Month
              </label>
              <input
                type="month"
                value={auditMonth}
                onChange={(e) => setAuditMonth(e.target.value)}
                required
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Unseen WPM
              </label>
              <input
                type="number"
                value={wpm}
                onChange={(e) => setWpm(e.target.value)}
                placeholder="115"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Errors/100w
              </label>
              <input
                type="number"
                step="0.5"
                value={errorsPer100}
                onChange={(e) => setErrorsPer100(e.target.value)}
                placeholder="8.5"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                55m Essay Words
              </label>
              <input
                type="number"
                value={essayWords}
                onChange={(e) => setEssayWords(e.target.value)}
                placeholder="460"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                60s Speak Slips
              </label>
              <input
                type="number"
                value={speakingSlips}
                onChange={(e) => setSpeakingSlips(e.target.value)}
                placeholder="5"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-[#52525B] mb-1">
                Khata Facts Cited
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={khataCitations}
                onChange={(e) => setKhataCitations(e.target.value)}
                placeholder="3"
                className="input-minimal font-mono text-xs py-1.5"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reflection note (e.g. Prepositions improved; keep drilling SVA + Math basics)..."
              className="input-minimal text-xs py-1.5 flex-1 min-w-[200px]"
            />
            <button
              type="submit"
              disabled={saving}
              className="btn-primary px-4 py-2 text-xs"
            >
              {saving ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>Save Monthly Audit</span>
            </button>
          </div>

          {savedMsg && (
            <div className="text-xs font-bold text-[#15803D] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedMsg}</span>
            </div>
          )}
        </form>

        {/* Recorded Monthly Audits */}
        {monthlyAudits.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {monthlyAudits.map((a) => (
              <div
                key={a.id}
                className="p-3 bg-[#ECFDF3]/45 border border-[#16A34A] text-xs space-y-1 font-mono"
              >
                <div className="flex items-center justify-between font-extrabold text-[#111111]">
                  <span>{a.auditMonth}</span>
                  <span className="text-[10px] text-[#52525B]">
                    {a.auditDate}
                  </span>
                </div>
                <div className="text-[11px] text-[#111111]">
                  WPM: {a.unseenReadingWpm ?? "—"} · Err/100w:{" "}
                  {a.errorsPer100Words ?? "—"} · Essay:{" "}
                  {a.timedEssayWords55m ?? "—"}w
                </div>
                <div className="text-[11px] text-[#15803D]">
                  60s Slips: {a.speaking60sSlips ?? "—"} · Khata Citations:{" "}
                  {a.khataCitationsCount ?? "—"}
                </div>
                {a.notes && (
                  <p className="font-sans text-[11px] text-[#52525B] pt-1">
                    {a.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
