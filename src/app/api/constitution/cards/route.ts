import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { db } from "@/db";
import { constitutionCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { parseBulkConstitutionText } from "@/lib/constitution/auto-queue";
import {
  enrichConstitutionSingleWithGemini,
  type EnrichedConstitutionDraft,
} from "@/lib/constitution/gemini-constitution";
import type { ConstitutionTemplateType } from "@/lib/constitution/types";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      mode?: "single" | "bulk" | "drafts";
      articleRef?: string;
      frontPrompt?: string;
      backAnswer?: string;
      targetExact?: string;
      sliceKey?: string;
      blockNumber?: 1 | 2 | 3 | 4;
      partLabel?: string;
      templateType?: ConstitutionTemplateType;
      memoryHook?: string;
      useAi?: boolean;
      rawText?: string;
      items?: EnrichedConstitutionDraft[];
      sourceType?: "user_custom" | "digest_scan";
    };

    const mode = body.mode ?? "single";

    if (mode === "single") {
      const articleRef = body.articleRef?.trim();
      if (!articleRef) {
        return NextResponse.json(
          { error: "Article or clause reference is required." },
          { status: 400 }
        );
      }

      const sliceKey = body.sliceKey?.trim() || "S09";
      let draft: EnrichedConstitutionDraft;

      if (body.useAi) {
        draft = await enrichConstitutionSingleWithGemini(owner.userId, {
          articleRef,
          noteHint: body.backAnswer || body.frontPrompt,
          sliceKey,
        });
      } else {
        const frontPrompt =
          body.frontPrompt?.trim() ||
          `${articleRef} — সংবিধানের মূল বিধান কী?`;
        const backAnswer =
          body.backAnswer?.trim() || `${articleRef} — বর্ণনা যোগ করুন`;
        draft = {
          articleRef,
          targetExact: body.targetExact?.trim() || articleRef,
          templateType: body.templateType ?? "bidirectional",
          blockNumber: body.blockNumber ?? 1,
          partLabel: body.partLabel?.trim() || "Custom Constitution Note",
          sliceKey,
          frontPrompt,
          backAnswer,
          memoryHook: body.memoryHook?.trim() || null,
          examTag: "Custom",
        };
      }

      const [inserted] = await db
        .insert(constitutionCards)
        .values({
          userId: owner.userId,
          cardKey: `custom-${randomUUID().slice(0, 8)}`,
          sourceType: "user_custom",
          sourcePriority: 1,
          queueOrder: 0,
          templateType: draft.templateType,
          blockNumber: draft.blockNumber,
          partLabel: draft.partLabel,
          sliceKey: draft.sliceKey,
          tier: 1,
          articleRef: draft.articleRef,
          frontPrompt: draft.frontPrompt,
          targetExact: draft.targetExact,
          backAnswer: draft.backAnswer,
          memoryHook: draft.memoryHook,
          examTag: draft.examTag,
        })
        .returning();

      return NextResponse.json({ ok: true, inserted: 1, card: inserted });
    }

    if (mode === "bulk") {
      const parsed = parseBulkConstitutionText(body.rawText ?? "");
      if (parsed.length === 0) {
        return NextResponse.json(
          {
            error:
              "No valid lines found. Use format: 'Art. 77 - ন্যায়পাল (Ombudsman)'.",
          },
          { status: 400 }
        );
      }

      const sliceKey = body.sliceKey?.trim() || "S09";
      const rows = parsed.map((p, idx) => ({
        userId: owner.userId,
        cardKey: `bulk-${randomUUID().slice(0, 8)}-${idx}`,
        sourceType: "user_custom",
        sourcePriority: 1,
        queueOrder: idx + 1,
        templateType: "bidirectional",
        blockNumber: body.blockNumber ?? 1,
        partLabel: "Bulk Custom Import",
        sliceKey,
        tier: 1,
        articleRef: p.articleRef,
        frontPrompt: p.frontPrompt,
        targetExact: p.targetExact,
        backAnswer: p.backAnswer,
      }));

      await db.insert(constitutionCards).values(rows);
      return NextResponse.json({ ok: true, inserted: rows.length });
    }

    if (mode === "drafts") {
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) {
        return NextResponse.json(
          { error: "No scanned drafts provided." },
          { status: 400 }
        );
      }

      const rows = items.map((d, idx) => ({
        userId: owner.userId,
        cardKey: `scan-${randomUUID().slice(0, 8)}-${idx}`,
        sourceType: body.sourceType ?? "digest_scan",
        sourcePriority: 1,
        queueOrder: idx + 1,
        templateType: d.templateType ?? "bidirectional",
        blockNumber: d.blockNumber ?? 1,
        partLabel: d.partLabel || "BCS Digest Scan",
        sliceKey: d.sliceKey || "S09",
        tier: 1,
        articleRef: d.articleRef,
        frontPrompt: d.frontPrompt,
        targetExact: d.targetExact,
        backAnswer: d.backAnswer,
        memoryHook: d.memoryHook,
        examTag: d.examTag,
      }));

      await db.insert(constitutionCards).values(rows);
      return NextResponse.json({ ok: true, inserted: rows.length });
    }

    return NextResponse.json({ error: "Unsupported mode." }, { status: 400 });
  } catch (err) {
    console.error("Failed to create constitution card:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to add constitution card.",
      },
      { status: 500 }
    );
  }
}
