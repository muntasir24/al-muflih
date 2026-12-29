import { NextRequest, NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsMapAttempts,
  bcsMapCards,
  bcsMapDailyLogs,
  bcsMapUserProgress,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import {
  BASE_MAPS_7,
  MODULAR_OVERLAYS_6,
} from "@/lib/bcs/maps-catalog";
import { CEPEDA_LEITNER_SLOTS } from "@/lib/bcs/maps-types";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") ?? "maps_md";

  const [progressRows, cards, dailyLogs, attempts] = await Promise.all([
    db
      .select()
      .from(bcsMapUserProgress)
      .where(eq(bcsMapUserProgress.userId, owner.userId))
      .limit(1),
    db
      .select()
      .from(bcsMapCards)
      .where(eq(bcsMapCards.userId, owner.userId))
      .orderBy(asc(bcsMapCards.templateKind), asc(bcsMapCards.templateCode)),
    db
      .select()
      .from(bcsMapDailyLogs)
      .where(eq(bcsMapDailyLogs.userId, owner.userId))
      .orderBy(desc(bcsMapDailyLogs.logDate)),
    db
      .select()
      .from(bcsMapAttempts)
      .where(eq(bcsMapAttempts.userId, owner.userId))
      .orderBy(desc(bcsMapAttempts.createdAt))
      .limit(200),
  ]);

  if (format === "maps_json") {
    return new NextResponse(
      JSON.stringify(
        {
          userProgress: progressRows[0] ?? null,
          cards,
          dailyLogs,
          attempts,
        },
        null,
        2
      ),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="53rd-bcs-rapid-maps-backup.json"',
        },
      }
    );
  }

  const lines: string[] = [
    "# 53rd BCS Rapid Freehand Map Mastery — Cepeda Slots, Speed Log & Drift Fixes",
    "",
    "## 1. 7 Reference Maps & 6 Modular Overlays (Cepeda 5-Slot Leitner Status)",
    "",
  ];

  for (const c of cards) {
    const baseSpec = BASE_MAPS_7.find((m) => m.code === c.templateCode);
    const ovSpec = MODULAR_OVERLAYS_6.find((o) => o.code === c.templateCode);
    if (!baseSpec && !ovSpec) continue;
    const title = baseSpec?.nameEn ?? ovSpec?.nameEn ?? c.templateCode;
    const lag = CEPEDA_LEITNER_SLOTS[Math.max(0, Math.min(4, c.leitnerSlot - 1))];
    lines.push(
      `- **${c.templateCode} — ${title}** [${
        c.unlocked ? `Slot ${c.leitnerSlot}/5 (+${lag}d)` : "Locked"
      } · Due: ${c.nextDueLogDate} · Draws: ${c.passedDraws}/${c.totalDraws} · Best: ${
        c.bestTimeSecs !== null ? `${c.bestTimeSecs}s` : "—"
      }${c.overlayReady ? " · OHP Master Ready ✓" : ""}]`
    );
    if (c.lastDriftNote) {
      lines.push(`  - *Latest Drift / Fix Note:* ${c.lastDriftNote}`);
    }
  }

  lines.push("", "## 2. Recent Timed Draws & Gemini Neon Pro Audits", "");
  if (attempts.length === 0) {
    lines.push("_No timed map draws recorded yet._", "");
  } else {
    for (const a of attempts.slice(0, 60)) {
      const scorePart =
        a.totalScore12 !== null ? ` · Neon Score: ${a.totalScore12}/12` : "";
      lines.push(
        `- **${a.logDate} · ${a.templateCode}${
          a.overlayCode ? `+${a.overlayCode}` : ""
        }** (${a.durationSecs}s / ${a.targetCeilingSecs}s target · ${
          a.passedSpeed ? "Speed ✓" : "Over Ceiling"
        } · ${a.passedAccuracy ? "Accuracy ✓" : "Drift"}${scorePart})`
      );
      if (a.oneLineErrorLog) {
        lines.push(`  - *Log:* ${a.oneLineErrorLog}`);
      }
      if (a.tomorrowBendDrill) {
        lines.push(`  - *Tomorrow 2s Bend Drill:* ${a.tomorrowBendDrill}`);
      }
    }
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="53rd-bcs-rapid-maps-log.md"',
    },
  });
}
