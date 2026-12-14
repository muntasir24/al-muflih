"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookMarked,
  Camera,
  CheckCircle2,
  Contrast,
  Crop,
  Eye,
  EyeOff,
  GitBranch,
  Loader2,
  Play,
  PlusCircle,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  OPTION_KEYS,
  evaluateMcqDuplicate,
  formatOptionLabel,
  toBanglaDigits,
  type BookSourceMode,
  type DetectedPageType,
  type DuplicateCompareTarget,
  type ExamTreeNodeDTO,
  type ExtractedMcqDraft,
  type GeminiModelId,
  type InfoGenStyle,
  type ScannedBookPageDTO,
  type SyllabusMcqDTO,
} from "@/lib/exams/types";
import {
  ParallelMcqGroupCard,
  type InlineMcqEditPayload,
} from "./ParallelMcqGroupCard";

function cleanOptionHeading(text: string): string {
  return text.trim().replace(/[.:।\s]+$/, "");
}

/**
 * Deterministic client-side image fingerprint (zero server storage).
 * Uses Web Crypto SHA-256 on HTTPS/localhost, with a 128-bit FNV-1a fallback on LAN HTTP.
 */
async function computeFileContentHash(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  const bytes = new Uint8Array(buf);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= bytes[i] ^ ((i * 31) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `fnv-${bytes.length}-${h1.toString(16).padStart(8, "0")}${h2
    .toString(16)
    .padStart(8, "0")}`;
}

interface McqUploadBankTabProps {
  nodes: ExamTreeNodeDTO[];
  mcqs: SyllabusMcqDTO[];
  scannedPages: ScannedBookPageDTO[];
  todayLogical: string;
  extractModel: GeminiModelId;
  explainModel: GeminiModelId;
  infoQuestionCount: number;
  infoStyle: InfoGenStyle;
  onRefresh: () => Promise<void>;
  onStartDrill: (
    nodeId: string | null,
    mode: "mistakes" | "smart_mix" | "all",
    mcqIds?: string[],
    label?: string
  ) => void;
}

interface QueuedImage {
  id: string;
  name: string;
  imageHash: string;
  file: File;
  previewUrl: string;
  rotation: 0 | 90 | 180 | 270;
  enhanceContrast: boolean;
  trimMargins: boolean;
  status: "queued" | "extracting" | "done" | "error" | "skipped_duplicate";
  alreadyScannedRecord?: ScannedBookPageDTO | null;
  allowRescan?: boolean;
  pageAlreadyScannedWarning?: {
    pageNumber: number;
    mcqCount: number;
    scannedDate: string;
  } | null;
  extractedCount?: number;
  detectedPage?: number | null;
  detectedPageType?: DetectedPageType;
  errorMsg?: string;
}

/**
 * Client-side image processor (zero server storage):
 * Applies optional rotation, 5% margin trim, high-contrast B&W Bangla conjunct boost,
 * and resizes to max 1600px JPEG before sending base64 to Gemini.
 */
async function processImageForGemini(
  imgItem: QueuedImage
): Promise<{ mimeType: string; base64Data: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(imgItem.file);
    img.onload = () => {
      try {
        URL.revokeObjectURL(url);
        const trimRatio = imgItem.trimMargins ? 0.05 : 0;
        const sx = Math.round(img.width * trimRatio);
        const sy = Math.round(img.height * trimRatio);
        const sw = Math.max(100, img.width - sx * 2);
        const sh = Math.max(100, img.height - sy * 2);

        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        const dw = Math.max(1, Math.round(sw * scale));
        const dh = Math.max(1, Math.round(sh * scale));

        const rotated = imgItem.rotation === 90 || imgItem.rotation === 270;
        const canvas = document.createElement("canvas");
        canvas.width = rotated ? dh : dw;
        canvas.height = rotated ? dw : dh;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable.");

        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((imgItem.rotation * Math.PI) / 180);
        ctx.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();

        if (imgItem.enhanceContrast) {
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imageData.data;
          const contrast = 1.45;
          const intercept = 128 * (1 - contrast);
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const boosted = Math.max(0, Math.min(255, lum * contrast + intercept));
            d[i] = boosted;
            d[i + 1] = boosted;
            d[i + 2] = boosted;
          }
          ctx.putImageData(imageData, 0, 0);
        }

        const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
        const base64Data = dataUrl.split(",")[1] ?? "";
        resolve({ mimeType: "image/jpeg", base64Data });
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image."));
    };
    img.src = url;
  });
}

export function McqUploadBankTab({
  nodes,
  mcqs,
  scannedPages,
  todayLogical,
  extractModel,
  explainModel,
  infoQuestionCount,
  infoStyle,
  onRefresh,
  onStartDrill,
}: McqUploadBankTabProps) {
  const [bookSource, setBookSource] = useState<BookSourceMode>("bcs_digest");

  const [queuedImages, setQueuedImages] = useState<QueuedImage[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [extractBanner, setExtractBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Extracted/generated drafts awaiting review & save
  const [drafts, setDrafts] = useState<ExtractedMcqDraft[]>([]);
  const [selectedDraftIds, setSelectedDraftIds] = useState<Set<string>>(new Set());
  const [savingDrafts, setSavingDrafts] = useState(false);

  // Saved Bank filters & Parallel Universe state
  const [bankFilterNodeId, setBankFilterNodeId] = useState<string>("all");
  const [bankSourceFilter, setBankSourceFilter] = useState<
    "all" | "extracted" | "ai_generated"
  >("all");
  const [bankSearch, setBankSearch] = useState("");
  const [hideBankAnswers, setHideBankAnswers] = useState(false);
  const [busyMcqId, setBusyMcqId] = useState<string | null>(null);
  const [parallelBusyId, setParallelBusyId] = useState<string | null>(null);
  const [aiFixNotice, setAiFixNotice] = useState<Record<string, string>>({});
  const [lastSavedIds, setLastSavedIds] = useState<string[]>([]);
  const [lastSavedNodeIds, setLastSavedNodeIds] = useState<string[]>([]);
  const [markingChapterDone, setMarkingChapterDone] = useState(false);
  const [chapterMarkedMsg, setChapterMarkedMsg] = useState<string | null>(null);
  const [enrichingBatch, setEnrichingBatch] = useState(false);
  const [enrichProgress, setEnrichProgress] = useState<{ done: number; total: number } | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);
  const [practiceResetNonce, setPracticeResetNonce] = useState(0);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const breadcrumbMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const n of nodes) {
      const parts: string[] = [];
      let cur: ExamTreeNodeDTO | undefined = n;
      let guard = 0;
      while (cur && guard < 6) {
        parts.unshift(cur.title);
        cur = cur.parentId ? nodeMap.get(cur.parentId) : undefined;
        guard += 1;
      }
      map.set(n.id, parts.join(" › "));
    }
    return map;
  }, [nodes, nodeMap]);

  const topicOptions = useMemo(() => {
    const parentIds = new Set(
      nodes.map((n) => n.parentId).filter((id): id is string => Boolean(id))
    );
    const referencedIds = new Set<string>([
      ...drafts.map((d) => d.suggestedNodeId),
      ...mcqs.map((m) => m.nodeId),
    ]);
    const SUBJECT_ORDER: Record<string, number> = {
      bangla: 1,
      english: 2,
      gk: 3,
      math: 4,
      academic: 5,
      departmental: 6,
      other: 7,
    };

    return nodes
      .filter((n) => !parentIds.has(n.id) || n.mcqCount > 0 || referencedIds.has(n.id))
      .sort((a, b) => {
        const sa = SUBJECT_ORDER[a.subjectCode] ?? 99;
        const sb = SUBJECT_ORDER[b.subjectCode] ?? 99;
        if (sa !== sb) return sa - sb;
        return a.sortOrder - b.sortOrder;
      })
      .map((n) => ({
        id: n.id,
        label: breadcrumbMap.get(n.id) ?? n.title,
        bookPage: n.bookPage,
        mcqCount: n.mcqCount,
      }));
  }, [nodes, drafts, mcqs, breadcrumbMap]);

  const scannedByHash = useMemo(
    () => new Map(scannedPages.map((p) => [p.imageHash, p])),
    [scannedPages]
  );

  const bcsCoverage = useMemo(() => {
    const pageMap = new Map<number, ScannedBookPageDTO>();
    let todayCount = 0;
    for (const p of scannedPages) {
      if (p.scannedDate === todayLogical) todayCount += 1;
      if (p.bookSource === "bcs_digest" && p.pageNumber != null) {
        const prev = pageMap.get(p.pageNumber);
        if (!prev || p.mcqCount > prev.mcqCount) {
          pageMap.set(p.pageNumber, p);
        }
      }
    }
    const pages = Array.from(pageMap.values()).sort(
      (a, b) => (a.pageNumber ?? 0) - (b.pageNumber ?? 0)
    );
    const maxPage = pages.length > 0 ? pages[pages.length - 1].pageNumber ?? 0 : 0;

    // Find weakest scanned chapter (accuracy < 75% with attempts > 0)
    const statsByNode = new Map<string, { att: number; wrong: number }>();
    for (const m of mcqs) {
      if (m.timesAttempted <= 0) continue;
      const prev = statsByNode.get(m.nodeId) ?? { att: 0, wrong: 0 };
      prev.att += m.timesAttempted;
      prev.wrong += m.timesWrong;
      statsByNode.set(m.nodeId, prev);
    }
    let weakestNode: { nodeId: string; title: string; accuracy: number } | null = null;
    for (const [nid, st] of statsByNode.entries()) {
      const acc = Math.max(0, Math.round(((st.att - st.wrong) / st.att) * 100));
      if (acc < 75 && (!weakestNode || acc < weakestNode.accuracy)) {
        weakestNode = {
          nodeId: nid,
          title: nodeMap.get(nid)?.title ?? "Chapter",
          accuracy: acc,
        };
      }
    }

    return { pages, maxPage, todayCount, weakestNode };
  }, [scannedPages, todayLogical, mcqs, nodeMap]);

  const releaseAllImages = () => {
    setQueuedImages((prev) => {
      prev.forEach((i) => URL.revokeObjectURL(i.previewUrl));
      return [];
    });
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const slotsLeft = Math.max(0, 5 - queuedImages.length);
    const incoming = Array.from(fileList).slice(0, slotsLeft);
    const existingHashes = new Set(queuedImages.map((q) => q.imageHash));
    const created: QueuedImage[] = [];
    let skippedInQueue = 0;

    for (let i = 0; i < incoming.length; i++) {
      const file = incoming[i];
      const imageHash = await computeFileContentHash(file);
      if (existingHashes.has(imageHash)) {
        skippedInQueue += 1;
        continue;
      }
      existingHashes.add(imageHash);
      const prevRecord = scannedByHash.get(imageHash) ?? null;

      created.push({
        id: `img-${Date.now()}-${i}`,
        name: file.name || `Page ${queuedImages.length + created.length + 1}`,
        imageHash,
        file,
        previewUrl: URL.createObjectURL(file),
        rotation: 0,
        enhanceContrast: false,
        trimMargins: false,
        status: prevRecord ? "skipped_duplicate" : "queued",
        alreadyScannedRecord: prevRecord,
        allowRescan: false,
        detectedPage: prevRecord?.pageNumber ?? null,
      });
    }

    if (skippedInQueue > 0) {
      setExtractBanner(
        `Skipped ${skippedInQueue} duplicate photo(s) already in your queue (0 API calls).`
      );
    }
    if (created.length > 0) {
      setQueuedImages((prev) => [...prev, ...created].slice(0, 5));
    }
  };

  const updateQueuedImage = (id: string, patch: Partial<QueuedImage>) => {
    setQueuedImages((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeQueuedImage = (id: string) => {
    setQueuedImages((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const tagDuplicates = (
    incoming: ExtractedMcqDraft[],
    currentDrafts: ExtractedMcqDraft[]
  ): ExtractedMcqDraft[] => {
    const comparePool: DuplicateCompareTarget[] = [
      ...mcqs.map((m) => ({
        questionText: m.questionText,
        correctAnswerText: m.options[m.correctOption] ?? null,
        bookSolutionMd: m.bookSolutionMd ?? null,
      })),
      ...currentDrafts.map((d) => ({
        questionText: d.questionText,
        correctAnswerText: d.options[d.correctOption] ?? null,
        bookSolutionMd: d.bookSolutionMd ?? null,
      })),
    ];

    return incoming.map((draft) => {
      const check = evaluateMcqDuplicate(
        {
          questionText: draft.questionText,
          correctAnswerText: draft.options[draft.correctOption] ?? null,
          bookSolutionMd: draft.bookSolutionMd ?? null,
        },
        comparePool
      );
      // Preserve higher score if server already flagged a match
      if (
        draft.duplicateScore &&
        (!check.isDuplicate || draft.duplicateScore >= check.score)
      ) {
        return draft;
      }
      return {
        ...draft,
        duplicateScore: check.isDuplicate ? check.score : undefined,
        duplicateReason: check.isDuplicate ? check.reason : null,
        duplicateOfQuestion: check.isDuplicate ? check.matchedQuestion : null,
      };
    });
  };

  /**
   * 1-Page-at-a-Time Sequential Extraction / Info-to-MCQ Generation (paced for Free API)
   * Enforces 4-layer re-upload duplicate protection before & after calling Gemini.
   */
  const handleExtract = async () => {
    if (queuedImages.length === 0) {
      setErrorMsg("Capture a book page or upload at least one screenshot first.");
      return;
    }

    const runnableImages = queuedImages.filter(
      (img) => !(img.alreadyScannedRecord && !img.allowRescan)
    );
    if (runnableImages.length === 0) {
      setExtractBanner(
        "All queued page(s) were already scanned before — 0 Free API calls spent. Click 'Force Re-scan' on a card only if you intentionally want to re-read it."
      );
      return;
    }

    setExtracting(true);
    setErrorMsg(null);
    setExtractBanner(null);

    const total = runnableImages.length;
    let completed = 0;
    let totalFound = 0;
    let infoPagesCount = 0;
    let serverSkippedPages = 0;
    const detectedPages: number[] = [];
    const collectedDrafts: ExtractedMcqDraft[] = [];

    const runSinglePage = async (item: QueuedImage, pageIdx: number) => {
      updateQueuedImage(item.id, { status: "extracting", errorMsg: undefined });
      setProgressText(
        `Processing Page ${pageIdx + 1}/${total} (${totalFound} MCQs ready)…`
      );
      try {
        const processed = await processImageForGemini(item);
        const excludePool = Array.from(
          new Set([
            ...drafts.map((d) => d.questionText),
            ...collectedDrafts.map((d) => d.questionText),
            ...mcqs.slice(0, 20).map((m) => m.questionText),
          ])
        ).slice(0, 40);

        const res = await fetch("/api/exams/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            images: [processed],
            imageHash: item.imageHash,
            fileName: item.name,
            forceRescan: Boolean(item.allowRescan),
            bookSource,
            captureMode: "auto",
            infoQuestionCount,
            infoStyle,
            excludeQuestions: excludePool,
            model: extractModel,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          alreadyScanned?: boolean;
          existingPage?: {
            pageNumber: number | null;
            mcqCount: number;
            scannedDate: string;
            nodeId: string | null;
            fileName: string | null;
          };
          pageAlreadyScanned?: {
            pageNumber: number;
            mcqCount: number;
            scannedDate: string;
          } | null;
          mcqs?: ExtractedMcqDraft[];
          detectedPageType?: DetectedPageType;
          detectedPageNumber?: number | null;
        };

        if (!res.ok || !data.ok) {
          throw new Error(data.error ?? "Processing failed on this page.");
        }

        if (data.alreadyScanned && data.existingPage) {
          serverSkippedPages += 1;
          updateQueuedImage(item.id, {
            status: "skipped_duplicate",
            detectedPage: data.existingPage.pageNumber ?? null,
            alreadyScannedRecord: {
              id: `srv-${item.id}`,
              bookSource,
              pageNumber: data.existingPage.pageNumber ?? null,
              imageHash: item.imageHash,
              fileName: data.existingPage.fileName ?? item.name,
              nodeId: data.existingPage.nodeId ?? null,
              mcqCount: data.existingPage.mcqCount,
              scannedDate: data.existingPage.scannedDate,
              createdAt: data.existingPage.scannedDate,
            },
          });
          return;
        }

        const stamped = (data.mcqs ?? []).map((m) => ({
          ...m,
          sourceImageHash: item.imageHash,
          sourcePageNumber: data.detectedPageNumber ?? null,
        }));
        const pageMcqs = tagDuplicates(stamped, [...drafts, ...collectedDrafts]);

        collectedDrafts.push(...pageMcqs);
        totalFound += pageMcqs.length;
        if (data.detectedPageNumber) detectedPages.push(data.detectedPageNumber);
        if (
          data.detectedPageType === "info_page" ||
          data.detectedPageType === "mixed_page"
        ) {
          infoPagesCount += 1;
        }

        updateQueuedImage(item.id, {
          status: "done",
          extractedCount: (item.extractedCount ?? 0) + pageMcqs.length,
          detectedPage: data.detectedPageNumber ?? null,
          detectedPageType: data.detectedPageType ?? "mcq_page",
          pageAlreadyScannedWarning: data.pageAlreadyScanned ?? null,
        });
      } catch (e) {
        updateQueuedImage(item.id, {
          status: "error",
          errorMsg: e instanceof Error ? e.message : "Page failed",
        });
      } finally {
        completed += 1;
        setProgressText(
          `Completed ${completed}/${total} page(s) • ${totalFound} MCQs ready`
        );
      }
    };

    try {
      for (let idx = 0; idx < runnableImages.length; idx++) {
        await runSinglePage(runnableImages[idx], idx);
        if (idx + 1 < runnableImages.length) {
          await new Promise((r) => setTimeout(r, 1200));
        }
      }

      if (collectedDrafts.length > 0) {
        setDrafts((prev) => [...collectedDrafts, ...prev]);
        setSelectedDraftIds((prev) => {
          const next = new Set(prev);
          for (const d of collectedDrafts) {
            if (!d.duplicateScore) next.add(d.tempId);
          }
          return next;
        });

        const dupCount = collectedDrafts.filter((d) => d.duplicateScore).length;
        const pageStr =
          detectedPages.length > 0
            ? ` • Pages: ${detectedPages.map((p) => `p.${p}`).join(", ")}`
            : "";
        const modeStr =
          infoPagesCount > 0 ? ` (${infoPagesCount} info page → AI-Generated)` : "";
        const dupStr =
          dupCount > 0 ? ` • ${dupCount} repeat/paraphrase duplicate(s) unchecked` : "";
        setExtractBanner(
          `Ready: ${collectedDrafts.length} MCQs${modeStr}${pageStr}${dupStr} (Free API $0 • Zero server image storage)`
        );
      } else if (serverSkippedPages > 0) {
        setExtractBanner(
          `Skipped ${serverSkippedPages} already-scanned page(s) — 0 Free API calls wasted.`
        );
      } else {
        setErrorMsg(
          "No MCQs produced. Try enabling Bangla Boost, rotating, or switching Page Mode."
        );
      }

      await onRefresh();
    } finally {
      setExtracting(false);
      setProgressText(null);
    }
  };

  /**
   * Generate additional non-repeating MCQs from an already-staged Info Page before discarding the photo.
   */
  const handleGenerateMoreForPage = async (item: QueuedImage, count = 5) => {
    if (extracting) return;
    setExtracting(true);
    setErrorMsg(null);
    updateQueuedImage(item.id, { status: "extracting" });
    setProgressText(`Generating ${count} more unique MCQs from ${item.name}…`);

    try {
      const processed = await processImageForGemini(item);
      const excludeQuestions = [
        ...drafts.map((d) => d.questionText),
        ...mcqs.slice(0, 20).map((m) => m.questionText),
      ].slice(0, 35);

      const res = await fetch("/api/exams/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: [processed],
          bookSource,
          forceRescan: true,
          captureMode: "info_generate",
          infoQuestionCount: count,
          infoStyle,
          excludeQuestions,
          model: extractModel,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        mcqs?: ExtractedMcqDraft[];
        detectedPageNumber?: number | null;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Could not generate more MCQs.");
      }

      const stamped = (data.mcqs ?? []).map((m) => ({
        ...m,
        sourceImageHash: item.imageHash,
        sourcePageNumber: data.detectedPageNumber ?? item.detectedPage ?? null,
      }));
      const fresh = tagDuplicates(stamped, drafts);
      setDrafts((prev) => [...fresh, ...prev]);
      setSelectedDraftIds((prev) => {
        const next = new Set(prev);
        for (const d of fresh) {
          if (!d.duplicateScore) next.add(d.tempId);
        }
        return next;
      });
      updateQueuedImage(item.id, {
        status: "done",
        extractedCount: (item.extractedCount ?? 0) + fresh.length,
        detectedPage: data.detectedPageNumber ?? item.detectedPage ?? null,
        detectedPageType: "info_page",
      });
      setExtractBanner(
        `Generated +${fresh.length} more unique MCQs from ${item.name} (Free API $0).`
      );
      await onRefresh();
    } catch (e) {
      updateQueuedImage(item.id, {
        status: "error",
        errorMsg: e instanceof Error ? e.message : "Failed",
      });
      setErrorMsg(e instanceof Error ? e.message : "Failed to generate more MCQs.");
    } finally {
      setExtracting(false);
      setProgressText(null);
    }
  };

  const handleSaveSelectedDrafts = async () => {
    const chosen = drafts.filter((d) => selectedDraftIds.has(d.tempId));
    if (chosen.length === 0) return;

    setSavingDrafts(true);
    setErrorMsg(null);
    try {
      const scannedPagesMeta = queuedImages
        .filter((img) => img.status === "done")
        .map((img) => {
          const matchingChosen = chosen.filter(
            (d) => d.sourceImageHash === img.imageHash
          );
          return {
            imageHash: img.imageHash,
            bookSource,
            pageNumber: img.detectedPage ?? null,
            fileName: img.name,
            nodeId: matchingChosen[0]?.suggestedNodeId ?? chosen[0]?.suggestedNodeId ?? null,
            mcqCount: matchingChosen.length || img.extractedCount || 0,
          };
        });

      const res = await fetch("/api/exams/mcqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: chosen.map((d) => ({
            nodeId: d.suggestedNodeId,
            bookSource,
            sourceType: d.sourceType,
            yieldTier: d.yieldTier,
            language: d.language,
            questionText: d.questionText,
            options: d.options,
            correctOption: d.correctOption,
            examTag: d.examTag,
            referenceSource: d.referenceSource,
            bookSolutionMd: d.bookSolutionMd,
            explanation: d.explanation ?? null,
            forceSave: Boolean(d.duplicateScore),
          })),
          scannedPagesMeta,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        inserted?: number;
        insertedIds?: string[];
        skipped?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Failed to save MCQs.");
      }

      const savedIds = new Set(chosen.map((c) => c.tempId));
      const savedNodes = Array.from(
        new Set(chosen.map((c) => c.suggestedNodeId).filter(Boolean))
      );
      const remaining = drafts.filter((d) => !savedIds.has(d.tempId));
      setDrafts(remaining);
      setSelectedDraftIds(new Set());
      if (remaining.length === 0) {
        releaseAllImages();
      }
      setLastSavedIds(Array.isArray(data.insertedIds) ? data.insertedIds : []);
      setLastSavedNodeIds(savedNodes);
      setChapterMarkedMsg(null);
      setExtractBanner(
        `Saved ${data.inserted ?? 0} MCQ(s) with বিস্তারিত ব্যাখ্যা & 360° Wrong Options${
          data.skipped
            ? ` (${data.skipped} duplicate${data.skipped === 1 ? "" : "s"} skipped)`
            : ""
        }.`
      );
      await onRefresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to save MCQs.");
    } finally {
      setSavingDrafts(false);
    }
  };

  const handleSaveInlineEdit = async (
    id: string,
    payload: InlineMcqEditPayload
  ) => {
    setBusyMcqId(id);
    try {
      const res = await fetch(`/api/exams/mcqs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionText: payload.questionText,
          options: payload.options,
          correctOption: payload.correctOption,
          examTag: payload.examTag || null,
          referenceSource: payload.referenceSource || null,
        }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setBusyMcqId(null);
    }
  };

  const handleAiFix = async (id: string) => {
    setBusyMcqId(id);
    try {
      const res = await fetch(`/api/exams/mcqs/${id}/ai-fix`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: explainModel }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        changeNote?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        setAiFixNotice((prev) => ({
          ...prev,
          [id]: data.changeNote ?? "Verified & fixed by Gemini.",
        }));
        await onRefresh();
      } else {
        setErrorMsg(data.error ?? "AI Fix failed.");
      }
    } finally {
      setBusyMcqId(null);
    }
  };

  const handleExplainMcq = async (id: string, force = false) => {
    setBusyMcqId(id);
    try {
      const res = await fetch(`/api/exams/mcqs/${id}/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: explainModel, force }),
      });
      if (res.ok) {
        await onRefresh();
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(data.error ?? "Could not enrich explanation.");
      }
    } finally {
      setBusyMcqId(null);
    }
  };

  const handleGenerateParallelForOne = async (id: string) => {
    setParallelBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/exams/mcqs/${id}/parallel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: explainModel }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        insertedParallelCount?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Failed to generate Parallel Universe MCQs.");
      }
      setExtractBanner(
        `Added +${data.insertedParallelCount ?? 0} প্যারালাল প্রশ্ন (Q-১..Q-৫) with বিস্তারিত ব্যাখ্যা & Google/Wiki verification.`
      );
      await onRefresh();
    } catch (e) {
      setErrorMsg(
        e instanceof Error ? e.message : "Failed to generate Parallel Universe MCQs."
      );
    } finally {
      setParallelBusyId(null);
    }
  };

  const handleBatchParallelSaved = async () => {
    if (lastSavedIds.length === 0 || enrichingBatch) return;
    setEnrichingBatch(true);
    setEnrichProgress({ done: 0, total: lastSavedIds.length });
    const queue = [...lastSavedIds];
    let done = 0;
    let totalParallelAdded = 0;

    try {
      while (queue.length > 0) {
        const nextId = queue.shift();
        if (!nextId) break;
        try {
          const res = await fetch(`/api/exams/mcqs/${nextId}/parallel`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: explainModel }),
          });
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            insertedParallelCount?: number;
          };
          if (res.ok && data.ok) {
            totalParallelAdded += data.insertedParallelCount ?? 0;
          }
        } catch {
          // continue batch even if one item hits transient error
        }
        done += 1;
        setEnrichProgress({ done, total: lastSavedIds.length });
        if (queue.length > 0) {
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
      setExtractBanner(
        `Enriched ${lastSavedIds.length} Core MCQ(s) & added +${totalParallelAdded} প্যারালাল প্রশ্ন with Maps, References & 360° ব্যাখ্যা.`
      );
      setLastSavedIds([]);
      await onRefresh();
    } finally {
      setEnrichingBatch(false);
      setEnrichProgress(null);
    }
  };

  const handleMarkChaptersRead = async () => {
    if (lastSavedNodeIds.length === 0 || markingChapterDone) return;
    setMarkingChapterDone(true);
    try {
      for (const nodeId of lastSavedNodeIds) {
        await fetch(`/api/syllabus/nodes/${nodeId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "completed" }),
        });
      }
      const names = lastSavedNodeIds
        .map((id) => nodeMap.get(id)?.title)
        .filter(Boolean)
        .join(", ");
      setChapterMarkedMsg(`Marked Done in Syllabus: ${names}`);
      await onRefresh();
    } finally {
      setMarkingChapterDone(false);
    }
  };

  const handleDeleteMcq = async (id: string) => {
    setBusyMcqId(id);
    try {
      const res = await fetch(`/api/exams/mcqs/${id}`, { method: "DELETE" });
      if (res.ok) await onRefresh();
    } finally {
      setBusyMcqId(null);
    }
  };

  const handleResetAllExamData = async () => {
    if (resettingAll) return;
    setResettingAll(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/exams/reset", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Failed to reset MCQ bank.");
      }
      setDrafts([]);
      setSelectedDraftIds(new Set());
      setLastSavedIds([]);
      setLastSavedNodeIds([]);
      setChapterMarkedMsg(null);
      releaseAllImages();
      setConfirmResetAll(false);
      setPracticeResetNonce((n) => n + 1);
      setExtractBanner(
        "All MCQs, Exam Attempts, Mistakes & Scanned Pages have been deleted from Neon DB (Syllabus & Ibadah untouched)."
      );
      await onRefresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to reset MCQ bank.");
    } finally {
      setResettingAll(false);
    }
  };

  const aiGenCount = useMemo(
    () => mcqs.filter((m) => m.sourceType === "ai_generated").length,
    [mcqs]
  );

  const filteredBank = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    return mcqs.filter((m) => {
      if (bankFilterNodeId !== "all" && m.nodeId !== bankFilterNodeId) return false;
      if (bankSourceFilter !== "all" && m.sourceType !== bankSourceFilter) return false;
      if (!q) return true;
      return (
        m.questionText.toLowerCase().includes(q) ||
        m.options.a.toLowerCase().includes(q) ||
        m.options.b.toLowerCase().includes(q) ||
        m.options.c.toLowerCase().includes(q) ||
        m.options.d.toLowerCase().includes(q) ||
        (m.examTag ?? "").toLowerCase().includes(q) ||
        (m.referenceSource ?? "").toLowerCase().includes(q)
      );
    });
  }, [mcqs, bankFilterNodeId, bankSourceFilter, bankSearch]);

  const groupedBank = useMemo(() => {
    const visibleIds = new Set(filteredBank.map((m) => m.id));
    const childrenByParent = new Map<string, SyllabusMcqDTO[]>();
    const cores: SyllabusMcqDTO[] = [];

    for (const m of filteredBank) {
      if (m.parentMcqId && visibleIds.has(m.parentMcqId)) {
        const arr = childrenByParent.get(m.parentMcqId) ?? [];
        arr.push(m);
        childrenByParent.set(m.parentMcqId, arr);
      } else {
        cores.push(m);
      }
    }

    return cores.map((core) => ({
      core,
      parallels: (childrenByParent.get(core.id) ?? []).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      ),
    }));
  }, [filteredBank]);

  return (
    <div className="space-y-6">
      {/* Full-Width Zero-Storage Scanner: Supports Both Printed MCQs & Info-to-MCQ Pages */}
      <section className="rounded-xl border-2 border-[#111111] bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
              Zero-Storage Book Scanner — Printed MCQs &amp; Info-to-MCQ Generator
            </h2>
            <p className="mt-0.5 text-xs text-[#555555]">
              Upload printed MCQ pages OR digest info tables (like p.489, p.493) — auto-routed by page number with source proof.
            </p>
          </div>
          <span className="border border-[#111111] bg-[#FEF9C3] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#111111]">
            JSON Only • 0 Bytes Image Stored
          </span>
        </div>

        {/* Row 1: Book Source Selector */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setBookSource("bcs_digest")}
            className={`border-2 p-3 text-left transition ${
              bookSource === "bcs_digest"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111] hover:border-[#111111]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                <BookMarked className="h-4 w-4" />
                BCS Preli Digest (Auto Page-Matched)
              </span>
              {bookSource === "bcs_digest" && (
                <span className="bg-[#16A34A] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  ACTIVE
                </span>
              )}
            </div>
            <p
              className={`mt-1 text-[11px] ${
                bookSource === "bcs_digest" ? "text-[#D4D4CE]" : "text-[#555555]"
              }`}
            >
              Reads footer page number (e.g. ৩৩১, ৪৮৯, ৪৯৩) &amp; breaks multi-topic page ties automatically.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setBookSource("other_book")}
            className={`border-2 p-3 text-left transition ${
              bookSource === "other_book"
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#D4D4CE] bg-[#FBFBF8] text-[#111111] hover:border-[#111111]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                <Sparkles className="h-4 w-4" />
                Other Book / Job Solution (Smart Route)
              </span>
              {bookSource === "other_book" && (
                <span className="bg-[#16A34A] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  ACTIVE
                </span>
              )}
            </div>
            <p
              className={`mt-1 text-[11px] ${
                bookSource === "other_book" ? "text-[#D4D4CE]" : "text-[#555555]"
              }`}
            >
              Auto-routes mixed-subject pages (Bangla, English, ICT, Math) &amp; captures printed Solution boxes.
            </p>
          </button>
        </div>

        {/* BCS Digest Page Coverage Map & Continue-Reading Strip */}
        {(bcsCoverage.pages.length > 0 || bcsCoverage.todayCount > 0) && (
          <div className="mt-4 rounded-xl border border-[#1E296B]/30 bg-[#FAF9F5] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[11px] font-bold text-[#1E296B]">
                BCS Digest Coverage: {bcsCoverage.pages.length} page
                {bcsCoverage.pages.length === 1 ? "" : "s"} banked
                {bcsCoverage.todayCount > 0
                  ? ` • ${bcsCoverage.todayCount} today`
                  : ""}
                {bcsCoverage.maxPage > 0
                  ? ` • Last: p.${bcsCoverage.maxPage} → Next: p.${bcsCoverage.maxPage + 1}`
                  : ""}
              </div>
              {bcsCoverage.weakestNode && (
                <button
                  type="button"
                  onClick={() =>
                    onStartDrill(
                      bcsCoverage.weakestNode!.nodeId,
                      "smart_mix",
                      undefined,
                      `Weak Chapter: ${bcsCoverage.weakestNode!.title}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-[#DC2626] bg-[#FEF2F2] px-2.5 py-1 font-mono text-[10px] font-bold text-[#991B1B] hover:bg-[#FEE2E2]"
                >
                  Weak: {bcsCoverage.weakestNode.title} ({bcsCoverage.weakestNode.accuracy}%) • Drill →
                </button>
              )}
            </div>
            {bcsCoverage.pages.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {bcsCoverage.pages.slice(-14).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (p.nodeId) setBankFilterNodeId(p.nodeId);
                    }}
                    title={`Scanned ${p.scannedDate} (${p.mcqCount} MCQs)`}
                    className="rounded-md border border-[#16A34A]/50 bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#14532D] hover:border-[#111111]"
                  >
                    p.{p.pageNumber} ✓ ({p.mcqCount})
                  </button>
                ))}
                {bcsCoverage.pages.length > 14 && (
                  <span className="px-1.5 py-0.5 font-mono text-[10px] text-[#555555]">
                    +{bcsCoverage.pages.length - 14} earlier
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Camera + Multi-Screenshot Dropzone */}
        <div className="mt-4 border-2 border-dashed border-[#111111] bg-[#FBFBF8] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#111111] sm:text-sm">
                Attach up to 5 Book Pages or Screenshots ({queuedImages.length}/5)
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-[#555555]">
                1 page at a time (Free API paced) • Rotate &amp; Bangla Boost • Info pages support &ldquo;Generate More&rdquo;
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={queuedImages.length >= 5 || extracting}
                className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#111111] px-3 py-2 text-xs font-bold text-white hover:bg-[#222222] disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" />
                Camera Scan
              </button>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                disabled={queuedImages.length >= 5 || extracting}
                className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-2 text-xs font-bold text-[#111111] hover:bg-[#F4F4EE] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Screenshots
              </button>
              {queuedImages.length > 0 && (
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={extracting}
                  className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60"
                >
                  {extracting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Process {queuedImages.length} Page{queuedImages.length > 1 ? "s" : ""}
                </button>
              )}
            </div>
          </div>

          {/* Pre-Scan Thumbnail Queue */}
          {queuedImages.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {queuedImages.map((img, i) => (
                <div
                  key={img.id}
                  className="border border-[#111111] bg-white p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-bold text-[#111111]">
                      Page {i + 1}: {img.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeQueuedImage(img.id)}
                      disabled={extracting}
                      className="text-[#666666] hover:text-[#DC2626]"
                      title="Remove page"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="relative mt-2 flex h-32 items-center justify-center overflow-hidden border border-[#E5E5E0] bg-[#FBFBF8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      style={{
                        transform: `rotate(${img.rotation}deg) scale(${
                          img.trimMargins ? 1.1 : 1
                        })`,
                        filter: img.enhanceContrast
                          ? "grayscale(100%) contrast(150%)"
                          : "none",
                      }}
                      className="max-h-full max-w-full object-contain transition"
                    />
                    {img.status === "extracting" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 font-mono text-xs font-bold text-white">
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                        Reading…
                      </div>
                    )}
                    {img.status === "skipped_duplicate" && img.alreadyScannedRecord && (
                      <div className="absolute inset-x-1.5 bottom-1.5 rounded border border-[#D97706] bg-[#FFFBEB]/95 px-2 py-1 font-mono text-[10px] font-bold text-[#92400E]">
                        Already Scanned (
                        {img.alreadyScannedRecord.pageNumber
                          ? `p.${img.alreadyScannedRecord.pageNumber}`
                          : img.alreadyScannedRecord.scannedDate}
                        {" • "}
                        {img.alreadyScannedRecord.mcqCount} MCQs) — 0 API calls
                      </div>
                    )}
                    {img.status === "done" && (
                      <div className="absolute bottom-1 right-1 border border-[#111111] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#14532D]">
                        ✓ {img.extractedCount}{" "}
                        {img.detectedPageType === "mixed_page"
                          ? "Mixed"
                          : img.detectedPageType === "info_page"
                            ? "AI-Gen"
                            : "MCQs"}
                        {img.detectedPage ? ` (p.${img.detectedPage})` : ""}
                      </div>
                    )}
                    {img.status === "error" && (
                      <div className="absolute bottom-1 right-1 border border-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#991B1B]">
                        Failed
                      </div>
                    )}
                  </div>

                  {img.pageAlreadyScannedWarning && (
                    <div className="mt-2 rounded border border-[#D97706] bg-[#FFFBEB] px-2 py-1 font-mono text-[10px] font-semibold text-[#92400E]">
                      p.{img.pageAlreadyScannedWarning.pageNumber} was scanned on{" "}
                      {img.pageAlreadyScannedWarning.scannedDate} — repeats auto-unchecked
                    </div>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {img.status === "skipped_duplicate" && (
                      <button
                        type="button"
                        disabled={extracting}
                        onClick={() =>
                          updateQueuedImage(img.id, {
                            status: "queued",
                            allowRescan: true,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#D97706] bg-[#FFFBEB] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#92400E] hover:bg-[#FEF3C7]"
                      >
                        Force Re-scan
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={extracting}
                      onClick={() =>
                        updateQueuedImage(img.id, {
                          rotation: (((img.rotation + 90) % 360) as
                            | 0
                            | 90
                            | 180
                            | 270),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4D4CE] bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#111111] hover:border-[#111111]"
                    >
                      <RotateCw className="h-3 w-3" />
                      {img.rotation}°
                    </button>
                    <button
                      type="button"
                      disabled={extracting}
                      onClick={() =>
                        updateQueuedImage(img.id, {
                          enhanceContrast: !img.enhanceContrast,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-semibold ${
                        img.enhanceContrast
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#D4D4CE] bg-white text-[#111111] hover:border-[#111111]"
                      }`}
                    >
                      <Contrast className="h-3 w-3" />
                      Bangla Boost
                    </button>
                    <button
                      type="button"
                      disabled={extracting}
                      onClick={() =>
                        updateQueuedImage(img.id, {
                          trimMargins: !img.trimMargins,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-semibold ${
                        img.trimMargins
                          ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                          : "border-[#D4D4CE] bg-white text-[#111111] hover:border-[#111111]"
                      }`}
                    >
                      <Crop className="h-3 w-3" />
                      Trim 5%
                    </button>
                  </div>

                  {/* Optional secondary Hard/Trap Drill Generator */}
                  {img.status === "done" && (
                    <div className="mt-2.5 flex border-t border-[#ECECE6] pt-2.5">
                      <button
                        type="button"
                        disabled={extracting}
                        onClick={() => handleGenerateMoreForPage(img, 5)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D97706] bg-[#FFFBEB] px-3 py-2 font-mono text-[11px] font-bold text-[#92400E] transition-colors hover:bg-[#FEF3C7] disabled:opacity-50"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        +5 Hard/Trap Qs from Info
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {progressText && (
            <div className="mt-3 flex items-center gap-2 border border-[#111111] bg-[#111111] px-3 py-2 font-mono text-xs font-semibold text-white">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FACC15]" />
              <span>{progressText}</span>
            </div>
          )}
        </div>

        {extractBanner && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-[#16A34A] bg-[#DCFCE7] px-3 py-2.5 text-xs font-semibold text-[#14532D]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{extractBanner}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {lastSavedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onStartDrill(
                      lastSavedNodeIds[0] ?? null,
                      "all",
                      lastSavedIds,
                      `Just Saved Page (${lastSavedIds.length} Qs)`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#111111] bg-[#16A34A] px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-[#15803D]"
                >
                  <Play className="h-3.5 w-3.5" />
                  Give Exam on These {lastSavedIds.length} Qs →
                </button>
              )}
              {lastSavedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleBatchParallelSaved}
                  disabled={enrichingBatch}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E296B] bg-[#1E296B] px-2.5 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-[#172054] disabled:opacity-60"
                >
                  <GitBranch className="h-3.5 w-3.5 text-[#FACC15]" />
                  {enrichingBatch && enrichProgress
                    ? `প্যারালাল ${enrichProgress.done}/${enrichProgress.total} (Search + ব্যাখ্যা)...`
                    : `+ প্যারালাল প্রশ্ন + Search ব্যাখ্যা (${lastSavedIds.length})`}
                </button>
              )}
              {lastSavedNodeIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleMarkChaptersRead}
                  disabled={markingChapterDone}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#111111] bg-[#FACC15] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#111111] hover:bg-[#FDE047] disabled:opacity-60"
                >
                  {markingChapterDone ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Mark Chapter Read ✓
                </button>
              )}
            </div>
          </div>
        )}

        {chapterMarkedMsg && (
          <div className="mt-2 flex items-center gap-2 border border-[#16A34A] bg-[#ECFDF3] px-3 py-2 font-mono text-xs font-bold text-[#15803D]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{chapterMarkedMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 flex items-center gap-2 border border-[#DC2626] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </section>

      {/* Extracted & Generated Drafts Staging Area */}
      {drafts.length > 0 && (
        <section className="rounded-xl border-2 border-[#111111] bg-[#FAF9F5] p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#DFDDD2] pb-3.5">
            <div>
              <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#111111]">
                Review Ready MCQs ({selectedDraftIds.size}/{drafts.length} Selected)
              </h3>
              <p className="mt-0.5 font-mono text-[11px] text-[#555555]">
                Auto-routed via page number / AI topic. Near-duplicates are unchecked automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrafts([]);
                  setSelectedDraftIds(new Set());
                  releaseAllImages();
                }}
                className="rounded-lg border border-[#111111] bg-white px-3 py-2 font-mono text-xs font-semibold text-[#111111] hover:bg-[#F4F4EE]"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={handleSaveSelectedDrafts}
                disabled={savingDrafts || selectedDraftIds.size === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#111111] bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-50"
              >
                {savingDrafts ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save {selectedDraftIds.size} to Neon DB
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {drafts.map((d, idx) => {
              const checked = selectedDraftIds.has(d.tempId);
              const isDup = Boolean(d.duplicateScore);
              const isBn = d.language === "bn";
              const wrongKeys = OPTION_KEYS.filter((k) => k !== d.correctOption);

              return (
                <div
                  key={d.tempId}
                  className={`rounded-xl border-2 p-4 sm:p-5 space-y-3.5 shadow-sm ${
                    isDup
                      ? "border-[#D97706] bg-[#FFFBEB]"
                      : "border-[#1E296B] bg-white"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <label className="inline-flex cursor-pointer flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold text-[#111111]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedDraftIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(d.tempId)) next.delete(d.tempId);
                            else next.add(d.tempId);
                            return next;
                          })
                        }
                        className="h-4 w-4 accent-[#1E296B]"
                      />
                      <span className="rounded-full bg-[#1E296B] px-2.5 py-0.5 text-[10px] font-bold text-white font-bangla">
                        {isBn
                          ? `মূল প্রশ্ন ${toBanglaDigits(idx + 1)}`
                          : `CORE #${idx + 1}`}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                          d.yieldTier === "must_know"
                            ? "border-[#B45309] bg-[#FEF3C7] text-[#92400E]"
                            : "border-[#16A34A] bg-[#DCFCE7] text-[#14532D]"
                        }`}
                      >
                        {d.yieldTier === "must_know" ? "MUST-KNOW" : "HIGH-YIELD"}
                      </span>
                      {(d.examTag || d.referenceSource) && (
                        <span className="rounded-full border border-[#B45309] bg-[#FFFBEB] px-2.5 py-0.5 text-[10px] font-bold text-[#9A3412] font-bangla">
                          {d.examTag || d.referenceSource}
                        </span>
                      )}
                      {d.suggestedReason && (
                        <span className="rounded-md border border-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 text-[10px] text-[#14532D]">
                          {d.suggestedReason}
                        </span>
                      )}
                      {isDup && (
                        <span className="rounded-md border border-[#D97706] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                          {d.duplicateReason === "exact"
                            ? "Exact Repeat"
                            : d.duplicateReason === "same_answer_paraphrase"
                              ? "Paraphrase Dup"
                              : d.duplicateReason === "same_source_fact"
                                ? "Same Fact Dup"
                                : `Similar ${Math.round((d.duplicateScore ?? 0) * 100)}%`}
                        </span>
                      )}
                    </label>

                    <select
                      value={d.suggestedNodeId}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((x) =>
                            x.tempId === d.tempId
                              ? { ...x, suggestedNodeId: e.target.value }
                              : x
                          )
                        )
                      }
                      className="w-full sm:w-auto sm:max-w-md rounded-lg border border-[#1E296B] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#111111]"
                    >
                      {topicOptions.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                          {t.bookPage ? ` (p.${t.bookPage})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p
                    className={`text-[15px] sm:text-[17px] font-bold leading-relaxed text-[#111111] ${
                      isBn ? "font-bangla" : ""
                    }`}
                  >
                    {d.questionText}
                  </p>

                  <div
                    className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
                      isBn ? "font-bangla" : ""
                    }`}
                  >
                    {OPTION_KEYS.map((k) => {
                      const isCorrect = d.correctOption === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() =>
                            setDrafts((prev) =>
                              prev.map((x) =>
                                x.tempId === d.tempId
                                  ? { ...x, correctOption: k }
                                  : x
                              )
                            )
                          }
                          className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] sm:text-sm leading-snug transition-colors ${
                            isCorrect
                              ? "border-[#16A34A] bg-[#DCFCE7] font-bold text-[#14532D]"
                              : "border-[#E5E5E0] bg-[#FAF9F5] text-[#111111] hover:border-[#1E296B]"
                          }`}
                        >
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                              isCorrect
                                ? "border-[#16A34A] bg-[#16A34A] text-white"
                                : "border-[#1E296B] bg-white text-[#1E296B]"
                            }`}
                          >
                            {formatOptionLabel(k, d.language)}
                          </span>
                          <span>{d.options[k]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Draft Explanation + All 3 Wrong Options Preview */}
                  {(d.explanation || d.bookSolutionMd || d.referenceSource) && (
                    <div
                      className={`space-y-2.5 rounded-xl border border-[#DFDDD2] bg-[#F3F2EC] p-3.5 sm:p-4 text-[13px] sm:text-sm leading-[1.7] ${
                        isBn ? "font-bangla" : ""
                      }`}
                    >
                      <p className="text-[#1F2937]">
                        <span className="font-bold text-[#9A3412]">ব্যাখ্যা: </span>
                        {d.explanation?.concept || d.bookSolutionMd}
                      </p>

                      {d.referenceSource && (
                        <div>
                          <span className="inline-block rounded-md border border-[#E2D9C8] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A3412]">
                            Ref: {d.referenceSource}
                          </span>
                        </div>
                      )}

                      {d.explanation?.whyOthersWrong && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 border-t border-[#E4E2D8] pt-2.5 text-xs leading-relaxed text-[#374151]">
                          {wrongKeys.map((wk) => {
                            const reason = d.explanation?.whyOthersWrong?.[wk];
                            if (!reason) return null;
                            return (
                              <div
                                key={`${d.tempId}-${wk}`}
                                className="rounded-lg border border-[#FECACA]/70 bg-[#FFFBFB] px-3 py-2.5"
                              >
                                <span className="font-bold text-[#B91C1C]">
                                  {formatOptionLabel(wk, d.language)}){" "}
                                  {cleanOptionHeading(d.options[wk])}:{" "}
                                </span>
                                <span>{reason}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Saved MCQ Bank — প্যারালাল ইউনিভার্স Editorial Sheet */}
      <section className="rounded-xl border-2 border-[#1E296B] bg-white p-4 sm:p-6">
        <div className="border-b-2 border-[#1E296B] pb-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#9A3412]">
                SURESHOT LAST HOUR REVISION BANK
              </div>
              <h3 className="font-bangla text-xl sm:text-2xl font-extrabold text-[#1E296B]">
                প্যারালাল ইউনিভার্স{" "}
                <span className="font-mono text-xs font-bold text-[#52525B]">
                  ({groupedBank.length} Clusters · {filteredBank.length} Total MCQs)
                </span>
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mcqs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPracticeResetNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4CE] bg-white px-3 py-2 font-mono text-[11px] font-bold text-[#111111] hover:border-[#111111]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Picks
                </button>
              )}

              <button
                type="button"
                onClick={() => setHideBankAnswers((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-[11px] font-bold ${
                  hideBankAnswers
                    ? "border-[#111111] bg-[#FACC15] text-[#111111]"
                    : "border-[#1E296B] bg-[#FAF9F5] text-[#1E296B]"
                }`}
              >
                {hideBankAnswers ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
                {hideBankAnswers ? "উত্তর ও ব্যাখ্যা দেখান" : "উত্তর ও ব্যাখ্যা লুকান"}
              </button>

              {(mcqs.length > 0 || scannedPages.length > 0) && (
                <button
                  type="button"
                  onClick={() => setConfirmResetAll((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-3 py-2 font-mono text-[11px] font-bold text-[#991B1B] hover:bg-[#FEE2E2]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Reset All MCQs
                </button>
              )}
            </div>
          </div>

          {confirmResetAll && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[#991B1B]">
                Delete ALL {mcqs.length} MCQs, exam attempts, mistakes &amp; scanned page records from Neon DB? (Syllabus &amp; Ibadah stay safe)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={resettingAll}
                  onClick={handleResetAllExamData}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#991B1B] bg-[#DC2626] px-3 py-1 font-mono text-[11px] font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                >
                  {resettingAll && <Loader2 className="h-3 w-3 animate-spin" />}
                  Yes, Reset Exam DB
                </button>
                <button
                  type="button"
                  disabled={resettingAll}
                  onClick={() => setConfirmResetAll(false)}
                  className="rounded-md border border-[#111111] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#111111]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              {(
                [
                  { id: "all", label: `All (${mcqs.length})` },
                  {
                    id: "extracted",
                    label: `Printed (${mcqs.length - aiGenCount})`,
                  },
                  { id: "ai_generated", label: `AI-Gen (${aiGenCount})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBankSourceFilter(f.id)}
                  className={`rounded-md border px-2.5 py-1 font-bold ${
                    bankSourceFilter === f.id
                      ? "border-[#1E296B] bg-[#1E296B] text-white"
                      : "border-[#D4D4CE] bg-[#FAF9F5] text-[#111111]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <select
                value={bankFilterNodeId}
                onChange={(e) => setBankFilterNodeId(e.target.value)}
                className="w-full sm:w-auto sm:max-w-[260px] rounded-lg border border-[#1E296B] bg-white px-2.5 py-2 font-mono text-xs text-[#111111]"
              >
                <option value="all">All Topics ({mcqs.length})</option>
                {topicOptions
                  .filter((t) => t.mcqCount > 0)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} ({t.mcqCount})
                    </option>
                  ))}
              </select>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#666666]" />
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Search MCQs or ref…"
                  className="w-full rounded-lg border border-[#1E296B] bg-white py-2 pl-8 pr-2.5 font-mono text-xs text-[#111111]"
                />
              </div>
            </div>
          </div>
        </div>

        {groupedBank.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs text-[#666666]">
            No MCQs match this filter. Upload a printed MCQ page, digest info page, or mixed page above.
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {groupedBank.slice(0, 50).map(({ core, parallels }, idx) => (
              <ParallelMcqGroupCard
                key={`${core.id}-${practiceResetNonce}`}
                core={core}
                parallels={parallels}
                coreIndex={idx}
                nodeBreadcrumb={
                  breadcrumbMap.get(core.nodeId) ??
                  nodeMap.get(core.nodeId)?.title ??
                  "Syllabus Topic"
                }
                hideAnswers={hideBankAnswers}
                busyMcqId={busyMcqId}
                parallelBusyId={parallelBusyId}
                aiFixNotice={aiFixNotice}
                onSaveEdit={handleSaveInlineEdit}
                onAiFix={handleAiFix}
                onExplain={handleExplainMcq}
                onGenerateParallel={handleGenerateParallelForOne}
                onDelete={handleDeleteMcq}
              />
            ))}
          </div>
        )}
      </section>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t-2 border-[#111111] bg-white px-3 py-2.5 md:hidden">
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          disabled={queuedImages.length >= 5 || extracting}
          className="flex flex-1 items-center justify-center gap-1.5 border border-[#111111] bg-[#111111] py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          <Camera className="h-4 w-4" />
          Scan
        </button>
        {queuedImages.length > 0 && drafts.length === 0 ? (
          <button
            type="button"
            onClick={handleExtract}
            disabled={extracting}
            className="flex flex-1 items-center justify-center gap-1.5 border border-[#111111] bg-[#16A34A] py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {extracting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Process ({queuedImages.length})
          </button>
        ) : drafts.length > 0 ? (
          <button
            type="button"
            onClick={handleSaveSelectedDrafts}
            disabled={savingDrafts || selectedDraftIds.size === 0}
            className="flex flex-1 items-center justify-center gap-1.5 border border-[#111111] bg-[#16A34A] py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save ({selectedDraftIds.size})
          </button>
        ) : (
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-1.5 border border-[#111111] bg-white py-2 text-xs font-bold text-[#111111]"
          >
            <Upload className="h-4 w-4" />
            Upload
          </button>
        )}
      </div>
    </div>
  );
}
