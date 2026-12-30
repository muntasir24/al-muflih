import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getApiOwner, invalidateOwnerSettingsCache } from "@/lib/auth/owner";

const profileZ = z.object({
  honorsSubject: z.string().trim().max(100).optional().default(""),
  degreeTitle: z.string().trim().max(100).optional().default(""),
  homeDistrict: z.string().trim().max(80).optional().default(""),
  firstCadre: z.string().trim().max(80).optional().default(""),
  secondCadre: z.string().trim().max(80).optional().default(""),
});

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = profileZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const now = new Date();
  await db
    .update(userSettings)
    .set({
      bcsVivaProfile: parsed.data,
      updatedAt: now,
    })
    .where(eq(userSettings.userId, owner.userId));

  invalidateOwnerSettingsCache(owner.userId);
  return NextResponse.json({ vivaProfile: parsed.data });
}
