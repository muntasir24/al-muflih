import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { quranPlaylists } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid playlist id" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(quranPlaylists)
    .where(
      and(eq(quranPlaylists.id, id), eq(quranPlaylists.userId, owner.userId))
    )
    .returning({ id: quranPlaylists.id });

  if (!deleted) {
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: deleted.id });
}
