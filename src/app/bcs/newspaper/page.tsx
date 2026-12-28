import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsNewspaperWorkspaceData } from "@/lib/bcs/newspaper-server";
import {
  NewspaperWorkspace,
  type NewspaperTabKey,
} from "@/components/bcs/newspaper/NewspaperWorkspace";

export const dynamic = "force-dynamic";

export default async function BcsNewspaperPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, settings } = await getOwnerWithSettings();
  const sp = await searchParams;
  const initialTab: NewspaperTabKey =
    sp.tab === "scorecard" || sp.tab === "rulebook" ? sp.tab : "cockpit";

  const initialData = await loadBcsNewspaperWorkspaceData(
    owner.userId,
    settings.timezone,
    settings.dayCutoffHour
  );

  return (
    <NewspaperWorkspace initialData={initialData} initialTab={initialTab} />
  );
}
