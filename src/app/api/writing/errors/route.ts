import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, writingErrorLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { DWCF_ERROR_CODES } from "@/lib/writing/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    draftId?: string | null;
    errorCode?: string;
    faultySentence?: string;
    correctedSentence?: string;
    ruleNote?: string | null;
  };

  const faulty = body.faultySentence?.trim();
  const corrected = body.correctedSentence?.trim();
  if (!faulty || !corrected) {
    return NextResponse.json(
      { error: "Both faulty and corrected sentences are required." },
      { status: 400 }
    );
  }

  const [settings] = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const todayLogical = getLogicalDateString(
    settings?.timezone ?? "Asia/Dhaka",
    settings?.dayCutoffHour ?? 4
  );

  const codeMeta =
    DWCF_ERROR_CODES.find((c) => c.code === body.errorCode) ??
    DWCF_ERROR_CODES[0];

  const [inserted] = await db
    .insert(writingErrorLogs)
    .values({
      userId: owner.userId,
      draftId: body.draftId || null,
      logDate: todayLogical,
      errorCode: codeMeta.code,
      isTreatable: codeMeta.isTreatable,
      faultySentence: faulty,
      correctedSentence: corrected,
      ruleNote: body.ruleNote?.trim() || null,
    })
    .returning();

  return NextResponse.json({
    ok: true,
    errorLog: {
      ...inserted,
      createdAt: inserted.createdAt.toISOString(),
    },
  });
}

export async function DELETE(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }

  await db
    .delete(writingErrorLogs)
    .where(
      and(eq(writingErrorLogs.id, id), eq(writingErrorLogs.userId, owner.userId))
    );

  return NextResponse.json({ ok: true });
}
