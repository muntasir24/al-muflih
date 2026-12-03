import { NextRequest, NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { dailyStudyTasks, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

const createTaskSchema = z.object({
  taskDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rootNodeId: z.string().uuid().nullable().optional(),
  branchNodeId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1).max(240),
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
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { taskDate, rootNodeId, branchNodeId, title } = parsed.data;

  const [existingCount] = await db
    .select({ value: count() })
    .from(dailyStudyTasks)
    .where(
      and(
        eq(dailyStudyTasks.userId, owner.userId),
        eq(dailyStudyTasks.taskDate, taskDate)
      )
    );

  const [created] = await db
    .insert(dailyStudyTasks)
    .values({
      userId: owner.userId,
      taskDate,
      rootNodeId: rootNodeId ?? null,
      branchNodeId: branchNodeId ?? null,
      title,
      isCompleted: false,
      sortOrder: Number(existingCount?.value ?? 0) + 1,
    })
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

  await syncDailyStudyScore(owner.userId, taskDate, todayLogical);

  return NextResponse.json(
    {
      task: {
        id: created.id,
        taskDate: created.taskDate,
        rootNodeId: created.rootNodeId ?? null,
        branchNodeId: created.branchNodeId ?? null,
        title: created.title,
        isCompleted: created.isCompleted,
        completedAt: created.completedAt ? created.completedAt.toISOString() : null,
        sortOrder: created.sortOrder,
      },
    },
    { status: 201 }
  );
}
