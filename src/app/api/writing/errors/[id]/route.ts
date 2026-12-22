import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { writingErrorLogs } from "@/db/schema";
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
    reviewedDay7?: boolean;
    reviewedDay21?: boolean;
  };

  const patch: Record<string, unknown> = {};
  if (typeof body.reviewedDay7 === "boolean") {
    patch.reviewedDay7 = body.reviewedDay7;
  }
  if (typeof body.reviewedDay21 === "boolean") {
    patch.reviewedDay21 = body.reviewedDay21;
  }

  const [updated] = await db
    .update(writingErrorLogs)
    .set(patch)
    .where(
      and(
        eq(writingErrorLogs.id, id),
        eq(writingErrorLogs.userId, owner.userId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Error log not found." }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    errorLog: {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
    },
  });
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
    .delete(writingErrorLogs)
    .where(
      and(
        eq(writingErrorLogs.id, id),
        eq(writingErrorLogs.userId, owner.userId)
      )
    );

  return NextResponse.json({ ok: true });
}
