import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsMathErrorItems, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { addDaysToIso } from "@/lib/bcs/math-curriculum";
import {
  normalizeMathCluster,
  normalizeMathErrorCode,
} from "@/lib/bcs/math-parser";

const itemInputZ = z.object({
  itemKind: z.enum(["error_problem", "formula_sheet"]).optional().default("error_problem"),
  syllabusCluster: z.string().trim().max(60).optional().default("c1_arithmetic"),
  errorCode: z.string().trim().max(12).optional().default("C"),
  sourceRef: z.string().trim().max(140).optional().default(""),
  problemCue: z.string().trim().min(2).max(600),
  selfExplanation: z.string().trim().max(500).optional().default(""),
  correctStrategy: z.string().trim().min(2).max(700),
  shortcutBreakNote: z.string().trim().max(360).optional().default(""),
  timeTakenSecs: z.number().int().min(0).max(7200).nullable().optional(),
  isRedStarred: z.boolean().optional().default(false),
});

const postBodyZ = z.union([
  z.object({ items: z.array(itemInputZ).min(1).max(15) }),
  itemInputZ,
]);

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

  const parsed = postBodyZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settingsRow = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const todayLogical = getLogicalDateString(
    settingsRow[0]?.timezone ?? "Asia/Dhaka",
    settingsRow[0]?.dayCutoffHour ?? 4
  );
  const nextDue = addDaysToIso(todayLogical, 1); // Day +1 first spiral review

  const list = "items" in parsed.data ? parsed.data.items : [parsed.data];
  const now = new Date();

  const inserted = await db
    .insert(bcsMathErrorItems)
    .values(
      list.map((it) => ({
        userId: owner.userId,
        itemKind: it.itemKind,
        createdLogDate: todayLogical,
        syllabusCluster: normalizeMathCluster(it.syllabusCluster),
        errorCode: normalizeMathErrorCode(it.errorCode),
        sourceRef: it.sourceRef || null,
        problemCue: it.problemCue,
        selfExplanation:
          it.selfExplanation ||
          (it.itemKind === "formula_sheet"
            ? "1-Page Blank-Sheet Formula & Trap Sheet"
            : "Identify why the first method failed and what clue signals the right strategy."),
        correctStrategy: it.correctStrategy,
        shortcutBreakNote: it.shortcutBreakNote || null,
        timeTakenSecs: it.timeTakenSecs ?? null,
        intervalStage: 0,
        nextDueLogDate: nextDue,
        cleanSolveCount: 0,
        isRedStarred: it.isRedStarred ?? false,
        isMastered: false,
        lastPracticedDate: null,
        updatedAt: now,
      }))
    )
    .returning();

  return NextResponse.json(
    { createdCount: inserted.length, items: inserted },
    { status: 201 }
  );
}
