"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Copy, Download, Plus, RotateCw, Trash2 } from "lucide-react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { PdfCanvas } from "./pdf-canvas";

type PageStripProps = {
  document: PDFDocumentProxy;
  pageCount: number;
  activePage: number;
  canDelete: boolean;
  isProcessing: boolean;
  onSelect: (pageNumber: number) => void;
  onReorder: (from: number, to: number) => void;
  onRotate: (pageNumber: number) => void;
  onDuplicate: (pageNumber: number) => void;
  onDelete: (pageNumber: number) => void;
  onExtract: (pageNumber: number) => void;
  onInsertBlank: (position: number) => void;
};

export function LazyPageThumbnail({ document, pageNumber }: { document: PDFDocumentProxy; pageNumber: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<{ document: PDFDocumentProxy; page: PDFPageProxy } | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || page?.document === document) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void document.getPage(pageNumber).then((nextPage) => setPage({ document, page: nextPage })).catch(() => undefined);
    }, { rootMargin: "240px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [document, page?.document, pageNumber]);
  return <div ref={ref} className="page-thumb-paper">{page?.document === document ? <PdfCanvas page={page.page} scale={0.1} label={`Preview of page ${pageNumber}`} /> : <div className="page-thumb-skeleton" />}</div>;
}

export function PageStrip({ document, pageCount, activePage, canDelete, isProcessing, onSelect, onReorder, onRotate, onDuplicate, onDelete, onExtract, onInsertBlank }: PageStripProps) {
  const [draggedPage, setDraggedPage] = useState<number | null>(null);
  const pagesPerWindow = 40;
  const windowStart = Math.floor((activePage - 1) / pagesPerWindow) * pagesPerWindow;
  const windowEnd = Math.min(pageCount, windowStart + pagesPerWindow);
  const stopDrag = (event: DragEvent) => event.preventDefault();
  return (
    <aside className="page-strip custom-scrollbar" aria-label="PDF page organizer">
      <div className="page-strip-header">
        <span className="eyebrow">Pages <span className="page-count">{pageCount}</span></span>
        <button type="button" className="focus-ring page-add-button" onClick={() => onInsertBlank(pageCount)} disabled={isProcessing} aria-label="Add blank page at end" title="Add blank page"><Plus size={14} /></button>
      </div>
      {pageCount > pagesPerWindow && <div className="page-window-controls" aria-label="Page thumbnail range">
        <button type="button" className="focus-ring" onClick={() => onSelect(Math.max(1, windowStart))} disabled={windowStart === 0} aria-label="Previous 40 pages"><ChevronLeft size={13} /> Previous</button>
        <span>{windowStart + 1}–{windowEnd} / {pageCount}</span>
        <button type="button" className="focus-ring" onClick={() => onSelect(Math.min(pageCount, windowEnd + 1))} disabled={windowEnd >= pageCount} aria-label="Next 40 pages">Next <ChevronRight size={13} /></button>
      </div>}
      <div className="page-strip-list">
        {Array.from({ length: windowEnd - windowStart }, (_, index) => {
          const number = windowStart + index + 1;
          return (
            <div key={`${document.loadingTask.docId ?? "pdf"}-${number}`} className={`page-organizer-item ${activePage === number ? "page-organizer-item-active" : ""} ${draggedPage === number ? "page-organizer-item-dragging" : ""}`} draggable={!isProcessing} onDragStart={(event) => { setDraggedPage(number); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", String(number)); }} onDragEnd={() => setDraggedPage(null)} onDragOver={stopDrag} onDrop={(event) => { event.preventDefault(); const from = Number(event.dataTransfer.getData("text/plain")); if (from && from !== number) onReorder(from, number); setDraggedPage(null); }}>
              <motion.button layout type="button" onClick={() => onSelect(number)} aria-label={`Select page ${number}`} aria-current={activePage === number ? "page" : undefined} className="focus-ring page-thumb group">
                <LazyPageThumbnail document={document} pageNumber={number} />
                <span className="page-thumb-number">{number}<span className="page-drag-hint">Drag to reorder</span></span>
              </motion.button>
              <div className="page-actions" aria-label={`Actions for page ${number}`}>
                <button type="button" className="focus-ring" onClick={() => onInsertBlank(number - 1)} disabled={isProcessing} title="Insert blank before" aria-label={`Insert blank before page ${number}`}><Plus size={12} /></button>
                <button type="button" className="focus-ring" onClick={() => onRotate(number)} disabled={isProcessing} title="Rotate page" aria-label={`Rotate page ${number}`}><RotateCw size={12} /></button>
                <button type="button" className="focus-ring" onClick={() => onDuplicate(number)} disabled={isProcessing} title="Duplicate page" aria-label={`Duplicate page ${number}`}><Copy size={12} /></button>
                <button type="button" className="focus-ring" onClick={() => onExtract(number)} disabled={isProcessing} title="Extract page" aria-label={`Extract page ${number}`}><Download size={12} /></button>
                <button type="button" className="focus-ring danger" onClick={() => onDelete(number)} disabled={!canDelete || isProcessing} title={canDelete ? "Delete page" : "A PDF must keep one page"} aria-label={`Delete page ${number}`}><Trash2 size={12} /></button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
