import { requireOwner } from "@/lib/auth/owner";
import { PhasePlaceholder } from "@/components/ui/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  await requireOwner();

  return (
    <PhasePlaceholder
      phaseLabel="PHASE 4 • UPCOMING"
      title="Unified 365-Day Heatmap & Analytics"
      subtitle="Crisp light-mode emerald contribution heatmap with 4 filter tabs, Recharts insights, Salah-Anchored Time Blocking, Zero-Day tagging & Weekly Muhasabah."
      upcomingItems={[
        "GitHub-style heatmap (@uiw/react-heat-map) with [All], [Ibadah], [Study] & [By Subject] tabs",
        "Donut/Pie study breakdown, Exam Readiness Radar & Sleep/Wake vs. Tahajjud correlation",
        "Salah-Anchored Time Blocker scheduling study blocks between daily prayers",
        "Forgiving Streaks ('Never Miss Twice'), Zero-Day distraction tags & Weekly Muhasabah journal",
      ]}
      dbTablesReady={[
        "daily_activity_scores",
        "salah_time_blocks",
        "weekly_muhasabah",
      ]}
    />
  );
}
