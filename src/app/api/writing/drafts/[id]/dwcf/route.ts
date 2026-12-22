import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  userSettings,
  writingDailySessions,
  writingDrafts,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import {
  generateModelReformulation,
  runIndirectDwcfCoach,
} from "@/lib/writing/gemini-writing";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      action?: "code" | "reformulate";
    };
    const action = body.action ?? "code";

    const [draft] = await db
      .select()
      .from(writingDrafts)
      .where(
        and(eq(writingDrafts.id, id), eq(writingDrafts.userId, owner.userId))
      )
      .limit(1);

    if (!draft) {
      return NextResponse.json({ error: "Draft not found." }, { status: 404 });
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

    if (action === "code") {
      if (!draft.selfAuditJson?.checklistDone) {
        return NextResponse.json(
          {
            error:
              "Complete the 4-domain Self-Audit checklist first before unlocking AI Indirect DWCF.",
          },
          { status: 400 }
        );
      }
      if (draft.draftText.trim().length < 25) {
        return NextResponse.json(
          { error: "Draft is too short for DWCF analysis." },
          { status: 400 }
        );
      }

      const dwcf = await runIndirectDwcfCoach(owner.userId, {
        promptTitle: draft.promptTitle,
        genre: draft.genre,
        draftText: draft.draftText,
      });

      const [updated] = await db
        .update(writingDrafts)
        .set({ aiDwcfJson: dwcf, updatedAt: new Date() })
        .where(eq(writingDrafts.id, draft.id))
        .returning();

      return NextResponse.json({
        ok: true,
        draft: {
          ...updated,
          selfAudit: updated.selfAuditJson ?? null,
          aiDwcf: updated.aiDwcfJson ?? null,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        },
      });
    }

    // action === "reformulate"
    const revised = draft.revisedText?.trim() ?? "";
    if (revised.length < 20) {
      return NextResponse.json(
        {
          error:
            "Save your own self-corrected revision first (at least 20 characters) before requesting a model reformulation.",
        },
        { status: 400 }
      );
    }

    const reformulation = await generateModelReformulation(owner.userId, {
      promptTitle: draft.promptTitle,
      revisedText: revised,
    });

    const now = new Date();
    const [updated] = await db
      .update(writingDrafts)
      .set({ modelReformulation: reformulation, updatedAt: now })
      .where(eq(writingDrafts.id, draft.id))
      .returning();

    await db
      .update(writingDailySessions)
      .set({ block4AuditDone: true, updatedAt: now })
      .where(
        and(
          eq(writingDailySessions.userId, owner.userId),
          eq(writingDailySessions.logDate, todayLogical)
        )
      );

    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      draft: {
        ...updated,
        selfAudit: updated.selfAuditJson ?? null,
        aiDwcf: updated.aiDwcfJson ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("DWCF error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "DWCF action failed." },
      { status: 500 }
    );
  }
}
