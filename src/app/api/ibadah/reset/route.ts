import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyIbadahLogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const resetSchema = z.discriminatedUnion("scope", [
  z.object({
    scope: z.literal("day"),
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

  if (data.scope === "day") {
    await Promise.all([
      db
        .delete(dailyIbadahLogs)
        .where(
          and(
            eq(dailyIbadahLogs.userId, owner.userId),
            eq(dailyIbadahLogs.logDate, data.logDate)
          )
        ),
      db
        .delete(dailyActivityScores)
        .where(
          and(
            eq(dailyActivityScores.userId, owner.userId),
            eq(dailyActivityScores.logDate, data.logDate),
            eq(dailyActivityScores.studyPoints, 0)
          )
        ),
    ]);

    await db
      .update(dailyActivityScores)
      .set({
        ibadahPoints: 0,
        bonusPoints: 0,
        totalPoints: dailyActivityScores.studyPoints,
        tierAchieved: "none",
        updatedAt: now,
      })
      .where(
        and(
          eq(dailyActivityScores.userId, owner.userId),
          eq(dailyActivityScores.logDate, data.logDate),
          gt(dailyActivityScores.studyPoints, 0)
        )
      );

    return NextResponse.json({
      reset: true,
      scope: "day",
      logDate: data.logDate,
    });
  }

  await Promise.all([
    db
      .delete(dailyIbadahLogs)
      .where(eq(dailyIbadahLogs.userId, owner.userId)),
    db
      .delete(dailyActivityScores)
      .where(
        and(
          eq(dailyActivityScores.userId, owner.userId),
          eq(dailyActivityScores.studyPoints, 0)
        )
      ),
    db
      .update(userSettings)
      .set({
        lastSadaqahDate: null,
        updatedAt: now,
      })
      .where(eq(userSettings.userId, owner.userId)),
  ]);

  await db
    .update(dailyActivityScores)
    .set({
      ibadahPoints: 0,
      bonusPoints: 0,
      totalPoints: dailyActivityScores.studyPoints,
      tierAchieved: "none",
      updatedAt: now,
    })
    .where(
      and(
        eq(dailyActivityScores.userId, owner.userId),
        gt(dailyActivityScores.studyPoints, 0)
      )
    );

  return NextResponse.json({ reset: true, scope: "all" });
}
