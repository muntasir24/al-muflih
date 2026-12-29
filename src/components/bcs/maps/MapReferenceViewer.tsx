"use client";

import { useState } from "react";
import Image from "next/image";
import { Globe, Maximize2, Printer, X } from "lucide-react";
import { MAP_GEO_GUIDES, getBaseMapSpec } from "@/lib/bcs/maps-catalog";
import type {
  BaseMapCode,
  MapGeoGuideSpec,
  MapGeoLine,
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

function getLineStrokeClass(kind: MapGeoLine["kind"]): {
  border: string;
  badge: string;
} {
  if (kind === "tropic") {
    return {
      border: "border-[#DC2626] border-dashed",
      badge: "bg-[#FEF2F2]/95 text-[#B91C1C] border-[#DC2626]",
    };
  }
  if (kind === "equator") {
    return {
      border: "border-[#2563EB] border-solid",
      badge: "bg-[#EFF6FF]/95 text-[#1D4ED8] border-[#2563EB]",
    };
  }
  if (kind === "meridian") {
    return {
      border: "border-[#16A34A] border-dashed",
      badge: "bg-[#ECFDF3]/95 text-[#15803D] border-[#16A34A]",
    };
  }
  return {
    border: "border-[#475569]/65 border-dotted",
    badge: "bg-white/95 text-[#334155] border-[#64748B]",
  };
}

function GeoOverlayLayer({
  geoGuide,
  isBn,
  showLatLong,
  showSpecialLines,
  scaffold,
}: {
  geoGuide: MapGeoGuideSpec;
  isBn: boolean;
  showLatLong: boolean;
  showSpecialLines: boolean;
  scaffold: ScaffoldOverlayMode;
}) {
  const visibleLines = geoGuide.lines.filter((line) => {
    if (line.kind === "grid") return showLatLong;
    if (line.kind === "tropic" || line.kind === "equator") {
      return showSpecialLines;
    }
    return showLatLong || showSpecialLines;
  });

  return (
    <>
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

      {/* Latitude / Longitude / Tropic of Cancer / Equator Lines */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {visibleLines.map((line) => {
          const style = getLineStrokeClass(line.kind);
          const label = isBn ? line.labelBn : line.labelEn;
          if (line.axis === "lat") {
            return (
              <div
                key={line.id}
                className={`absolute left-0 right-0 border-t-2 ${style.border}`}
                style={{ top: `${line.posPct}%` }}
              >
                <span
                  className={`absolute left-1 -top-3 px-1 text-[9px] font-mono font-extrabold border leading-tight ${style.badge}`}
                >
                  {label}
                </span>
              </div>
            );
          }
          return (
            <div
              key={line.id}
              className={`absolute top-0 bottom-0 border-l-2 ${style.border}`}
              style={{ left: `${line.posPct}%` }}
            >
              <span
                className={`absolute top-1 -translate-x-1/2 px-1 text-[9px] font-mono font-extrabold border leading-tight whitespace-nowrap ${style.badge}`}
              >
                {label}
              </span>
            </div>
          );
        })}

        {/* Key Intersection Points (Bhanga 23.5°N x 90°E, Dhaka, Hormuz, Malacca) */}
        {(showSpecialLines || showLatLong) &&
          geoGuide.points.map((pt) => (
            <div
              key={pt.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
              title={isBn ? pt.labelBn : pt.labelEn}
            >
              <span className="block w-3.5 h-3.5 rounded-full border-2 border-[#DC2626] bg-[#FEF2F2]/80" />
            </div>
          ))}
      </div>
    </>
  );
}

export function MapReferenceViewer({
  mapCode,
  overlayCode = null,
  labelLanguage = "bn",
  onChangeLabelLanguage,
  compact = false,
}: MapReferenceViewerProps) {
  const spec = getBaseMapSpec(mapCode);
  const geoGuide = MAP_GEO_GUIDES[spec.code];
  const isPortrait = spec.orientation === "portrait_6x8";

  const hasSpecialLines = geoGuide.lines.some(
    (l) => l.kind === "tropic" || l.kind === "equator" || l.kind === "meridian"
  );

  const [useSecondaryImage, setUseSecondaryImage] = useState(false);
  const [scaffold, setScaffold] = useState<ScaffoldOverlayMode>("clean");
  const [showLatLong, setShowLatLong] = useState(mapCode === "M1");
  const [showSpecialLines, setShowSpecialLines] = useState(hasSpecialLines);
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
    const printLines = geoGuide.lines.filter((line) => {
      if (line.kind === "grid") return showLatLong;
      if (line.kind === "tropic" || line.kind === "equator") {
        return showSpecialLines;
      }
      return showLatLong || showSpecialLines;
    });
    const linesHtml = printLines
      .map((l) => {
        const color =
          l.kind === "tropic"
            ? "#DC2626"
            : l.kind === "equator"
            ? "#2563EB"
            : l.kind === "meridian"
            ? "#16A34A"
            : "#64748B";
        if (l.axis === "lat") {
          return `<div style="position:absolute;left:0;right:0;top:${l.posPct}%;border-top:1.2px dashed ${color};pointer-events:none;"><span style="font-size:7px;background:#fff;padding:0 2px;color:${color};font-weight:700;">${l.labelEn}</span></div>`;
        }
        return `<div style="position:absolute;top:0;bottom:0;left:${l.posPct}%;border-left:1.2px dashed ${color};pointer-events:none;"><span style="font-size:7px;background:#fff;padding:0 2px;color:${color};font-weight:700;">${l.labelEn}</span></div>`;
      })
      .join("");

    const win = window.open("", "_blank", "width=560,height=680");
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>${spec.code} Check Sheet (${wCm} × ${hCm})</title>
      <style>
        body { font-family: system-ui, sans-serif; margin: 24px; color: #111; }
        .box { width: ${wCm}; height: ${hCm}; border: 2px solid #111; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #fff; }
        .box img { width: 100%; height: 100%; object-fit: contain; display: block; }
        .meta { font-size: 11px; margin-top: 8px; max-width: ${wCm}; line-height: 1.4; }
        @media print { button { display: none; } }
      </style></head><body>
      <button onclick="window.print()">Print Exact ${wCm} × ${hCm} Master</button>
      <h3 style="margin:10px 0 6px;font-size:13px;">${spec.code} — ${spec.nameEn} (${spec.boxSizeCm})</h3>
      <div class="box">
        <img src="${absUrl}" alt="${spec.nameEn}" />
        ${linesHtml}
      </div>
      <p class="meta">Lat: ${geoGuide.extentLatEn} | Lon: ${geoGuide.extentLonEn}. Lay clear plastic/OHP sheet or butter paper over this exact ${wCm} × ${hCm} box and trace once to make your Clear Check Sheet.</p>
      </body></html>`);
    win.document.close();
  }

  const showGeoStrip = showLatLong || showSpecialLines;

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

          <button
            type="button"
            onClick={() => setShowLatLong((v) => !v)}
            title="Show Latitude & Longitude degree lines"
            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
              showLatLong
                ? "bg-[#F1F5F9] border-[#334155] text-[#0F172A]"
                : "bg-white border-[#D4D4CE] text-[#52525B]"
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>{isBn ? "অক্ষাংশ / দ্রাঘিমা" : "Lat / Long"}</span>
          </button>

          {hasSpecialLines && (
            <button
              type="button"
              onClick={() => setShowSpecialLines((v) => !v)}
              title="Show Tropic of Cancer (23.5°N), Equator (0°), and key meridians"
              className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
                showSpecialLines
                  ? "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]"
                  : "bg-white border-[#D4D4CE] text-[#52525B]"
              }`}
            >
              {isBn ? "কর্কটক্রান্তি ও মূল রেখা" : "Tropic / Key Lines"}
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
        💡 Click the image to zoom. Toggle <strong>Lat / Long</strong> or{" "}
        <strong>Tropic / Key Lines</strong> above to see exact coordinates, or
        click <strong>Print {spec.boxSizeCm} Check Sheet</strong> once to make
        your tracing check sheet.{" "}
        <span className="text-[#111111]">
          (উপরের বাটনে অক্ষাংশ-দ্রাঘিমা ও কর্কটক্রান্তি রেখা অন/অফ করতে পারবেন)।
        </span>
      </p>

      {/* Real Reference Image Frame with Tight Overlay Wrapper */}
      <div className="flex justify-center">
        <div
          onClick={() => setZoomOpen(true)}
          className={`relative inline-block bg-white border-2 border-[#111111] overflow-hidden cursor-zoom-in ${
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

          <GeoOverlayLayer
            geoGuide={geoGuide}
            isBn={isBn}
            showLatLong={showLatLong}
            showSpecialLines={showSpecialLines}
            scaffold={scaffold}
          />

          {overlayCode && (
            <div className="absolute bottom-1.5 left-1.5 px-2 py-0.5 bg-[#111111]/90 text-[#4ADE80] font-mono text-[10px] font-bold">
              + TOPIC LAYER {overlayCode}
            </div>
          )}
        </div>
      </div>

      {/* Geodetic / Tropic Reference Strip */}
      {showGeoStrip && (
        <div className="p-2.5 bg-[#FFFDF0] border border-[#111111] text-[11px] font-bangla space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-extrabold text-[#111111] border-b border-[#E4E4DF] pb-1">
            <span>
              LAT: {geoGuide.extentLatEn} · LON: {geoGuide.extentLonEn}
            </span>
            <span className="text-[#B91C1C]">
              Red = Tropic · Blue = Equator · Green = Key Meridian
            </span>
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-[#111111]">
            {(isBn ? geoGuide.notesBn : geoGuide.notesEn).map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
          {geoGuide.points.length > 0 && (
            <div className="text-[10px] font-mono text-[#15803D] font-bold">
              ⊙ Pinpoint{geoGuide.points.length > 1 ? "s" : ""}:{" "}
              {geoGuide.points
                .map((p) => (isBn ? p.labelBn : p.labelEn))
                .join(" · ")}
            </div>
          )}
        </div>
      )}

      {/* Reference Source & Exam Labels */}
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

      {/* Zoom Modal (also shows active Geo Lines!) */}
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
                {spec.code} — {isBn ? spec.nameBn : spec.nameEn} (
                {geoGuide.extentLatEn} | {geoGuide.extentLonEn})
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
              <div className="relative inline-block">
                <Image
                  src={activeImageUrl}
                  alt={isBn ? spec.referenceCaptionBn : spec.referenceCaptionEn}
                  width={1400}
                  height={1100}
                  unoptimized
                  className="max-h-[76vh] w-auto h-auto object-contain block"
                />
                <GeoOverlayLayer
                  geoGuide={geoGuide}
                  isBn={isBn}
                  showLatLong={showLatLong}
                  showSpecialLines={showSpecialLines}
                  scaffold={scaffold}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
