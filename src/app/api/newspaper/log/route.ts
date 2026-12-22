import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { newspaperDailyLogs, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    logDate?: string;
    step1ReadNotebookLm?: boolean;
    step2ListenPodcast?: boolean;
    step3GenerateQuiz?: boolean;
    step4CaptureTopics?: boolean;
    step5AnimateResearch?: boolean;
    sourcesRead?: string | null;
    quizScore?: string | null;
    notes?: string | null;
  };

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
  const logDate = body.logDate?.trim() || todayLogical;

  const [existing] = await db
    .select()
    .from(newspaperDailyLogs)
    .where(
      and(
        eq(newspaperDailyLogs.userId, owner.userId),
        eq(newspaperDailyLogs.logDate, logDate)
      )
    )
    .limit(1);

  const now = new Date();
  if (existing) {
    const [updated] = await db
      .update(newspaperDailyLogs)
      .set({
        step1ReadNotebookLm:
          typeof body.step1ReadNotebookLm === "boolean"
            ? body.step1ReadNotebookLm
            : existing.step1ReadNotebookLm,
        step2ListenPodcast:
          typeof body.step2ListenPodcast === "boolean"
            ? body.step2ListenPodcast
            : existing.step2ListenPodcast,
        step3GenerateQuiz:
          typeof body.step3GenerateQuiz === "boolean"
            ? body.step3GenerateQuiz
            : existing.step3GenerateQuiz,
        step4CaptureTopics:
          typeof body.step4CaptureTopics === "boolean"
            ? body.step4CaptureTopics
            : existing.step4CaptureTopics,
        step5AnimateResearch:
          typeof body.step5AnimateResearch === "boolean"
            ? body.step5AnimateResearch
            : existing.step5AnimateResearch,
        sourcesRead:
          body.sourcesRead !== undefined
            ? body.sourcesRead?.trim() || null
            : existing.sourcesRead,
        quizScore:
          body.quizScore !== undefined
            ? body.quizScore?.trim() || null
            : existing.quizScore,
        notes:
          body.notes !== undefined
            ? body.notes?.trim() || null
            : existing.notes,
        updatedAt: now,
      })
      .where(eq(newspaperDailyLogs.id, existing.id))
      .returning();

    await syncDailyStudyScore(owner.userId, logDate, todayLogical);
    return NextResponse.json({ ok: true, log: updated });
  }

  const [inserted] = await db
    .insert(newspaperDailyLogs)
    .values({
      userId: owner.userId,
      logDate,
      step1ReadNotebookLm: body.step1ReadNotebookLm ?? false,
      step2ListenPodcast: body.step2ListenPodcast ?? false,
      step3GenerateQuiz: body.step3GenerateQuiz ?? false,
      step4CaptureTopics: body.step4CaptureTopics ?? false,
      step5AnimateResearch: body.step5AnimateResearch ?? false,
      sourcesRead: body.sourcesRead?.trim() || null,
      quizScore: body.quizScore?.trim() || null,
      notes: body.notes?.trim() || null,
    })
    .returning();

  await syncDailyStudyScore(owner.userId, logDate, todayLogical);
  return NextResponse.json({ ok: true, log: inserted });
}
