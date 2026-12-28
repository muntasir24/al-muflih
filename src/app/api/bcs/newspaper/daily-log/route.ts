import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsNewspaperDailyLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const collocationZ = z.object({
  chunkEn: z.string().trim().max(160),
  meaningBn: z.string().trim().max(240),
  sourceSentence: z.string().trim().max(400).optional(),
  vocabNoteId: z.string().trim().max(80).optional(),
});

const patchDailyZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sessionMode: z
    .enum([
      "weekday_3x30",
      "weekday_4x30",
      "friday_simulation",
      "zero_day_10m",
      "zero_day_15m",
    ])
    .optional(),
  pdfName: z.string().max(180).nullable().optional(),
  englishTitle: z.string().max(240).nullable().optional(),
  englishSource: z.string().max(100).nullable().optional(),
  englishPage: z.string().max(40).nullable().optional(),
  englishThemeTab: z.number().int().min(1).max(10).nullable().optional(),
  englishWordCount: z.number().int().min(0).max(20000).nullable().optional(),
  pass1ReadSecs: z.number().int().min(0).max(7200).nullable().optional(),
  readingWpm: z.number().int().min(0).max(1000).nullable().optional(),
  pass1Done: z.boolean().optional(),
  pass2Done: z.boolean().optional(),
  pass3Done: z.boolean().optional(),
  banglaTitle: z.string().max(240).nullable().optional(),
  banglaSource: z.string().max(100).nullable().optional(),
  banglaPage: z.string().max(40).nullable().optional(),
  banglaThemeTab: z.number().int().min(1).max(10).nullable().optional(),
  banglaReadDone: z.boolean().optional(),
  skipSummary: z.string().max(500).nullable().optional(),
  block1Done: z.boolean().optional(),
  collocations: z.array(collocationZ).max(12).optional(),
  mentorSentences: z.array(z.string().max(500)).max(6).optional(),
  sentenceCombiningDone: z.boolean().optional(),
  translationDone: z.boolean().optional(),
  translationScore25: z.number().int().min(0).max(25).nullable().optional(),
  translationTrapsNote: z.string().max(500).nullable().optional(),
  block2Done: z.boolean().optional(),
  focusErrors: z.array(z.string().max(100)).max(4).optional(),
  outlineDone: z.boolean().optional(),
  writingTaskType: z.string().max(240).nullable().optional(),
  handwrittenDone: z.boolean().optional(),
  handwrittenWordsEst: z.number().int().min(0).max(5000).nullable().optional(),
  writingScore10: z.number().min(0).max(10).nullable().optional(),
  weakestSentencesNote: z.string().max(800).nullable().optional(),
  khataNoteSummary: z.string().max(400).nullable().optional(),
  khataLoggedDone: z.boolean().optional(),
  block3Done: z.boolean().optional(),
  shadowingDone: z.boolean().optional(),
  shadowingPasses: z.number().int().min(0).max(10).optional(),
  speakingDrillDone: z.boolean().optional(),
  speakingTop3Slips: z.string().max(600).nullable().optional(),
  vivaQaDone: z.boolean().optional(),
  block4Done: z.boolean().optional(),
  fridayTimedWriteDone: z.boolean().optional(),
  fridayKhataAuditDone: z.boolean().optional(),
  fridayCollocationRepairDone: z.boolean().optional(),
  fridayVivaMockDone: z.boolean().optional(),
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

  const d = parsed.data;
  const now = new Date();

  const insertValues: typeof bcsNewspaperDailyLogs.$inferInsert = {
    userId: owner.userId,
    logDate: d.logDate,
    sessionMode: d.sessionMode ?? "weekday_3x30",
    pdfName: d.pdfName ?? null,
    englishTitle: d.englishTitle ?? null,
    englishSource: d.englishSource ?? null,
    englishPage: d.englishPage ?? null,
    englishThemeTab: d.englishThemeTab ?? null,
    englishWordCount: d.englishWordCount ?? null,
    pass1ReadSecs: d.pass1ReadSecs ?? null,
    readingWpm: d.readingWpm ?? null,
    pass1Done: d.pass1Done ?? false,
    pass2Done: d.pass2Done ?? false,
    pass3Done: d.pass3Done ?? false,
    banglaTitle: d.banglaTitle ?? null,
    banglaSource: d.banglaSource ?? null,
    banglaPage: d.banglaPage ?? null,
    banglaThemeTab: d.banglaThemeTab ?? null,
    banglaReadDone: d.banglaReadDone ?? false,
    skipSummary: d.skipSummary ?? null,
    block1Done: d.block1Done ?? false,
    collocations: d.collocations ?? [],
    mentorSentences: d.mentorSentences ?? [],
    sentenceCombiningDone: d.sentenceCombiningDone ?? false,
    translationDone: d.translationDone ?? false,
    translationScore25: d.translationScore25 ?? null,
    translationTrapsNote: d.translationTrapsNote ?? null,
    block2Done: d.block2Done ?? false,
    focusErrors: d.focusErrors ?? [],
    outlineDone: d.outlineDone ?? false,
    writingTaskType: d.writingTaskType ?? null,
    handwrittenDone: d.handwrittenDone ?? false,
    handwrittenWordsEst: d.handwrittenWordsEst ?? null,
    writingScore10: d.writingScore10 ?? null,
    weakestSentencesNote: d.weakestSentencesNote ?? null,
    khataNoteSummary: d.khataNoteSummary ?? null,
    khataLoggedDone: d.khataLoggedDone ?? false,
    block3Done: d.block3Done ?? false,
    shadowingDone: d.shadowingDone ?? false,
    shadowingPasses: d.shadowingPasses ?? 0,
    speakingDrillDone: d.speakingDrillDone ?? false,
    speakingTop3Slips: d.speakingTop3Slips ?? null,
    vivaQaDone: d.vivaQaDone ?? false,
    block4Done: d.block4Done ?? false,
    fridayTimedWriteDone: d.fridayTimedWriteDone ?? false,
    fridayKhataAuditDone: d.fridayKhataAuditDone ?? false,
    fridayCollocationRepairDone: d.fridayCollocationRepairDone ?? false,
    fridayVivaMockDone: d.fridayVivaMockDone ?? false,
    updatedAt: now,
  };

  const updateSet: Record<string, unknown> = { updatedAt: now };
  const keys = Object.keys(d) as Array<keyof typeof d>;
  for (const key of keys) {
    if (key === "logDate") continue;
    if (d[key] !== undefined) {
      updateSet[key] = d[key];
    }
  }

  const [saved] = await db
    .insert(bcsNewspaperDailyLogs)
    .values(insertValues)
    .onConflictDoUpdate({
      target: [bcsNewspaperDailyLogs.userId, bcsNewspaperDailyLogs.logDate],
      set: updateSet,
    })
    .returning();

  return NextResponse.json({ dailyLog: saved });
}
