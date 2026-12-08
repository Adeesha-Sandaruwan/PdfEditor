"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { PDFPageProxy } from "pdfjs-dist";
import { X } from "lucide-react";

type Guide = { id: string; axis: "x" | "y"; position: number };
type Drag = { id: string; axis: "x" | "y" };
type Props = { page: PDFPageProxy; scale: number; enabled: boolean; children: ReactNode };

export function RulerCanvas({ page, scale, enabled, children }: Props) {
  const pageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const pointsPerPixelRef = useRef(1 / scale);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const viewport = page.getViewport({ scale });
  const pointsPerPixel = 1 / scale;
  pointsPerPixelRef.current = pointsPerPixel;
  const horizontalTicks = Array.from({ length: Math.floor(viewport.width / (18 * scale)) + 1 }, (_, index) => index);
  const verticalTicks = Array.from({ length: Math.floor(viewport.height / (18 * scale)) + 1 }, (_, index) => index);

  useEffect(() => {
    const updateGuide = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      const rect = pageRef.current?.getBoundingClientRect();
      if (!drag || !rect) return;
      const pixels = drag.axis === "x" ? event.clientX - rect.left : event.clientY - rect.top;
      const limit = drag.axis === "x" ? rect.width : rect.height;
      const position = Math.max(0, Math.min(limit, pixels)) * pointsPerPixelRef.current;
      setGuides((current) => current.map((guide) => guide.id === drag.id ? { ...guide, position } : guide));
    };
    const finishGuide = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      const rect = pageRef.current?.getBoundingClientRect();
      if (!drag || !rect) return;
      if (event.type === "pointerup" && event.target instanceof Element && event.target.closest(".ruler-page")) updateGuide(event);
      else setGuides((current) => current.filter((guide) => guide.id !== drag.id));
      dragRef.current = null;
      setDragActive(false);
    };
    if (!dragActive) return;
    window.addEventListener("pointermove", updateGuide);
    window.addEventListener("pointerup", finishGuide);
    window.addEventListener("pointercancel", finishGuide);
    return () => { window.removeEventListener("pointermove", updateGuide); window.removeEventListener("pointerup", finishGuide); window.removeEventListener("pointercancel", finishGuide); };
  }, [dragActive]);

  const beginDrag = (axis: "x" | "y", event: PointerEvent<HTMLElement>, id = crypto.randomUUID()) => {
    event.preventDefault();
    dragRef.current = { id, axis };
    setDragActive(true);
    if (!guides.some((guide) => guide.id === id)) setGuides((current) => [...current, { id, axis, position: 0 }]);
  };
  const positionFromPointer = (axis: "x" | "y", event: PointerEvent<HTMLElement>) => {
    const rect = pageRef.current?.getBoundingClientRect();
    if (!rect) return;
    beginDrag(axis, event);
    const pixels = axis === "x" ? event.clientX - rect.left : event.clientY - rect.top;
    const id = dragRef.current?.id;
    if (id) setGuides((current) => current.map((guide) => guide.id === id ? { ...guide, position: Math.max(0, Math.min(axis === "x" ? rect.width : rect.height, pixels)) * pointsPerPixel } : guide));
  };

  if (!enabled) return <>{children}</>;
  return <div className="ruler-frame" style={{ width: viewport.width + 30 }}>
    <div className="ruler-corner">{guides.length > 0 ? <button type="button" onClick={() => setGuides([])} aria-label="Clear alignment guides" title="Clear guides"><X size={11}/></button> : <span>in</span>}</div>
    <div className="document-ruler document-ruler-horizontal" aria-label="Horizontal ruler in inches; drag onto the page to add a guide" onPointerDown={(event) => positionFromPointer("x", event)}>
      {horizontalTicks.map((tick) => <span key={tick} className={`ruler-tick ${tick % 4 === 0 ? "ruler-tick-major" : tick % 2 === 0 ? "ruler-tick-medium" : ""}`} style={{ left: tick * 18 * scale }}>{tick % 4 === 0 && <small>{tick / 4}</small>}</span>)}
    </div>
    <div className="document-ruler document-ruler-vertical" aria-label="Vertical ruler in inches; drag onto the page to add a guide" onPointerDown={(event) => positionFromPointer("y", event)}>
      {verticalTicks.map((tick) => <span key={tick} className={`ruler-tick ${tick % 4 === 0 ? "ruler-tick-major" : tick % 2 === 0 ? "ruler-tick-medium" : ""}`} style={{ top: tick * 18 * scale }}><small>{tick % 4 === 0 ? tick / 4 : ""}</small></span>)}
    </div>
    <div ref={pageRef} className="ruler-page" style={{ width: viewport.width, height: viewport.height }}>
      {children}
      <div className="alignment-guides" aria-label="Alignment guides">
        {guides.map((guide) => <div key={guide.id} role="separator" aria-label={`${guide.axis === "x" ? "Vertical" : "Horizontal"} alignment guide`} className={`alignment-guide alignment-guide-${guide.axis}`} style={guide.axis === "x" ? { left: guide.position * scale } : { top: guide.position * scale }} onPointerDown={(event) => beginDrag(guide.axis, event, guide.id)} />)}
      </div>
    </div>
  </div>;
}
