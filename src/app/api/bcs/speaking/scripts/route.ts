import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsSpeakingVivaScripts, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { VIVA_SCRIPT_TEMPLATES } from "@/lib/bcs/speaking-types";

const patchScriptZ = z.object({
  slotCode: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(160).optional(),
  cueSituation: z.string().trim().max(220).optional(),
  cueTask: z.string().trim().max(220).optional(),
  cueActions: z.string().trim().max(280).optional(),
  cueResult: z.string().trim().max(240).optional(),
  incrementRehearsed: z.boolean().optional(),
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

  const parsed = patchScriptZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const tpl = VIVA_SCRIPT_TEMPLATES.find((t) => t.slotCode === d.slotCode);
  if (!tpl) {
    return NextResponse.json({ error: "Unknown script slot" }, { status: 400 });
  }

  const [existingRows, settingsRows] = await Promise.all([
    db
      .select()
      .from(bcsSpeakingVivaScripts)
      .where(
        and(
          eq(bcsSpeakingVivaScripts.userId, owner.userId),
          eq(bcsSpeakingVivaScripts.slotCode, d.slotCode)
        )
      )
      .limit(1),
    db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
  ]);

  const todayLogical = getLogicalDateString(
    settingsRows[0]?.timezone ?? "Asia/Dhaka",
    settingsRows[0]?.dayCutoffHour ?? 4
  );
  const existing = existingRows[0];
  const now = new Date();

  const nextRehearsedCount = d.incrementRehearsed
    ? (existing?.rehearsedCount ?? 0) + 1
    : existing?.rehearsedCount ?? 0;

  const [saved] = await db
    .insert(bcsSpeakingVivaScripts)
    .values({
      userId: owner.userId,
      scriptKind: tpl.scriptKind,
      slotCode: tpl.slotCode,
      competencyCategory: tpl.competencyCategory,
      title: d.title ?? existing?.title ?? tpl.title,
      cueSituation: d.cueSituation ?? existing?.cueSituation ?? "",
      cueTask: d.cueTask ?? existing?.cueTask ?? "",
      cueActions: d.cueActions ?? existing?.cueActions ?? "",
      cueResult: d.cueResult ?? existing?.cueResult ?? "",
      rehearsedCount: nextRehearsedCount,
      lastRehearsedDate: d.incrementRehearsed
        ? todayLogical
        : existing?.lastRehearsedDate ?? null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        bcsSpeakingVivaScripts.userId,
        bcsSpeakingVivaScripts.slotCode,
      ],
      set: {
        title: d.title ?? existing?.title ?? tpl.title,
        cueSituation: d.cueSituation ?? existing?.cueSituation ?? "",
        cueTask: d.cueTask ?? existing?.cueTask ?? "",
        cueActions: d.cueActions ?? existing?.cueActions ?? "",
        cueResult: d.cueResult ?? existing?.cueResult ?? "",
        rehearsedCount: nextRehearsedCount,
        lastRehearsedDate: d.incrementRehearsed
          ? todayLogical
          : existing?.lastRehearsedDate ?? null,
        updatedAt: now,
      },
    })
    .returning();

  return NextResponse.json({ script: saved });
}
