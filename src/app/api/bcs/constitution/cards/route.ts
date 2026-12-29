import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsConstitutionCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { ensureUserConstitutionPreset } from "@/lib/bcs/constitution-server";

const createCardZ = z.object({
  unitNumber: z.number().int().min(1).max(150).default(1),
  articleKey: z.string().trim().min(2).max(40),
  partNumber: z.number().int().min(1).max(11).nullable().optional(),
  cardTag: z.enum(["ART", "NUM", "OFF", "LEX", "AMD", "TRP", "CAS"]),
  direction: z
    .enum([
      "art_to_rule",
      "rule_to_art",
      "bn_to_en_lex",
      "en_to_bn_lex",
      "cloze_precision",
      "minimal_pair_trap",
    ])
    .default("minimal_pair_trap"),
  frontPromptBn: z.string().trim().min(2).max(400),
  frontPromptEn: z.string().trim().min(2).max(400),
  backAnswerBn: z.string().trim().min(1).max(300),
  backAnswerEn: z.string().trim().min(1).max(300),
  elaborationWhyHook: z.string().trim().max(400).optional(),
  trapContrastNote: z.string().trim().max(400).optional(),
});

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const articleKey = sp.get("articleKey")?.trim();
  const leechesOnly = sp.get("leeches") === "1";

  const conditions = [eq(bcsConstitutionCards.userId, owner.userId)];
  if (articleKey) {
    conditions.push(eq(bcsConstitutionCards.articleKey, articleKey));
  }
  if (leechesOnly) {
    conditions.push(eq(bcsConstitutionCards.needsLeechRepair, true));
  }

  const rows = await db
    .select()
    .from(bcsConstitutionCards)
    .where(and(...conditions))
    .orderBy(asc(bcsConstitutionCards.unitNumber))
    .limit(250);

  return NextResponse.json({ cards: rows });
}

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

  const parsed = createCardZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const preset = await ensureUserConstitutionPreset(owner.userId);
  const existingActive = await db
    .select({ id: bcsConstitutionCards.id })
    .from(bcsConstitutionCards)
    .where(
      and(
        eq(bcsConstitutionCards.userId, owner.userId),
        eq(bcsConstitutionCards.unlocked, true),
        eq(bcsConstitutionCards.suspended, false),
        eq(bcsConstitutionCards.isHistoricalPre2027, false)
      )
    );

  const d = parsed.data;
  const todayLogical = getLogicalDateString("Asia/Dhaka", 4);
  const now = new Date();

  const [created] = await db
    .insert(bcsConstitutionCards)
    .values({
      userId: owner.userId,
      presetId: preset.id,
      seedCode: null,
      unitNumber: d.unitNumber,
      articleKey: d.articleKey,
      partNumber: d.partNumber ?? null,
      tier: "A",
      cardTag: d.cardTag,
      direction: d.direction,
      frontPromptBn: d.frontPromptBn,
      frontPromptEn: d.frontPromptEn,
      backAnswerBn: d.backAnswerBn,
      backAnswerEn: d.backAnswerEn,
      elaborationWhyHook: d.elaborationWhyHook ?? null,
      trapContrastNote: d.trapContrastNote ?? null,
      unlocked: true,
      unlockedLogDate: todayLogical,
      dueAt: now,
    })
    .returning();

  const ceilingWarning =
    existingActive.length + 1 > preset.hardDeckCeiling
      ? `Deck now has ${existingActive.length + 1} active cards (above the ${preset.hardDeckCeiling}-card ceiling). Consider suspending redundant cards.`
      : null;

  return NextResponse.json(
    { card: created, ceilingWarning },
    { status: 201 }
  );
}
