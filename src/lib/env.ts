export interface EnvStatus {
  databaseUrl: boolean;
  betterAuthSecret: boolean;
  ownerEmail: boolean;
  allReady: boolean;
}

export function getEnvStatus(): EnvStatus {
  const dbUrl = process.env.DATABASE_URL?.trim() ?? "";
  const secret = process.env.BETTER_AUTH_SECRET?.trim() ?? "";
  const owner = process.env.OWNER_EMAIL?.trim() ?? "";

  const databaseUrl =
    dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

  const betterAuthSecret =
    secret.length >= 32 && !secret.includes("PASTE_YOUR");

  const ownerEmail =
    owner.includes("@") &&
    owner !== "your-email@gmail.com" &&
    !owner.includes("PASTE_YOUR");

  return {
    databaseUrl,
    betterAuthSecret,
    ownerEmail,
    allReady: databaseUrl && betterAuthSecret && ownerEmail,
  };
}
