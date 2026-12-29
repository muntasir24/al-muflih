import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsConstitutionCards,
  bcsConstitutionDailyLogs,
  bcsConstitutionUnitProgress,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { loadBcsConstitutionWorkspaceData } from "@/lib/bcs/constitution-server";
import { getUnitSpec } from "@/lib/bcs/constitution/curriculum-150-units";

const unlockUnitZ = z.object({
  unitNumber: z.number().int().min(1).max(150),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  personalKhataNote: z.string().max(1000).optional(),
  confidence: z.number().int().min(0).max(3).optional(),
  foldBnToEnDone: z.boolean().optional(),
  foldEnToBnDone: z.boolean().optional(),
  redPenLivingLawChecked: z.boolean().optional(),
  marginSummaryHandwritten: z.boolean().optional(),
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

  const parsed = unlockUnitZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const spec = getUnitSpec(d.unitNumber);
  const now = new Date();

  const [, unlockedCards, settingsRows] = await Promise.all([
    db
      .insert(bcsConstitutionUnitProgress)
      .values({
        userId: owner.userId,
        unitNumber: d.unitNumber,
        articleKeys: spec.articleKeys,
        readParallelDone: true,
        foldBnToEnDone: d.foldBnToEnDone ?? true,
        foldEnToBnDone: d.foldEnToBnDone ?? true,
        redPenLivingLawChecked: d.redPenLivingLawChecked ?? true,
        marginSummaryHandwritten: d.marginSummaryHandwritten ?? true,
        cardsUnlocked: true,
        masteryConfidence: d.confidence ?? 2,
        personalKhataNote: d.personalKhataNote?.trim() || null,
        completedLogDate: d.logDate,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          bcsConstitutionUnitProgress.userId,
          bcsConstitutionUnitProgress.unitNumber,
        ],
        set: {
          articleKeys: spec.articleKeys,
          readParallelDone: true,
          foldBnToEnDone: d.foldBnToEnDone ?? true,
          foldEnToBnDone: d.foldEnToBnDone ?? true,
          redPenLivingLawChecked: d.redPenLivingLawChecked ?? true,
          marginSummaryHandwritten: d.marginSummaryHandwritten ?? true,
          cardsUnlocked: true,
          masteryConfidence: d.confidence ?? 2,
          ...(d.personalKhataNote !== undefined
            ? { personalKhataNote: d.personalKhataNote.trim() || null }
            : {}),
          completedLogDate: d.logDate,
          updatedAt: now,
        },
      }),
    db
      .update(bcsConstitutionCards)
      .set({
        unlocked: true,
        unlockedLogDate: d.logDate,
        dueAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(bcsConstitutionCards.userId, owner.userId),
          eq(bcsConstitutionCards.unitNumber, d.unitNumber),
          eq(bcsConstitutionCards.unlocked, false)
        )
      )
      .returning({ id: bcsConstitutionCards.id }),
    db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
  ]);

  await db
    .insert(bcsConstitutionDailyLogs)
    .values({
      userId: owner.userId,
      logDate: d.logDate,
      activeUnitNumber: d.unitNumber,
      decodedArticleKeys: spec.articleKeys,
      twoColumnFoldPassed: true,
      redPenVerified: true,
      handwrittenMarginLineDone: d.marginSummaryHandwritten ?? true,
      block2Done: true,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        bcsConstitutionDailyLogs.userId,
        bcsConstitutionDailyLogs.logDate,
      ],
      set: {
        decodedArticleKeys: spec.articleKeys,
        twoColumnFoldPassed: true,
        redPenVerified: true,
        handwrittenMarginLineDone: d.marginSummaryHandwritten ?? true,
        block2Done: true,
        updatedAt: now,
      },
    });

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
  const workspace = await loadBcsConstitutionWorkspaceData(
    owner.userId,
    tz,
    cutoff
  );

  return NextResponse.json({
    unlockedCount: unlockedCards.length,
    unitNumber: d.unitNumber,
    workspace,
  });
}
