import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { vivaSpokenErrors } from "@/db/schema";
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
  const body = (await request.json()) as { mastered?: boolean };

  const [updated] = await db
    .update(vivaSpokenErrors)
    .set({ mastered: Boolean(body.mastered) })
    .where(
      and(
        eq(vivaSpokenErrors.id, id),
        eq(vivaSpokenErrors.userId, owner.userId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Error not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, error: updated });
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
    .delete(vivaSpokenErrors)
    .where(
      and(
        eq(vivaSpokenErrors.id, id),
        eq(vivaSpokenErrors.userId, owner.userId)
      )
    );

  return NextResponse.json({ ok: true });
}
