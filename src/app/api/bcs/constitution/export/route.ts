import { NextRequest, NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsConstitutionCards,
  bcsConstitutionRevlogs,
  bcsConstitutionUnitProgress,
  bcsConstitutionWrittenLogs,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getUnitSpec } from "@/lib/bcs/constitution/curriculum-150-units";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format =
    request.nextUrl.searchParams.get("format") ?? "redpen_md";

  if (format === "revlogs_csv") {
    const revlogs = await db
      .select()
      .from(bcsConstitutionRevlogs)
      .where(eq(bcsConstitutionRevlogs.userId, owner.userId))
      .orderBy(asc(bcsConstitutionRevlogs.reviewedAt));

    const header = "card_id,review_time,review_rating,review_state,review_duration";
    const lines = revlogs.map((r) =>
      [
        r.cardId,
        r.reviewedAt.getTime(),
        r.rating,
        r.stateBefore,
        r.reviewDurationMs ?? 0,
      ].join(",")
    );
    return new NextResponse([header, ...lines].join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="53rd-bcs-constitution-fsrs6-revlogs.csv"',
      },
    });
  }

  const [cards, units, writtenLogs] = await Promise.all([
    db
      .select()
      .from(bcsConstitutionCards)
      .where(eq(bcsConstitutionCards.userId, owner.userId))
      .orderBy(asc(bcsConstitutionCards.unitNumber)),
    db
      .select()
      .from(bcsConstitutionUnitProgress)
      .where(eq(bcsConstitutionUnitProgress.userId, owner.userId))
      .orderBy(asc(bcsConstitutionUnitProgress.unitNumber)),
    db
      .select()
      .from(bcsConstitutionWrittenLogs)
      .where(eq(bcsConstitutionWrittenLogs.userId, owner.userId))
      .orderBy(desc(bcsConstitutionWrittenLogs.logDate)),
  ]);

  if (format === "constitution_json") {
    return new NextResponse(
      JSON.stringify({ units, cards, writtenLogs }, null, 2),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="53rd-bcs-constitution-backup.json"',
        },
      }
    );
  }

  // Default: Red-Pen Bilingual Markdown Notebook
  const mdLines: string[] = [
    "# 53rd BCS Bilingual Constitution Red-Pen Notebook",
    "",
    `Exported: ${new Date().toISOString().slice(0, 10)}`,
    "",
    "## 1. Decoded Constitutional Units & Khata Margin Notes",
    "",
  ];

  for (const u of units) {
    const spec = getUnitSpec(u.unitNumber);
    mdLines.push(
      `### Unit ${u.unitNumber}: ${spec.titleEn} (${spec.titleBn})`,
      `- Completed: ${u.completedLogDate ?? "In progress"} | Articles: ${spec.articleKeys.join(", ")}`,
      u.personalKhataNote ? `- **Khata Note:** ${u.personalKhataNote}` : "",
      ""
    );
  }

  const leechesAndCustom = cards.filter(
    (c) => c.needsLeechRepair || c.personalMemoryCue || c.seedCode === null || c.isHistoricalPre2027
  );
  mdLines.push("## 2. Leech Repairs, Custom Trap Cards & 2027 Updates", "");
  for (const c of leechesAndCustom) {
    mdLines.push(
      `- **[${c.cardTag}] ${c.articleKey}**${c.isHistoricalPre2027 ? " [HIST-PRE-2027]" : ""}`,
      `  - Q (EN): ${c.frontPromptEn}`,
      `  - Q (BN): ${c.frontPromptBn}`,
      `  - A (EN): ${c.backAnswerEn}`,
      `  - A (BN): ${c.backAnswerBn}`,
      c.personalMemoryCue ? `  - **Memory Cue:** ${c.personalMemoryCue}` : ""
    );
  }

  mdLines.push("", "## 3. IRAC-BD Written Answers & Exit Mocks", "");
  for (const w of writtenLogs) {
    mdLines.push(
      `- **${w.logDate} [${w.entryKind} | ${w.languageUsed.toUpperCase()}] ${w.promptTitle}**`,
      w.totalScoreOutOf20 !== null
        ? `  - IRAC-BD Score: ${w.totalScoreOutOf20}/20`
        : w.preliNetScore !== null
        ? `  - Preli Net: ${w.preliNetScore}/${w.preliMcqTotal ?? "?"}`
        : "",
      w.notesOrOutline ? `  - Notes: ${w.notesOrOutline}` : ""
    );
  }

  return new NextResponse(mdLines.filter((l) => l !== undefined).join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="53rd-bcs-constitution-redpen-notebook.md"',
    },
  });
}
