"use client";

import { useCallback, useState } from "react";
import {
  CheckCircle2,
  Circle,
  ClipboardCopy,
  ExternalLink,
  Newspaper,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  buildGeminiAnimationPrompt,
  NEWSPAPER_CATEGORIES,
  NEWSPAPER_CHECKLIST_STEPS,
  NEWSPAPER_QUICK_LINKS,
  type NewspaperCategory,
  type NewspaperTopicDTO,
  type NewspaperWorkspacePayload,
} from "@/lib/newspaper/types";

interface Props {
  initialData: NewspaperWorkspacePayload;
}

type StatusFilter = "all" | "to_research" | "animated_understood";

export function NewspaperWorkspace({ initialData }: Props) {
  const [data, setData] = useState<NewspaperWorkspacePayload>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [savingLog, setSavingLog] = useState(false);

  // Daily log text fields
  const [sourcesRead, setSourcesRead] = useState(
    initialData.todayLog?.sourcesRead ?? ""
  );
  const [quizScore, setQuizScore] = useState(
    initialData.todayLog?.quizScore ?? ""
  );
  const [notes, setNotes] = useState(initialData.todayLog?.notes ?? "");

  // New topic form
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] =
    useState<NewspaperCategory>("Bangladesh");
  const [newPaper, setNewPaper] = useState("The Daily Star");
  const [newTakeaway, setNewTakeaway] = useState("");
  const [newGeminiLink, setNewGeminiLink] = useState("");
  const [newHtml, setNewHtml] = useState<string | null>(null);
  const [newHtmlName, setNewHtmlName] = useState<string | null>(null);
  const [addingTopic, setAddingTopic] = useState(false);

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [catFilter, setCatFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Animation viewer modal
  const [viewerTopic, setViewerTopic] = useState<{
    title: string;
    html: string;
    fileName: string | null;
  } | null>(null);
  const [loadingViewer, setLoadingViewer] = useState(false);

  const refreshWorkspace = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/newspaper", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as NewspaperWorkspacePayload;
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const updateDailyLog = async (patch: Record<string, unknown>) => {
    setSavingLog(true);
    try {
      const res = await fetch("/api/newspaper/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: data.todayLogical,
          ...patch,
        }),
      });
      if (res.ok) await refreshWorkspace();
    } finally {
      setSavingLog(false);
    }
  };

  const handleNewFilePick = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    setNewHtml(text);
    setNewHtmlName(file.name);
  };

  const handleAddTopic = async () => {
    if (!newTitle.trim()) return;
    setAddingTopic(true);
    try {
      const res = await fetch("/api/newspaper/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          sourcePaper: newPaper.trim() || null,
          keyTakeaway: newTakeaway.trim() || null,
          geminiLink: newGeminiLink.trim() || null,
          animationHtml: newHtml,
          animationFileName: newHtmlName,
        }),
      });
      if (res.ok) {
        setNewTitle("");
        setNewTakeaway("");
        setNewGeminiLink("");
        setNewHtml(null);
        setNewHtmlName(null);
        await refreshWorkspace();
      }
    } finally {
      setAddingTopic(false);
    }
  };

  const handleAttachHtmlToTopic = async (id: string, file: File | null) => {
    if (!file) return;
    const html = await file.text();
    const res = await fetch(`/api/newspaper/topics/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        animationHtml: html,
        animationFileName: file.name,
        status: "animated_understood",
      }),
    });
    if (res.ok) await refreshWorkspace();
  };

  const handleToggleStatus = async (t: NewspaperTopicDTO) => {
    const nextStatus =
      t.status === "animated_understood"
        ? "to_research"
        : "animated_understood";
    await fetch(`/api/newspaper/topics/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await refreshWorkspace();
  };

  const handleDeleteTopic = async (id: string) => {
    await fetch(`/api/newspaper/topics/${id}`, { method: "DELETE" });
    await refreshWorkspace();
  };

  const handleCopyPrompt = async (t: NewspaperTopicDTO) => {
    const prompt = buildGeminiAnimationPrompt(
      t.title,
      t.category,
      t.keyTakeaway
    );
    await navigator.clipboard.writeText(prompt);
    setCopiedId(t.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePlayAnimation = async (t: NewspaperTopicDTO) => {
    setLoadingViewer(true);
    try {
      const res = await fetch(`/api/newspaper/topics/${t.id}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          topic: {
            title: string;
            animationHtml: string | null;
            animationFileName: string | null;
          };
        };
        if (json.topic.animationHtml) {
          setViewerTopic({
            title: json.topic.title,
            html: json.topic.animationHtml,
            fileName: json.topic.animationFileName,
          });
        }
      }
    } finally {
      setLoadingViewer(false);
    }
  };

  const log = data.todayLog;
  const stepsDoneCount = log
    ? NEWSPAPER_CHECKLIST_STEPS.filter((st) => Boolean(log[st.field])).length
    : 0;

  const filteredTopics = data.topics.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (catFilter !== "All" && t.category !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.keyTakeaway ?? "").toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-3 sm:px-6 pt-6 sm:pt-8 pb-16">
      {/* Header & Quick Launch */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-emerald text-[10px] font-mono px-2.5 py-0.5">
                DAILY NEWSPAPER • NOTEBOOKLM + GEMINI ANIMATION
              </span>
              <span className="border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold">
                Read → Podcast → Quiz → Capture → Animate
              </span>
            </div>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111] flex items-center gap-2">
              <Newspaper className="w-6 h-6 text-[#16A34A]" />
              Newspaper Checklist &amp; Gemini Visual Research
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {NEWSPAPER_QUICK_LINKS.map((l) => (
              <a
                key={l.label}
                href={l.url}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border-2 border-[#111111] ${
                  l.primary
                    ? "bg-[#16A34A] text-white hover:bg-[#15803D]"
                    : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
                }`}
              >
                {l.label}
                <ExternalLink className="w-3 h-3" />
              </a>
            ))}
            <button
              type="button"
              onClick={() => void refreshWorkspace()}
              disabled={refreshing}
              className="border-2 border-[#111111] bg-white p-1.5 cursor-pointer"
              title="Sync"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* 4 Live Outcome Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Today&apos;s Pipeline
            </div>
            <div className="text-base font-extrabold text-[#16A34A]">
              {stepsDoneCount}/5 steps
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Newspaper Streak
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.forgivingStreak}d{" "}
              <span className="text-[10px] text-[#52525B]">
                ({data.activeDaysCount} total)
              </span>
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Pending Research
            </div>
            <div className="text-base font-extrabold text-[#D97706]">
              {data.topicsPendingCount} topics
            </div>
          </div>
          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5">
            <div className="text-[10px] text-[#52525B] uppercase">
              Animated &amp; Understood
            </div>
            <div className="text-base font-extrabold text-[#111111]">
              {data.topicsAnimatedCount}{" "}
              <span className="text-[10px] text-[#52525B]">
                / {data.topicsTotalCount}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION A: Today's 5-Step Newspaper Checklist */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#111111]">
            Today&apos;s 5-Step Workflow ({data.todayLogical})
          </h2>
          {data.recentLogs.length > 0 && (
            <div className="flex items-center gap-1" title="Recent 14 days">
              {data.recentLogs
                .slice(0, 14)
                .reverse()
                .map((rl) => {
                  const cnt = NEWSPAPER_CHECKLIST_STEPS.filter((st) =>
                    Boolean(rl[st.field])
                  ).length;
                  return (
                    <span
                      key={rl.logDate}
                      title={`${rl.logDate}: ${cnt}/5`}
                      className={`w-3 h-3 border border-[#111111] ${
                        cnt === 5
                          ? "bg-[#16A34A]"
                          : cnt > 0
                          ? "bg-[#FACC15]"
                          : "bg-[#E4E4DF]"
                      }`}
                    />
                  );
                })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {NEWSPAPER_CHECKLIST_STEPS.map((st) => {
            const done = Boolean(log?.[st.field]);
            return (
              <button
                key={st.field}
                type="button"
                disabled={savingLog}
                onClick={() => void updateDailyLog({ [st.field]: !done })}
                className={`border-2 p-3 text-left flex flex-col justify-between gap-2 cursor-pointer transition-colors ${
                  done
                    ? "border-[#16A34A] bg-[#ECFDF3]"
                    : "border-[#111111] bg-[#FBFBF8] hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-[10px] font-bold bg-white border border-[#111111] px-1.5 py-0.5">
                    {st.stepNum}. {st.tag}
                  </span>
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#52525B] shrink-0" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#111111]">
                    {st.title}
                  </div>
                  <p className="text-[11px] text-[#52525B] mt-1 leading-snug">
                    {st.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#E4E4DF] text-xs">
          <input
            type="text"
            value={sourcesRead}
            onChange={(e) => setSourcesRead(e.target.value)}
            placeholder="Papers read (e.g. Daily Star, Prothom Alo)"
            className="input-minimal text-xs"
          />
          <input
            type="text"
            value={quizScore}
            onChange={(e) => setQuizScore(e.target.value)}
            placeholder="NotebookLM Quiz score (e.g. 9/10)"
            className="input-minimal text-xs font-mono"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Today's quick takeaway..."
            className="input-minimal text-xs"
          />
          <button
            type="button"
            disabled={savingLog}
            onClick={() =>
              void updateDailyLog({ sourcesRead, quizScore, notes })
            }
            className="btn-outline-ink px-4 py-2 text-xs"
          >
            Save Daily Details
          </button>
        </div>
      </section>

      {/* SECTION B: New Topics & Gemini Animation Research */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-[#111111] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#16A34A]" />
            Discovered Topics &amp; Gemini Animation Vault
          </h2>
          <p className="text-xs text-[#52525B]">
            Add new topics from today&apos;s NotebookLM reading/quiz, copy the
            tailored Gemini animation prompt, and upload or link the animated
            explainer you generated.
          </p>
        </div>

        {/* Add Topic Form */}
        <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New topic discovered (e.g. Strait of Hormuz / Rooppur Grid)"
              className="input-minimal text-xs font-bold sm:col-span-2"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as NewspaperCategory)
              }
              className="input-minimal text-xs"
            >
              {NEWSPAPER_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newPaper}
              onChange={(e) => setNewPaper(e.target.value)}
              placeholder="Source paper"
              className="input-minimal text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={newTakeaway}
              onChange={(e) => setNewTakeaway(e.target.value)}
              placeholder="Key takeaway / what confused you (optional)"
              className="input-minimal text-xs"
            />
            <input
              type="url"
              value={newGeminiLink}
              onChange={(e) => setNewGeminiLink(e.target.value)}
              placeholder="Gemini chat/artifact URL (optional)"
              className="input-minimal text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-1.5 text-xs font-bold cursor-pointer hover:bg-[#ECFDF3]">
              <Upload className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>
                {newHtmlName
                  ? `Attached: ${newHtmlName}`
                  : "Attach Gemini .html Animation (optional)"}
              </span>
              <input
                type="file"
                accept=".html,.htm"
                className="hidden"
                onChange={(e) =>
                  void handleNewFilePick(e.target.files?.[0] ?? null)
                }
              />
            </label>

            <button
              type="button"
              disabled={addingTopic || !newTitle.trim()}
              onClick={() => void handleAddTopic()}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              {addingTopic ? "Saving..." : "Capture Topic"}
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", `All (${data.topicsTotalCount})`],
                ["to_research", `To Research (${data.topicsPendingCount})`],
                [
                  "animated_understood",
                  `Animated ✓ (${data.topicsAnimatedCount})`,
                ],
              ] as Array<[StatusFilter, string]>
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStatusFilter(k)}
                className={`px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                  statusFilter === k
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4CE] bg-white text-[#52525B]"
                }`}
              >
                {lbl}
              </button>
            ))}

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="border border-[#111111] bg-[#FBFBF8] px-2 py-1 text-xs font-bold"
            >
              <option value="All">All Categories</option>
              {NEWSPAPER_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 border border-[#111111] bg-white px-2.5 py-1">
            <Search className="w-3.5 h-3.5 text-[#52525B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics..."
              className="text-xs outline-none w-40"
            />
          </div>
        </div>

        {/* Topics List */}
        {filteredTopics.length === 0 ? (
          <div className="border border-dashed border-[#D4D4CE] p-6 text-center text-xs text-[#52525B]">
            No topics in this view yet. Add a topic above from today&apos;s
            NotebookLM session!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredTopics.map((t) => (
              <div
                key={t.id}
                className={`border-2 p-4 space-y-2.5 text-xs ${
                  t.status === "animated_understood"
                    ? "border-[#16A34A] bg-[#ECFDF3]"
                    : "border-[#111111] bg-[#FBFBF8]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span className="bg-[#FACC15] border border-[#111111] px-1.5 py-0.5 font-bold">
                        {t.category}
                      </span>
                      <span className="text-[#52525B]">{t.logDate}</span>
                      {t.sourcePaper && (
                        <span className="text-[#52525B]">
                          · {t.sourcePaper}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-extrabold text-sm text-[#111111]">
                      {t.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteTopic(t.id)}
                    className="text-[#52525B] hover:text-[#DC2626] cursor-pointer shrink-0"
                    title="Delete topic"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {t.keyTakeaway && (
                  <p className="bg-white border border-[#E4E4DF] p-2 text-[#111111]">
                    {t.keyTakeaway}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt(t)}
                    className="border border-[#111111] bg-white px-2.5 py-1 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 hover:bg-[#F4F4F0]"
                  >
                    <ClipboardCopy className="w-3 h-3" />
                    {copiedId === t.id
                      ? "Prompt Copied!"
                      : "Copy Gemini Animation Prompt"}
                  </button>

                  <label className="border border-[#111111] bg-white px-2.5 py-1 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 hover:bg-[#F4F4F0]">
                    <Upload className="w-3 h-3" />
                    <span>{t.hasAnimationHtml ? "Replace .html" : "Upload .html"}</span>
                    <input
                      type="file"
                      accept=".html,.htm"
                      className="hidden"
                      onChange={(e) =>
                        void handleAttachHtmlToTopic(
                          t.id,
                          e.target.files?.[0] ?? null
                        )
                      }
                    />
                  </label>

                  {t.hasAnimationHtml && (
                    <button
                      type="button"
                      disabled={loadingViewer}
                      onClick={() => void handlePlayAnimation(t)}
                      className="bg-[#16A34A] text-white border border-[#111111] px-2.5 py-1 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 hover:bg-[#15803D]"
                    >
                      <Play className="w-3 h-3" />
                      Play Animation
                    </button>
                  )}

                  {t.geminiLink && (
                    <a
                      href={t.geminiLink}
                      target="_blank"
                      rel="noreferrer"
                      className="border border-[#111111] bg-white px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#F4F4F0]"
                    >
                      Gemini <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleToggleStatus(t)}
                    className="ml-auto border border-[#16A34A] bg-white px-2.5 py-1 text-[11px] font-bold text-[#15803D] cursor-pointer hover:bg-[#DCFCE7]"
                  >
                    {t.status === "animated_understood"
                      ? "✓ Understood"
                      : "Mark Understood"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sandboxed HTML Animation Viewer Modal */}
      {viewerTopic && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl h-[85vh] bg-white border-2 border-[#111111] shadow-[6px_6px_0px_#111111] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[#111111] bg-[#FBFBF8]">
              <div>
                <div className="font-mono text-[10px] font-bold text-[#16A34A]">
                  GEMINI VISUAL ANIMATION PLAYER (SANDBOXED)
                </div>
                <div className="font-extrabold text-sm text-[#111111]">
                  {viewerTopic.title}{" "}
                  {viewerTopic.fileName && (
                    <span className="font-mono text-xs text-[#52525B]">
                      ({viewerTopic.fileName})
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewerTopic(null)}
                className="border-2 border-[#111111] bg-white p-1.5 cursor-pointer hover:bg-[#FEE2E2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              title={viewerTopic.title}
              srcDoc={viewerTopic.html}
              sandbox="allow-scripts"
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </main>
  );
}
