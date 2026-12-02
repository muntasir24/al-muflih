"use client";

import { useActionState } from "react";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { loadStarterDataAction, type SeedActionState } from "./actions";

const initialState: SeedActionState = { status: "idle", message: "" };

export function SeedButton({ alreadySeeded }: { alreadySeeded: boolean }) {
  const [state, action, pending] = useActionState(
    loadStarterDataAction,
    initialState
  );

  if (alreadySeeded && state.status === "idle") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] text-xs font-mono font-bold">
        <CheckCircle2 className="w-3.5 h-3.5" />
        STARTER SYLLABUS &amp; EXAMS READY
      </span>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <form action={action}>
        <button
          type="submit"
          disabled={pending}
          className="btn-primary px-4 py-1.5 text-xs disabled:opacity-60"
        >
          {pending ? (
            <AlMuflihSpinner size="xs" invert />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          {pending ? "Loading..." : "1-Click Load Starter Subjects & Exams"}
        </button>
      </form>
      {state.message && (
        <p className="text-xs font-mono text-[#15803D]">{state.message}</p>
      )}
    </div>
  );
}
