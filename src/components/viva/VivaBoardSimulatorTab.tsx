"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ClipboardCopy,
  Eye,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import {
  buildVivaExternalPrompts,
  DIPLOMATIC_RECOVERY_PHRASES,
  OFFLINE_BOARD_QUESTIONS,
} from "@/lib/viva/blueprint-data";
import type {
  VivaBoardTurnDTO,
  VivaMockBoardDTO,
  VivaWorkspacePayload,
} from "@/lib/viva/types";

interface Props {
  data: VivaWorkspacePayload;
  onRefresh: () => Promise<void>;
}

const BOARD_ROLES = ["Chairman", "Joint Secretary", "Subject Expert"] as const;

export function VivaBoardSimulatorTab({ data, onRefresh }: Props) {
  const [cadreFocus, setCadreFocus] = useState(data.settings.cadre1);
  const [turns, setTurns] = useState<VivaBoardTurnDTO[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<{
    role: "Chairman" | "Joint Secretary" | "Subject Expert";
    question: string;
    critique?: string;
  }>({
    role: OFFLINE_BOARD_QUESTIONS[0].role,
    question: OFFLINE_BOARD_QUESTIONS[0].question,
  });
  const [offlineIdx, setOfflineIdx] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [gazeSeat, setGazeSeat] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [boardMsg, setBoardMsg] = useState<string | null>(null);

  const prompts = buildVivaExternalPrompts(data.settings);

  const handleSubmitTurn = async (useAi: boolean) => {
    if (!answerText.trim()) return;
    const nextTurns: VivaBoardTurnDTO[] = [
      ...turns,
      {
        role: currentQuestion.role,
        question: currentQuestion.question,
        answer: answerText.trim(),
      },
    ];
    setTurns(nextTurns);
    setAnswerText("");

    if (useAi && data.freeAiConfigured) {
      setBusy(true);
      try {
        const res = await fetch("/api/viva/mock-board", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "ai_next_question",
            cadreFocus,
            questionsLog: nextTurns,
          }),
        });
        const json = (await res.json()) as {
          nextTurn?: {
            role: "Chairman" | "Joint Secretary" | "Subject Expert";
            question: string;
            previousCritique?: string;
          };
          error?: string;
        };
        if (res.ok && json.nextTurn) {
          setCurrentQuestion({
            role: json.nextTurn.role,
            question: json.nextTurn.question,
            critique: json.nextTurn.previousCritique,
          });
          setGazeSeat(BOARD_ROLES.indexOf(json.nextTurn.role));
        } else {
          setBoardMsg(json.error ?? "AI board fallback to offline question.");
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    const nextIdx = (offlineIdx + 1) % OFFLINE_BOARD_QUESTIONS.length;
    setOfflineIdx(nextIdx);
    const q = OFFLINE_BOARD_QUESTIONS[nextIdx];
    setCurrentQuestion({ role: q.role, question: q.question });
    setGazeSeat(BOARD_ROLES.indexOf(q.role));
  };

  const handleFinishBoard = async (useAiGrade: boolean) => {
    if (turns.length === 0) return;
    setBusy(true);
    setBoardMsg(null);
    try {
      const res = await fetch("/api/viva/mock-board", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: useAiGrade ? "ai_grade" : "save",
          boardType: useAiGrade ? "ai_3member" : "peer_panel",
          cadreFocus,
          questionsLog: turns,
        }),
      });
      if (res.ok) {
        setTurns([]);
        setBoardMsg("Mock board saved to your Viva history!");
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleVideoAudit = async (
    board: VivaMockBoardDTO,
    field: "videoMutedAuditDone" | "videoAudioAuditDone"
  ) => {
    await fetch(`/api/viva/mock-board/${board.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !board[field] }),
    });
    await onRefresh();
  };

  const deleteBoard = async (id: string) => {
    await fetch(`/api/viva/mock-board/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  const copyPrompt = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* 3-Member BPSC Board Simulator */}
      <section className="card-ink bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111111] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#16A34A]" />
              3-Member BPSC Competency Board Simulator (3-3-3 Gaze)
            </h2>
            <p className="text-xs text-[#52525B]">
              Pause 1 full second before answering. Start 3s at questioner →
              2–4s across other two panelists → return to questioner.
            </p>
          </div>
          <select
            value={cadreFocus}
            onChange={(e) => setCadreFocus(e.target.value)}
            className="border-2 border-[#111111] bg-[#FBFBF8] px-2.5 py-1 text-xs font-bold"
          >
            <option value={data.settings.cadre1}>{data.settings.cadre1}</option>
            <option value={data.settings.cadre2}>{data.settings.cadre2}</option>
            <option value={data.settings.cadre3}>{data.settings.cadre3}</option>
          </select>
        </div>

        {/* 3 Panelist Seats */}
        <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
          {BOARD_ROLES.map((role, idx) => {
            const isSpeaking = currentQuestion.role === role;
            const isGaze = gazeSeat === idx;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setGazeSeat(idx)}
                className={`border-2 p-3 cursor-pointer transition-colors ${
                  isSpeaking
                    ? "border-[#16A34A] bg-[#ECFDF3]"
                    : isGaze
                    ? "border-[#111111] bg-[#FEF3C7]"
                    : "border-[#D4D4CE] bg-[#FBFBF8]"
                }`}
              >
                <div className="font-extrabold text-[#111111]">{role}</div>
                <div className="font-mono text-[10px] text-[#52525B] mt-0.5">
                  {isSpeaking
                    ? "ASKING QUESTION"
                    : isGaze
                    ? "3-3-3 GAZE HERE"
                    : "Tap to shift gaze"}
                </div>
              </button>
            );
          })}
        </div>

        {currentQuestion.critique && (
          <div className="border border-[#D97706] bg-[#FEF3C7] p-2.5 text-xs text-[#78350F]">
            <strong>Panel Critique on Last Answer:</strong>{" "}
            {currentQuestion.critique}
          </div>
        )}

        <div className="border-2 border-[#111111] bg-[#FBFBF8] p-4 space-y-2">
          <div className="font-mono text-[10px] font-bold text-[#16A34A]">
            {currentQuestion.role.toUpperCase()} ASKS (TURN #{turns.length + 1}):
          </div>
          <p className="text-sm font-extrabold text-[#111111]">
            {currentQuestion.question}
          </p>
        </div>

        <textarea
          rows={4}
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          placeholder="Pause 1 second... respond in 30–45s crisp English (Rule of Three: First, Second, Finally — or STAR)..."
          className="input-minimal text-sm"
        />

        {boardMsg && (
          <div className="text-xs font-mono font-bold text-[#16A34A]">
            {boardMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !answerText.trim()}
            onClick={() => void handleSubmitTurn(false)}
            className="btn-outline-ink px-4 py-2 text-xs"
          >
            Submit &amp; Next Curated Q
          </button>
          {data.freeAiConfigured && (
            <button
              type="button"
              disabled={busy || !answerText.trim()}
              onClick={() => void handleSubmitTurn(true)}
              className="btn-emerald-flat px-4 py-2 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busy ? "Panel Thinking..." : "Submit & AI Panel Follow-Up"}
            </button>
          )}
          {turns.length > 0 && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleFinishBoard(false)}
                className="btn-outline-ink px-3 py-2 text-xs ml-auto"
              >
                Save Board ({turns.length} Qs)
              </button>
              {data.freeAiConfigured && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleFinishBoard(true)}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  End &amp; Grade /100
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Diplomatic Recovery Phrases */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-3">
        <h3 className="text-base font-extrabold text-[#111111]">
          High-Composure Diplomatic Recovery Phrases (Never Bluff or Switch)
        </h3>
        <div className="space-y-2 text-xs">
          {DIPLOMATIC_RECOVERY_PHRASES.map((p) => (
            <div
              key={p.situation}
              className="border border-[#D4D4CE] bg-[#FBFBF8] p-3 space-y-1"
            >
              <div className="font-extrabold text-[#111111]">{p.situation}</div>
              <div className="text-[#991B1B]">
                <strong>Avoid:</strong> {p.mistake}
              </div>
              <div className="text-[#14532D] font-semibold">
                <strong>EN:</strong> &ldquo;{p.responseEn}&rdquo;
              </div>
              <div className="font-bangla text-[#15803D]">
                <strong>BN:</strong> &ldquo;{p.responseBn}&rdquo;
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Copy-Paste External AI Voice Prompts */}
      <section className="card-crisp bg-white p-4 sm:p-6 space-y-3">
        <h3 className="text-base font-extrabold text-[#111111]">
          4 Personalized AI Voice Prompts (Copy into ChatGPT GPT-Live-1.2 / Gemini Live)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {prompts.map((pr) => (
            <div
              key={pr.id}
              className="border border-[#111111] bg-[#FBFBF8] p-3 space-y-2"
            >
              <div className="font-extrabold text-[#111111]">{pr.title}</div>
              <p className="text-[11px] text-[#52525B] line-clamp-3">
                {pr.text}
              </p>
              <button
                type="button"
                onClick={() => void copyPrompt(pr.id, pr.text)}
                className="btn-outline-ink px-3 py-1 text-xs"
              >
                <ClipboardCopy className="w-3 h-3" />
                {copiedId === pr.id ? "Copied!" : "Copy Personalized Prompt"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Mock Board History + Forensic Video Self-Audit */}
      {data.mockBoards.length > 0 && (
        <section className="card-crisp bg-white p-4 sm:p-6 space-y-3">
          <h3 className="text-sm font-extrabold text-[#111111] flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-[#16A34A]" />
            Mock Board History &amp; Forensic Video Self-Audit (Muted + Audio)
          </h3>
          <div className="space-y-2 text-xs">
            {data.mockBoards.map((b) => (
              <div
                key={b.id}
                className="border border-[#D4D4CE] bg-[#FBFBF8] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[#111111]">
                    {b.cadreFocus} ({b.boardType}) — {b.questionsLog.length} Qs
                    {b.scores && (
                      <span className="ml-2 bg-[#16A34A] text-white px-1.5 py-0.5 font-mono text-[10px]">
                        {b.scores.total100}/100
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#52525B]">
                    {b.logDate}
                    {b.scores?.gapsToStudy?.length
                      ? ` · Gaps: ${b.scores.gapsToStudy.join(", ")}`
                      : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() =>
                      void toggleVideoAudit(b, "videoMutedAuditDone")
                    }
                    className={`border px-2 py-1 cursor-pointer ${
                      b.videoMutedAuditDone
                        ? "border-[#16A34A] bg-[#ECFDF3] text-[#15803D] font-bold"
                        : "border-[#D4D4CE] bg-white"
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 inline mr-1" />
                    Muted Posture
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleVideoAudit(b, "videoAudioAuditDone")
                    }
                    className={`border px-2 py-1 cursor-pointer ${
                      b.videoAudioAuditDone
                        ? "border-[#16A34A] bg-[#ECFDF3] text-[#15803D] font-bold"
                        : "border-[#D4D4CE] bg-white"
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 inline mr-1" />
                    Audio Pace
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteBoard(b.id)}
                    className="text-[#52525B] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
