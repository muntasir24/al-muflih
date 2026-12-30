import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  bcsUttoronExamLogs,
  bcsUttoronLectureProgress,
  bcsUttoronPresets,
  bcsUttoronRevlogs,
  bcsUttoronRoutineEvents,
  bcsUttoronStagingCards,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { buildFsrsRevlogCsv } from "@/lib/bcs/fsrs6-optimizer";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") ?? "json";

  if (format === "revlogs_csv") {
    const revlogs = await db
      .select()
      .from(bcsUttoronRevlogs)
      .where(eq(bcsUttoronRevlogs.userId, owner.userId))
      .orderBy(asc(bcsUttoronRevlogs.reviewedAt));

    return new NextResponse(buildFsrsRevlogCsv(revlogs), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="53rd-bcs-uttoron-fsrs6-revlogs.csv"',
      },
    });
  }

  const [
    presets,
    cards,
    revlogs,
    stagingCards,
    lectureProgress,
    routineEvents,
    examLogs,
    dailyLogs,
  ] = await Promise.all([
    db
      .select()
      .from(bcsUttoronPresets)
      .where(eq(bcsUttoronPresets.userId, owner.userId)),
    db
      .select()
      .from(bcsUttoronCards)
      .where(eq(bcsUttoronCards.userId, owner.userId)),
    db
      .select()
      .from(bcsUttoronRevlogs)
      .where(eq(bcsUttoronRevlogs.userId, owner.userId)),
    db
      .select()
      .from(bcsUttoronStagingCards)
      .where(eq(bcsUttoronStagingCards.userId, owner.userId)),
    db
      .select()
      .from(bcsUttoronLectureProgress)
      .where(eq(bcsUttoronLectureProgress.userId, owner.userId)),
    db
      .select()
      .from(bcsUttoronRoutineEvents)
      .where(eq(bcsUttoronRoutineEvents.userId, owner.userId)),
    db
      .select()
      .from(bcsUttoronExamLogs)
      .where(eq(bcsUttoronExamLogs.userId, owner.userId)),
    db
      .select()
      .from(bcsUttoronDailyLogs)
      .where(eq(bcsUttoronDailyLogs.userId, owner.userId)),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    module: "53rd_BCS_Uttoron_Pioneer_FSRS6",
    presets,
    cards,
    revlogs,
    stagingCards,
    lectureProgress,
    routineEvents,
    examLogs,
    dailyLogs,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="53rd-bcs-uttoron-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
