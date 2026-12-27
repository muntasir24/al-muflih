import { getOwnerWithSettings } from "@/lib/auth/owner";
import { loadBcsVocabWorkspaceData } from "@/lib/bcs/vocab-server";
import {
  VocabWorkspace,
  type VocabTabKey,
} from "@/components/bcs/vocab/VocabWorkspace";

export const dynamic = "force-dynamic";

export default async function BcsVocabPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, settings } = await getOwnerWithSettings();
  const sp = await searchParams;
  const initialTab: VocabTabKey =
    sp.tab === "vault" ||
    sp.tab === "stats" ||
    sp.tab === "rulebook"
      ? sp.tab
      : "study";

  const initialData = await loadBcsVocabWorkspaceData(
    owner.userId,
    settings.timezone,
    settings.dayCutoffHour
  );

  return (
    <VocabWorkspace initialData={initialData} initialTab={initialTab} />
  );
}
