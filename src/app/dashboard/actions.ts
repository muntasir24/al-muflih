"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/owner";
import { seedStarterWorkspaceForUser } from "@/db/seed-core";

export interface SeedActionState {
  status: "idle" | "done" | "error";
  message: string;
}

export async function loadStarterDataAction(): Promise<SeedActionState> {
  try {
    const owner = await requireOwner();
    const res = await seedStarterWorkspaceForUser(owner.userId);
    revalidatePath("/dashboard");
    return {
      status: "done",
      message: res.message,
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not seed starter data.",
    };
  }
}
