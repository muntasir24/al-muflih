import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { syllabusHtmlFiles, syllabusNodes, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB per HTML file

const uploadJsonSchema = z.object({
  nodeId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(180),
  htmlContent: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let nodeId = "";
  let fileName = "";
  let htmlContent = "";

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    nodeId = String(formData.get("nodeId") ?? "").trim();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an .html file." },
        { status: 400 }
      );
    }
    fileName = file.name.trim();
    if (file.size > MAX_HTML_BYTES) {
      return NextResponse.json(
        { error: "HTML file exceeds 2 MB limit." },
        { status: 400 }
      );
    }
    htmlContent = await file.text();
  } else {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }
    const parsed = uploadJsonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    nodeId = parsed.data.nodeId;
    fileName = parsed.data.fileName;
    htmlContent = parsed.data.htmlContent;
  }

  if (!z.string().uuid().safeParse(nodeId).success) {
    return NextResponse.json({ error: "Invalid nodeId" }, { status: 400 });
  }

  if (!/\.html?$/i.test(fileName)) {
    return NextResponse.json(
      { error: "Only .html or .htm files are supported." },
      { status: 400 }
    );
  }

  const fileSize = Buffer.byteLength(htmlContent, "utf8");
  if (fileSize === 0 || fileSize > MAX_HTML_BYTES) {
    return NextResponse.json(
      { error: "HTML file must be between 1 byte and 2 MB." },
      { status: 400 }
    );
  }

  const [node] = await db
    .select({ id: syllabusNodes.id })
    .from(syllabusNodes)
    .where(
      and(eq(syllabusNodes.id, nodeId), eq(syllabusNodes.userId, owner.userId))
    )
    .limit(1);

  if (!node) {
    return NextResponse.json({ error: "Topic branch not found" }, { status: 404 });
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

  const [saved] = await db
    .insert(syllabusHtmlFiles)
    .values({
      userId: owner.userId,
      nodeId,
      fileName,
      fileSize,
      htmlContent,
      uploadedDate: todayLogical,
    })
    .returning({
      id: syllabusHtmlFiles.id,
      nodeId: syllabusHtmlFiles.nodeId,
      fileName: syllabusHtmlFiles.fileName,
      fileSize: syllabusHtmlFiles.fileSize,
      uploadedDate: syllabusHtmlFiles.uploadedDate,
      createdAt: syllabusHtmlFiles.createdAt,
    });

  await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

  return NextResponse.json(
    {
      file: {
        ...saved,
        createdAt: saved.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
