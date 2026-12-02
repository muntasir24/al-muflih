import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function SettingsLoading() {
  return (
    <PageLoadingState
      badge="PREFERENCES"
      title="Loading your settings..."
      subtitle="Reading Dhaka prayer method, targets, and Ramadan mode."
    />
  );
}
