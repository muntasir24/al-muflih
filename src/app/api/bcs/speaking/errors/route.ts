import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsSpeakingErrorItems, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { addDaysToIsoDate } from "@/lib/bcs/speaking-server";

const errorItemInputZ = z.object({
  errorCategory: z.string().trim().max(60).default("sva_3rd_person"),
  originalSlip: z.string().trim().min(1).max(320),
  selfRepairHint: z.string().trim().max(240).optional().default(""),
  officerUpgrade: z.string().trim().min(1).max(360),
  whyReason: z.string().trim().max(280).optional().default(""),
});

const postBodyZ = z.union([
  z.object({ items: z.array(errorItemInputZ).min(1).max(10) }),
  errorItemInputZ,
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

  const parsed = postBodyZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settingsRow = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const todayLogical = getLogicalDateString(
    settingsRow[0]?.timezone ?? "Asia/Dhaka",
    settingsRow[0]?.dayCutoffHour ?? 4
  );
  const nextDue = addDaysToIsoDate(todayLogical, 1); // +1d first spaced repetition

  const list = "items" in parsed.data ? parsed.data.items : [parsed.data];
  const now = new Date();

  const inserted = await db
    .insert(bcsSpeakingErrorItems)
    .values(
      list.map((it) => ({
        userId: owner.userId,
        createdLogDate: todayLogical,
        errorCategory: it.errorCategory,
        originalSlip: it.originalSlip,
        selfRepairHint: it.selfRepairHint || null,
        officerUpgrade: it.officerUpgrade,
        whyReason: it.whyReason || null,
        intervalStage: 0,
        nextDueLogDate: nextDue,
        timesSpoken3x: 1,
        isMastered: false,
        lastPracticedDate: todayLogical,
        updatedAt: now,
      }))
    )
    .returning();

  return NextResponse.json(
    { createdCount: inserted.length, items: inserted },
    { status: 201 }
  );
}
