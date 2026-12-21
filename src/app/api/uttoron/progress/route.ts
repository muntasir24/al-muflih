import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, uttoronCourseLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      itemKey?: string;
      digestPreRead?: boolean;
      classAttended?: boolean;
      dailyExamDone?: boolean;
      fsrsEncoded?: boolean;
      examScore?: number | null;
      notes?: string | null;
    };

    const itemKey = body.itemKey?.trim();
    if (!itemKey || itemKey.length > 40) {
      return NextResponse.json({ error: "Invalid itemKey." }, { status: 400 });
    }

    const [existing] = await db
      .select()
      .from(uttoronCourseLogs)
      .where(
        and(
          eq(uttoronCourseLogs.userId, owner.userId),
          eq(uttoronCourseLogs.itemKey, itemKey)
        )
      )
      .limit(1);

    const now = new Date();
    const nextDigestPreRead =
      typeof body.digestPreRead === "boolean"
        ? body.digestPreRead
        : existing?.digestPreRead ?? false;
    const nextClassAttended =
      typeof body.classAttended === "boolean"
        ? body.classAttended
        : existing?.classAttended ?? false;
    const nextDailyExamDone =
      typeof body.dailyExamDone === "boolean"
        ? body.dailyExamDone
        : existing?.dailyExamDone ?? false;
    const nextFsrsEncoded =
      typeof body.fsrsEncoded === "boolean"
        ? body.fsrsEncoded
        : existing?.fsrsEncoded ?? false;
    const nextExamScore =
      body.examScore !== undefined
        ? body.examScore === null
          ? null
          : Math.max(0, Math.min(200, Number(body.examScore)))
        : existing?.examScore ?? null;
    const nextNotes =
      body.notes !== undefined
        ? body.notes?.trim().slice(0, 500) || null
        : existing?.notes ?? null;

    const [saved] = await db
      .insert(uttoronCourseLogs)
      .values({
        userId: owner.userId,
        itemKey,
        digestPreRead: nextDigestPreRead,
        classAttended: nextClassAttended,
        dailyExamDone: nextDailyExamDone,
        fsrsEncoded: nextFsrsEncoded,
        examScore: Number.isFinite(nextExamScore as number) ? nextExamScore : null,
        notes: nextNotes,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [uttoronCourseLogs.userId, uttoronCourseLogs.itemKey],
        set: {
          digestPreRead: nextDigestPreRead,
          classAttended: nextClassAttended,
          dailyExamDone: nextDailyExamDone,
          fsrsEncoded: nextFsrsEncoded,
          examScore: Number.isFinite(nextExamScore as number) ? nextExamScore : null,
          notes: nextNotes,
          updatedAt: now,
        },
      })
      .returning();

    const [settings] = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);

    const todayLogical = getLogicalDateString(
      settings?.timezone ?? "Asia/Dhaka",
      settings?.dayCutoffHour ?? 4
    );
    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      item: {
        itemKey: saved.itemKey,
        digestPreRead: saved.digestPreRead,
        classAttended: saved.classAttended,
        dailyExamDone: saved.dailyExamDone,
        fsrsEncoded: saved.fsrsEncoded,
        examScore: saved.examScore ?? null,
        notes: saved.notes ?? null,
        updatedAt: saved.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Failed to save Uttoron course progress:", err);
    return NextResponse.json(
      { error: "Failed to save Uttoron course progress." },
      { status: 500 }
    );
  }
}
