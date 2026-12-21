import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, vocabRoots } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { normalizeVocabSettings, type VocabSettingsDTO } from "@/lib/vocab/types";

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      vocabSettings?: Partial<VocabSettingsDTO>;
      rootId?: string;
      isMastered?: boolean;
    };

    const [settingsRow] = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
        vocabSettings: userSettings.vocabSettings,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);

    if (body.rootId && typeof body.isMastered === "boolean") {
      const todayLogical = getLogicalDateString(
        settingsRow?.timezone ?? "Asia/Dhaka",
        settingsRow?.dayCutoffHour ?? 4
      );
      await db
        .update(vocabRoots)
        .set({
          isMastered: body.isMastered,
          masteredDate: body.isMastered ? todayLogical : null,
        })
        .where(
          and(
            eq(vocabRoots.id, body.rootId),
            eq(vocabRoots.userId, owner.userId)
          )
        );
      return NextResponse.json({ ok: true });
    }

    if (body.vocabSettings) {
      const merged = normalizeVocabSettings({
        ...normalizeVocabSettings(settingsRow?.vocabSettings),
        ...body.vocabSettings,
      });
      await db
        .update(userSettings)
        .set({
          vocabSettings: merged,
          updatedAt: new Date(),
        })
        .where(eq(userSettings.userId, owner.userId));
      return NextResponse.json({ ok: true, vocabSettings: merged });
    }

    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  } catch (err) {
    console.error("Failed to update vocab settings:", err);
    return NextResponse.json(
      { error: "Failed to update vocab settings." },
      { status: 500 }
    );
  }
}
