import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { vocabCards } from "@/db/schema";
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
  try {
    const body = (await request.json()) as {
      leechHookMd?: string | null;
      meaningBn?: string;
      contextSentence?: string;
      nuanceEn?: string;
    };

    const [existing] = await db
      .select()
      .from(vocabCards)
      .where(and(eq(vocabCards.id, id), eq(vocabCards.userId, owner.userId)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Card not found." }, { status: 404 });
    }

    const [updated] = await db
      .update(vocabCards)
      .set({
        leechHookMd:
          body.leechHookMd !== undefined
            ? body.leechHookMd?.trim() || null
            : existing.leechHookMd,
        meaningBn: body.meaningBn?.trim() || existing.meaningBn,
        contextSentence: body.contextSentence?.trim() || existing.contextSentence,
        nuanceEn: body.nuanceEn?.trim() || existing.nuanceEn,
        updatedAt: new Date(),
      })
      .where(eq(vocabCards.id, id))
      .returning();

    return NextResponse.json({ ok: true, cardId: updated.id });
  } catch (err) {
    console.error("Failed to update vocab card:", err);
    return NextResponse.json(
      { error: "Failed to update vocab card." },
      { status: 500 }
    );
  }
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
    .delete(vocabCards)
    .where(and(eq(vocabCards.id, id), eq(vocabCards.userId, owner.userId)));

  return NextResponse.json({ ok: true });
}
