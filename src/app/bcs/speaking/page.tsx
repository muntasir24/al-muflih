import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsSpeakingWorkspaceData } from "@/lib/bcs/speaking-server";
import {
  SpeakingWorkspace,
  type SpeakingTabKey,
} from "@/components/bcs/speaking/SpeakingWorkspace";

export const dynamic = "force-dynamic";

export default async function BcsSpeakingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, settings } = await getOwnerWithSettings();
  const sp = await searchParams;
  const initialTab: SpeakingTabKey =
    sp.tab === "vault" || sp.tab === "benchmark" || sp.tab === "rulebook"
      ? sp.tab
      : "cockpit";

  const initialData = await loadBcsSpeakingWorkspaceData(
    owner.userId,
    settings.timezone,
    settings.dayCutoffHour,
    settings.bcsVivaProfile
  );

  return (
    <SpeakingWorkspace initialData={initialData} initialTab={initialTab} />
  );
}
