"use client";

import { AnimatePresence, motion } from "motion/react";
import { ShieldCheck } from "lucide-react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { PageStrip } from "./page-strip";
import { PdfCanvas } from "./pdf-canvas";
import { ViewerToolbar } from "./viewer-toolbar";

type PdfViewerProps = {
  document: PDFDocumentProxy;
  page: PDFPageProxy | null;
  pageCount: number;
  activePage: number;
  zoom: number;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: number) => void;
};

export function PdfViewer({ document, page, pageCount, activePage, zoom, onPageChange, onZoomChange }: PdfViewerProps) {
  return (
    <div className="viewer-shell glass-panel">
      <ViewerToolbar activePage={activePage} pageCount={pageCount} zoom={zoom} onPageChange={onPageChange} onZoomChange={onZoomChange} />
      <div className="viewer-body">
        <PageStrip document={document} pageCount={pageCount} activePage={activePage} onSelect={onPageChange} />
        <div className="pdf-stage custom-scrollbar">
          <div className="pdf-stage-note"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Private preview <span className="text-slate-700">·</span> page {activePage} of {pageCount}</div>
          <AnimatePresence mode="wait">
            {page ? (
              <motion.div key={activePage} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .16 }}>
                <PdfCanvas page={page} scale={zoom} label={`Page ${activePage} of ${pageCount}`} />
              </motion.div>
            ) : <div className="pdf-loading"><span className="loading-ring" /><span>Preparing page…</span></div>}
          </AnimatePresence>
        </div>
      </div>
      <div className="viewer-footer"><span><ShieldCheck size={13} /> Processed locally in your browser</span><span className="footer-hint hidden sm:inline">Editing tools are the next build milestone</span></div>
    </div>
  );
}
