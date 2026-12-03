import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { syllabusChunks, syllabusNodes, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

const patchChunkSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  isCompleted: z.boolean().optional(),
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
    return NextResponse.json({ error: "Invalid chunk id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchChunkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(syllabusChunks)
    .where(
      and(eq(syllabusChunks.id, id), eq(syllabusChunks.userId, owner.userId))
    )
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Chunk not found" }, { status: 404 });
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

  const now = new Date();
  const prevDate = existing.completedDate;
  const nextCompleted =
    parsed.data.isCompleted !== undefined
      ? parsed.data.isCompleted
      : existing.isCompleted;
  const nextCompletedDate =
    parsed.data.isCompleted !== undefined
      ? nextCompleted
        ? todayLogical
        : null
      : existing.completedDate;

  const [updated] = await db
    .update(syllabusChunks)
    .set({
      title: parsed.data.title ?? existing.title,
      isCompleted: nextCompleted,
      completedDate: nextCompletedDate,
      updatedAt: now,
    })
    .where(
      and(eq(syllabusChunks.id, id), eq(syllabusChunks.userId, owner.userId))
    )
    .returning();

  // Keep leaf node status in sync with chunks
  const allNodeChunks = await db
    .select()
    .from(syllabusChunks)
    .where(
      and(
        eq(syllabusChunks.userId, owner.userId),
        eq(syllabusChunks.nodeId, existing.nodeId)
      )
    );

  if (allNodeChunks.length > 0) {
    const doneCount = allNodeChunks.filter((c) => c.isCompleted).length;
    const pct = Math.round((doneCount / allNodeChunks.length) * 100);
    const status =
      doneCount === allNodeChunks.length
        ? "completed"
        : doneCount > 0
        ? "in_progress"
        : "not_started";
    await db
      .update(syllabusNodes)
      .set({ status, leafProgress: pct, updatedAt: now })
      .where(eq(syllabusNodes.id, existing.nodeId));
  }

  // Sync daily_activity_scores for affected date(s)
  const affectedDates = new Set<string>();
  if (prevDate) affectedDates.add(prevDate);
  if (nextCompletedDate) affectedDates.add(nextCompletedDate);
  for (const d of affectedDates) {
    await syncDailyStudyScore(owner.userId, d, todayLogical);
  }

  return NextResponse.json({ chunk: updated });
}
