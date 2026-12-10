import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { eq } from "drizzle-orm";
import { db } from "./index";
import { user, userSettings } from "./schema";
import { rebuildNonDeptSyllabusForUser } from "../lib/syllabus/seed-bcs-non-dept";

async function resolveOwnerUserId(): Promise<string | null> {
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (ownerEmail) {
    const [matched] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, ownerEmail))
      .limit(1);
    if (matched) return matched.id;
  }

  const [firstSettings] = await db
    .select({ userId: userSettings.userId })
    .from(userSettings)
    .limit(1);
  if (firstSettings) return firstSettings.userId;

  const [firstUser] = await db.select({ id: user.id }).from(user).limit(1);
  return firstUser?.id ?? null;
}

async function main() {
  const userId = await resolveOwnerUserId();
  if (!userId) {
    console.error("No user found in database. Sign up once in the app first.");
    process.exit(1);
  }

  const result = await rebuildNonDeptSyllabusForUser(userId);
  console.log(
    `Unified Non-Dept Syllabus rebuilt cleanly! Removed old: ${result.removed}, Inserted fresh: ${result.inserted}, Preserved HTML: ${result.preservedFiles}, Preserved YT: ${result.preservedYoutube}`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to rebuild Non-Dept syllabus:", err);
  process.exit(1);
});
