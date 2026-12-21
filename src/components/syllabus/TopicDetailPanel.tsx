"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FileCode2,
  Upload,
  Eye,
  ExternalLink,
  Trash2,
  CheckSquare,
  Square,
  Pencil,
  Check,
  X,
  Plus,
  Youtube,
  Play,
  ListVideo,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  FolderOpen,
  BookOpen,
  Award,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import {
  parseBookPageRange,
  type StudyScoringRules,
  type SyllabusNodeDTO,
  type SyllabusYoutubeItemDTO,
} from "@/lib/syllabus/types";

interface TopicDetailPanelProps {
  node: SyllabusNodeDTO;
  breadcrumbNodes: SyllabusNodeDTO[];
  childBranches: SyllabusNodeDTO[];
  scoringRules: StudyScoringRules;
  onRenameNode: (nodeId: string, title: string) => Promise<void>;
  onDeleteNode: (nodeId: string) => Promise<void>;
  onAddSubBranch: (parentId: string, title: string) => Promise<string | null>;
  onSelectBranch: (branchId: string) => void;
  onToggleNodeDone: (nodeId: string, done: boolean) => Promise<void>;
  onUpdateNodeMeta: (
    nodeId: string,
    patch: {
      priority?: SyllabusNodeDTO["priority"];
      marksWeight?: number;
      bookPage?: string | null;
      notesMd?: string | null;
    }
  ) => Promise<void>;
  onUploadHtml: (nodeId: string, file: File) => Promise<void>;
  onDeleteHtml: (fileId: string) => Promise<void>;
  onAddYoutube: (
    nodeId: string,
    url: string
  ) => Promise<{ kind: "playlist" | "video"; addedCount: number; label: string }>;
  onToggleYoutube: (itemId: string, isCompleted: boolean) => Promise<void>;
  onDeleteYoutube: (itemId: string, scope?: "single" | "playlist") => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function TopicDetailPanel({
  node,
  breadcrumbNodes,
  childBranches,
  scoringRules,
  onRenameNode,
  onDeleteNode,
  onAddSubBranch,
  onSelectBranch,
  onToggleNodeDone,
  onUpdateNodeMeta,
  onUploadHtml,
  onDeleteHtml,
  onAddYoutube,
  onToggleYoutube,
  onDeleteYoutube,
}: TopicDetailPanelProps) {
  const { lang } = useUiLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(node.title);
  const [togglingDone, setTogglingDone] = useState(false);
  const initialPageRange = parseBookPageRange(node.bookPage);
  const [editingMeta, setEditingMeta] = useState(false);
  const [pageFromDraft, setPageFromDraft] = useState(initialPageRange?.from ?? "");
  const [pageToDraft, setPageToDraft] = useState(initialPageRange?.to ?? "");
  const [marksDraft, setMarksDraft] = useState(String(node.marksWeight ?? 0));
  const [savingMeta, setSavingMeta] = useState(false);

  const isLeafChapter = childBranches.length === 0;
  const isChapterDone = node.status === "completed" || node.computedProgress >= 100;

  async function handleToggleDoneClick() {
    if (togglingDone) return;
    setTogglingDone(true);
    try {
      await onToggleNodeDone(node.id, !isChapterDone);
    } finally {
      setTogglingDone(false);
    }
  }

  async function handleSaveMeta(e: React.FormEvent) {
    e.preventDefault();
    if (savingMeta) return;
    setSavingMeta(true);
    try {
      const parsedMarks = Math.max(0, Math.min(200, Number(marksDraft) || 0));
      const cleanFrom = pageFromDraft.trim();
      const cleanTo = pageToDraft.trim();
      const combinedPage =
        cleanFrom && cleanTo && cleanTo !== cleanFrom
          ? `${cleanFrom}-${cleanTo}`
          : cleanFrom || cleanTo || null;
      await onUpdateNodeMeta(node.id, {
        bookPage: combinedPage,
        marksWeight: parsedMarks,
      });
      setEditingMeta(false);
    } finally {
      setSavingMeta(false);
    }
  }

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // YouTube upload / playlist sync state
  const [ytUrl, setYtUrl] = useState("");
  const [addingYt, setAddingYt] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);
  const [ytNotice, setYtNotice] = useState<string | null>(null);
  const [busyYtId, setBusyYtId] = useState<string | null>(null);
  const [syncingPlaylistId, setSyncingPlaylistId] = useState<string | null>(null);
  const [collapsedPlaylists, setCollapsedPlaylists] = useState<Set<string>>(
    () => new Set()
  );
  const [activePlayerVideo, setActivePlayerVideo] =
    useState<SyllabusYoutubeItemDTO | null>(null);

  const [subBranchName, setSubBranchName] = useState("");
  const [addingSub, setAddingSub] = useState(false);

  // Built-in HTML reader modal state
  const [readerFile, setReaderFile] = useState<{
    id: string;
    fileName: string;
    htmlContent: string;
  } | null>(null);
  const [loadingReaderId, setLoadingReaderId] = useState<string | null>(null);

  // Group YouTube items into collapsible playlists + standalone single videos
  const { playlistGroups, singleVideos, watchedYtCount } = useMemo(() => {
    const groupsMap = new Map<
      string,
      {
        playlistId: string;
        playlistTitle: string;
        channelTitle: string | null;
        videos: SyllabusYoutubeItemDTO[];
      }
    >();
    const singles: SyllabusYoutubeItemDTO[] = [];
    let watched = 0;

    for (const item of node.youtubeItems) {
      if (item.isCompleted) watched += 1;
      if (item.sourceType === "playlist" && item.youtubePlaylistId) {
        const existing = groupsMap.get(item.youtubePlaylistId);
        if (existing) {
          existing.videos.push(item);
        } else {
          groupsMap.set(item.youtubePlaylistId, {
            playlistId: item.youtubePlaylistId,
            playlistTitle:
              item.playlistTitle || `Playlist (${item.youtubePlaylistId})`,
            channelTitle: item.channelTitle,
            videos: [item],
          });
        }
      } else {
        singles.push(item);
      }
    }

    for (const g of groupsMap.values()) {
      g.videos.sort((a, b) => a.position - b.position);
    }

    return {
      playlistGroups: Array.from(groupsMap.values()),
      singleVideos: singles,
      watchedYtCount: watched,
    };
  }, [node.youtubeItems]);

  async function handleSaveTitle() {
    const cleaned = titleDraft.trim();
    if (!cleaned || cleaned === node.title) {
      setEditingTitle(false);
      return;
    }
    await onRenameNode(node.id, cleaned);
    setEditingTitle(false);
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

  async function handleAddYoutubeSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = ytUrl.trim();
    if (!cleaned || addingYt) return;
    setYtError(null);
    setYtNotice(null);
    setAddingYt(true);
    try {
      const result = await onAddYoutube(node.id, cleaned);
      setYtUrl("");
      if (result.kind === "playlist") {
        setYtNotice(
          `Fetched ${result.addedCount} video${
            result.addedCount === 1 ? "" : "s"
          } from playlist "${result.label}".`
        );
      } else {
        setYtNotice(`Added video "${result.label}".`);
      }
    } catch (err) {
      setYtError(
        err instanceof Error ? err.message : "Failed to fetch YouTube link."
      );
    } finally {
      setAddingYt(false);
    }
  }

  async function handleSyncPlaylist(playlistId: string) {
    if (syncingPlaylistId) return;
    setYtError(null);
    setYtNotice(null);
    setSyncingPlaylistId(playlistId);
    try {
      const result = await onAddYoutube(
        node.id,
        `https://www.youtube.com/playlist?list=${playlistId}`
      );
      setYtNotice(
        `Synced ${result.addedCount} videos in "${result.label}".`
      );
    } catch (err) {
      setYtError(
        err instanceof Error ? err.message : "Failed to re-sync playlist."
      );
    } finally {
      setSyncingPlaylistId(null);
    }
  }

  function togglePlaylistCollapse(playlistId: string) {
    setCollapsedPlaylists((prev) => {
      const next = new Set(prev);
      if (next.has(playlistId)) {
        next.delete(playlistId);
      } else {
        next.add(playlistId);
      }
      return next;
    });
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

  // Keep player modal's watched state in sync with live node.youtubeItems
  const livePlayerVideo = activePlayerVideo
    ? node.youtubeItems.find((v) => v.id === activePlayerVideo.id) ??
      activePlayerVideo
    : null;

  return (
    <div className="card-crisp bg-white p-5 sm:p-6 space-y-6">
      {/* Header: Breadcrumb, Title, Progress, Edit/Delete */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E4DF]">
        <div className="min-w-0 flex-1">
          {/* Breadcrumb path */}
          <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono text-[#52525B] mb-1">
            <FolderOpen className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
            {breadcrumbNodes.map((crumb, idx) => {
              const isLast = idx === breadcrumbNodes.length - 1;
              return (
                <span key={crumb.id} className="inline-flex items-center gap-1">
                  {idx > 0 && <ChevronRight className="w-3 h-3 text-[#A1A1AA]" />}
                  {isLast || crumb.depth === 0 ? (
                    <span
                      className={
                        isLast
                          ? "font-bold text-[#16A34A]"
                          : "font-semibold text-[#52525B]"
                      }
                    >
                      {crumb.title}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectBranch(crumb.id)}
                      className="hover:underline hover:text-[#111111] cursor-pointer"
                    >
                      {crumb.title}
                    </button>
                  )}
                </span>
              );
            })}
          </div>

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
                  `Delete "${node.title}" and all its HTML files & YouTube links?`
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

      {/* BCS Preli Digest Book Page, Marks Rank & Quick Tick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-[#FBFBF8] border border-[#E4E4DF]">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
          {(() => {
            const pageInfo = parseBookPageRange(node.bookPage);
            if (!pageInfo) return null;
            return (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#111111] font-bold text-[#111111]">
                <BookOpen className="w-3 h-3 text-[#16A34A]" />
                {pageInfo.label}
                {pageInfo.pageCount !== null && (
                  <span className="text-[#52525B] font-normal">
                    ({pageInfo.pageCount}p)
                  </span>
                )}
              </span>
            );
          })()}
          {node.effectiveMarks > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FEF9C3] border border-[#111111] font-bold text-[#111111]">
              <Award className="w-3 h-3 text-[#854D0E]" />
              {node.effectiveMarks} Marks
            </span>
          )}

        </div>

        <div className="flex items-center gap-1.5">
          {isLeafChapter && (
            <button
              type="button"
              onClick={() => void handleToggleDoneClick()}
              disabled={togglingDone}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold border-1.5 border-[#111111] cursor-pointer transition-colors ${
                isChapterDone
                  ? "bg-[#16A34A] text-white hover:bg-[#15803D]"
                  : "bg-white text-[#111111] hover:bg-[#ECFDF3]"
              }`}
            >
              {togglingDone ? (
                <AlMuflihSpinner size="xs" invert={isChapterDone} />
              ) : isChapterDone ? (
                <CheckSquare className="w-3.5 h-3.5" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              <span>
                {isChapterDone
                  ? lang === "en"
                    ? "Chapter Read ✓"
                    : "পড়া সম্পন্ন ✓"
                  : lang === "en"
                  ? "Tick Chapter Read"
                  : "পড়া সম্পন্ন টিক দিন"}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const r = parseBookPageRange(node.bookPage);
              setPageFromDraft(r?.from ?? "");
              setPageToDraft(r?.to ?? "");
              setMarksDraft(String(node.marksWeight ?? 0));
              setEditingMeta((prev) => !prev);
            }}
            className="btn-outline-ink px-2 py-1 text-[11px] font-mono"
            title="Edit book page and marks weight"
          >
            {editingMeta ? "Close" : "Page / Marks"}
          </button>
        </div>
      </div>

      {editingMeta && (
        <form
          onSubmit={(e) => void handleSaveMeta(e)}
          className="p-3 bg-white border-1.5 border-[#111111] grid grid-cols-2 sm:grid-cols-4 gap-2 items-end text-xs"
        >
          <label className="space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
              Page From
            </span>
            <input
              type="text"
              value={pageFromDraft}
              onChange={(e) => setPageFromDraft(e.target.value)}
              placeholder="e.g. 03"
              className="input-minimal py-1 text-xs w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
              Page To
            </span>
            <input
              type="text"
              value={pageToDraft}
              onChange={(e) => setPageToDraft(e.target.value)}
              placeholder="e.g. 04"
              className="input-minimal py-1 text-xs w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
              Marks Weight
            </span>
            <input
              type="number"
              min={0}
              max={200}
              value={marksDraft}
              onChange={(e) => setMarksDraft(e.target.value)}
              className="input-minimal py-1 text-xs w-full"
            />
          </label>
          <button
            type="submit"
            disabled={savingMeta}
            className="btn-emerald-flat py-1.5 px-3 text-xs font-bold"
          >
            {savingMeta ? <AlMuflihSpinner size="xs" invert /> : "Save"}
          </button>
        </form>
      )}

      {/* Optional Key Sub-Topics / Scope from Syllabus Blueprint */}
      {node.notesMd && (
        <div className="px-3.5 py-2.5 bg-[#FBFBF8] border-l-4 border-[#16A34A] text-xs text-[#3F3F46] leading-relaxed">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#15803D] block mb-0.5">
            {lang === "en" ? "Key Sub-Topics & Exam Focus" : "মূল উপ-বিষয় ও পরীক্ষার ফোকাস"}
          </span>
          {node.notesMd}
        </div>
      )}

      {/* Scientific Constitution Engine Deep-Link for Digest pp. 443–469 */}
      {(() => {
        const lowerTitle = node.title.toLowerCase();
        const pageBounds = parseBookPageRange(node.bookPage);
        const pageStart = pageBounds ? Number.parseInt(pageBounds.from, 10) : NaN;
        const pageEnd = pageBounds?.to
          ? Number.parseInt(pageBounds.to, 10)
          : pageStart;
        const overlapsConst =
          Number.isFinite(pageStart) &&
          Number.isFinite(pageEnd) &&
          pageStart <= 469 &&
          pageEnd >= 443;
        const isConstNode =
          overlapsConst ||
          lowerTitle.includes("সংবিধান") ||
          lowerTitle.includes("সরকার ব্যবস্থা") ||
          lowerTitle.includes("মৌলিক অধিকার") ||
          lowerTitle.includes("নির্বাহী বিভাগ") ||
          lowerTitle.includes("আইন সভা") ||
          lowerTitle.includes("বিচার বিভাগ");
        if (!isConstNode) return null;
        return (
          <Link
            href="/constitution"
            className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#16A34A] bg-[#ECFDF3] px-3.5 py-2.5 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7] transition-colors"
          >
            <span>
              ★ Open Scientific Constitution Lab (/constitution) — 4-Block Palace, FSRS &amp; 2026 Verdicts
            </span>
            <span className="font-mono underline">Launch →</span>
          </Link>
        );
      })()}

      {/* SECTION B: Study Notes (HTML Files + YouTube Videos / Playlists) */}
      <div className="pt-5 border-t border-[#E4E4DF] space-y-6">
        {/* B1: HTML Study Files Upload & Built-In Reader */}
        <div className="space-y-3">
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
                <span>{uploading ? "Uploading..." : "Upload .html File"}</span>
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

        {/* B2: YouTube Link Upload (Auto-detects Single Video OR Full Playlist) */}
        <div className="pt-5 border-t border-[#E4E4DF] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Youtube className="w-4 h-4 text-[#DC2626]" />
              <h4 className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#111111]">
                {lang === "en"
                  ? `YouTube Lectures & Playlists (${node.youtubeItems.length})`
                  : `ইউটিউব ভিডিও ও প্লেলিস্ট (${node.youtubeItems.length})`}
              </h4>
            </div>
            {node.youtubeItems.length > 0 && (
              <span className="text-[11px] font-mono font-bold text-[#15803D]">
                {watchedYtCount}/{node.youtubeItems.length} watched
              </span>
            )}
          </div>

          <form
            onSubmit={handleAddYoutubeSubmit}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={ytUrl}
              onChange={(e) => setYtUrl(e.target.value)}
              placeholder={
                lang === "en"
                  ? "Paste YouTube video or playlist link..."
                  : "ইউটিউব ভিডিও বা প্লেলিস্ট লিংক পেস্ট করুন..."
              }
              className="input-minimal py-1.5 text-xs flex-1"
            />
            <button
              type="submit"
              disabled={addingYt || !ytUrl.trim()}
              className="btn-emerald-flat px-3.5 py-1.5 text-xs shrink-0 disabled:opacity-50"
            >
              {addingYt ? (
                <AlMuflihSpinner size="xs" invert />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>{addingYt ? "Fetching..." : "Fetch & Add"}</span>
            </button>
          </form>

          {ytError && (
            <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626] text-xs font-semibold text-[#B91C1C]">
              {ytError}
            </div>
          )}

          {ytNotice && (
            <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-semibold text-[#15803D] flex items-center justify-between gap-2">
              <span>{ytNotice}</span>
              <button
                type="button"
                onClick={() => setYtNotice(null)}
                className="text-[#15803D] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {node.youtubeItems.length === 0 ? null : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {/* Collapsible Playlist Folders */}
              {playlistGroups.map((group) => {
                const isCollapsed = collapsedPlaylists.has(group.playlistId);
                const doneInGroup = group.videos.filter(
                  (v) => v.isCompleted
                ).length;
                const firstItemId = group.videos[0]?.id;

                return (
                  <div
                    key={group.playlistId}
                    className="border-1.5 border-[#111111] bg-white"
                  >
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#FBFBF8] border-b border-[#E4E4DF]">
                      <button
                        type="button"
                        onClick={() => togglePlaylistCollapse(group.playlistId)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5 text-[#111111] shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-[#111111] shrink-0" />
                        )}
                        <ListVideo className="w-4 h-4 text-[#DC2626] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#111111] truncate">
                            {group.playlistTitle}
                          </div>
                          {group.channelTitle && (
                            <div className="text-[10px] font-mono text-[#52525B] truncate">
                              {group.channelTitle}
                            </div>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D]">
                          {doneInGroup}/{group.videos.length}
                        </span>
                        <button
                          type="button"
                          disabled={syncingPlaylistId === group.playlistId}
                          onClick={() => void handleSyncPlaylist(group.playlistId)}
                          className="p-1 text-[#52525B] hover:text-[#111111] cursor-pointer"
                          title="Re-sync playlist videos"
                        >
                          {syncingPlaylistId === group.playlistId ? (
                            <AlMuflihSpinner size="xs" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {firstItemId && (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remove entire playlist "${group.playlistTitle}" (${group.videos.length} videos)?`
                                )
                              ) {
                                void onDeleteYoutube(firstItemId, "playlist");
                              }
                            }}
                            className="p-1 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                            title="Remove entire playlist"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {!isCollapsed && (
                      <div className="divide-y divide-[#E4E4DF]">
                        {group.videos.map((vid, idx) => (
                          <div
                            key={vid.id}
                            className={`flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors ${
                              vid.isCompleted ? "bg-[#ECFDF3]/60" : "bg-white"
                            }`}
                          >
                            <button
                              type="button"
                              disabled={busyYtId === vid.id}
                              onClick={async () => {
                                setBusyYtId(vid.id);
                                try {
                                  await onToggleYoutube(
                                    vid.id,
                                    !vid.isCompleted
                                  );
                                } finally {
                                  setBusyYtId(null);
                                }
                              }}
                              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              {vid.isCompleted ? (
                                <CheckSquare className="w-4 h-4 text-[#16A34A] shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-[#111111] shrink-0" />
                              )}
                              <span className="font-mono text-[10px] text-[#71717A] w-5 shrink-0">
                                {idx + 1}.
                              </span>
                              <span
                                className={`truncate font-semibold ${
                                  vid.isCompleted
                                    ? "line-through text-[#15803D]"
                                    : "text-[#111111]"
                                }`}
                              >
                                {vid.title}
                              </span>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              {vid.durationText && (
                                <span className="text-[10px] font-mono text-[#52525B] px-1">
                                  {vid.durationText}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setActivePlayerVideo(vid)}
                                className="btn-emerald-flat px-2 py-0.5 text-[10px]"
                                title="Watch inside Al-Muflih"
                              >
                                <Play className="w-2.5 h-2.5" />
                                <span>Watch</span>
                              </button>
                              <a
                                href={`https://www.youtube.com/watch?v=${vid.youtubeVideoId}&list=${group.playlistId}`}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 text-[#52525B] hover:text-[#111111]"
                                title="Open on YouTube"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                              <button
                                type="button"
                                onClick={() => void onDeleteYoutube(vid.id, "single")}
                                className="p-1 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                                title="Remove video"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Standalone Single Videos */}
              {singleVideos.length > 0 && (
                <div className="space-y-1.5">
                  {singleVideos.map((vid) => (
                    <div
                      key={vid.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 border-1.5 transition-colors ${
                        vid.isCompleted
                          ? "bg-[#ECFDF3] border-[#16A34A]"
                          : "bg-[#FBFBF8] border-[#111111]"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={busyYtId === vid.id}
                        onClick={async () => {
                          setBusyYtId(vid.id);
                          try {
                            await onToggleYoutube(vid.id, !vid.isCompleted);
                          } finally {
                            setBusyYtId(null);
                          }
                        }}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        {vid.isCompleted ? (
                          <CheckSquare className="w-4 h-4 text-[#16A34A] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-[#111111] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-bold truncate ${
                              vid.isCompleted
                                ? "line-through text-[#15803D]"
                                : "text-[#111111]"
                            }`}
                          >
                            {vid.title}
                          </div>
                          {vid.channelTitle && (
                            <div className="text-[10px] font-mono text-[#52525B] truncate">
                              {vid.channelTitle}
                              {vid.durationText ? ` · ${vid.durationText}` : ""}
                            </div>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActivePlayerVideo(vid)}
                          className="btn-emerald-flat px-2.5 py-1 text-[11px]"
                          title="Watch inside Al-Muflih"
                        >
                          <Play className="w-3 h-3" />
                          <span>Watch</span>
                        </button>
                        <a
                          href={`https://www.youtube.com/watch?v=${vid.youtubeVideoId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-outline-ink px-2 py-1 text-[11px]"
                          title="Open on YouTube"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove "${vid.title}"?`)) {
                              void onDeleteYoutube(vid.id, "single");
                            }
                          }}
                          className="p-1.5 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                          title="Remove video"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SECTION C: Nested Sub-Branches */}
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

      {/* Built-in Distraction-Free YouTube Player Modal */}
      {livePlayerVideo && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-4xl bg-white border-2 border-[#111111] shadow-[6px_6px_0px_#111111] flex flex-col overflow-hidden">
            <div className="bg-[#111111] text-white px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Youtube className="w-4 h-4 text-[#EF4444] shrink-0" />
                <span className="text-xs font-mono font-bold truncate">
                  {livePlayerVideo.title}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyYtId === livePlayerVideo.id}
                  onClick={async () => {
                    setBusyYtId(livePlayerVideo.id);
                    try {
                      await onToggleYoutube(
                        livePlayerVideo.id,
                        !livePlayerVideo.isCompleted
                      );
                    } finally {
                      setBusyYtId(null);
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer ${
                    livePlayerVideo.isCompleted
                      ? "bg-[#16A34A] text-white"
                      : "bg-[#FACC15] text-[#111111]"
                  }`}
                >
                  {livePlayerVideo.isCompleted ? (
                    <CheckSquare className="w-3.5 h-3.5" />
                  ) : (
                    <Square className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {livePlayerVideo.isCompleted ? "Watched" : "Mark Watched"}
                  </span>
                </button>
                <a
                  href={`https://www.youtube.com/watch?v=${livePlayerVideo.youtubeVideoId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold border border-white/30 text-white hover:bg-white/10"
                >
                  <ExternalLink className="w-3 h-3" />
                  YouTube
                </a>
                <button
                  type="button"
                  onClick={() => setActivePlayerVideo(null)}
                  className="p-1 text-white hover:text-[#FACC15] cursor-pointer"
                  aria-label="Close Video Player"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                title={livePlayerVideo.title}
                src={`https://www.youtube-nocookie.com/embed/${livePlayerVideo.youtubeVideoId}?rel=0&autoplay=1`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
