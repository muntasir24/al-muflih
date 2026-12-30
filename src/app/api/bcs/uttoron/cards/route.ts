import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  buildBanglaSearchKey,
  lintCardAtomicity,
  normalizeBanglaText,
} from "@/lib/bcs/uttoron-bangla";
import {
  UTTORON_LECTURE_MAP,
  UTTORON_STARTER_SEED_CARDS,
} from "@/lib/bcs/uttoron-syllabus";
import {
  checkUttoronInsertionQuotas,
  ensureUserUttoronPreset,
  loadBcsUttoronWorkspaceData,
} from "@/lib/bcs/uttoron-server";
import type {
  UttoronCardCategory,
  UttoronPresetTier,
  UttoronSubjectSlug,
} from "@/lib/bcs/uttoron-types";

const singleCardSchema = z.object({
  action: z.literal("create_single"),
  lectureCode: z.string().trim().min(2).max(24),
  cardCategory: z
    .enum([
      "confusion_option",
      "unseen_question",
      "lecture_fact",
      "homework_item",
      "written_ammo",
      "cloze_fact",
    ])
    .default("confusion_option"),
  frontPrompt: z.string().trim().min(3).max(600),
  backAnswer: z.string().trim().min(1).max(500),
  optionAContrast: z.string().trim().max(300).optional(),
  distinguishingHook: z.string().trim().max(300).optional(),
  sourceRef: z.string().trim().max(200).optional(),
  bypassQuota: z.boolean().optional(),
});

const bulkPipeSchema = z.object({
  action: z.literal("bulk_pipe"),
  lectureCode: z.string().trim().min(2).max(24),
  cardCategory: z
    .enum([
      "confusion_option",
      "unseen_question",
      "lecture_fact",
      "homework_item",
      "written_ammo",
      "cloze_fact",
    ])
    .default("confusion_option"),
  rawText: z.string().trim().min(3).max(30000),
  bypassQuota: z.boolean().optional(),
});

const seedStarterSchema = z.object({
  action: z.literal("seed_starter"),
});

const postSchema = z.discriminatedUnion("action", [
  singleCardSchema,
  bulkPipeSchema,
  seedStarterSchema,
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

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
  const now = new Date();
  const todayLogical = getLogicalDateString(tz, cutoff, now);
  const preset = await ensureUserUttoronPreset(owner.userId);

  if (parsed.data.action === "seed_starter") {
    await db
      .insert(bcsUttoronCards)
      .values(
        UTTORON_STARTER_SEED_CARDS.map((s) => ({
          userId: owner.userId,
          presetId: preset.id,
          seedCode: s.seedCode,
          presetTier: s.presetTier,
          cardCategory: s.cardCategory,
          subjectTrack: s.subjectTrack,
          lectureCode: s.lectureCode,
          frontPrompt: s.frontPrompt,
          backAnswer: s.backAnswer,
          optionAContrast: s.optionAContrast,
          distinguishingHook: s.distinguishingHook,
          sourceRef: s.sourceRef,
          searchKey: buildBanglaSearchKey(
            `${s.frontPrompt} ${s.backAnswer} ${s.optionAContrast ?? ""}`
          ),
          culturalRiskBand: s.culturalRiskBand,
          tags: s.tags,
          dueAt: now,
          createdLogDate: todayLogical,
        }))
      )
      .onConflictDoNothing({
        target: [bcsUttoronCards.userId, bcsUttoronCards.seedCode],
      });

    const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
    return NextResponse.json({
      createdCount: UTTORON_STARTER_SEED_CARDS.length,
      workspace,
    });
  }

  if (parsed.data.action === "create_single") {
    const d = parsed.data;
    const quotaCheck = await checkUttoronInsertionQuotas({
      userId: owner.userId,
      preset,
      incoming: [{ lectureCode: d.lectureCode, cardCategory: d.cardCategory }],
      bypassQuota: d.bypassQuota,
    });
    if (!quotaCheck.ok) {
      return NextResponse.json({ error: quotaCheck.error }, { status: 400 });
    }

    const spec = UTTORON_LECTURE_MAP[d.lectureCode];
    const subjectTrack: UttoronSubjectSlug =
      spec?.subjectTrack ?? "bd_affairs";
    const frontPrompt = normalizeBanglaText(d.frontPrompt);
    const backAnswer = normalizeBanglaText(d.backAnswer);
    const optionAContrast = d.optionAContrast
      ? normalizeBanglaText(d.optionAContrast)
      : null;
    const distinguishingHook = d.distinguishingHook
      ? normalizeBanglaText(d.distinguishingHook)
      : null;

    const lint = lintCardAtomicity(frontPrompt, backAnswer, subjectTrack);
    const presetTier: UttoronPresetTier =
      d.cardCategory === "confusion_option" ||
      d.cardCategory === "unseen_question"
        ? "confusion_90"
        : "core_88";

    await db.insert(bcsUttoronCards).values({
      userId: owner.userId,
      presetId: preset.id,
      presetTier,
      cardCategory: d.cardCategory,
      subjectTrack,
      lectureCode: d.lectureCode,
      frontPrompt,
      backAnswer,
      optionAContrast,
      distinguishingHook,
      sourceRef: d.sourceRef ? normalizeBanglaText(d.sourceRef) : d.lectureCode,
      searchKey: buildBanglaSearchKey(
        `${frontPrompt} ${backAnswer} ${optionAContrast ?? ""}`
      ),
      culturalRiskBand: lint.culturalRiskBand,
      tags: [
        d.lectureCode,
        d.cardCategory === "confusion_option"
          ? "ConfusionKhata"
          : d.cardCategory === "unseen_question"
          ? "UnseenQ"
          : "Core",
      ],
      dueAt: now,
      createdLogDate: todayLogical,
    });

    if (
      d.cardCategory === "confusion_option" ||
      d.cardCategory === "unseen_question"
    ) {
      const existingDaily = await db
        .select()
        .from(bcsUttoronDailyLogs)
        .where(
          and(
            eq(bcsUttoronDailyLogs.userId, owner.userId),
            eq(bcsUttoronDailyLogs.logDate, todayLogical)
          )
        )
        .limit(1);
      if (existingDaily[0]) {
        await db
          .update(bcsUttoronDailyLogs)
          .set({
            confusionKhataAddedCount: existingDaily[0].confusionKhataAddedCount + 1,
            updatedAt: now,
          })
          .where(eq(bcsUttoronDailyLogs.id, existingDaily[0].id));
      } else {
        await db.insert(bcsUttoronDailyLogs).values({
          userId: owner.userId,
          logDate: todayLogical,
          activeLectureCode: d.lectureCode,
          confusionKhataAddedCount: 1,
        });
      }
    }

    const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
    return NextResponse.json({ createdCount: 1, workspace });
  }

  // Bulk Pipe Paste: Front | Back | OptionA vs B | Hook
  const d = parsed.data;
  const spec = UTTORON_LECTURE_MAP[d.lectureCode];
  const subjectTrack: UttoronSubjectSlug = spec?.subjectTrack ?? "bd_affairs";
  const presetTier: UttoronPresetTier =
    d.cardCategory === "confusion_option" ||
    d.cardCategory === "unseen_question"
      ? "confusion_90"
      : "core_88";

  const lines = d.rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  const rowsToInsert: Array<typeof bcsUttoronCards.$inferInsert> = [];
  for (const line of lines.slice(0, 60)) {
    const delimiter = line.includes("|") ? "|" : "\t";
    const cols = line.split(delimiter).map((c) => normalizeBanglaText(c));
    if (cols.length < 2 || !cols[0] || !cols[1]) continue;

    const frontPrompt = cols[0];
    const backAnswer = cols[1];
    const optionAContrast = cols[2] || null;
    const distinguishingHook = cols[3] || null;
    const lint = lintCardAtomicity(frontPrompt, backAnswer, subjectTrack);

    rowsToInsert.push({
      userId: owner.userId,
      presetId: preset.id,
      presetTier,
      cardCategory: d.cardCategory as UttoronCardCategory,
      subjectTrack,
      lectureCode: d.lectureCode,
      frontPrompt,
      backAnswer,
      optionAContrast,
      distinguishingHook,
      sourceRef: d.lectureCode,
      searchKey: buildBanglaSearchKey(
        `${frontPrompt} ${backAnswer} ${optionAContrast ?? ""}`
      ),
      culturalRiskBand: lint.culturalRiskBand,
      tags: [d.lectureCode, "BulkImport"],
      dueAt: now,
      createdLogDate: todayLogical,
    });
  }

  if (rowsToInsert.length === 0) {
    return NextResponse.json(
      { error: "No valid lines found. Format each line as: Prompt | Answer | A vs B (optional) | Memory Hook (optional)." },
      { status: 400 }
    );
  }

  const bulkQuotaCheck = await checkUttoronInsertionQuotas({
    userId: owner.userId,
    preset,
    incoming: rowsToInsert.map((r) => ({
      lectureCode: r.lectureCode,
      cardCategory: r.cardCategory ?? d.cardCategory,
    })),
    bypassQuota: d.bypassQuota,
  });
  if (!bulkQuotaCheck.ok) {
    return NextResponse.json({ error: bulkQuotaCheck.error }, { status: 400 });
  }

  await db.insert(bcsUttoronCards).values(rowsToInsert);
  const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
  return NextResponse.json({ createdCount: rowsToInsert.length, workspace });
}
