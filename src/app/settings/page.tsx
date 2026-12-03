import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getOwnerWithSettings } from "@/lib/auth/owner";
import { DEFAULT_MUMINUN_QUESTIONS } from "@/lib/ibadah/types";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { owner, settings } = await getOwnerWithSettings();

  const customQ = settings.muminunQuestions ?? {};

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#52525B] hover:text-[#111111]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        BACK TO DASHBOARD
      </Link>

      <SettingsForm
        email={owner.email}
        initial={{
          displayName: settings.displayName ?? owner.name,
          city: settings.city ?? "Dhaka",
          country: settings.country ?? "Bangladesh",
          timezone: settings.timezone ?? "Asia/Dhaka",
          madhab: settings.madhab ?? "hanafi",
          calculationMethod: settings.calculationMethod ?? 1,
          dayCutoffHour: settings.dayCutoffHour ?? 4,
          ramadanMode: settings.ramadanMode ?? false,
        }}
        initialQuestions={{
          khushuSalah:
            customQ.khushuSalah ?? DEFAULT_MUMINUN_QUESTIONS.khushuSalah,
          avoidIdleTalk:
            customQ.avoidIdleTalk ?? DEFAULT_MUMINUN_QUESTIONS.avoidIdleTalk,
          monthlySadaqah:
            customQ.monthlySadaqah ?? DEFAULT_MUMINUN_QUESTIONS.monthlySadaqah,
          guardChastity:
            customQ.guardChastity ?? DEFAULT_MUMINUN_QUESTIONS.guardChastity,
          trustsCovenants:
            customQ.trustsCovenants ??
            DEFAULT_MUMINUN_QUESTIONS.trustsCovenants,
          guardPrayers:
            customQ.guardPrayers ?? DEFAULT_MUMINUN_QUESTIONS.guardPrayers,
        }}
      />
    </main>
  );
}
