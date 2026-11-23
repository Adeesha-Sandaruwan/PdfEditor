"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFPageProxy } from "pdfjs-dist";

type PdfCanvasProps = {
  page: PDFPageProxy;
  scale: number;
  label: string;
  className?: string;
};

export function PdfCanvas({ page, scale, label, className }: PdfCanvasProps) {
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
    <div className={`pdf-paper ${className ?? ""}`}>
      {error ? (
        <div className="grid min-h-[360px] place-items-center px-6 text-center text-sm text-slate-500">
          This page couldn’t be rendered.
        </div>
      ) : (
        <canvas ref={canvasRef} role="img" aria-label={label} className="block h-auto max-w-full" />
      )}
    </div>
  );
}
