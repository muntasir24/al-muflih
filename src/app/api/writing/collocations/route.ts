import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { writingCollocationCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

interface CollocationInput {
  banglaCue?: string;
  englishTarget?: string;
  literalTrap?: string | null;
  contextSentence?: string;
  domain?: string;
  divergenceTrap?: string | null;
  examTag?: string | null;
  sourceType?: string;
}

function makeCardKey(englishTarget: string): string {
  const slug = englishTarget
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return `custom-${slug || Date.now()}`;
}

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as
    | CollocationInput
    | { items?: CollocationInput[] };

  const rawItems: CollocationInput[] =
    "items" in body && Array.isArray(body.items)
      ? body.items
      : [body as CollocationInput];

  const valid = rawItems.filter(
    (it) => it.banglaCue?.trim() && it.englishTarget?.trim()
  );

  if (valid.length === 0) {
    return NextResponse.json(
      { error: "Both Bangla cue and English target are required." },
      { status: 400 }
    );
  }

  const inserted = await db
    .insert(writingCollocationCards)
    .values(
      valid.map((it) => {
        const eng = it.englishTarget!.trim();
        return {
          userId: owner.userId,
          cardKey: makeCardKey(eng),
          sourceType: it.sourceType?.trim() || "user_custom",
          domain: it.domain?.trim() || "Policy & Economy",
          divergenceTrap: it.divergenceTrap?.trim() || null,
          banglaCue: it.banglaCue!.trim(),
          englishTarget: eng,
          literalTrap: it.literalTrap?.trim() || null,
          contextSentence:
            it.contextSentence?.trim() ||
            `Use "${eng}" in formal BCS focus writing.`,
          examTag: it.examTag?.trim() || null,
        };
      })
    )
    .onConflictDoNothing()
    .returning();

  return NextResponse.json({ ok: true, count: inserted.length, items: inserted });
}
