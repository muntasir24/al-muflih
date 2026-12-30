import { cache } from "react";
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

export type UserSettingsRow = typeof userSettings.$inferSelect;

// Per-warm-instance cache of users whose user_settings row is already confirmed to exist.
// Eliminates redundant SELECT queries in requireOwner() on every route navigation.
const verifiedSettingsUsers = new Set<string>();

// Warm 30s user_settings cache so back-to-back RSC navigations skip redundant queries.
const SETTINGS_CACHE_TTL_MS = 30_000;
const userSettingsCache = new Map<
  string,
  { row: UserSettingsRow; expiresAt: number }
>();

export function invalidateOwnerSettingsCache(userId: string) {
  userSettingsCache.delete(userId);
}

function isOwnerAllowed(email: string): boolean {
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (
    !ownerEmail ||
    ownerEmail === "your-email@gmail.com" ||
    ownerEmail.includes("paste_your")
  ) {
    return true;
  }
  return email.trim().toLowerCase() === ownerEmail;
}

export const getOptionalSessionUser = cache(
  async (): Promise<AuthenticatedOwner | null> => {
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
);

/**
 * Validates session & OWNER_EMAIL for API routes without triggering Next.js redirect().
 * Returns null if unauthenticated or unauthorized.
 */
export async function getApiOwner(): Promise<AuthenticatedOwner | null> {
  const user = await getOptionalSessionUser();
  if (!user || !isOwnerAllowed(user.email)) {
    return null;
  }
  return user;
}

/**
 * Fast owner guard for Server Components and Server Actions.
 * With Better Auth cookieCache enabled, warm navigations execute 0 DB queries here.
 */
export async function requireOwner(): Promise<AuthenticatedOwner> {
  const user = await getOptionalSessionUser();

  if (!user) {
    redirect("/auth/sign-in");
  }

  if (!isOwnerAllowed(user.email)) {
    redirect("/unauthorized");
  }

  if (!verifiedSettingsUsers.has(user.userId)) {
    await db
      .insert(userSettings)
      .values({
        userId: user.userId,
        displayName: user.name,
      })
      .onConflictDoNothing();
    verifiedSettingsUsers.add(user.userId);
  }

  return user;
}

/**
 * Combined owner + user_settings loader (request-memoized).
 * Fetches settings in a single DB round-trip, auto-creating on first login if absent.
 */
export const getOwnerWithSettings = cache(
  async (): Promise<{ owner: AuthenticatedOwner; settings: UserSettingsRow }> => {
    const user = await getOptionalSessionUser();

    if (!user) {
      redirect("/auth/sign-in");
    }

    if (!isOwnerAllowed(user.email)) {
      redirect("/unauthorized");
    }

    const cached = userSettingsCache.get(user.userId);
    const nowMs = Date.now();
    if (cached && cached.expiresAt > nowMs) {
      verifiedSettingsUsers.add(user.userId);
      return { owner: user, settings: cached.row };
    }

    const existing = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, user.userId))
      .limit(1);

    if (existing[0]) {
      verifiedSettingsUsers.add(user.userId);
      userSettingsCache.set(user.userId, {
        row: existing[0],
        expiresAt: nowMs + SETTINGS_CACHE_TTL_MS,
      });
      return { owner: user, settings: existing[0] };
    }

    const inserted = await db
      .insert(userSettings)
      .values({
        userId: user.userId,
        displayName: user.name,
      })
      .onConflictDoNothing()
      .returning();

    if (inserted[0]) {
      verifiedSettingsUsers.add(user.userId);
      userSettingsCache.set(user.userId, {
        row: inserted[0],
        expiresAt: nowMs + SETTINGS_CACHE_TTL_MS,
      });
      return { owner: user, settings: inserted[0] };
    }

    // Fallback if a concurrent request created the row simultaneously
    const retry = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, user.userId))
      .limit(1);

    verifiedSettingsUsers.add(user.userId);
    if (retry[0]) {
      userSettingsCache.set(user.userId, {
        row: retry[0],
        expiresAt: nowMs + SETTINGS_CACHE_TTL_MS,
      });
    }
    return { owner: user, settings: retry[0] };
  }
);
