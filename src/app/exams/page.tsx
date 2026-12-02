import { requireOwner } from "@/lib/auth/owner";
import { PhasePlaceholder } from "@/components/ui/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  await requireOwner();

  return (
    <PhasePlaceholder
      phaseLabel="PHASE 4 • UPCOMING"
      title="Dynamic Exam Target Mapping & Gantt"
      subtitle="Map shared syllabus topics to Petrobangla Exam, DU Exam, and more with real-time SQL/Drizzle completion percentages and interactive timelines."
      upcomingItems={[
        "Many-to-many exam_topics mapping with automatic leaf deduplication",
        "Toggle between Equal Topic Weight (50%/100%) and Custom Marks Weight",
        "Exam countdowns, Readiness Radar (Coverage + FSRS Retention + Confidence) & Mock Test log",
        "Interactive SVAR React Gantt timeline with deadline & overdue alerts",
      ]}
      dbTablesReady={["exams", "exam_topics", "exam_mock_scores"]}
    />
  );
}
