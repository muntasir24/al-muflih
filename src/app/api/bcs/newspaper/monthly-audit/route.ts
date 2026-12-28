import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsNewspaperMonthlyAudits } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const auditSchema = z.object({
  auditMonth: z.string().regex(/^\d{4}-\d{2}$/),
  auditDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  unseenReadingWpm: z.number().int().min(10).max(600).nullable().optional(),
  errorsPer100Words: z.number().min(0).max(100).nullable().optional(),
  timedEssayWords55m: z.number().int().min(0).max(3000).nullable().optional(),
  speaking60sSlips: z.number().int().min(0).max(100).nullable().optional(),
  khataCitationsCount: z.number().int().min(0).max(50).nullable().optional(),
  notes: z.string().max(600).nullable().optional(),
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

  const parsed = auditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date();

  const [saved] = await db
    .insert(bcsNewspaperMonthlyAudits)
    .values({
      userId: owner.userId,
      auditMonth: d.auditMonth,
      auditDate: d.auditDate,
      unseenReadingWpm: d.unseenReadingWpm ?? null,
      errorsPer100Words: d.errorsPer100Words ?? null,
      timedEssayWords55m: d.timedEssayWords55m ?? null,
      speaking60sSlips: d.speaking60sSlips ?? null,
      khataCitationsCount: d.khataCitationsCount ?? null,
      notes: d.notes ?? null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        bcsNewspaperMonthlyAudits.userId,
        bcsNewspaperMonthlyAudits.auditMonth,
      ],
      set: {
        auditDate: d.auditDate,
        unseenReadingWpm: d.unseenReadingWpm ?? null,
        errorsPer100Words: d.errorsPer100Words ?? null,
        timedEssayWords55m: d.timedEssayWords55m ?? null,
        speaking60sSlips: d.speaking60sSlips ?? null,
        khataCitationsCount: d.khataCitationsCount ?? null,
        notes: d.notes ?? null,
        updatedAt: now,
      },
    })
    .returning();

  return NextResponse.json({ audit: saved });
}
