import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { vivaMockBoards } from "@/db/schema";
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
    videoMutedAuditDone?: boolean;
    videoAudioAuditDone?: boolean;
    notes?: string | null;
  };

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof body.videoMutedAuditDone === "boolean") {
    patch.videoMutedAuditDone = body.videoMutedAuditDone;
  }
  if (typeof body.videoAudioAuditDone === "boolean") {
    patch.videoAudioAuditDone = body.videoAudioAuditDone;
  }
  if (body.notes !== undefined) {
    patch.notes = body.notes?.trim() || null;
  }

  const [updated] = await db
    .update(vivaMockBoards)
    .set(patch)
    .where(
      and(eq(vivaMockBoards.id, id), eq(vivaMockBoards.userId, owner.userId))
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Board not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, board: updated });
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
    .delete(vivaMockBoards)
    .where(
      and(eq(vivaMockBoards.id, id), eq(vivaMockBoards.userId, owner.userId))
    );

  return NextResponse.json({ ok: true });
}
