import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsSpeakingDailyLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchDailyZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sessionMode: z
    .enum(["weekday_30m", "day6_audio_lab", "day7_interleaved", "mvd_5m"])
    .optional(),
  comfortRung: z.number().int().min(1).max(5).optional(),
  vivaDomain: z
    .enum([
      "personal_cadre",
      "star_competency",
      "home_district",
      "constitution_liberation",
      "economy_global",
      "ethics_crisis",
      "impromptu_speech",
    ])
    .optional(),
  topicTitle: z.string().max(240).nullable().optional(),
  threeBulletCues: z.array(z.string().max(120)).max(3).optional(),
  spacedErrorsReviewed: z.number().int().min(0).max(50).optional(),
  rescueFrameId: z.string().max(60).nullable().optional(),
  warmupDone: z.boolean().optional(),
  shadowingSource: z.string().max(60).optional(),
  shadowingPasses: z.number().int().min(0).max(10).optional(),
  shadowingSecs: z.number().int().min(0).max(1800).optional(),
  shadowingDone: z.boolean().optional(),
  engineSurface: z.string().max(60).optional(),
  monologue321Done: z.boolean().optional(),
  liveVivaQaDone: z.boolean().optional(),
  webcamPostureActive: z.boolean().optional(),
  banglaSwitchHandled: z.boolean().optional(),
  standingImpromptu60sDone: z.boolean().optional(),
  speakingDurationSecs: z.number().int().min(0).max(3600).optional(),
  speakingDone: z.boolean().optional(),
  neonAuditDone: z.boolean().optional(),
  spokenRepairs3xDone: z.boolean().optional(),
  vivaSubstanceNote: z.string().max(600).nullable().optional(),
  rawAudioUploadedDone: z.boolean().optional(),
  prosodyStressNotes: z.string().max(1200).nullable().optional(),
  asrMismatchCheckDone: z.boolean().optional(),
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

  const insertValues: typeof bcsSpeakingDailyLogs.$inferInsert = {
    userId: owner.userId,
    logDate: d.logDate,
    sessionMode: d.sessionMode ?? "weekday_30m",
    comfortRung: d.comfortRung ?? 1,
    vivaDomain: d.vivaDomain ?? "constitution_liberation",
    topicTitle: d.topicTitle ?? null,
    threeBulletCues: d.threeBulletCues ?? ["", "", ""],
    spacedErrorsReviewed: d.spacedErrorsReviewed ?? 0,
    rescueFrameId: d.rescueFrameId ?? null,
    warmupDone: d.warmupDone ?? false,
    shadowingSource: d.shadowingSource ?? "bbc_news",
    shadowingPasses: d.shadowingPasses ?? 0,
    shadowingSecs: d.shadowingSecs ?? 0,
    shadowingDone: d.shadowingDone ?? false,
    engineSurface: d.engineSurface ?? "gemini_live_mobile",
    monologue321Done: d.monologue321Done ?? false,
    liveVivaQaDone: d.liveVivaQaDone ?? false,
    webcamPostureActive: d.webcamPostureActive ?? false,
    banglaSwitchHandled: d.banglaSwitchHandled ?? false,
    standingImpromptu60sDone: d.standingImpromptu60sDone ?? false,
    speakingDurationSecs: d.speakingDurationSecs ?? 0,
    speakingDone: d.speakingDone ?? false,
    neonAuditDone: d.neonAuditDone ?? false,
    spokenRepairs3xDone: d.spokenRepairs3xDone ?? false,
    vivaSubstanceNote: d.vivaSubstanceNote ?? null,
    rawAudioUploadedDone: d.rawAudioUploadedDone ?? false,
    prosodyStressNotes: d.prosodyStressNotes ?? null,
    asrMismatchCheckDone: d.asrMismatchCheckDone ?? false,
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
    .insert(bcsSpeakingDailyLogs)
    .values(insertValues)
    .onConflictDoUpdate({
      target: [bcsSpeakingDailyLogs.userId, bcsSpeakingDailyLogs.logDate],
      set: updateSet,
    })
    .returning();

  return NextResponse.json({ dailyLog: saved });
}
