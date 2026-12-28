import { PageLoadingState } from "@/components/ui/AlMuflihSpinner";

export default function BcsVocabLoading() {
  return (
    <PageLoadingState
      badge="53RD BCS • FSRS-6 VOCAB"
      title="Loading your 45-minute vocabulary workspace..."
      subtitle="Gathering due FSRS-6 flashcards, Note Khata vault, and BCS sentence routine."
    />
  );
}
