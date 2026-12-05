import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { quranPlaylistVideos } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchVideoSchema = z.object({
  isCompleted: z.boolean(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid video id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchVideoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const now = new Date();
  const [updated] = await db
    .update(quranPlaylistVideos)
    .set({
      isCompleted: parsed.data.isCompleted,
      completedAt: parsed.data.isCompleted ? now : null,
      updatedAt: now,
    })
    .where(
      and(
        eq(quranPlaylistVideos.id, id),
        eq(quranPlaylistVideos.userId, owner.userId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  return NextResponse.json({
    video: {
      id: updated.id,
      playlistId: updated.playlistId,
      youtubeVideoId: updated.youtubeVideoId,
      title: updated.title,
      durationText: updated.durationText ?? null,
      position: updated.position,
      isCompleted: updated.isCompleted,
      completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
    },
  });
}
