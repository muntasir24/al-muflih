"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  GraduationCap,
  ListPlus,
  Sparkles,
  Target,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import type {
  DailyStudyTaskDTO,
  SyllabusNodeDTO,
} from "@/lib/syllabus/types";
import {
  ALL_UTTORON_PARTS,
  getActiveAndUpcomingUttoronItems,
  matchLectureToSyllabusNodes,
} from "@/lib/uttoron/part1-blueprint";
import type {
  CognitiveTriageType,
  UttoronExamBlueprint,
  UttoronItemProgressDTO,
  UttoronLectureBlueprint,
} from "@/lib/uttoron/types";

interface UttoronCourseTrackerProps {
  todayLogical: string;
  nodes: SyllabusNodeDTO[];
  tasks: DailyStudyTaskDTO[];
  uttoronProgress: Record<string, UttoronItemProgressDTO>;
  onToggleStage: (
    itemKey: string,
    patch: Partial<{
      digestPreRead: boolean;
      classAttended: boolean;
      dailyExamDone: boolean;
      fsrsEncoded: boolean;
      examScore: number | null;
      notes: string | null;
    }>
  ) => Promise<void>;
  onJumpToDigestNode: (rootId: string, nodeId: string) => void;
  onPushDailyTodos: (
    items: Array<{
      taskDate: string;
      rootNodeId: string | null;
      branchNodeId: string | null;
      title: string;
    }>
  ) => Promise<number>;
}

function getTriageBadge(triage: CognitiveTriageType): {
  label: string;
  className: string;
} {
  if (triage === "high_srs") {
    return {
      label: "HIGH-SRS",
      className: "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]",
    };
  }
  if (triage === "hybrid") {
    return {
      label: "HYBRID + SRS",
      className: "border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A]",
    };
  }
  return {
    label: "PROCEDURAL DRILL",
    className: "border-[#D97706] bg-[#FEF3C7] text-[#92400E]",
  };
}

export function UttoronCourseTracker({
  todayLogical,
  nodes,
  tasks,
  uttoronProgress,
  onToggleStage,
  onJumpToDigestNode,
  onPushDailyTodos,
}: UttoronCourseTrackerProps) {
  const part = ALL_UTTORON_PARTS[0];
  const milestone = useMemo(
    () => getActiveAndUpcomingUttoronItems(todayLogical),
    [todayLogical]
  );

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [pushingTodos, setPushingTodos] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});

  const rootIdBySubject = useMemo(() => {
    const map = new Map<string, string>();
    for (const n of nodes) {
      if (n.depth === 0) map.set(n.subjectCode, n.id);
    }
    return map;
  }, [nodes]);

  const matchedNodesByLecture = useMemo(() => {
    const map = new Map<string, SyllabusNodeDTO[]>();
    for (const lec of part.lectures) {
      map.set(lec.itemKey, matchLectureToSyllabusNodes(lec, nodes));
    }
    return map;
  }, [part.lectures, nodes]);

  const stats = useMemo(() => {
    let classesDone = 0;
    let preReadDone = 0;
    let dailyExamsDone = 0;
    let fsrsDone = 0;
    let liveExamsDone = 0;
    let scoreSum = 0;
    let scoreMaxSum = 0;

    for (const lec of part.lectures) {
      const p = uttoronProgress[lec.itemKey];
      if (p?.classAttended) classesDone += 1;
      if (p?.digestPreRead) preReadDone += 1;
      if (p?.dailyExamDone) dailyExamsDone += 1;
      if (p?.fsrsEncoded) fsrsDone += 1;
      if (typeof p?.examScore === "number") {
        scoreSum += p.examScore;
        scoreMaxSum += 20;
      }
    }

    for (const ex of part.exams) {
      const p = uttoronProgress[ex.itemKey];
      if (p?.dailyExamDone) liveExamsDone += 1;
      if (typeof p?.examScore === "number") {
        scoreSum += p.examScore;
        scoreMaxSum += ex.totalMcqs;
      }
    }

    const avgPct =
      scoreMaxSum > 0 ? Math.round((scoreSum / scoreMaxSum) * 100) : null;

    return {
      classesDone,
      preReadDone,
      dailyExamsDone,
      fsrsDone,
      liveExamsDone,
      avgPct,
    };
  }, [part, uttoronProgress]);

  const weeks = useMemo(() => {
    const grouped = new Map<
      number,
      {
        weekNumber: number;
        lectures: UttoronLectureBlueprint[];
        exams: UttoronExamBlueprint[];
      }
    >();
    for (const lec of part.lectures) {
      const g = grouped.get(lec.weekNumber) ?? {
        weekNumber: lec.weekNumber,
        lectures: [],
        exams: [],
      };
      g.lectures.push(lec);
      grouped.set(lec.weekNumber, g);
    }
    for (const ex of part.exams) {
      const g = grouped.get(ex.weekNumber) ?? {
        weekNumber: ex.weekNumber,
        lectures: [],
        exams: [],
      };
      g.exams.push(ex);
      grouped.set(ex.weekNumber, g);
    }
    return Array.from(grouped.values()).sort(
      (a, b) => a.weekNumber - b.weekNumber
    );
  }, [part]);

  const handlePushTodayTodos = async () => {
    if (pushingTodos) return;
    setPushingTodos(true);
    setPushMessage(null);
    try {
      const existingTodayTitles = new Set(
        tasks
          .filter((t) => t.taskDate === todayLogical)
          .map((t) => t.title.trim().toLowerCase())
      );

      const candidates: Array<{
        taskDate: string;
        rootNodeId: string | null;
        branchNodeId: string | null;
        title: string;
      }> = [];

      const gkRoot = rootIdBySubject.get("gk") ?? null;
      const engRoot = rootIdBySubject.get("english") ?? null;
      candidates.push({
        taskDate: todayLogical,
        rootNodeId: gkRoot,
        branchNodeId: null,
        title: "FSRS-6 Zero-Inbox Review (@ 85% DR)",
      });
      candidates.push({
        taskDate: todayLogical,
        rootNodeId: engRoot,
        branchNodeId: null,
        title: "Vocab FSRS Zero-Inbox + Anti-Interference Drip (/vocab)",
      });

      if (milestone.dailyExamLecture) {
        const dLec = milestone.dailyExamLecture;
        const dRoot = rootIdBySubject.get(dLec.subjectCode) ?? null;
        const dNode = matchedNodesByLecture.get(dLec.itemKey)?.[0]?.id ?? null;
        candidates.push({
          taskDate: todayLogical,
          rootNodeId: dRoot,
          branchNodeId: dNode,
          title: `Uttoron Daily 20-MCQ Exam: ${dLec.code} (${dLec.subjectLabel}) [-0.50 neg]`,
        });
      }

      if (milestone.exam && milestone.kind === "exam_today") {
        candidates.push({
          taskDate: todayLogical,
          rootNodeId: gkRoot,
          branchNodeId: null,
          title: `Uttoron ${milestone.exam.title} (${milestone.exam.totalMcqs} MCQs, ${milestone.exam.durationMinutes}m, -0.50 neg)`,
        });
      }

      if (milestone.lecture) {
        const lec = milestone.lecture;
        const lRoot = rootIdBySubject.get(lec.subjectCode) ?? null;
        const lNode = matchedNodesByLecture.get(lec.itemKey)?.[0]?.id ?? null;
        candidates.push({
          taskDate: todayLogical,
          rootNodeId: lRoot,
          branchNodeId: lNode,
          title: `Digest Pre-Read (${lec.code}): ${lec.subjectLabel} [pp. ${lec.digestPages.join(", ")}]`,
        });
        if (lec.date === todayLogical) {
          candidates.push({
            taskDate: todayLogical,
            rootNodeId: lRoot,
            branchNodeId: lNode,
            title: `Attend Uttoron Live Class @ 7:00 PM: ${lec.code} (${lec.subjectLabel})`,
          });
        }
        candidates.push({
          taskDate: todayLogical,
          rootNodeId: lRoot,
          branchNodeId: lNode,
          title: `Written Bridge (${lec.code}): ${lec.writtenBridge}`,
        });
      }

      const fresh = candidates.filter(
        (c) => !existingTodayTitles.has(c.title.trim().toLowerCase())
      );

      if (fresh.length === 0) {
        setPushMessage("Today's Uttoron + FSRS tasks are already in your Daily Todos.");
        return;
      }

      const added = await onPushDailyTodos(fresh);
      setPushMessage(`Added ${added} Uttoron + FSRS task(s) to Today's Study Planner.`);
    } finally {
      setPushingTodos(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Milestone & Course Progress Card */}
      <section className="card-featured bg-white p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                UTTORON 53RD BCS PIONEER • PART-01
              </span>
              <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold text-[#111111]">
                30.12.26 – 11.02.27 • -0.50 NEGATIVE MARK
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111111] font-bangla">
              {milestone.headline}
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] font-bangla">
              {milestone.subheadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={pushingTodos}
              onClick={() => void handlePushTodayTodos()}
              className="btn-primary px-3.5 py-2 text-xs"
            >
              {pushingTodos ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <ListPlus className="w-3.5 h-3.5" />
              )}
              <span>Push Today&apos;s Uttoron Plan to Daily Todos</span>
            </button>

            <Link
              href="/exams"
              className="btn-secondary px-3 py-2 text-xs font-mono"
            >
              <Target className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Open OMR &amp; FSRS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {pushMessage && (
          <div className="mt-3 border border-[#16A34A] bg-[#ECFDF3] px-3 py-2 text-xs font-bold text-[#15803D]">
            {pushMessage}
          </div>
        )}

        {/* 5 Live Part-01 Metrics */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="font-mono text-[10px] text-[#52525B] uppercase">
              Digest Pre-Read
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-[#111111]">
              {stats.preReadDone}/{part.lectures.length}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="font-mono text-[10px] text-[#52525B] uppercase">
              7 PM Classes
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-[#111111]">
              {stats.classesDone}/{part.lectures.length}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="font-mono text-[10px] text-[#52525B] uppercase">
              Daily 20-MCQs
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-[#111111]">
              {stats.dailyExamsDone}/{part.lectures.length}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="font-mono text-[10px] text-[#52525B] uppercase">
              FSRS Encoded
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-[#16A34A]">
              {stats.fsrsDone}/{part.lectures.length}
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5 col-span-2 sm:col-span-1">
            <div className="font-mono text-[10px] text-[#52525B] uppercase">
              Live Exams / Avg
            </div>
            <div className="mt-0.5 font-mono text-base font-extrabold text-[#111111]">
              {stats.liveExamsDone}/{part.exams.length}
              {stats.avgPct !== null ? (
                <span className="ml-1.5 text-xs text-[#16A34A]">
                  ({stats.avgPct}%)
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Week-by-Week Part-01 Schedule */}
      <div className="space-y-4">
        {weeks.map((week) => (
          <section
            key={week.weekNumber}
            className="card-crisp bg-white overflow-hidden"
          >
            <div className="bg-[#111111] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold">
                <CalendarDays className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>WEEK 0{week.weekNumber}</span>
                <span className="text-[#A1A1AA]">•</span>
                <span className="text-[#E4E4E7]">
                  {week.lectures.length} Lecture{week.lectures.length > 1 ? "s" : ""} +{" "}
                  {week.exams.length} Live Exam{week.exams.length > 1 ? "s" : ""}
                </span>
              </div>
              <span className="font-mono text-[10px] text-[#FACC15]">
                Sun / Tue / Wed @ 7:00 PM · Thu Weekly Exam
              </span>
            </div>

            <div className="divide-y divide-[#E4E4DF]">
              {week.lectures.map((lec) => {
                const prog = uttoronProgress[lec.itemKey];
                const triage = getTriageBadge(lec.cognitiveTriage);
                const matchedNodes = matchedNodesByLecture.get(lec.itemKey) ?? [];
                const rootId = rootIdBySubject.get(lec.subjectCode) ?? "";
                const isToday = lec.date === todayLogical;
                const isBusy = busyKey === lec.itemKey;
                const draftScore =
                  scoreDrafts[lec.itemKey] ??
                  (typeof prog?.examScore === "number"
                    ? String(prog.examScore)
                    : "");

                const handleCheck = async (
                  field:
                    | "digestPreRead"
                    | "classAttended"
                    | "dailyExamDone"
                    | "fsrsEncoded",
                  nextVal: boolean
                ) => {
                  setBusyKey(lec.itemKey);
                  try {
                    await onToggleStage(lec.itemKey, { [field]: nextVal });
                  } finally {
                    setBusyKey(null);
                  }
                };

                const handleSaveScore = async () => {
                  const trimmed = draftScore.trim();
                  const parsed = trimmed === "" ? null : Number(trimmed);
                  if (parsed !== null && !Number.isFinite(parsed)) return;
                  setBusyKey(lec.itemKey);
                  try {
                    await onToggleStage(lec.itemKey, {
                      examScore: parsed,
                      dailyExamDone: parsed !== null ? true : prog?.dailyExamDone ?? false,
                    });
                  } finally {
                    setBusyKey(null);
                  }
                };

                return (
                  <div
                    key={lec.itemKey}
                    className={`p-4 transition-colors ${
                      isToday ? "bg-[#ECFDF3]/70" : "bg-white"
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                      {/* Left: Date, Code, Syllabus & Digest Links */}
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#111111] bg-[#F4F4F0] border border-[#111111] px-2 py-0.5">
                            {lec.date} ({lec.weekdayBn})
                          </span>
                          <span className="font-mono text-xs font-extrabold bg-[#111111] text-white px-2 py-0.5">
                            {lec.code}
                          </span>
                          <span className="text-sm font-extrabold text-[#111111] font-bangla">
                            {lec.subjectLabel}
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 font-mono text-[10px] font-bold ${triage.className}`}
                          >
                            {triage.label}
                          </span>
                          {isToday && (
                            <span className="badge-emerald text-[10px] px-2 py-0.5">
                              TODAY 7 PM
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-[#111111] font-bangla leading-relaxed">
                          {lec.syllabusText}
                        </p>

                        {lec.memorizingPart && (
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs text-[#15803D] font-semibold font-bangla">
                              মুখস্থ অংশ: {lec.memorizingPart}
                            </p>
                            <Link
                              href="/vocab"
                              className="border border-[#16A34A] bg-[#ECFDF3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#14532D] hover:bg-[#DCFCE7]"
                            >
                              Open /vocab FSRS →
                            </Link>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#52525B]">
                            <BookOpen className="w-3 h-3 text-[#16A34A]" />
                            বিসিএস প্রিলি ডাইজেস্ট:
                          </span>
                          {matchedNodes.length > 0 ? (
                            matchedNodes.slice(0, 5).map((mn) => (
                              <button
                                key={mn.id}
                                type="button"
                                onClick={() => onJumpToDigestNode(rootId, mn.id)}
                                className="inline-flex items-center gap-1 border border-[#111111] bg-[#FBFBF8] hover:bg-[#111111] hover:text-white px-2 py-0.5 font-mono text-[10px] font-bold transition-colors cursor-pointer"
                                title={`Open "${mn.title}" in Digest Syllabus Tree`}
                              >
                                <span className="font-bangla truncate max-w-[170px]">
                                  {mn.title}
                                </span>
                                {mn.bookPage && (
                                  <span className="text-[#16A34A]">
                                    (p.{mn.bookPage})
                                  </span>
                                )}
                              </button>
                            ))
                          ) : (
                            <span className="border border-[#D4D4CE] bg-[#FBFBF8] px-2 py-0.5 font-mono text-[10px] font-bold text-[#111111]">
                              pp. {lec.digestPages.join(", ")}
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-[#52525B] font-bangla">
                          <strong className="text-[#111111]">Written Bridge:</strong>{" "}
                          {lec.writtenBridge}
                        </p>
                      </div>

                      {/* Right: 4-Stage Scientific Pipeline + Daily 20-MCQ Score */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2 shrink-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              {
                                key: "digestPreRead",
                                label: "1. Pre-Read",
                                val: Boolean(prog?.digestPreRead),
                              },
                              {
                                key: "classAttended",
                                label: "2. 7PM Class",
                                val: Boolean(prog?.classAttended),
                              },
                              {
                                key: "dailyExamDone",
                                label: "3. 20-MCQ",
                                val: Boolean(prog?.dailyExamDone),
                              },
                              {
                                key: "fsrsEncoded",
                                label: "4. FSRS",
                                val: Boolean(prog?.fsrsEncoded),
                              },
                            ] as const
                          ).map((step) => (
                            <button
                              key={step.key}
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCheck(step.key, !step.val)}
                              className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                                step.val
                                  ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                                  : "border-[#111111] bg-white text-[#111111] hover:bg-[#F4F4F0]"
                              }`}
                            >
                              {step.val ? (
                                <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />
                              ) : (
                                <Circle className="w-3 h-3 text-[#71717A]" />
                              )}
                              <span>{step.label}</span>
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1.5 font-mono text-[11px]">
                          <span className="text-[#52525B] text-[10px]">
                            Daily Score:
                          </span>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="20"
                            value={draftScore}
                            onChange={(e) =>
                              setScoreDrafts((prev) => ({
                                ...prev,
                                [lec.itemKey]: e.target.value,
                              }))
                            }
                            placeholder="—"
                            className="w-14 border border-[#111111] bg-white px-1.5 py-0.5 text-center font-mono text-xs font-bold"
                          />
                          <span className="text-[#52525B]">/20</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleSaveScore()}
                            className="border border-[#111111] bg-[#111111] text-white px-2 py-0.5 text-[10px] font-bold cursor-pointer hover:bg-[#16A34A]"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Weekly / Monthly Live Exams */}
              {week.exams.map((ex) => {
                const prog = uttoronProgress[ex.itemKey];
                const isBusy = busyKey === ex.itemKey;
                const isDone = Boolean(prog?.dailyExamDone);
                const draftScore =
                  scoreDrafts[ex.itemKey] ??
                  (typeof prog?.examScore === "number"
                    ? String(prog.examScore)
                    : "");
                const projected200 =
                  typeof prog?.examScore === "number"
                    ? Math.round((prog.examScore / ex.totalMcqs) * 200)
                    : null;

                return (
                  <div
                    key={ex.itemKey}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                      ex.kind === "monthly" ? "bg-[#FEF9C3]/70" : "bg-[#FBFBF8]"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold border border-[#111111] bg-white px-2 py-0.5">
                          {ex.date} ({ex.weekdayBn})
                        </span>
                        <span
                          className={`font-mono text-[10px] font-extrabold px-2 py-0.5 border border-[#111111] ${
                            ex.kind === "monthly"
                              ? "bg-[#FACC15] text-[#111111]"
                              : "bg-[#16A34A] text-white"
                          }`}
                        >
                          {ex.kind === "monthly" ? "MONTHLY EXAM" : "WEEKLY EXAM"}
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-[#111111]">
                          {ex.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#52525B]">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {ex.totalMcqs} MCQs
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ex.durationMinutes} mins
                        </span>
                        <span className="text-[#B91C1C] font-bold">
                          -{ex.negativeMark.toFixed(2)} negative/wrong
                        </span>
                        {projected200 !== null && (
                          <span className="text-[#15803D] font-bold">
                            ≈ {projected200}/200 BCS scale
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyKey(ex.itemKey);
                          try {
                            await onToggleStage(ex.itemKey, {
                              dailyExamDone: !isDone,
                            });
                          } finally {
                            setBusyKey(null);
                          }
                        }}
                        className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer ${
                          isDone
                            ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                            : "border-[#111111] bg-white text-[#111111]"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                        ) : (
                          <Circle className="w-3.5 h-3.5" />
                        )}
                        <span>{isDone ? "Completed" : "Mark Taken"}</span>
                      </button>

                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={ex.totalMcqs}
                          value={draftScore}
                          onChange={(e) =>
                            setScoreDrafts((prev) => ({
                              ...prev,
                              [ex.itemKey]: e.target.value,
                            }))
                          }
                          placeholder="Score"
                          className="w-16 border border-[#111111] bg-white px-2 py-1 text-center font-mono text-xs font-bold"
                        />
                        <span className="text-[#52525B]">/{ex.totalMcqs}</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            const trimmed = draftScore.trim();
                            const parsed = trimmed === "" ? null : Number(trimmed);
                            if (parsed !== null && !Number.isFinite(parsed)) return;
                            setBusyKey(ex.itemKey);
                            try {
                              await onToggleStage(ex.itemKey, {
                                examScore: parsed,
                                dailyExamDone: parsed !== null ? true : isDone,
                              });
                            } finally {
                              setBusyKey(null);
                            }
                          }}
                          className="border border-[#111111] bg-[#111111] text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer hover:bg-[#16A34A]"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function TopicStrategyReference() {
  return (
    <div className="space-y-6">
      {/* 4-Phase Roadmap */}
      <section className="card-crisp bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <GraduationCap className="w-5 h-5 text-[#16A34A]" />
          <h2 className="text-lg font-extrabold text-[#111111]">
            4-Phase Roadmap to Crack 53rd BCS (2026 → 2028 General Cadre)
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-4 text-xs">
          {[
            {
              phase: "PHASE 0 • PRE-LAUNCH",
              dates: "20.12.26 – 29.12.26",
              dr: "DR 85% · 10–15/day",
              body: "Rebuild Digest tree, pre-read BL-01 (pp. 104–115 চর্যাপদ ও শ্রীকৃষ্ণকীর্তন), test -0.50 OMR.",
            },
            {
              phase: "PHASE 1 • UTTORON 1-YR",
              dates: "30.12.26 – Dec 2027",
              dr: "DR 85% · 15–25/day",
              body: "Finish Part-01..08 + 100% BCS Preli Digest + 3,500–5,500 FSRS cards + Weekly Written Bridge.",
            },
            {
              phase: "PHASE 2 • PRE-PRELI SPRINT",
              dates: "Early 2028 (Last 90d)",
              dr: "DR 90% · 0 new last 14d",
              body: "20+ full 200-mark OMR simulations targeting 136.5+ net (-0.50 neg) + full Error-Log sweep.",
            },
            {
              phase: "PHASE 3 • WRITTEN & VIVA",
              dates: "Mid–Late 2028",
              dr: "DR 80% · 4-Step Pivot",
              body: "900 Written + 100 Viva = 1,000 Merit: Suspend Preli trivia, keep cross-stage anchors @ 80% DR, build 1,200 Written Anchors, 75–80% timed handwriting.",
            },
          ].map((p) => (
            <div key={p.phase} className="border-1.5 border-[#111111] bg-[#FBFBF8] p-3.5">
              <div className="font-mono text-[10px] font-bold text-[#16A34A]">
                {p.phase}
              </div>
              <div className="mt-1 font-bold text-[#111111]">{p.dates}</div>
              <div className="mt-1 inline-block border border-[#111111] bg-[#FACC15] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                {p.dr}
              </div>
              <p className="mt-2 text-[#52525B] leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Flexible Topic-Completion Workflow */}
      <section className="card-crisp bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-[#16A34A]" />
          <h2 className="text-lg font-extrabold text-[#111111]">
            Flexible Topic-Completion Workflow (Topic Matters Only — Zero Hour Quotas)
          </h2>
        </div>
        <p className="text-xs text-[#52525B] mb-4">
          Finish each day&apos;s deliverables in whatever order or duration works for you (3h, 6h, or 8h) — only completing the topic matters.
        </p>

        <div className="grid gap-4 md:grid-cols-2 text-xs">
          <div className="border border-[#111111] p-4 bg-[#FBFBF8] space-y-2">
            <div className="font-mono text-xs font-extrabold text-[#111111]">
              SUN / TUE / WED — CLASS DAYS (7:00 PM LIVE)
            </div>
            <ul className="space-y-1.5 text-[#3F3F46]">
              <li><strong>FSRS + Memorizing:</strong> Clear FSRS Zero-Inbox + Memorizing Part</li>
              <li><strong>Daily Exam:</strong> Uttoron Daily 20-MCQ Practice Exam (-0.50)</li>
              <li><strong>Digest Pre-Read:</strong> Read tonight&apos;s class pages before 7:00 PM</li>
              <li><strong>Procedural Drill:</strong> Solve 15–20 Math / English Grammar problems on paper</li>
              <li><strong>Live Class:</strong> Attend 7:00 PM Uttoron class &amp; tick complete</li>
            </ul>
          </div>

          <div className="border border-[#111111] p-4 bg-[#FBFBF8] space-y-2">
            <div className="font-mono text-xs font-extrabold text-[#111111]">
              MON / SAT — TOPIC MASTERY + WRITTEN BRIDGE
            </div>
            <ul className="space-y-1.5 text-[#3F3F46]">
              <li><strong>FSRS + OMR:</strong> Clear FSRS Zero-Inbox + Daily 20-MCQ / Cumulative OMR</li>
              <li><strong>Digest → FSRS:</strong> Scan finished Digest pages &amp; enroll 15–25 Must-Knows</li>
              <li><strong>Written Bridge (900 Marks):</strong> Bangla↔English Translation (Mon) / 5 Written Math + 1 GK Outline (Sat)</li>
              <li><strong>Next Pre-Read:</strong> Read next class Digest pages</li>
            </ul>
          </div>

          <div className="border border-[#111111] p-4 bg-[#FBFBF8] space-y-2">
            <div className="font-mono text-xs font-extrabold text-[#111111]">
              THURSDAY — WEEKLY EXAM &amp; POST-MORTEM
            </div>
            <ul className="space-y-1.5 text-[#3F3F46]">
              <li><strong>FSRS + Daily Exam:</strong> Clear FSRS Queue + Wed&apos;s Daily 20-MCQ Exam</li>
              <li><strong>Weekly Exam:</strong> Sweep week&apos;s 3 topics + Weekly Live Exam (50 MCQs, 25m, -0.50)</li>
              <li><strong>Error Post-Mortem:</strong> Tag 4 error causes + generate Parallel Universe clusters</li>
              <li><strong>Weak-Topic Repair:</strong> Re-read lowest-scoring Digest pages</li>
            </ul>
          </div>

          <div className="border border-[#111111] p-4 bg-[#FBFBF8] space-y-2">
            <div className="font-mono text-xs font-extrabold text-[#111111]">
              FRIDAY — CONSOLIDATION &amp; LEECH SURGERY
            </div>
            <ul className="space-y-1.5 text-[#3F3F46]">
              <li><strong>FSRS Zero-Inbox:</strong> Clear due FSRS queue before new intake</li>
              <li><strong>Leech Surgery:</strong> Rewrite 4+ lapse Leeches in Mistake Vault</li>
              <li><strong>Current Affairs + Drill:</strong> 5-bullet Weekly Current Affairs + quarterly tag purge + 25-MCQ drill</li>
              <li><strong>Sunday Pre-Read:</strong> Read Sunday&apos;s Digest pages</li>
            </ul>
          </div>
        </div>
      </section>

      {/* -0.50 EV Math */}
      <section className="card-crisp bg-white p-5 sm:p-6">
        <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#111111] mb-3">
          -0.50 Negative Marking Expected-Value Rule (Target: 136.5+ Net / 200)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
          <div className="border border-[#16A34A] bg-[#DCFCE7] p-3">
            <div className="font-bold text-[#14532D]">100% Certain</div>
            <div className="text-base font-extrabold mt-0.5">EV = +1.00</div>
            <div className="text-[10px] mt-1">Attempt Pass 1</div>
          </div>
          <div className="border border-[#16A34A] bg-[#ECFDF3] p-3">
            <div className="font-bold text-[#15803D]">50/50 (2 Left)</div>
            <div className="text-base font-extrabold mt-0.5">EV = +0.25</div>
            <div className="text-[10px] mt-1">Attempt Pass 2</div>
          </div>
          <div className="border border-[#D97706] bg-[#FEF3C7] p-3">
            <div className="font-bold text-[#92400E]">1-of-3 (3 Left)</div>
            <div className="text-base font-extrabold mt-0.5">EV = 0.00</div>
            <div className="text-[10px] mt-1">Skip (pure variance)</div>
          </div>
          <div className="border border-[#DC2626] bg-[#FEE2E2] p-3">
            <div className="font-bold text-[#991B1B]">Blind Guess (4)</div>
            <div className="text-base font-extrabold mt-0.5">EV = -0.125</div>
            <div className="text-[10px] mt-1">Never Guess</div>
          </div>
        </div>
      </section>

      {/* Multi-Exam Deck Leverage & Wozniak Atomic Card Rules */}
      <section className="card-crisp bg-white p-5 sm:p-6 space-y-4">
        <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#111111]">
          Multi-Exam Deck Leverage &amp; Wozniak Atomic Card Standards
        </h3>
        <div className="grid gap-3 md:grid-cols-2 text-xs">
          <div className="border border-[#111111] bg-[#FBFBF8] p-3.5 space-y-1.5">
            <div className="font-mono font-extrabold text-[#15803D]">
              ONE CORE DECK ACROSS 5 BD EXAMS (2026 RULES)
            </div>
            <ul className="space-y-1 text-[#3F3F46]">
              <li><strong>BCS (50th+):</strong> 200 MCQ (-0.50) · 900 Written + 100 Viva = 1,000 Merit · 32y cap · 93% Merit</li>
              <li><strong>PSC Non-Cadre (G9–13):</strong> ~80% overlap · 100 MCQ (60m, -0.50) · 200 Written</li>
              <li><strong>Bangladesh Bank AD:</strong> ~65% overlap · 100 MCQ (60m, -0.25) + GRE/IBA analogies</li>
              <li><strong>Primary Asst. Teacher (DPE 2025):</strong> ~85% overlap · 90 MCQ (90m, -0.25) + 10 Viva</li>
              <li><strong>19th NTRCA (2026):</strong> ~50% General + Subjective 200 MCQ + Viva</li>
            </ul>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-3.5 space-y-1.5">
            <div className="font-mono font-extrabold text-[#111111]">
              WOZNIAK / MATUSCHAK ATOMIC CARD RULES
            </div>
            <ul className="space-y-1 text-[#3F3F46]">
              <li><strong>Understand First:</strong> Never card a rule before grasping it in NCTB/Digest.</li>
              <li><strong>&lt;8–10 Seconds/Card:</strong> Single atomic target (never 30-work lists).</li>
              <li><strong>Twin-Title Contrast:</strong> Pair look-alikes (e.g. কবর নাটক মুনীর vs কবর কবিতা জসীমউদ্দীন).</li>
              <li><strong>Math Trigger Only:</strong> Keep solving on paper; card only formulas &amp; heuristics (e.g. Rule of 72).</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Specialized FSRS Engines */}
      <section className="card-crisp bg-white p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          <strong className="text-sm text-[#111111]">
            Dedicated Scientific FSRS Engines
          </strong>
          <p className="text-[#52525B] mt-0.5">
            Launch Anti-Interference Vocabulary (/vocab) or the 4-Block Constitution Palace &amp; 2026 Judicial Tracker (/constitution).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/vocab" className="btn-outline-ink px-3.5 py-2 text-xs">
            Open /vocab FSRS →
          </Link>
          <Link href="/constitution" className="btn-emerald-flat px-3.5 py-2 text-xs">
            Open /constitution Lab →
          </Link>
        </div>
      </section>
    </div>
  );
}
