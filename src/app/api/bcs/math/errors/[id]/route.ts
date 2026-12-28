import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsMathErrorItems, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { addDaysToIso } from "@/lib/bcs/math-curriculum";
import { MATH_SPIRAL_DAYS } from "@/lib/bcs/math-types";

const patchZ = z.object({
  action: z.enum([
    "solved_cold",
    "failed_reset_1d",
    "toggle_star",
    "purge_3x_mastered",
    "edit",
  ]),
  problemCue: z.string().trim().min(2).max(600).optional(),
  selfExplanation: z.string().trim().max(500).optional(),
  correctStrategy: z.string().trim().min(2).max(700).optional(),
  shortcutBreakNote: z.string().trim().max(360).nullable().optional(),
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
    return NextResponse.json({ error: "Invalid item id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [existingRows, settingsRows] = await Promise.all([
    db
      .select()
      .from(bcsMathErrorItems)
      .where(
        and(
          eq(bcsMathErrorItems.id, id),
          eq(bcsMathErrorItems.userId, owner.userId)
        )
      )
      .limit(1),
    db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
  ]);

  const item = existingRows[0];
  if (!item) {
    return NextResponse.json({ error: "Vault item not found" }, { status: 404 });
  }

  const todayLogical = getLogicalDateString(
    settingsRows[0]?.timezone ?? "Asia/Dhaka",
    settingsRows[0]?.dayCutoffHour ?? 4
  );
  const now = new Date();
  const d = parsed.data;

  // 300-Day Spaced Spiral: Stage 0 (+1d) -> Stage 1 (+4d) -> Stage 2 (+12d) -> Stage 3 (+28d) -> Stage 4 (+30d Mastered)
  if (d.action === "solved_cold") {
    const nextStage = Math.min(MATH_SPIRAL_DAYS.length, item.intervalStage + 1);
    const nextCleanCount =
      item.lastPracticedDate === todayLogical
        ? item.cleanSolveCount
        : item.cleanSolveCount + 1;
    const isMastered =
      nextStage >= MATH_SPIRAL_DAYS.length - 1 && nextCleanCount >= 3;
    const daysOut = MATH_SPIRAL_DAYS[Math.min(nextStage, MATH_SPIRAL_DAYS.length - 1)] ?? 30;
    const nextDueLogDate = addDaysToIso(todayLogical, daysOut);

    const [updated] = await db
      .update(bcsMathErrorItems)
      .set({
        intervalStage: nextStage,
        cleanSolveCount: nextCleanCount,
        isMastered,
        nextDueLogDate,
        lastPracticedDate: todayLogical,
        updatedAt: now,
      })
      .where(eq(bcsMathErrorItems.id, item.id))
      .returning();

    return NextResponse.json({ item: updated });
  }

  if (d.action === "failed_reset_1d") {
    const [updated] = await db
      .update(bcsMathErrorItems)
      .set({
        intervalStage: 0,
        isMastered: false,
        nextDueLogDate: addDaysToIso(todayLogical, 1),
        lastPracticedDate: todayLogical,
        updatedAt: now,
      })
      .where(eq(bcsMathErrorItems.id, item.id))
      .returning();

    return NextResponse.json({ item: updated });
  }

  if (d.action === "toggle_star") {
    const [updated] = await db
      .update(bcsMathErrorItems)
      .set({
        isRedStarred: !item.isRedStarred,
        updatedAt: now,
      })
      .where(eq(bcsMathErrorItems.id, item.id))
      .returning();

    return NextResponse.json({ item: updated });
  }

  if (d.action === "purge_3x_mastered") {
    const [updated] = await db
      .update(bcsMathErrorItems)
      .set({
        isMastered: true,
        cleanSolveCount: Math.max(3, item.cleanSolveCount),
        nextDueLogDate: addDaysToIso(todayLogical, 30),
        lastPracticedDate: todayLogical,
        updatedAt: now,
      })
      .where(eq(bcsMathErrorItems.id, item.id))
      .returning();

    return NextResponse.json({ item: updated });
  }

  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.problemCue !== undefined) updateSet.problemCue = d.problemCue;
  if (d.selfExplanation !== undefined) {
    updateSet.selfExplanation = d.selfExplanation;
  }
  if (d.correctStrategy !== undefined) {
    updateSet.correctStrategy = d.correctStrategy;
  }
  if (d.shortcutBreakNote !== undefined) {
    updateSet.shortcutBreakNote = d.shortcutBreakNote;
  }

  const [updated] = await db
    .update(bcsMathErrorItems)
    .set(updateSet)
    .where(eq(bcsMathErrorItems.id, item.id))
    .returning();

  return NextResponse.json({ item: updated });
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
    return NextResponse.json({ error: "Invalid item id" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(bcsMathErrorItems)
    .where(
      and(
        eq(bcsMathErrorItems.id, id),
        eq(bcsMathErrorItems.userId, owner.userId)
      )
    )
    .returning({ id: bcsMathErrorItems.id });

  if (!deleted) {
    return NextResponse.json({ error: "Vault item not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: deleted.id });
}
