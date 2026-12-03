import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { syllabusHtmlFiles, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid file id" }, { status: 400 });
  }

  const [file] = await db
    .select()
    .from(syllabusHtmlFiles)
    .where(
      and(
        eq(syllabusHtmlFiles.id, id),
        eq(syllabusHtmlFiles.userId, owner.userId)
      )
    )
    .limit(1);

  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const format = request.nextUrl.searchParams.get("format");
  if (format === "json") {
    return NextResponse.json({
      id: file.id,
      fileName: file.fileName,
      fileSize: file.fileSize,
      uploadedDate: file.uploadedDate,
      htmlContent: file.htmlContent,
    });
  }

  // Serve directly as sandboxed HTML for opening in a new browser tab
  return new NextResponse(file.htmlContent, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox allow-scripts allow-forms",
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
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid file id" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(syllabusHtmlFiles)
    .where(
      and(
        eq(syllabusHtmlFiles.id, id),
        eq(syllabusHtmlFiles.userId, owner.userId)
      )
    )
    .returning({
      id: syllabusHtmlFiles.id,
      uploadedDate: syllabusHtmlFiles.uploadedDate,
    });

  if (!deleted) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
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

  await syncDailyStudyScore(owner.userId, deleted.uploadedDate, todayLogical);

  return NextResponse.json({ deleted: true, id: deleted.id });
}
