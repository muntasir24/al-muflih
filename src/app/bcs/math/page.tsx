import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsMathWorkspaceData } from "@/lib/bcs/math-server";
import {
  MathWorkspace,
  type MathTabKey,
} from "@/components/bcs/math/MathWorkspace";

export const dynamic = "force-dynamic";

export default async function BcsMathPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, settings } = await getOwnerWithSettings();
  const sp = await searchParams;
  const initialTab: MathTabKey =
    sp.tab === "vault" || sp.tab === "mocks" || sp.tab === "rulebook"
      ? sp.tab
      : "cockpit";

  const initialData = await loadBcsMathWorkspaceData(
    owner.userId,
    settings.timezone,
    settings.dayCutoffHour
  );

  return <MathWorkspace initialData={initialData} initialTab={initialTab} />;
}
