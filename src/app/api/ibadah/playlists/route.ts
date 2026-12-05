import { NextRequest, NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { quranPlaylists, quranPlaylistVideos } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  extractYoutubePlaylistId,
  fetchYoutubePlaylist,
} from "@/lib/ibadah/youtube";
import { loadUserPlaylists } from "@/lib/ibadah/playlists-server";

const addPlaylistSchema = z.object({
  url: z.string().trim().min(5).max(500),
  customTitle: z.string().trim().max(160).optional(),
});

export async function GET() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const playlists = await loadUserPlaylists(owner.userId);
  return NextResponse.json({ playlists });
}

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = addPlaylistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid YouTube playlist URL." },
      { status: 400 }
    );
  }

  const youtubePlaylistId = extractYoutubePlaylistId(parsed.data.url);
  if (!youtubePlaylistId) {
    return NextResponse.json(
      { error: "Could not find a YouTube playlist ID (?list=...) in that link." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select({ id: quranPlaylists.id })
    .from(quranPlaylists)
    .where(
      and(
        eq(quranPlaylists.userId, owner.userId),
        eq(quranPlaylists.youtubePlaylistId, youtubePlaylistId)
      )
    )
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: "This YouTube playlist is already in your list." },
      { status: 409 }
    );
  }

  const fetched = await fetchYoutubePlaylist(youtubePlaylistId);
  const [countRow] = await db
    .select({ value: count() })
    .from(quranPlaylists)
    .where(eq(quranPlaylists.userId, owner.userId));

  const title = parsed.data.customTitle?.trim() || fetched.title;

  const [created] = await db
    .insert(quranPlaylists)
    .values({
      userId: owner.userId,
      youtubePlaylistId,
      playlistUrl: fetched.playlistUrl,
      title,
      channelTitle: fetched.channelTitle,
      sortOrder: Number(countRow?.value ?? 0) + 1,
    })
    .returning();

  if (fetched.videos.length > 0) {
    const chunkSize = 50;
    for (let i = 0; i < fetched.videos.length; i += chunkSize) {
      const batch = fetched.videos.slice(i, i + chunkSize);
      await db
        .insert(quranPlaylistVideos)
        .values(
          batch.map((v) => ({
            userId: owner.userId,
            playlistId: created.id,
            youtubeVideoId: v.youtubeVideoId,
            title: v.title,
            durationText: v.durationText,
            position: v.position,
            isCompleted: false,
          }))
        )
        .onConflictDoNothing();
    }
  }

  const playlists = await loadUserPlaylists(owner.userId);
  const playlist = playlists.find((p) => p.id === created.id) ?? null;

  return NextResponse.json({ playlist, playlists }, { status: 201 });
}
