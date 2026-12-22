import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  normalizeWritingSettings,
  type WritingSettingsDTO,
} from "@/lib/writing/types";

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    writingSettings?: Partial<WritingSettingsDTO>;
  };

  const [existing] = await db
    .select({ writingSettings: userSettings.writingSettings })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const merged = normalizeWritingSettings({
    ...(existing?.writingSettings ?? {}),
    ...(body.writingSettings ?? {}),
  });

  await db
    .update(userSettings)
    .set({
      writingSettings: merged,
      updatedAt: new Date(),
    })
    .where(eq(userSettings.userId, owner.userId));

  return NextResponse.json({ ok: true, writingSettings: merged });
}
