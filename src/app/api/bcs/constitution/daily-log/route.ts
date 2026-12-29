import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsConstitutionDailyLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchDailyZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sessionMode: z
    .enum([
      "regular_45m",
      "production_essay_45m",
      "day6_synthesis_45m",
      "day7_audit_45m",
      "prelim_sprint_45m",
      "mvd_12m",
    ])
    .optional(),
  activeUnitNumber: z.number().int().min(1).max(150).optional(),
  reviewsCompleted: z.number().int().min(0).max(2000).optional(),
  newCardsLearned: z.number().int().min(0).max(500).optional(),
  srsDurationSecs: z.number().int().min(0).max(86400).optional(),
  block1Done: z.boolean().optional(),
  decodedArticleKeys: z.array(z.string().trim().max(40)).max(20).optional(),
  twoColumnFoldPassed: z.boolean().optional(),
  shadhuTermsChecked: z.number().int().min(0).max(500).optional(),
  redPenVerified: z.boolean().optional(),
  handwrittenMarginLineDone: z.boolean().optional(),
  block2Done: z.boolean().optional(),
  whyElaborationNote: z.string().max(4000).nullable().optional(),
  mcqAttempted: z.number().int().min(0).max(200).optional(),
  mcqCorrect: z.number().int().min(0).max(200).optional(),
  mcqWrong: z.number().int().min(0).max(200).optional(),
  mcqNetScore: z.number().min(-100).max(200).nullable().optional(),
  writtenMicroOutlineDone: z.boolean().optional(),
  block3Done: z.boolean().optional(),
  day6MatrixRebuiltFromMemory: z.boolean().optional(),
  day6Timed20mWrittenDone: z.boolean().optional(),
  day7LeechesRepairedCount: z.number().int().min(0).max(200).optional(),
  day7MiniTest15Net: z.number().min(-15).max(15).nullable().optional(),
  mvd10mFsrsDone: z.boolean().optional(),
  mvd2mOralArticleReciteDone: z.boolean().optional(),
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

  const parsed = patchDailyZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { logDate, ...rest } = parsed.data;
  const now = new Date();

  const updateFields: Record<string, unknown> = { updatedAt: now };
  for (const [k, v] of Object.entries(rest)) {
    if (v !== undefined) updateFields[k] = v;
  }

  const rows = await db
    .insert(bcsConstitutionDailyLogs)
    .values({
      userId: owner.userId,
      logDate,
      ...rest,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [bcsConstitutionDailyLogs.userId, bcsConstitutionDailyLogs.logDate],
      set: updateFields,
    })
    .returning();

  return NextResponse.json({ dailyLog: rows[0] });
}
