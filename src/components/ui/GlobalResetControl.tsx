"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, RotateCcw, Trash2 } from "lucide-react";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";

interface GlobalResetControlProps {
  variant?: "card" | "compact";
}

export function GlobalResetControl({
  variant = "card",
}: GlobalResetControlProps) {
  const router = useRouter();
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const canConfirm = confirmText.trim().toUpperCase() === "RESET";

  async function handleGlobalReset() {
    if (!canConfirm) return;
    setBusy(true);
    setErrorMsg(null);
    setDoneMsg(null);
    try {
      const res = await fetch("/api/reset-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "RESET_ALL" }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error ?? "Failed to reset all data.");
      }

      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && (k.startsWith("bcs-") || k.startsWith("al-muflih-"))) {
            keysToRemove.push(k);
          }
        }
        for (const k of keysToRemove) {
          window.localStorage.removeItem(k);
        }
        window.dispatchEvent(new Event("bcs-smart-routine-storage"));
      } catch {
        // Ignore storage unavailability
      }

      setConfirmOpen(false);
      setConfirmText("");
      setDoneMsg(
        isEn
          ? "All data cleared cleanly — you are now back on Day 0!"
          : "সব ডেটা পরিষ্কার হয়ে নতুনভাবে Day 0 থেকে শুরু হয়েছে!"
      );
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reset all data."
      );
    } finally {
      setBusy(false);
    }
  }

  const confirmPanel = confirmOpen && (
    <div className="p-3.5 bg-[#FEF2F2] border-2 border-[#DC2626] space-y-3 text-xs font-bangla">
      <div className="font-bold text-[#B91C1C] flex items-center gap-1.5">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          {isEn
            ? "This removes ALL Ibadah logs, playlists, cards, revlogs, notes, mocks, and resets all modules to Day 0. Type RESET to confirm:"
            : "এতে আপনার সব ইবাদাহ লগ, প্লেলিস্ট এবং ৭টি বিসিএস মডিউলের সব কার্ড, নোট ও পরীক্ষা মুছে Day 0 থেকে শুরু হবে। নিশ্চিত করতে RESET লিখুন:"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="Type RESET"
          className="input-minimal font-mono text-xs w-40 bg-white"
        />
        <button
          type="button"
          disabled={!canConfirm || busy}
          onClick={() => void handleGlobalReset()}
          className="px-3.5 py-2 text-xs font-bold bg-[#DC2626] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5"
        >
          {busy ? (
            <AlMuflihSpinner size="xs" invert />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          <span>
            {busy
              ? isEn
                ? "Resetting..."
                : "রিসেট হচ্ছে..."
              : isEn
              ? "Confirm Reset All Data"
              : "সব ডেটা রিসেট নিশ্চিত করুন"}
          </span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setConfirmOpen(false);
            setConfirmText("");
            setErrorMsg(null);
          }}
          className="btn-outline-ink px-3 py-2 text-xs bg-white"
        >
          {isEn ? "Cancel" : "বাতিল"}
        </button>
      </div>
    </div>
  );

  if (variant === "compact") {
    return (
      <div className="pt-3 border-t border-[#E4E4DF] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-[#52525B] font-bangla">
            {isEn
              ? "Want a completely fresh start from Day 0 across all modules?"
              : "সব মডিউল একদম নতুন করে Day 0 থেকে শুরু করতে চান?"}
          </span>
          {!confirmOpen && (
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(true);
                setDoneMsg(null);
              }}
              className="px-3 py-1.5 text-xs font-bold bg-[#FEF2F2] text-[#B91C1C] border-2 border-[#DC2626] hover:bg-[#FEE2E2] inline-flex items-center gap-1.5 cursor-pointer font-bangla"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {isEn
                  ? "Global Reset (Start Day 0)"
                  : "গ্লোবাল রিসেট (Day 0 থেকে শুরু)"}
              </span>
            </button>
          )}
        </div>

        {confirmPanel}

        {errorMsg && (
          <div className="p-2 bg-[#FEF2F2] border border-[#DC2626] text-xs font-mono text-[#B91C1C]">
            {errorMsg}
          </div>
        )}
        {doneMsg && (
          <div className="p-2 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bold text-[#15803D] flex items-center gap-1.5 font-bangla">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{doneMsg}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      id="global-reset"
      className="card-crisp overflow-hidden bg-white border-[#DC2626]"
    >
      <div className="bg-[#DC2626] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" />
          GLOBAL RESET • START EVERYTHING FROM DAY 0
        </span>
        <span>FULL ACCOUNT WIPE (KEEPS LOGIN)</span>
      </div>

      <div className="p-6 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-[#52525B] max-w-2xl font-bangla leading-relaxed">
            {isEn
              ? "Removes ALL Ibadah logs, Surah/Quran progress, Vocab notes & FSRS cards, Newspaper logs, Speaking Vault, Math weeks/errors, Constitution cards, Rapid Map sketches, and Uttoron progress, and resets your campaign back to Day 0. Your login account and prayer city/timezone stay intact."
              : "এতে আপনার ইবাদাহ, প্লেলিস্ট এবং সব ৭টি বিসিএস মডিউলের সকল কার্ড, নোট, পরীক্ষা ও প্রগ্রেস মুছে একদম নতুন Day 0 থেকে শুরু হবে। আপনার লগইন ও নামাজের শহরের সেটিংস ঠিক থাকবে।"}
          </p>

          {!confirmOpen && (
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(true);
                setDoneMsg(null);
              }}
              className="px-4 py-2.5 text-xs font-bold bg-[#FEF2F2] text-[#B91C1C] border-2 border-[#DC2626] shadow-[2px_2px_0px_#111111] hover:bg-[#FEE2E2] inline-flex items-center gap-1.5 shrink-0 cursor-pointer font-bangla"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {isEn
                  ? "Global Reset All Data → Day 0"
                  : "সব ডেটা রিসেট করুন → Day 0"}
              </span>
            </button>
          )}
        </div>

        {confirmPanel}

        {errorMsg && (
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626] text-xs font-mono text-[#B91C1C]">
            {errorMsg}
          </div>
        )}
        {doneMsg && (
          <div className="p-3 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bold text-[#15803D] flex items-center gap-2 font-bangla">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{doneMsg}</span>
          </div>
        )}
      </div>
    </section>
  );
}
