"use client";

import { useCallback, useMemo, useState } from "react";
import {
  BookOpen,
  Plus,
  FileCode2,
  Target,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type {
  SyllabusWorkspacePayload,
  TargetUnit,
} from "@/lib/syllabus/types";
import { StudyTaskPlanner } from "./StudyTaskPlanner";
import { SyllabusTreeView } from "./SyllabusTreeView";
import { TopicDetailPanel } from "./TopicDetailPanel";
import { StudyRatingChart } from "./StudyRatingChart";
import { StudyHeatmap } from "./StudyHeatmap";

interface SyllabusWorkspaceProps {
  initialData: SyllabusWorkspacePayload;
}

export function SyllabusWorkspace({ initialData }: SyllabusWorkspaceProps) {
  const { lang } = useUiLanguage();

  const [workspace, setWorkspace] =
    useState<SyllabusWorkspacePayload>(initialData);
  const [selectedDate, setSelectedDate] = useState<string>(
    initialData.todayLogical
  );

  const rootNodes = useMemo(
    () =>
      workspace.nodes
        .filter((n) => n.depth === 0)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [workspace.nodes]
  );

  const [selectedRootId, setSelectedRootId] = useState<string>(
    rootNodes[0]?.id ?? ""
  );
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(() => {
    const firstRoot = initialData.nodes.find((n) => n.depth === 0);
    if (!firstRoot) return null;
    const firstChild = initialData.nodes.find(
      (n) => n.parentId === firstRoot.id
    );
    return firstChild?.id ?? null;
  });

  const [newBranchTitle, setNewBranchTitle] = useState("");
  const [addingBranch, setAddingBranch] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const activeRootId = useMemo(() => {
    if (rootNodes.some((r) => r.id === selectedRootId)) return selectedRootId;
    return rootNodes[0]?.id ?? "";
  }, [rootNodes, selectedRootId]);

  const activeRoot = useMemo(
    () => rootNodes.find((r) => r.id === activeRootId) ?? null,
    [rootNodes, activeRootId]
  );

  const directBranches = useMemo(
    () =>
      workspace.nodes
        .filter((n) => n.parentId === activeRootId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [workspace.nodes, activeRootId]
  );

  const activeBranch = useMemo(() => {
    if (!selectedBranchId) return null;
    return workspace.nodes.find((n) => n.id === selectedBranchId) ?? null;
  }, [workspace.nodes, selectedBranchId]);

  const activeBranchChildren = useMemo(() => {
    if (!activeBranch) return [];
    return workspace.nodes
      .filter((n) => n.parentId === activeBranch.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [workspace.nodes, activeBranch]);

  const refreshWorkspace = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/syllabus", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to sync syllabus workspace");
      const fresh = (await res.json()) as SyllabusWorkspacePayload;
      setWorkspace(fresh);
      setErrorBanner(null);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not refresh syllabus data."
      );
    } finally {
      setSyncing(false);
    }
  }, []);

  const handleAddBranch = useCallback(
    async (parentId: string, title: string): Promise<string | null> => {
      const res = await fetch("/api/syllabus/nodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentId, title }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorBanner(data.error ?? "Failed to create branch.");
        return null;
      }
      const data = (await res.json()) as { node: { id: string } };
      await refreshWorkspace();
      return data.node.id;
    },
    [refreshWorkspace]
  );

  async function handleRootBranchForm(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newBranchTitle.trim();
    if (!cleaned || !activeRootId || addingBranch) return;
    setAddingBranch(true);
    try {
      const newId = await handleAddBranch(activeRootId, cleaned);
      if (newId) {
        setSelectedBranchId(newId);
      }
      setNewBranchTitle("");
    } finally {
      setAddingBranch(false);
    }
  }

  const handleRenameNode = useCallback(
    async (nodeId: string, title: string) => {
      const res = await fetch(`/api/syllabus/nodes/${nodeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to rename branch.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleDeleteNode = useCallback(
    async (nodeId: string) => {
      const res = await fetch(`/api/syllabus/nodes/${nodeId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorBanner("Failed to delete branch.");
        return;
      }
      if (selectedBranchId === nodeId) {
        setSelectedBranchId(null);
      }
      await refreshWorkspace();
    },
    [refreshWorkspace, selectedBranchId]
  );

  const handleUpdateTarget = useCallback(
    async (nodeId: string, targetCount: number, targetUnit: TargetUnit) => {
      const res = await fetch(`/api/syllabus/nodes/${nodeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetCount, targetUnit }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to update target chunks.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleToggleChunk = useCallback(
    async (chunkId: string, isCompleted: boolean) => {
      const res = await fetch(`/api/syllabus/chunks/${chunkId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to update chunk status.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleRenameChunk = useCallback(
    async (chunkId: string, title: string) => {
      const res = await fetch(`/api/syllabus/chunks/${chunkId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to rename chunk.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleUploadHtml = useCallback(
    async (nodeId: string, file: File) => {
      const formData = new FormData();
      formData.append("nodeId", nodeId);
      formData.append("file", file);
      const res = await fetch("/api/syllabus/files", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Upload failed.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleDeleteHtml = useCallback(
    async (fileId: string) => {
      const res = await fetch(`/api/syllabus/files/${fileId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorBanner("Failed to delete HTML file.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleAddTask = useCallback(
    async (payload: {
      taskDate: string;
      rootNodeId: string | null;
      branchNodeId: string | null;
      title: string;
    }) => {
      const res = await fetch("/api/syllabus/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setErrorBanner("Failed to add study task.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleToggleTask = useCallback(
    async (taskId: string, isCompleted: boolean) => {
      const res = await fetch(`/api/syllabus/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to update study task.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      const res = await fetch(`/api/syllabus/tasks/${taskId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorBanner("Failed to delete study task.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleMoveTaskToTomorrow = useCallback(
    async (taskId: string) => {
      const res = await fetch(`/api/syllabus/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskDate: workspace.tomorrowLogical }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to move task to tomorrow.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace, workspace.tomorrowLogical]
  );

  // Dynamic top-level metrics
  const totalBranches = useMemo(
    () => workspace.nodes.filter((n) => n.depth > 0).length,
    [workspace.nodes]
  );
  const totalHtmlFiles = useMemo(
    () => workspace.nodes.reduce((acc, n) => acc + n.htmlFiles.length, 0),
    [workspace.nodes]
  );
  const overallProgress = useMemo(() => {
    const branches = workspace.nodes.filter((n) => n.depth === 1);
    if (branches.length === 0) return 0;
    const sum = branches.reduce((acc, b) => acc + b.computedProgress, 0);
    return Math.round(sum / branches.length);
  }, [workspace.nodes]);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Page Title & Live Metrics Bar */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="badge-emerald text-[11px] font-mono px-2.5 py-1">
            PHASE 3 • SYLLABUS &amp; STUDY ENGINE
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            {lang === "en"
              ? "Syllabus Tree, Study Notes & Daily Planner"
              : "সিলেবাস ট্রি, স্টাডি নোটস ও দৈনিক প্ল্যানার"}
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            {lang === "en"
              ? "6 core subjects, editable branches, HTML study note uploads, target chunking & Codeforces-style study rating."
              : "৬টি মূল বিষয়, এডিটযোগ্য শাখা, HTML নোট আপলোড, টার্গেট চাঙ্কিং ও কোডফোর্সেস স্টাইল স্টাডি রেটিং।"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <div className="px-3 py-1.5 bg-white border-1.5 border-[#111111] font-bold">
            {totalBranches} Topics
          </div>
          <div className="px-3 py-1.5 bg-white border-1.5 border-[#111111] font-bold text-[#15803D]">
            {overallProgress}% Avg
          </div>
          <div className="px-3 py-1.5 bg-white border-1.5 border-[#111111] font-bold">
            {totalHtmlFiles} HTML
          </div>
          <button
            type="button"
            onClick={() => void refreshWorkspace()}
            disabled={syncing}
            className="btn-outline-ink px-2.5 py-1.5 text-xs"
            title="Sync with Neon PostgreSQL"
          >
            {syncing ? (
              <AlMuflihSpinner size="xs" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </header>

      {errorBanner && (
        <div className="p-3 bg-[#FEF2F2] border-2 border-[#DC2626] text-xs font-bold text-[#B91C1C] flex items-center justify-between">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Today / Tomorrow Study Task Planner */}
      <StudyTaskPlanner
        todayLogical={workspace.todayLogical}
        tomorrowLogical={workspace.tomorrowLogical}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        rootNodes={rootNodes}
        allNodes={workspace.nodes}
        tasks={workspace.tasks}
        scoringRules={workspace.scoringRules}
        onAddTask={handleAddTask}
        onToggleTask={handleToggleTask}
        onDeleteTask={handleDeleteTask}
        onMoveTaskToTomorrow={handleMoveTaskToTomorrow}
        onQuickAddBranch={handleAddBranch}
      />

      {/* 2. Syllabus Explorer (6 Roots + Branch Detail) BESIDE Live Visual Tree */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* 6 Root Subject Tabs */}
          <div className="card-crisp bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4DF]">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#16A34A]" />
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#111111]">
                  {lang === "en"
                    ? "6 Root Subjects & Branches"
                    : "৬টি মূল বিষয় ও শাখাসমূহ"}
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#52525B]">
                Click a subject to manage branches
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {rootNodes.map((root) => {
                const isSelected = root.id === activeRootId;
                return (
                  <button
                    key={root.id}
                    type="button"
                    onClick={() => {
                      setSelectedRootId(root.id);
                      const firstChild = workspace.nodes.find(
                        (n) => n.parentId === root.id
                      );
                      setSelectedBranchId(firstChild?.id ?? null);
                    }}
                    className={`p-3 text-left border-2 transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#111111] text-white border-[#111111] shadow-[3px_3px_0px_#16A34A]"
                        : "bg-[#FBFBF8] text-[#111111] border-[#111111] hover:bg-[#ECFDF3]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-extrabold truncate">
                        {root.title}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          isSelected ? "text-[#4ADE80]" : "text-[#16A34A]"
                        }`}
                      >
                        {root.computedProgress}%
                      </span>
                    </div>
                    <div
                      className={`mt-1 text-[11px] font-mono ${
                        isSelected ? "text-zinc-300" : "text-[#52525B]"
                      }`}
                    >
                      {root.totalBranchesCount}{" "}
                      {root.totalBranchesCount === 1 ? "branch" : "branches"}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Root's Branches + Add Branch Form */}
            {activeRoot && (
              <div className="pt-3 border-t border-[#E4E4DF] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-[#111111]">
                    {activeRoot.title} Branches ({directBranches.length})
                  </span>
                  <form
                    onSubmit={handleRootBranchForm}
                    className="flex items-center gap-1.5 w-full sm:w-auto"
                  >
                    <input
                      type="text"
                      value={newBranchTitle}
                      onChange={(e) => setNewBranchTitle(e.target.value)}
                      placeholder={`Add branch to ${activeRoot.title} (e.g., Tense)...`}
                      className="input-minimal py-1.5 text-xs sm:w-64"
                    />
                    <button
                      type="submit"
                      disabled={addingBranch || !newBranchTitle.trim()}
                      className="btn-emerald-flat px-3 py-1.5 text-xs shrink-0 disabled:opacity-50"
                    >
                      {addingBranch ? (
                        <AlMuflihSpinner size="xs" invert />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Add</span>
                    </button>
                  </form>
                </div>

                {directBranches.length === 0 ? (
                  <div className="p-4 bg-[#FBFBF8] border border-dashed border-[#D4D4D8] text-xs text-[#52525B] text-center">
                    <strong>{activeRoot.title}</strong> is empty right now. Add
                    your first branch above (e.g.,{" "}
                    {activeRoot.subjectCode === "english"
                      ? "Tense, Voice, Narration"
                      : activeRoot.subjectCode === "math"
                      ? "Percentage, Geometry"
                      : "Chapter 1"}
                    ).
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {directBranches.map((branch) => {
                      const isSelected = activeBranch?.id === branch.id;
                      const doneChunks = branch.chunks.filter(
                        (c) => c.isCompleted
                      ).length;

                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => setSelectedBranchId(branch.id)}
                          className={`p-3 text-left border-1.5 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isSelected
                              ? "bg-[#ECFDF3] border-[#16A34A] ring-1 ring-[#16A34A]"
                              : "bg-white border-[#111111] hover:bg-[#FBFBF8]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-[#111111] truncate">
                              {branch.title}
                            </span>
                            <ChevronRight className="w-4 h-4 text-[#52525B] shrink-0" />
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#52525B]">
                            <span className="inline-flex items-center gap-1">
                              <FileCode2 className="w-3 h-3 text-[#16A34A]" />
                              {branch.htmlFiles.length} HTML
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Target className="w-3 h-3 text-[#111111]" />
                              {branch.chunks.length > 0
                                ? `${doneChunks}/${branch.chunks.length} chunks`
                                : "No target"}
                            </span>
                            <span className="ml-auto font-bold text-[#111111]">
                              {branch.computedProgress}%
                            </span>
                          </div>

                          <div className="w-full h-1.5 bg-[#E4E4DF] overflow-hidden">
                            <div
                              className="h-full bg-[#16A34A] transition-all"
                              style={{ width: `${branch.computedProgress}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Active Branch Detail Panel (Target Chunks + HTML Upload & Reader) */}
          {activeBranch ? (
            <TopicDetailPanel
              key={activeBranch.id}
              node={activeBranch}
              childBranches={activeBranchChildren}
              scoringRules={workspace.scoringRules}
              onRenameNode={handleRenameNode}
              onDeleteNode={handleDeleteNode}
              onAddSubBranch={handleAddBranch}
              onSelectBranch={(id) => setSelectedBranchId(id)}
              onUpdateTarget={handleUpdateTarget}
              onToggleChunk={handleToggleChunk}
              onRenameChunk={handleRenameChunk}
              onUploadHtml={handleUploadHtml}
              onDeleteHtml={handleDeleteHtml}
            />
          ) : (
            <div className="card-crisp bg-white p-6 text-center text-xs text-[#52525B]">
              Select a branch above or from the Syllabus Tree Map on the right to
              set target chunks and upload study HTML files.
            </div>
          )}
        </div>

        {/* Right Sidebar: Live Visual Syllabus Tree Map */}
        <div className="lg:col-span-4">
          <SyllabusTreeView
            rootNodes={rootNodes}
            allNodes={workspace.nodes}
            selectedRootId={activeRootId}
            selectedBranchId={selectedBranchId}
            onSelectNode={(rootId, branchId) => {
              setSelectedRootId(rootId);
              setSelectedBranchId(branchId);
            }}
          />
        </div>
      </section>

      {/* 3. Codeforces-Style Study Rating Graph */}
      <StudyRatingChart
        nodes={workspace.nodes}
        tasks={workspace.tasks}
        scoringRules={workspace.scoringRules}
        todayLogical={workspace.todayLogical}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      {/* 4. 16-Week Daily Study Heatmap */}
      <StudyHeatmap
        nodes={workspace.nodes}
        tasks={workspace.tasks}
        scoringRules={workspace.scoringRules}
        todayLogical={workspace.todayLogical}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />
    </main>
  );
}
