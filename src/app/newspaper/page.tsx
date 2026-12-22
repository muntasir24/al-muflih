import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadNewspaperWorkspace } from "@/lib/newspaper/server";
import { NewspaperWorkspace } from "@/components/newspaper/NewspaperWorkspace";

export const dynamic = "force-dynamic";

export default async function NewspaperPage() {
  const { owner, settings } = await getOwnerWithSettings();
  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const initialData = await loadNewspaperWorkspace(owner.userId, todayLogical);
  return <NewspaperWorkspace initialData={initialData} />;
}
