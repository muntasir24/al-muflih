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
  istighfarTarget: z.coerce.number().int().min(10).max(10000),
  duroodTarget: z.coerce.number().int().min(10).max(10000),
  ramadanMode: z.boolean(),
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
      istighfarTarget: formData.get("istighfarTarget"),
      duroodTarget: formData.get("duroodTarget"),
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
