import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, vivaDailySessions } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { getVivaDayKey } from "@/lib/viva/blueprint-data";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    logDate?: string;
    phase?: number;
    isFloorMode?: boolean;
    dayTemplate?: string;
    phoneticsShadowingDone?: boolean;
    fluencyDrillDone?: boolean;
    boardSimDone?: boolean;
    cyclicSighingDone?: boolean;
    videoAuditDone?: boolean;
    minutesLogged?: number;
    notes?: string | null;
  };

  const [settings] = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
      vivaSettings: userSettings.vivaSettings,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const todayLogical = getLogicalDateString(
    settings?.timezone ?? "Asia/Dhaka",
    settings?.dayCutoffHour ?? 4
  );
  const logDate = body.logDate?.trim() || todayLogical;

  const [existing] = await db
    .select()
    .from(vivaDailySessions)
    .where(
      and(
        eq(vivaDailySessions.userId, owner.userId),
        eq(vivaDailySessions.logDate, logDate)
      )
    )
    .limit(1);

  const now = new Date();
  const defaultPhase = settings?.vivaSettings?.phase ?? 1;
  const defaultDay = getVivaDayKey(logDate);

  if (existing) {
    const [updated] = await db
      .update(vivaDailySessions)
      .set({
        phase: body.phase ?? existing.phase,
        isFloorMode:
          typeof body.isFloorMode === "boolean"
            ? body.isFloorMode
            : existing.isFloorMode,
        dayTemplate: body.dayTemplate ?? existing.dayTemplate,
        phoneticsShadowingDone:
          typeof body.phoneticsShadowingDone === "boolean"
            ? body.phoneticsShadowingDone
            : existing.phoneticsShadowingDone,
        fluencyDrillDone:
          typeof body.fluencyDrillDone === "boolean"
            ? body.fluencyDrillDone
            : existing.fluencyDrillDone,
        boardSimDone:
          typeof body.boardSimDone === "boolean"
            ? body.boardSimDone
            : existing.boardSimDone,
        cyclicSighingDone:
          typeof body.cyclicSighingDone === "boolean"
            ? body.cyclicSighingDone
            : existing.cyclicSighingDone,
        videoAuditDone:
          typeof body.videoAuditDone === "boolean"
            ? body.videoAuditDone
            : existing.videoAuditDone,
        minutesLogged:
          typeof body.minutesLogged === "number"
            ? Math.max(0, Math.round(body.minutesLogged))
            : existing.minutesLogged,
        notes:
          body.notes !== undefined
            ? body.notes?.trim() || null
            : existing.notes,
        updatedAt: now,
      })
      .where(eq(vivaDailySessions.id, existing.id))
      .returning();

    await syncDailyStudyScore(owner.userId, logDate, todayLogical);
    return NextResponse.json({ ok: true, session: updated });
  }

  const [inserted] = await db
    .insert(vivaDailySessions)
    .values({
      userId: owner.userId,
      logDate,
      phase: body.phase ?? defaultPhase,
      isFloorMode: body.isFloorMode ?? false,
      dayTemplate: body.dayTemplate ?? defaultDay,
      phoneticsShadowingDone: body.phoneticsShadowingDone ?? false,
      fluencyDrillDone: body.fluencyDrillDone ?? false,
      boardSimDone: body.boardSimDone ?? false,
      cyclicSighingDone: body.cyclicSighingDone ?? false,
      videoAuditDone: body.videoAuditDone ?? false,
      minutesLogged: Math.max(0, Math.round(body.minutesLogged ?? 0)),
      notes: body.notes?.trim() || null,
    })
    .returning();

  await syncDailyStudyScore(owner.userId, logDate, todayLogical);
  return NextResponse.json({ ok: true, session: inserted });
}
