"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  ArrowRightCircle,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Search,
  Check,
  ChevronsDownUp,
  ChevronsUpDown,
  X,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  parseBookPageRange,
  type DailyStudyTaskDTO,
  type StudyScoringRules,
  type SyllabusNodeDTO,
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

  // Interactive Tree Picker Popover state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [collapsedPickerIds, setCollapsedPickerIds] = useState<Set<string>>(
    () => new Set()
  );
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const activeRootId = useMemo(() => {
    if (rootNodes.some((r) => r.id === pickedRootId)) return pickedRootId;
    return rootNodes[0]?.id ?? "";
  }, [rootNodes, pickedRootId]);

  const nodeMap = useMemo(
    () => new Map(allNodes.map((n) => [n.id, n])),
    [allNodes]
  );

  // Build children adjacency map for active root
  const { childrenByParent, rootSubtreeNodes, folderIdsForRoot } = useMemo(() => {
    const root = nodeMap.get(activeRootId);
    const map = new Map<string, SyllabusNodeDTO[]>();
    const subtree: SyllabusNodeDTO[] = [];
    if (!root) {
      return {
        childrenByParent: map,
        rootSubtreeNodes: subtree,
        folderIdsForRoot: [] as string[],
      };
    }

    for (const n of allNodes) {
      if (n.parentId && n.path.startsWith(`${root.path}.`)) {
        subtree.push(n);
        const arr = map.get(n.parentId) ?? [];
        arr.push(n);
        map.set(n.parentId, arr);
      }
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.sortOrder - b.sortOrder);
    }

    const folders: string[] = [];
    for (const n of subtree) {
      if ((map.get(n.id)?.length ?? 0) > 0) {
        folders.push(n.id);
      }
    }

    return {
      childrenByParent: map,
      rootSubtreeNodes: subtree,
      folderIdsForRoot: folders,
    };
  }, [allNodes, activeRootId, nodeMap]);

  // Default first leaf in DFS order
  const firstLeafId = useMemo(() => {
    const root = nodeMap.get(activeRootId);
    if (!root) return "";
    const stack = [...(childrenByParent.get(root.id) ?? [])].reverse();
    while (stack.length > 0) {
      const curr = stack.pop()!;
      const kids = childrenByParent.get(curr.id) ?? [];
      if (kids.length === 0) return curr.id;
      for (let i = kids.length - 1; i >= 0; i -= 1) {
        stack.push(kids[i]);
      }
    }
    return "";
  }, [activeRootId, childrenByParent, nodeMap]);

  const effectiveBranchId = useMemo(() => {
    if (
      pickedBranchId &&
      rootSubtreeNodes.some((n) => n.id === pickedBranchId)
    ) {
      return pickedBranchId;
    }
    return firstLeafId;
  }, [pickedBranchId, rootSubtreeNodes, firstLeafId]);

  const selectedBranchNode = effectiveBranchId
    ? nodeMap.get(effectiveBranchId) ?? null
    : null;

  // Close tree picker on outside click or Escape
  useEffect(() => {
    if (!pickerOpen) return;
    function handleOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setPickerOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [pickerOpen]);

  function openTreePicker() {
    // Collapse depth >= 2 folders on open so top sections are immediately scannable
    const initialCollapsed = new Set<string>();
    for (const id of folderIdsForRoot) {
      const n = nodeMap.get(id);
      if (n && n.depth >= 2) {
        initialCollapsed.add(id);
      }
    }
    // Keep ancestors of the currently selected node expanded
    if (effectiveBranchId) {
      let cur = nodeMap.get(effectiveBranchId)?.parentId ?? null;
      while (cur) {
        initialCollapsed.delete(cur);
        cur = nodeMap.get(cur)?.parentId ?? null;
      }
    }
    setCollapsedPickerIds(initialCollapsed);
    setPickerSearch("");
    setPickerOpen(true);
  }

  function togglePickerFolder(id: string) {
    setCollapsedPickerIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const trimmedPickerSearch = pickerSearch.trim().toLowerCase();
  const visiblePickerIds = useMemo(() => {
    if (!trimmedPickerSearch) return null;
    const set = new Set<string>();
    for (const n of rootSubtreeNodes) {
      const pageStr = n.bookPage ? `p.${n.bookPage} ${n.bookPage}` : "";
      const hay = `${n.title} ${pageStr}`.toLowerCase();
      if (hay.includes(trimmedPickerSearch)) {
        set.add(n.id);
        let p = n.parentId;
        while (p && p !== activeRootId) {
          set.add(p);
          p = nodeMap.get(p)?.parentId ?? null;
        }
      }
    }
    return set;
  }, [trimmedPickerSearch, rootSubtreeNodes, activeRootId, nodeMap]);

  function renderPickerNodes(parentId: string, level: number): React.ReactNode {
    const rawKids = childrenByParent.get(parentId) ?? [];
    const kids = visiblePickerIds
      ? rawKids.filter((k) => visiblePickerIds.has(k.id))
      : rawKids;
    if (kids.length === 0) return null;

    return (
      <ul
        className={
          level === 0
            ? "space-y-0.5"
            : "ml-3 pl-2 border-l border-[#D4D4D8] space-y-0.5 mt-0.5"
        }
      >
        {kids.map((node) => {
          const nodeKids = childrenByParent.get(node.id) ?? [];
          const hasKids = nodeKids.length > 0;
          const isCollapsed = trimmedPickerSearch
            ? false
            : collapsedPickerIds.has(node.id);
          const isSelected = node.id === effectiveBranchId;
          const isDone = node.computedProgress >= 100;
          const pageInfo = parseBookPageRange(node.bookPage);

          return (
            <li key={node.id}>
              <div
                className={`group flex items-center justify-between gap-1.5 px-2 py-1 text-xs transition-colors ${
                  isSelected
                    ? "bg-[#111111] text-white"
                    : "hover:bg-[#F4F4F0] text-[#111111]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (hasKids) {
                      togglePickerFolder(node.id);
                    } else {
                      setPickedBranchId(node.id);
                      setPickerOpen(false);
                    }
                  }}
                  className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  {hasKids ? (
                    <>
                      {isCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#71717A]" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#16A34A]" />
                      )}
                      {isCollapsed ? (
                        <Folder
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? "text-[#FACC15]" : "text-[#111111]"
                          }`}
                        />
                      ) : (
                        <FolderOpen
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? "text-[#4ADE80]" : "text-[#16A34A]"
                          }`}
                        />
                      )}
                    </>
                  ) : isDone ? (
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? "text-[#4ADE80]" : "text-[#16A34A]"
                      }`}
                    />
                  ) : (
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ml-1 mr-1 ${
                        isSelected ? "bg-[#FACC15]" : "bg-[#A1A1AA]"
                      }`}
                    />
                  )}

                  <span
                    className={`truncate font-bangla ${
                      hasKids || isSelected
                        ? "font-bold"
                        : isDone
                        ? "font-medium line-through opacity-75"
                        : "font-medium"
                    }`}
                    title={node.title}
                  >
                    {node.title}
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0 font-mono text-[10px]">
                  {pageInfo && (
                    <span
                      className={`px-1 py-0.2 border ${
                        isSelected
                          ? "border-white/30 text-white/90"
                          : "border-[#E4E4DF] bg-[#FBFBF8] text-[#52525B]"
                      }`}
                    >
                      {pageInfo.label}
                    </span>
                  )}
                  {hasKids && node.effectiveMarks > 0 && (
                    <span
                      className={`px-1 py-0.2 font-bold ${
                        isSelected
                          ? "bg-[#FACC15] text-[#111111]"
                          : "bg-[#FEF9C3] text-[#854D0E]"
                      }`}
                    >
                      {node.effectiveMarks}m
                    </span>
                  )}
                  {hasKids && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPickedBranchId(node.id);
                        setPickerOpen(false);
                      }}
                      className={`px-1.5 py-0.5 text-[9px] font-bold border cursor-pointer transition-opacity ${
                        isSelected
                          ? "bg-[#16A34A] text-white border-[#16A34A]"
                          : "opacity-0 group-hover:opacity-100 bg-white text-[#111111] border-[#111111] hover:bg-[#16A34A] hover:text-white hover:border-[#16A34A]"
                      }`}
                      title="Select this folder"
                    >
                      Pick
                    </button>
                  )}
                </div>
              </div>

              {hasKids && !isCollapsed && renderPickerNodes(node.id, level + 1)}
            </li>
          );
        })}
      </ul>
    );
  }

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

  const selectedPageInfo = parseBookPageRange(selectedBranchNode?.bookPage);

  return (
    <section className="card-ink bg-white">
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
        {/* Step 1: Select subject root */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#52525B] mb-2 font-bold">
              {lang === "en" ? "1. Choose Subject" : "১. বিষয় নির্বাচন করুন"}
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
                      setPickerOpen(false);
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

          {/* Step 2 & 3: Collapsible Tree Picker + Task input */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5 relative" ref={pickerRef}>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-[#52525B] font-bold">
                  {lang === "en" ? "2. Branch / Topic (Tree)" : "২. শাখা / টপিক (ট্রি)"}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    setShowQuickBranch((v) => !v);
                  }}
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
              ) : rootSubtreeNodes.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (pickerOpen) {
                        setPickerOpen(false);
                      } else {
                        openTreePicker();
                      }
                    }}
                    className="w-full input-minimal py-2 px-2.5 text-xs font-semibold font-bangla flex items-center justify-between gap-2 bg-white cursor-pointer text-left"
                  >
                    <span className="truncate flex items-center gap-1.5 min-w-0">
                      {selectedBranchNode?.computedProgress !== undefined &&
                        selectedBranchNode.computedProgress >= 100 && (
                          <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        )}
                      <span className="truncate">
                        {selectedBranchNode?.title ?? "Select chapter..."}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {selectedPageInfo && (
                        <span className="px-1.5 py-0.2 text-[10px] font-mono bg-[#FBFBF8] border border-[#D4D4D8] text-[#52525B]">
                          {selectedPageInfo.label}
                        </span>
                      )}
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[#52525B] transition-transform ${
                          pickerOpen ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>

                  {pickerOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-2.5 space-y-2">
                      {/* Search + Expand/Collapse controls */}
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={pickerSearch}
                            onChange={(e) => setPickerSearch(e.target.value)}
                            placeholder="Search chapter or page (e.g. 41, সমাস)..."
                            autoFocus
                            className="w-full pl-7 pr-6 py-1 text-xs border border-[#D4D4D8] focus:border-[#111111] focus:outline-none bg-[#FBFBF8] font-bangla"
                          />
                          {pickerSearch && (
                            <button
                              type="button"
                              onClick={() => setPickerSearch("")}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#111111] cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setCollapsedPickerIds(new Set())}
                          title="Expand all folders"
                          className="p-1.5 border border-[#111111] bg-white hover:bg-[#F4F4F0] cursor-pointer"
                        >
                          <ChevronsUpDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedPickerIds(new Set(folderIdsForRoot))
                          }
                          title="Collapse all folders"
                          className="p-1.5 border border-[#111111] bg-white hover:bg-[#F4F4F0] cursor-pointer"
                        >
                          <ChevronsDownUp className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Collapsible Tree List */}
                      <div className="max-h-72 overflow-y-auto pr-1">
                        {renderPickerNodes(activeRootId, 0) ?? (
                          <div className="py-4 text-center text-xs text-[#71717A]">
                            No matching chapters found.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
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

            <div className="md:col-span-5">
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
                    ? "e.g., Read p.41–44 & solve 25 MCQs"
                    : "যেমন: পৃষ্ঠা ৪১–৪৪ পড়া ও ২৫টি এমসিকিউ সমাধান"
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
