"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { buildNeonProFeynmanPrompt } from "@/lib/bcs/uttoron-parser";
import {
  UTTORON_ALL_LECTURES,
  UTTORON_LIVING_FACTS_2026,
  UTTORON_SUBJECT_TRACKS,
} from "@/lib/bcs/uttoron-syllabus";
import type {
  UttoronDailyLogDTO,
  UttoronSubjectSlug,
  UttoronTrafficLight,
  UttoronWorkspacePayload,
} from "@/lib/bcs/uttoron-types";
import { SectionGuideBanner } from "./SectionGuideBanner";

interface MasterSyllabusBoardTabProps {
  data: UttoronWorkspacePayload;
  onPatchDailyLog: (patch: Partial<UttoronDailyLogDTO>) => void;
  onRefresh: () => Promise<void>;
  onJumpToCockpit: () => void;
}

export function MasterSyllabusBoardTab({
  data,
  onPatchDailyLog,
  onRefresh,
  onJumpToCockpit,
}: MasterSyllabusBoardTabProps) {
  const [selectedTrack, setSelectedTrack] = useState<
    UttoronSubjectSlug | "all"
  >("all");
  const [trafficFilter, setTrafficFilter] = useState<
    "all" | UttoronTrafficLight
  >("all");
  const [expandedFeynmanCode, setExpandedFeynmanCode] = useState<string | null>(
    null
  );
  const [feynmanDraft, setFeynmanDraft] = useState("");
  const [copiedFeynmanCode, setCopiedFeynmanCode] = useState<string | null>(
    null
  );
  const [savingCode, setSavingCode] = useState<string | null>(null);

  const filteredLectures = useMemo(() => {
    return UTTORON_ALL_LECTURES.filter((l) => {
      if (selectedTrack !== "all" && l.subjectTrack !== selectedTrack) {
        return false;
      }
      if (trafficFilter !== "all") {
        const tl =
          data.lectureProgressMap[l.code]?.trafficLight ?? "unstarted";
        if (tl !== trafficFilter) return false;
      }
      return true;
    });
  }, [selectedTrack, trafficFilter, data.lectureProgressMap]);

  const gapTracks = UTTORON_SUBJECT_TRACKS.filter(
    (s) =>
      s.gapAuditVerdict === "severe_deficit" ||
      s.gapAuditVerdict === "high_roi_deficit"
  );

  async function saveLecturePatch(
    lectureCode: string,
    patch: Record<string, unknown>
  ) {
    setSavingCode(lectureCode);
    try {
      await fetch("/api/bcs/uttoron/lecture-progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lectureCode, ...patch }),
      });
      await onRefresh();
    } finally {
      setSavingCode(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionGuideBanner
        badgeText="135+20 SYLLABUS & TRAFFIC LIGHTS"
        titleBn="এখানে উত্তরণের ১৩৫টি প্রিলি+লিখিত লেকচার ও ২০টি লিখিত ইনটেনসিভ ক্লাসের সম্পূর্ণ ট্রাফিক-লাইট বোর্ড আছে"
        titleEn="Macro-SRS Traffic-Light Board across all 135 Live + 20 Written Intensive classes, 50th-BCS gap patches & 2024–26 Living Law"
        steps={[
          {
            step: "১. ৫টি ঘাটতি আগে চিনুন",
            bn: "উত্তরণ পার্ট-০১-এ নৈতিকতা (০), ভূগোল (০), মানসিক দক্ষতা (১) ও ICT-তে ক্লাস কম—নিচের লাল ব্যানারে তার ব্যাকআপ আছে।",
            en: "Uttoron under-indexes Ethics, Mental Ability, Eng Lit, ICT & Geography relative to 50th BCS marks—patch them early.",
          },
          {
            step: "২. সব ৩৪৭ ফাউন্ডেশন ক্লাস আনলকড",
            bn: "ইনশাআল্লাহ প্রতিটি বিষয়ের ফাউন্ডেশন ক্লাস শেষ করে '+1 Foundation' চাপুন—একই সাথে লাল/হলুদ/সবুজ মার্ক দিয়ে রিভিশন অগ্রাধিকার ঠিক রাখুন।",
            en: "All 347 Foundation classes are unlocked to clear steadily; use Red/Yellow/Green lights to track retention strength.",
          },
          {
            step: "৩. ২০২৪–২৬ লিভিং-ল' আপডেট",
            bn: "পুরনো বইয়ে RPO-2025, ১৫শ সংশোধনী রায় ও LDC ২০২৯ তারিখ ভুল আছে—নিচের যাচাইকৃত কার্ড দেখে ঠিক রাখুন।",
            en: "Check the 2024–2026 Living Law section below before trusting pre-2025 market guidebooks.",
          },
        ]}
      />

      {/* Forensic 50th-BCS Mark Redistribution Gap Audit */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#D97706]" />
            <span className="text-xs font-mono font-extrabold text-[#111111]">
              50TH BCS MARK REDISTRIBUTION • FORENSIC GAP PATCHES
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#52525B]">
            50th shifted +15 marks to Int&apos;l (25), Math (20) &amp; Ethics (15)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {gapTracks.map((t) => (
            <div
              key={t.slug}
              className={`p-3 border-2 text-xs space-y-1.5 ${
                t.gapAuditVerdict === "severe_deficit"
                  ? "bg-[#FEF2F2] border-[#DC2626]"
                  : "bg-[#FFFBEB] border-[#D97706]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#111111] font-bangla">
                  {t.nameBn}
                </span>
                <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 bg-[#111111] text-white">
                  {t.preliMarks50th}m / {t.liveLectureCount} cls
                </span>
              </div>
              <p className="font-bangla text-[#111111] leading-snug">
                {t.gapAuditNoteBn}
              </p>
              <p className="text-[11px] text-[#52525B]">{t.gapAuditNoteEn}</p>
              {t.synergyRoute && (
                <Link
                  href={t.synergyRoute}
                  className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#15803D] underline pt-1"
                >
                  <span>{t.synergyLabelEn}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Subject Track Summary Filter Pills */}
      <section className="card-crisp bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold">
            <Layers className="w-4 h-4 text-[#16A34A]" />
            <span>
              ALL 155 CLASSES ({statsCountLabel(data)})
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            {(
              [
                { id: "all", label: "All Lights" },
                { id: "red", label: `🔴 Red (${data.stats.redTopicsCount})` },
                {
                  id: "yellow",
                  label: `🟡 Yellow (${data.stats.yellowTopicsCount})`,
                },
                {
                  id: "green",
                  label: `🟢 Green (${data.stats.greenTopicsCount})`,
                },
                { id: "unstarted", label: "⚪ Unstarted" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTrafficFilter(f.id)}
                className={`px-2.5 py-1 border cursor-pointer ${
                  trafficFilter === f.id
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-[#FBFBF8] text-[#111111] border-[#D4D4CE]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTrack("all")}
            className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
              selectedTrack === "all"
                ? "bg-[#111111] text-[#4ADE80] border-[#111111]"
                : "bg-white text-[#111111] border-[#111111]"
            }`}
          >
            All 12 Tracks (155)
          </button>
          {UTTORON_SUBJECT_TRACKS.map((t) => {
            const sc = data.stats.subjectCounts[t.slug];
            return (
              <button
                key={t.slug}
                type="button"
                onClick={() => setSelectedTrack(t.slug)}
                className={`px-2.5 py-1.5 text-xs font-bold border-2 cursor-pointer font-bangla ${
                  selectedTrack === t.slug
                    ? "bg-[#16A34A] text-white border-[#111111]"
                    : "bg-[#FBFBF8] text-[#111111] border-[#D4D4CE] hover:border-[#111111]"
                }`}
              >
                {t.codePrefix} ({sc?.lecturesCompleted ?? 0}/
                {sc?.lecturesTotal ?? t.liveLectureCount})
              </button>
            );
          })}
        </div>

        {/* Lecture List */}
        <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1 pt-2">
          {filteredLectures.map((l) => {
            const prog = data.lectureProgressMap[l.code];
            const tl = prog?.trafficLight ?? "unstarted";
            const stepsDone = prog
              ? [
                  prog.step1VideoWatched,
                  prog.step2ResearchDone,
                  prog.step3BookPracticeDone,
                  prog.step4NotesAndHwDone,
                  prog.step5UttoronExamDone,
                  prog.step6ConfusionKhataDone,
                  prog.step7FsrsApproved,
                ].filter(Boolean).length
              : 0;
            const isFeynmanOpen = expandedFeynmanCode === l.code;

            return (
              <div
                key={l.code}
                className={`p-3.5 border-2 space-y-2 ${
                  tl === "red"
                    ? "bg-[#FEF2F2] border-[#DC2626]"
                    : tl === "yellow"
                    ? "bg-[#FFFBEB] border-[#D97706]"
                    : tl === "green"
                    ? "bg-[#ECFDF3] border-[#16A34A]"
                    : "bg-[#FBFBF8] border-[#111111]"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-bold">
                        {l.code}
                      </span>
                      <span className="px-1.5 py-0.5 bg-white border border-[#111111]">
                        {l.kind === "written_intensive"
                          ? "RECORDED WRITTEN"
                          : "COMBINED CLASS"}
                      </span>
                      <span className="font-bold text-[#111111]">
                        {stepsDone}/7 steps
                      </span>
                      {prog?.completedLogDate && (
                        <span className="text-[#15803D] font-bold inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" />
                          Done {prog.completedLogDate}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm text-[#111111] font-bangla">
                      {l.titleBn} —{" "}
                      <span className="text-xs font-normal text-[#52525B]">
                        {l.titleEn}
                      </span>
                    </h4>
                    <p className="text-xs text-[#27272A] font-bangla">
                      {l.topicsBn}
                    </p>
                    {l.homeworkTrackBn && (
                      <p className="text-[11px] font-bold text-[#92400E] font-bangla">
                        {l.homeworkTrackBn}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(["red", "yellow", "green"] as const).map((color) => (
                      <button
                        key={color}
                        type="button"
                        disabled={savingCode === l.code}
                        onClick={() =>
                          void saveLecturePatch(l.code, { trafficLight: color })
                        }
                        className={`px-2 py-1 text-[11px] font-bold border cursor-pointer ${
                          tl === color
                            ? "border-[#111111] bg-white shadow-[1px_1px_0px_#111111]"
                            : "border-[#D4D4CE] bg-white/70 opacity-75"
                        }`}
                      >
                        {color === "red"
                          ? "🔴 Red"
                          : color === "yellow"
                          ? "🟡 Yellow"
                          : "🟢 Green"}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={savingCode === l.code}
                      onClick={() =>
                        void saveLecturePatch(l.code, {
                          foundationVideosUsed:
                            (prog?.foundationVideosUsed ?? 0) + 1,
                        })
                      }
                      className="btn-outline-ink px-2.5 py-1 text-[11px] bg-white"
                      title="Log completed Foundation class for this lecture"
                    >
                      {savingCode === l.code ? (
                        <AlMuflihSpinner size="xs" />
                      ) : (
                        <PlayCircle className="w-3 h-3 text-[#16A34A]" />
                      )}
                      <span>
                        +1 Foundation ({prog?.foundationVideosUsed ?? 0})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setExpandedFeynmanCode(isFeynmanOpen ? null : l.code);
                        setFeynmanDraft(prog?.feynmanOutlineMd ?? "");
                      }}
                      className="btn-outline-ink px-2.5 py-1 text-[11px]"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Feynman</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPatchDailyLog({ activeLectureCode: l.code });
                        onJumpToCockpit();
                      }}
                      className="btn-primary px-2.5 py-1 text-[11px]"
                    >
                      Study in Cockpit →
                    </button>
                  </div>
                </div>

                {isFeynmanOpen && (
                  <div className="pt-3 border-t border-[#111111]/20 space-y-2.5">
                    <div className="p-3 bg-white border border-[#16A34A] text-xs font-bangla space-y-1">
                      <div className="font-mono text-[10px] font-extrabold text-[#15803D]">
                        WHAT IS FEYNMAN TECHNIQUE? • ফাইনম্যান পদ্ধতি কী?
                      </div>
                      <p className="text-[#111111] leading-snug">
                        <strong>সহজ কথায়:</strong> বই/ডাইজেস্ট বন্ধ করে কোনো টপিক{" "}
                        <strong>নিজে না দেখে সহজ বাংলায় খাতায় বা এই বক্সে</strong> এমনভাবে ব্যাখ্যা করা যেন একজন নতুন ছাত্রও বুঝে যায়! যেখানে আটকে যাবেন, ঠিক সেটাই আপনার আসল গ্যাপ—তা পড়ে ঠিক করে ২–৩টি কার্ড তৈরি করলেই পড়া কখনো ভুলবেন না।
                      </p>
                      <p className="text-[11px] text-[#52525B]">
                        <strong>4 Steps:</strong> (1) Close book/Digest → (2) Explain from memory in plain words → (3) Spot gaps vs book → (4) Simplify &amp; audit with Gemini 4 Neon Pro for 2–3 atomic FSRS cards.
                      </p>
                    </div>

                    <label className="block text-[10px] font-mono font-bold uppercase text-[#52525B]">
                      Closed-Book Feynman Explanation / Outline (লিখুন বই না দেখে)
                    </label>
                    <textarea
                      rows={3}
                      value={feynmanDraft}
                      onChange={(e) => setFeynmanDraft(e.target.value)}
                      placeholder="বই/ডাইজেস্ট না দেখে নিজের ভাষায় মূল বিষয়, কারণ ও প্রভাব লিখুন (অথবা Written-এর Thesis → ৩ পয়েন্ট → সমাধান)..."
                      className="input-minimal text-xs font-bangla bg-white"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={savingCode === l.code}
                        onClick={() =>
                          void saveLecturePatch(l.code, {
                            feynmanOutlineMd: feynmanDraft,
                          })
                        }
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        {savingCode === l.code ? (
                          <AlMuflihSpinner size="xs" />
                        ) : (
                          "Save Outline"
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const prompt = buildNeonProFeynmanPrompt({
                            lectureCode: l.code,
                            lectureTitleBn: l.titleBn,
                            topicsBn: l.topicsBn,
                            outlineDraft: feynmanDraft,
                          });
                          try {
                            await navigator.clipboard.writeText(prompt);
                            setCopiedFeynmanCode(l.code);
                            setTimeout(() => setCopiedFeynmanCode(null), 1800);
                          } catch {
                            // ignore clipboard error
                          }
                        }}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        {copiedFeynmanCode === l.code ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedFeynmanCode === l.code
                            ? "Copied! Paste in Neon Pro"
                            : "Copy Prompt for Neon Pro Audit"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2024-2026 Verified Living-Law & Fact Registry */}
      <section className="card-crisp bg-white p-5 space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[#E4E4DF]">
          <Sparkles className="w-4 h-4 text-[#16A34A]" />
          <span className="text-xs font-mono font-extrabold text-[#111111]">
            VERIFIED 2024–2026 LIVING LAW &amp; FACT REGISTRY (GUARD AGAINST OLD GUIDEBOOKS)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {UTTORON_LIVING_FACTS_2026.map((item) => (
            <div
              key={item.id}
              className="p-3.5 border-2 border-[#111111] bg-[#FBFBF8] space-y-1.5 text-xs"
            >
              <span className="font-mono text-[10px] font-extrabold text-[#15803D]">
                {item.domain}
              </span>
              <h4 className="font-bold text-[#111111] font-bangla">
                {item.titleBn}
              </h4>
              <p className="font-bangla text-[#27272A] leading-snug">
                {item.factBn}
              </p>
              <p className="text-[11px] text-[#52525B]">{item.factEn}</p>
              <p className="text-[11px] font-bold text-[#B91C1C] bg-[#FEF2F2] px-2 py-1 border border-[#DC2626]">
                Trap: {item.warningTrap}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function statsCountLabel(data: UttoronWorkspacePayload): string {
  return `${data.stats.lecturesCompletedCount}/${data.stats.lecturesTotalCount} completed`;
}
