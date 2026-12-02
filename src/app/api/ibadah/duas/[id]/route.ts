import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { duaVault } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const updateDuaSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  arabicText: z.string().trim().max(1500).nullable().optional(),
  transliteration: z.string().trim().max(1500).nullable().optional(),
  meaningBn: z.string().trim().max(1500).nullable().optional(),
  meaningEn: z.string().trim().max(1500).nullable().optional(),
  category: z.string().trim().min(1).max(40).optional(),
  isPinned: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateDuaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Dua update" }, { status: 400 });
  }

  const d = parsed.data;
  const updateSet: Record<string, unknown> = {};
  if (d.title !== undefined) updateSet.title = d.title;
  if (d.arabicText !== undefined) updateSet.arabicText = d.arabicText;
  if (d.transliteration !== undefined)
    updateSet.transliteration = d.transliteration;
  if (d.meaningBn !== undefined) updateSet.meaningBn = d.meaningBn;
  if (d.meaningEn !== undefined) updateSet.meaningEn = d.meaningEn;
  if (d.category !== undefined) updateSet.category = d.category.toLowerCase();
  if (d.isPinned !== undefined) updateSet.isPinned = d.isPinned;

  const [updated] = await db
    .update(duaVault)
    .set(updateSet)
    .where(and(eq(duaVault.id, id), eq(duaVault.userId, owner.userId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Dua not found" }, { status: 404 });
  }

  return NextResponse.json({
    dua: {
      id: updated.id,
      title: updated.title,
      arabicText: updated.arabicText,
      transliteration: updated.transliteration,
      meaningBn: updated.meaningBn,
      meaningEn: updated.meaningEn,
      category: updated.category,
      isPinned: updated.isPinned,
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
    .delete(duaVault)
    .where(and(eq(duaVault.id, id), eq(duaVault.userId, owner.userId)));

  return NextResponse.json({ deleted: true });
}
