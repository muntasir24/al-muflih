import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { newspaperDailyLogs, newspaperTopics, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

const MAX_HTML_CHARS = 600_000;

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    title?: string;
    category?: string;
    sourcePaper?: string | null;
    keyTakeaway?: string | null;
    geminiLink?: string | null;
    animationHtml?: string | null;
    animationFileName?: string | null;
  };

  const title = body.title?.trim();
  if (!title) {
    return NextResponse.json(
      { error: "Topic title is required." },
      { status: 400 }
    );
  }

  const animationHtml = body.animationHtml?.trim() || null;
  if (animationHtml && animationHtml.length > MAX_HTML_CHARS) {
    return NextResponse.json(
      { error: "Animation HTML exceeds 600 KB limit." },
      { status: 400 }
    );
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

  const status = animationHtml ? "animated_understood" : "to_research";

  const [inserted] = await db
    .insert(newspaperTopics)
    .values({
      userId: owner.userId,
      logDate: todayLogical,
      title,
      category: body.category?.trim() || "Bangladesh",
      sourcePaper: body.sourcePaper?.trim() || null,
      keyTakeaway: body.keyTakeaway?.trim() || null,
      status,
      geminiLink: body.geminiLink?.trim() || null,
      animationHtml,
      animationFileName: body.animationFileName?.trim() || null,
    })
    .returning();

  // Auto-tick step 4 (and step 5 if animation already attached)
  const now = new Date();
  const [existingLog] = await db
    .select()
    .from(newspaperDailyLogs)
    .where(
      and(
        eq(newspaperDailyLogs.userId, owner.userId),
        eq(newspaperDailyLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  if (existingLog) {
    await db
      .update(newspaperDailyLogs)
      .set({
        step4CaptureTopics: true,
        step5AnimateResearch: animationHtml
          ? true
          : existingLog.step5AnimateResearch,
        updatedAt: now,
      })
      .where(eq(newspaperDailyLogs.id, existingLog.id));
  } else {
    await db.insert(newspaperDailyLogs).values({
      userId: owner.userId,
      logDate: todayLogical,
      step4CaptureTopics: true,
      step5AnimateResearch: Boolean(animationHtml),
    });
  }

  await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

  return NextResponse.json({
    ok: true,
    topic: {
      id: inserted.id,
      logDate: inserted.logDate,
      title: inserted.title,
      category: inserted.category,
      sourcePaper: inserted.sourcePaper,
      keyTakeaway: inserted.keyTakeaway,
      status: inserted.status,
      geminiLink: inserted.geminiLink,
      hasAnimationHtml: Boolean(inserted.animationHtml),
      animationFileName: inserted.animationFileName,
      createdAt: inserted.createdAt.toISOString(),
      updatedAt: inserted.updatedAt.toISOString(),
    },
  });
}
