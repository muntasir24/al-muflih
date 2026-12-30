import { NextRequest, NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bcsVocabNotes, bcsVocabRevlogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { buildFsrsRevlogCsv } from "@/lib/bcs/fsrs6-optimizer";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") ?? "revlogs_csv";

  if (format === "khata_json") {
    const notes = await db
      .select()
      .from(bcsVocabNotes)
      .where(eq(bcsVocabNotes.userId, owner.userId))
      .orderBy(desc(bcsVocabNotes.createdAt));

    return new NextResponse(JSON.stringify({ notes }, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="53rd-bcs-note-khata.json"',
      },
    });
  }

  const revlogs = await db
    .select()
    .from(bcsVocabRevlogs)
    .where(eq(bcsVocabRevlogs.userId, owner.userId))
    .orderBy(asc(bcsVocabRevlogs.reviewedAt));

  return new NextResponse(buildFsrsRevlogCsv(revlogs), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="53rd-bcs-fsrs6-revlogs.csv"',
    },
  });
}
