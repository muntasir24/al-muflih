import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { syllabusNodes, syllabusYoutubeItems } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  fetchYoutubePlaylist,
  fetchYoutubeSingleVideo,
  parseYoutubeInput,
} from "@/lib/ibadah/youtube";

const addYoutubeSchema = z.object({
  nodeId: z.string().uuid(),
  url: z.string().trim().min(4, "Please paste a valid YouTube video or playlist URL.").max(500),
});

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = addYoutubeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { nodeId, url } = parsed.data;

  const [node] = await db
    .select({ id: syllabusNodes.id })
    .from(syllabusNodes)
    .where(
      and(eq(syllabusNodes.id, nodeId), eq(syllabusNodes.userId, owner.userId))
    )
    .limit(1);

  if (!node) {
    return NextResponse.json({ error: "Topic branch not found" }, { status: 404 });
  }

  const ytParsed = parseYoutubeInput(url);
  if (!ytParsed) {
    return NextResponse.json(
      {
        error:
          "Could not recognize a YouTube video or playlist link. Paste a full YouTube URL (watch?v=..., youtu.be/..., or playlist?list=...).",
      },
      { status: 400 }
    );
  }

  const now = new Date();

  if (ytParsed.kind === "playlist") {
    const playlist = await fetchYoutubePlaylist(ytParsed.playlistId);

    if (playlist.videos.length > 0) {
      const rowsToUpsert = playlist.videos.map((v, idx) => ({
        userId: owner.userId,
        nodeId,
        sourceType: "playlist" as const,
        youtubePlaylistId: playlist.youtubePlaylistId,
        playlistTitle: playlist.title,
        youtubeVideoId: v.youtubeVideoId,
        title: v.title,
        channelTitle: playlist.channelTitle,
        durationText: v.durationText,
        position: v.position || idx + 1,
        updatedAt: now,
      }));

      // Upsert in chunks of 100 to stay fast and safe on large playlists
      for (let i = 0; i < rowsToUpsert.length; i += 100) {
        const batch = rowsToUpsert.slice(i, i + 100);
        for (const row of batch) {
          await db
            .insert(syllabusYoutubeItems)
            .values(row)
            .onConflictDoUpdate({
              target: [
                syllabusYoutubeItems.nodeId,
                syllabusYoutubeItems.youtubeVideoId,
              ],
              set: {
                sourceType: "playlist",
                youtubePlaylistId: row.youtubePlaylistId,
                playlistTitle: row.playlistTitle,
                title: row.title,
                channelTitle: row.channelTitle,
                durationText: row.durationText,
                position: row.position,
                updatedAt: now,
              },
            });
        }
      }

      return NextResponse.json(
        {
          kind: "playlist",
          playlistId: playlist.youtubePlaylistId,
          playlistTitle: playlist.title,
          addedCount: rowsToUpsert.length,
        },
        { status: 201 }
      );
    }

    // If playlist had 0 accessible videos but URL also had a single video ID, fall back cleanly
    if (!ytParsed.fallbackVideoId) {
      return NextResponse.json(
        {
          error:
            "Could not fetch videos from this playlist. Make sure the playlist is Public or Unlisted.",
        },
        { status: 400 }
      );
    }

    const fallbackVideo = await fetchYoutubeSingleVideo(ytParsed.fallbackVideoId);
    await db
      .insert(syllabusYoutubeItems)
      .values({
        userId: owner.userId,
        nodeId,
        sourceType: "video",
        youtubePlaylistId: null,
        playlistTitle: null,
        youtubeVideoId: fallbackVideo.youtubeVideoId,
        title: fallbackVideo.title,
        channelTitle: fallbackVideo.channelTitle,
        durationText: fallbackVideo.durationText,
        position: 0,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          syllabusYoutubeItems.nodeId,
          syllabusYoutubeItems.youtubeVideoId,
        ],
        set: {
          title: fallbackVideo.title,
          channelTitle: fallbackVideo.channelTitle,
          durationText: fallbackVideo.durationText,
          updatedAt: now,
        },
      });

    return NextResponse.json(
      {
        kind: "video",
        title: fallbackVideo.title,
        addedCount: 1,
      },
      { status: 201 }
    );
  }

  // Single YouTube video
  const video = await fetchYoutubeSingleVideo(ytParsed.videoId);
  await db
    .insert(syllabusYoutubeItems)
    .values({
      userId: owner.userId,
      nodeId,
      sourceType: "video",
      youtubePlaylistId: null,
      playlistTitle: null,
      youtubeVideoId: video.youtubeVideoId,
      title: video.title,
      channelTitle: video.channelTitle,
      durationText: video.durationText,
      position: 0,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        syllabusYoutubeItems.nodeId,
        syllabusYoutubeItems.youtubeVideoId,
      ],
      set: {
        title: video.title,
        channelTitle: video.channelTitle,
        durationText: video.durationText,
        updatedAt: now,
      },
    });

  return NextResponse.json(
    {
      kind: "video",
      title: video.title,
      addedCount: 1,
    },
    { status: 201 }
  );
}
