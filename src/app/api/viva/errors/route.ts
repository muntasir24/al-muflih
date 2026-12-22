import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, vivaSpokenErrors } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    category?: string;
    slipText?: string;
    targetFix?: string;
    drillPhrase?: string;
  };

  const slipText = body.slipText?.trim();
  const targetFix = body.targetFix?.trim();
  if (!slipText || !targetFix) {
    return NextResponse.json(
      { error: "Both slip and target fix are required." },
      { status: 400 }
    );
  }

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

  const [inserted] = await db
    .insert(vivaSpokenErrors)
    .values({
      userId: owner.userId,
      logDate: todayLogical,
      category: body.category?.trim() || "preposition",
      slipText,
      targetFix,
      drillPhrase: body.drillPhrase?.trim() || targetFix,
    })
    .returning();

  return NextResponse.json({
    ok: true,
    error: { ...inserted, createdAt: inserted.createdAt.toISOString() },
  });
}
