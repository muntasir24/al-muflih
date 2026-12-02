import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function RootLoading() {
  return (
    <PageLoadingState
      badge="AL-MUFLIH"
      title="Loading page..."
      subtitle="Almost ready."
    />
  );
}
