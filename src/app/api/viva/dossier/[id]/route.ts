import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, vivaDossierEntries } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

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
    title?: string;
    bulletsEn?: string;
    bulletsBn?: string;
    markRehearsed?: boolean;
  };

  const [existing] = await db
    .select()
    .from(vivaDossierEntries)
    .where(
      and(
        eq(vivaDossierEntries.id, id),
        eq(vivaDossierEntries.userId, owner.userId)
      )
    )
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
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
  if (body.title?.trim()) patch.title = body.title.trim();
  if (body.bulletsEn !== undefined) patch.bulletsEn = body.bulletsEn;
  if (body.bulletsBn !== undefined) patch.bulletsBn = body.bulletsBn;
  if (body.markRehearsed) {
    patch.rehearsedCount = existing.rehearsedCount + 1;
    patch.lastRehearsedDate = todayLogical;
  }

  const [updated] = await db
    .update(vivaDossierEntries)
    .set(patch)
    .where(eq(vivaDossierEntries.id, existing.id))
    .returning();

  if (body.markRehearsed) {
    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);
  }

  return NextResponse.json({
    ok: true,
    entry: { ...updated, createdAt: updated.createdAt.toISOString() },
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
    .delete(vivaDossierEntries)
    .where(
      and(
        eq(vivaDossierEntries.id, id),
        eq(vivaDossierEntries.userId, owner.userId)
      )
    );

  return NextResponse.json({ ok: true });
}
