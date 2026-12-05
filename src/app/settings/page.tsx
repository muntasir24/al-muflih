import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { dailyIbadahLogs } from "@/db/schema";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  createEmptyIbadahLog,
  DEFAULT_MUMINUN_QUESTIONS,
  normalizeDailyItemsCompleted,
  normalizeDailyItemsConfig,
  normalizeMuminunAudit,
  normalizeScoringRules,
  type IbadahLogDTO,
} from "@/lib/ibadah/types";
import { normalizeStudyScoringRules } from "@/lib/syllabus/types";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { owner, settings } = await getOwnerWithSettings();

  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const todayRows = await db
    .select()
    .from(dailyIbadahLogs)
    .where(
      and(
        eq(dailyIbadahLogs.userId, owner.userId),
        eq(dailyIbadahLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  const row = todayRows[0];
  const todayLog: IbadahLogDTO = row
    ? {
        logDate: row.logDate,
        hijriDate: row.hijriDate ?? null,
        dayMode: row.dayMode,
        fajr: row.fajr,
        dhuhr: row.dhuhr,
        asr: row.asr,
        maghrib: row.maghrib,
        isha: row.isha,
        tahajjudDone: row.tahajjudDone,
        surahMulk: row.surahMulk,
        surahMuminun: row.surahMuminun,
        baqarahLast2: row.baqarahLast2,
        dailyItemsCompleted: normalizeDailyItemsCompleted(
          row.dailyItemsCompleted,
          {
            surahMulk: row.surahMulk,
            surahMuminun: row.surahMuminun,
            baqarahLast2: row.baqarahLast2,
          }
        ),
        muminunAudit: normalizeMuminunAudit(row.muminunAudit),
        fastingType: row.fastingType,
        jumuahChecklist: row.jumuahChecklist ?? null,
        bedtime: row.bedtime ?? null,
        wakeupTime: row.wakeupTime ?? null,
        zeroDayTag: row.zeroDayTag ?? null,
      }
    : createEmptyIbadahLog(todayLogical);

  const customQ = settings.muminunQuestions ?? {};
  const scoringRules = normalizeScoringRules(settings.ibadahScoringRules);
  const dailyItemsConfig = normalizeDailyItemsConfig(settings.dailyItemsConfig);
  const studyScoringRules = normalizeStudyScoringRules(settings.studyScoringRules);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/ibadah"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#52525B] hover:text-[#111111]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          BACK TO DAILY IBADAH
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <a href="#locked-answers" className="underline hover:text-[#16A34A]">
            Locked Answers
          </a>
          <span>·</span>
          <a href="#daily-items" className="underline hover:text-[#16A34A]">
            Surahs &amp; Duas
          </a>
          <span>·</span>
          <a href="#scoring-rules" className="underline hover:text-[#16A34A]">
            Ibadah Points
          </a>
          <span>·</span>
          <a href="#study-scoring-rules" className="underline hover:text-[#16A34A]">
            Study Points
          </a>
          <span>·</span>
          <a href="#muminun-questions" className="underline hover:text-[#16A34A]">
            Questions
          </a>
        </div>
      </div>

      <SettingsForm
        email={owner.email}
        todayLogical={todayLogical}
        initial={{
          displayName: settings.displayName ?? owner.name,
          city: settings.city ?? "Dhaka",
          country: settings.country ?? "Bangladesh",
          timezone: settings.timezone ?? "Asia/Dhaka",
          madhab: settings.madhab ?? "hanafi",
          calculationMethod: settings.calculationMethod ?? 1,
          dayCutoffHour: settings.dayCutoffHour ?? 4,
          ramadanMode: settings.ramadanMode ?? false,
          lastSadaqahDate: settings.lastSadaqahDate ?? "",
        }}
        initialQuestions={{
          khushuSalah:
            customQ.khushuSalah ?? DEFAULT_MUMINUN_QUESTIONS.khushuSalah,
          avoidIdleTalk:
            customQ.avoidIdleTalk ?? DEFAULT_MUMINUN_QUESTIONS.avoidIdleTalk,
          monthlySadaqah:
            customQ.monthlySadaqah ?? DEFAULT_MUMINUN_QUESTIONS.monthlySadaqah,
          guardChastity:
            customQ.guardChastity ?? DEFAULT_MUMINUN_QUESTIONS.guardChastity,
          avoidTransgression:
            customQ.avoidTransgression ??
            DEFAULT_MUMINUN_QUESTIONS.avoidTransgression,
          trustsCovenants:
            customQ.trustsCovenants ??
            DEFAULT_MUMINUN_QUESTIONS.trustsCovenants,
          guardPrayers:
            customQ.guardPrayers ?? DEFAULT_MUMINUN_QUESTIONS.guardPrayers,
          fearfulHearts:
            customQ.fearfulHearts ?? DEFAULT_MUMINUN_QUESTIONS.fearfulHearts,
        }}
        initialScoringRules={scoringRules}
        initialStudyScoringRules={studyScoringRules}
        initialDailyItems={dailyItemsConfig}
        initialTodayLog={todayLog}
      />
    </main>
  );
}
