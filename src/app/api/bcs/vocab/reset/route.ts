import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsVocabCards,
  bcsVocabDailyLogs,
  bcsVocabNotes,
  bcsVocabPresets,
  bcsVocabRevlogs,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { FSRS6_DEFAULT_PARAMETERS } from "@/lib/bcs/fsrs6";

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
      { error: "Invalid reset request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date();

  if (data.scope === "today") {
    await db
      .delete(bcsVocabDailyLogs)
      .where(
        and(
          eq(bcsVocabDailyLogs.userId, owner.userId),
          eq(bcsVocabDailyLogs.logDate, data.logDate)
        )
      );

    return NextResponse.json({
      reset: true,
      scope: "today",
      logDate: data.logDate,
    });
  }

  // Sequential FK-safe wipe back to Day 0
  await db
    .delete(bcsVocabRevlogs)
    .where(eq(bcsVocabRevlogs.userId, owner.userId));
  await db
    .delete(bcsVocabCards)
    .where(eq(bcsVocabCards.userId, owner.userId));
  await db
    .delete(bcsVocabNotes)
    .where(eq(bcsVocabNotes.userId, owner.userId));
  await db
    .delete(bcsVocabDailyLogs)
    .where(eq(bcsVocabDailyLogs.userId, owner.userId));
  await db
    .update(bcsVocabPresets)
    .set({
      weights: [...FSRS6_DEFAULT_PARAMETERS],
      desiredRetention: 0.87,
      campaignStartDate: "2027-01-01",
      backlogRecoveryMode: false,
      lastOptimizedAt: null,
      optimizedRevlogCount: 0,
      updatedAt: now,
    })
    .where(eq(bcsVocabPresets.userId, owner.userId));

  return NextResponse.json({ reset: true, scope: "all" });
}
