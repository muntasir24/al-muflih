"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Eye,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Volume2,
} from "lucide-react";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";
import { buildStarArchitectPrompt } from "@/lib/bcs/speaking-prompts";
import {
  ERROR_CATEGORY_LABELS,
  OFFICER_RESCUE_FRAMES,
  SPACED_INTERVAL_DAYS,
  VIVA_SCRIPT_TEMPLATES,
  type CompetencyCategory,
  type SpeakingErrorItemDTO,
  type VivaPersonalProfile,
  type VivaScriptDTO,
} from "@/lib/bcs/speaking-types";

interface VivaIdentityAndErrorVaultTabProps {
  todayLogical: string;
  vivaProfile: VivaPersonalProfile;
  scripts: VivaScriptDTO[];
  allErrors: SpeakingErrorItemDTO[];
  onRefresh: () => Promise<void>;
}

function speakEnglish(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

export function VivaIdentityAndErrorVaultTab({
  todayLogical,
  vivaProfile,
  scripts,
  allErrors,
  onRefresh,
}: VivaIdentityAndErrorVaultTabProps) {
  const { lang } = useUiLanguage();
  const isEn = lang === "en";

  // Editable Personal Viva Profile
  const [profile, setProfile] = useState<VivaPersonalProfile>(vivaProfile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // Sub-view switch
  const [subView, setSubView] = useState<"star" | "errors">("star");
  const [catFilter, setCatFilter] = useState<"all" | CompetencyCategory>("all");

  // Script editing state
  const [activeSlot, setActiveSlot] = useState<string | null>(null);
  const [editS, setEditS] = useState("");
  const [editT, setEditT] = useState("");
  const [editA, setEditA] = useState("");
  const [editR, setEditR] = useState("");
  const [rawMemoryHelper, setRawMemoryHelper] = useState("");
  const [savingScript, setSavingScript] = useState(false);

  // Inline 60s Practice Aloud timer per card
  const [rehearsingSlot, setRehearsingSlot] = useState<string | null>(null);
  const [rehearseSecs, setRehearseSecs] = useState(60);

  // Spaced Error Vault filters & Self-Repair mode
  const [errorFilter, setErrorFilter] = useState<
    "due" | "active" | "mastered" | "all"
  >("active");
  const [selfRepairHide, setSelfRepairHide] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!rehearsingSlot) return;
    const id = setInterval(() => {
      setRehearseSecs((p) => {
        if (p <= 1) {
          setRehearsingSlot(null);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [rehearsingSlot]);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg(null);
    try {
      const res = await fetch("/api/bcs/speaking/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        setProfileSavedMsg(
          "Saved! All Gemini Live, Board & Standing Speech prompts now use your profile."
        );
        await onRefresh();
      }
    } finally {
      setSavingProfile(false);
    }
  }

  function openScriptEditor(s: VivaScriptDTO) {
    setActiveSlot(s.slotCode);
    setEditS(s.cueSituation);
    setEditT(s.cueTask);
    setEditA(s.cueActions);
    setEditR(s.cueResult);
    setRawMemoryHelper("");
  }

  async function saveScript(slotCode: string) {
    setSavingScript(true);
    try {
      const res = await fetch("/api/bcs/speaking/scripts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotCode,
          cueSituation: editS.trim(),
          cueTask: editT.trim(),
          cueActions: editA.trim(),
          cueResult: editR.trim(),
        }),
      });
      if (res.ok) {
        setActiveSlot(null);
        await onRefresh();
      }
    } finally {
      setSavingScript(false);
    }
  }

  async function markRehearsed(slotCode: string) {
    setRehearsingSlot(null);
    const res = await fetch("/api/bcs/speaking/scripts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotCode, incrementRehearsed: true }),
    });
    if (res.ok) {
      await onRefresh();
    }
  }

  async function handleErrorAction(
    id: string,
    action: "spoke_3x" | "reset_1d" | "delete"
  ) {
    if (action === "delete") {
      if (!window.confirm("Delete this spoken error item?")) return;
      const res = await fetch(`/api/bcs/speaking/errors/${id}`, {
        method: "DELETE",
      });
      if (res.ok) await onRefresh();
      return;
    }
    const res = await fetch(`/api/bcs/speaking/errors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) await onRefresh();
  }

  const filteredScripts = useMemo(
    () =>
      scripts.filter((s) =>
        catFilter === "all" ? true : s.competencyCategory === catFilter
      ),
    [scripts, catFilter]
  );

  const filteredErrors = useMemo(() => {
    return allErrors.filter((e) => {
      if (errorFilter === "due") {
        return !e.isMastered && e.nextDueLogDate <= todayLogical;
      }
      if (errorFilter === "active") return !e.isMastered;
      if (errorFilter === "mastered") return e.isMastered;
      return true;
    });
  }, [allErrors, errorFilter, todayLogical]);

  return (
    <div className="space-y-6">
      {/* Editable Viva Personal Profile Bar */}
      <section className="card-featured bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E4DF]">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#16A34A]" />
            <h3 className="text-sm font-mono font-extrabold uppercase text-[#111111]">
              MY VIVA PERSONAL PROFILE (AUTO-PERSONALIZES ALL AI PROMPTS)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-[#52525B]">
            Optional · Saved privately in Neon Postgres
          </span>
        </div>

        <p className="text-xs text-[#52525B] font-bangla">
          {isEn
            ? "Fill in your 4 details once below — Al-Muflih automatically weaves your Honors Subject, Home District, and 1st/2nd Cadre choices into your Mobile Gemini Live, 3-Member Board, and 60s Standing Speech prompts."
            : "নিচের ৪টি তথ্য একবার সেভ করুন—আপনার অনার্স বিষয়, নিজ জেলা ও ১ম/২য় ক্যাডার পছন্দ স্বয়ংক্রিয়ভাবে সব Gemini Live ও ভাইভা বোর্ড প্রম্পটে যুক্ত হয়ে যাবে!"}
        </p>

        <form
          onSubmit={handleSaveProfile}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end"
        >
          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Honors / Masters Subject
            </label>
            <input
              value={profile.honorsSubject}
              onChange={(e) =>
                setProfile((p) => ({ ...p, honorsSubject: e.target.value }))
              }
              placeholder="e.g. Economics / CSE / English"
              className="input-minimal text-xs py-1.5"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              Home District
            </label>
            <input
              value={profile.homeDistrict}
              onChange={(e) =>
                setProfile((p) => ({ ...p, homeDistrict: e.target.value }))
              }
              placeholder="e.g. Cumilla / Rajshahi"
              className="input-minimal text-xs py-1.5"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              1st Cadre Choice
            </label>
            <input
              value={profile.firstCadre}
              onChange={(e) =>
                setProfile((p) => ({ ...p, firstCadre: e.target.value }))
              }
              placeholder="e.g. BCS Administration"
              className="input-minimal text-xs py-1.5"
            />
          </div>
          <div>
            <label className="block text-[10px] font-mono uppercase text-[#52525B] mb-1">
              2nd Cadre Choice
            </label>
            <input
              value={profile.secondCadre}
              onChange={(e) =>
                setProfile((p) => ({ ...p, secondCadre: e.target.value }))
              }
              placeholder="e.g. BCS Police / Foreign Affairs"
              className="input-minimal text-xs py-1.5"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="btn-primary py-2 px-4 text-xs"
          >
            {savingProfile ? (
              <AlMuflihSpinner size="xs" invert />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Save Profile</span>
          </button>
        </form>

        {profileSavedMsg && (
          <div className="text-xs font-bold text-[#15803D] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{profileSavedMsg}</span>
          </div>
        )}
      </section>

      {/* Sub-View Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubView("star")}
          className={`px-4 py-2 text-xs font-mono font-bold border-2 cursor-pointer ${
            subView === "star"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white text-[#111111] border-[#111111]"
          }`}
        >
          4 Identity Cards &amp; 15 STAR Stories (19 Slots)
        </button>
        <button
          type="button"
          onClick={() => setSubView("errors")}
          className={`px-4 py-2 text-xs font-mono font-bold border-2 cursor-pointer ${
            subView === "errors"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white text-[#111111] border-[#111111]"
          }`}
        >
          Spaced Spoken Error &amp; Rescue Vault ({allErrors.length})
        </button>
      </div>

      {/* SUB-VIEW A: 4 Identity + 15 STAR Bullet Matrix */}
      {subView === "star" ? (
        <div className="space-y-4">
          <div className="p-3.5 bg-[#FFFDF0] border border-[#111111] text-xs font-bangla space-y-1">
            <div className="font-extrabold text-[#111111]">
              {isEn
                ? "Why 4 Short Bullets Instead of Full Memorized Paragraphs?"
                : "কেন পুরো প্যারাগ্রাফ মুখস্থ না করে মাত্র ৪টি ছোট বুলেট লিখবেন?"}
            </div>
            <p className="text-[#52525B]">
              {isEn
                ? "Real BPSC boards interrupt memorized speeches! Keep each box to 1 short phrase (under 15 words). Use the 'Help Draft Bullets (/bcs-star-architect)' button if you feel shy or think your quiet student life has no big leadership stories."
                : "মুখস্থ প্যারাগ্রাফ মাঝপথে প্রশ্ন করলে ভেঙে যায়। প্রতিটি ঘরে মাত্র ১টি ছোট হিন্ট লিখুন (১৫ শব্দের কম)। নিজের সাধারণ ছাত্রজীবন থেকে ভালো গল্প সাজাতে '/bcs-star-architect' বাটন ব্যবহার করুন!"}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { k: "all", label: "All (19)" },
                { k: "identity", label: "4 Viva Identity" },
                { k: "leadership", label: "Leadership (3)" },
                { k: "teamwork_conflict", label: "Teamwork (3)" },
                { k: "problem_solving", label: "Problem-Solving (3)" },
                { k: "adaptability", label: "Adaptability (3)" },
                { k: "fixing_mistake", label: "Fixing Mistake (3)" },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setCatFilter(f.k)}
                className={`px-2.5 py-1.5 text-[11px] font-mono font-bold border cursor-pointer ${
                  catFilter === f.k
                    ? "bg-[#16A34A] text-white border-[#111111]"
                    : "bg-white text-[#111111] border-[#E4E4DF]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredScripts.map((s) => {
              const tpl =
                VIVA_SCRIPT_TEMPLATES.find((t) => t.slotCode === s.slotCode) ??
                VIVA_SCRIPT_TEMPLATES[0];
              const isEditing = activeSlot === s.slotCode;
              const isRehearsing = rehearsingSlot === s.slotCode;
              const isFilled = Boolean(
                s.cueSituation.trim() && s.cueActions.trim()
              );

              return (
                <div
                  key={s.slotCode}
                  className={`card-crisp p-4 space-y-3 ${
                    isFilled ? "bg-[#ECFDF3]/30 border-[#16A34A]" : "bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#52525B]">
                        {s.scriptKind === "identity"
                          ? "VIVA IDENTITY"
                          : "BPSC STAR STORY"}{" "}
                        · Rehearsed {s.rehearsedCount}×
                      </span>
                      <h4 className="text-sm font-extrabold text-[#111111]">
                        {s.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          isEditing
                            ? setActiveSlot(null)
                            : openScriptEditor(s)
                        }
                        className="btn-outline-ink px-2.5 py-1 text-[11px]"
                      >
                        {isEditing ? "Close" : isFilled ? "Edit Bullets" : "+ Fill 4 Bullets"}
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2.5 pt-2 border-t border-[#E4E4DF]">
                      <div className="grid grid-cols-1 gap-2">
                        <div>
                          <label className="block text-[10px] font-mono text-[#52525B]">
                            {tpl.labels[0]}
                          </label>
                          <input
                            value={editS}
                            onChange={(e) => setEditS(e.target.value)}
                            placeholder={tpl.placeholders[0]}
                            className="input-minimal text-xs py-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono text-[#52525B]">
                            {tpl.labels[1]}
                          </label>
                          <input
                            value={editT}
                            onChange={(e) => setEditT(e.target.value)}
                            placeholder={tpl.placeholders[1]}
                            className="input-minimal text-xs py-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono text-[#52525B]">
                            {tpl.labels[2]}
                          </label>
                          <input
                            value={editA}
                            onChange={(e) => setEditA(e.target.value)}
                            placeholder={tpl.placeholders[2]}
                            className="input-minimal text-xs py-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono text-[#52525B]">
                            {tpl.labels[3]}
                          </label>
                          <input
                            value={editR}
                            onChange={(e) => setEditR(e.target.value)}
                            placeholder={tpl.placeholders[3]}
                            className="input-minimal text-xs py-1"
                          />
                        </div>
                      </div>

                      {/* Introvert STAR Architect Helper */}
                      <div className="p-2.5 bg-[#FFFDF0] border border-[#E4E4DF] space-y-1.5">
                        <div className="text-[10px] font-mono font-bold text-[#15803D]">
                          NEED HELP TURNING A QUIET MEMORY INTO 4 BULLETS?
                        </div>
                        <input
                          value={rawMemoryHelper}
                          onChange={(e) => setRawMemoryHelper(e.target.value)}
                          placeholder="Jot rough Bangla/English memory (e.g. helped organize department quiz)..."
                          className="input-minimal text-[11px] py-1 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `star_${s.slotCode}`,
                              buildStarArchitectPrompt({
                                slotTitle: s.title,
                                rawMemoryNote: rawMemoryHelper,
                                profile,
                              })
                            )
                          }
                          className="btn-secondary px-2.5 py-1 text-[11px]"
                        >
                          <Sparkles className="w-3 h-3 text-[#16A34A]" />
                          <span>
                            {copiedKey === `star_${s.slotCode}`
                              ? "Copied /bcs-star-architect!"
                              : "Copy /bcs-star-architect Helper Prompt"}
                          </span>
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={savingScript}
                        onClick={() => void saveScript(s.slotCode)}
                        className="btn-primary px-4 py-1.5 text-xs"
                      >
                        {savingScript ? "Saving..." : "Save 4 Bullet Cues"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {isFilled ? (
                        <div className="space-y-1 text-xs bg-[#FBFBF8] p-3 border border-[#E4E4DF]">
                          <div>
                            <strong className="font-mono text-[10px] text-[#15803D]">
                              1.
                            </strong>{" "}
                            {s.cueSituation}
                          </div>
                          {s.cueTask && (
                            <div>
                              <strong className="font-mono text-[10px] text-[#15803D]">
                                2.
                              </strong>{" "}
                              {s.cueTask}
                            </div>
                          )}
                          <div>
                            <strong className="font-mono text-[10px] text-[#15803D]">
                              3.
                            </strong>{" "}
                            {s.cueActions}
                          </div>
                          {s.cueResult && (
                            <div>
                              <strong className="font-mono text-[10px] text-[#15803D]">
                                4.
                              </strong>{" "}
                              {s.cueResult}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#52525B] italic">
                          Not filled yet. Example: {tpl.placeholders[0]}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {isRehearsing ? (
                          <>
                            <span className="font-mono text-xs font-extrabold text-[#16A34A]">
                              00:{String(rehearseSecs).padStart(2, "0")}
                            </span>
                            <button
                              type="button"
                              onClick={() => void markRehearsed(s.slotCode)}
                              className="btn-primary px-3 py-1 text-[11px]"
                            >
                              <Check className="w-3 h-3" />
                              <span>Done Speaking Aloud ✓</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setRehearsingSlot(s.slotCode);
                              setRehearseSecs(60);
                            }}
                            className="btn-secondary px-3 py-1 text-[11px]"
                          >
                            <Play className="w-3 h-3 text-[#16A34A]" />
                            <span>Practice 60s Aloud</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* SUB-VIEW B: Spaced Spoken Error & Rescue Vault */
        <div className="space-y-5">
          <div className="card-crisp bg-white p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { k: "due", label: "Due Today" },
                  { k: "active", label: "Active (+1d→+60d)" },
                  { k: "mastered", label: "Mastered" },
                  { k: "all", label: `All (${allErrors.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setErrorFilter(f.k)}
                  className={`px-3 py-1.5 text-[11px] font-mono font-bold border cursor-pointer ${
                    errorFilter === f.k
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-[#111111] border-[#E4E4DF]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-mono font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={selfRepairHide}
                onChange={() => setSelfRepairHide((v) => !v)}
                className="accent-[#16A34A]"
              />
              <span>Self-Repair Quiz Mode (Hide Upgrades First)</span>
            </label>
          </div>

          {filteredErrors.length === 0 ? (
            <div className="card-minimal bg-white p-6 text-center text-xs text-[#52525B]">
              No spoken errors match this filter yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredErrors.map((err) => {
                const showUpgrade =
                  !selfRepairHide || Boolean(revealedIds[err.id]);
                const intervalLabel = err.isMastered
                  ? "Mastered"
                  : `+${SPACED_INTERVAL_DAYS[err.intervalStage] ?? 60}d`;
                return (
                  <div
                    key={err.id}
                    className="card-crisp bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="px-2 py-0.5 bg-[#FFFDF0] border border-[#111111] font-bold">
                        {ERROR_CATEGORY_LABELS[err.errorCategory]?.labelEn ??
                          err.errorCategory}
                      </span>
                      <span className="text-[#52525B]">
                        {intervalLabel} · Due {err.nextDueLogDate}
                      </span>
                    </div>

                    <div className="text-xs text-[#B91C1C]">
                      <span className="line-through">{err.originalSlip}</span>
                    </div>

                    {err.selfRepairHint && (
                      <div className="text-[11px] text-[#52525B] italic">
                        Hint: {err.selfRepairHint}
                      </div>
                    )}

                    {!showUpgrade ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedIds((p) => ({ ...p, [err.id]: true }))
                        }
                        className="btn-outline-ink px-3 py-1 text-[11px]"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Reveal Officer Upgrade</span>
                      </button>
                    ) : (
                      <div className="p-2.5 bg-[#ECFDF3] border border-[#16A34A] text-xs font-bold text-[#111111] flex items-start justify-between gap-2">
                        <span>{err.officerUpgrade}</span>
                        <button
                          type="button"
                          onClick={() => speakEnglish(err.officerUpgrade)}
                          className="p-1 bg-white border border-[#111111] cursor-pointer shrink-0"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {err.whyReason && showUpgrade && (
                      <p className="text-[11px] text-[#52525B]">
                        {err.whyReason}
                      </p>
                    )}

                    <div className="pt-2 border-t border-[#E4E4DF] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex gap-1.5">
                        {!err.isMastered && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleErrorAction(err.id, "spoke_3x")
                            }
                            className="btn-primary px-2.5 py-1 text-[10px]"
                          >
                            <Check className="w-3 h-3" />
                            <span>Spoke 3×</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void handleErrorAction(err.id, "reset_1d")
                          }
                          className="btn-outline-ink px-2 py-1 text-[10px]"
                          title="Reset to +1d"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleErrorAction(err.id, "delete")}
                        className="p-1 text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full 5 Officer Rescue Frames Reference */}
          <section className="card-crisp bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-[#E4E4DF]">
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
              <span className="text-xs font-mono font-extrabold uppercase">
                THE 5 OFFICER FORMULAIC RESCUE FRAMES (DÖRNYEI &amp; BPSC)
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {OFFICER_RESCUE_FRAMES.map((f) => (
                <div
                  key={f.id}
                  className="p-3 bg-[#FBFBF8] border border-[#E4E4DF] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#15803D]">
                      {isEn ? f.functionTitleEn : f.functionTitleBn}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakEnglish(f.frameText)}
                      className="p-1 bg-white border border-[#E4E4DF] cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="font-semibold text-[#111111]">
                    &ldquo;{f.frameText}&rdquo;
                  </div>
                  <div className="text-[11px] text-[#52525B]">
                    {f.whenToUseEn}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
