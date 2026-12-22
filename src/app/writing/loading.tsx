import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";

export default function WritingLoading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-20 flex flex-col items-center justify-center gap-3">
      <AlMuflihSpinner size="lg" />
      <p className="font-mono text-xs font-bold text-[#52525B]">
        Loading BCS Translation, Freehand &amp; Focus Writing Engine...
      </p>
    </main>
  );
}
