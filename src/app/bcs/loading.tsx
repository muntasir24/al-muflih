import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function BcsHubLoading() {
  return (
    <PageLoadingState
      badge="53RD BCS • HUB"
      title="Opening 53rd BCS Study Hub..."
      subtitle="Loading your 10-month roadmap and daily FSRS-6 progress."
    />
  );
}
