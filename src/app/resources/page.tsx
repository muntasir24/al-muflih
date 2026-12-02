import { requireOwner } from "@/lib/auth/owner";
import { PhasePlaceholder } from "@/components/ui/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  await requireOwner();

  return (
    <PhasePlaceholder
      phaseLabel="PHASE 5 • PLACEHOLDER READY"
      title="Resources Vault"
      subtitle="Clean schema and route are wired and waiting for your exact Resources specification in Phase 5."
      upcomingItems={[
        "Ready to customize based on your exact requirements (PDFs, links, notes, tags, etc.)",
        "Already linked cleanly to syllabus_nodes via optional node_id foreign key",
        "Includes Ctrl+K quick-capture palette & Telegram webhook integration in Phase 5",
      ]}
      dbTablesReady={["resources"]}
    />
  );
}
