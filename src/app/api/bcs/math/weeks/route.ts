import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsMathWeekProgress } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchWeekZ = z.object({
  weekNumber: z.number().int().min(1).max(43).default(21),
  nctbDone: z.boolean().optional(),
  maDone: z.boolean().optional(),
  formulaSheetDone: z.boolean().optional(),
  deliverableDone: z.boolean().optional(),
  theoremsPatch: z.record(z.string().max(30), z.boolean()).optional(),
  notes: z.string().max(400).nullable().optional(),
});

export async function PATCH(request: NextRequest) {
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

  const parsed = patchWeekZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date();

  const insertValues: typeof bcsMathWeekProgress.$inferInsert = {
    userId: owner.userId,
    weekNumber: d.weekNumber,
    nctbDone: d.nctbDone ?? false,
    maDone: d.maDone ?? false,
    formulaSheetDone: d.formulaSheetDone ?? false,
    deliverableDone: d.deliverableDone ?? false,
    theoremsDone: d.theoremsPatch ?? {},
    notes: d.notes ?? null,
    updatedAt: now,
  };

  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.nctbDone !== undefined) updateSet.nctbDone = d.nctbDone;
  if (d.maDone !== undefined) updateSet.maDone = d.maDone;
  if (d.formulaSheetDone !== undefined) {
    updateSet.formulaSheetDone = d.formulaSheetDone;
  }
  if (d.deliverableDone !== undefined) {
    updateSet.deliverableDone = d.deliverableDone;
  }
  if (d.notes !== undefined) updateSet.notes = d.notes;
  if (d.theoremsPatch !== undefined) {
    const patchJson = JSON.stringify(d.theoremsPatch);
    updateSet.theoremsDone = sql`COALESCE(${bcsMathWeekProgress.theoremsDone}, '{}'::jsonb) || ${patchJson}::jsonb`;
  }

  const [saved] = await db
    .insert(bcsMathWeekProgress)
    .values(insertValues)
    .onConflictDoUpdate({
      target: [bcsMathWeekProgress.userId, bcsMathWeekProgress.weekNumber],
      set: updateSet,
    })
    .returning();

  return NextResponse.json({ weekProgress: saved });
}
