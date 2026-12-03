"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ActivityScoreDTO,
  IbadahLogDTO,
  IbadahPatchPayload,
} from "./types";

export type SyncStatus = "idle" | "pending" | "saving" | "saved" | "error";

interface UseIbadahSyncOptions {
  initialLog: IbadahLogDTO;
  onScoreUpdated?: (
    score: ActivityScoreDTO,
    muminunStats: { yesCount: number; noCount: number; answeredCount: number },
    lastSadaqahDate?: string | null
  ) => void;
}

function applyOptimisticPatch(
  prev: IbadahLogDTO,
  patch: Omit<IbadahPatchPayload, "logDate">
): IbadahLogDTO {
  const next: IbadahLogDTO = { ...prev };

  if (patch.hijriDate !== undefined) next.hijriDate = patch.hijriDate;
  if (patch.dayMode !== undefined) next.dayMode = patch.dayMode;

  if (patch.markAllFiveStatus) {
    next.fajr = patch.markAllFiveStatus;
    next.dhuhr = patch.markAllFiveStatus;
    next.asr = patch.markAllFiveStatus;
    next.maghrib = patch.markAllFiveStatus;
    next.isha = patch.markAllFiveStatus;
  }
  if (patch.fajr !== undefined) next.fajr = patch.fajr;
  if (patch.dhuhr !== undefined) next.dhuhr = patch.dhuhr;
  if (patch.asr !== undefined) next.asr = patch.asr;
  if (patch.maghrib !== undefined) next.maghrib = patch.maghrib;
  if (patch.isha !== undefined) next.isha = patch.isha;

  if (patch.tahajjudDone !== undefined) next.tahajjudDone = patch.tahajjudDone;
  if (patch.surahMulk !== undefined) next.surahMulk = patch.surahMulk;
  if (patch.surahMuminun !== undefined) next.surahMuminun = patch.surahMuminun;
  if (patch.baqarahLast2 !== undefined) next.baqarahLast2 = patch.baqarahLast2;

  if (patch.dailyItemsCompleted) {
    next.dailyItemsCompleted = {
      ...prev.dailyItemsCompleted,
      ...patch.dailyItemsCompleted,
    };
  }

  if (patch.muminunAudit) {
    next.muminunAudit = {
      ...prev.muminunAudit,
      ...patch.muminunAudit,
    };
  }

  if (patch.fastingType !== undefined) next.fastingType = patch.fastingType;

  if (patch.jumuahChecklist) {
    next.jumuahChecklist = {
      ...(prev.jumuahChecklist ?? {}),
      ...patch.jumuahChecklist,
    };
  }

  if (patch.bedtime !== undefined) next.bedtime = patch.bedtime;
  if (patch.wakeupTime !== undefined) next.wakeupTime = patch.wakeupTime;
  if (patch.zeroDayTag !== undefined) next.zeroDayTag = patch.zeroDayTag;

  return next;
}

function mergePendingPatch(
  existing: Omit<IbadahPatchPayload, "logDate"> | null,
  incoming: Omit<IbadahPatchPayload, "logDate">
): Omit<IbadahPatchPayload, "logDate"> {
  if (!existing) return { ...incoming };

  const merged: Omit<IbadahPatchPayload, "logDate"> = {
    ...existing,
    ...incoming,
  };

  if (existing.dailyItemsCompleted || incoming.dailyItemsCompleted) {
    merged.dailyItemsCompleted = {
      ...(existing.dailyItemsCompleted ?? {}),
      ...(incoming.dailyItemsCompleted ?? {}),
    };
  }

  if (existing.muminunAudit || incoming.muminunAudit) {
    merged.muminunAudit = {
      ...(existing.muminunAudit ?? {}),
      ...(incoming.muminunAudit ?? {}),
    };
  }

  if (existing.jumuahChecklist || incoming.jumuahChecklist) {
    merged.jumuahChecklist = {
      ...(existing.jumuahChecklist ?? {}),
      ...(incoming.jumuahChecklist ?? {}),
    };
  }

  return merged;
}

export function useIbadahSync({
  initialLog,
  onScoreUpdated,
}: UseIbadahSyncOptions) {
  const [log, setLog] = useState<IbadahLogDTO>(initialLog);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeDateRef = useRef(initialLog.logDate);
  const pendingRef = useRef<Omit<IbadahPatchPayload, "logDate"> | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const onScoreUpdatedRef = useRef(onScoreUpdated);

  useEffect(() => {
    onScoreUpdatedRef.current = onScoreUpdated;
  }, [onScoreUpdated]);

  const flushNow = useCallback(async (useKeepalive = false) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (inFlightRef.current && !useKeepalive) return;
    if (!pendingRef.current) return;

    inFlightRef.current = true;

    try {
      while (pendingRef.current) {
        const patch = pendingRef.current;
        pendingRef.current = null;
        const logDate = activeDateRef.current;

        if (!useKeepalive) {
          setSyncStatus("saving");
          setErrorMessage(null);
        }

        try {
          const res = await fetch("/api/ibadah/log", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ logDate, ...patch }),
            keepalive: useKeepalive,
          });

          if (!res.ok) {
            const errJson = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(errJson.error || `Save failed (${res.status})`);
          }

          const data = (await res.json()) as {
            log: IbadahLogDTO;
            activityScore: ActivityScoreDTO;
            muminunStats?: {
              yesCount: number;
              noCount: number;
              answeredCount: number;
            };
            lastSadaqahDate?: string | null;
          };

          if (activeDateRef.current === logDate && !pendingRef.current) {
            setLog(data.log);
          }

          if (data.activityScore && onScoreUpdatedRef.current) {
            onScoreUpdatedRef.current(
              data.activityScore,
              data.muminunStats ?? { yesCount: 0, noCount: 0, answeredCount: 0 },
              data.lastSadaqahDate
            );
          }

          if (useKeepalive) break;
        } catch (err) {
          pendingRef.current = mergePendingPatch(patch, pendingRef.current ?? {});
          setSyncStatus("error");
          setErrorMessage(
            err instanceof Error ? err.message : "Network error while saving."
          );
          return;
        }
      }

      if (!useKeepalive) {
        setSyncStatus("saved");
      }
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const queuePatch = useCallback(
    (patch: Omit<IbadahPatchPayload, "logDate">, debounceMs = 180) => {
      setLog((prev) => applyOptimisticPatch(prev, patch));
      pendingRef.current = mergePendingPatch(pendingRef.current, patch);
      setSyncStatus((prev) => (prev === "saving" ? "saving" : "pending"));

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        void flushNow(false);
      }, debounceMs);
    },
    [flushNow]
  );

  const replaceActiveLog = useCallback(
    (nextLog: IbadahLogDTO) => {
      if (pendingRef.current) {
        void flushNow(true);
      }
      activeDateRef.current = nextLog.logDate;
      pendingRef.current = null;
      setLog(nextLog);
      setSyncStatus("idle");
      setErrorMessage(null);
    },
    [flushNow]
  );

  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === "hidden" && pendingRef.current) {
        void flushNow(true);
      }
    }
    function handlePageHide() {
      if (pendingRef.current) {
        void flushNow(true);
      }
    }
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handlePageHide);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [flushNow]);

  return {
    log,
    syncStatus,
    errorMessage,
    queuePatch,
    flushNow,
    replaceActiveLog,
  };
}
