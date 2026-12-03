import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function SyllabusLoading() {
  return (
    <PageLoadingState
      badge="SYLLABUS & STUDY • SYNCING"
      title="Opening Syllabus Workspace..."
      subtitle="Loading 6 root subjects, target chunks, HTML notes, and study rating graph."
    />
  );
}
