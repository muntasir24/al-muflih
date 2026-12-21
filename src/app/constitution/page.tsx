import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadConstitutionWorkspace } from "@/lib/constitution/server";
import { ConstitutionWorkspace } from "@/components/constitution/ConstitutionWorkspace";

export const dynamic = "force-dynamic";

export default async function ConstitutionPage() {
  const { owner, settings } = await getOwnerWithSettings();
  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const initialData = await loadConstitutionWorkspace(
    owner.userId,
    todayLogical
  );
  return <ConstitutionWorkspace initialData={initialData} />;
}
