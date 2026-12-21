"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Cpu,
  Gauge,
  KeyRound,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import type {
  ExamsWorkspacePayload,
  GeminiModelId,
  InfoGenStyle,
} from "@/lib/exams/types";
import { McqUploadBankTab } from "./McqUploadBankTab";
import { SectionManualButton } from "@/components/manuals/SectionManualButton";
import { TakeExamTab } from "./TakeExamTab";
import { MistakeBoxTab } from "./MistakeBoxTab";

type ActiveTab = "upload" | "exam" | "mistakes";

interface ExamsWorkspaceProps {
  initialData: ExamsWorkspacePayload;
}

export function ExamsWorkspace({ initialData }: ExamsWorkspaceProps) {
  const [data, setData] = useState<ExamsWorkspacePayload>(initialData);
  const [activeTab, setActiveTab] = useState<ActiveTab>("upload");
  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Free API + Model controls
  const [extractModel, setExtractModel] = useState<GeminiModelId>(
    initialData.keyStatus.defaultExtractModel
  );
  const [explainModel, setExplainModel] = useState<GeminiModelId>(
    initialData.keyStatus.defaultExplainModel
  );
  const [infoQuestionCount, setInfoQuestionCount] = useState<number>(0);
  const [infoStyle, setInfoStyle] = useState<InfoGenStyle>("standard");

  // Pre-selected exam scope when user clicks "Drill" or "Give Exam on This Page"
  const [drillTarget, setDrillTarget] = useState<{
    nodeId: string | null;
    mode: "mistakes" | "smart_mix" | "all";
    mcqIds?: string[];
    label?: string;
    nonce: number;
  } | null>(null);

  const refreshWorkspace = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/exams", { cache: "no-store" });
      if (res.ok) {
        const next = (await res.json()) as ExamsWorkspacePayload;
        setData(next);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleStartDrill = useCallback(
    (
      nodeId: string | null,
      mode: "mistakes" | "smart_mix" | "all",
      mcqIds?: string[],
      label?: string
    ) => {
      setDrillTarget({ nodeId, mode, mcqIds, label, nonce: Date.now() });
      setActiveTab("exam");
    },
    []
  );

  const activeMistakeCount = useMemo(
    () => data.mcqs.filter((m) => m.mistakeWeight > 0).length,
    [data.mcqs]
  );

  const dailyFreePct = Math.min(
    100,
    Math.round(
      (data.apiUsage.todayFreeCalls / Math.max(1, data.apiUsage.freeDailyLimit)) *
        100
    )
  );
  const searchPct = Math.min(
    100,
    Math.round(
      (data.apiUsage.searchGroundedCalls / data.apiUsage.searchMonthlyLimit) * 100
    )
  );

  const hasFreeKey = data.keyStatus.freeConfigured;
  const keySummary = hasFreeKey ? "FREE API ($0)" : "No Free Key";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-14">
      {/* Compact Swiss-Editorial Single-Row Header + Collapsible API & Quota Drawer */}
      <section className="rounded-xl border-2 border-[#111111] bg-white overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#111111] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#111111]">
                Phase 4.5
              </span>
              <span className="font-mono text-[11px] text-[#555555]">
                {data.mcqs.length} MCQs • {data.attempts.length} Exams •{" "}
                {data.dueTodayCount} Due Today
              </span>
            </div>
            <h1 className="mt-1 text-lg font-bold tracking-tight text-[#111111] sm:text-xl">
              AI MCQ Bank, Exam Runner &amp; Mistake Vault
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SectionManualButton section="exams" />
            {/* Compact Status Pill */}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex flex-wrap items-center gap-1.5 sm:gap-2 rounded-lg border border-[#111111] bg-[#FBFBF8] px-3 py-2 font-mono text-[11px] font-semibold text-[#111111] hover:bg-[#F4F4EE]"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hasFreeKey ? "bg-[#16A34A]" : "bg-[#DC2626]"
                }`}
              />
              <span>{keySummary}</span>
              <span className="text-[#888888]">•</span>
              <span>
                {data.apiUsage.todayFreeCalls}/{data.apiUsage.freeDailyLimit} today
              </span>
              <span className="hidden text-[#888888] sm:inline">•</span>
              <span className="hidden sm:inline">
                {data.apiUsage.freeCalls} mo
              </span>
              <span className="hidden text-[#888888] sm:inline">•</span>
              <span className="hidden sm:inline">
                {data.apiUsage.searchGroundedCalls}/5k Search
              </span>
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#555555]" />
              {drawerOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={refreshWorkspace}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#111111] bg-white px-3 py-2 font-mono text-[11px] font-semibold text-[#111111] hover:bg-[#FBFBF8] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>
        </div>

        {/* Collapsible API & Live Quota Drawer */}
        {drawerOpen && (
          <div className="border-t border-[#111111] bg-[#FBFBF8] px-4 py-4 sm:px-5">
            <div className="grid gap-3 md:grid-cols-3">
              {/* Free API Status Card */}
              <div className="border border-[#111111] bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#555555]">
                    <KeyRound className="h-3.5 w-3.5 text-[#111111]" />
                    Gemini Free API ($0)
                  </span>
                  <span
                    className={`border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      hasFreeKey
                        ? "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                        : "border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]"
                    }`}
                  >
                    {hasFreeKey ? "FREE API ON" : "FREE API OFF"}
                  </span>
                </div>
                <div className="mt-2 border border-[#111111] bg-[#ECFDF3] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#14532D]">
                  Active Key: GEMINI_API_KEY_FREE ($0/mo)
                </div>
                <p className="mt-1.5 font-mono text-[10px] text-[#666666]">
                  Runs 100% on Google AI Studio Free Tier with auto 429 retry &amp; sequential pacing.
                </p>
              </div>

              {/* Model Switcher */}
              <div className="border border-[#111111] bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#555555]">
                    <Cpu className="h-3.5 w-3.5 text-[#111111]" />
                    Gemini Model
                  </span>
                  <span className="font-mono text-[10px] text-[#16A34A] font-bold">
                    Zero Image Storage
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block font-mono text-[9px] uppercase text-[#666666]">
                      Extract OCR
                    </label>
                    <select
                      value={extractModel}
                      onChange={(e) =>
                        setExtractModel(e.target.value as GeminiModelId)
                      }
                      className="mt-0.5 w-full border border-[#111111] bg-white px-2 py-1 font-mono text-[11px] font-semibold text-[#111111]"
                    >
                      <option value="gemini-3.5-flash-lite">3.5 Flash-Lite</option>
                      <option value="gemini-3.8-flash">3.8 Flash</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[9px] uppercase text-[#666666]">
                      Explain + AI Fix
                    </label>
                    <select
                      value={explainModel}
                      onChange={(e) =>
                        setExplainModel(e.target.value as GeminiModelId)
                      }
                      className="mt-0.5 w-full border border-[#111111] bg-white px-2 py-1 font-mono text-[11px] font-semibold text-[#111111]"
                    >
                      <option value="gemini-3.5-flash-lite">3.5 Flash-Lite</option>
                      <option value="gemini-3.8-flash">3.8 Flash</option>
                    </select>
                  </div>
                </div>
                <p className="mt-1.5 font-mono text-[10px] text-[#666666]">
                  3.5 Flash-Lite (~500 RPD free) for speed; 3.8 Flash for tricky layouts.
                </p>
              </div>

              {/* Live Free Quota Meter */}
              <div className="border border-[#111111] bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#555555]">
                    <Gauge className="h-3.5 w-3.5 text-[#111111]" />
                    Free Quota ({data.apiUsage.monthKey})
                  </span>
                  <span className="font-mono text-[10px] text-[#555555]">
                    {data.apiUsage.freeCalls} calls this month
                  </span>
                </div>
                <div className="mt-2 space-y-2">
                  <div>
                    <div className="flex justify-between font-mono text-[10px]">
                      <span className="font-semibold text-[#111111]">
                        Daily Free Calls (RPD)
                      </span>
                      <span className="font-bold text-[#111111]">
                        {data.apiUsage.todayFreeCalls} / {data.apiUsage.freeDailyLimit}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full border border-[#111111] bg-[#FBFBF8]">
                      <div
                        className="h-full bg-[#16A34A]"
                        style={{
                          width: `${Math.max(
                            dailyFreePct,
                            data.apiUsage.todayFreeCalls > 0 ? 3 : 0
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-mono text-[10px]">
                      <span className="font-semibold text-[#111111]">
                        Google Search Free
                      </span>
                      <span className="font-bold text-[#111111]">
                        {data.apiUsage.searchGroundedCalls} /{" "}
                        {data.apiUsage.searchMonthlyLimit.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full border border-[#111111] bg-[#FBFBF8]">
                      <div
                        className="h-full bg-[#FACC15]"
                        style={{
                          width: `${Math.max(
                            searchPct,
                            data.apiUsage.searchGroundedCalls > 0 ? 3 : 0
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Info-Page Generator Defaults (tucked neatly inside drawer so Upload stays 2-button clean) */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-[#111111] bg-white px-3 py-2 font-mono text-[11px]">
              <span className="font-bold uppercase tracking-wider text-[#555555]">
                Info-Page Auto-Gen Defaults:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] text-[#555555]">Qs/Page:</span>
                {[0, 5, 10, 15].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setInfoQuestionCount(cnt)}
                    className={`border px-2 py-0.5 font-bold ${
                      infoQuestionCount === cnt
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111]"
                    }`}
                  >
                    {cnt === 0 ? "Smart Auto ★" : cnt}
                  </button>
                ))}
                <select
                  value={infoStyle}
                  onChange={(e) => setInfoStyle(e.target.value as InfoGenStyle)}
                  className="border border-[#111111] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#111111]"
                >
                  <option value="standard">Standard 4-Opt (Diverse)</option>
                  <option value="bcs_mix">BCS Mix (কোনটি নয় / i,ii,iii)</option>
                </select>
              </div>
            </div>

            {!hasFreeKey && (
              <div className="mt-3 flex items-start gap-2 border border-[#111111] bg-[#FEF9C3] p-2.5 text-xs text-[#111111]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <span className="font-bold">Gemini Free API key not detected.</span>{" "}
                  Add <code className="font-mono font-bold">GEMINI_API_KEY_FREE</code>{" "}
                  to <code className="font-mono">.env.local</code> (step-by-step guide
                  is commented inside <code className="font-mono">.env.example</code>)
                  and restart <code className="font-mono">npm run dev</code>.
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main 3-Tab Switcher */}
      <nav className="grid grid-cols-3 overflow-hidden rounded-xl border-2 border-[#111111] bg-white">
        <button
          type="button"
          onClick={() => setActiveTab("upload")}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 border-r border-[#111111] px-2 sm:px-4 py-3.5 text-[11px] sm:text-sm font-bold ${
            activeTab === "upload"
              ? "bg-[#111111] text-white"
              : "bg-white text-[#111111] hover:bg-[#FBFBF8]"
          }`}
        >
          <Upload className="h-4 w-4 shrink-0" />
          <span className="truncate">Upload &amp; Bank</span>
          <span className="hidden rounded border border-current px-1.5 py-0.5 font-mono text-[10px] sm:inline">
            {data.mcqs.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("exam")}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 border-r border-[#111111] px-2 sm:px-4 py-3.5 text-[11px] sm:text-sm font-bold ${
            activeTab === "exam"
              ? "bg-[#111111] text-white"
              : "bg-white text-[#111111] hover:bg-[#FBFBF8]"
          }`}
        >
          <Play className="h-4 w-4 shrink-0" />
          <span className="truncate">Take Exam</span>
          <span className="hidden rounded border border-current px-1.5 py-0.5 font-mono text-[10px] sm:inline">
            OMR
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("mistakes")}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-3.5 text-[11px] sm:text-sm font-bold ${
            activeTab === "mistakes"
              ? "bg-[#111111] text-white"
              : "bg-white text-[#111111] hover:bg-[#FBFBF8]"
          }`}
        >
          <BookOpen className="h-4 w-4 shrink-0" />
          <span className="truncate">Mistake Vault</span>
          <span
            className={`hidden sm:inline rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
              data.dueTodayCount > 0
                ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                : "border-current"
            }`}
          >
            {data.dueTodayCount > 0
              ? `${data.dueTodayCount} due`
              : activeMistakeCount}
          </span>
        </button>
      </nav>

      {/* Active Tab Content */}
      {activeTab === "upload" && (
        <McqUploadBankTab
          nodes={data.nodes}
          mcqs={data.mcqs}
          scannedPages={data.scannedPages}
          todayLogical={data.todayLogical}
          todayNewFsrsCount={data.todayNewFsrsCount}
          extractModel={extractModel}
          explainModel={explainModel}
          infoQuestionCount={infoQuestionCount}
          infoStyle={infoStyle}
          onRefresh={refreshWorkspace}
          onStartDrill={handleStartDrill}
        />
      )}

      {activeTab === "exam" && (
        <TakeExamTab
          key={drillTarget ? `drill-${drillTarget.nonce}` : "exam-default"}
          nodes={data.nodes}
          mcqs={data.mcqs}
          attempts={data.attempts}
          todayLogical={data.todayLogical}
          explainModel={explainModel}
          drillTarget={drillTarget}
          onRefresh={refreshWorkspace}
          onOpenMistakeBox={() => setActiveTab("mistakes")}
        />
      )}

      {activeTab === "mistakes" && (
        <MistakeBoxTab
          nodes={data.nodes}
          mcqs={data.mcqs}
          weakTopics={data.weakTopics}
          explainModel={explainModel}
          fsrsDesiredRetention={data.fsrsDesiredRetention}
          todayNewFsrsCount={data.todayNewFsrsCount}
          onRefresh={refreshWorkspace}
          onStartDrill={handleStartDrill}
        />
      )}
    </div>
  );
}
