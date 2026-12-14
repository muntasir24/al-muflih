import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  mcqAttemptAnswers,
  mcqExamAttempts,
  scannedBookPages,
  syllabusMcqs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { syncExamActivityToDailyScore } from "@/lib/exams/server";
import { getLogicalDateString } from "@/lib/utils";

/**
 * Resets ONLY the owner's MCQ Bank, Exam Attempts, Mistakes & Scanned Book Pages.
 * Syllabus Tree, Ibadah logs, and Gemini API usage logs remain untouched.
 */
export async function POST() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await db
      .delete(mcqAttemptAnswers)
      .where(eq(mcqAttemptAnswers.userId, owner.userId));
    await db
      .delete(mcqExamAttempts)
      .where(eq(mcqExamAttempts.userId, owner.userId));
    await db
      .delete(syllabusMcqs)
      .where(eq(syllabusMcqs.userId, owner.userId));
    await db
      .delete(scannedBookPages)
      .where(eq(scannedBookPages.userId, owner.userId));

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
    await syncExamActivityToDailyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to reset exam data:", err);
    return NextResponse.json(
      { error: "Failed to reset MCQ bank and exam data." },
      { status: 500 }
    );
  }
}
