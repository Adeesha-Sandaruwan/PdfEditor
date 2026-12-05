"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { PDFPageProxy } from "pdfjs-dist";
import type { TextAnnotation } from "@/lib/pdf/annotations";
import type { PdfEditorTool } from "@/lib/pdf/types";

type AnnotationLayerProps = {
  page: PDFPageProxy;
  scale: number;
  pageIndex: number;
  annotations: TextAnnotation[];
  selectedId: string | null;
  tool: PdfEditorTool;
  onCreate: (x: number, y: number) => void;
  onSelect: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onMoveStart: () => void;
  onMoveEnd: () => void;
};

type DragStart = {
  id: string;
  clientX: number;
  clientY: number;
  viewX: number;
  viewY: number;
  rect: DOMRect;
};

export function AnnotationLayer({ page, scale, pageIndex, annotations, selectedId, tool, onCreate, onSelect, onMove, onMoveStart, onMoveEnd }: AnnotationLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<DragStart | null>(null);
  const [layerSize, setLayerSize] = useState<{ width: number; height: number } | null>(null);
  const viewport = page.getViewport({ scale });
  const scaleX = layerSize ? layerSize.width / viewport.width : 1;
  const scaleY = layerSize ? layerSize.height / viewport.height : 1;
  const pageAnnotations = annotations.filter((annotation) => annotation.pageIndex === pageIndex);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setLayerSize((previous) => previous && Math.abs(previous.width - width) < .5 && Math.abs(previous.height - height) < .5 ? previous : { width, height });
    });
    observer.observe(layer);
    return () => observer.disconnect();
  }, [page, scale]);

  const placeText = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !["text", "rectangle", "ellipse", "line", "highlight", "link"].includes(tool)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const viewX = (event.clientX - rect.left) * (viewport.width / rect.width);
    const viewY = (event.clientY - rect.top) * (viewport.height / rect.height);
    const [x, y] = viewport.convertToPdfPoint(viewX, viewY);
    onCreate(x, y);
  };

  const startDrag = (event: PointerEvent<HTMLButtonElement>, annotation: TextAnnotation) => {
    event.preventDefault();
    event.stopPropagation();
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const [viewX, viewY] = viewport.convertToViewportPoint(annotation.x, annotation.y);
    dragStart.current = { id: annotation.id, clientX: event.clientX, clientY: event.clientY, viewX, viewY, rect };
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(annotation.id);
    onMoveStart();
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current;
    if (!start) return;
    const viewX = start.viewX + (event.clientX - start.clientX) * (viewport.width / start.rect.width);
    const viewY = start.viewY + (event.clientY - start.clientY) * (viewport.height / start.rect.height);
    const [x, y] = viewport.convertToPdfPoint(viewX, viewY);
    onMove(start.id, x, y);
  };

  const endDrag = () => {
    if (!dragStart.current) return;
    dragStart.current = null;
    onMoveEnd();
  };

  return (
    <div ref={layerRef} className={`annotation-layer ${tool !== "select" && tool !== "replace" ? "annotation-layer-text" : ""}`} onClick={placeText} aria-label="PDF text annotations">
      {pageAnnotations.flatMap((annotation) => (annotation.coverBoxes ?? []).map((cover, index) => {
        const first = viewport.convertToViewportPoint(cover.x, cover.y + cover.height);
        const second = viewport.convertToViewportPoint(cover.x + cover.width, cover.y);
        return <span key={`${annotation.id}-cover-${index}`} className="annotation-cover" aria-hidden="true" style={{ left: Math.min(first[0], second[0]) * scaleX, top: Math.min(first[1], second[1]) * scaleY, width: Math.abs(second[0] - first[0]) * scaleX, height: Math.abs(second[1] - first[1]) * scaleY, backgroundColor: cover.color }} />;
      }))}
      {pageAnnotations.map((annotation) => {
        const [viewX, viewY] = viewport.convertToViewportPoint(annotation.x, annotation.y);
        const kind = annotation.kind ?? "text";
        const isText = kind === "text";
        const shapeWidth = (annotation.width ?? 120) * scale * scaleX;
        const shapeHeight = (annotation.height ?? 56) * scale * scaleY;
        return (
          <button
            key={annotation.id}
            type="button"
            aria-label={`${kind === "text" ? "Text" : kind}: ${annotation.text || "empty"}. Drag to move.`}
            aria-pressed={selectedId === annotation.id}
            onPointerDown={(event) => startDrag(event, annotation)}
            onPointerMove={move}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`annotation-text ${selectedId === annotation.id ? "annotation-text-selected" : ""}`}
            style={{
              left: `${viewX * scaleX}px`,
              top: `${(viewY - (isText ? annotation.fontSize * scale * 0.88 : (annotation.height ?? 56) * scale)) * scaleY}px`,
              width: isText ? undefined : `${shapeWidth}px`,
              height: isText ? undefined : `${shapeHeight}px`,
              fontSize: `${annotation.fontSize * scale * scaleY}px`,
              fontFamily: annotation.fontFamily === "TimesRoman" ? '"Times New Roman",serif' : annotation.fontFamily === "Courier" ? '"Courier New",monospace' : "Arial,Helvetica,sans-serif",
              fontWeight: annotation.bold ? 700 : 400,
              fontStyle: annotation.italic ? "italic" : "normal",
              maxWidth: isText ? `${Math.max(30, (viewport.width - viewX - 10) * scaleX)}px` : undefined,
              color: annotation.color,
            }}
          >
            {isText ? annotation.text || " " : kind === "image" && annotation.imageDataUrl ? <span className="annotation-added-image" role="img" aria-label="Added image" style={{ backgroundImage: `url("${annotation.imageDataUrl}")` }} /> : kind === "link" ? <span className="annotation-shape-visual annotation-shape-link">Link ↗</span> : <span className={`annotation-shape-visual annotation-shape-${kind}`} style={{ backgroundColor: kind === "line" ? "transparent" : annotation.fillColor ?? "#8b5cf6", borderColor: annotation.fillColor ?? "#8b5cf6", opacity: annotation.opacity ?? .25 }} />}
          </button>
        );
      })}
    </div>
  );
}
