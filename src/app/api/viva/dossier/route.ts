import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { vivaDossierEntries } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    pillar?: number;
    title?: string;
    bulletsEn?: string;
    bulletsBn?: string;
  };

  const title = body.title?.trim();
  if (!title) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }

  const pillar =
    body.pillar === 2 || body.pillar === 3 || body.pillar === 4
      ? body.pillar
      : 1;
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 36);

  const [inserted] = await db
    .insert(vivaDossierEntries)
    .values({
      userId: owner.userId,
      entryKey: `custom-p${pillar}-${slug}-${Date.now().toString(36)}`,
      pillar,
      title,
      bulletsEn: body.bulletsEn?.trim() || "",
      bulletsBn: body.bulletsBn?.trim() || "",
    })
    .returning();

  return NextResponse.json({
    ok: true,
    entry: { ...inserted, createdAt: inserted.createdAt.toISOString() },
  });
}
