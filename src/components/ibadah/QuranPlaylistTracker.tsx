"use client";

import { useMemo, useState } from "react";
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
  CheckSquare,
  Square,
  PlayCircle,
  BookOpen,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import type { QuranPlaylistDTO } from "@/lib/ibadah/types";

interface QuranPlaylistTrackerProps {
  initialPlaylists: QuranPlaylistDTO[];
}

export function QuranPlaylistTracker({
  initialPlaylists,
}: QuranPlaylistTrackerProps) {
  const { lang } = useUiLanguage();

  const [playlists, setPlaylists] =
    useState<QuranPlaylistDTO[]>(initialPlaylists);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [busyVideoId, setBusyVideoId] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totals = useMemo(() => {
    let watched = 0;
    let total = 0;
    for (const p of playlists) {
      watched += p.completedCount;
      total += p.totalCount;
    }
    const pct = total > 0 ? Math.round((watched / total) * 100) : 0;
    return { watched, total, pct };
  }, [playlists]);

  async function handleSyncPlaylist(playlistId: string) {
    setSyncingId(playlistId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ibadah/playlists/${playlistId}/sync`, {
        method: "POST",
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Could not fetch videos from YouTube.");
      }
      const data = (await res.json()) as { playlist: QuranPlaylistDTO };
      setPlaylists((prev) =>
        prev.map((p) => (p.id === playlistId ? data.playlist : p))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to sync playlist."
      );
    } finally {
      setSyncingId(null);
    }
  }

  async function handleToggleFolder(playlist: QuranPlaylistDTO) {
    const nextOpen = !expandedIds[playlist.id];
    setExpandedIds((prev) => ({ ...prev, [playlist.id]: nextOpen }));

    // Auto-fetch all videos on first open if not synced yet
    if (nextOpen && playlist.videos.length === 0 && syncingId !== playlist.id) {
      await handleSyncPlaylist(playlist.id);
    }
  }

  async function handleAddPlaylist(e: React.FormEvent) {
    e.preventDefault();
    const cleanedUrl = newUrl.trim();
    if (!cleanedUrl || adding) return;
    setAdding(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ibadah/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: cleanedUrl,
          customTitle: newTitle.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        playlist?: QuranPlaylistDTO;
        playlists?: QuranPlaylistDTO[];
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to add playlist.");
      }
      if (data.playlists) {
        setPlaylists(data.playlists);
      } else if (data.playlist) {
        setPlaylists((prev) => [...prev, data.playlist!]);
      }
      if (data.playlist) {
        setExpandedIds((prev) => ({ ...prev, [data.playlist!.id]: true }));
      }
      setNewUrl("");
      setNewTitle("");
      setShowAddForm(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not add playlist."
      );
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleVideo(
    playlistId: string,
    videoId: string,
    nextDone: boolean
  ) {
    setBusyVideoId(videoId);
    // Optimistic update for snappy feel
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const videos = pl.videos.map((v) =>
          v.id === videoId ? { ...v, isCompleted: nextDone } : v
        );
        const completedCount = videos.filter((v) => v.isCompleted).length;
        const totalCount = videos.length;
        return {
          ...pl,
          videos,
          completedCount,
          totalCount,
          percent:
            totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
        };
      })
    );

    try {
      const res = await fetch(`/api/ibadah/playlists/videos/${videoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted: nextDone }),
      });
      if (!res.ok) throw new Error("Failed to save checkbox.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusyVideoId(null);
    }
  }

  async function handleDeletePlaylist(playlist: QuranPlaylistDTO) {
    if (!window.confirm(`Remove playlist "${playlist.title}"?`)) return;
    const res = await fetch(`/api/ibadah/playlists/${playlist.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlist.id));
    }
  }

  return (
    <section className="card-crisp bg-white overflow-hidden">
      {/* Header Bar */}
      <div className="bg-[#111111] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#4ADE80]" />
          <span className="text-xs font-mono font-bold tracking-wider uppercase">
            {lang === "en"
              ? `QUR'AN TAFSEER & LECTURE PLAYLISTS (${playlists.length})`
              : `কুরআন তাফসীর ও লেকচার প্লেলিস্ট (${playlists.length})`}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {totals.total > 0 && (
            <span className="text-[11px] font-mono text-[#FACC15] font-bold">
              {totals.watched}/{totals.total} ({totals.pct}%)
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-bold bg-[#16A34A] text-white border border-white/25 hover:bg-[#15803D] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddForm ? "Close" : "Add Playlist"}</span>
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Inline Add New YouTube Playlist Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddPlaylist}
            className="p-4 bg-[#FBFBF8] border-2 border-[#111111] space-y-3"
          >
            <div className="text-[11px] font-mono font-bold uppercase text-[#111111]">
              Add YouTube Tafseer / Lecture Playlist
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6">
                <input
                  type="url"
                  required
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://www.youtube.com/playlist?list=PL..."
                  className="input-minimal py-2 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Optional custom folder name"
                  className="input-minimal py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={adding || !newUrl.trim()}
                  className="w-full btn-primary py-2 px-3 text-xs disabled:opacity-50"
                >
                  {adding ? (
                    <AlMuflihSpinner size="xs" invert />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>{adding ? "Fetching..." : "Import"}</span>
                </button>
              </div>
            </div>
            <p className="text-[11px] text-[#52525B]">
              Paste any public YouTube playlist link — Al-Muflih automatically
              imports all videos into a clean folder checklist.
            </p>
          </form>
        )}

        {errorMsg && (
          <div className="p-2.5 bg-[#FEF2F2] border border-[#DC2626] text-xs font-semibold text-[#B91C1C]">
            {errorMsg}
          </div>
        )}

        {/* File-Tree Folder Structure */}
        <div className="space-y-2.5">
          {playlists.map((pl) => {
            const isOpen = Boolean(expandedIds[pl.id]);
            const isSyncing = syncingId === pl.id;

            return (
              <div
                key={pl.id}
                className="border-1.5 border-[#111111] bg-white overflow-hidden"
              >
                {/* Folder Header Row */}
                <div className="px-3.5 py-2.5 bg-[#FBFBF8] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleFolder(pl)}
                    className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#111111] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#52525B] shrink-0" />
                    )}
                    {isOpen ? (
                      <FolderOpen className="w-4 h-4 text-[#16A34A] shrink-0" />
                    ) : (
                      <Folder className="w-4 h-4 text-[#16A34A] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-[#111111] group-hover:text-[#16A34A] transition-colors truncate">
                        {pl.title}
                      </div>
                      {pl.channelTitle && (
                        <div className="text-[10px] font-mono text-[#52525B] truncate">
                          {pl.channelTitle}
                        </div>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {pl.totalCount > 0 ? (
                      <div className="flex items-center gap-2">
                        <div className="hidden sm:block w-20 h-1.5 bg-[#E4E4DF] border border-[#111111] overflow-hidden">
                          <div
                            className="h-full bg-[#16A34A] transition-all"
                            style={{ width: `${pl.percent}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono font-bold text-[#111111]">
                          {pl.completedCount}/{pl.totalCount} ({pl.percent}%)
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] font-mono text-[#52525B]">
                        Click folder to load videos
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={() => void handleSyncPlaylist(pl.id)}
                      title="Sync / refresh all videos from YouTube"
                      className="p-1 text-[#52525B] hover:text-[#111111] cursor-pointer disabled:opacity-50"
                    >
                      {isSyncing ? (
                        <AlMuflihSpinner size="xs" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <a
                      href={pl.playlistUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Open playlist on YouTube"
                      className="p-1 text-[#52525B] hover:text-[#16A34A]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleDeletePlaylist(pl)}
                      title="Remove playlist"
                      className="p-1 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded File-Tree Video Checklist */}
                {isOpen && (
                  <div className="border-t border-[#E4E4DF] px-4 py-3 bg-white">
                    {isSyncing && pl.videos.length === 0 ? (
                      <div className="py-5 flex items-center justify-center gap-2 text-xs font-mono text-[#52525B]">
                        <AlMuflihSpinner size="xs" />
                        <span>Fetching all videos from YouTube...</span>
                      </div>
                    ) : pl.videos.length === 0 ? (
                      <div className="py-3 text-xs text-[#52525B] flex items-center justify-between gap-2">
                        <span>No videos loaded yet.</span>
                        <button
                          type="button"
                          onClick={() => void handleSyncPlaylist(pl.id)}
                          className="btn-outline-ink px-2.5 py-1 text-[11px]"
                        >
                          Sync Now
                        </button>
                      </div>
                    ) : (
                      <ul className="ml-2 pl-3 border-l-2 border-[#111111] space-y-1 max-h-[380px] overflow-y-auto pr-1">
                        {pl.videos.map((video) => {
                          const isBusy = busyVideoId === video.id;
                          return (
                            <li
                              key={video.id}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border text-xs transition-colors ${
                                video.isCompleted
                                  ? "bg-[#ECFDF3] border-[#16A34A]"
                                  : "bg-white border-transparent hover:border-[#E4E4DF] hover:bg-[#FBFBF8]"
                              }`}
                            >
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleToggleVideo(
                                    pl.id,
                                    video.id,
                                    !video.isCompleted
                                  )
                                }
                                className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                              >
                                {video.isCompleted ? (
                                  <CheckSquare className="w-4 h-4 text-[#16A34A] shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-[#111111] shrink-0" />
                                )}
                                <span className="font-mono text-[10px] text-[#52525B] w-6 shrink-0">
                                  {String(video.position).padStart(2, "0")}
                                </span>
                                <span
                                  className={`truncate font-medium ${
                                    video.isCompleted
                                      ? "line-through text-[#15803D]"
                                      : "text-[#111111]"
                                  }`}
                                >
                                  {video.title}
                                </span>
                              </button>

                              <div className="flex items-center gap-2 shrink-0">
                                {video.durationText && (
                                  <span className="font-mono text-[10px] text-[#52525B]">
                                    {video.durationText}
                                  </span>
                                )}
                                <a
                                  href={`https://www.youtube.com/watch?v=${video.youtubeVideoId}&list=${pl.youtubePlaylistId}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Watch on YouTube"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold border border-[#111111] bg-white text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                                >
                                  <PlayCircle className="w-3 h-3" />
                                  <span>Watch</span>
                                </a>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
