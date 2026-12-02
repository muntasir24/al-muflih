import { requireOwner } from "@/lib/auth/owner";
import { PhasePlaceholder } from "@/components/ui/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function SyllabusPage() {
  await requireOwner();

  return (
    <PhasePlaceholder
      phaseLabel="PHASE 3 • UPCOMING"
      title="Hierarchical Syllabus Tree, Pomodoro & FSRS"
      subtitle="Unlimited nested subjects (Bangla, English, GK, Departmental DLD), topic-linked Pomodoro logging, ts-fsrs Memory Health bars & compressed Mistake Notebook."
      upcomingItems={[
        "Unlimited nesting via hybrid parent_id + materialized path (e.g., Departmental -> DLD -> Sequential Circuits / Flip-Flops)",
        "Markdown + KaTeX LaTeX formula sheets, deadlines, priority & confidence ratings",
        "Integrated Pomodoro timer writing directly to topic minutes & today's heatmap",
        "ts-fsrs spaced-repetition queue with Memory Health retrievability bars",
        "Mistake Notebook with client-side WebP compression uploading to Neon Object Storage",
      ]}
      dbTablesReady={[
        "syllabus_nodes",
        "pomodoro_sessions",
        "mistake_entries",
        "fsrs_cards",
      ]}
    />
  );
}
