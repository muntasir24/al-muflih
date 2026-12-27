import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsVocabDailyLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const mfoSentenceZ = z.object({
  noteId: z.string().optional(),
  headword: z.string().max(120),
  collocationUsed: z.string().max(120),
  draftSentence: z.string().max(500),
  correctedSentence: z.string().max(500).optional(),
  feedbackNote: z.string().max(300).optional(),
  l1AuditPassed: z.boolean(),
});

const patchDailyZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  neverMissZeroMode: z.boolean().optional(),
  isWeekendSwap: z.boolean().optional(),
  mfiDone: z.boolean().optional(),
  mfiMinutes: z.number().int().min(0).max(240).optional(),
  mfiSource: z.string().max(120).nullable().optional(),
  estimatedWordsRead: z.number().int().min(0).max(50000).optional(),
  mfoSentences: z.array(mfoSentenceZ).max(20).optional(),
  shadowingDone: z.boolean().optional(),
  monologue321Done: z.boolean().optional(),
  monologueTopic: z.string().max(240).nullable().optional(),
  spottedSlipsNote: z.string().max(600).nullable().optional(),
  weekendWrittenDrillDone: z.boolean().optional(),
  weekendDrillType: z.string().max(60).nullable().optional(),
  weekendDrillText: z.string().max(4000).nullable().optional(),
  weekendVivaDone: z.boolean().optional(),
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

  const insertValues: typeof bcsVocabDailyLogs.$inferInsert = {
    userId: owner.userId,
    logDate: d.logDate,
    neverMissZeroMode: d.neverMissZeroMode ?? false,
    isWeekendSwap: d.isWeekendSwap ?? false,
    mfiDone: d.mfiDone ?? false,
    mfiMinutes: d.mfiMinutes ?? 0,
    mfiSource: d.mfiSource ?? null,
    estimatedWordsRead: d.estimatedWordsRead ?? 0,
    mfoSentences: d.mfoSentences ?? [],
    shadowingDone: d.shadowingDone ?? false,
    monologue321Done: d.monologue321Done ?? false,
    monologueTopic: d.monologueTopic ?? null,
    spottedSlipsNote: d.spottedSlipsNote ?? null,
    weekendWrittenDrillDone: d.weekendWrittenDrillDone ?? false,
    weekendDrillType: d.weekendDrillType ?? null,
    weekendDrillText: d.weekendDrillText ?? null,
    weekendVivaDone: d.weekendVivaDone ?? false,
    updatedAt: now,
  };

  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.neverMissZeroMode !== undefined) {
    updateSet.neverMissZeroMode = d.neverMissZeroMode;
  }
  if (d.isWeekendSwap !== undefined) updateSet.isWeekendSwap = d.isWeekendSwap;
  if (d.mfiDone !== undefined) updateSet.mfiDone = d.mfiDone;
  if (d.mfiMinutes !== undefined) updateSet.mfiMinutes = d.mfiMinutes;
  if (d.mfiSource !== undefined) updateSet.mfiSource = d.mfiSource;
  if (d.estimatedWordsRead !== undefined) {
    updateSet.estimatedWordsRead = d.estimatedWordsRead;
  }
  if (d.mfoSentences !== undefined) updateSet.mfoSentences = d.mfoSentences;
  if (d.shadowingDone !== undefined) updateSet.shadowingDone = d.shadowingDone;
  if (d.monologue321Done !== undefined) {
    updateSet.monologue321Done = d.monologue321Done;
  }
  if (d.monologueTopic !== undefined) updateSet.monologueTopic = d.monologueTopic;
  if (d.spottedSlipsNote !== undefined) {
    updateSet.spottedSlipsNote = d.spottedSlipsNote;
  }
  if (d.weekendWrittenDrillDone !== undefined) {
    updateSet.weekendWrittenDrillDone = d.weekendWrittenDrillDone;
  }
  if (d.weekendDrillType !== undefined) {
    updateSet.weekendDrillType = d.weekendDrillType;
  }
  if (d.weekendDrillText !== undefined) {
    updateSet.weekendDrillText = d.weekendDrillText;
  }
  if (d.weekendVivaDone !== undefined) {
    updateSet.weekendVivaDone = d.weekendVivaDone;
  }

  const [saved] = await db
    .insert(bcsVocabDailyLogs)
    .values(insertValues)
    .onConflictDoUpdate({
      target: [bcsVocabDailyLogs.userId, bcsVocabDailyLogs.logDate],
      set: updateSet,
    })
    .returning();

  void eq;
  return NextResponse.json({ dailyLog: saved });
}
