import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsMapUserProgress } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchProgressZ = z.object({
  setupTransparentOverlaysDone: z.boolean().optional(),
  setupBlankSheetsPenDone: z.boolean().optional(),
  setupLeitnerEnvelopeDone: z.boolean().optional(),
  cadreAuditFixesReviewed: z.record(z.string(), z.boolean()).optional(),
  phaseGraduationsPassed: z.record(z.string(), z.boolean()).optional(),
  preferredLabelLanguage: z.enum(["bn", "en"]).optional(),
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

  const parsed = patchProgressZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date();

  const insertValues: typeof bcsMapUserProgress.$inferInsert = {
    userId: owner.userId,
    setupTransparentOverlaysDone: d.setupTransparentOverlaysDone ?? false,
    setupBlankSheetsPenDone: d.setupBlankSheetsPenDone ?? false,
    setupLeitnerEnvelopeDone: d.setupLeitnerEnvelopeDone ?? false,
    cadreAuditFixesReviewed: d.cadreAuditFixesReviewed ?? {},
    phaseGraduationsPassed: d.phaseGraduationsPassed ?? {},
    preferredLabelLanguage: d.preferredLabelLanguage ?? "bn",
    updatedAt: now,
  };

  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.setupTransparentOverlaysDone !== undefined) {
    updateSet.setupTransparentOverlaysDone = d.setupTransparentOverlaysDone;
  }
  if (d.setupBlankSheetsPenDone !== undefined) {
    updateSet.setupBlankSheetsPenDone = d.setupBlankSheetsPenDone;
  }
  if (d.setupLeitnerEnvelopeDone !== undefined) {
    updateSet.setupLeitnerEnvelopeDone = d.setupLeitnerEnvelopeDone;
  }
  if (d.cadreAuditFixesReviewed !== undefined) {
    updateSet.cadreAuditFixesReviewed = d.cadreAuditFixesReviewed;
  }
  if (d.phaseGraduationsPassed !== undefined) {
    updateSet.phaseGraduationsPassed = d.phaseGraduationsPassed;
  }
  if (d.preferredLabelLanguage !== undefined) {
    updateSet.preferredLabelLanguage = d.preferredLabelLanguage;
  }

  const [saved] = await db
    .insert(bcsMapUserProgress)
    .values(insertValues)
    .onConflictDoUpdate({
      target: bcsMapUserProgress.userId,
      set: updateSet,
    })
    .returning();

  return NextResponse.json({ userProgress: saved });
}
