import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { dailyStudyTasks, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

const patchTaskSchema = z.object({
  title: z.string().trim().min(1).max(240).optional(),
  isCompleted: z.boolean().optional(),
  taskDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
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
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(dailyStudyTasks)
    .where(
      and(eq(dailyStudyTasks.id, id), eq(dailyStudyTasks.userId, owner.userId))
    )
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const now = new Date();
  const nextCompleted =
    parsed.data.isCompleted !== undefined
      ? parsed.data.isCompleted
      : existing.isCompleted;
  const nextDate = parsed.data.taskDate ?? existing.taskDate;

  const [updated] = await db
    .update(dailyStudyTasks)
    .set({
      title: parsed.data.title ?? existing.title,
      isCompleted: nextCompleted,
      completedAt:
        parsed.data.isCompleted !== undefined
          ? nextCompleted
            ? now
            : null
          : existing.completedAt,
      taskDate: nextDate,
      updatedAt: now,
    })
    .where(
      and(eq(dailyStudyTasks.id, id), eq(dailyStudyTasks.userId, owner.userId))
    )
    .returning();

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

  await syncDailyStudyScore(owner.userId, existing.taskDate, todayLogical);
  if (nextDate !== existing.taskDate) {
    await syncDailyStudyScore(owner.userId, nextDate, todayLogical);
  }

  return NextResponse.json({
    task: {
      id: updated.id,
      taskDate: updated.taskDate,
      rootNodeId: updated.rootNodeId ?? null,
      branchNodeId: updated.branchNodeId ?? null,
      title: updated.title,
      isCompleted: updated.isCompleted,
      completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
      sortOrder: updated.sortOrder,
    },
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(dailyStudyTasks)
    .where(
      and(eq(dailyStudyTasks.id, id), eq(dailyStudyTasks.userId, owner.userId))
    )
    .returning({ id: dailyStudyTasks.id, taskDate: dailyStudyTasks.taskDate });

  if (!deleted) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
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

  await syncDailyStudyScore(owner.userId, deleted.taskDate, todayLogical);

  return NextResponse.json({ deleted: true, id: deleted.id });
}
