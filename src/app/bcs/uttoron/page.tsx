import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsUttoronWorkspaceData } from "@/lib/bcs/uttoron-server";
import {
  UttoronWorkspace,
  type UttoronTabKey,
} from "@/components/bcs/uttoron/UttoronWorkspace";

export const dynamic = "force-dynamic";

export default async function BcsUttoronPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, settings } = await getOwnerWithSettings();
  const sp = await searchParams;
  const initialTab: UttoronTabKey =
    sp.tab === "confusion" ||
    sp.tab === "syllabus" ||
    sp.tab === "routine" ||
    sp.tab === "analytics" ||
    sp.tab === "rulebook"
      ? sp.tab
      : "cockpit";

  const initialData = await loadBcsUttoronWorkspaceData(
    owner.userId,
    settings.timezone,
    settings.dayCutoffHour
  );

  return (
    <UttoronWorkspace initialData={initialData} initialTab={initialTab} />
  );
}
