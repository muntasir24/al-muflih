"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  ArrowRightCircle,
  Sparkles,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type {
  DailyStudyTaskDTO,
  StudyScoringRules,
  SyllabusNodeDTO,
} from "@/lib/syllabus/types";

interface StudyTaskPlannerProps {
  todayLogical: string;
  tomorrowLogical: string;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  rootNodes: SyllabusNodeDTO[];
  allNodes: SyllabusNodeDTO[];
  tasks: DailyStudyTaskDTO[];
  scoringRules: StudyScoringRules;
  onAddTask: (payload: {
    taskDate: string;
    rootNodeId: string | null;
    branchNodeId: string | null;
    title: string;
  }) => Promise<void>;
  onToggleTask: (taskId: string, isCompleted: boolean) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onMoveTaskToTomorrow: (taskId: string) => Promise<void>;
  onQuickAddBranch: (parentId: string, title: string) => Promise<string | null>;
}

export function StudyTaskPlanner({
  todayLogical,
  tomorrowLogical,
  selectedDate,
  onSelectDate,
  rootNodes,
  allNodes,
  tasks,
  scoringRules,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onMoveTaskToTomorrow,
  onQuickAddBranch,
}: StudyTaskPlannerProps) {
  const { lang } = useUiLanguage();

  const [pickedRootId, setPickedRootId] = useState<string>(
    rootNodes[0]?.id ?? ""
  );
  const [pickedBranchId, setPickedBranchId] = useState<string>("");
  const [taskText, setTaskText] = useState("");
  const [quickBranchName, setQuickBranchName] = useState("");
  const [showQuickBranch, setShowQuickBranch] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  const activeRootId = useMemo(() => {
    if (rootNodes.some((r) => r.id === pickedRootId)) return pickedRootId;
    return rootNodes[0]?.id ?? "";
  }, [rootNodes, pickedRootId]);

  const nodeMap = useMemo(
    () => new Map(allNodes.map((n) => [n.id, n])),
    [allNodes]
  );

  const branchesForRoot = useMemo(() => {
    const root = nodeMap.get(activeRootId);
    if (!root) return [];
    return allNodes.filter(
      (n) => n.depth > 0 && n.path.startsWith(`${root.path}.`)
    );
  }, [allNodes, activeRootId, nodeMap]);

  const effectiveBranchId = useMemo(() => {
    if (branchesForRoot.some((b) => b.id === pickedBranchId)) {
      return pickedBranchId;
    }
    return branchesForRoot[0]?.id ?? "";
  }, [branchesForRoot, pickedBranchId]);

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.taskDate === selectedDate),
    [tasks, selectedDate]
  );

  const completedCount = dayTasks.filter((t) => t.isCompleted).length;
  const pct =
    dayTasks.length > 0
      ? Math.round((completedCount / dayTasks.length) * 100)
      : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = taskText.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    try {
      await onAddTask({
        taskDate: selectedDate,
        rootNodeId: activeRootId || null,
        branchNodeId: effectiveBranchId || null,
        title: cleaned,
      });
      setTaskText("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickBranchCreate() {
    const cleaned = quickBranchName.trim();
    if (!cleaned || !activeRootId) return;
    setSubmitting(true);
    try {
      const createdId = await onQuickAddBranch(activeRootId, cleaned);
      if (createdId) {
        setPickedBranchId(createdId);
      }
      setQuickBranchName("");
      setShowQuickBranch(false);
    } finally {
      setSubmitting(false);
    }
  }

  const dateBadgeLabel =
    selectedDate === todayLogical
      ? lang === "en"
        ? "TODAY"
        : "আজ"
      : selectedDate === tomorrowLogical
      ? lang === "en"
        ? "TOMORROW"
        : "আগামীকাল"
      : selectedDate;

  return (
    <section className="card-ink bg-white overflow-hidden">
      {/* Header bar */}
      <div className="bg-[#111111] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#FACC15]" />
          <span className="text-xs font-mono font-bold tracking-wider uppercase">
            {lang === "en"
              ? `DAILY STUDY PLANNER & TODO • ${dateBadgeLabel} (${selectedDate})`
              : `দৈনিক পড়াশোনার টাস্ক ও টুডু • ${dateBadgeLabel} (${selectedDate})`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDate(todayLogical)}
            className={`px-2.5 py-1 text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
              selectedDate === todayLogical
                ? "bg-[#16A34A] text-white border-[#16A34A]"
                : "bg-transparent text-white border-white/40 hover:border-white"
            }`}
          >
            {lang === "en" ? "Today" : "আজ"}
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(tomorrowLogical)}
            className={`px-2.5 py-1 text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
              selectedDate === tomorrowLogical
                ? "bg-[#FACC15] text-[#111111] border-[#FACC15]"
                : "bg-transparent text-white border-white/40 hover:border-white"
            }`}
          >
            {lang === "en" ? "Tomorrow" : "আগামীকাল"}
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onSelectDate(e.target.value);
            }}
            aria-label="Pick study plan date"
            className="px-2 py-0.5 text-[11px] font-mono bg-white text-[#111111] border border-white cursor-pointer"
          />
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Step 1: Select from all 6 root subjects */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#52525B] mb-2 font-bold">
              {lang === "en"
                ? "1. Choose Subject (All 6 Roots)"
                : "১. বিষয় নির্বাচন করুন (৬টি মূল বিষয়)"}
            </div>
            <div className="flex flex-wrap gap-2">
              {rootNodes.map((root) => {
                const isSelected = root.id === activeRootId;
                return (
                  <button
                    key={root.id}
                    type="button"
                    onClick={() => {
                      setPickedRootId(root.id);
                      setPickedBranchId("");
                      setShowQuickBranch(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-bold border-2 cursor-pointer transition-all ${
                      isSelected
                        ? "bg-[#111111] text-white border-[#111111] shadow-[2px_2px_0px_#16A34A]"
                        : "bg-[#FBFBF8] text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                    }`}
                  >
                    {root.title}
                    <span
                      className={`ml-1.5 font-mono text-[10px] ${
                        isSelected ? "text-[#FACC15]" : "text-[#52525B]"
                      }`}
                    >
                      ({root.totalBranchesCount})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2 & 3: Branch picker + what part to complete */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-[#52525B] font-bold">
                  {lang === "en" ? "2. Branch / Topic" : "২. শাখা / টপিক"}
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickBranch((v) => !v)}
                  className="text-[10px] font-mono font-bold text-[#16A34A] hover:underline cursor-pointer"
                >
                  {showQuickBranch ? "Cancel" : "+ New Branch"}
                </button>
              </div>

              {showQuickBranch ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={quickBranchName}
                    onChange={(e) => setQuickBranchName(e.target.value)}
                    placeholder="e.g., Tense"
                    className="input-minimal py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleQuickBranchCreate}
                    disabled={submitting || !quickBranchName.trim()}
                    className="btn-emerald-flat px-3 py-2 text-xs shrink-0 disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>
              ) : branchesForRoot.length > 0 ? (
                <select
                  value={effectiveBranchId}
                  onChange={(e) => setPickedBranchId(e.target.value)}
                  className="input-minimal py-2 text-xs font-semibold"
                >
                  {branchesForRoot.map((b) => (
                    <option key={b.id} value={b.id}>
                      {"— ".repeat(Math.max(0, b.depth - 1))}
                      {b.title}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowQuickBranch(true)}
                  className="w-full py-2 px-3 text-xs font-mono border-1.5 border-dashed border-[#111111] bg-[#FBFBF8] text-[#52525B] hover:text-[#111111] cursor-pointer text-left"
                >
                  Empty subject — click to add first branch
                </button>
              )}
            </div>

            <div className="md:col-span-6">
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#52525B] font-bold mb-1">
                {lang === "en"
                  ? "3. Which part will you complete?"
                  : "৩. কোন অংশটুকু শেষ করবেন?"}
              </label>
              <input
                type="text"
                value={taskText}
                onChange={(e) => setTaskText(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "e.g., Complete Karok Part 1–2 & solve 25 MCQs"
                    : "যেমন: কারক অংশ ১–২ শেষ করা ও ২৫টি এমসিকিউ সমাধান"
                }
                maxLength={240}
                className="input-minimal py-2 text-xs"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting || !taskText.trim()}
                className="w-full btn-primary py-2 px-3 text-xs disabled:opacity-50"
              >
                {submitting ? (
                  <AlMuflihSpinner size="xs" invert />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>{lang === "en" ? "Add Todo" : "যোগ করুন"}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Progress strip + Todo List */}
        <div className="pt-4 border-t border-[#E4E4DF] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#111111]">
              <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>
                {completedCount}/{dayTasks.length}{" "}
                {lang === "en" ? "TASKS DONE" : "টাস্ক সম্পন্ন"} ({pct}%)
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#52525B]">
              +{scoringRules.taskDonePoints} pts done · -{scoringRules.taskMissPenalty} pts missed
            </span>
          </div>

          {dayTasks.length > 0 && (
            <div className="w-full h-2 bg-[#F1F2EE] border border-[#111111] overflow-hidden">
              <div
                className="h-full bg-[#16A34A] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}

          {dayTasks.length === 0 ? (
            <div className="p-5 bg-[#FBFBF8] border border-dashed border-[#D4D4D8] text-center text-xs text-[#52525B]">
              {lang === "en"
                ? `No study tasks planned for ${dateBadgeLabel.toLowerCase()} yet. Pick a subject & branch above to build your focused todo list.`
                : `${selectedDate} তারিখের জন্য এখনো কোনো পড়াশোনার টাস্ক নেই। উপরে বিষয় ও শাখা বেছে প্রথম টাস্ক যোগ করুন।`}
            </div>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {dayTasks.map((task) => {
                const root = task.rootNodeId
                  ? nodeMap.get(task.rootNodeId)
                  : undefined;
                const branch = task.branchNodeId
                  ? nodeMap.get(task.branchNodeId)
                  : undefined;
                const isBusy = busyTaskId === task.id;

                return (
                  <li
                    key={task.id}
                    className={`flex flex-col justify-between gap-1.5 px-2.5 py-2 border-1.5 transition-colors ${
                      task.isCompleted
                        ? "bg-[#ECFDF3] border-[#16A34A]"
                        : "bg-white border-[#111111] hover:bg-[#FBFBF8]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyTaskId(task.id);
                          try {
                            await onToggleTask(task.id, !task.isCompleted);
                          } finally {
                            setBusyTaskId(null);
                          }
                        }}
                        className="flex items-start gap-2 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {task.isCompleted ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-[#111111] shrink-0 mt-0.5" />
                        )}
                        <span
                          className={`text-xs font-bold leading-snug break-words ${
                            task.isCompleted
                              ? "line-through text-[#15803D]"
                              : "text-[#111111]"
                          }`}
                        >
                          {task.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {!task.isCompleted && selectedDate === todayLogical && (
                          <button
                            type="button"
                            title="Move to Tomorrow"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyTaskId(task.id);
                              try {
                                await onMoveTaskToTomorrow(task.id);
                              } finally {
                                setBusyTaskId(null);
                              }
                            }}
                            className="p-0.5 text-[#52525B] hover:text-[#111111] cursor-pointer"
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete task"
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyTaskId(task.id);
                            try {
                              await onDeleteTask(task.id);
                            } finally {
                              setBusyTaskId(null);
                            }
                          }}
                          className="p-0.5 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pl-5">
                      <div className="flex flex-wrap items-center gap-1 min-w-0">
                        {root && (
                          <span className="px-1 py-0.2 text-[9px] font-mono font-bold bg-[#111111] text-white uppercase truncate max-w-[90px]">
                            {root.title}
                          </span>
                        )}
                        {branch && (
                          <span className="px-1 py-0.2 text-[9px] font-mono font-bold bg-[#FACC15] text-[#111111] border border-[#111111] truncate max-w-[110px]">
                            {branch.title}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-mono font-extrabold shrink-0 ${
                          task.isCompleted
                            ? "text-[#16A34A]"
                            : "text-[#71717A]"
                        }`}
                      >
                        {task.isCompleted
                          ? `+${scoringRules.taskDonePoints}`
                          : "0"}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
