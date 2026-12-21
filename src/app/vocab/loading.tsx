import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";

export default function VocabLoading() {
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-3">
      <AlMuflihSpinner size="lg" />
      <p className="font-mono text-xs text-[#52525B]">
        Loading Scientific BCS Vocabulary Engine...
      </p>
    </main>
  );
}
