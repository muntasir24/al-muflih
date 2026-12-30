import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsUttoronLectureProgress, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { UTTORON_LECTURE_MAP } from "@/lib/bcs/uttoron-syllabus";

const lectureProgressPatchSchema = z.object({
  lectureCode: z.string().trim().min(2).max(24),
  step1VideoWatched: z.boolean().optional(),
  step2ResearchDone: z.boolean().optional(),
  step3BookPracticeDone: z.boolean().optional(),
  step4NotesAndHwDone: z.boolean().optional(),
  step5UttoronExamDone: z.boolean().optional(),
  step6ConfusionKhataDone: z.boolean().optional(),
  step7FsrsApproved: z.boolean().optional(),
  trafficLight: z.enum(["unstarted", "red", "yellow", "green"]).optional(),
  foundationVideosUsed: z.number().int().min(0).max(200).optional(),
  practiceMcqSolved: z.number().int().min(0).max(1000).optional(),
  researchLinksNote: z.string().max(4000).nullable().optional(),
  feynmanOutlineMd: z.string().max(12000).nullable().optional(),
  markCompleted: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = lectureProgressPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const spec = UTTORON_LECTURE_MAP[d.lectureCode];
  if (!spec) {
    return NextResponse.json(
      { error: `Unknown lectureCode: ${d.lectureCode}` },
      { status: 400 }
    );
  }

  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
  const now = new Date();
  const todayLogical = getLogicalDateString(tz, cutoff, now);

  const existing = await db
    .select()
    .from(bcsUttoronLectureProgress)
    .where(
      and(
        eq(bcsUttoronLectureProgress.userId, owner.userId),
        eq(bcsUttoronLectureProgress.lectureCode, d.lectureCode)
      )
    )
    .limit(1);

  const cur = existing[0];
  const nextTraffic = d.trafficLight ?? cur?.trafficLight ?? "unstarted";
  const prevFoundationUsed = cur?.foundationVideosUsed ?? 0;
  const nextFoundationUsed =
    d.foundationVideosUsed !== undefined
      ? Math.max(0, d.foundationVideosUsed)
      : prevFoundationUsed;

  const nextS1 = d.step1VideoWatched ?? cur?.step1VideoWatched ?? false;
  const nextS2 = d.step2ResearchDone ?? cur?.step2ResearchDone ?? false;
  const nextS3 = d.step3BookPracticeDone ?? cur?.step3BookPracticeDone ?? false;
  const nextS4 = d.step4NotesAndHwDone ?? cur?.step4NotesAndHwDone ?? false;
  const nextS5 = d.step5UttoronExamDone ?? cur?.step5UttoronExamDone ?? false;
  const nextS6 =
    d.step6ConfusionKhataDone ?? cur?.step6ConfusionKhataDone ?? false;
  const nextS7 = d.step7FsrsApproved ?? cur?.step7FsrsApproved ?? false;

  const allDone =
    nextS1 && nextS2 && nextS3 && nextS4 && nextS5 && nextS6 && nextS7;
  const completedLogDate =
    d.markCompleted === false
      ? null
      : d.markCompleted === true || allDone
      ? cur?.completedLogDate ?? todayLogical
      : cur?.completedLogDate ?? null;

  if (cur) {
    const [updated] = await db
      .update(bcsUttoronLectureProgress)
      .set({
        step1VideoWatched: nextS1,
        step2ResearchDone: nextS2,
        step3BookPracticeDone: nextS3,
        step4NotesAndHwDone: nextS4,
        step5UttoronExamDone: nextS5,
        step6ConfusionKhataDone: nextS6,
        step7FsrsApproved: nextS7,
        trafficLight: nextTraffic,
        foundationVideosUsed: nextFoundationUsed,
        practiceMcqSolved:
          d.practiceMcqSolved ?? cur.practiceMcqSolved,
        researchLinksNote:
          d.researchLinksNote !== undefined
            ? d.researchLinksNote
            : cur.researchLinksNote,
        feynmanOutlineMd:
          d.feynmanOutlineMd !== undefined
            ? d.feynmanOutlineMd
            : cur.feynmanOutlineMd,
        lastStudiedLogDate: todayLogical,
        completedLogDate,
        updatedAt: now,
      })
      .where(eq(bcsUttoronLectureProgress.id, cur.id))
      .returning();

    return NextResponse.json({ progress: updated });
  }

  const [inserted] = await db
    .insert(bcsUttoronLectureProgress)
    .values({
      userId: owner.userId,
      lectureCode: d.lectureCode,
      subjectTrack: spec.subjectTrack,
      step1VideoWatched: nextS1,
      step2ResearchDone: nextS2,
      step3BookPracticeDone: nextS3,
      step4NotesAndHwDone: nextS4,
      step5UttoronExamDone: nextS5,
      step6ConfusionKhataDone: nextS6,
      step7FsrsApproved: nextS7,
      trafficLight: nextTraffic,
      foundationVideosUsed: nextFoundationUsed,
      practiceMcqSolved: d.practiceMcqSolved ?? 0,
      researchLinksNote: d.researchLinksNote ?? null,
      feynmanOutlineMd: d.feynmanOutlineMd ?? null,
      lastStudiedLogDate: todayLogical,
      completedLogDate,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json({ progress: inserted });
}
