import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsConstitutionWrittenLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { computeBpscMcqNet } from "@/lib/bcs/constitution-fsrs";

const createWrittenZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  entryKind: z.enum([
    "day6_short_note",
    "irac_20m_essay",
    "bilingual_translation",
    "monthly_exit_gate",
    "preli_timed_mock",
  ]),
  languageUsed: z.enum(["bn", "en"]).default("bn"),
  promptTitle: z.string().trim().min(2).max(240),
  clusterTheme: z.string().trim().min(2).max(160),
  citedArticles: z.array(z.string().trim().max(40)).max(20).default([]),
  citedCasesOrAmendments: z.array(z.string().trim().max(120)).max(15).default([]),
  scorePromptAlignment4: z.number().int().min(0).max(4).default(0),
  scoreBlueInkCitations4: z.number().int().min(0).max(4).default(0),
  scoreCaseAndLivingLaw4: z.number().int().min(0).max(4).default(0),
  scoreTableDiagramNeutral4: z.number().int().min(0).max(4).default(0),
  scorePacing23Min4: z.number().int().min(0).max(4).default(0),
  preliMcqTotal: z.number().int().min(1).max(200).nullable().optional(),
  preliMcqCorrect: z.number().int().min(0).max(200).nullable().optional(),
  preliMcqWrong: z.number().int().min(0).max(200).nullable().optional(),
  durationMins: z.number().int().min(1).max(240).nullable().optional(),
  notesOrOutline: z.string().max(4000).nullable().optional(),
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

  const parsed = createWrittenZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const totalScoreOutOf20 =
    d.entryKind === "preli_timed_mock"
      ? null
      : d.scorePromptAlignment4 +
        d.scoreBlueInkCitations4 +
        d.scoreCaseAndLivingLaw4 +
        d.scoreTableDiagramNeutral4 +
        d.scorePacing23Min4;

  const preliNetScore =
    d.preliMcqCorrect !== null &&
    d.preliMcqCorrect !== undefined &&
    d.preliMcqWrong !== null &&
    d.preliMcqWrong !== undefined
      ? computeBpscMcqNet(d.preliMcqCorrect, d.preliMcqWrong)
      : null;

  const [created] = await db
    .insert(bcsConstitutionWrittenLogs)
    .values({
      userId: owner.userId,
      logDate: d.logDate,
      entryKind: d.entryKind,
      languageUsed: d.languageUsed,
      promptTitle: d.promptTitle,
      clusterTheme: d.clusterTheme,
      citedArticles: d.citedArticles,
      citedCasesOrAmendments: d.citedCasesOrAmendments,
      scorePromptAlignment4: d.scorePromptAlignment4,
      scoreBlueInkCitations4: d.scoreBlueInkCitations4,
      scoreCaseAndLivingLaw4: d.scoreCaseAndLivingLaw4,
      scoreTableDiagramNeutral4: d.scoreTableDiagramNeutral4,
      scorePacing23Min4: d.scorePacing23Min4,
      totalScoreOutOf20,
      preliMcqTotal: d.preliMcqTotal ?? null,
      preliMcqCorrect: d.preliMcqCorrect ?? null,
      preliMcqWrong: d.preliMcqWrong ?? null,
      preliNetScore,
      durationMins: d.durationMins ?? null,
      notesOrOutline: d.notesOrOutline?.trim() || null,
    })
    .returning();

  return NextResponse.json({ log: created }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid log ID" }, { status: 400 });
  }

  const deleted = await db
    .delete(bcsConstitutionWrittenLogs)
    .where(
      and(
        eq(bcsConstitutionWrittenLogs.id, id),
        eq(bcsConstitutionWrittenLogs.userId, owner.userId)
      )
    )
    .returning({ id: bcsConstitutionWrittenLogs.id });

  if (!deleted[0]) {
    return NextResponse.json({ error: "Log not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id });
}
