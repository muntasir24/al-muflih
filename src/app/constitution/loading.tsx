import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";

export default function ConstitutionLoading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-20 flex flex-col items-center justify-center gap-3">
      <AlMuflihSpinner size="lg" />
      <p className="font-mono text-xs font-bold text-[#52525B]">
        Loading Scientific Constitution Engine &amp; 4-Block Palace...
      </p>
    </main>
  );
}
