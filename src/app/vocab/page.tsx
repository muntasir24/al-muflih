import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadVocabWorkspace } from "@/lib/vocab/server";
import { VocabWorkspace } from "@/components/vocab/VocabWorkspace";

export const dynamic = "force-dynamic";

export default async function VocabPage() {
  const { owner, settings } = await getOwnerWithSettings();
  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const initialData = await loadVocabWorkspace(owner.userId, todayLogical);
  return <VocabWorkspace initialData={initialData} />;
}
