"use client";

import { useMemo, useState } from "react";
import {
  GitBranch,
  FileCode2,
  FolderOpen,
  Folder,
  CheckCircle2,
  FileText,
  ChevronRight,
  ChevronDown,
  Youtube,
  Target,
  Search,
  Plus,
  Check,
  X,
  ChevronsDownUp,
  ChevronsUpDown,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type { SyllabusNodeDTO } from "@/lib/syllabus/types";

interface SyllabusTreeViewProps {
  rootNodes: SyllabusNodeDTO[];
  allNodes: SyllabusNodeDTO[];
  selectedRootId: string;
  selectedBranchId: string | null;
  onSelectNode: (rootId: string, branchId: string | null) => void;
  onAddBranch: (parentId: string, title: string) => Promise<string | null>;
}

export function SyllabusTreeView({
  rootNodes,
  allNodes,
  selectedRootId,
  selectedBranchId,
  onSelectNode,
  onAddBranch,
}: SyllabusTreeViewProps) {
  const { lang } = useUiLanguage();

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => {
    const nonRootCount = allNodes.filter((n) => n.depth > 0).length;
    if (nonRootCount > 20) {
      return new Set(
        rootNodes.filter((r) => r.id !== selectedRootId).map((r) => r.id)
      );
    }
    return new Set<string>();
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [addingUnderId, setAddingUnderId] = useState<string | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState("");
  const [quickAdding, setQuickAdding] = useState(false);

  const childrenMap = useMemo(() => {
    const map = new Map<string, SyllabusNodeDTO[]>();
    for (const n of allNodes) {
      if (n.parentId) {
        const arr = map.get(n.parentId) ?? [];
        arr.push(n);
        map.set(n.parentId, arr);
      }
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return map;
  }, [allNodes]);

  const nodeById = useMemo(
    () => new Map(allNodes.map((n) => [n.id, n])),
    [allNodes]
  );

  const folderIds = useMemo(() => {
    const ids: string[] = [];
    for (const r of rootNodes) {
      ids.push(r.id);
    }
    for (const n of allNodes) {
      if (n.depth > 0 && (childrenMap.get(n.id)?.length ?? 0) > 0) {
        ids.push(n.id);
      }
    }
    return ids;
  }, [rootNodes, allNodes, childrenMap]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const visibleIds = useMemo(() => {
    if (!trimmedQuery) return null;
    const set = new Set<string>();
    for (const n of allNodes) {
      if (n.title.toLowerCase().includes(trimmedQuery)) {
        set.add(n.id);
        let parentId = n.parentId;
        while (parentId) {
          set.add(parentId);
          parentId = nodeById.get(parentId)?.parentId ?? null;
        }
      }
    }
    return set;
  }, [trimmedQuery, allNodes, nodeById]);

  const totalTopics = useMemo(
    () => allNodes.filter((n) => n.depth > 0).length,
    [allNodes]
  );

  const totalHtmlFiles = useMemo(
    () => allNodes.reduce((acc, n) => acc + n.htmlFiles.length, 0),
    [allNodes]
  );

  const totalYoutubeItems = useMemo(
    () => allNodes.reduce((acc, n) => acc + n.youtubeItems.length, 0),
    [allNodes]
  );

  function toggleCollapse(id: string) {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleExpandAll() {
    setCollapsedIds(new Set());
  }

  function handleCollapseAll() {
    setCollapsedIds(new Set(folderIds));
  }

  async function handleQuickAddSubmit(
    e: React.FormEvent,
    parentId: string,
    rootId: string
  ) {
    e.preventDefault();
    const cleaned = quickAddTitle.trim();
    if (!cleaned || quickAdding) return;
    setQuickAdding(true);
    try {
      const newId = await onAddBranch(parentId, cleaned);
      setQuickAddTitle("");
      setAddingUnderId(null);
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        next.delete(parentId);
        return next;
      });
      if (newId) {
        onSelectNode(rootId, newId);
      }
    } finally {
      setQuickAdding(false);
    }
  }

  function renderSubtree(
    parentId: string,
    rootId: string,
    level: number
  ): React.ReactNode {
    const rawChildren = childrenMap.get(parentId) ?? [];
    const children = visibleIds
      ? rawChildren.filter((c) => visibleIds.has(c.id))
      : rawChildren;

    if (children.length === 0) return null;

    return (
      <ul
        className={`mt-1 space-y-0.5 ${
          level === 1
            ? "ml-3 pl-2.5 border-l-2 border-[#111111]"
            : "ml-3 pl-2.5 border-l border-[#D4D4D8]"
        }`}
      >
        {children.map((node) => {
          const nodeChildren = childrenMap.get(node.id) ?? [];
          const hasChildren = nodeChildren.length > 0;
          const isCollapsed = !trimmedQuery && collapsedIds.has(node.id);
          const isSelected = selectedBranchId === node.id;
          const isDone = node.computedProgress >= 100;
          const doneChunks = node.chunks.filter((c) => c.isCompleted).length;
          const watchedYt = node.youtubeItems.filter((v) => v.isCompleted).length;

          return (
            <li key={node.id} className="space-y-0.5">
              <div
                className={`group flex items-center justify-between gap-1.5 px-2 py-1.5 transition-colors ${
                  isSelected
                    ? "bg-[#111111] text-white"
                    : "hover:bg-[#F4F4F0] text-[#111111]"
                }`}
              >
                {/* Left: Chevron + Folder/File Icon + Full Readable Title */}
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCollapse(node.id);
                      }}
                      className={`p-0.5 transition-colors cursor-pointer shrink-0 ${
                        isSelected
                          ? "text-[#FACC15] hover:bg-white/10"
                          : "text-[#71717A] hover:text-[#111111] hover:bg-[#E4E4DF]"
                      }`}
                      aria-label={isCollapsed ? "Expand folder" : "Collapse folder"}
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ) : (
                    <span className="w-4 shrink-0" />
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectNode(rootId, node.id)}
                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    {hasChildren ? (
                      isCollapsed ? (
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
                      )
                    ) : isDone ? (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? "text-[#4ADE80]" : "text-[#16A34A]"
                        }`}
                      />
                    ) : (
                      <FileText
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? "text-[#FACC15]" : "text-[#A1A1AA]"
                        }`}
                      />
                    )}

                    <span
                      className={`text-xs truncate ${
                        isSelected || hasChildren ? "font-bold" : "font-medium"
                      }`}
                    >
                      {node.title}
                    </span>
                  </button>
                </div>

                {/* Right: Compact Metadata Pills + % + Quick Add */}
                <div className="flex items-center gap-1 shrink-0 font-mono text-[10px]">
                  {node.chunks.length > 0 && (
                    <span
                      title={`${doneChunks}/${node.chunks.length} chunks`}
                      className={`inline-flex items-center gap-0.5 px-1 py-0.2 ${
                        isSelected
                          ? "bg-white/15 text-zinc-100"
                          : "bg-[#F4F4F0] text-[#52525B]"
                      }`}
                    >
                      <Target className="w-2.5 h-2.5" />
                      {doneChunks}/{node.chunks.length}
                    </span>
                  )}

                  {node.htmlFiles.length > 0 && (
                    <span
                      title={`${node.htmlFiles.length} HTML file(s)`}
                      className={`inline-flex items-center gap-0.5 px-1 py-0.2 ${
                        isSelected
                          ? "bg-[#16A34A] text-white"
                          : "bg-[#ECFDF3] text-[#15803D]"
                      }`}
                    >
                      <FileCode2 className="w-2.5 h-2.5" />
                      {node.htmlFiles.length}
                    </span>
                  )}

                  {node.youtubeItems.length > 0 && (
                    <span
                      title={`${watchedYt}/${node.youtubeItems.length} YT watched`}
                      className={`inline-flex items-center gap-0.5 px-1 py-0.2 ${
                        isSelected
                          ? "bg-[#DC2626] text-white"
                          : "bg-[#FEF2F2] text-[#B91C1C]"
                      }`}
                    >
                      <Youtube className="w-2.5 h-2.5" />
                      {watchedYt}/{node.youtubeItems.length}
                    </span>
                  )}

                  <span
                    className={`w-7 text-right font-bold ${
                      isSelected
                        ? "text-[#FACC15]"
                        : isDone
                        ? "text-[#15803D]"
                        : "text-[#71717A]"
                    }`}
                  >
                    {node.computedProgress}%
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAddingUnderId(addingUnderId === node.id ? null : node.id);
                      setQuickAddTitle("");
                    }}
                    className={`p-0.5 transition-opacity cursor-pointer ${
                      isSelected
                        ? "text-white/80 hover:text-[#4ADE80]"
                        : "text-[#A1A1AA] opacity-60 group-hover:opacity-100 hover:text-[#111111]"
                    }`}
                    title={`Add subfolder under ${node.title}`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Inline Quick Add Subfolder Form */}
              {addingUnderId === node.id && (
                <form
                  onSubmit={(e) => void handleQuickAddSubmit(e, node.id, rootId)}
                  className="ml-6 flex items-center gap-1 py-1"
                >
                  <input
                    type="text"
                    value={quickAddTitle}
                    onChange={(e) => setQuickAddTitle(e.target.value)}
                    placeholder={`Subfolder inside ${node.title}...`}
                    className="input-minimal py-1 text-xs flex-1"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={quickAdding || !quickAddTitle.trim()}
                    className="btn-emerald-flat px-2 py-1 text-xs disabled:opacity-50"
                  >
                    {quickAdding ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingUnderId(null);
                      setQuickAddTitle("");
                    }}
                    className="btn-outline-ink px-1.5 py-1 text-xs"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </form>
              )}

              {hasChildren && !isCollapsed && renderSubtree(node.id, rootId, level + 1)}
            </li>
          );
        })}
      </ul>
    );
  }

  const displayedRoots = visibleIds
    ? rootNodes.filter((r) => visibleIds.has(r.id))
    : rootNodes;

  return (
    <aside className="card-crisp bg-white p-4 sm:p-5 space-y-3.5 h-fit lg:sticky lg:top-20">
      {/* Header & Controls */}
      <div className="space-y-2.5 pb-3 border-b border-[#E4E4DF]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#16A34A]">
            <GitBranch className="w-3.5 h-3.5" />
            {lang === "en" ? "SYLLABUS TREE MAP" : "সিলেবাস ট্রি ম্যাপ"}
          </span>
          <span className="badge-yellow text-[10px] font-mono px-2 py-0.5 border border-[#111111]">
            {totalTopics} {lang === "en" ? "branches" : "শাখা"}
          </span>
        </div>

        <p className="text-[11px] text-[#52525B] font-mono">
          {lang === "en"
            ? `${rootNodes.length} roots · ${totalTopics} topics · ${totalHtmlFiles} HTML · ${totalYoutubeItems} YT`
            : `${rootNodes.length}টি মূল বিষয় · ${totalTopics}টি টপিক · ${totalHtmlFiles}টি HTML · ${totalYoutubeItems}টি YT`}
        </p>

        <div className="flex items-center gap-1.5">
          {/* Clean Flex Search Input */}
          <div className="flex items-center gap-1.5 flex-1 min-w-0 border-1.5 border-[#111111] bg-white px-2 py-1 focus-within:border-[#16A34A]">
            <Search className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === "en" ? "Filter folders..." : "ফোল্ডার খুঁজুন..."
              }
              className="w-full bg-transparent text-xs text-[#111111] placeholder:text-[#A1A1AA] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-[#71717A] hover:text-[#111111] cursor-pointer shrink-0"
                aria-label="Clear filter"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExpandAll}
            className="btn-outline-ink px-2 py-1 text-[10px] font-mono shrink-0"
            title="Expand all folders"
          >
            <ChevronsUpDown className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCollapseAll}
            className="btn-outline-ink px-2 py-1 text-[10px] font-mono shrink-0"
            title="Collapse all folders"
          >
            <ChevronsDownUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible Folder-File Tree Body */}
      {displayedRoots.length === 0 ? (
        <div className="p-4 bg-[#FBFBF8] border border-dashed border-[#D4D4D8] text-center text-xs text-[#52525B]">
          No folders match <strong>&ldquo;{searchQuery}&rdquo;</strong>.
        </div>
      ) : (
        <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
          {displayedRoots.map((root) => {
            const childList = childrenMap.get(root.id) ?? [];
            const isCollapsed = !trimmedQuery && collapsedIds.has(root.id);
            const isRootSelected = selectedRootId === root.id;

            return (
              <div key={root.id} className="space-y-1">
                {/* Root Folder Row */}
                <div
                  className={`flex items-center justify-between gap-1.5 px-2 py-1.5 border transition-colors ${
                    isRootSelected
                      ? "bg-[#FBFBF8] border-[#111111]"
                      : "bg-white border-[#E4E4DF] hover:border-[#111111]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleCollapse(root.id)}
                      className="p-0.5 text-[#111111] hover:bg-[#E4E4DF] transition-colors cursor-pointer shrink-0"
                      aria-label={isCollapsed ? "Expand root folder" : "Collapse root folder"}
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleCollapse(root.id);
                        onSelectNode(
                          root.id,
                          selectedRootId === root.id ? selectedBranchId : null
                        );
                      }}
                      className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {isCollapsed ? (
                        <Folder className="w-3.5 h-3.5 text-[#111111] shrink-0" />
                      ) : (
                        <FolderOpen className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      )}
                      <span className="text-xs font-extrabold text-[#111111] truncate">
                        {root.title}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] text-[#52525B]">
                    <span>
                      {root.totalBranchesCount}t · {root.computedProgress}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAddingUnderId(addingUnderId === root.id ? null : root.id);
                        setQuickAddTitle("");
                      }}
                      className="p-0.5 border border-[#D4D4D8] text-[#111111] hover:border-[#111111] hover:bg-[#ECFDF3] cursor-pointer"
                      title={`Add topic under ${root.title}`}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Inline Add Branch Form under Root */}
                {addingUnderId === root.id && (
                  <form
                    onSubmit={(e) => void handleQuickAddSubmit(e, root.id, root.id)}
                    className="ml-4 flex items-center gap-1 py-1"
                  >
                    <input
                      type="text"
                      value={quickAddTitle}
                      onChange={(e) => setQuickAddTitle(e.target.value)}
                      placeholder={`Add branch to ${root.title}...`}
                      className="input-minimal py-1 text-xs flex-1 bg-white"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={quickAdding || !quickAddTitle.trim()}
                      className="btn-emerald-flat px-2 py-1 text-xs disabled:opacity-50"
                    >
                      {quickAdding ? (
                        <AlMuflihSpinner size="xs" invert />
                      ) : (
                        <Check className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingUnderId(null);
                        setQuickAddTitle("");
                      }}
                      className="btn-outline-ink px-1.5 py-1 text-xs"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </form>
                )}

                {/* Collapsible Children */}
                {!isCollapsed && (
                  childList.length > 0 ? (
                    renderSubtree(root.id, root.id, 1)
                  ) : (
                    <div className="ml-4 pl-2.5 border-l border-dashed border-[#D4D4D8] text-[11px] font-mono text-[#A1A1AA]">
                      {lang === "en" ? "empty — click + to add" : "খালি — + দিয়ে যোগ করুন"}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
