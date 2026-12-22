import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { normalizeVivaSettings, type VivaSettingsDTO } from "@/lib/viva/types";

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    vivaSettings?: Partial<VivaSettingsDTO>;
  };

  const [existing] = await db
    .select({ vivaSettings: userSettings.vivaSettings })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const merged = normalizeVivaSettings({
    ...(existing?.vivaSettings ?? {}),
    ...(body.vivaSettings ?? {}),
  });

  await db
    .update(userSettings)
    .set({ vivaSettings: merged, updatedAt: new Date() })
    .where(eq(userSettings.userId, owner.userId));

  return NextResponse.json({ ok: true, vivaSettings: merged });
}
