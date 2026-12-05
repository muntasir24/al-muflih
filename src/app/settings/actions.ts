"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/owner";
import { db } from "@/db";
import {
  dailyActivityScores,
  dailyIbadahLogs,
  userSettings,
} from "@/db/schema";
import {
  computeIbadahScore,
  getSadaqahWindowInfo,
  PRAYER_KEYS,
} from "@/lib/ibadah/scoring";
import {
  DEFAULT_IBADAH_SCORING_RULES,
  normalizeDailyItemsCompleted,
  normalizeDailyItemsConfig,
  normalizeMuminunAudit,
  normalizeScoringRules,
  type AuditAnswer,
  type IbadahLogDTO,
  type IbadahRuleKey,
  type IbadahScoringRules,
  type PrayerStatus,
} from "@/lib/ibadah/types";
import {
  normalizeStudyScoringRules,
  type StudyScoringRules,
} from "@/lib/syllabus/types";


const settingsSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  city: z.string().trim().min(1).max(60),
  country: z.string().trim().min(1).max(60),
  timezone: z.string().trim().min(1).max(60),
  madhab: z.enum(["hanafi", "shafi"]),
  calculationMethod: z.coerce.number().int().min(0).max(23),
  dayCutoffHour: z.coerce.number().int().min(0).max(6),
  ramadanMode: z.boolean(),
});

const questionsSchema = z.object({
  khushuSalah: z.string().trim().min(3).max(200),
  avoidIdleTalk: z.string().trim().min(3).max(200),
  monthlySadaqah: z.string().trim().min(3).max(200),
  guardChastity: z.string().trim().min(3).max(200),
  avoidTransgression: z.string().trim().min(3).max(200),
  trustsCovenants: z.string().trim().min(3).max(200),
  guardPrayers: z.string().trim().min(3).max(200),
  fearfulHearts: z.string().trim().min(3).max(200),
});

export interface SettingsActionState {
  status: "idle" | "saved" | "error";
  message: string;
}

export async function updateUserSettingsAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  try {
    const owner = await requireOwner();

    const parsed = settingsSchema.safeParse({
      displayName: formData.get("displayName"),
      city: formData.get("city"),
      country: formData.get("country"),
      timezone: formData.get("timezone"),
      madhab: formData.get("madhab"),
      calculationMethod: formData.get("calculationMethod"),
      dayCutoffHour: formData.get("dayCutoffHour"),
      ramadanMode: formData.get("ramadanMode") === "on",
    });

    if (!parsed.success) {
      return {
        status: "error",
        message: "Please check your inputs and try again.",
      };
    }

    await db
      .update(userSettings)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.userId, owner.userId));

    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/ibadah");

    return {
      status: "saved",
      message: "Saved cleanly to Neon PostgreSQL 18!",
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Failed to save settings.",
    };
  }
}

export async function updateMuminunQuestionsAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  try {
    const owner = await requireOwner();

    const parsed = questionsSchema.safeParse({
      khushuSalah: formData.get("q_khushuSalah"),
      avoidIdleTalk: formData.get("q_avoidIdleTalk"),
      monthlySadaqah: formData.get("q_monthlySadaqah"),
      guardChastity: formData.get("q_guardChastity"),
      avoidTransgression: formData.get("q_avoidTransgression"),
      trustsCovenants: formData.get("q_trustsCovenants"),
      guardPrayers: formData.get("q_guardPrayers"),
      fearfulHearts: formData.get("q_fearfulHearts"),
    });

    if (!parsed.success) {
      return {
        status: "error",
        message: "Each question must be between 3 and 200 characters.",
      };
    }

    await db
      .update(userSettings)
      .set({
        muminunQuestions: parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.userId, owner.userId));

    revalidatePath("/settings");
    revalidatePath("/ibadah");

    return {
      status: "saved",
      message: "Custom Surah Al-Mu'minun questions saved to Neon PostgreSQL 18!",
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Failed to save questions.",
    };
  }
}

export async function updateScoringRulesAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  try {
    const owner = await requireOwner();
    const rules = { ...DEFAULT_IBADAH_SCORING_RULES } as IbadahScoringRules;

    for (const key of Object.keys(
      DEFAULT_IBADAH_SCORING_RULES
    ) as IbadahRuleKey[]) {
      const doneRaw = Number(formData.get(`rule_done_${key}`));
      const missRaw = Number(formData.get(`rule_miss_${key}`));
      const optional = formData.get(`rule_opt_${key}`) === "on";
      rules[key] = {
        donePoints: Number.isFinite(doneRaw)
          ? Math.max(0, Math.min(200, Math.round(doneRaw)))
          : DEFAULT_IBADAH_SCORING_RULES[key].donePoints,
        missPenalty: Number.isFinite(missRaw)
          ? Math.max(0, Math.min(200, Math.round(missRaw)))
          : DEFAULT_IBADAH_SCORING_RULES[key].missPenalty,
        optional,
      };
    }

    await db
      .update(userSettings)
      .set({
        ibadahScoringRules: rules,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.userId, owner.userId));

    revalidatePath("/settings");
    revalidatePath("/ibadah");
    revalidatePath("/dashboard");

    return {
      status: "saved",
      message: "Custom Ibadah points & optional rules saved to Neon Postgres 18!",
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Failed to save scoring rules.",
    };
  }
}

export async function updateDailyItemsConfigAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  try {
    const owner = await requireOwner();
    const rawJson = String(formData.get("dailyItemsJson") || "[]");
    let parsedRaw: unknown;
    try {
      parsedRaw = JSON.parse(rawJson);
    } catch {
      return { status: "error", message: "Invalid Surah/Dua list payload." };
    }

    const cleaned = normalizeDailyItemsConfig(parsedRaw);

    await db
      .update(userSettings)
      .set({
        dailyItemsConfig: cleaned,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.userId, owner.userId));

    revalidatePath("/settings");
    revalidatePath("/ibadah");
    revalidatePath("/dashboard");

    return {
      status: "saved",
      message: `Saved ${cleaned.length} daily Surah/Dua items to Neon PostgreSQL 18!`,
    };
  } catch (err) {
    return {
      status: "error",
      message:
        err instanceof Error ? err.message : "Failed to save Surahs & Duas.",
    };
  }
}

export async function updateLockedAnswersAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  try {
    const owner = await requireOwner();
    const logDate = String(formData.get("logDate") || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(logDate)) {
      return { status: "error", message: "Invalid log date." };
    }

    const parseAns = (val: FormDataEntryValue | null): AuditAnswer => {
      if (val === "yes") return "yes";
      if (val === "no") return "no";
      return null;
    };

    const parsePrayer = (val: FormDataEntryValue | null): PrayerStatus => {
      if (
        val === "on_time" ||
        val === "masjid" ||
        val === "qada" ||
        val === "missed"
      ) {
        return val;
      }
      return "none";
    };

    const muminunAudit = {
      khushuSalah: parseAns(formData.get("ans_khushuSalah")),
      avoidIdleTalk: parseAns(formData.get("ans_avoidIdleTalk")),
      monthlySadaqah: parseAns(formData.get("ans_monthlySadaqah")),
      guardChastity: parseAns(formData.get("ans_guardChastity")),
      avoidTransgression: parseAns(formData.get("ans_avoidTransgression")),
      trustsCovenants: parseAns(formData.get("ans_trustsCovenants")),
      guardPrayers: parseAns(formData.get("ans_guardPrayers")),
      fearfulHearts: parseAns(formData.get("ans_fearfulHearts")),
    };

    const fajr = parsePrayer(formData.get("prayer_fajr"));
    const dhuhr = parsePrayer(formData.get("prayer_dhuhr"));
    const asr = parsePrayer(formData.get("prayer_asr"));
    const maghrib = parsePrayer(formData.get("prayer_maghrib"));
    const isha = parsePrayer(formData.get("prayer_isha"));

    const rawSadaqahDate = String(formData.get("lastSadaqahDate") || "").trim();
    const lastSadaqahDate = /^\d{4}-\d{2}-\d{2}$/.test(rawSadaqahDate)
      ? rawSadaqahDate
      : null;

    const now = new Date();

    const [upsertedRows, settingsRows] = await Promise.all([
      db
        .insert(dailyIbadahLogs)
        .values({
          userId: owner.userId,
          logDate,
          fajr,
          dhuhr,
          asr,
          maghrib,
          isha,
          muminunAudit,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [dailyIbadahLogs.userId, dailyIbadahLogs.logDate],
          set: {
            fajr,
            dhuhr,
            asr,
            maghrib,
            isha,
            muminunAudit,
            updatedAt: now,
          },
        })
        .returning(),
      db
        .update(userSettings)
        .set({
          lastSadaqahDate,
          updatedAt: now,
        })
        .where(eq(userSettings.userId, owner.userId))
        .returning({
          ibadahScoringRules: userSettings.ibadahScoringRules,
          lastSadaqahDate: userSettings.lastSadaqahDate,
          dailyItemsConfig: userSettings.dailyItemsConfig,
        }),
    ]);

    const savedRow = upsertedRows[0];
    const dto: IbadahLogDTO = {
      logDate: savedRow.logDate,
      hijriDate: savedRow.hijriDate ?? null,
      dayMode: savedRow.dayMode,
      fajr: savedRow.fajr,
      dhuhr: savedRow.dhuhr,
      asr: savedRow.asr,
      maghrib: savedRow.maghrib,
      isha: savedRow.isha,
      tahajjudDone: savedRow.tahajjudDone,
      surahMulk: savedRow.surahMulk,
      surahMuminun: savedRow.surahMuminun,
      baqarahLast2: savedRow.baqarahLast2,
      dailyItemsCompleted: normalizeDailyItemsCompleted(
        savedRow.dailyItemsCompleted,
        {
          surahMulk: savedRow.surahMulk,
          surahMuminun: savedRow.surahMuminun,
          baqarahLast2: savedRow.baqarahLast2,
        }
      ),
      muminunAudit: normalizeMuminunAudit(savedRow.muminunAudit),
      fastingType: savedRow.fastingType,
      jumuahChecklist: savedRow.jumuahChecklist ?? null,
      bedtime: savedRow.bedtime ?? null,
      wakeupTime: savedRow.wakeupTime ?? null,
      zeroDayTag: savedRow.zeroDayTag ?? null,
    };

    const rules = normalizeScoringRules(settingsRows[0]?.ibadahScoringRules);
    const dailyItems = normalizeDailyItemsConfig(
      settingsRows[0]?.dailyItemsConfig
    );
    const sActive = getSadaqahWindowInfo(
      settingsRows[0]?.lastSadaqahDate,
      logDate
    ).active;
    const breakdown = computeIbadahScore(dto, sActive, rules, false, dailyItems);

    await db
      .insert(dailyActivityScores)
      .values({
        userId: owner.userId,
        logDate,
        ibadahPoints: breakdown.ibadahPoints,
        studyPoints: 0,
        bonusPoints: breakdown.bonusPoints,
        totalPoints: breakdown.ibadahPoints + breakdown.bonusPoints,
        tierAchieved: breakdown.tierAchieved,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [dailyActivityScores.userId, dailyActivityScores.logDate],
        set: {
          ibadahPoints: breakdown.ibadahPoints,
          bonusPoints: breakdown.bonusPoints,
          totalPoints: sql`${breakdown.ibadahPoints} + ${dailyActivityScores.studyPoints} + ${breakdown.bonusPoints}`,
          tierAchieved: breakdown.tierAchieved,
          updatedAt: now,
        },
      });

    void PRAYER_KEYS;

    revalidatePath("/settings");
    revalidatePath("/ibadah");
    revalidatePath("/dashboard");

    return {
      status: "saved",
      message: `Updated locked answers & Sadaqah status for ${logDate} in Neon Postgres 18!`,
    };
  } catch (err) {
    return {
      status: "error",
      message:
        err instanceof Error ? err.message : "Failed to update locked answers.",
    };
  }
}

export async function updateStudyScoringRulesAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  try {
    const owner = await requireOwner();
    const cleaned: StudyScoringRules = normalizeStudyScoringRules({
      taskDonePoints: Number(formData.get("study_taskDonePoints")),
      taskMissPenalty: Number(formData.get("study_taskMissPenalty")),
      chunkDonePoints: Number(formData.get("study_chunkDonePoints")),
      htmlUploadBonus: Number(formData.get("study_htmlUploadBonus")),
      dailyGoalTasks: Number(formData.get("study_dailyGoalTasks")),
      zeroStudyPenalty: Number(formData.get("study_zeroStudyPenalty")),
      zeroStudyOptional: formData.get("study_zeroStudyOptional") === "on",
    });

    await db
      .update(userSettings)
      .set({
        studyScoringRules: cleaned,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.userId, owner.userId));

    revalidatePath("/settings");
    revalidatePath("/syllabus");
    revalidatePath("/dashboard");

    return {
      status: "saved",
      message: "Study Rating points & rules saved to Neon PostgreSQL 18!",
    };
  } catch (err) {
    return {
      status: "error",
      message:
        err instanceof Error ? err.message : "Failed to save study scoring rules.",
    };
  }
}
