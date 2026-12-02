import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { duaVault } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const createDuaSchema = z.object({
  title: z.string().trim().min(1).max(120),
  arabicText: z.string().trim().max(1500).optional().nullable(),
  transliteration: z.string().trim().max(1500).optional().nullable(),
  meaningBn: z.string().trim().max(1500).optional().nullable(),
  meaningEn: z.string().trim().max(1500).optional().nullable(),
  category: z.string().trim().min(1).max(40).default("general"),
  isPinned: z.boolean().default(false),
});

export async function GET() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(duaVault)
    .where(eq(duaVault.userId, owner.userId))
    .orderBy(desc(duaVault.isPinned), desc(duaVault.createdAt));

  return NextResponse.json({
    duas: rows.map((r) => ({
      id: r.id,
      title: r.title,
      arabicText: r.arabicText,
      transliteration: r.transliteration,
      meaningBn: r.meaningBn,
      meaningEn: r.meaningEn,
      category: r.category,
      isPinned: r.isPinned,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createDuaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check required Dua fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const [inserted] = await db
    .insert(duaVault)
    .values({
      userId: owner.userId,
      title: d.title,
      arabicText: d.arabicText || null,
      transliteration: d.transliteration || null,
      meaningBn: d.meaningBn || null,
      meaningEn: d.meaningEn || null,
      category: d.category.toLowerCase(),
      isPinned: d.isPinned,
    })
    .returning();

  return NextResponse.json(
    {
      dua: {
        id: inserted.id,
        title: inserted.title,
        arabicText: inserted.arabicText,
        transliteration: inserted.transliteration,
        meaningBn: inserted.meaningBn,
        meaningEn: inserted.meaningEn,
        category: inserted.category,
        isPinned: inserted.isPinned,
        createdAt: inserted.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
