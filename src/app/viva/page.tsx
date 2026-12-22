import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadVivaWorkspace } from "@/lib/viva/server";
import { VivaWorkspace } from "@/components/viva/VivaWorkspace";

export const dynamic = "force-dynamic";

export default async function VivaPage() {
  const { owner, settings } = await getOwnerWithSettings();
  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const initialData = await loadVivaWorkspace(owner.userId, todayLogical);
  return <VivaWorkspace initialData={initialData} />;
}
