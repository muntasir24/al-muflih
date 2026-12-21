import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { constitutionSliceProgress, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import {
  normalizeConstitutionSettings,
  type ConstitutionSettingsDTO,
} from "@/lib/constitution/types";

export async function PATCH(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      constitutionSettings?: Partial<ConstitutionSettingsDTO>;
      sliceKey?: string;
      bareTextRead?: boolean;
      cardsEncoded?: boolean;
      mcqVerified?: boolean;
      writtenBridgeDone?: boolean;
      notes?: string | null;
    };

    const [settingsRow] = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
        constitutionSettings: userSettings.constitutionSettings,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);

    const todayLogical = getLogicalDateString(
      settingsRow?.timezone ?? "Asia/Dhaka",
      settingsRow?.dayCutoffHour ?? 4
    );

    if (body.constitutionSettings) {
      const merged = normalizeConstitutionSettings({
        ...normalizeConstitutionSettings(settingsRow?.constitutionSettings),
        ...body.constitutionSettings,
      });

      await db
        .update(userSettings)
        .set({
          constitutionSettings: merged,
          updatedAt: new Date(),
        })
        .where(eq(userSettings.userId, owner.userId));

      return NextResponse.json({ ok: true, constitutionSettings: merged });
    }

    if (body.sliceKey) {
      const sliceKey = body.sliceKey.trim();
      const [existing] = await db
        .select()
        .from(constitutionSliceProgress)
        .where(
          and(
            eq(constitutionSliceProgress.userId, owner.userId),
            eq(constitutionSliceProgress.sliceKey, sliceKey)
          )
        )
        .limit(1);

      const bareTextRead =
        typeof body.bareTextRead === "boolean"
          ? body.bareTextRead
          : (existing?.bareTextRead ?? false);
      const cardsEncoded =
        typeof body.cardsEncoded === "boolean"
          ? body.cardsEncoded
          : (existing?.cardsEncoded ?? false);
      const mcqVerified =
        typeof body.mcqVerified === "boolean"
          ? body.mcqVerified
          : (existing?.mcqVerified ?? false);
      const writtenBridgeDone =
        typeof body.writtenBridgeDone === "boolean"
          ? body.writtenBridgeDone
          : (existing?.writtenBridgeDone ?? false);

      const allDone =
        bareTextRead && cardsEncoded && mcqVerified && writtenBridgeDone;
      const completedDate = allDone
        ? (existing?.completedDate ?? todayLogical)
        : null;
      const now = new Date();

      await db
        .insert(constitutionSliceProgress)
        .values({
          userId: owner.userId,
          sliceKey,
          bareTextRead,
          cardsEncoded,
          mcqVerified,
          writtenBridgeDone,
          completedDate,
          notes:
            body.notes !== undefined ? body.notes : (existing?.notes ?? null),
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            constitutionSliceProgress.userId,
            constitutionSliceProgress.sliceKey,
          ],
          set: {
            bareTextRead,
            cardsEncoded,
            mcqVerified,
            writtenBridgeDone,
            completedDate,
            notes:
              body.notes !== undefined
                ? body.notes
                : (existing?.notes ?? null),
            updatedAt: now,
          },
        });

      await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

      return NextResponse.json({
        ok: true,
        sliceKey,
        completedDate,
      });
    }

    return NextResponse.json(
      { error: "No valid settings or slice progress update provided." },
      { status: 400 }
    );
  } catch (err) {
    console.error("Constitution settings update failed:", err);
    return NextResponse.json(
      { error: "Failed to update constitution settings." },
      { status: 500 }
    );
  }
}
