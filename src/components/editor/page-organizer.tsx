"use client";

import { useRef, useState, type DragEvent } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, Download, FilePlus2, ListChecks, Redo2, RotateCw, Trash2, Undo2, X } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { LazyPageThumbnail } from "./page-strip";

type PageOrganizerProps = {
  document: PDFDocumentProxy;
  pageCount: number;
  activePage: number;
  selectedPages: number[];
  isProcessing: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectPage: (page: number) => void;
  onSelectionChange: (pages: number[]) => void;
  onReorder: (from: number, to: number) => void;
  onRotate: (pages: number[]) => void;
  onDuplicate: (pages: number[]) => void;
  onDelete: (pages: number[]) => void;
  onExtract: (pages: number[]) => void;
  onInsertBlank: (position: number) => void;
};

export function PageOrganizer({ document, pageCount, activePage, selectedPages, isProcessing, canUndo, canRedo, onUndo, onRedo, onSelectPage, onSelectionChange, onReorder, onRotate, onDuplicate, onDelete, onExtract, onInsertBlank }: PageOrganizerProps) {
  const [draggedPage, setDraggedPage] = useState<number | null>(null);
  const rangeAnchor = useRef<number | null>(null);
  const pagesPerWindow = 40;
  const start = Math.floor((activePage - 1) / pagesPerWindow) * pagesPerWindow;
  const end = Math.min(pageCount, start + pagesPerWindow);
  const visiblePages = Array.from({ length: end - start }, (_, index) => start + index + 1);
  const selected = new Set(selectedPages);
  const togglePage = (page: number, event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.shiftKey && rangeAnchor.current !== null) {
      const first = Math.min(rangeAnchor.current, page);
      const last = Math.max(rangeAnchor.current, page);
      onSelectionChange(Array.from({ length: last - first + 1 }, (_, index) => first + index));
    } else if (event.metaKey || event.ctrlKey) {
      onSelectionChange(selected.has(page) ? selectedPages.filter((item) => item !== page) : [...selectedPages, page].sort((a, b) => a - b));
      rangeAnchor.current = page;
    } else {
      onSelectionChange([page]);
      rangeAnchor.current = page;
    }
  };
  const stopDrag = (event: DragEvent) => event.preventDefault();
  const run = (action: (pages: number[]) => void) => action(selectedPages.length ? selectedPages : [activePage]);

  return (
    <section className="page-organizer-workspace" aria-label="Organize PDF pages">
      <header className="organizer-heading">
        <div><p className="eyebrow">DOCUMENT STRUCTURE</p><h2>Organize pages</h2><p>Reorder, rotate, duplicate, extract, or remove pages.</p></div>
        <div className="organizer-heading-actions"><button type="button" className="focus-ring organizer-insert-before" onClick={() => onInsertBlank((selectedPages.length ? Math.min(...selectedPages) : activePage) - 1)} disabled={isProcessing}><FilePlus2 size={14} /> Insert before</button><button type="button" className="focus-ring organizer-add-page" onClick={() => onInsertBlank(pageCount)} disabled={isProcessing}><FilePlus2 size={15} /> Add blank page</button></div>
      </header>
      <div className="organizer-toolbar">
        <div className="organizer-selection-count" aria-live="polite">{selectedPages.length ? `${selectedPages.length} page${selectedPages.length === 1 ? "" : "s"} selected` : `${pageCount} pages`}</div>
        <div className="organizer-history-controls"><button type="button" className="focus-ring" onClick={onUndo} disabled={!canUndo || isProcessing} aria-label="Undo page or annotation change"><Undo2 size={14} /> Undo</button><button type="button" className="focus-ring" onClick={onRedo} disabled={!canRedo || isProcessing} aria-label="Redo page or annotation change"><Redo2 size={14} /> Redo</button></div>
        <div className="organizer-select-controls"><button type="button" className="focus-ring" onClick={() => onSelectionChange(visiblePages)} disabled={isProcessing}><ListChecks size={13} /> Select visible</button>{selectedPages.length > 0 && <button type="button" className="focus-ring" onClick={() => onSelectionChange([])} disabled={isProcessing}><X size={13} /> Clear</button>}</div>
        <div className="organizer-actions">
          <button type="button" className="focus-ring" onClick={() => run(onRotate)} disabled={isProcessing}><RotateCw size={14} /><span>Rotate</span></button>
          <button type="button" className="focus-ring" onClick={() => run(onDuplicate)} disabled={isProcessing}><Copy size={14} /><span>Duplicate</span></button>
          <button type="button" className="focus-ring" onClick={() => run(onExtract)} disabled={isProcessing}><Download size={14} /><span>Extract</span></button>
          <button type="button" className="focus-ring organizer-delete" onClick={() => run(onDelete)} disabled={isProcessing || (selectedPages.length >= pageCount)}><Trash2 size={14} /><span>Delete</span></button>
        </div>
      </div>
      {pageCount > pagesPerWindow && <nav className="organizer-page-window" aria-label="Page thumbnail range">
        <button type="button" className="focus-ring" onClick={() => onSelectPage(Math.max(1, start))} disabled={start === 0}><ChevronLeft size={15} /> Previous</button>
        <span>Pages {start + 1}–{end} of {pageCount}</span>
        <button type="button" className="focus-ring" onClick={() => onSelectPage(Math.min(pageCount, end + 1))} disabled={end >= pageCount}>Next <ChevronRight size={15} /></button>
      </nav>}
      {isProcessing && <p className="organizer-processing" role="status">Applying page changes…</p>}
      <div className="organizer-grid" aria-label="Pages. Use the selection boxes to choose multiple pages; drag a page to reorder it.">
        {visiblePages.map((number) => (
          <article key={`${document.loadingTask.docId ?? "pdf"}-${number}`} className={`organizer-card ${activePage === number ? "organizer-card-active" : ""} ${selected.has(number) ? "organizer-card-selected" : ""} ${draggedPage === number ? "organizer-card-dragging" : ""}`} draggable={!isProcessing} onDragStart={(event) => { setDraggedPage(number); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", String(number)); }} onDragEnd={() => setDraggedPage(null)} onDragOver={stopDrag} onDrop={(event) => { event.preventDefault(); const from = Number(event.dataTransfer.getData("text/plain")); if (from && from !== number) onReorder(from, number); setDraggedPage(null); }}>
            <div className="organizer-card-top"><span>Page {number}</span><button type="button" className="focus-ring organizer-select-page" aria-label={`${selected.has(number) ? "Deselect" : "Select"} page ${number}`} aria-pressed={selected.has(number)} onClick={(event) => togglePage(number, event)} disabled={isProcessing}>{selected.has(number) && <Check size={13} />}</button></div>
            <button type="button" className="focus-ring organizer-preview" onClick={() => onSelectPage(number)} aria-label={`Preview page ${number}`} aria-current={activePage === number ? "page" : undefined}><LazyPageThumbnail document={document} pageNumber={number} /></button>
            <div className="organizer-card-actions"><button type="button" className="focus-ring" title="Move page up" aria-label={`Move page ${number} up`} onClick={() => onReorder(number, number - 1)} disabled={isProcessing || number === 1}><ChevronUp size={14} /></button><button type="button" className="focus-ring" title="Move page down" aria-label={`Move page ${number} down`} onClick={() => onReorder(number, number + 1)} disabled={isProcessing || number === pageCount}><ChevronDown size={14} /></button><button type="button" className="focus-ring" title="Rotate page" aria-label={`Rotate page ${number}`} onClick={() => onRotate([number])} disabled={isProcessing}><RotateCw size={14} /></button><button type="button" className="focus-ring" title="Duplicate page" aria-label={`Duplicate page ${number}`} onClick={() => onDuplicate([number])} disabled={isProcessing}><Copy size={14} /></button><button type="button" className="focus-ring" title="Extract page" aria-label={`Extract page ${number}`} onClick={() => onExtract([number])} disabled={isProcessing}><Download size={14} /></button><button type="button" className="focus-ring" title="Delete page" aria-label={`Delete page ${number}`} onClick={() => onDelete([number])} disabled={isProcessing || pageCount === 1}><Trash2 size={14} /></button></div>
          </article>
        ))}
      </div>
      <footer className="organizer-footer">Select multiple pages with Ctrl/⌘-click, or select a range with Shift-click. Drag cards to change their order.</footer>
    </section>
  );
}
