import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function DashboardLoading() {
  return (
    <PageLoadingState
      badge="DASHBOARD • OVERVIEW"
      title="Loading your overview..."
      subtitle="Syncing today's Ibadah status, syllabus counts, and exams."
    />
  );
}
