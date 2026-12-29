import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { bcsConstitutionUnitProgress } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  getArticlesForUnit,
  getFullArticleDetail,
  searchCorpusArticles,
} from "@/lib/bcs/constitution/corpus-access";
import { getUnitSpec } from "@/lib/bcs/constitution/curriculum-150-units";
import { buildDailyStudyMcqs } from "@/lib/bcs/constitution/quiz-builder";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const key = sp.get("key")?.trim();
  const unitParam = sp.get("unit")?.trim();

  if (key) {
    const article = getFullArticleDetail(key);
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    return NextResponse.json({ article });
  }

  if (unitParam) {
    const unitNum = Math.min(150, Math.max(1, Number(unitParam) || 1));
    const unitSpec = getUnitSpec(unitNum);
    const articles = getArticlesForUnit(unitNum);
    const unlockedRows = await db
      .select({ unitNumber: bcsConstitutionUnitProgress.unitNumber })
      .from(bcsConstitutionUnitProgress)
      .where(
        and(
          eq(bcsConstitutionUnitProgress.userId, owner.userId),
          eq(bcsConstitutionUnitProgress.cardsUnlocked, true)
        )
      );
    const mcqs = buildDailyStudyMcqs({
      activeUnitNumber: unitNum,
      unlockedUnitNumbers: unlockedRows.map((r) => r.unitNumber),
      sessionMode: "regular_45m",
    });
    return NextResponse.json({ unitSpec, articles, mcqs });
  }

  const items = searchCorpusArticles({
    q: sp.get("q") ?? undefined,
    part: sp.get("part") ?? undefined,
    tier: sp.get("tier") ?? undefined,
    status: sp.get("status") ?? undefined,
  });

  return NextResponse.json({ items, total: items.length });
}
