import { requireOwner } from "@/lib/auth/owner";
import { PhasePlaceholder } from "@/components/ui/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function IbadahPage() {
  await requireOwner();

  return (
    <PhasePlaceholder
      phaseLabel="PHASE 2 • NEXT BUILD"
      title="Daily Ibadah & Spiritual Routine"
      subtitle="Live AlAdhan Dhaka prayer times, 5 Wakt quick-logger, Last-Third Tahajjud countdown, Daily Surahs, Adhkar counters, Quran with Bangla/English meaning & Dua Vault."
      upcomingItems={[
        "5 Wakt Namaz quick states (Masjid, On Time, Qada, Missed) + Sunnah Rawatib/Witr/Duha & Qada counter",
        "Auto Last-Third of the Night Tahajjud countdown + live Focus Window until next Salah",
        "Daily Surahs (Al-Mulk, Al-Mu'minun, Last 2 Ayahs of Al-Baqarah) + debounced Istighfar & Durood counters",
        "In-app Quran.com reader (Arabic + Bangla Taisirul Quran + English Saheeh Intl) & 1-line daily reflection",
        "Hijri auto-prompts (Jumu'ah checklist, Ayyam al-Beed, Mon/Thu fasting, Ramadan Mode) + 1-tap Low-Energy Mode",
      ]}
      dbTablesReady={[
        "user_settings",
        "daily_ibadah_logs",
        "quran_logs",
        "dua_vault",
        "daily_activity_scores",
      ]}
    />
  );
}
