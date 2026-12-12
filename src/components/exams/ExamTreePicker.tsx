"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Search,
  X,
} from "lucide-react";
import { parseBookPageRange } from "@/lib/syllabus/types";
import type { ExamTreeNodeDTO } from "@/lib/exams/types";

interface ExamTreePickerProps {
  nodes: ExamTreeNodeDTO[];
  selectedNodeId: string | null;
  onSelect: (nodeId: string | null) => void;
  allowAllOption?: boolean;
  allOptionLabel?: string;
  placeholder?: string;
  compact?: boolean;
}

export function ExamTreePicker({
  nodes,
  selectedNodeId,
  onSelect,
  allowAllOption = false,
  allOptionLabel = "All Topics (Entire Syllabus)",
  placeholder = "Select topic / chapter...",
  compact = false,
}: ExamTreePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const childrenMap = useMemo(() => {
    const map = new Map<string, ExamTreeNodeDTO[]>();
    for (const n of nodes) {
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
  }, [nodes]);

  const roots = useMemo(
    () =>
      nodes
        .filter((n) => n.depth === 0)
        .sort((a, b) => {
          if (a.subjectCode === "departmental" && b.subjectCode !== "departmental")
            return 1;
          if (b.subjectCode === "departmental" && a.subjectCode !== "departmental")
            return -1;
          return a.sortOrder - b.sortOrder;
        }),
    [nodes]
  );

  // Aggregate descendant MCQ count per node for quick visibility
  const subtreeMcqCount = useMemo(() => {
    const memo = new Map<string, number>();
    const calc = (id: string): number => {
      if (memo.has(id)) return memo.get(id)!;
      const self = nodeMap.get(id)?.mcqCount ?? 0;
      const kids = childrenMap.get(id) ?? [];
      let total = self;
      for (const k of kids) total += calc(k.id);
      memo.set(id, total);
      return total;
    };
    for (const n of nodes) calc(n.id);
    return memo;
  }, [nodes, nodeMap, childrenMap]);

  const selectedLabel = useMemo(() => {
    if (!selectedNodeId) return allowAllOption ? allOptionLabel : placeholder;
    const parts: string[] = [];
    let cur = nodeMap.get(selectedNodeId);
    let guard = 0;
    while (cur && guard < 6) {
      parts.unshift(cur.title);
      cur = cur.parentId ? nodeMap.get(cur.parentId) : undefined;
      guard += 1;
    }
    return parts.join(" › ") || placeholder;
  }, [selectedNodeId, nodeMap, allowAllOption, allOptionLabel, placeholder]);

  const trimmed = query.trim().toLowerCase();
  const visibleIds = useMemo(() => {
    if (!trimmed) return null;
    const set = new Set<string>();
    for (const n of nodes) {
      const hay = `${n.title} ${n.bookPage ?? ""} ${n.subjectCode}`.toLowerCase();
      if (hay.includes(trimmed)) {
        set.add(n.id);
        let pid = n.parentId;
        while (pid) {
          set.add(pid);
          pid = nodeMap.get(pid)?.parentId ?? null;
        }
      }
    }
    return set;
  }, [trimmed, nodes, nodeMap]);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function renderNode(node: ExamTreeNodeDTO, depth: number) {
    if (visibleIds && !visibleIds.has(node.id)) return null;
    const kids = childrenMap.get(node.id) ?? [];
    const hasKids = kids.length > 0;
    const isExpanded = Boolean(trimmed) || expandedIds.has(node.id);
    const isSelected = selectedNodeId === node.id;
    const count = subtreeMcqCount.get(node.id) ?? 0;
    const pageInfo =
      node.subjectCode !== "departmental"
        ? parseBookPageRange(node.bookPage)
        : null;

    return (
      <div key={node.id}>
        <div
          className={`flex items-center gap-1.5 py-1.5 pr-2 text-xs transition-colors ${
            isSelected
              ? "bg-[#ECFDF3] font-bold text-[#15803D]"
              : "hover:bg-[#FBFBF8] text-[#111111]"
          }`}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
        >
          {hasKids ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(node.id);
              }}
              className="p-0.5 text-[#52525B] hover:text-[#111111] cursor-pointer shrink-0"
              aria-label="Toggle folder"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          <button
            type="button"
            onClick={() => {
              onSelect(node.id);
              setOpen(false);
            }}
            className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              {hasKids ? (
                isExpanded ? (
                  <FolderOpen className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                ) : (
                  <Folder className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
                )
              ) : null}
              <span className="truncate font-bangla">{node.title}</span>
            </span>

            <span className="inline-flex items-center gap-1 shrink-0 font-mono text-[10px]">
              {pageInfo && (
                <span className="px-1 py-0.2 bg-[#F4F4F0] text-[#52525B]">
                  {pageInfo.label}
                </span>
              )}
              {count > 0 && (
                <span className="px-1.5 py-0.2 bg-[#FEF9C3] border border-[#111111] font-bold text-[#111111]">
                  {count}Q
                </span>
              )}
            </span>
          </button>
        </div>

        {hasKids && isExpanded && (
          <div>{kids.map((k) => renderNode(k, depth + 1))}</div>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 bg-white border-1.5 border-[#111111] text-left cursor-pointer hover:bg-[#FBFBF8] transition-colors ${
          compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs sm:text-sm"
        }`}
      >
        <span className="truncate font-semibold text-[#111111] font-bangla">
          {selectedLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#52525B] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-40 mt-1 w-full min-w-[280px] max-h-80 overflow-hidden bg-white border-2 border-[#111111] shadow-[4px_4px_0_#111111] flex flex-col">
          <div className="p-2 border-b border-[#E4E4DF] flex items-center gap-1.5 bg-[#FBFBF8]">
            <Search className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topic, বাংলা, or page..."
              className="flex-1 text-xs bg-transparent outline-none text-[#111111]"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-[#52525B] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="overflow-y-auto divide-y divide-[#F4F4F0]">
            {allowAllOption && (
              <button
                type="button"
                onClick={() => {
                  onSelect(null);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs font-bold cursor-pointer ${
                  selectedNodeId === null
                    ? "bg-[#ECFDF3] text-[#15803D]"
                    : "hover:bg-[#FBFBF8] text-[#111111]"
                }`}
              >
                {allOptionLabel}
              </button>
            )}
            {roots.map((r) => renderNode(r, 0))}
          </div>
        </div>
      )}
    </div>
  );
}
