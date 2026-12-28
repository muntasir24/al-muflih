import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsMathDailyLogs,
  bcsMathErrorItems,
  bcsMathMockLogs,
  bcsMathWeekProgress,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  KCST_CODE_SPECS,
  MATH_SYLLABUS_CLUSTERS,
  type MathErrorCode,
  type MathSyllabusClusterKey,
} from "@/lib/bcs/math-types";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") ?? "math_md";

  const [dailyLogs, vaultItems, weekProgress, mocks] = await Promise.all([
    db
      .select()
      .from(bcsMathDailyLogs)
      .where(eq(bcsMathDailyLogs.userId, owner.userId))
      .orderBy(desc(bcsMathDailyLogs.logDate)),
    db
      .select()
      .from(bcsMathErrorItems)
      .where(eq(bcsMathErrorItems.userId, owner.userId))
      .orderBy(desc(bcsMathErrorItems.isRedStarred), desc(bcsMathErrorItems.createdAt)),
    db
      .select()
      .from(bcsMathWeekProgress)
      .where(eq(bcsMathWeekProgress.userId, owner.userId)),
    db
      .select()
      .from(bcsMathMockLogs)
      .where(eq(bcsMathMockLogs.userId, owner.userId))
      .orderBy(desc(bcsMathMockLogs.mockDate)),
  ]);

  if (format === "math_json") {
    return new NextResponse(
      JSON.stringify({ dailyLogs, vaultItems, weekProgress, mocks }, null, 2),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="53rd-bcs-math-ma-backup.json"',
        },
      }
    );
  }

  const lines: string[] = [
    "# 53rd BCS Mathematical Reasoning & Mental Ability — Formula & K/C/S/T Vault",
    "",
    "## 1. 1-Page Blank-Sheet Formula & Trap Cards",
    "",
  ];

  const formulas = vaultItems.filter((i) => i.itemKind === "formula_sheet");
  if (formulas.length === 0) {
    lines.push("_No digital formula-sheet prompts logged yet._", "");
  } else {
    for (const f of formulas) {
      const cl =
        MATH_SYLLABUS_CLUSTERS[f.syllabusCluster as MathSyllabusClusterKey]
          ?.labelEn ?? f.syllabusCluster;
      lines.push(
        `### [${cl}] ${f.problemCue}`,
        `- **Key Formulas & Traps:** ${f.correctStrategy}`,
        f.shortcutBreakNote
          ? `- **Where Shortcut Breaks:** ${f.shortcutBreakNote}`
          : "",
        ""
      );
    }
  }

  lines.push("## 2. 4-Code (K / C / S / T) Spaced Error Log", "");
  const errors = vaultItems.filter((i) => i.itemKind !== "formula_sheet");
  if (errors.length === 0) {
    lines.push("_No K/C/S/T math errors logged yet._", "");
  } else {
    for (const e of errors) {
      const codeSpec =
        KCST_CODE_SPECS[(e.errorCode as MathErrorCode) || "C"] ??
        KCST_CODE_SPECS.C;
      const cl =
        MATH_SYLLABUS_CLUSTERS[e.syllabusCluster as MathSyllabusClusterKey]
          ?.shortCode ?? e.syllabusCluster;
      lines.push(
        `- **${e.isRedStarred ? "★ " : ""}[${codeSpec.code} · ${cl}${
          e.sourceRef ? ` · ${e.sourceRef}` : ""
        }${e.isMastered ? " · Mastered" : ` · Clean ${e.cleanSolveCount}/3`}]** ${
          e.problemCue
        }`,
        `  - *Why First Approach Failed:* ${e.selfExplanation}`,
        `  - *Clean Strategy:* ${e.correctStrategy}`,
        e.shortcutBreakNote
          ? `  - *Shortcut Warning:* ${e.shortcutBreakNote}`
          : ""
      );
    }
    lines.push("");
  }

  lines.push("## 3. Mock & Phase Exit Gate History", "");
  if (mocks.length === 0) {
    lines.push("_No timed mocks logged yet._", "");
  } else {
    for (const m of mocks) {
      const preliPart =
        m.preliNetScore35 !== null ? `Preli Net: ${m.preliNetScore35}/35` : "";
      const wrPart =
        m.writtenMathScore50 !== null || m.writtenMaNet50 !== null
          ? `Written Math: ${m.writtenMathScore50 ?? "—"}/50 · Written MA: ${
              m.writtenMaNet50 ?? "—"
            }/50`
          : "";
      lines.push(
        `- **${m.mockDate} — ${m.title}** (${[preliPart, wrPart]
          .filter(Boolean)
          .join(" | ")})`
      );
    }
  }

  return new NextResponse(lines.filter((l) => l !== undefined).join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="53rd-bcs-math-kcst-and-formulas.md"',
    },
  });
}
