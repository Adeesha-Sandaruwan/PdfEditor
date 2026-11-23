import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";

type ViewerToolbarProps = {
  activePage: number;
  pageCount: number;
  zoom: number;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: number) => void;
};

export function ViewerToolbar({ activePage, pageCount, zoom, onPageChange, onZoomChange }: ViewerToolbarProps) {
  return (
    <div className="viewer-toolbar">
      <div className="flex items-center gap-1">
        <span className="viewer-tool-label hidden sm:inline">Preview</span>
        <span className="toolbar-separator hidden sm:block" />
        <button onClick={() => onPageChange(activePage - 1)} disabled={activePage <= 1} className="focus-ring viewer-icon-button" aria-label="Previous page"><ChevronLeft size={16} /></button>
        <label className="page-indicator"><input aria-label="Current page" inputMode="numeric" value={activePage} onChange={(event) => { const number = Number(event.target.value); if (Number.isFinite(number) && number > 0) onPageChange(number); }} /> <span>/ {pageCount}</span></label>
        <button onClick={() => onPageChange(activePage + 1)} disabled={activePage >= pageCount} className="focus-ring viewer-icon-button" aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
      <div className="flex items-center gap-1">
        <button onClick={() => onZoomChange(Math.max(.5, Number((zoom - .1).toFixed(2))))} disabled={zoom <= .5} className="focus-ring viewer-icon-button" aria-label="Zoom out"><Minus size={15} /></button>
        <button onClick={() => onZoomChange(1)} className="focus-ring zoom-readout" aria-label="Reset zoom">{Math.round(zoom * 100)}%</button>
        <button onClick={() => onZoomChange(Math.min(2, Number((zoom + .1).toFixed(2))))} disabled={zoom >= 2} className="focus-ring viewer-icon-button" aria-label="Zoom in"><Plus size={15} /></button>
      </div>
    </div>
  );
}
