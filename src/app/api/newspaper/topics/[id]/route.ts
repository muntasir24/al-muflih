import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { newspaperDailyLogs, newspaperTopics, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

const MAX_HTML_CHARS = 600_000;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const [topic] = await db
    .select()
    .from(newspaperTopics)
    .where(
      and(eq(newspaperTopics.id, id), eq(newspaperTopics.userId, owner.userId))
    )
    .limit(1);

  if (!topic) {
    return NextResponse.json({ error: "Topic not found." }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    topic: {
      ...topic,
      createdAt: topic.createdAt.toISOString(),
      updatedAt: topic.updatedAt.toISOString(),
    },
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    title?: string;
    category?: string;
    sourcePaper?: string | null;
    keyTakeaway?: string | null;
    status?: "to_research" | "animated_understood";
    geminiLink?: string | null;
    animationHtml?: string | null;
    animationFileName?: string | null;
  };

  if (body.animationHtml && body.animationHtml.length > MAX_HTML_CHARS) {
    return NextResponse.json(
      { error: "Animation HTML exceeds 600 KB limit." },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (body.title?.trim()) patch.title = body.title.trim();
  if (body.category?.trim()) patch.category = body.category.trim();
  if (body.sourcePaper !== undefined)
    patch.sourcePaper = body.sourcePaper?.trim() || null;
  if (body.keyTakeaway !== undefined)
    patch.keyTakeaway = body.keyTakeaway?.trim() || null;
  if (body.geminiLink !== undefined)
    patch.geminiLink = body.geminiLink?.trim() || null;
  if (body.animationHtml !== undefined) {
    patch.animationHtml = body.animationHtml?.trim() || null;
    if (body.animationHtml && !body.status) {
      patch.status = "animated_understood";
    }
  }
  if (body.animationFileName !== undefined) {
    patch.animationFileName = body.animationFileName?.trim() || null;
  }
  if (
    body.status === "to_research" ||
    body.status === "animated_understood"
  ) {
    patch.status = body.status;
  }

  const [updated] = await db
    .update(newspaperTopics)
    .set(patch)
    .where(
      and(eq(newspaperTopics.id, id), eq(newspaperTopics.userId, owner.userId))
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Topic not found." }, { status: 404 });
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

  if (updated.status === "animated_understood") {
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
        .set({ step5AnimateResearch: true, updatedAt: now })
        .where(eq(newspaperDailyLogs.id, existingLog.id));
    } else {
      await db.insert(newspaperDailyLogs).values({
        userId: owner.userId,
        logDate: todayLogical,
        step5AnimateResearch: true,
      });
    }
  }

  await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

  return NextResponse.json({
    ok: true,
    topic: {
      id: updated.id,
      logDate: updated.logDate,
      title: updated.title,
      category: updated.category,
      sourcePaper: updated.sourcePaper,
      keyTakeaway: updated.keyTakeaway,
      status: updated.status,
      geminiLink: updated.geminiLink,
      hasAnimationHtml: Boolean(updated.animationHtml),
      animationFileName: updated.animationFileName,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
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
    .delete(newspaperTopics)
    .where(
      and(eq(newspaperTopics.id, id), eq(newspaperTopics.userId, owner.userId))
    );

  return NextResponse.json({ ok: true });
}
