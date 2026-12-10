"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ShieldCheck } from "lucide-react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { PageStrip } from "./page-strip";
import { PdfCanvas } from "./pdf-canvas";
import { ViewerToolbar } from "./viewer-toolbar";
import { TextPropertiesPanel } from "./text-properties-panel";
import type { TextAnnotation } from "@/lib/pdf/annotations";
import type { PdfSearchMatch, PdfSearchProgress } from "@/lib/pdf/search";
import type { PdfEditorTool } from "@/lib/pdf/types";
import type { PdfShapeTool } from "@/lib/pdf/types";
import type { PdfTextBlock } from "@/lib/pdf/text-blocks";
import { PdfSearchPanel } from "./pdf-search-panel";
import { AnnotationToolTray } from "./annotation-tool-tray";
import { RulerCanvas } from "./ruler-canvas";

type PdfViewerProps = {
  document: PDFDocumentProxy;
  page: PDFPageProxy | null;
  pageCount: number;
  activePage: number;
  zoom: number;
  tool: PdfEditorTool;
  annotations: TextAnnotation[];
  selectedAnnotation: TextAnnotation | null;
  canUndo: boolean;
  canRedo: boolean;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: number) => void;
  onToolChange: (tool: PdfEditorTool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCreateText: (x: number, y: number) => void;
  onDoubleClickText: (x: number, y: number) => void;
  onCreateInk: (points: { x: number; y: number }[]) => void;
  onCreateShape: (kind: PdfShapeTool, bounds: { x: number; y: number; width: number; height: number }) => void;
  onSelectAnnotation: (id: string) => void;
  onMoveAnnotation: (id: string, x: number, y: number) => void;
  onAnnotationChange: (id: string, changes: Partial<Pick<TextAnnotation, "text" | "fontFamily" | "fontSize" | "color" | "bold" | "italic" | "underline" | "strikethrough" | "textAlign" | "coverBoxes" | "fillColor" | "opacity" | "width" | "height" | "linkUrl">>) => void;
  onAnnotationDelete: () => void;
  onEditStart: () => void;
  onEditEnd: () => void;
  onCloseProperties: () => void;
  searchOpen: boolean;
  searchMatches: PdfSearchMatch[];
  activeSearchMatchId: string | null;
  searchProgress: PdfSearchProgress;
  isSearchIndexing: boolean;
  isSearchIndexed: boolean;
  searchError: string;
  onSearch: (query: string) => void;
  onSearchIndex: () => void;
  onSearchNavigate: (match: PdfSearchMatch) => void;
  onToggleSearch: () => void;
  onSelectExistingText: (block: PdfTextBlock, coverColor?: string) => void;
  onReorderPages: (from: number, to: number) => void;
  onRotatePage: (pageNumber: number) => void;
  onDuplicatePage: (pageNumber: number) => void;
  onDeletePage: (pageNumber: number) => void;
  onExtractPage: (pageNumber: number) => void;
  onInsertBlankPage: (position: number) => void;
  isPageProcessing: boolean;
  onChooseImage: () => void;
  annotationMode: boolean;
  pageStripVisible: boolean;
  onTogglePageStrip: () => void;
};

export function PdfViewer({ document, page, pageCount, activePage, zoom, tool, annotations, selectedAnnotation, canUndo, canRedo, onPageChange, onZoomChange, onToolChange, onUndo, onRedo, onCreateText, onDoubleClickText, onCreateInk, onCreateShape, onSelectAnnotation, onMoveAnnotation, onAnnotationChange, onAnnotationDelete, onEditStart, onEditEnd, onCloseProperties, searchOpen, searchMatches, activeSearchMatchId, searchProgress, isSearchIndexing, isSearchIndexed, searchError, onSearch, onSearchIndex, onSearchNavigate, onToggleSearch, onSelectExistingText, onReorderPages, onRotatePage, onDuplicatePage, onDeletePage, onExtractPage, onInsertBlankPage, isPageProcessing, onChooseImage, annotationMode, pageStripVisible, onTogglePageStrip }: PdfViewerProps) {
  const [rulersEnabled, setRulersEnabled] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const fitPage = () => {
    if (!page || !stageRef.current) return;
    const pageWidth = page.getViewport({ scale: 1 }).width;
    const availableWidth = Math.max(240, stageRef.current.clientWidth - 72);
    onZoomChange(Math.max(.5, Math.min(1.65, Number((availableWidth / pageWidth).toFixed(2)))));
  };
  useEffect(() => {
    if (!page || !stageRef.current) return;
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const width = page.getViewport({ scale: 1 }).width;
        const available = Math.max(240, stage.clientWidth - 72);
        onZoomChange(Math.max(.5, Math.min(1.65, Number((available / width).toFixed(2)))));
      });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(stageRef.current);
    fit();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [page, onZoomChange]);
  return (
    <div className="viewer-shell glass-panel">
      <ViewerToolbar activePage={activePage} pageCount={pageCount} zoom={zoom} tool={tool} canUndo={canUndo} canRedo={canRedo} onPageChange={onPageChange} onZoomChange={onZoomChange} onToolChange={onToolChange} onUndo={onUndo} onRedo={onRedo} onToggleSearch={onToggleSearch} isSearchOpen={searchOpen} onChooseImage={onChooseImage} rulersEnabled={rulersEnabled} onToggleRulers={() => setRulersEnabled((active) => !active)} onFitPage={fitPage} pageStripVisible={pageStripVisible} onTogglePageStrip={onTogglePageStrip} />
      {searchOpen && <PdfSearchPanel matches={searchMatches} activeMatchId={activeSearchMatchId} progress={searchProgress} isIndexing={isSearchIndexing} isIndexed={isSearchIndexed} error={searchError} onSearch={onSearch} onIndex={onSearchIndex} onNavigate={onSearchNavigate} onClose={onToggleSearch} />}
      {annotationMode && <AnnotationToolTray activeTool={tool} onSelectTool={onToolChange} onChooseImage={onChooseImage} rulersEnabled={rulersEnabled} onToggleRulers={() => setRulersEnabled((active) => !active)} />}
      <div className={`viewer-body ${selectedAnnotation ? "viewer-body-inspector" : ""} ${pageStripVisible ? "" : "viewer-body-page-strip-hidden"}`}>
        {pageStripVisible && <PageStrip document={document} pageCount={pageCount} activePage={activePage} canDelete={pageCount > 1} isProcessing={isPageProcessing} onSelect={onPageChange} onReorder={onReorderPages} onRotate={onRotatePage} onDuplicate={onDuplicatePage} onDelete={onDeletePage} onExtract={onExtractPage} onInsertBlank={onInsertBlankPage} />}
        <div ref={stageRef} className="pdf-stage custom-scrollbar">
          <div className="pdf-stage-note"><span className={`h-1.5 w-1.5 rounded-full ${tool === "replace" ? "bg-violet-300" : "bg-emerald-300"}`} /> {tool === "replace" ? "Click selectable text to replace it" : "Private preview"} <span className="text-slate-700">·</span> page {activePage} of {pageCount}</div>
          {tool === "replace" && <p className="replace-mode-note" role="status">Click selectable text to add a visual replacement. Scanned pages need OCR first; rotated or vertical text may not be selectable. Original PDF text remains underneath and this is not secure redaction.</p>}
          {tool === "highlight" && <p className="replace-mode-note" role="status">Tap a detected text run to highlight it precisely, or drag across the page to mark a custom area.</p>}
          <AnimatePresence mode="wait">
            {page ? (
                <RulerCanvas key={activePage} page={page} scale={zoom} enabled={rulersEnabled}><motion.div key={activePage} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .16 }}>
                <PdfCanvas
                  page={page}
                  scale={zoom}
                  label={`Page ${activePage} of ${pageCount}`}
                  pageIndex={activePage - 1}
                  annotations={annotations}
                  selectedId={selectedAnnotation?.id ?? null}
                  tool={tool}
                  onCreateText={onCreateText}
                  onDoubleClickText={onDoubleClickText}
                  onCreateInk={onCreateInk}
                  onCreateShape={onCreateShape}
                  onSelectAnnotation={onSelectAnnotation}
                  onAnnotationTextChange={(id, text, width) => onAnnotationChange(id, { text, width })}
                  onMoveAnnotation={(id, x, y) => onMoveAnnotation(id, x, y)}
                  onMoveStart={onEditStart}
                  onMoveEnd={onEditEnd}
                  searchMatches={searchMatches}
                  activeSearchMatchId={activeSearchMatchId}
                  selectedSourceBlockId={selectedAnnotation?.sourceBlockId ?? null}
                  onSelectExistingText={onSelectExistingText}
                />
                </motion.div></RulerCanvas>
            ) : <div className="pdf-loading"><span className="loading-ring" /><span>Preparing page…</span></div>}
          </AnimatePresence>
        </div>
        {selectedAnnotation && <TextPropertiesPanel annotation={selectedAnnotation} onChange={(changes) => onAnnotationChange(selectedAnnotation.id, changes)} onDelete={onAnnotationDelete} onClose={onCloseProperties} onEditStart={onEditStart} onEditEnd={onEditEnd} />}
      </div>
      <div className="viewer-footer"><span><ShieldCheck size={13} /> Processed locally in your browser</span><span className="footer-hint hidden sm:inline">Added text stays searchable in the exported PDF</span></div>
    </div>
  );
}
