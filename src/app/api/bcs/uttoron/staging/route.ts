import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  bcsUttoronStagingCards,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  buildBanglaSearchKey,
  lintCardAtomicity,
  normalizeBanglaText,
} from "@/lib/bcs/uttoron-bangla";
import { extractConfusionOrLectureCardsWithGemini } from "@/lib/bcs/gemini-uttoron";
import { parseNeonProCardsPaste } from "@/lib/bcs/uttoron-parser";
import { UTTORON_LECTURE_MAP } from "@/lib/bcs/uttoron-syllabus";
import {
  ensureUserUttoronPreset,
  loadBcsUttoronWorkspaceData,
} from "@/lib/bcs/uttoron-server";
import type { UttoronSubjectSlug } from "@/lib/bcs/uttoron-types";

const extractAiSchema = z.object({
  action: z.literal("extract_ai"),
  lectureCode: z.string().trim().min(2).max(24),
  preferredCategory: z
    .enum([
      "confusion_option",
      "unseen_question",
      "lecture_fact",
      "homework_item",
      "written_ammo",
      "cloze_fact",
    ])
    .default("confusion_option"),
  rawText: z.string().max(18000).optional(),
  fileBase64: z.string().max(8_500_000).optional(),
  fileMimeType: z.string().max(100).optional(),
});

const decideSchema = z.object({
  action: z.literal("decide"),
  stagingId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  frontPrompt: z.string().trim().min(2).max(600).optional(),
  backAnswer: z.string().trim().min(1).max(500).optional(),
  optionAContrast: z.string().trim().max(300).nullable().optional(),
  distinguishingHook: z.string().trim().max(300).nullable().optional(),
  humanVerified: z.boolean().optional(),
  bypassQuota: z.boolean().optional(),
});

const importNeonPasteSchema = z.object({
  action: z.literal("import_neon_paste"),
  lectureCode: z.string().trim().min(2).max(24),
  preferredCategory: z
    .enum([
      "confusion_option",
      "unseen_question",
      "lecture_fact",
      "homework_item",
      "written_ammo",
      "cloze_fact",
    ])
    .default("confusion_option"),
  rawText: z.string().trim().min(5).max(40000),
  destination: z.enum(["direct_fsrs", "staging"]).default("direct_fsrs"),
});

const postSchema = z.discriminatedUnion("action", [
  extractAiSchema,
  decideSchema,
  importNeonPasteSchema,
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

  if (parsed.data.action === "import_neon_paste") {
    const d = parsed.data;
    try {
      const drafts = parseNeonProCardsPaste(
        d.rawText,
        d.lectureCode,
        d.preferredCategory
      );

      if (d.destination === "staging") {
        await db.insert(bcsUttoronStagingCards).values(
          drafts.map((item) => ({
            userId: owner.userId,
            subjectTrack: item.subjectTrack,
            lectureCode: item.lectureCode,
            cardCategory: item.cardCategory,
            targetPreset: item.targetPreset,
            frontPrompt: item.frontPrompt,
            backAnswer: item.backAnswer,
            optionAContrast: item.optionAContrast,
            distinguishingHook: item.distinguishingHook,
            sourceQuote: item.sourceQuote,
            culturalRiskBand: item.culturalRiskBand,
            humanVerified: true,
            status: "pending",
          }))
        );
      } else {
        const preset = await ensureUserUttoronPreset(owner.userId);
        await db.insert(bcsUttoronCards).values(
          drafts.map((item) => ({
            userId: owner.userId,
            presetId: preset.id,
            presetTier: item.targetPreset,
            cardCategory: item.cardCategory,
            subjectTrack: item.subjectTrack,
            lectureCode: item.lectureCode,
            frontPrompt: item.frontPrompt,
            backAnswer: item.backAnswer,
            optionAContrast: item.optionAContrast,
            distinguishingHook: item.distinguishingHook,
            sourceRef: item.sourceQuote ?? "Gemini 4 Neon Pro",
            searchKey: buildBanglaSearchKey(
              `${item.frontPrompt} ${item.backAnswer} ${
                item.optionAContrast ?? ""
              }`
            ),
            culturalRiskBand: item.culturalRiskBand,
            tags: [item.lectureCode, item.cardCategory, "NeonPro"],
            dueAt: now,
            createdLogDate: todayLogical,
          }))
        );

        const confAdded = drafts.filter(
          (c) =>
            c.cardCategory === "confusion_option" ||
            c.cardCategory === "unseen_question"
        ).length;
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
              stagingApprovedCount:
                existingDaily[0].stagingApprovedCount + drafts.length,
              confusionKhataAddedCount:
                existingDaily[0].confusionKhataAddedCount + confAdded,
              updatedAt: now,
            })
            .where(eq(bcsUttoronDailyLogs.id, existingDaily[0].id));
        } else {
          await db.insert(bcsUttoronDailyLogs).values({
            userId: owner.userId,
            logDate: todayLogical,
            activeLectureCode: drafts[0]?.lectureCode ?? d.lectureCode,
            stagingApprovedCount: drafts.length,
            confusionKhataAddedCount: confAdded,
          });
        }
      }

      const workspace = await loadBcsUttoronWorkspaceData(
        owner.userId,
        tz,
        cutoff
      );
      return NextResponse.json({
        importedCount: drafts.length,
        destination: d.destination,
        workspace,
      });
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Could not parse Gemini 4 Neon Pro output.",
        },
        { status: 400 }
      );
    }
  }

  if (parsed.data.action === "extract_ai") {
    const d = parsed.data;
    if (!d.rawText?.trim() && !d.fileBase64) {
      return NextResponse.json(
        { error: "Provide Confusion Khata notes text or upload an image/PDF." },
        { status: 400 }
      );
    }

    const spec = UTTORON_LECTURE_MAP[d.lectureCode];
    const subjectTrack: UttoronSubjectSlug =
      spec?.subjectTrack ?? "bd_affairs";

    try {
      const { drafts, modelUsed } =
        await extractConfusionOrLectureCardsWithGemini({
          lectureCode: d.lectureCode,
          subjectTrack,
          preferredCategory: d.preferredCategory,
          rawText: d.rawText,
          inlineFile:
            d.fileBase64 && d.fileMimeType
              ? { base64Data: d.fileBase64, mimeType: d.fileMimeType }
              : undefined,
        });

      if (drafts.length > 0) {
        await db.insert(bcsUttoronStagingCards).values(
          drafts.map((item) => ({
            userId: owner.userId,
            subjectTrack: item.subjectTrack,
            lectureCode: item.lectureCode,
            cardCategory: item.cardCategory,
            targetPreset: item.targetPreset,
            frontPrompt: item.frontPrompt,
            backAnswer: item.backAnswer,
            optionAContrast: item.optionAContrast,
            distinguishingHook: item.distinguishingHook,
            sourceQuote: item.sourceQuote,
            culturalRiskBand: item.culturalRiskBand,
            humanVerified: false,
            status: "pending",
          }))
        );
      }

      const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
      return NextResponse.json({
        extractedCount: drafts.length,
        modelUsed,
        workspace,
      });
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Gemini extraction failed.",
        },
        { status: 500 }
      );
    }
  }

  // Decide: Approve or Reject
  const d = parsed.data;
  const rows = await db
    .select()
    .from(bcsUttoronStagingCards)
    .where(
      and(
        eq(bcsUttoronStagingCards.id, d.stagingId),
        eq(bcsUttoronStagingCards.userId, owner.userId)
      )
    )
    .limit(1);

  const stg = rows[0];
  if (!stg) {
    return NextResponse.json(
      { error: "Staging card not found" },
      { status: 404 }
    );
  }

  if (d.decision === "reject") {
    await db
      .update(bcsUttoronStagingCards)
      .set({ status: "rejected", updatedAt: now })
      .where(eq(bcsUttoronStagingCards.id, stg.id));

    const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
    return NextResponse.json({ decision: "rejected", workspace });
  }

  const nextFront =
    d.frontPrompt !== undefined
      ? normalizeBanglaText(d.frontPrompt)
      : stg.frontPrompt;
  const nextBack =
    d.backAnswer !== undefined
      ? normalizeBanglaText(d.backAnswer)
      : stg.backAnswer;
  const nextContrast =
    d.optionAContrast !== undefined
      ? d.optionAContrast
        ? normalizeBanglaText(d.optionAContrast)
        : null
      : stg.optionAContrast;
  const nextHook =
    d.distinguishingHook !== undefined
      ? d.distinguishingHook
        ? normalizeBanglaText(d.distinguishingHook)
        : null
      : stg.distinguishingHook;

  // Paraphrase Lock & C1/C2 Audit check
  const editedOrHooked =
    nextFront !== stg.frontPrompt ||
    nextBack !== stg.backAnswer ||
    Boolean(nextHook?.trim()) ||
    Boolean(d.humanVerified);

  if (!editedOrHooked) {
    return NextResponse.json(
      {
        error:
          "Paraphrase Lock: Edit the prompt/answer, add a personal Memory Hook, or check 'Verified' before approving into FSRS-6.",
      },
      { status: 400 }
    );
  }

  if (
    (stg.culturalRiskBand === "C1" || stg.culturalRiskBand === "C2") &&
    !d.humanVerified &&
    !stg.humanVerified
  ) {
    return NextResponse.json(
      {
        error: `C1/C2 Fact Check Required: Confirm this ${stg.culturalRiskBand} Bangla/Statutory/2026 fact against your source before approving.`,
      },
      { status: 400 }
    );
  }

  // Per-lecture quota gate (exempt for Confusion Khata / Unseen Questions which go to Error Vault)
  const spec = UTTORON_LECTURE_MAP[stg.lectureCode];
  const isErrorOrConfusion =
    stg.cardCategory === "confusion_option" ||
    stg.cardCategory === "unseen_question";
  if (spec && !isErrorOrConfusion && !d.bypassQuota) {
    const existingLectureCards = await db
      .select({ id: bcsUttoronCards.id, cardCategory: bcsUttoronCards.cardCategory })
      .from(bcsUttoronCards)
      .where(
        and(
          eq(bcsUttoronCards.userId, owner.userId),
          eq(bcsUttoronCards.lectureCode, stg.lectureCode)
        )
      );
    const coreCount = existingLectureCards.filter(
      (c) =>
        c.cardCategory === "lecture_fact" || c.cardCategory === "cloze_fact"
    ).length;
    if (coreCount >= spec.maxCardQuota) {
      return NextResponse.json(
        {
          error: `Lecture Quota Reached (${coreCount}/${spec.maxCardQuota} for ${stg.lectureCode}). Reject redundant drafts or save as Confusion Khata / Override.`,
        },
        { status: 400 }
      );
    }
  }

  const preset = await ensureUserUttoronPreset(owner.userId);
  const lint = lintCardAtomicity(
    nextFront,
    nextBack,
    stg.subjectTrack as UttoronSubjectSlug
  );

  await Promise.all([
    db.insert(bcsUttoronCards).values({
      userId: owner.userId,
      presetId: preset.id,
      presetTier: stg.targetPreset,
      cardCategory: stg.cardCategory,
      subjectTrack: stg.subjectTrack,
      lectureCode: stg.lectureCode,
      frontPrompt: nextFront,
      backAnswer: nextBack,
      optionAContrast: nextContrast,
      distinguishingHook: nextHook,
      sourceRef: stg.sourceQuote ?? stg.lectureCode,
      searchKey: buildBanglaSearchKey(
        `${nextFront} ${nextBack} ${nextContrast ?? ""}`
      ),
      culturalRiskBand: lint.culturalRiskBand,
      tags: [stg.lectureCode, stg.cardCategory, "StagingApproved"],
      dueAt: now,
      createdLogDate: todayLogical,
    }),
    db
      .update(bcsUttoronStagingCards)
      .set({
        frontPrompt: nextFront,
        backAnswer: nextBack,
        optionAContrast: nextContrast,
        distinguishingHook: nextHook,
        humanVerified: true,
        status: "approved",
        updatedAt: now,
      })
      .where(eq(bcsUttoronStagingCards.id, stg.id)),
  ]);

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
        stagingApprovedCount: existingDaily[0].stagingApprovedCount + 1,
        confusionKhataAddedCount:
          existingDaily[0].confusionKhataAddedCount +
          (isErrorOrConfusion ? 1 : 0),
        updatedAt: now,
      })
      .where(eq(bcsUttoronDailyLogs.id, existingDaily[0].id));
  } else {
    await db.insert(bcsUttoronDailyLogs).values({
      userId: owner.userId,
      logDate: todayLogical,
      activeLectureCode: stg.lectureCode,
      stagingApprovedCount: 1,
      confusionKhataAddedCount: isErrorOrConfusion ? 1 : 0,
    });
  }

  const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
  return NextResponse.json({ decision: "approved", workspace });
}
