import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { syllabusMcqs, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { normalizeDesiredRetention } from "@/lib/exams/fsrs";

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      desiredRetention?: number;
      action?: "batch_enroll";
      mcqIds?: string[];
    };

    if (body.action === "batch_enroll") {
      const ids = Array.isArray(body.mcqIds) ? body.mcqIds.filter(Boolean) : [];
      if (ids.length === 0) {
        return NextResponse.json({ error: "No MCQs provided." }, { status: 400 });
      }
      const now = new Date();
      const existing = await db
        .select({
          id: syllabusMcqs.id,
          fsrsState: syllabusMcqs.fsrsState,
          mistakeWeight: syllabusMcqs.mistakeWeight,
        })
        .from(syllabusMcqs)
        .where(
          and(
            eq(syllabusMcqs.userId, owner.userId),
            inArray(syllabusMcqs.id, ids)
          )
        );

      let enrolled = 0;
      for (const row of existing) {
        if ((row.fsrsState ?? 0) > 0) continue;
        await db
          .update(syllabusMcqs)
          .set({
            fsrsState: 1,
            fsrsStability: 1,
            fsrsDifficulty: 5,
            srIntervalDays: 1,
            nextReviewAt: now,
            mistakeWeight: Math.max(1, row.mistakeWeight),
            updatedAt: now,
          })
          .where(eq(syllabusMcqs.id, row.id));
        enrolled += 1;
      }

      return NextResponse.json({ ok: true, enrolled });
    }

    if (typeof body.desiredRetention === "number") {
      const dr = normalizeDesiredRetention(body.desiredRetention);
      await db
        .update(userSettings)
        .set({
          fsrsDesiredRetention: dr,
          updatedAt: new Date(),
        })
        .where(eq(userSettings.userId, owner.userId));

      return NextResponse.json({ ok: true, fsrsDesiredRetention: dr });
    }

    return NextResponse.json({ error: "Invalid FSRS settings payload." }, { status: 400 });
  } catch (err) {
    console.error("Failed to update FSRS settings:", err);
    return NextResponse.json(
      { error: "Failed to update FSRS settings." },
      { status: 500 }
    );
  }
}
