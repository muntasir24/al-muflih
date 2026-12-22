import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { writingDataBankItems } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    domain?: string;
    headline?: string;
    verifiedFacts?: string;
    sourceCitation?: string;
    bcsApplication?: string;
    vintageLabel?: string;
  };

  const headline = body.headline?.trim();
  const verifiedFacts = body.verifiedFacts?.trim();
  if (!headline || !verifiedFacts) {
    return NextResponse.json(
      { error: "Headline and verified facts are required." },
      { status: 400 }
    );
  }

  const slug = headline
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  const [inserted] = await db
    .insert(writingDataBankItems)
    .values({
      userId: owner.userId,
      itemKey: `custom-${slug}-${Date.now().toString(36)}`,
      domain: body.domain?.trim() || "Policy & Economy",
      headline,
      verifiedFacts,
      sourceCitation: body.sourceCitation?.trim() || "Official / Daily Star",
      bcsApplication:
        body.bcsApplication?.trim() || "Focus Writing & BD/Intl Affairs",
      vintageLabel: body.vintageLabel?.trim() || "Late-2026",
    })
    .returning();

  return NextResponse.json({
    ok: true,
    item: {
      ...inserted,
      createdAt: inserted.createdAt.toISOString(),
    },
  });
}
