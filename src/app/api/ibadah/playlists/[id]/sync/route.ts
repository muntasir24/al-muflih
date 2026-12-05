import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiOwner } from "@/lib/auth/owner";
import { syncPlaylistFromYoutube } from "@/lib/ibadah/playlists-server";

export async function POST(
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

  const playlist = await syncPlaylistFromYoutube(owner.userId, id);
  if (!playlist) {
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
  }

  return NextResponse.json({ playlist });
}
