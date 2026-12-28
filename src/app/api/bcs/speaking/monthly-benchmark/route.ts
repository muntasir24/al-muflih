import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsSpeakingMonthlyBenchmarks } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const benchmarkZ = z.object({
  benchmarkMonth: z.string().regex(/^\d{4}-\d{2}$/),
  benchmarkDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  promptUsed: z.string().trim().min(3).max(300),
  totalWords2Min: z.number().int().min(10).max(1000).nullable().optional(),
  speechRateWpm: z.number().int().min(10).max(400).nullable().optional(),
  midClausePauses2s: z.number().int().min(0).max(100).nullable().optional(),
  fillersPerMin: z.number().min(0).max(60).nullable().optional(),
  errorFreeClausePct: z.number().min(0).max(100).nullable().optional(),
  humanMocksCompletedThisMonth: z.number().int().min(0).max(30).default(0),
  comfortScore1To5: z.number().int().min(1).max(5).nullable().optional(),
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

  const parsed = benchmarkZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const computedWpm =
    d.totalWords2Min && d.totalWords2Min > 0
      ? Math.round(d.totalWords2Min / 2)
      : d.speechRateWpm ?? null;

  const now = new Date();
  const [saved] = await db
    .insert(bcsSpeakingMonthlyBenchmarks)
    .values({
      userId: owner.userId,
      benchmarkMonth: d.benchmarkMonth,
      benchmarkDate: d.benchmarkDate,
      promptUsed: d.promptUsed,
      totalWords2Min: d.totalWords2Min ?? null,
      speechRateWpm: computedWpm,
      midClausePauses2s: d.midClausePauses2s ?? null,
      fillersPerMin: d.fillersPerMin ?? null,
      errorFreeClausePct: d.errorFreeClausePct ?? null,
      humanMocksCompletedThisMonth: d.humanMocksCompletedThisMonth,
      comfortScore1To5: d.comfortScore1To5 ?? null,
      notes: d.notes ?? null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        bcsSpeakingMonthlyBenchmarks.userId,
        bcsSpeakingMonthlyBenchmarks.benchmarkMonth,
      ],
      set: {
        benchmarkDate: d.benchmarkDate,
        promptUsed: d.promptUsed,
        totalWords2Min: d.totalWords2Min ?? null,
        speechRateWpm: computedWpm,
        midClausePauses2s: d.midClausePauses2s ?? null,
        fillersPerMin: d.fillersPerMin ?? null,
        errorFreeClausePct: d.errorFreeClausePct ?? null,
        humanMocksCompletedThisMonth: d.humanMocksCompletedThisMonth,
        comfortScore1To5: d.comfortScore1To5 ?? null,
        notes: d.notes ?? null,
        updatedAt: now,
      },
    })
    .returning();

  return NextResponse.json({ benchmark: saved });
}
