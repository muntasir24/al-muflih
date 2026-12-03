"use client";

import { useMemo } from "react";
import {
  GitBranch,
  FileCode2,
  FolderOpen,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type { SyllabusNodeDTO } from "@/lib/syllabus/types";

interface SyllabusTreeViewProps {
  rootNodes: SyllabusNodeDTO[];
  allNodes: SyllabusNodeDTO[];
  selectedRootId: string;
  selectedBranchId: string | null;
  onSelectNode: (rootId: string, branchId: string | null) => void;
}

export function SyllabusTreeView({
  rootNodes,
  allNodes,
  selectedRootId,
  selectedBranchId,
  onSelectNode,
}: SyllabusTreeViewProps) {
  const { lang } = useUiLanguage();

  const childrenMap = useMemo(() => {
    const map = new Map<string, SyllabusNodeDTO[]>();
    for (const n of allNodes) {
      if (n.parentId) {
        const arr = map.get(n.parentId) ?? [];
        arr.push(n);
        map.set(n.parentId, arr);
      }
    }
    return map;
  }, [allNodes]);

  const totalTopics = useMemo(
    () => allNodes.filter((n) => n.depth > 0).length,
    [allNodes]
  );

  const totalHtmlFiles = useMemo(
    () => allNodes.reduce((acc, n) => acc + n.htmlFiles.length, 0),
    [allNodes]
  );

  function renderSubtree(
    parentId: string,
    rootId: string,
    level: number
  ): React.ReactNode {
    const children = childrenMap.get(parentId) ?? [];
    if (children.length === 0) return null;

    return (
      <ul
        className={`space-y-1 ${
          level === 1
            ? "ml-3 pl-3 border-l-2 border-[#111111]"
            : "ml-3 pl-2.5 border-l border-[#D4D4D8]"
        }`}
      >
        {children.map((node) => {
          const isSelected = selectedBranchId === node.id;
          const isDone = node.computedProgress >= 100;
          return (
            <li key={node.id} className="space-y-1">
              <button
                type="button"
                onClick={() => onSelectNode(rootId, node.id)}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#111111] text-white font-bold"
                    : "hover:bg-[#F4F4F0] text-[#111111]"
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0 truncate">
                  {isDone ? (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? "text-[#4ADE80]" : "text-[#16A34A]"
                      }`}
                    />
                  ) : (
                    <Circle
                      className={`w-3 h-3 shrink-0 ${
                        isSelected ? "text-[#FACC15]" : "text-[#A1A1AA]"
                      }`}
                    />
                  )}
                  <span className="truncate">{node.title}</span>
                </span>

                <span className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                  {node.htmlFiles.length > 0 && (
                    <span
                      title={`${node.htmlFiles.length} HTML file(s)`}
                      className={`inline-flex items-center gap-0.5 px-1 py-0.2 ${
                        isSelected
                          ? "bg-[#16A34A] text-white"
                          : "bg-[#ECFDF3] text-[#15803D] border border-[#16A34A]"
                      }`}
                    >
                      <FileCode2 className="w-2.5 h-2.5" />
                      {node.htmlFiles.length}
                    </span>
                  )}
                  <span
                    className={
                      isSelected ? "text-[#FACC15]" : "text-[#52525B]"
                    }
                  >
                    {node.computedProgress}%
                  </span>
                </span>
              </button>
              {renderSubtree(node.id, rootId, level + 1)}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <aside className="card-crisp bg-white p-5 space-y-4 h-fit lg:sticky lg:top-20">
      <div className="pb-3 border-b border-[#E4E4DF]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#16A34A]">
            <GitBranch className="w-3.5 h-3.5" />
            {lang === "en" ? "SYLLABUS TREE MAP" : "সিলেবাস ট্রি ম্যাপ"}
          </span>
          <span className="text-[11px] font-mono font-bold text-[#111111]">
            {totalTopics} {lang === "en" ? "branches" : "শাখা"}
          </span>
        </div>
        <p className="text-[11px] text-[#52525B] mt-1">
          {lang === "en"
            ? `${rootNodes.length} roots · ${totalTopics} topics · ${totalHtmlFiles} HTML notes`
            : `${rootNodes.length}টি মূল বিষয় · ${totalTopics}টি টপিক · ${totalHtmlFiles}টি HTML নোট`}
        </p>
      </div>

      <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
        {rootNodes.map((root) => {
          const isRootActive =
            selectedRootId === root.id && selectedBranchId === null;
          const childList = childrenMap.get(root.id) ?? [];

          return (
            <div key={root.id} className="space-y-1.5">
              <button
                type="button"
                onClick={() => onSelectNode(root.id, null)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 border text-left transition-colors cursor-pointer ${
                  isRootActive
                    ? "bg-[#ECFDF3] border-[#16A34A] font-extrabold text-[#111111]"
                    : selectedRootId === root.id
                    ? "bg-[#FBFBF8] border-[#111111] font-bold text-[#111111]"
                    : "bg-white border-[#E4E4DF] hover:border-[#111111] font-bold text-[#111111]"
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs truncate">
                  <FolderOpen className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  <span className="truncate">{root.title}</span>
                </span>
                <span className="font-mono text-[10px] text-[#52525B] shrink-0">
                  {root.totalBranchesCount}t · {root.computedProgress}%
                </span>
              </button>

              {childList.length > 0 ? (
                renderSubtree(root.id, root.id, 1)
              ) : (
                <div className="ml-4 pl-2 border-l border-dashed border-[#D4D4D8] text-[11px] font-mono text-[#A1A1AA]">
                  {lang === "en" ? "empty — ready to grow" : "খালি — শাখা যোগ করুন"}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
