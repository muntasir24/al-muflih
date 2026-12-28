import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsSpeakingErrorItems, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { addDaysToIsoDate } from "@/lib/bcs/speaking-server";
import { SPACED_INTERVAL_DAYS } from "@/lib/bcs/speaking-types";

const patchZ = z.object({
  action: z.enum(["spoke_3x", "reset_1d", "edit"]),
  originalSlip: z.string().trim().min(1).max(320).optional(),
  selfRepairHint: z.string().trim().max(240).nullable().optional(),
  officerUpgrade: z.string().trim().min(1).max(360).optional(),
  whyReason: z.string().trim().max(280).nullable().optional(),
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
    return NextResponse.json({ error: "Invalid error id" }, { status: 400 });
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
      .from(bcsSpeakingErrorItems)
      .where(
        and(
          eq(bcsSpeakingErrorItems.id, id),
          eq(bcsSpeakingErrorItems.userId, owner.userId)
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
    return NextResponse.json({ error: "Error item not found" }, { status: 404 });
  }

  const todayLogical = getLogicalDateString(
    settingsRows[0]?.timezone ?? "Asia/Dhaka",
    settingsRows[0]?.dayCutoffHour ?? 4
  );
  const now = new Date();
  const d = parsed.data;

  if (d.action === "spoke_3x") {
    const nextStage = Math.min(SPACED_INTERVAL_DAYS.length, item.intervalStage + 1);
    const isMastered = nextStage >= SPACED_INTERVAL_DAYS.length;
    const daysOut = isMastered
      ? 90
      : SPACED_INTERVAL_DAYS[nextStage] ?? 60;
    const nextDueLogDate = addDaysToIsoDate(todayLogical, daysOut);

    const [updated] = await db
      .update(bcsSpeakingErrorItems)
      .set({
        intervalStage: nextStage,
        isMastered,
        nextDueLogDate,
        timesSpoken3x: item.timesSpoken3x + 1,
        lastPracticedDate: todayLogical,
        updatedAt: now,
      })
      .where(eq(bcsSpeakingErrorItems.id, item.id))
      .returning();

    return NextResponse.json({ item: updated });
  }

  if (d.action === "reset_1d") {
    const [updated] = await db
      .update(bcsSpeakingErrorItems)
      .set({
        intervalStage: 0,
        isMastered: false,
        nextDueLogDate: addDaysToIsoDate(todayLogical, 1),
        lastPracticedDate: todayLogical,
        updatedAt: now,
      })
      .where(eq(bcsSpeakingErrorItems.id, item.id))
      .returning();

    return NextResponse.json({ item: updated });
  }

  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.originalSlip !== undefined) updateSet.originalSlip = d.originalSlip;
  if (d.selfRepairHint !== undefined) updateSet.selfRepairHint = d.selfRepairHint;
  if (d.officerUpgrade !== undefined) updateSet.officerUpgrade = d.officerUpgrade;
  if (d.whyReason !== undefined) updateSet.whyReason = d.whyReason;

  const [updated] = await db
    .update(bcsSpeakingErrorItems)
    .set(updateSet)
    .where(eq(bcsSpeakingErrorItems.id, item.id))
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
    return NextResponse.json({ error: "Invalid error id" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(bcsSpeakingErrorItems)
    .where(
      and(
        eq(bcsSpeakingErrorItems.id, id),
        eq(bcsSpeakingErrorItems.userId, owner.userId)
      )
    )
    .returning({ id: bcsSpeakingErrorItems.id });

  if (!deleted) {
    return NextResponse.json({ error: "Error item not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: deleted.id });
}
