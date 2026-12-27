import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function BcsVocabLoading() {
  return (
    <PageLoadingState
      badge="53RD BCS • FSRS-6 VOCAB"
      title="Loading your 60-minute study workspace..."
      subtitle="Gathering due FSRS-6 flashcards, Note Khata vault, and 4-strand routine."
    />
  );
}
