import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsConstitutionCards,
  bcsConstitutionDailyLogs,
  bcsConstitutionPresets,
  bcsConstitutionRevlogs,
  bcsConstitutionUnitProgress,
  bcsConstitutionWrittenLogs,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { FSRS6_DEFAULT_PARAMETERS } from "@/lib/bcs/fsrs6";
import { invalidateConstitutionWarmCache } from "@/lib/bcs/warm-cache";

const resetSchema = z.discriminatedUnion("scope", [
  z.object({
    scope: z.literal("today"),
    logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  z.object({
    scope: z.literal("all"),
  }),
]);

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

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.scope === "today") {
    await db
      .delete(bcsConstitutionDailyLogs)
      .where(
        and(
          eq(bcsConstitutionDailyLogs.userId, owner.userId),
          eq(bcsConstitutionDailyLogs.logDate, parsed.data.logDate)
        )
      );
    return NextResponse.json({ reset: true, scope: "today" });
  }

  // FK-safe wipe of ONLY Constitution tables (Ibadah, Vocab, News, Speaking, Math untouched)
  await db
    .delete(bcsConstitutionRevlogs)
    .where(eq(bcsConstitutionRevlogs.userId, owner.userId));
  await db
    .delete(bcsConstitutionCards)
    .where(eq(bcsConstitutionCards.userId, owner.userId));
  await db
    .delete(bcsConstitutionUnitProgress)
    .where(eq(bcsConstitutionUnitProgress.userId, owner.userId));
  await db
    .delete(bcsConstitutionDailyLogs)
    .where(eq(bcsConstitutionDailyLogs.userId, owner.userId));
  await db
    .delete(bcsConstitutionWrittenLogs)
    .where(eq(bcsConstitutionWrittenLogs.userId, owner.userId));
  await db
    .update(bcsConstitutionPresets)
    .set({
      weights: [...FSRS6_DEFAULT_PARAMETERS],
      desiredRetention: 0.9,
      maximumInterval: 365,
      leechThreshold: 3,
      dailyNewCardsCap: 6,
      backlogRecoveryMode: false,
      lastOptimizedAt: null,
      optimizedRevlogCount: 0,
      updatedAt: new Date(),
    })
    .where(eq(bcsConstitutionPresets.userId, owner.userId));

  invalidateConstitutionWarmCache(owner.userId);
  return NextResponse.json({ reset: true, scope: "all" });
}
