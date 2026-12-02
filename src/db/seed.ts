import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { db } from "./index";
import { userSettings } from "./schema";
import { seedStarterWorkspaceForUser } from "./seed-core";

async function main() {
  const existingUsers = await db.select().from(userSettings).limit(1);

  if (existingUsers.length === 0) {
    console.log(
      "No user found yet. Run `npm run dev`, create your account at /auth/sign-up, visit /dashboard once, and click the 1-Click Starter Data button (or re-run `npm run db:seed`)."
    );
    process.exit(0);
  }

  const result = await seedStarterWorkspaceForUser(existingUsers[0].userId);
  console.log(result.message);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
