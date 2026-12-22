import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  userSettings,
  vivaDailySessions,
  vivaFluencySessions,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { getVivaDayKey } from "@/lib/viva/blueprint-data";
import { auditFluencyTranscriptWithGemini } from "@/lib/viva/gemini-viva";
import { analyzeSpokenTranscript } from "@/lib/viva/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      drillType?: string;
      topic?: string;
      round1Transcript?: string;
      round2Transcript?: string;
      round3Transcript?: string;
      durationSeconds?: number;
      useAiCoach?: boolean;
    };

    const [settings] = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
        vivaSettings: userSettings.vivaSettings,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);

    const todayLogical = getLogicalDateString(
      settings?.timezone ?? "Asia/Dhaka",
      settings?.dayCutoffHour ?? 4
    );

    const r1 = body.round1Transcript ?? "";
    const r2 = body.round2Transcript ?? "";
    const r3 = body.round3Transcript ?? "";
    const combinedTranscript = [r1, r2, r3].filter(Boolean).join("\n").trim();
    const durationSeconds = Math.max(0, Math.round(body.durationSeconds ?? 0));

    const stats = analyzeSpokenTranscript(
      r3 || r2 || r1 || combinedTranscript,
      Math.max(15, durationSeconds || 60)
    );

    let aiFeedback = null;
    if (body.useAiCoach && combinedTranscript.length >= 20) {
      aiFeedback = await auditFluencyTranscriptWithGemini(owner.userId, {
        topic: body.topic?.trim() || "BCS Viva Topic",
        transcript: r1 || combinedTranscript,
        drillType: body.drillType ?? "4_3_2",
      });
    }

    const now = new Date();
    let saved;
    if (body.id) {
      const [updated] = await db
        .update(vivaFluencySessions)
        .set({
          drillType: body.drillType ?? "4_3_2",
          topic: body.topic?.trim() || "BCS Viva Fluency Drill",
          round1Transcript: r1,
          round2Transcript: r2,
          round3Transcript: r3,
          wpm: stats.wpm,
          fillerCount: stats.fillerCount,
          fillersPerMin: stats.fillersPerMin,
          durationSeconds,
          aiFeedbackJson: aiFeedback ?? undefined,
          updatedAt: now,
        })
        .where(
          and(
            eq(vivaFluencySessions.id, body.id),
            eq(vivaFluencySessions.userId, owner.userId)
          )
        )
        .returning();
      saved = updated;
    } else {
      const [inserted] = await db
        .insert(vivaFluencySessions)
        .values({
          userId: owner.userId,
          logDate: todayLogical,
          drillType: body.drillType ?? "4_3_2",
          topic: body.topic?.trim() || "BCS Viva Fluency Drill",
          round1Transcript: r1,
          round2Transcript: r2,
          round3Transcript: r3,
          wpm: stats.wpm,
          fillerCount: stats.fillerCount,
          fillersPerMin: stats.fillersPerMin,
          durationSeconds,
          aiFeedbackJson: aiFeedback,
        })
        .returning();
      saved = inserted;
    }

    if (!saved) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    // Mark fluencyDrillDone on today's daily session
    const [existingDaily] = await db
      .select()
      .from(vivaDailySessions)
      .where(
        and(
          eq(vivaDailySessions.userId, owner.userId),
          eq(vivaDailySessions.logDate, todayLogical)
        )
      )
      .limit(1);

    const minsAdd = Math.max(5, Math.round(durationSeconds / 60));
    if (existingDaily) {
      await db
        .update(vivaDailySessions)
        .set({
          fluencyDrillDone: true,
          minutesLogged: existingDaily.minutesLogged + minsAdd,
          updatedAt: now,
        })
        .where(eq(vivaDailySessions.id, existingDaily.id));
    } else {
      await db.insert(vivaDailySessions).values({
        userId: owner.userId,
        logDate: todayLogical,
        phase: settings?.vivaSettings?.phase ?? 1,
        dayTemplate: getVivaDayKey(todayLogical),
        fluencyDrillDone: true,
        minutesLogged: minsAdd,
      });
    }

    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      session: {
        ...saved,
        aiFeedback: saved.aiFeedbackJson ?? null,
        createdAt: saved.createdAt.toISOString(),
      },
      stats,
    });
  } catch (err) {
    console.error("Fluency save error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Fluency save failed." },
      { status: 500 }
    );
  }
}
