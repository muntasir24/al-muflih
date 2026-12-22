import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, writingDataBankItems } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";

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
    markRecalled?: boolean;
    headline?: string;
    verifiedFacts?: string;
    sourceCitation?: string;
    bcsApplication?: string;
  };

  const [existing] = await db
    .select()
    .from(writingDataBankItems)
    .where(
      and(
        eq(writingDataBankItems.id, id),
        eq(writingDataBankItems.userId, owner.userId)
      )
    )
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  const [settings] = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const todayLogical = getLogicalDateString(
    settings?.timezone ?? "Asia/Dhaka",
    settings?.dayCutoffHour ?? 4
  );

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (body.markRecalled) {
    patch.lastRecalledDate = todayLogical;
    patch.recallCount = existing.recallCount + 1;
  }
  if (body.headline?.trim()) patch.headline = body.headline.trim();
  if (body.verifiedFacts?.trim()) patch.verifiedFacts = body.verifiedFacts.trim();
  if (body.sourceCitation?.trim())
    patch.sourceCitation = body.sourceCitation.trim();
  if (body.bcsApplication?.trim())
    patch.bcsApplication = body.bcsApplication.trim();

  const [updated] = await db
    .update(writingDataBankItems)
    .set(patch)
    .where(eq(writingDataBankItems.id, existing.id))
    .returning();

  return NextResponse.json({
    ok: true,
    item: {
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
    .delete(writingDataBankItems)
    .where(
      and(
        eq(writingDataBankItems.id, id),
        eq(writingDataBankItems.userId, owner.userId)
      )
    );

  return NextResponse.json({ ok: true });
}
