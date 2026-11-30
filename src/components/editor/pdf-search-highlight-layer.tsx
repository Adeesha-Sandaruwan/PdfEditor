"use client";

import type { PDFPageProxy } from "pdfjs-dist";
import type { PdfSearchMatch } from "@/lib/pdf/search";

export function PdfSearchHighlightLayer({ page, scale, matches, activeMatchId }: { page: PDFPageProxy; scale: number; matches: PdfSearchMatch[]; activeMatchId: string | null }) {
  const viewport = page.getViewport({ scale });
  const pageMatches = matches.filter((match) => match.pageNumber === page.pageNumber);
  if (!pageMatches.length) return null;

  return (
    <div className="pdf-search-highlight-layer" aria-hidden="true">
      {pageMatches.flatMap((match) => match.boxes.map((box, index) => {
        const first = viewport.convertToViewportPoint(box.x, box.y + box.height);
        const second = viewport.convertToViewportPoint(box.x + box.width, box.y);
        const left = Math.min(first[0], second[0]);
        const top = Math.min(first[1], second[1]);
        const width = Math.abs(second[0] - first[0]);
        const height = Math.abs(second[1] - first[1]);
        return <span key={`${match.id}:${index}`} className={`pdf-search-highlight ${match.id === activeMatchId ? "pdf-search-highlight-active" : ""}`} style={{ left, top, width: Math.max(width, 3), height: Math.max(height, 6) }} />;
      }))}
    </div>
  );
}
