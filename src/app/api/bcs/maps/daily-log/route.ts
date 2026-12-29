import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsMapDailyLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchDailyZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sessionMode: z.enum(["daily_15m", "emergency_5m", "exam_sim_15m"]).optional(),
  activePhaseNumber: z.number().int().min(1).max(5).optional(),
  targetMapCode: z
    .enum(["M1", "M2", "M3", "M4", "M5", "M6", "M7"])
    .optional(),
  targetOverlayCode: z
    .enum(["O1", "O2", "O3", "O4", "O5", "O6"])
    .nullable()
    .optional(),
  coldDueMapsAttempted: z.number().int().min(0).max(50).optional(),
  coldDueMapsPassed: z.number().int().min(0).max(50).optional(),
  block1Done: z.boolean().optional(),
  targetDrawsCount: z.number().int().min(0).max(100).optional(),
  krChecksCount: z.number().int().min(0).max(100).optional(),
  bendDrillRepeated5x: z.boolean().optional(),
  noTracingHonored: z.boolean().optional(),
  block2Done: z.boolean().optional(),
  gauntletMapCodes: z.array(z.string().max(10)).max(10).optional(),
  gauntletTimesSecs: z.array(z.number().int().min(0).max(600)).max(10).optional(),
  block3Done: z.boolean().optional(),
  oneLineErrorLog: z.string().max(400).nullable().optional(),
  tomorrowFixNote: z.string().max(400).nullable().optional(),
  neonAuditDone: z.boolean().optional(),
  block4Done: z.boolean().optional(),
  emergencyColdDueDone: z.boolean().optional(),
  emergencyQuickM1Done: z.boolean().optional(),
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

  const parsed = patchDailyZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date();

  const insertValues: typeof bcsMapDailyLogs.$inferInsert = {
    userId: owner.userId,
    logDate: d.logDate,
    sessionMode: d.sessionMode ?? "daily_15m",
    activePhaseNumber: d.activePhaseNumber ?? 1,
    targetMapCode: d.targetMapCode ?? "M1",
    targetOverlayCode: d.targetOverlayCode ?? null,
    coldDueMapsAttempted: d.coldDueMapsAttempted ?? 0,
    coldDueMapsPassed: d.coldDueMapsPassed ?? 0,
    block1Done: d.block1Done ?? false,
    targetDrawsCount: d.targetDrawsCount ?? 0,
    krChecksCount: d.krChecksCount ?? 0,
    bendDrillRepeated5x: d.bendDrillRepeated5x ?? false,
    noTracingHonored: d.noTracingHonored ?? true,
    block2Done: d.block2Done ?? false,
    gauntletMapCodes: d.gauntletMapCodes ?? [],
    gauntletTimesSecs: d.gauntletTimesSecs ?? [],
    block3Done: d.block3Done ?? false,
    oneLineErrorLog: d.oneLineErrorLog ?? null,
    tomorrowFixNote: d.tomorrowFixNote ?? null,
    neonAuditDone: d.neonAuditDone ?? false,
    block4Done: d.block4Done ?? false,
    emergencyColdDueDone: d.emergencyColdDueDone ?? false,
    emergencyQuickM1Done: d.emergencyQuickM1Done ?? false,
    updatedAt: now,
  };

  const updateSet: Record<string, unknown> = { updatedAt: now };
  const keys = Object.keys(d) as Array<keyof typeof d>;
  for (const key of keys) {
    if (key === "logDate") continue;
    if (d[key] !== undefined) {
      updateSet[key] = d[key];
    }
  }

  const [saved] = await db
    .insert(bcsMapDailyLogs)
    .values(insertValues)
    .onConflictDoUpdate({
      target: [bcsMapDailyLogs.userId, bcsMapDailyLogs.logDate],
      set: updateSet,
    })
    .returning();

  return NextResponse.json({ dailyLog: saved });
}
