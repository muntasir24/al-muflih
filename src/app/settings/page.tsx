import Link from "next/link";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { requireOwner } from "@/lib/auth/owner";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const owner = await requireOwner();

  const rows = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const settings = rows[0];

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#52525B] hover:text-[#111111] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        BACK TO DASHBOARD
      </Link>

      <div className="card-featured overflow-hidden">
        <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase border-b border-[#111111] flex items-center justify-between">
          <span>★ WORKSPACE PREFERENCES</span>
          <span>{owner.email}</span>
        </div>

        <div className="p-6 sm:p-8">
          <div className="pb-4 mb-6 border-b border-[#E4E4DF]">
            <h1 className="text-2xl font-extrabold text-[#111111]">
              Ibadah &amp; Prayer Settings
            </h1>
            <p className="text-xs text-[#52525B] mt-1">
              Changes save directly to your <code className="font-mono">user_settings</code> table in Neon PostgreSQL 18.
            </p>
          </div>

          <SettingsForm
            initial={{
              displayName: settings?.displayName ?? owner.name,
              city: settings?.city ?? "Dhaka",
              country: settings?.country ?? "Bangladesh",
              timezone: settings?.timezone ?? "Asia/Dhaka",
              madhab: settings?.madhab ?? "hanafi",
              calculationMethod: settings?.calculationMethod ?? 1,
              dayCutoffHour: settings?.dayCutoffHour ?? 4,
              istighfarTarget: settings?.istighfarTarget ?? 100,
              duroodTarget: settings?.duroodTarget ?? 100,
              ramadanMode: settings?.ramadanMode ?? false,
            }}
          />
        </div>
      </div>
    </main>
  );
}
