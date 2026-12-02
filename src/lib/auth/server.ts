import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

function buildAuthInstance() {
  const secret =
    process.env.BETTER_AUTH_SECRET &&
    process.env.BETTER_AUTH_SECRET.trim().length >= 32 &&
    !process.env.BETTER_AUTH_SECRET.includes("PASTE_YOUR")
      ? process.env.BETTER_AUTH_SECRET.trim()
      : "dev-placeholder-secret-please-replace-in-env-local-32chars";

  const baseURL =
    process.env.BETTER_AUTH_URL?.trim() ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

  const trustedOrigins = Array.from(
    new Set(
      [
        "http://localhost:3000",
        baseURL,
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
        process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : "",
      ].filter(Boolean)
    )
  );

  return betterAuth({
    appName: "Al-Muflih",
    baseURL,
    secret,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema,
    }),
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh DB session at most once per day
      cookieCache: {
        enabled: true,
        maxAge: 60 * 15, // 15-minute signed compact cookie cache: avoids Neon DB hit on route transitions
        strategy: "compact",
      },
    },
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
    },
    trustedOrigins,
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof buildAuthInstance>;
let cachedAuth: AuthInstance | null = null;

export function getAuth(): AuthInstance {
  if (!cachedAuth) {
    cachedAuth = buildAuthInstance();
  }
  return cachedAuth;
}
