"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFPageProxy } from "pdfjs-dist";
import type { TextAnnotation } from "@/lib/pdf/annotations";
import type { PdfSearchMatch } from "@/lib/pdf/search";
import type { PdfEditorTool } from "@/lib/pdf/types";
import type { PdfShapeTool } from "@/lib/pdf/types";
import type { PdfTextBlock } from "@/lib/pdf/text-blocks";
import { AnnotationLayer } from "./annotation-layer";
import { PdfSearchHighlightLayer } from "./pdf-search-highlight-layer";
import { ExistingTextLayer } from "./existing-text-layer";

type PdfCanvasProps = {
  page: PDFPageProxy;
  scale: number;
  label: string;
  className?: string;
  pageIndex?: number;
  annotations?: TextAnnotation[];
  selectedId?: string | null;
  tool?: PdfEditorTool;
  onCreateText?: (x: number, y: number) => void;
  onDoubleClickText?: (x: number, y: number) => void;
  onSelectAnnotation?: (id: string) => void;
  onAnnotationTextChange?: (id: string, text: string, width: number) => void;
  onMoveAnnotation?: (id: string, x: number, y: number) => void;
  onMoveStart?: () => void;
  onMoveEnd?: () => void;
  onCreateInk?: (points: { x: number; y: number }[]) => void;
  onCreateShape?: (kind: PdfShapeTool, bounds: { x: number; y: number; width: number; height: number }) => void;
  searchMatches?: PdfSearchMatch[];
  activeSearchMatchId?: string | null;
  selectedSourceBlockId?: string | null;
  onSelectExistingText?: (block: PdfTextBlock, coverColor?: string) => void;
};

export function PdfCanvas({ page, scale, label, className, pageIndex = 0, annotations = [], selectedId = null, tool = "select", onCreateText, onDoubleClickText, onSelectAnnotation, onAnnotationTextChange, onMoveAnnotation, onMoveStart, onMoveEnd, onCreateInk, onCreateShape, searchMatches = [], activeSearchMatchId = null, selectedSourceBlockId = null, onSelectExistingText }: PdfCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !context) return;

    setError(false);
    const viewport = page.getViewport({ scale });
    const outputScale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;
    context.setTransform(outputScale, 0, 0, outputScale, 0, 0);
    const task = page.render({ canvas, canvasContext: context, viewport });
    task.promise.catch(() => {
      if (!cancelled) setError(true);
    });

    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [page, scale]);

  return (
    <div className={`pdf-paper relative ${className ?? ""}`} onDoubleClick={(event) => {
      if (!onDoubleClickText || tool === "text" || event.target instanceof HTMLElement && event.target.closest("input, textarea, button, .annotation-text")) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const viewport = page.getViewport({ scale });
      const [x, y] = viewport.convertToPdfPoint((event.clientX - rect.left) * viewport.width / rect.width, (event.clientY - rect.top) * viewport.height / rect.height);
      onDoubleClickText(x, y);
    }}>
      {error ? (
        <div className="grid min-h-[360px] place-items-center px-6 text-center text-sm text-slate-500">
          This page couldn’t be rendered.
        </div>
      ) : (
        <canvas ref={canvasRef} role="img" aria-label={label} className="block h-auto max-w-full" />
      )}
      <PdfSearchHighlightLayer page={page} scale={scale} matches={searchMatches} activeMatchId={activeSearchMatchId} />
      {onSelectExistingText && <ExistingTextLayer page={page} scale={scale} enabled={tool === "replace" || tool === "highlight"} mode={tool === "highlight" ? "highlight" : "replace"} selectedBlockId={selectedSourceBlockId} onSelect={onSelectExistingText} />}
      {annotations.length > 0 || tool !== "select" && tool !== "replace" ? (
        <AnnotationLayer
          page={page}
          scale={scale}
          pageIndex={pageIndex}
          annotations={annotations}
          selectedId={selectedId}
          tool={tool}
          onCreate={onCreateText ?? (() => undefined)}
          onSelect={onSelectAnnotation ?? (() => undefined)}
          onTextChange={onAnnotationTextChange ?? (() => undefined)}
          onMove={onMoveAnnotation ?? (() => undefined)}
          onMoveStart={onMoveStart ?? (() => undefined)}
          onMoveEnd={onMoveEnd ?? (() => undefined)}
          onCreateInk={onCreateInk ?? (() => undefined)}
          onCreateShape={onCreateShape ?? (() => undefined)}
        />
      ) : null}
    </div>
  );
}
