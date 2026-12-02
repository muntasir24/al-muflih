import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function IbadahLoading() {
  return (
    <PageLoadingState
      badge="DAILY IBADAH • SYNCING"
      title="Opening Daily Ibadah..."
      subtitle="Loading 5 Wakt tracker, prayer times, Tahajjud window, and heatmap."
    />
  );
}
