"use client";

import { useCallback, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type {
  SyllabusNodeDTO,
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

  const [syncing, setSyncing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const activeRootId = useMemo(() => {
    if (rootNodes.some((r) => r.id === selectedRootId)) return selectedRootId;
    return rootNodes[0]?.id ?? "";
  }, [rootNodes, selectedRootId]);

  const nodeById = useMemo(
    () => new Map(workspace.nodes.map((n) => [n.id, n])),
    [workspace.nodes]
  );

  const activeBranch = useMemo(() => {
    if (!selectedBranchId) return null;
    return nodeById.get(selectedBranchId) ?? null;
  }, [nodeById, selectedBranchId]);

  const breadcrumbNodes = useMemo(() => {
    if (!activeBranch) return [];
    const chain: SyllabusNodeDTO[] = [];
    let current: SyllabusNodeDTO | undefined = activeBranch;
    while (current) {
      chain.unshift(current);
      current = current.parentId ? nodeById.get(current.parentId) : undefined;
    }
    return chain;
  }, [activeBranch, nodeById]);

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

  const handleAddYoutube = useCallback(
    async (
      nodeId: string,
      url: string
    ): Promise<{ kind: "playlist" | "video"; addedCount: number; label: string }> => {
      const res = await fetch("/api/syllabus/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId, url }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        kind?: "playlist" | "video";
        addedCount?: number;
        playlistTitle?: string;
        title?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to fetch YouTube link.");
      }
      await refreshWorkspace();
      return {
        kind: data.kind === "playlist" ? "playlist" : "video",
        addedCount: data.addedCount ?? 1,
        label: data.playlistTitle ?? data.title ?? "YouTube",
      };
    },
    [refreshWorkspace]
  );

  const handleToggleYoutube = useCallback(
    async (itemId: string, isCompleted: boolean) => {
      const res = await fetch(`/api/syllabus/youtube/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to update YouTube video status.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleDeleteYoutube = useCallback(
    async (itemId: string, scope: "single" | "playlist" = "single") => {
      const url =
        scope === "playlist"
          ? `/api/syllabus/youtube/${itemId}?scope=playlist`
          : `/api/syllabus/youtube/${itemId}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) {
        setErrorBanner("Failed to remove YouTube item.");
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
  const totalYoutubeItems = useMemo(
    () => workspace.nodes.reduce((acc, n) => acc + n.youtubeItems.length, 0),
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
              ? "Collapsible folder-file syllabus explorer, HTML notes, YouTube video/playlist tracker & Codeforces-style study rating."
              : "কলাপ্সেবল ফোল্ডার-ফাইল সিলেবাস ট্রি, HTML নোট, ইউটিউব ভিডিও/প্লেলিস্ট ট্র্যাকার ও স্টাডি রেটিং।"}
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
          <div className="px-3 py-1.5 bg-white border-1.5 border-[#111111] font-bold text-[#B91C1C]">
            {totalYoutubeItems} YT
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

      {/* 2. Side-by-Side: Branch Detail (Left) + Wide Collapsible Syllabus Tree Map (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {activeBranch ? (
            <TopicDetailPanel
              key={activeBranch.id}
              node={activeBranch}
              breadcrumbNodes={breadcrumbNodes}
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
              onAddYoutube={handleAddYoutube}
              onToggleYoutube={handleToggleYoutube}
              onDeleteYoutube={handleDeleteYoutube}
            />
          ) : (
            <div className="card-crisp bg-white p-8 text-center text-xs text-[#52525B]">
              Click any topic or subfolder inside the{" "}
              <strong className="text-[#111111]">Syllabus Tree Map</strong> on the
              right to set target chunks, upload study HTML files, or attach
              YouTube videos &amp; playlists.
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <SyllabusTreeView
            rootNodes={rootNodes}
            allNodes={workspace.nodes}
            selectedRootId={activeRootId}
            selectedBranchId={selectedBranchId}
            onSelectNode={(rootId, branchId) => {
              setSelectedRootId(rootId);
              setSelectedBranchId(branchId);
            }}
            onAddBranch={handleAddBranch}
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
