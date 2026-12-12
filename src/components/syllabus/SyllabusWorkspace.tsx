"use client";

import { useCallback, useMemo, useState } from "react";
import { BookOpenCheck, Cpu, RefreshCw } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type {
  SyllabusNodeDTO,
  SyllabusWorkspacePayload,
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
        .sort((a, b) => {
          if (a.subjectCode === "departmental" && b.subjectCode !== "departmental") return 1;
          if (b.subjectCode === "departmental" && a.subjectCode !== "departmental") return -1;
          return a.sortOrder - b.sortOrder;
        }),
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
  const [seedingBcs, setSeedingBcs] = useState(false);
  const [seedingDept, setSeedingDept] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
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

  const handleSeedBcsSyllabus = useCallback(async () => {
    if (seedingBcs) return;
    const ok = window.confirm(
      "Rebuild the unified Non-Departmental tree (Bangla, English, GK, Math, Academic) from the official 200-mark PSC Syllabus & বিসিএস প্রিলি ডাইজেস্ট?\n\nOld duplicate non-dept topics will be removed cleanly. Your 'Other Skill' folder, uploaded HTML/YouTube files, and saved MCQs are preserved."
    );
    if (!ok) return;
    setSeedingBcs(true);
    setErrorBanner(null);
    setNoticeBanner(null);
    try {
      const res = await fetch("/api/syllabus/seed-bcs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rebuild: true }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        removed?: number;
        inserted?: number;
        preservedFiles?: number;
        preservedYoutube?: number;
        preservedMcqs?: number;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to rebuild Non-Dept syllabus.");
      }
      setSelectedBranchId(null);
      await refreshWorkspace();
      const mcqNote =
        (data.preservedMcqs ?? 0) > 0
          ? ` ${data.preservedMcqs} saved MCQ(s) preserved.`
          : "";
      setNoticeBanner(
        `Unified Non-Dept Tree rebuilt cleanly: ${data.removed ?? 0} old duplicates removed, ${data.inserted ?? 0} fresh chapters loaded.${mcqNote}`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not rebuild Non-Dept syllabus."
      );
    } finally {
      setSeedingBcs(false);
    }
  }, [seedingBcs, refreshWorkspace]);

  const handleSeedDeptSyllabus = useCallback(async () => {
    if (seedingDept) return;
    const ok = window.confirm(
      "Rebuild the Departmental (CSE / IT) tree from the unified exam blueprint (IT Topics + DU/BUET MSc + Assistant Programmer + Petrobangla AM)?\n\nYour Non-Dept (Bangla, English, GK, Math, Academic), 'Other Skill' folder, uploaded HTML/YouTube files, and saved MCQs are preserved."
    );
    if (!ok) return;
    setSeedingDept(true);
    setErrorBanner(null);
    setNoticeBanner(null);
    try {
      const res = await fetch("/api/syllabus/seed-dept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rebuild: true }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        removed?: number;
        inserted?: number;
        preservedFiles?: number;
        preservedYoutube?: number;
        preservedMcqs?: number;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to rebuild Departmental syllabus.");
      }
      setSelectedBranchId(null);
      await refreshWorkspace();
      const mcqNote =
        (data.preservedMcqs ?? 0) > 0
          ? ` ${data.preservedMcqs} saved MCQ(s) preserved.`
          : "";
      setNoticeBanner(
        `Departmental Tree rebuilt cleanly: ${data.removed ?? 0} old nodes removed, ${data.inserted ?? 0} topics loaded.${mcqNote}`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not rebuild Departmental syllabus."
      );
    } finally {
      setSeedingDept(false);
    }
  }, [seedingDept, refreshWorkspace]);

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

  const handleToggleNodeDone = useCallback(
    async (nodeId: string, done: boolean) => {
      const res = await fetch(`/api/syllabus/nodes/${nodeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: done ? "completed" : "not_started" }),
      });
      if (!res.ok) {
        setErrorBanner("Failed to update chapter completion status.");
        return;
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const handleUpdateNodeMeta = useCallback(
    async (
      nodeId: string,
      patch: {
        priority?: SyllabusNodeDTO["priority"];
        marksWeight?: number;
        bookPage?: string | null;
        notesMd?: string | null;
      }
    ) => {
      const res = await fetch(`/api/syllabus/nodes/${nodeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        setErrorBanner("Failed to update chapter metadata.");
        return;
      }
      await refreshWorkspace();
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
  const totalLeaves = useMemo(
    () => rootNodes.reduce((acc, r) => acc + r.leafCount, 0),
    [rootNodes]
  );
  const doneLeaves = useMemo(
    () => rootNodes.reduce((acc, r) => acc + r.completedLeafCount, 0),
    [rootNodes]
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
    if (totalLeaves === 0) return 0;
    return Math.round((doneLeaves / totalLeaves) * 100);
  }, [doneLeaves, totalLeaves]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Page Title & Live Metrics Bar */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="badge-emerald text-[11px] font-mono px-2.5 py-1">
            SYLLABUS • UNIFIED NON-DEPT &amp; BOOK TRACKER
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            {lang === "en"
              ? "Syllabus Tree, Book Tracker & Daily Planner"
              : "সিলেবাস ট্রি, বই ট্র্যাকার ও দৈনিক প্ল্যানার"}
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            {lang === "en"
              ? "Read a chapter in বিসিএস প্রিলি ডাইজেস্ট, find its page in the tree, and tick it off — organized by official 200-mark PSC syllabus."
              : "বিসিএস প্রিলি ডাইজেস্ট থেকে অধ্যায় পড়ে সরাসরি ট্রি-তে টিক দিন — অফিসিয়াল ২০০ নম্বরের পিএসসি সিলেবাস অনুযায়ী সাজানো।"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <button
            type="button"
            onClick={() => void handleSeedBcsSyllabus()}
            disabled={seedingBcs}
            className="btn-emerald-flat px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
            title="Rebuild the unified Non-Dept chapters from the 200-mark PSC syllabus & BCS Preli Digest"
          >
            {seedingBcs ? (
              <AlMuflihSpinner size="xs" invert />
            ) : (
              <BookOpenCheck className="w-3.5 h-3.5" />
            )}
            <span>
              {lang === "en"
                ? "Rebuild Non-Dept Tree"
                : "নন-ডিপার্টমেন্টাল ট্রি রিবিল্ড"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleSeedDeptSyllabus()}
            disabled={seedingDept}
            className="btn-outline-ink px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
            title="Rebuild only the Departmental (CSE / IT) tree without touching Non-Dept or Other Skill"
          >
            {seedingDept ? (
              <AlMuflihSpinner size="xs" />
            ) : (
              <Cpu className="w-3.5 h-3.5" />
            )}
            <span>
              {lang === "en"
                ? "Rebuild Dept Tree"
                : "ডিপার্টমেন্টাল ট্রি রিবিল্ড"}
            </span>
          </button>

          <div className="px-3 py-1.5 bg-white border-1.5 border-[#111111] font-bold">
            {doneLeaves}/{totalLeaves} Done
          </div>
          <div className="px-3 py-1.5 bg-white border-1.5 border-[#111111] font-bold text-[#15803D]">
            {overallProgress}%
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

      {noticeBanner && (
        <div className="p-3 bg-[#ECFDF3] border-2 border-[#16A34A] text-xs font-bold text-[#15803D] flex items-center justify-between">
          <span>{noticeBanner}</span>
          <button
            type="button"
            onClick={() => setNoticeBanner(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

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

      {/* 2. Side-by-Side: Branch Detail (Left 6) + Real-Time Collapsible Syllabus Tree Map (Right 6) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-5">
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
              onToggleNodeDone={handleToggleNodeDone}
              onUpdateNodeMeta={handleUpdateNodeMeta}
              onUploadHtml={handleUploadHtml}
              onDeleteHtml={handleDeleteHtml}
              onAddYoutube={handleAddYoutube}
              onToggleYoutube={handleToggleYoutube}
              onDeleteYoutube={handleDeleteYoutube}
            />
          ) : (
            <div className="card-crisp bg-white p-8 text-center text-xs text-[#52525B]">
              Click any chapter inside the{" "}
              <strong className="text-[#111111]">Syllabus Tree Map</strong> on the
              right to view its sub-topics, tick it off, upload
              HTML notes, or attach YouTube lectures.
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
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
            onToggleNodeDone={handleToggleNodeDone}
          />
        </div>
      </section>

      {/* 3. Codeforces-Style Study Rating Graph */}
      <StudyRatingChart
        nodes={workspace.nodes}
        tasks={workspace.tasks}
        examAttempts={workspace.examAttempts}
        scoringRules={workspace.scoringRules}
        todayLogical={workspace.todayLogical}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      {/* 4. 16-Week Daily Study Heatmap */}
      <StudyHeatmap
        nodes={workspace.nodes}
        tasks={workspace.tasks}
        examAttempts={workspace.examAttempts}
        scoringRules={workspace.scoringRules}
        todayLogical={workspace.todayLogical}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />
    </main>
  );
}
