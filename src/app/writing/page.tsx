import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadWritingWorkspace } from "@/lib/writing/server";
import { WritingWorkspace } from "@/components/writing/WritingWorkspace";

export const dynamic = "force-dynamic";

export default async function WritingPage() {
  const { owner, settings } = await getOwnerWithSettings();
  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const initialData = await loadWritingWorkspace(owner.userId, todayLogical);
  return <WritingWorkspace initialData={initialData} />;
}
