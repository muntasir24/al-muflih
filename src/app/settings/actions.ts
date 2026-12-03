"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/owner";
import { db } from "@/db";
import { userSettings } from "@/db/schema";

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
  trustsCovenants: z.string().trim().min(3).max(200),
  guardPrayers: z.string().trim().min(3).max(200),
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
      trustsCovenants: formData.get("q_trustsCovenants"),
      guardPrayers: formData.get("q_guardPrayers"),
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
