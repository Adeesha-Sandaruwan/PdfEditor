"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFPageProxy } from "pdfjs-dist";
import type { PdfSearchMatch } from "@/lib/pdf/search";

export function PdfSearchHighlightLayer({ page, scale, matches, activeMatchId }: { page: PDFPageProxy; scale: number; matches: PdfSearchMatch[]; activeMatchId: string | null }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [layerSize, setLayerSize] = useState<{ width: number; height: number } | null>(null);
  const viewport = page.getViewport({ scale });
  const scaleX = layerSize ? layerSize.width / viewport.width : 1;
  const scaleY = layerSize ? layerSize.height / viewport.height : 1;
  const pageMatches = matches.filter((match) => match.pageNumber === page.pageNumber);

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

  if (!pageMatches.length) return null;

  return (
    <div ref={layerRef} className="pdf-search-highlight-layer" aria-hidden="true">
      {pageMatches.flatMap((match) => match.boxes.map((box, index) => {
        const first = viewport.convertToViewportPoint(box.x, box.y + box.height);
        const second = viewport.convertToViewportPoint(box.x + box.width, box.y);
        const left = Math.min(first[0], second[0]);
        const top = Math.min(first[1], second[1]);
        const width = Math.abs(second[0] - first[0]);
        const height = Math.abs(second[1] - first[1]);
        return <span key={`${match.id}:${index}`} className={`pdf-search-highlight ${match.id === activeMatchId ? "pdf-search-highlight-active" : ""}`} style={{ left: left * scaleX, top: top * scaleY, width: Math.max(width * scaleX, 3), height: Math.max(height * scaleY, 6) }} />;
      }))}
    </div>
  );
}
