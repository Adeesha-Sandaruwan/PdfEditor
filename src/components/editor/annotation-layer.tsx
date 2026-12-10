"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { PDFPageProxy } from "pdfjs-dist";
import type { TextAnnotation } from "@/lib/pdf/annotations";
import type { PdfEditorTool } from "@/lib/pdf/types";
import type { PdfShapeTool } from "@/lib/pdf/types";

type AnnotationLayerProps = {
  page: PDFPageProxy;
  scale: number;
  pageIndex: number;
  annotations: TextAnnotation[];
  selectedId: string | null;
  tool: PdfEditorTool;
  onCreate: (x: number, y: number) => void;
  onSelect: (id: string) => void;
  onTextChange: (id: string, text: string, width: number) => void;
  onMove: (id: string, x: number, y: number) => void;
  onMoveStart: () => void;
  onMoveEnd: () => void;
  onCreateInk: (points: { x: number; y: number }[]) => void;
  onCreateShape: (kind: PdfShapeTool, bounds: { x: number; y: number; width: number; height: number }) => void;
};

type DragStart = {
  id: string;
  clientX: number;
  clientY: number;
  viewX: number;
  viewY: number;
  rect: DOMRect;
};

export function AnnotationLayer({ page, scale, pageIndex, annotations, selectedId, tool, onCreate, onSelect, onTextChange, onMove, onMoveStart, onMoveEnd, onCreateInk, onCreateShape }: AnnotationLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<DragStart | null>(null);
  const [layerSize, setLayerSize] = useState<{ width: number; height: number } | null>(null);
  const viewport = page.getViewport({ scale });
  const scaleX = layerSize ? layerSize.width / viewport.width : 1;
  const scaleY = layerSize ? layerSize.height / viewport.height : 1;
  const pageAnnotations = annotations.filter((annotation) => annotation.pageIndex === pageIndex);
  const [drawing, setDrawing] = useState<{ x: number; y: number }[] | null>(null);
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(null);
  const [shapeEnd, setShapeEnd] = useState<{ x: number; y: number } | null>(null);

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
    if (event.target !== event.currentTarget || !["text", "link", "note", "stamp"].includes(tool)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const viewX = (event.clientX - rect.left) * (viewport.width / rect.width);
    const viewY = (event.clientY - rect.top) * (viewport.height / rect.height);
    const [x, y] = viewport.convertToPdfPoint(viewX, viewY);
    onCreate(x, y);
  };

  const pointerPoint = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return viewport.convertToPdfPoint((event.clientX - rect.left) * (viewport.width / rect.width), (event.clientY - rect.top) * (viewport.height / rect.height));
  };
  const startDrawing = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || (tool !== "ink" && !["rectangle", "ellipse", "line", "arrow", "highlight"].includes(tool))) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const [x, y] = pointerPoint(event);
    if (tool === "ink") setDrawing([{ x, y }]);
    else if (["rectangle", "ellipse", "line", "arrow", "highlight"].includes(tool)) { setShapeStart({ x, y }); setShapeEnd({ x, y }); }
    else return;
    onMoveStart();
  };
  const draw = (event: PointerEvent<HTMLDivElement>) => {
    const [x, y] = pointerPoint(event);
    if (shapeStart) { setShapeEnd({ x, y }); return; }
    if (!drawing) return;
    const previous = drawing[drawing.length - 1];
    if (previous && Math.hypot(x - previous.x, y - previous.y) < 1.5) return;
    setDrawing((current) => current && current.length < 4000 ? [...current, { x, y }] : current);
  };
  const endDrawing = () => {
    if (drawing && drawing.length > 1) onCreateInk(drawing);
    if (shapeStart && shapeEnd && Math.hypot(shapeEnd.x - shapeStart.x, shapeEnd.y - shapeStart.y) >= 3 && ["rectangle", "ellipse", "line", "arrow", "highlight"].includes(tool)) {
      onCreateShape(tool as PdfShapeTool, { x: Math.min(shapeStart.x, shapeEnd.x), y: Math.min(shapeStart.y, shapeEnd.y), width: Math.abs(shapeEnd.x - shapeStart.x), height: Math.max(tool === "line" ? 2 : 3, Math.abs(shapeEnd.y - shapeStart.y)) });
    }
    setDrawing(null);
    setShapeStart(null);
    setShapeEnd(null);
    onMoveEnd();
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>, annotation: TextAnnotation) => {
    if (event.target instanceof HTMLInputElement) return;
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

  const move = (event: PointerEvent<HTMLDivElement>) => {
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
    <div ref={layerRef} className={`annotation-layer ${tool !== "select" && tool !== "replace" ? "annotation-layer-text" : ""}`} onClick={placeText} onPointerDown={startDrawing} onPointerMove={draw} onPointerUp={endDrawing} onPointerCancel={endDrawing} aria-label="PDF text annotations">
      <svg className="annotation-ink-preview" viewBox={`0 0 ${viewport.width} ${viewport.height}`} aria-hidden="true"><g>{[...pageAnnotations.filter((annotation) => annotation.kind === "ink"), ...(drawing ? [{ id: "drawing-preview", points: drawing, color: "#1d4ed8", height: 3 } as TextAnnotation] : [])].map((annotation) => {
        const points = annotation.points ?? [];
        const path = points.map((point, index) => { const [x, y] = viewport.convertToViewportPoint(point.x, point.y); return `${index === 0 ? "M" : "L"}${x} ${y}`; }).join(" ");
        return <path key={annotation.id} d={path} fill="none" stroke={annotation.color} strokeWidth={annotation.height ?? 3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" onClick={() => annotation.id !== "drawing-preview" && onSelect(annotation.id)} />;
      })}{shapeStart && shapeEnd && (() => {
        const [x1, y1] = viewport.convertToViewportPoint(shapeStart.x, shapeStart.y);
        const [x2, y2] = viewport.convertToViewportPoint(shapeEnd.x, shapeEnd.y);
        const left = Math.min(x1, x2); const top = Math.min(y1, y2); const width = Math.abs(x2 - x1); const height = Math.abs(y2 - y1);
        const color = tool === "highlight" ? "#eab308" : "#8b5cf6";
        return tool === "line" || tool === "arrow" ? <path d={`M${x1} ${y1} L${x2} ${y2}`} fill="none" stroke={color} strokeWidth="2" strokeDasharray="5 3" /> : <rect x={left} y={top} width={width} height={height} fill={color} fillOpacity={tool === "highlight" ? .28 : .08} stroke={color} strokeWidth="2" strokeDasharray="5 3" />;
      })()}</g></svg>
      {pageAnnotations.flatMap((annotation) => (annotation.coverBoxes ?? []).map((cover, index) => {
        const first = viewport.convertToViewportPoint(cover.x, cover.y + cover.height);
        const second = viewport.convertToViewportPoint(cover.x + cover.width, cover.y);
        return <span key={`${annotation.id}-cover-${index}`} className="annotation-cover" aria-hidden="true" style={{ left: Math.min(first[0], second[0]) * scaleX, top: Math.min(first[1], second[1]) * scaleY, width: Math.abs(second[0] - first[0]) * scaleX, height: Math.abs(second[1] - first[1]) * scaleY, backgroundColor: cover.color }} />;
      }))}
      {pageAnnotations.map((annotation) => {
        const [viewX, viewY] = viewport.convertToViewportPoint(annotation.x, annotation.y);
        const kind = annotation.kind ?? "text";
        const isText = kind === "text";
        const inkPoints = kind === "ink" ? (annotation.points ?? []).map((point) => viewport.convertToViewportPoint(point.x, point.y)) : [];
        const inkLeft = inkPoints.length ? Math.min(...inkPoints.map(([x]) => x)) : viewX;
        const inkTop = inkPoints.length ? Math.min(...inkPoints.map(([, y]) => y)) : viewY;
        const shapeWidth = kind === "ink" ? Math.max(24, (Math.max(...inkPoints.map(([x]) => x)) - inkLeft) * scaleX) : (annotation.width ?? 120) * scale * scaleX;
        const shapeHeight = kind === "ink" ? Math.max(24, (Math.max(...inkPoints.map(([, y]) => y)) - inkTop) * scaleY) : (annotation.height ?? 56) * scale * scaleY;
        return (
          <div
            key={annotation.id}
            role="group"
            aria-label={kind === "ink" ? "Drawing annotation. Select and drag to move." : `${kind === "text" ? "Text" : kind}: ${annotation.text || "empty"}. Drag to move.`}
            tabIndex={-1}
            onPointerDown={(event) => startDrag(event, annotation)}
            onPointerMove={move}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`annotation-text ${selectedId === annotation.id ? "annotation-text-selected" : ""} ${isText && selectedId === annotation.id ? "annotation-text-editing" : ""}`}
            style={{
              left: `${(kind === "ink" ? inkLeft : viewX) * scaleX}px`,
              top: `${(kind === "ink" ? inkTop : viewY - (isText ? annotation.fontSize * scale * 0.88 : (annotation.height ?? 56) * scale)) * scaleY}px`,
              width: isText ? undefined : `${shapeWidth}px`,
              height: isText ? undefined : `${shapeHeight}px`,
              fontSize: `${annotation.fontSize * scale * scaleY}px`,
              fontFamily: annotation.fontFamily === "TimesRoman" ? '"Times New Roman",serif' : annotation.fontFamily === "Georgia" ? 'Georgia,serif' : annotation.fontFamily === "Palatino" ? '"Palatino Linotype",Palatino,serif' : annotation.fontFamily === "Garamond" ? 'Garamond,"Times New Roman",serif' : annotation.fontFamily === "Courier" ? '"Courier New",monospace' : annotation.fontFamily === "ArialNarrow" ? '"Arial Narrow",Arial,sans-serif' : annotation.fontFamily === "Verdana" ? 'Verdana,sans-serif' : annotation.fontFamily === "Tahoma" ? 'Tahoma,sans-serif' : annotation.fontFamily === "TrebuchetMS" ? '"Trebuchet MS",sans-serif' : annotation.fontFamily === "ComicSansMS" ? '"Comic Sans MS",cursive' : annotation.fontFamily === "Impact" ? 'Impact,sans-serif' : annotation.fontFamily === "Arial" ? 'Arial,sans-serif' : 'Helvetica,Arial,sans-serif',
              fontWeight: annotation.bold ? 700 : 400,
              fontStyle: annotation.italic ? "italic" : "normal",
              textDecoration: [annotation.underline ? "underline" : "", annotation.strikethrough ? "line-through" : ""].filter(Boolean).join(" ") || "none",
              textAlign: annotation.textAlign ?? "left",
              width: isText ? `${Math.max(30, Math.min((annotation.width ?? 240) * scale, viewport.width - viewX - 10) * scaleX)}px` : `${shapeWidth}px`,
              maxWidth: isText ? `${Math.max(30, (viewport.width - viewX - 10) * scaleX)}px` : undefined,
              color: annotation.color,
            }}
          >
            {isText && selectedId === annotation.id ? <textarea autoFocus rows={Math.max(1, annotation.text.split("\n").length)} aria-label="Edit text directly on the PDF page" value={annotation.text} onFocus={(event) => { onMoveStart(); event.currentTarget.select(); }} onBlur={onMoveEnd} onPointerDown={(event) => event.stopPropagation()} onChange={(event) => { const input = event.currentTarget; const available = Math.max(30, (viewport.width - viewX - 10) * scaleX); const context = window.document.createElement("canvas").getContext("2d"); if (context) context.font = window.getComputedStyle(input).font; const measured = context ? Math.max(...input.value.split("\n").map((line) => context.measureText(line).width)) + 12 : input.scrollWidth; const nextWidth = Math.min(available / (scale * scaleX), Math.max(annotation.width ?? 30, measured / (scale * scaleX))); onTextChange(annotation.id, input.value, nextWidth); }} className="annotation-inline-input" style={{ width: "100%", font: "inherit", color: "inherit", textAlign: "inherit" }} /> : isText ? annotation.text || " " : kind === "image" && annotation.imageDataUrl ? <span className="annotation-added-image" role="img" aria-label="Added image" style={{ backgroundImage: `url("${annotation.imageDataUrl}")` }} /> : kind === "note" ? <span className="annotation-note-visual">{annotation.text}</span> : kind === "stamp" ? <span className="annotation-stamp-visual">{annotation.text}</span> : kind === "link" ? <span className="annotation-shape-visual annotation-shape-link">Link ↗</span> : kind === "arrow" ? <svg className="annotation-arrow-visual" viewBox={`0 0 ${annotation.width ?? 120} ${annotation.height ?? 56}`} aria-hidden="true"><line x1="1" y1={(annotation.height ?? 56) - 1} x2={(annotation.width ?? 120) - 9} y2="9" stroke={annotation.fillColor ?? "#8b5cf6"} strokeWidth="2" /><path d={`M${(annotation.width ?? 120) - 22} 9 H${(annotation.width ?? 120) - 9} V22`} fill="none" stroke={annotation.fillColor ?? "#8b5cf6"} strokeWidth="2" /></svg> : <span className={`annotation-shape-visual annotation-shape-${kind}`} style={{ backgroundColor: kind === "line" ? "transparent" : annotation.fillColor ?? "#8b5cf6", borderColor: annotation.fillColor ?? "#8b5cf6", opacity: annotation.opacity ?? .25 }} />}
          </div>
        );
      })}
    </div>
  );
}
