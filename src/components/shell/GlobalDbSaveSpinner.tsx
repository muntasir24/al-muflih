"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { CenteredGlobalSpinner } from "@/components/ui/AlMuflihSpinner";
import { useUiLanguage } from "@/components/shell/LanguageProvider";

type BusyStatus = "idle" | "busy" | "error";

function getRequestInfo(
  input: RequestInfo | URL,
  init?: RequestInit
): { tracked: boolean; isMutation: boolean } {
  const method = (
    init?.method ??
    (input instanceof Request ? input.method : "GET")
  ).toUpperCase();

  const isMutation =
    method === "POST" ||
    method === "PATCH" ||
    method === "PUT" ||
    method === "DELETE";

  const rawUrl =
    typeof input === "string"
      ? input
      : input instanceof URL
      ? input.pathname
      : input.url;

  let pathname = rawUrl;
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
    try {
      pathname = new URL(rawUrl).pathname;
    } catch {
      pathname = rawUrl;
    }
  }

  if (
    pathname.startsWith("/api/") &&
    !pathname.startsWith("/api/auth/") &&
    pathname !== "/api/health"
  ) {
    return { tracked: true, isMutation };
  }

  if (isMutation) {
    const headers = init?.headers;
    if (headers) {
      if (headers instanceof Headers) {
        if (headers.has("next-action")) return { tracked: true, isMutation: true };
      } else if (Array.isArray(headers)) {
        if (headers.some(([k]) => k.toLowerCase() === "next-action")) {
          return { tracked: true, isMutation: true };
        }
      } else if (
        Object.keys(headers).some((k) => k.toLowerCase() === "next-action")
      ) {
        return { tracked: true, isMutation: true };
      }
    }
  }

  return { tracked: false, isMutation };
}

/**
 * Global centered circular spinner for every app data fetch (`GET`) and
 * database save (`POST`/`PATCH`/`PUT`/`DELETE` API routes & Server Actions).
 * Also marks routes dirty after any mutation so client router cache (`staleTimes`)
 * stays fast on normal browsing AND always fresh when navigating after a write.
 */
export function GlobalDbSaveSpinner() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang } = useUiLanguage();
  const isEn = lang === "en";
  const [status, setStatus] = useState<BusyStatus>("idle");
  const inFlightRef = useRef(0);
  const hadMutationErrorRef = useRef(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathnameRef = useRef(pathname);
  const dirtyAfterMutationRef = useRef(false);
  const mutatedOnPathRef = useRef<string | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (
      dirtyAfterMutationRef.current &&
      mutatedOnPathRef.current !== pathname
    ) {
      dirtyAfterMutationRef.current = false;
      mutatedOnPathRef.current = null;
      router.refresh();
    }
  }, [pathname, router]);

  useEffect(() => {
    const originalFetch = window.fetch.bind(window);

    const wrappedFetch: typeof window.fetch = async (input, init) => {
      const { tracked, isMutation } = getRequestInfo(input, init);
      if (!tracked) {
        return originalFetch(input, init);
      }

      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }

      inFlightRef.current += 1;
      setStatus("busy");

      try {
        const res = await originalFetch(input, init);
        if (isMutation) {
          if (!res.ok) {
            hadMutationErrorRef.current = true;
          } else {
            dirtyAfterMutationRef.current = true;
            mutatedOnPathRef.current = pathnameRef.current;
          }
        }
        return res;
      } catch (err) {
        if (isMutation) {
          hadMutationErrorRef.current = true;
        }
        throw err;
      } finally {
        inFlightRef.current = Math.max(0, inFlightRef.current - 1);
        if (inFlightRef.current === 0) {
          const failed = hadMutationErrorRef.current;
          hadMutationErrorRef.current = false;
          if (failed) {
            setStatus("error");
            hideTimerRef.current = setTimeout(() => setStatus("idle"), 1800);
          } else {
            setStatus("idle");
          }
        }
      }
    };

    window.fetch = wrappedFetch;

    return () => {
      window.fetch = originalFetch;
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, []);

  if (status === "idle") return null;

  if (status === "error") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 py-2 rounded-full bg-[#FEF2F2]/95 text-[#B91C1C] shadow-md text-xs font-semibold inline-flex items-center gap-2 font-bangla"
      >
        <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
        <span>{isEn ? "Save failed — please retry" : "সেভ ব্যর্থ হয়েছে"}</span>
      </div>
    );
  }

  return <CenteredGlobalSpinner label="Loading data..." />;
}
