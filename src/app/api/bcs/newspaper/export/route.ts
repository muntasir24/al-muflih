import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsNewspaperDailyLogs,
  bcsNewspaperMonthlyAudits,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getThematicTabById } from "@/lib/bcs/newspaper-types";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") ?? "newspaper_json";

  const [dailyLogs, monthlyAudits] = await Promise.all([
    db
      .select()
      .from(bcsNewspaperDailyLogs)
      .where(eq(bcsNewspaperDailyLogs.userId, owner.userId))
      .orderBy(desc(bcsNewspaperDailyLogs.logDate)),
    db
      .select()
      .from(bcsNewspaperMonthlyAudits)
      .where(eq(bcsNewspaperMonthlyAudits.userId, owner.userId))
      .orderBy(desc(bcsNewspaperMonthlyAudits.auditMonth)),
  ]);

  if (format === "notes_md" || format === "khata_md") {
    const sections: string[] = [
      "# 53rd BCS 2-Hour Newspaper, Collocation & Physical Khata Log",
      "",
    ];

    if (dailyLogs.length === 0) {
      sections.push("_No daily newspaper sessions logged yet._");
    }

    for (const log of dailyLogs) {
      sections.push(`## ${log.logDate} (${log.sessionMode})`);
      if (log.englishTitle) {
        const tabLabel = log.englishThemeTab
          ? ` · ${getThematicTabById(log.englishThemeTab).shortEn}`
          : "";
        sections.push(
          `- **English Editorial:** ${log.englishTitle} (${
            log.englishSource ?? "Editorial"
          }${log.englishPage ? `, ${log.englishPage}` : ""}${tabLabel})${
            log.readingWpm ? ` — **${log.readingWpm} wpm**` : ""
          }`
        );
      }
      if (log.banglaTitle) {
        const tabLabel = log.banglaThemeTab
          ? ` · ${getThematicTabById(log.banglaThemeTab).shortEn}`
          : "";
        sections.push(
          `- **Bangla Editorial:** ${log.banglaTitle} (${
            log.banglaSource ?? "Editorial"
          }${log.banglaPage ? `, ${log.banglaPage}` : ""}${tabLabel})`
        );
      }
      if (log.khataNoteSummary) {
        sections.push(`- **Physical 10-Tab Khata:** ${log.khataNoteSummary}`);
      }
      if (log.collocations && log.collocations.length > 0) {
        sections.push("- **Collocations:**");
        for (const c of log.collocations) {
          if (!c.chunkEn) continue;
          sections.push(
            `  - \`${c.chunkEn}\` — ${c.meaningBn}${
              c.sourceSentence ? ` (*"${c.sourceSentence}"*)` : ""
            }`
          );
        }
      }
      if (log.mentorSentences && log.mentorSentences.length > 0) {
        sections.push("- **Mentor Sentences:**");
        for (const m of log.mentorSentences) {
          if (!m) continue;
          sections.push(`  - > ${m}`);
        }
      }
      if (log.translationScore25 !== null || log.writingScore10 !== null) {
        sections.push(
          `- **Scores:** Translation: ${
            log.translationScore25 ?? "—"
          }/25 · Writing: ${log.writingScore10 ?? "—"}/10`
        );
      }
      if (log.weakestSentencesNote) {
        sections.push(`- **Sentence Upgrade:** ${log.weakestSentencesNote}`);
      }
      if (log.speakingTop3Slips) {
        sections.push(`- **Speaking Slips Fixed:** ${log.speakingTop3Slips}`);
      }
      sections.push("");
    }

    return new NextResponse(sections.join("\n"), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="53rd-bcs-newspaper-collocations-notes.md"',
      },
    });
  }

  return new NextResponse(
    JSON.stringify({ dailyLogs, monthlyAudits }, null, 2),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="53rd-bcs-newspaper-log.json"',
      },
    }
  );
}
