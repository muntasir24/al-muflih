import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsConstitutionWorkspaceData } from "@/lib/bcs/constitution-server";
import {
  ConstitutionWorkspace,
  type ConstitutionTabKey,
} from "@/components/bcs/constitution/ConstitutionWorkspace";

export const dynamic = "force-dynamic";

export default async function BcsConstitutionPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, settings } = await getOwnerWithSettings();
  const sp = await searchParams;
  const initialTab: ConstitutionTabKey =
    sp.tab === "explorer" ||
    sp.tab === "matrices" ||
    sp.tab === "written" ||
    sp.tab === "rulebook"
      ? sp.tab
      : "cockpit";

  const initialData = await loadBcsConstitutionWorkspaceData(
    owner.userId,
    settings.timezone,
    settings.dayCutoffHour
  );

  return (
    <ConstitutionWorkspace initialData={initialData} initialTab={initialTab} />
  );
}
