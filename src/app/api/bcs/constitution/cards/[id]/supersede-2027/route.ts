import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsConstitutionCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";

const supersedeZ = z.object({
  frontPromptBn: z.string().trim().min(2).max(400).optional(),
  frontPromptEn: z.string().trim().min(2).max(400).optional(),
  newBackAnswerBn: z.string().trim().min(2).max(320),
  newBackAnswerEn: z.string().trim().min(2).max(320),
  livingLawBadge: z.string().trim().min(2).max(40).default("2027_UPDATE"),
  elaborationWhyHook: z.string().trim().max(400).optional(),
});

export async function POST(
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

  const parsed = supersedeZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existingRows = await db
    .select()
    .from(bcsConstitutionCards)
    .where(
      and(
        eq(bcsConstitutionCards.id, id),
        eq(bcsConstitutionCards.userId, owner.userId)
      )
    )
    .limit(1);

  const oldCard = existingRows[0];
  if (!oldCard) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const now = new Date();
  const todayLogical = getLogicalDateString("Asia/Dhaka", 4, now);
  const d = parsed.data;

  const [newCard] = await db
    .insert(bcsConstitutionCards)
    .values({
      userId: owner.userId,
      presetId: oldCard.presetId,
      seedCode: null,
      unitNumber: oldCard.unitNumber,
      articleKey: oldCard.articleKey,
      partNumber: oldCard.partNumber,
      tier: oldCard.tier,
      cardTag: "AMD",
      direction: oldCard.direction,
      frontPromptBn: d.frontPromptBn ?? oldCard.frontPromptBn,
      frontPromptEn: d.frontPromptEn ?? oldCard.frontPromptEn,
      backAnswerBn: d.newBackAnswerBn,
      backAnswerEn: d.newBackAnswerEn,
      elaborationWhyHook:
        d.elaborationWhyHook ??
        `Updated via HIST-PRE-2027 protocol (${todayLogical}).`,
      trapContrastNote: `Superseded Pre-2027 Rule: ${oldCard.backAnswerEn}`,
      unlocked: true,
      unlockedLogDate: todayLogical,
      livingLawBadge: d.livingLawBadge,
      dueAt: now,
    })
    .returning();

  await db
    .update(bcsConstitutionCards)
    .set({
      isHistoricalPre2027: true,
      suspended: true,
      supersededByCardId: newCard.id,
      livingLawBadge: "HIST-PRE-2027",
      updatedAt: now,
    })
    .where(eq(bcsConstitutionCards.id, oldCard.id));

  return NextResponse.json(
    { oldCardId: oldCard.id, newCard },
    { status: 201 }
  );
}
