import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsMathMockLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { computeBpscNetMcqScore } from "@/lib/bcs/math-curriculum";

const mockInputZ = z.object({
  mockDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mockKind: z.enum([
    "day1_diagnostic",
    "phase1_gate",
    "month3_checkpoint",
    "phase2_gate",
    "phase3_gate",
    "friday_preli_35",
    "friday_written_half",
    "friday_written_full_3h",
    "written_ma_50",
  ]),
  title: z.string().trim().min(2).max(180),
  preliMathCorrect: z.number().int().min(0).max(25).nullable().optional(),
  preliMathWrong: z.number().int().min(0).max(25).nullable().optional(),
  preliMathBlank: z.number().int().min(0).max(25).nullable().optional(),
  preliMaCorrect: z.number().int().min(0).max(20).nullable().optional(),
  preliMaWrong: z.number().int().min(0).max(20).nullable().optional(),
  preliMaBlank: z.number().int().min(0).max(20).nullable().optional(),
  writtenMathScore50: z.number().min(0).max(50).nullable().optional(),
  writtenMaCorrect: z.number().int().min(0).max(50).nullable().optional(),
  writtenMaWrong: z.number().int().min(0).max(50).nullable().optional(),
  durationMins: z.number().int().min(5).max(300).nullable().optional(),
  calculatorRuleHonored: z.boolean().default(true),
  blindGuessesCount: z.number().int().min(0).max(100).default(0),
  kcstReflection: z.string().trim().max(600).nullable().optional(),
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

  const parsed = mockInputZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;

  const hasPreli =
    d.preliMathCorrect !== null && d.preliMathCorrect !== undefined
      ? true
      : d.preliMaCorrect !== null && d.preliMaCorrect !== undefined;

  const preliNetScore35 = hasPreli
    ? computeBpscNetMcqScore(
        (d.preliMathCorrect ?? 0) + (d.preliMaCorrect ?? 0),
        (d.preliMathWrong ?? 0) + (d.preliMaWrong ?? 0)
      )
    : null;

  const writtenMaNet50 =
    d.writtenMaCorrect !== null && d.writtenMaCorrect !== undefined
      ? computeBpscNetMcqScore(d.writtenMaCorrect, d.writtenMaWrong ?? 0)
      : null;

  const [saved] = await db
    .insert(bcsMathMockLogs)
    .values({
      userId: owner.userId,
      mockDate: d.mockDate,
      mockKind: d.mockKind,
      title: d.title,
      preliMathCorrect: d.preliMathCorrect ?? null,
      preliMathWrong: d.preliMathWrong ?? null,
      preliMathBlank: d.preliMathBlank ?? null,
      preliMaCorrect: d.preliMaCorrect ?? null,
      preliMaWrong: d.preliMaWrong ?? null,
      preliMaBlank: d.preliMaBlank ?? null,
      preliNetScore35,
      writtenMathScore50: d.writtenMathScore50 ?? null,
      writtenMaCorrect: d.writtenMaCorrect ?? null,
      writtenMaWrong: d.writtenMaWrong ?? null,
      writtenMaNet50,
      durationMins: d.durationMins ?? null,
      calculatorRuleHonored: d.calculatorRuleHonored,
      blindGuessesCount: d.blindGuessesCount,
      kcstReflection: d.kcstReflection ?? null,
    })
    .returning();

  return NextResponse.json({ mock: saved }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid mock id" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(bcsMathMockLogs)
    .where(
      and(
        eq(bcsMathMockLogs.id, id),
        eq(bcsMathMockLogs.userId, owner.userId)
      )
    )
    .returning({ id: bcsMathMockLogs.id });

  if (!deleted) {
    return NextResponse.json({ error: "Mock not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: deleted.id });
}
