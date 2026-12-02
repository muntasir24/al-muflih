import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getAuth } from "./server";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getEnvStatus } from "@/lib/env";

export interface AuthenticatedOwner {
  userId: string;
  email: string;
  name: string;
}

export async function getOptionalSessionUser(): Promise<AuthenticatedOwner | null> {
  const env = getEnvStatus();
  if (!env.databaseUrl || !env.betterAuthSecret) {
    return null;
  }

  try {
    const session = await getAuth().api.getSession({
      headers: await headers(),
    });
    const user = session?.user;
    if (!user?.id || !user?.email) return null;

    return {
      userId: user.id,
      email: user.email,
      name: user.name?.trim() || user.email.split("@")[0] || "Al-Muflih",
    };
  } catch {
    return null;
  }
}

export async function requireOwner(): Promise<AuthenticatedOwner> {
  const user = await getOptionalSessionUser();

  if (!user) {
    redirect("/auth/sign-in");
  }

  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const userEmail = user.email.trim().toLowerCase();

  if (
    ownerEmail &&
    ownerEmail !== "your-email@gmail.com" &&
    !ownerEmail.includes("paste_your") &&
    userEmail !== ownerEmail
  ) {
    redirect("/unauthorized");
  }

  // Auto-create user_settings on first login
  const existing = await db
    .select({ userId: userSettings.userId })
    .from(userSettings)
    .where(eq(userSettings.userId, user.userId))
    .limit(1);

  if (existing.length === 0) {
    await db
      .insert(userSettings)
      .values({
        userId: user.userId,
        displayName: user.name,
      })
      .onConflictDoNothing();
  }

  return user;
}
