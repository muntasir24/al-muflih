import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, vivaDailySessions, vivaMockBoards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { getVivaDayKey } from "@/lib/viva/blueprint-data";
import {
  generateBoardQuestionWithGemini,
  gradeMockBoardWithGemini,
} from "@/lib/viva/gemini-viva";
import {
  normalizeVivaSettings,
  type VivaBoardScoresDTO,
  type VivaBoardTurnDTO,
} from "@/lib/viva/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action?: "ai_next_question" | "ai_grade" | "save";
      id?: string;
      boardType?: string;
      cadreFocus?: string;
      questionsLog?: VivaBoardTurnDTO[];
      scores?: VivaBoardScoresDTO | null;
      wpm?: number;
      fillersPerMin?: number;
      notes?: string | null;
    };

    const [settingsRow] = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
        vivaSettings: userSettings.vivaSettings,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);

    const todayLogical = getLogicalDateString(
      settingsRow?.timezone ?? "Asia/Dhaka",
      settingsRow?.dayCutoffHour ?? 4
    );
    const vivaSettings = normalizeVivaSettings(settingsRow?.vivaSettings);
    const cadreFocus = body.cadreFocus?.trim() || vivaSettings.cadre1;
    const history = Array.isArray(body.questionsLog) ? body.questionsLog : [];

    if (body.action === "ai_next_question") {
      const nextTurn = await generateBoardQuestionWithGemini(owner.userId, {
        settings: vivaSettings,
        cadreFocus,
        history,
      });
      return NextResponse.json({ ok: true, nextTurn });
    }

    if (body.action === "ai_grade") {
      if (history.length === 0) {
        return NextResponse.json(
          { error: "Answer at least 1 question before grading." },
          { status: 400 }
        );
      }
      const scores = await gradeMockBoardWithGemini(owner.userId, {
        cadreFocus,
        history,
      });
      const [inserted] = await db
        .insert(vivaMockBoards)
        .values({
          userId: owner.userId,
          logDate: todayLogical,
          boardType: body.boardType ?? "ai_3member",
          cadreFocus,
          questionsLogJson: history,
          scoresJson: scores,
          wpm: Number(body.wpm) || 0,
          fillersPerMin: Number(body.fillersPerMin) || 0,
          notes: body.notes?.trim() || null,
        })
        .returning();

      await markDailyBoardDone(
        owner.userId,
        todayLogical,
        vivaSettings.phase
      );
      await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

      return NextResponse.json({
        ok: true,
        board: {
          ...inserted,
          questionsLog: inserted.questionsLogJson,
          scores: inserted.scoresJson,
          createdAt: inserted.createdAt.toISOString(),
        },
      });
    }

    // Default: "save"
    const [inserted] = await db
      .insert(vivaMockBoards)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        boardType: body.boardType ?? "human_mock",
        cadreFocus,
        questionsLogJson: history,
        scoresJson: body.scores ?? null,
        wpm: Number(body.wpm) || 0,
        fillersPerMin: Number(body.fillersPerMin) || 0,
        notes: body.notes?.trim() || null,
      })
      .returning();

    await markDailyBoardDone(owner.userId, todayLogical, vivaSettings.phase);
    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      board: {
        ...inserted,
        questionsLog: inserted.questionsLogJson,
        scores: inserted.scoresJson,
        createdAt: inserted.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Mock board error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Mock board failed." },
      { status: 500 }
    );
  }
}

async function markDailyBoardDone(
  userId: string,
  todayLogical: string,
  phase: number
) {
  const now = new Date();
  const [existing] = await db
    .select()
    .from(vivaDailySessions)
    .where(
      and(
        eq(vivaDailySessions.userId, userId),
        eq(vivaDailySessions.logDate, todayLogical)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .update(vivaDailySessions)
      .set({
        boardSimDone: true,
        minutesLogged: existing.minutesLogged + 15,
        updatedAt: now,
      })
      .where(eq(vivaDailySessions.id, existing.id));
  } else {
    await db.insert(vivaDailySessions).values({
      userId,
      logDate: todayLogical,
      phase,
      dayTemplate: getVivaDayKey(todayLogical),
      boardSimDone: true,
      minutesLogged: 15,
    });
  }
}
