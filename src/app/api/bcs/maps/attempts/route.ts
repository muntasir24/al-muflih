import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsMapAttempts, bcsMapCards, bcsMapDailyLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { computeNextCepedaState, getPhaseSpec } from "@/lib/bcs/maps-catalog";

const createAttemptZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  templateCode: z.enum([
    "M1",
    "M2",
    "M3",
    "M4",
    "M5",
    "M6",
    "M7",
    "O1",
    "O2",
    "O3",
    "O4",
    "O5",
    "O6",
  ]),
  overlayCode: z
    .enum(["O1", "O2", "O3", "O4", "O5", "O6"])
    .nullable()
    .optional(),
  attemptKind: z.enum([
    "cold_warmup",
    "target_drill",
    "interleaved_gauntlet",
    "neon_photo_audit",
    "exam_prompt_sim",
  ]),
  phaseNumber: z.number().int().min(1).max(5).default(1),
  durationSecs: z.number().int().min(1).max(600),
  targetCeilingSecs: z.number().int().min(5).max(300).optional(),
  passedSpeed: z.boolean().optional(),
  passedAccuracy: z.boolean().default(true),
  krChecked: z.boolean().default(false),
  scaffoldUsed: z
    .enum([
      "grid_crosshair",
      "four_dots",
      "blank_paper",
      "direct_ink",
      "exam_box_labels",
      "cold_prompt",
    ])
    .default("blank_paper"),
  proportionScore4: z.number().int().min(0).max(4).nullable().optional(),
  factualScore4: z.number().int().min(0).max(4).nullable().optional(),
  presentationScore4: z.number().int().min(0).max(4).nullable().optional(),
  tverskyWarnings: z.array(z.string().max(300)).max(8).optional().default([]),
  factualFixes: z.array(z.string().max(300)).max(8).optional().default([]),
  oneLineErrorLog: z.string().max(400).nullable().optional(),
  tomorrowBendDrill: z.string().max(400).nullable().optional(),
  promptTitle: z.string().max(400).nullable().optional(),
  source: z.enum(["manual", "neon_paste"]).default("manual"),
  updateCardSlot: z.boolean().default(true),
  forcedRecommendedAction: z.enum(["advance", "reset_slot1"]).optional(),
});

export async function POST(request: NextRequest) {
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

  const parsed = createAttemptZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const phase = getPhaseSpec(d.phaseNumber);
  const ceiling = d.targetCeilingSecs ?? phase.targetSpeedSecs;
  const passedSpeed =
    d.passedSpeed !== undefined ? d.passedSpeed : d.durationSecs <= ceiling;

  const totalScore12 =
    d.proportionScore4 !== null &&
    d.proportionScore4 !== undefined &&
    d.factualScore4 !== null &&
    d.factualScore4 !== undefined &&
    d.presentationScore4 !== null &&
    d.presentationScore4 !== undefined
      ? d.proportionScore4 + d.factualScore4 + d.presentationScore4
      : null;

  const [createdAttempt] = await db
    .insert(bcsMapAttempts)
    .values({
      userId: owner.userId,
      logDate: d.logDate,
      templateCode: d.templateCode,
      overlayCode: d.overlayCode ?? null,
      attemptKind: d.attemptKind,
      phaseNumber: d.phaseNumber,
      durationSecs: d.durationSecs,
      targetCeilingSecs: ceiling,
      passedSpeed,
      passedAccuracy: d.passedAccuracy,
      krChecked: d.krChecked,
      scaffoldUsed: d.scaffoldUsed,
      proportionScore4: d.proportionScore4 ?? null,
      factualScore4: d.factualScore4 ?? null,
      presentationScore4: d.presentationScore4 ?? null,
      totalScore12,
      tverskyWarnings: d.tverskyWarnings,
      factualFixes: d.factualFixes,
      oneLineErrorLog: d.oneLineErrorLog?.trim() || null,
      tomorrowBendDrill: d.tomorrowBendDrill?.trim() || null,
      promptTitle: d.promptTitle?.trim() || null,
      source: d.source,
    })
    .returning();

  const now = new Date();
  const overallPassed =
    d.forcedRecommendedAction === "reset_slot1"
      ? false
      : d.forcedRecommendedAction === "advance"
      ? true
      : passedSpeed && d.passedAccuracy;

  // Update corresponding bcsMapCards row
  const cardRows = await db
    .select()
    .from(bcsMapCards)
    .where(
      and(
        eq(bcsMapCards.userId, owner.userId),
        eq(bcsMapCards.templateCode, d.templateCode)
      )
    )
    .limit(1);

  if (cardRows[0]) {
    const card = cardRows[0];
    const nextBest =
      card.bestTimeSecs === null
        ? d.durationSecs
        : Math.min(card.bestTimeSecs, d.durationSecs);

    let slotPatch: Partial<typeof bcsMapCards.$inferInsert> = {};
    if (d.updateCardSlot) {
      const { nextSlot, nextDueLogDate } = computeNextCepedaState({
        currentSlot: card.leitnerSlot,
        passed: overallPassed,
        todayLogical: d.logDate,
      });
      slotPatch = {
        leitnerSlot: nextSlot,
        nextDueLogDate,
        acquisitionDaysDone:
          overallPassed && card.acquisitionDaysDone < 4
            ? card.acquisitionDaysDone + 1
            : card.acquisitionDaysDone,
      };
    }

    await db
      .update(bcsMapCards)
      .set({
        unlocked: true,
        unlockedLogDate: card.unlockedLogDate ?? d.logDate,
        totalDraws: card.totalDraws + 1,
        passedDraws: card.passedDraws + (overallPassed ? 1 : 0),
        bestTimeSecs: nextBest,
        lastTimeSecs: d.durationSecs,
        lastPracticedDate: d.logDate,
        lastDriftNote:
          d.oneLineErrorLog?.trim() || card.lastDriftNote || null,
        ...slotPatch,
        updatedAt: now,
      })
      .where(eq(bcsMapCards.id, card.id));
  }

  // Update today's daily log counters
  const dailyRows = await db
    .select()
    .from(bcsMapDailyLogs)
    .where(
      and(
        eq(bcsMapDailyLogs.userId, owner.userId),
        eq(bcsMapDailyLogs.logDate, d.logDate)
      )
    )
    .limit(1);

  const existingDaily = dailyRows[0];
  if (!existingDaily) {
    await db.insert(bcsMapDailyLogs).values({
      userId: owner.userId,
      logDate: d.logDate,
      activePhaseNumber: d.phaseNumber,
      targetMapCode: d.templateCode.startsWith("M") ? d.templateCode : "M1",
      targetOverlayCode: d.overlayCode ?? null,
      coldDueMapsAttempted: d.attemptKind === "cold_warmup" ? 1 : 0,
      coldDueMapsPassed:
        d.attemptKind === "cold_warmup" && overallPassed ? 1 : 0,
      targetDrawsCount: d.attemptKind === "target_drill" ? 1 : 0,
      krChecksCount: d.krChecked ? 1 : 0,
      gauntletMapCodes:
        d.attemptKind === "interleaved_gauntlet" ? [d.templateCode] : [],
      gauntletTimesSecs:
        d.attemptKind === "interleaved_gauntlet" ? [d.durationSecs] : [],
      oneLineErrorLog: d.oneLineErrorLog?.trim() || null,
      tomorrowFixNote: d.tomorrowBendDrill?.trim() || null,
      neonAuditDone: d.source === "neon_paste",
      updatedAt: now,
    });
  } else {
    const dailyUpdate: Partial<typeof bcsMapDailyLogs.$inferInsert> = {
      updatedAt: now,
    };
    if (d.attemptKind === "cold_warmup") {
      dailyUpdate.coldDueMapsAttempted = existingDaily.coldDueMapsAttempted + 1;
      if (overallPassed) {
        dailyUpdate.coldDueMapsPassed = existingDaily.coldDueMapsPassed + 1;
      }
    } else if (d.attemptKind === "target_drill") {
      dailyUpdate.targetDrawsCount = existingDaily.targetDrawsCount + 1;
    } else if (d.attemptKind === "interleaved_gauntlet") {
      dailyUpdate.gauntletMapCodes = [
        ...(existingDaily.gauntletMapCodes ?? []),
        d.templateCode,
      ].slice(-6);
      dailyUpdate.gauntletTimesSecs = [
        ...(existingDaily.gauntletTimesSecs ?? []),
        d.durationSecs,
      ].slice(-6);
    }

    if (d.krChecked) {
      dailyUpdate.krChecksCount = existingDaily.krChecksCount + 1;
    }
    if (d.source === "neon_paste") {
      dailyUpdate.neonAuditDone = true;
    }
    if (d.oneLineErrorLog?.trim()) {
      dailyUpdate.oneLineErrorLog = d.oneLineErrorLog.trim();
    }
    if (d.tomorrowBendDrill?.trim()) {
      dailyUpdate.tomorrowFixNote = d.tomorrowBendDrill.trim();
    }

    await db
      .update(bcsMapDailyLogs)
      .set(dailyUpdate)
      .where(eq(bcsMapDailyLogs.id, existingDaily.id));
  }

  return NextResponse.json({ attempt: createdAttempt });
}
