"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2, Printer, X } from "lucide-react";
import { MERIDIAN_92E_X_PCT, getBaseMapSpec } from "@/lib/bcs/maps-catalog";
import type {
  BaseMapCode,
  MapLabelLanguage,
  OverlayCode,
} from "@/lib/bcs/maps-types";

interface MapReferenceViewerProps {
  mapCode: BaseMapCode;
  overlayCode?: OverlayCode | null;
  labelLanguage?: MapLabelLanguage;
  onChangeLabelLanguage?: (lang: MapLabelLanguage) => void;
  compact?: boolean;
}

type ScaffoldOverlayMode = "clean" | "four_dots" | "light_grid";

export function MapReferenceViewer({
  mapCode,
  overlayCode = null,
  labelLanguage = "bn",
  onChangeLabelLanguage,
  compact = false,
}: MapReferenceViewerProps) {
  const spec = getBaseMapSpec(mapCode);
  const isPortrait = spec.orientation === "portrait_6x8";

  const [useSecondaryImage, setUseSecondaryImage] = useState(false);
  const [scaffold, setScaffold] = useState<ScaffoldOverlayMode>("clean");
  const [show92EGuide, setShow92EGuide] = useState(mapCode === "M1");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [localLang, setLocalLang] = useState<MapLabelLanguage>(labelLanguage);

  const activeLang = onChangeLabelLanguage ? labelLanguage : localLang;
  const isBn = activeLang === "bn";

  const activeImageUrl =
    useSecondaryImage && spec.secondaryImageUrl
      ? spec.secondaryImageUrl
      : spec.referenceImageUrl;

  function setLangChoice(next: MapLabelLanguage) {
    if (onChangeLabelLanguage) onChangeLabelLanguage(next);
    else setLocalLang(next);
  }

  function openExactSizePrintSheet() {
    const wCm = isPortrait ? "6cm" : "8cm";
    const hCm = isPortrait ? "8cm" : "6cm";
    const absUrl = `${window.location.origin}${activeImageUrl}`;
    const win = window.open("", "_blank", "width=560,height=680");
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>${spec.code} Reference Overlay (${wCm} × ${hCm})</title>
      <style>
        body { font-family: system-ui, sans-serif; margin: 24px; color: #111; }
        .box { width: ${wCm}; height: ${hCm}; border: 2px solid #111; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #fff; }
        .box img { width: 100%; height: 100%; object-fit: contain; display: block; }
        .m92 { position: absolute; top: 0; bottom: 0; left: ${MERIDIAN_92E_X_PCT}%; border-left: 1.5px dashed #16A34A; pointer-events: none; }
        .meta { font-size: 11px; margin-top: 8px; max-width: ${wCm}; line-height: 1.4; }
        @media print { button { display: none; } }
      </style></head><body>
      <button onclick="window.print()">Print Exact ${wCm} × ${hCm} Master</button>
      <h3 style="margin:10px 0 6px;font-size:13px;">${spec.code} — ${spec.nameEn} (${spec.boxSizeCm})</h3>
      <div class="box">
        <img src="${absUrl}" alt="${spec.nameEn}" />
        ${spec.code === "M1" ? '<div class="m92"></div>' : ""}
      </div>
      <p class="meta">Lay clear plastic/OHP sheet or butter paper over this exact ${wCm} × ${hCm} box and trace once with a fine marker to make your Clear Check Sheet.</p>
      </body></html>`);
    win.document.close();
  }

  return (
    <div className="border-2 border-[#111111] bg-white p-3 space-y-2.5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-2 py-0.5 bg-[#111111] text-[#4ADE80] font-mono text-[10px] font-bold">
            {spec.code} · {spec.boxSizeCm}
          </span>

          {spec.secondaryImageUrl && (
            <div className="inline-flex border border-[#111111] text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setUseSecondaryImage(false)}
                className={`px-2 py-0.5 cursor-pointer ${
                  !useSecondaryImage
                    ? "bg-[#16A34A] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                {isBn ? "খালি ম্যাপ" : "Blank Outline"}
              </button>
              <button
                type="button"
                onClick={() => setUseSecondaryImage(true)}
                className={`px-2 py-0.5 cursor-pointer ${
                  useSecondaryImage
                    ? "bg-[#16A34A] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                {isBn
                  ? spec.secondaryImageLabelBn ?? "৮ বিভাগ"
                  : spec.secondaryImageLabelEn ?? "Divisions"}
              </button>
            </div>
          )}

          {(["clean", "four_dots", "light_grid"] as const).map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => setScaffold(sc)}
              className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                scaffold === sc
                  ? "bg-[#ECFDF3] border-[#16A34A] text-[#15803D]"
                  : "bg-white border-[#D4D4CE] text-[#52525B]"
              }`}
            >
              {sc === "clean"
                ? "Clean"
                : sc === "four_dots"
                ? "4 Dots"
                : "Days 1–2 Grid"}
            </button>
          ))}

          {spec.code === "M1" && (
            <button
              type="button"
              onClick={() => setShow92EGuide((v) => !v)}
              className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                show92EGuide
                  ? "bg-[#DCFCE7] border-[#16A34A] text-[#15803D]"
                  : "bg-white border-[#D4D4CE] text-[#52525B]"
              }`}
            >
              92°E + Bhanga
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex border border-[#111111] text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setLangChoice("bn")}
              className={`px-2 py-0.5 font-bangla cursor-pointer ${
                isBn ? "bg-[#111111] text-white" : "bg-white text-[#111111]"
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setLangChoice("en")}
              className={`px-2 py-0.5 font-mono cursor-pointer ${
                !isBn ? "bg-[#111111] text-white" : "bg-white text-[#111111]"
              }`}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            title="Zoom reference image"
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold border border-[#111111] bg-white hover:bg-[#111111] hover:text-white cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Zoom</span>
          </button>
          <button
            type="button"
            onClick={openExactSizePrintSheet}
            title={`Print exact ${spec.boxSizeCm} box to trace your Clear Check Sheet`}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold border border-[#111111] bg-[#FFFDF0] hover:bg-[#111111] hover:text-white cursor-pointer"
          >
            <Printer className="w-3 h-3" />
            <span>Print {spec.boxSizeCm} Check Sheet</span>
          </button>
        </div>
      </div>

      <p className="text-[11px] text-[#52525B] font-bangla leading-snug">
        💡 Click the image to zoom. Click{" "}
        <strong>Print {spec.boxSizeCm} Check Sheet</strong> once, trace onto
        clear plastic/butter paper, and lay it over your notebook sketch to check
        proportions.{" "}
        <span className="text-[#111111]">
          (ছবি বড় করতে ক্লিক করুন •{" "}
          <strong>Print Check Sheet</strong> একবার প্রিন্ট করে স্বচ্ছ
          পলিথিন/বাটার পেপারে এঁকে রাখুন)।
        </span>
      </p>

      {/* Real Reference Image Frame with Optional Guides */}
      <div
        onClick={() => setZoomOpen(true)}
        className={`relative mx-auto bg-white border-2 border-[#111111] overflow-hidden cursor-zoom-in ${
          compact
            ? isPortrait
              ? "max-w-[270px]"
              : "max-w-[350px]"
            : isPortrait
            ? "max-w-[340px]"
            : "max-w-[460px]"
        }`}
      >
        <Image
          src={activeImageUrl}
          alt={isBn ? spec.referenceCaptionBn : spec.referenceCaptionEn}
          width={900}
          height={700}
          unoptimized
          className="w-full h-auto max-h-[380px] object-contain block"
        />

        {/* Days 1-2 Light Scaffold Grid */}
        {scaffold === "light_grid" && (
          <div className="absolute inset-0 pointer-events-none grid grid-cols-4 grid-rows-4">
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} className="border border-dashed border-[#64748B]/40" />
            ))}
          </div>
        )}

        {/* Days 3-4 Four Corner Dots */}
        {scaffold === "four_dots" && (
          <div className="absolute inset-0 pointer-events-none">
            <span className="absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
            <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
            <span className="absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
            <span className="absolute bottom-2 right-2 w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
          </div>
        )}

        {/* M1 Fixed 92°E Meridian & Bhanga Crosshair Overlay */}
        {spec.code === "M1" && show92EGuide && (
          <div className="absolute inset-0 pointer-events-none">
            <div
              className="absolute top-0 bottom-0 border-l-2 border-dashed border-[#16A34A]"
              style={{ left: `${MERIDIAN_92E_X_PCT}%` }}
            >
              <span className="absolute top-1 -left-12 px-1 bg-white/90 text-[9px] font-mono font-extrabold text-[#15803D] border border-[#16A34A]">
                92°E
              </span>
            </div>
            <div
              className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#DC2626] bg-[#FEF2F2]/70"
              style={{ left: "42.5%", top: "51.6%" }}
              title="Bhanga 23.5°N × 90°E"
            />
          </div>
        )}

        {overlayCode && (
          <div className="absolute bottom-1.5 left-1.5 px-2 py-0.5 bg-[#111111]/90 text-[#4ADE80] font-mono text-[10px] font-bold">
            + OVERLAY {overlayCode}
          </div>
        )}
      </div>

      {/* Reference Source & Single-Language Exam Labels */}
      <div className="text-xs space-y-1 bg-[#FBFBF8] border border-[#E4E4DF] p-2.5 font-bangla">
        <div className="text-[10px] font-mono text-[#52525B]">
          {isBn ? spec.referenceCaptionBn : spec.referenceCaptionEn}
        </div>
        <div className="font-bold text-[#111111]">
          {isBn ? spec.analyticalCaptionBn : spec.analyticalCaptionEn}
        </div>
        <div className="text-[11px] text-[#111111]">
          <strong>{isBn ? "৫–৭টি লেবেল:" : "5–7 Labels:"}</strong>{" "}
          {(isBn ? spec.examLabelsBn : spec.examLabelsEn).join(" · ")}
        </div>
        <div className="text-[11px] text-[#52525B]">
          <strong>{isBn ? "উত্তরে লিখুন:" : "Prose Anchor:"}</strong>{" "}
          {isBn ? spec.proseAnchorBn : spec.proseAnchorEn}
        </div>
      </div>

      {/* Zoom Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="bg-white border-2 border-[#111111] max-w-4xl w-full max-h-[90vh] flex flex-col p-3 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E4E4DF] pb-2">
              <span className="font-mono text-xs font-extrabold text-[#111111]">
                {spec.code} — {isBn ? spec.nameBn : spec.nameEn}
              </span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="p-1 border border-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto flex items-center justify-center bg-[#FBFBF8] p-2">
              <Image
                src={activeImageUrl}
                alt={isBn ? spec.referenceCaptionBn : spec.referenceCaptionEn}
                width={1400}
                height={1100}
                unoptimized
                className="max-h-[76vh] w-auto h-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
