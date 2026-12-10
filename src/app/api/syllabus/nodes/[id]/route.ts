import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, gte, like, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { syllabusChunks, syllabusNodes, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { TARGET_UNIT_LABELS, type TargetUnit } from "@/lib/syllabus/types";

const patchNodeSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  status: z.enum(["not_started", "in_progress", "completed"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  marksWeight: z.number().int().min(0).max(200).optional(),
  bookPage: z.string().trim().max(24).nullable().optional(),
  examTags: z.array(z.string().trim().max(32)).max(8).optional(),
  notesMd: z.string().max(4000).nullable().optional(),
  targetCount: z.number().int().min(0).max(50).optional(),
  targetUnit: z.enum(["parts", "sessions", "hours", "days"]).optional(),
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
    return NextResponse.json({ error: "Invalid node id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchNodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(syllabusNodes)
    .where(
      and(eq(syllabusNodes.id, id), eq(syllabusNodes.userId, owner.userId))
    )
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Node not found" }, { status: 404 });
  }

  const data = parsed.data;
  const now = new Date();
  const updateFields: Partial<typeof syllabusNodes.$inferInsert> = {
    updatedAt: now,
  };

  let todayLogical: string | null = null;
  const prevCompletedDate = existing.completedDate ?? null;

  if (data.title !== undefined) updateFields.title = data.title;
  if (data.status !== undefined) {
    updateFields.status = data.status;
    updateFields.leafProgress =
      data.status === "completed" ? 100 : data.status === "not_started" ? 0 : 50;

    if (data.status === "completed") {
      const [settings] = await db
        .select({
          timezone: userSettings.timezone,
          dayCutoffHour: userSettings.dayCutoffHour,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, owner.userId))
        .limit(1);
      todayLogical = getLogicalDateString(
        settings?.timezone ?? "Asia/Dhaka",
        settings?.dayCutoffHour ?? 4
      );
      updateFields.completedDate = todayLogical;
    } else {
      updateFields.completedDate = null;
    }
  }
  if (data.priority !== undefined) updateFields.priority = data.priority;
  if (data.marksWeight !== undefined) updateFields.marksWeight = data.marksWeight;
  if (data.bookPage !== undefined) updateFields.bookPage = data.bookPage || null;
  if (data.examTags !== undefined) updateFields.examTags = data.examTags;
  if (data.notesMd !== undefined) updateFields.notesMd = data.notesMd;

  const targetChanged =
    data.targetCount !== undefined || data.targetUnit !== undefined;
  const nextCount = data.targetCount ?? existing.targetCount;
  const nextUnit: TargetUnit =
    data.targetUnit ?? ((existing.targetUnit as TargetUnit) || "parts");

  if (data.targetCount !== undefined) updateFields.targetCount = nextCount;
  if (data.targetUnit !== undefined) updateFields.targetUnit = nextUnit;

  // Auto-subdivide target chunks when targetCount or targetUnit changes
  if (targetChanged) {
    const existingChunks = await db
      .select()
      .from(syllabusChunks)
      .where(
        and(
          eq(syllabusChunks.userId, owner.userId),
          eq(syllabusChunks.nodeId, id)
        )
      )
      .orderBy(asc(syllabusChunks.chunkIndex));

    const singular = TARGET_UNIT_LABELS[nextUnit].singular;

    if (nextCount === 0) {
      await db
        .delete(syllabusChunks)
        .where(
          and(
            eq(syllabusChunks.userId, owner.userId),
            eq(syllabusChunks.nodeId, id)
          )
        );
    } else {
      if (existingChunks.length > nextCount) {
        await db
          .delete(syllabusChunks)
          .where(
            and(
              eq(syllabusChunks.userId, owner.userId),
              eq(syllabusChunks.nodeId, id),
              gte(syllabusChunks.chunkIndex, nextCount + 1)
            )
          );
      }

      if (data.targetUnit !== undefined && existingChunks.length > 0) {
        const defaultPattern = /^(Part|Session|Hour|Day)\s+\d+$/;
        for (const ch of existingChunks) {
          if (ch.chunkIndex <= nextCount && defaultPattern.test(ch.title)) {
            await db
              .update(syllabusChunks)
              .set({
                title: `${singular} ${ch.chunkIndex}`,
                updatedAt: now,
              })
              .where(eq(syllabusChunks.id, ch.id));
          }
        }
      }

      if (existingChunks.length < nextCount) {
        const toInsert: Array<typeof syllabusChunks.$inferInsert> = [];
        for (let idx = existingChunks.length + 1; idx <= nextCount; idx++) {
          toInsert.push({
            userId: owner.userId,
            nodeId: id,
            chunkIndex: idx,
            title: `${singular} ${idx}`,
            isCompleted: false,
            completedDate: null,
          });
        }
        await db.insert(syllabusChunks).values(toInsert);
      }
    }
  }

  const [updated] = await db
    .update(syllabusNodes)
    .set(updateFields)
    .where(and(eq(syllabusNodes.id, id), eq(syllabusNodes.userId, owner.userId)))
    .returning();

  // Sync daily_activity_scores whenever a leaf topic's completion status changes
  if (data.status !== undefined) {
    if (!todayLogical) {
      const [settings] = await db
        .select({
          timezone: userSettings.timezone,
          dayCutoffHour: userSettings.dayCutoffHour,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, owner.userId))
        .limit(1);
      todayLogical = getLogicalDateString(
        settings?.timezone ?? "Asia/Dhaka",
        settings?.dayCutoffHour ?? 4
      );
    }
    const datesToSync = new Set<string>([todayLogical]);
    if (prevCompletedDate) datesToSync.add(prevCompletedDate);
    await Promise.all(
      Array.from(datesToSync).map((d) =>
        syncDailyStudyScore(owner.userId, d, todayLogical!)
      )
    );
  }

  const chunks = await db
    .select()
    .from(syllabusChunks)
    .where(
      and(
        eq(syllabusChunks.userId, owner.userId),
        eq(syllabusChunks.nodeId, id)
      )
    )
    .orderBy(asc(syllabusChunks.chunkIndex));

  return NextResponse.json({ node: updated, chunks });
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
    return NextResponse.json({ error: "Invalid node id" }, { status: 400 });
  }

  const [target] = await db
    .select()
    .from(syllabusNodes)
    .where(
      and(eq(syllabusNodes.id, id), eq(syllabusNodes.userId, owner.userId))
    )
    .limit(1);

  if (!target) {
    return NextResponse.json({ error: "Node not found" }, { status: 404 });
  }

  if (target.depth === 0) {
    return NextResponse.json(
      { error: "Core root subjects cannot be deleted." },
      { status: 400 }
    );
  }

  await db
    .delete(syllabusNodes)
    .where(
      and(
        eq(syllabusNodes.userId, owner.userId),
        or(
          eq(syllabusNodes.id, target.id),
          like(syllabusNodes.path, `${target.path}.%`)
        )
      )
    );

  return NextResponse.json({ deleted: true, id: target.id });
}
