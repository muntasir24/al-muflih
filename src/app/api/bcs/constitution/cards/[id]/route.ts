import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsConstitutionCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchCardZ = z.object({
  frontPromptBn: z.string().trim().min(1).max(400).optional(),
  frontPromptEn: z.string().trim().min(1).max(400).optional(),
  backAnswerBn: z.string().trim().min(1).max(300).optional(),
  backAnswerEn: z.string().trim().min(1).max(300).optional(),
  personalMemoryCue: z.string().trim().max(400).nullable().optional(),
  trapContrastNote: z.string().trim().max(400).nullable().optional(),
  clearLeechRepair: z.boolean().optional(),
  suspended: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid card ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchCardZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updateSet: Record<string, unknown> = { updatedAt: new Date() };
  if (d.frontPromptBn !== undefined) updateSet.frontPromptBn = d.frontPromptBn;
  if (d.frontPromptEn !== undefined) updateSet.frontPromptEn = d.frontPromptEn;
  if (d.backAnswerBn !== undefined) updateSet.backAnswerBn = d.backAnswerBn;
  if (d.backAnswerEn !== undefined) updateSet.backAnswerEn = d.backAnswerEn;
  if (d.personalMemoryCue !== undefined) {
    updateSet.personalMemoryCue = d.personalMemoryCue;
  }
  if (d.trapContrastNote !== undefined) {
    updateSet.trapContrastNote = d.trapContrastNote;
  }
  if (d.clearLeechRepair) {
    updateSet.needsLeechRepair = false;
  }
  if (d.suspended !== undefined) {
    updateSet.suspended = d.suspended;
  }

  const updated = await db
    .update(bcsConstitutionCards)
    .set(updateSet)
    .where(
      and(
        eq(bcsConstitutionCards.id, id),
        eq(bcsConstitutionCards.userId, owner.userId)
      )
    )
    .returning();

  if (!updated[0]) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  return NextResponse.json({ card: updated[0] });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid card ID" }, { status: 400 });
  }

  const deleted = await db
    .delete(bcsConstitutionCards)
    .where(
      and(
        eq(bcsConstitutionCards.id, id),
        eq(bcsConstitutionCards.userId, owner.userId)
      )
    )
    .returning({ id: bcsConstitutionCards.id });

  if (!deleted[0]) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
