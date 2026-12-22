import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { writingBackTranslations } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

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
    .delete(writingBackTranslations)
    .where(
      and(
        eq(writingBackTranslations.id, id),
        eq(writingBackTranslations.userId, owner.userId)
      )
    );

  return NextResponse.json({ ok: true });
}
