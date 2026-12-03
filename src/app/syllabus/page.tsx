import { getOwnerWithSettings } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { loadSyllabusWorkspace } from "@/lib/syllabus/server";
import { SyllabusWorkspace } from "@/components/syllabus/SyllabusWorkspace";

export const dynamic = "force-dynamic";

export default async function SyllabusPage() {
  const { owner, settings } = await getOwnerWithSettings();

  const todayLogical = getLogicalDateString(
    settings.timezone,
    settings.dayCutoffHour
  );

  const initialData = await loadSyllabusWorkspace(owner.userId, todayLogical);

  return <SyllabusWorkspace initialData={initialData} />;
}
