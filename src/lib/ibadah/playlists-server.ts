import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { quranPlaylists, quranPlaylistVideos } from "@/db/schema";
import {
  fetchYoutubePlaylist,
  STARTER_QURAN_PLAYLISTS,
} from "./youtube";
import type { QuranPlaylistDTO, QuranPlaylistVideoDTO } from "./types";

/**
 * Ensures the 4 starter Quran Tafseer / Islamic lecture playlists exist for the user
 * when they have no playlists yet.
 */
export async function ensureStarterPlaylists(userId: string): Promise<void> {
  const existing = await db
    .select({ id: quranPlaylists.id })
    .from(quranPlaylists)
    .where(eq(quranPlaylists.userId, userId))
    .limit(1);

  if (existing.length > 0) return;

  await db
    .insert(quranPlaylists)
    .values(
      STARTER_QURAN_PLAYLISTS.map((p) => ({
        userId,
        youtubePlaylistId: p.youtubePlaylistId,
        playlistUrl: p.playlistUrl,
        title: p.title,
        channelTitle: p.channelTitle,
        sortOrder: p.sortOrder,
      }))
    )
    .onConflictDoNothing();
}

/**
 * Loads all user playlists + their videos with dynamically computed completion counts & %.
 */
export async function loadUserPlaylists(
  userId: string
): Promise<QuranPlaylistDTO[]> {
  await ensureStarterPlaylists(userId);

  const [playlistRows, videoRows] = await Promise.all([
    db
      .select()
      .from(quranPlaylists)
      .where(eq(quranPlaylists.userId, userId))
      .orderBy(asc(quranPlaylists.sortOrder), asc(quranPlaylists.createdAt)),
    db
      .select()
      .from(quranPlaylistVideos)
      .where(eq(quranPlaylistVideos.userId, userId))
      .orderBy(asc(quranPlaylistVideos.position), asc(quranPlaylistVideos.createdAt)),
  ]);

  const videosByPlaylist = new Map<string, QuranPlaylistVideoDTO[]>();
  for (const v of videoRows) {
    const arr = videosByPlaylist.get(v.playlistId) ?? [];
    arr.push({
      id: v.id,
      playlistId: v.playlistId,
      youtubeVideoId: v.youtubeVideoId,
      title: v.title,
      durationText: v.durationText ?? null,
      position: v.position,
      isCompleted: v.isCompleted,
      completedAt: v.completedAt ? v.completedAt.toISOString() : null,
    });
    videosByPlaylist.set(v.playlistId, arr);
  }

  return playlistRows.map((p) => {
    const videos = videosByPlaylist.get(p.id) ?? [];
    const totalCount = videos.length;
    const completedCount = videos.filter((v) => v.isCompleted).length;
    const percent =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      id: p.id,
      youtubePlaylistId: p.youtubePlaylistId,
      playlistUrl: p.playlistUrl,
      title: p.title,
      channelTitle: p.channelTitle ?? null,
      sortOrder: p.sortOrder,
      videos,
      completedCount,
      totalCount,
      percent,
    };
  });
}

/**
 * Fetches all videos for an existing playlist from YouTube and upserts them into Neon Postgres,
 * updating titles/positions/durations while preserving any already-checked completion state.
 */
export async function syncPlaylistFromYoutube(
  userId: string,
  playlistId: string
): Promise<QuranPlaylistDTO | null> {
  const [playlist] = await db
    .select()
    .from(quranPlaylists)
    .where(
      and(eq(quranPlaylists.id, playlistId), eq(quranPlaylists.userId, userId))
    )
    .limit(1);

  if (!playlist) return null;

  const fetched = await fetchYoutubePlaylist(playlist.youtubePlaylistId);
  const now = new Date();

  if (
    fetched.title &&
    !fetched.title.startsWith("YouTube Playlist (") &&
    (playlist.title.startsWith("YouTube Playlist (") || !playlist.channelTitle)
  ) {
    await db
      .update(quranPlaylists)
      .set({
        title: playlist.title || fetched.title,
        channelTitle: playlist.channelTitle || fetched.channelTitle,
        updatedAt: now,
      })
      .where(eq(quranPlaylists.id, playlist.id));
  }

  if (fetched.videos.length > 0) {
    const chunkSize = 50;
    for (let i = 0; i < fetched.videos.length; i += chunkSize) {
      const batch = fetched.videos.slice(i, i + chunkSize);
      await db
        .insert(quranPlaylistVideos)
        .values(
          batch.map((v) => ({
            userId,
            playlistId: playlist.id,
            youtubeVideoId: v.youtubeVideoId,
            title: v.title,
            durationText: v.durationText,
            position: v.position,
            isCompleted: false,
          }))
        )
        .onConflictDoUpdate({
          target: [
            quranPlaylistVideos.playlistId,
            quranPlaylistVideos.youtubeVideoId,
          ],
          set: {
            title: sql`excluded.title`,
            durationText: sql`excluded.duration_text`,
            position: sql`excluded.position`,
            updatedAt: now,
          },
        });
    }
  }

  const all = await loadUserPlaylists(userId);
  return all.find((p) => p.id === playlist.id) ?? null;
}
