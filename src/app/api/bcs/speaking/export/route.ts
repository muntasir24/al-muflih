import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsSpeakingDailyLogs,
  bcsSpeakingErrorItems,
  bcsSpeakingMonthlyBenchmarks,
  bcsSpeakingVivaScripts,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { ERROR_CATEGORY_LABELS, type SpeakingErrorCategory } from "@/lib/bcs/speaking-types";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") ?? "viva_md";

  const [dailyLogs, errors, scripts, benchmarks] = await Promise.all([
    db
      .select()
      .from(bcsSpeakingDailyLogs)
      .where(eq(bcsSpeakingDailyLogs.userId, owner.userId))
      .orderBy(desc(bcsSpeakingDailyLogs.logDate)),
    db
      .select()
      .from(bcsSpeakingErrorItems)
      .where(eq(bcsSpeakingErrorItems.userId, owner.userId))
      .orderBy(desc(bcsSpeakingErrorItems.createdAt)),
    db
      .select()
      .from(bcsSpeakingVivaScripts)
      .where(eq(bcsSpeakingVivaScripts.userId, owner.userId)),
    db
      .select()
      .from(bcsSpeakingMonthlyBenchmarks)
      .where(eq(bcsSpeakingMonthlyBenchmarks.userId, owner.userId))
      .orderBy(desc(bcsSpeakingMonthlyBenchmarks.benchmarkMonth)),
  ]);

  if (format === "speaking_json") {
    return new NextResponse(
      JSON.stringify({ dailyLogs, errors, scripts, benchmarks }, null, 2),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="53rd-bcs-viva-speaking-backup.json"',
        },
      }
    );
  }

  const lines: string[] = [
    "# 53rd BCS Viva Identity, 15-STAR Cues & Spaced Officer Upgrades",
    "",
    "## 1. Viva Identity & 15-Story STAR Bullet Matrix",
    "",
  ];

  const filledScripts = scripts.filter(
    (s) => s.cueSituation || s.cueTask || s.cueActions || s.cueResult
  );
  if (filledScripts.length === 0) {
    lines.push("_No Viva Identity or STAR bullet cards filled yet._", "");
  } else {
    for (const s of filledScripts) {
      lines.push(`### ${s.title} (Rehearsed ${s.rehearsedCount}x)`);
      if (s.cueSituation) lines.push(`- **Cue 1 (S):** ${s.cueSituation}`);
      if (s.cueTask) lines.push(`- **Cue 2 (T):** ${s.cueTask}`);
      if (s.cueActions) lines.push(`- **Cue 3 (A):** ${s.cueActions}`);
      if (s.cueResult) lines.push(`- **Cue 4 (R):** ${s.cueResult}`);
      lines.push("");
    }
  }

  lines.push("## 2. Spaced Spoken Error -> Grade-9 Officer Upgrades", "");
  if (errors.length === 0) {
    lines.push("_No spoken errors logged yet._", "");
  } else {
    for (const e of errors) {
      const cat =
        ERROR_CATEGORY_LABELS[e.errorCategory as SpeakingErrorCategory]
          ?.labelEn ?? e.errorCategory;
      lines.push(
        `- **[${cat}${e.isMastered ? " · Mastered" : ""}]** ~~${
          e.originalSlip
        }~~ → **${e.officerUpgrade}**${
          e.whyReason ? ` *(${e.whyReason})*` : ""
        }`
      );
    }
    lines.push("");
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="53rd-bcs-viva-star-and-errors.md"',
    },
  });
}
