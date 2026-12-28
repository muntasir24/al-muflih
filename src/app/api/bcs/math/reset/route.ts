import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsMathDailyLogs,
  bcsMathErrorItems,
  bcsMathMockLogs,
  bcsMathWeekProgress,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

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
      .delete(bcsMathDailyLogs)
      .where(
        and(
          eq(bcsMathDailyLogs.userId, owner.userId),
          eq(bcsMathDailyLogs.logDate, data.logDate)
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
      .delete(bcsMathDailyLogs)
      .where(eq(bcsMathDailyLogs.userId, owner.userId)),
    db
      .delete(bcsMathErrorItems)
      .where(eq(bcsMathErrorItems.userId, owner.userId)),
    db
      .delete(bcsMathWeekProgress)
      .where(eq(bcsMathWeekProgress.userId, owner.userId)),
    db
      .delete(bcsMathMockLogs)
      .where(eq(bcsMathMockLogs.userId, owner.userId)),
  ]);

  return NextResponse.json({ reset: true, scope: "all" });
}
