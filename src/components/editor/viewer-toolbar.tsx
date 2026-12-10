import { CaseSensitive, ChevronLeft, ChevronRight, Circle, Highlighter, ImagePlus, Minus, Plus, Redo2, Ruler, Search, Square, TextCursorInput, Undo2, Waypoints, Scan, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { PdfEditorTool } from "@/lib/pdf/types";

type ViewerToolbarProps = {
  activePage: number;
  pageCount: number;
  zoom: number;
  tool: PdfEditorTool;
  canUndo: boolean;
  canRedo: boolean;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: number) => void;
  onToolChange: (tool: PdfEditorTool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleSearch: () => void;
  isSearchOpen: boolean;
  onChooseImage: () => void;
  rulersEnabled: boolean;
  onToggleRulers: () => void;
  onFitPage: () => void;
  pageStripVisible: boolean;
  onTogglePageStrip: () => void;
};

export function ViewerToolbar({ activePage, pageCount, zoom, tool, canUndo, canRedo, onPageChange, onZoomChange, onToolChange, onUndo, onRedo, onToggleSearch, isSearchOpen, onChooseImage, rulersEnabled, onToggleRulers, onFitPage, pageStripVisible, onTogglePageStrip }: ViewerToolbarProps) {
  return (
    <div className="viewer-toolbar">
      <div className="flex items-center gap-1">
        <span className="viewer-tool-label hidden sm:inline">Preview</span>
        <span className="toolbar-separator hidden sm:block" />
        <button onClick={() => onToolChange(tool === "text" ? "select" : "text")} aria-label="Click on the page to add text" aria-pressed={tool === "text"} className={`focus-ring text-tool-button ${tool === "text" ? "text-tool-button-active" : ""}`} title="Click on the page to add text"><TextCursorInput size={14} /><span className="hidden sm:inline">Text</span></button>
        <button onClick={() => onToolChange(tool === "replace" ? "select" : "replace")} aria-label="Select existing text to replace" aria-pressed={tool === "replace"} className={`focus-ring text-tool-button ${tool === "replace" ? "text-tool-button-active" : ""}`} title="Select existing text to replace"><CaseSensitive size={14} /><span className="hidden sm:inline">Replace</span></button>
        <button onClick={() => onToolChange(tool === "rectangle" ? "select" : "rectangle")} aria-label="Add rectangle" aria-pressed={tool === "rectangle"} className={`focus-ring viewer-icon-button ${tool === "rectangle" ? "viewer-icon-button-active" : ""}`} title="Add rectangle"><Square size={14} /></button>
        <button onClick={() => onToolChange(tool === "ellipse" ? "select" : "ellipse")} aria-label="Add ellipse" aria-pressed={tool === "ellipse"} className={`focus-ring viewer-icon-button ${tool === "ellipse" ? "viewer-icon-button-active" : ""}`} title="Add ellipse"><Circle size={14} /></button>
        <button onClick={() => onToolChange(tool === "highlight" ? "select" : "highlight")} aria-label="Add highlight" aria-pressed={tool === "highlight"} className={`focus-ring viewer-icon-button ${tool === "highlight" ? "viewer-icon-button-active" : ""}`} title="Add highlight"><Highlighter size={14} /></button>
        <button onClick={() => onToolChange(tool === "line" ? "select" : "line")} aria-label="Add line" aria-pressed={tool === "line"} className={`focus-ring viewer-icon-button ${tool === "line" ? "viewer-icon-button-active" : ""}`} title="Add line"><Waypoints size={14} /></button>
        <button onClick={onChooseImage} aria-label="Add image" className="focus-ring viewer-icon-button" title="Add image"><ImagePlus size={14} /></button>
        <button onClick={onToggleSearch} aria-label="Search this PDF" aria-pressed={isSearchOpen} className={`focus-ring viewer-icon-button ${isSearchOpen ? "viewer-icon-button-active" : ""}`} title="Search this PDF (Ctrl/⌘+F)"><Search size={15} /></button>
        <button onClick={onToggleRulers} aria-label={rulersEnabled ? "Hide rulers and guides" : "Show rulers and guides"} aria-pressed={rulersEnabled} className={`focus-ring viewer-icon-button ${rulersEnabled ? "viewer-icon-button-active" : ""}`} title="Toggle rulers and alignment guides"><Ruler size={15}/></button>
        <button onClick={onTogglePageStrip} aria-label={pageStripVisible ? "Hide page thumbnails" : "Show page thumbnails"} aria-pressed={pageStripVisible} className={`focus-ring viewer-icon-button ${pageStripVisible ? "" : "viewer-icon-button-active"}`} title={pageStripVisible ? "Hide page thumbnails" : "Show page thumbnails"}>{pageStripVisible ? <PanelLeftClose size={15}/> : <PanelLeftOpen size={15}/>}</button>
        <span className="toolbar-separator" />
        <button onClick={() => onPageChange(activePage - 1)} disabled={activePage <= 1} className="focus-ring viewer-icon-button" aria-label="Previous page"><ChevronLeft size={16} /></button>
        <label className="page-indicator"><input aria-label="Current page" inputMode="numeric" value={activePage} onChange={(event) => { const number = Number(event.target.value); if (Number.isFinite(number) && number > 0) onPageChange(number); }} /> <span>/ {pageCount}</span></label>
        <button onClick={() => onPageChange(activePage + 1)} disabled={activePage >= pageCount} className="focus-ring viewer-icon-button" aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
      <div className="flex items-center gap-1">
        <button onClick={onUndo} disabled={!canUndo} className="focus-ring history-button" aria-label="Undo text edit" title="Undo"><Undo2 size={14} /></button>
        <button onClick={onRedo} disabled={!canRedo} className="focus-ring history-button" aria-label="Redo text edit" title="Redo"><Redo2 size={14} /></button>
        <span className="toolbar-separator mx-1" />
        <button onClick={onFitPage} className="focus-ring viewer-icon-button" aria-label="Fit page to workspace" title="Fit page to workspace"><Scan size={15} /></button>
        <button onClick={() => onZoomChange(Math.max(.5, Number((zoom - .1).toFixed(2))))} disabled={zoom <= .5} className="focus-ring viewer-icon-button" aria-label="Zoom out"><Minus size={15} /></button>
        <button onClick={() => onZoomChange(1)} className="focus-ring zoom-readout" aria-label="Reset zoom">{Math.round(zoom * 100)}%</button>
        <button onClick={() => onZoomChange(Math.min(2, Number((zoom + .1).toFixed(2))))} disabled={zoom >= 2} className="focus-ring viewer-icon-button" aria-label="Zoom in"><Plus size={15} /></button>
      </div>
    </div>
  );
}
