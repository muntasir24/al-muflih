import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsMapWorkspaceData } from "@/lib/bcs/maps-server";
import {
  MapWorkspace,
  type MapTabKey,
} from "@/components/bcs/maps/MapWorkspace";

export const dynamic = "force-dynamic";

export default async function BcsMapsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, settings } = await getOwnerWithSettings();
  const sp = await searchParams;
  const initialTab: MapTabKey =
    sp.tab === "atlas" || sp.tab === "exam" || sp.tab === "rulebook"
      ? sp.tab
      : "cockpit";

  const initialData = await loadBcsMapWorkspaceData(
    owner.userId,
    settings.timezone,
    settings.dayCutoffHour
  );

  return <MapWorkspace initialData={initialData} initialTab={initialTab} />;
}
