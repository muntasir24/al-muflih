import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsMapAttempts,
  bcsMapCards,
  bcsMapDailyLogs,
  bcsMapUserProgress,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { invalidateMapsWarmCache } from "@/lib/bcs/warm-cache";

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
  if (data.scope === "today") {
    await db
      .delete(bcsMapDailyLogs)
      .where(
        and(
          eq(bcsMapDailyLogs.userId, owner.userId),
          eq(bcsMapDailyLogs.logDate, data.logDate)
        )
      );

    return NextResponse.json({
      reset: true,
      scope: "today",
      logDate: data.logDate,
    });
  }

  await Promise.all([
    db
      .delete(bcsMapDailyLogs)
      .where(eq(bcsMapDailyLogs.userId, owner.userId)),
    db
      .delete(bcsMapAttempts)
      .where(eq(bcsMapAttempts.userId, owner.userId)),
    db
      .delete(bcsMapCards)
      .where(eq(bcsMapCards.userId, owner.userId)),
    db
      .delete(bcsMapUserProgress)
      .where(eq(bcsMapUserProgress.userId, owner.userId)),
  ]);

  invalidateMapsWarmCache(owner.userId);
  return NextResponse.json({ reset: true, scope: "all" });
}
