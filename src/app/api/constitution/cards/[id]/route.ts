import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { constitutionCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    leechHookMd?: string | null;
    frontPrompt?: string;
    backAnswer?: string;
  };

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (body.leechHookMd !== undefined) {
    patch.leechHookMd = body.leechHookMd?.trim() || null;
  }
  if (body.frontPrompt?.trim()) {
    patch.frontPrompt = body.frontPrompt.trim();
  }
  if (body.backAnswer?.trim()) {
    patch.backAnswer = body.backAnswer.trim();
  }

  const [updated] = await db
    .update(constitutionCards)
    .set(patch)
    .where(
      and(
        eq(constitutionCards.id, id),
        eq(constitutionCards.userId, owner.userId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Card not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, card: updated });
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
  await db
    .delete(constitutionCards)
    .where(
      and(
        eq(constitutionCards.id, id),
        eq(constitutionCards.userId, owner.userId)
      )
    );

  return NextResponse.json({ ok: true });
}
