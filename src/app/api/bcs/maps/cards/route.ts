import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsMapCards, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { computeNextCepedaState } from "@/lib/bcs/maps-catalog";
import { getLogicalDateString } from "@/lib/utils";

const patchCardZ = z.object({
  templateCode: z.enum([
    "M1",
    "M2",
    "M3",
    "M4",
    "M5",
    "M6",
    "M7",
    "O1",
    "O2",
    "O3",
    "O4",
    "O5",
    "O6",
  ]),
  action: z.enum([
    "unlock",
    "lock",
    "toggle_overlay_ready",
    "pass_card",
    "miss_card",
    "set_drift_note",
    "increment_acquisition_day",
  ]),
  durationSecs: z.number().int().min(1).max(600).optional(),
  driftNote: z.string().max(400).optional(),
});

export async function PATCH(request: NextRequest) {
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

  const parsed = patchCardZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const todayLogical = getLogicalDateString(
    settingsRows[0]?.timezone ?? "Asia/Dhaka",
    settingsRows[0]?.dayCutoffHour ?? 4
  );

  const existingRows = await db
    .select()
    .from(bcsMapCards)
    .where(
      and(
        eq(bcsMapCards.userId, owner.userId),
        eq(bcsMapCards.templateCode, d.templateCode)
      )
    )
    .limit(1);

  const card = existingRows[0];
  if (!card) {
    return NextResponse.json({ error: "Map card not found" }, { status: 404 });
  }

  const now = new Date();
  let updates: Partial<typeof bcsMapCards.$inferInsert> = { updatedAt: now };

  if (d.action === "unlock") {
    updates = {
      ...updates,
      unlocked: true,
      unlockedLogDate: card.unlockedLogDate ?? todayLogical,
      nextDueLogDate: todayLogical,
    };
  } else if (d.action === "lock") {
    if (card.templateCode !== "M1") {
      updates = {
        ...updates,
        unlocked: false,
      };
    }
  } else if (d.action === "toggle_overlay_ready") {
    updates = {
      ...updates,
      overlayReady: !card.overlayReady,
    };
  } else if (d.action === "set_drift_note") {
    updates = {
      ...updates,
      lastDriftNote: d.driftNote?.trim() || null,
    };
  } else if (d.action === "increment_acquisition_day") {
    updates = {
      ...updates,
      unlocked: true,
      unlockedLogDate: card.unlockedLogDate ?? todayLogical,
      acquisitionDaysDone: Math.min(4, card.acquisitionDaysDone + 1),
    };
  } else if (d.action === "pass_card" || d.action === "miss_card") {
    const passed = d.action === "pass_card";
    const { nextSlot, nextDueLogDate } = computeNextCepedaState({
      currentSlot: card.leitnerSlot,
      passed,
      todayLogical,
    });
    const nextBest =
      d.durationSecs !== undefined
        ? card.bestTimeSecs === null
          ? d.durationSecs
          : Math.min(card.bestTimeSecs, d.durationSecs)
        : card.bestTimeSecs;

    updates = {
      ...updates,
      unlocked: true,
      unlockedLogDate: card.unlockedLogDate ?? todayLogical,
      leitnerSlot: nextSlot,
      nextDueLogDate,
      acquisitionDaysDone:
        passed && card.acquisitionDaysDone < 4
          ? card.acquisitionDaysDone + 1
          : card.acquisitionDaysDone,
      totalDraws: card.totalDraws + 1,
      passedDraws: card.passedDraws + (passed ? 1 : 0),
      lastTimeSecs: d.durationSecs ?? card.lastTimeSecs,
      bestTimeSecs: nextBest,
      lastPracticedDate: todayLogical,
      lastDriftNote: d.driftNote?.trim() || card.lastDriftNote,
    };
  }

  const [updated] = await db
    .update(bcsMapCards)
    .set(updates)
    .where(eq(bcsMapCards.id, card.id))
    .returning();

  return NextResponse.json({ card: updated });
}
