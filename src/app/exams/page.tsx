import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadExamsWorkspace } from "@/lib/exams/server";
import { ExamsWorkspace } from "@/components/exams/ExamsWorkspace";

export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  const { owner, settings } = await getOwnerWithSettings();

  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const initialData = await loadExamsWorkspace(owner.userId, todayLogical);

  return <ExamsWorkspace initialData={initialData} />;
}
