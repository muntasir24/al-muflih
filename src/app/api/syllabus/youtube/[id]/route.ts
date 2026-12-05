import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { syllabusYoutubeItems, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";

const patchYoutubeSchema = z.object({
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
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = patchYoutubeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [settings] = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const todayLogical = getLogicalDateString(
    settings?.timezone ?? "Asia/Dhaka",
    settings?.dayCutoffHour ?? 4
  );

  const [updated] = await db
    .update(syllabusYoutubeItems)
    .set({
      isCompleted: parsed.data.isCompleted,
      completedDate: parsed.data.isCompleted ? todayLogical : null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(syllabusYoutubeItems.id, id),
        eq(syllabusYoutubeItems.userId, owner.userId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "YouTube item not found" }, { status: 404 });
  }

  return NextResponse.json({ item: updated });
}

export async function DELETE(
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

  const scope = request.nextUrl.searchParams.get("scope");

  const [target] = await db
    .select({
      id: syllabusYoutubeItems.id,
      nodeId: syllabusYoutubeItems.nodeId,
      youtubePlaylistId: syllabusYoutubeItems.youtubePlaylistId,
    })
    .from(syllabusYoutubeItems)
    .where(
      and(
        eq(syllabusYoutubeItems.id, id),
        eq(syllabusYoutubeItems.userId, owner.userId)
      )
    )
    .limit(1);

  if (!target) {
    return NextResponse.json({ error: "YouTube item not found" }, { status: 404 });
  }

  if (scope === "playlist" && target.youtubePlaylistId) {
    await db
      .delete(syllabusYoutubeItems)
      .where(
        and(
          eq(syllabusYoutubeItems.userId, owner.userId),
          eq(syllabusYoutubeItems.nodeId, target.nodeId),
          eq(syllabusYoutubeItems.youtubePlaylistId, target.youtubePlaylistId)
        )
      );
    return NextResponse.json({
      deleted: true,
      scope: "playlist",
      playlistId: target.youtubePlaylistId,
    });
  }

  await db
    .delete(syllabusYoutubeItems)
    .where(
      and(
        eq(syllabusYoutubeItems.id, id),
        eq(syllabusYoutubeItems.userId, owner.userId)
      )
    );

  return NextResponse.json({ deleted: true, id });
}
