"use client";

import { useRef, useState } from "react";
import {
  FileCode2,
  Upload,
  Eye,
  ExternalLink,
  Trash2,
  Target,
  CheckSquare,
  Square,
  Pencil,
  Check,
  X,
  Plus,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  TARGET_UNIT_LABELS,
  type StudyScoringRules,
  type SyllabusNodeDTO,
  type TargetUnit,
} from "@/lib/syllabus/types";

interface TopicDetailPanelProps {
  node: SyllabusNodeDTO;
  childBranches: SyllabusNodeDTO[];
  scoringRules: StudyScoringRules;
  onRenameNode: (nodeId: string, title: string) => Promise<void>;
  onDeleteNode: (nodeId: string) => Promise<void>;
  onAddSubBranch: (parentId: string, title: string) => Promise<string | null>;
  onSelectBranch: (branchId: string) => void;
  onUpdateTarget: (
    nodeId: string,
    targetCount: number,
    targetUnit: TargetUnit
  ) => Promise<void>;
  onToggleChunk: (chunkId: string, isCompleted: boolean) => Promise<void>;
  onRenameChunk: (chunkId: string, title: string) => Promise<void>;
  onUploadHtml: (nodeId: string, file: File) => Promise<void>;
  onDeleteHtml: (fileId: string) => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function TopicDetailPanel({
  node,
  childBranches,
  scoringRules,
  onRenameNode,
  onDeleteNode,
  onAddSubBranch,
  onSelectBranch,
  onUpdateTarget,
  onToggleChunk,
  onRenameChunk,
  onUploadHtml,
  onDeleteHtml,
}: TopicDetailPanelProps) {
  const { lang } = useUiLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(node.title);

  const [targetNum, setTargetNum] = useState<string>(
    node.targetCount > 0 ? String(node.targetCount) : "4"
  );
  const [targetUnit, setTargetUnit] = useState<TargetUnit>(
    node.targetUnit || "parts"
  );
  const [savingTarget, setSavingTarget] = useState(false);

  const [editingChunkId, setEditingChunkId] = useState<string | null>(null);
  const [chunkTitleDraft, setChunkTitleDraft] = useState("");
  const [busyChunkId, setBusyChunkId] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [subBranchName, setSubBranchName] = useState("");
  const [addingSub, setAddingSub] = useState(false);

  // Built-in HTML reader modal state
  const [readerFile, setReaderFile] = useState<{
    id: string;
    fileName: string;
    htmlContent: string;
  } | null>(null);
  const [loadingReaderId, setLoadingReaderId] = useState<string | null>(null);

  const doneChunks = node.chunks.filter((c) => c.isCompleted).length;

  async function handleSaveTitle() {
    const cleaned = titleDraft.trim();
    if (!cleaned || cleaned === node.title) {
      setEditingTitle(false);
      return;
    }
    await onRenameNode(node.id, cleaned);
    setEditingTitle(false);
  }

  async function handleApplyTarget(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Math.max(0, Math.min(50, Math.round(Number(targetNum) || 0)));
    setSavingTarget(true);
    try {
      await onUpdateTarget(node.id, parsed, targetUnit);
    } finally {
      setSavingTarget(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!/\.html?$/i.test(file.name)) {
          setUploadError("Please select .html or .htm files only.");
          continue;
        }
        await onUploadHtml(node.id, file);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload HTML file."
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleOpenReader(fileId: string) {
    setLoadingReaderId(fileId);
    try {
      const res = await fetch(`/api/syllabus/files/${fileId}?format=json`);
      if (!res.ok) throw new Error("Failed to load HTML file");
      const data = (await res.json()) as {
        id: string;
        fileName: string;
        htmlContent: string;
      };
      setReaderFile(data);
    } finally {
      setLoadingReaderId(null);
    }
  }

  async function handleAddSub(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = subBranchName.trim();
    if (!cleaned || addingSub) return;
    setAddingSub(true);
    try {
      await onAddSubBranch(node.id, cleaned);
      setSubBranchName("");
    } finally {
      setAddingSub(false);
    }
  }

  return (
    <div className="card-crisp bg-white p-5 sm:p-6 space-y-6">
      {/* Header: Title, progress, edit/delete */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
        <div className="min-w-0 flex-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#16A34A] font-bold">
            {node.subjectCode.toUpperCase()} • BRANCH DETAIL
          </span>

          {editingTitle ? (
            <div className="mt-1 flex items-center gap-2">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="input-minimal py-1 text-sm font-bold max-w-xs"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSaveTitle}
                className="btn-emerald-flat px-2.5 py-1.5 text-xs"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(node.title);
                  setEditingTitle(false);
                }}
                className="btn-outline-ink px-2.5 py-1.5 text-xs"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-extrabold text-[#111111]">
                {node.title}
              </h3>
              <span className="badge-yellow text-[11px] font-mono px-2 py-0.5 border border-[#111111]">
                {node.computedProgress}% DONE
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTitleDraft(node.title);
              setEditingTitle(true);
            }}
            className="btn-outline-ink px-2.5 py-1.5 text-xs"
            title="Rename branch"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{lang === "en" ? "Edit" : "এডিট"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  `Delete "${node.title}" and all its chunks & HTML files?`
                )
              ) {
                void onDeleteNode(node.id);
              }
            }}
            className="px-2.5 py-1.5 text-xs font-bold border-1.5 border-[#DC2626] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1"
            title="Delete branch"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SECTION A: Target Box & Auto-Subdivided Small Target Chunks */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Target className="w-4 h-4 text-[#16A34A]" />
            <h4 className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#111111]">
              {lang === "en"
                ? "Target Box & Auto-Subdivided Chunks"
                : "টার্গেট বক্স ও অটো-ডিভাইডেড চাঙ্কস"}
            </h4>
          </div>
          {node.chunks.length > 0 && (
            <span className="text-xs font-mono font-bold text-[#15803D]">
              {doneChunks}/{node.chunks.length}{" "}
              {TARGET_UNIT_LABELS[node.targetUnit || "parts"].plural} (+
              {scoringRules.chunkDonePoints} pts each)
            </span>
          )}
        </div>

        <form
          onSubmit={handleApplyTarget}
          className="p-3.5 bg-[#FBFBF8] border-1.5 border-[#111111] flex flex-wrap items-end gap-3"
        >
          <div className="w-28">
            <label className="block text-[10px] font-mono uppercase text-[#52525B] font-bold mb-1">
              Target Number
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={targetNum}
              onChange={(e) => setTargetNum(e.target.value)}
              className="input-minimal py-1.5 font-mono font-bold text-sm"
            />
          </div>

          <div className="w-36">
            <label className="block text-[10px] font-mono uppercase text-[#52525B] font-bold mb-1">
              Unit
            </label>
            <select
              value={targetUnit}
              onChange={(e) => setTargetUnit(e.target.value as TargetUnit)}
              className="input-minimal py-1.5 text-xs font-bold"
            >
              <option value="parts">Parts</option>
              <option value="sessions">Sessions</option>
              <option value="hours">Hours</option>
              <option value="days">Days</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={savingTarget}
            className="btn-emerald-flat px-4 py-2 text-xs disabled:opacity-60"
          >
            {savingTarget ? (
              <AlMuflihSpinner size="xs" invert />
            ) : (
              <Target className="w-3.5 h-3.5" />
            )}
            <span>
              {node.chunks.length > 0 ? "Update Chunks" : "Split Into Chunks"}
            </span>
          </button>

          <p className="text-[11px] text-[#52525B] flex-1 min-w-[180px]">
            Enter how many parts/sessions/hours/days <strong>{node.title}</strong>{" "}
            needs — it auto-creates clickable target chunks below.
          </p>
        </form>

        {node.chunks.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {node.chunks.map((chunk) => {
              const isBusy = busyChunkId === chunk.id;
              const isEditing = editingChunkId === chunk.id;

              return (
                <div
                  key={chunk.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 border-1.5 transition-colors ${
                    chunk.isCompleted
                      ? "bg-[#ECFDF3] border-[#16A34A]"
                      : "bg-white border-[#111111]"
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={chunkTitleDraft}
                        onChange={(e) => setChunkTitleDraft(e.target.value)}
                        className="input-minimal py-0.5 text-xs flex-1"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (chunkTitleDraft.trim()) {
                            await onRenameChunk(chunk.id, chunkTitleDraft.trim());
                          }
                          setEditingChunkId(null);
                        }}
                        className="p-1 text-[#16A34A] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingChunkId(null)}
                        className="p-1 text-[#52525B] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyChunkId(chunk.id);
                          try {
                            await onToggleChunk(chunk.id, !chunk.isCompleted);
                          } finally {
                            setBusyChunkId(null);
                          }
                        }}
                        className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {chunk.isCompleted ? (
                          <CheckSquare className="w-4 h-4 text-[#16A34A] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-[#111111] shrink-0" />
                        )}
                        <span
                          className={`text-xs font-bold truncate ${
                            chunk.isCompleted
                              ? "line-through text-[#15803D]"
                              : "text-[#111111]"
                          }`}
                        >
                          {chunk.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {chunk.completedDate && (
                          <span className="text-[10px] font-mono text-[#15803D]">
                            {chunk.completedDate.slice(5)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingChunkId(chunk.id);
                            setChunkTitleDraft(chunk.title);
                          }}
                          className="p-1 text-[#52525B] hover:text-[#111111] cursor-pointer"
                          title="Rename chunk"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION B: HTML Study Files Upload & Built-In Reader */}
      <div className="pt-5 border-t border-[#E4E4DF] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <FileCode2 className="w-4 h-4 text-[#16A34A]" />
            <h4 className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#111111]">
              {lang === "en"
                ? `Study HTML Files (${node.htmlFiles.length})`
                : `স্টাডি HTML ফাইলসমূহ (${node.htmlFiles.length})`}
            </h4>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,.htm,text/html"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="btn-primary px-3.5 py-1.5 text-xs disabled:opacity-60"
            >
              {uploading ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>
                {uploading ? "Uploading..." : "Upload .html File"}
              </span>
            </button>
          </div>
        </div>

        {uploadError && (
          <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626] text-xs font-semibold text-[#B91C1C]">
            {uploadError}
          </div>
        )}

        {node.htmlFiles.length === 0 ? (
          <div className="p-4 bg-[#FBFBF8] border border-dashed border-[#D4D4D8] text-xs text-[#52525B]">
            No HTML notes uploaded for <strong>{node.title}</strong> yet. Upload{" "}
            <code className="font-mono text-[#111111]">index.html</code> or{" "}
            <code className="font-mono text-[#111111]">karok.html</code> (up to 2 MB
            each) to read &amp; revise anytime (+{scoringRules.htmlUploadBonus} pts).
          </div>
        ) : (
          <div className="space-y-2">
            {node.htmlFiles.map((file) => (
              <div
                key={file.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-1.5 border-[#111111] bg-[#FBFBF8]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileCode2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-[#111111] truncate">
                      {file.fileName}
                    </div>
                    <div className="text-[10px] font-mono text-[#52525B]">
                      {formatBytes(file.fileSize)} · uploaded {file.uploadedDate}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={loadingReaderId === file.id}
                    onClick={() => handleOpenReader(file.id)}
                    className="btn-emerald-flat px-2.5 py-1 text-[11px]"
                  >
                    {loadingReaderId === file.id ? (
                      <AlMuflihSpinner size="xs" invert />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>Read</span>
                  </button>
                  <a
                    href={`/api/syllabus/files/${file.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline-ink px-2.5 py-1 text-[11px]"
                    title="Open in new tab"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${file.fileName}"?`)) {
                        void onDeleteHtml(file.id);
                      }
                    }}
                    className="p-1.5 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                    title="Delete HTML file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION C: Nested Sub-Branches (Optional deeper nesting) */}
      <div className="pt-5 border-t border-[#E4E4DF] space-y-3">
        <div className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#52525B]">
          Sub-Branches under {node.title} ({childBranches.length})
        </div>

        {childBranches.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {childBranches.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => onSelectBranch(child.id)}
                className="px-3 py-1.5 text-xs font-bold border-1.5 border-[#111111] bg-white hover:bg-[#ECFDF3] cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>{child.title}</span>
                <span className="font-mono text-[10px] text-[#16A34A]">
                  {child.computedProgress}%
                </span>
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleAddSub} className="flex gap-2 max-w-md">
          <input
            type="text"
            value={subBranchName}
            onChange={(e) => setSubBranchName(e.target.value)}
            placeholder={`Add sub-branch under ${node.title}...`}
            className="input-minimal py-1.5 text-xs"
          />
          <button
            type="submit"
            disabled={addingSub || !subBranchName.trim()}
            className="btn-outline-ink px-3 py-1.5 text-xs shrink-0 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>
      </div>

      {/* Built-in Sandboxed HTML Reader Modal */}
      {readerFile && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl h-[88vh] bg-white border-2 border-[#111111] shadow-[6px_6px_0px_#111111] flex flex-col overflow-hidden">
            <div className="bg-[#111111] text-white px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileCode2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                <span className="text-xs font-mono font-bold truncate">
                  {node.title} / {readerFile.fileName}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/syllabus/files/${readerFile.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold bg-[#16A34A] text-white hover:bg-[#15803D]"
                >
                  <ExternalLink className="w-3 h-3" />
                  New Tab
                </a>
                <button
                  type="button"
                  onClick={() => setReaderFile(null)}
                  className="p-1 text-white hover:text-[#FACC15] cursor-pointer"
                  aria-label="Close HTML Reader"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              title={readerFile.fileName}
              srcDoc={readerFile.htmlContent}
              sandbox="allow-scripts allow-forms"
              className="w-full flex-1 bg-white border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
