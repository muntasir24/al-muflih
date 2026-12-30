import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsUttoronCards, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getStudyDayNumber } from "@/lib/bcs/fsrs6";
import {
  buildBanglaSearchKey,
  normalizeBanglaText,
} from "@/lib/bcs/uttoron-bangla";

const patchCardSchema = z.object({
  frontPrompt: z.string().trim().min(2).max(600).optional(),
  backAnswer: z.string().trim().min(1).max(500).optional(),
  optionAContrast: z.string().trim().max(300).nullable().optional(),
  distinguishingHook: z.string().trim().max(300).nullable().optional(),
  suspended: z.boolean().optional(),
  clearLeechRepair: z.boolean().optional(),
  demoteLapseToToday: z.boolean().optional(),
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
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await db
    .select()
    .from(bcsUttoronCards)
    .where(
      and(
        eq(bcsUttoronCards.id, id),
        eq(bcsUttoronCards.userId, owner.userId)
      )
    )
    .limit(1);

  const cur = existing[0];
  if (!cur) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const d = parsed.data;
  const now = new Date();
  const nextFront =
    d.frontPrompt !== undefined
      ? normalizeBanglaText(d.frontPrompt)
      : cur.frontPrompt;
  const nextBack =
    d.backAnswer !== undefined
      ? normalizeBanglaText(d.backAnswer)
      : cur.backAnswer;
  const nextContrast =
    d.optionAContrast !== undefined
      ? d.optionAContrast
        ? normalizeBanglaText(d.optionAContrast)
        : null
      : cur.optionAContrast;
  const nextHook =
    d.distinguishingHook !== undefined
      ? d.distinguishingHook
        ? normalizeBanglaText(d.distinguishingHook)
        : null
      : cur.distinguishingHook;

  const updateSet: Record<string, unknown> = {
    frontPrompt: nextFront,
    backAnswer: nextBack,
    optionAContrast: nextContrast,
    distinguishingHook: nextHook,
    searchKey: buildBanglaSearchKey(
      `${nextFront} ${nextBack} ${nextContrast ?? ""}`
    ),
    updatedAt: now,
  };

  if (d.suspended !== undefined) updateSet.suspended = d.suspended;
  if (d.clearLeechRepair) updateSet.needsLeechRepair = false;

  if (d.demoteLapseToToday) {
    const settingsRows = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);
    const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
    const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
    const todayStudyDay = getStudyDayNumber(now, tz, cutoff);
    updateSet.dueAt = now;
    updateSet.dueStudyDay = cur.state === 2 ? todayStudyDay : null;
    updateSet.buriedUntilStudyDay = null;
    updateSet.presetTier = "confusion_90";
  }

  const [updated] = await db
    .update(bcsUttoronCards)
    .set(updateSet)
    .where(eq(bcsUttoronCards.id, cur.id))
    .returning();

  return NextResponse.json({ card: updated });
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
  await db
    .delete(bcsUttoronCards)
    .where(
      and(
        eq(bcsUttoronCards.id, id),
        eq(bcsUttoronCards.userId, owner.userId)
      )
    );

  return NextResponse.json({ deletedId: id });
}
