import { ArrowDownToLine, Clock3, FolderDown, LoaderCircle, Menu, Plus, ScanText, Settings2, Trash2, Sun, Moon, Maximize2, Minimize2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "./brand";

type WorkspaceTopbarProps = {
  fileName: string | null;
  onOpen: () => void;
  onRecent: () => void;
  onExport: () => void;
  onSaveProject: () => void;
  hasEdits: boolean;
  isExporting: boolean;
  isSavingProject: boolean;
  onToggleSidebar: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebarCollapsed: () => void;
  onOcr: () => void;
  onDeleteDocument: () => void;
  deleteLabel: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  collaboration: ReactNode;
  focusCanvas: boolean;
  onToggleFocus: () => void;
};

export function WorkspaceTopbar({ fileName, onOpen, onRecent, onExport, onSaveProject, hasEdits, isExporting, isSavingProject, onToggleSidebar, sidebarCollapsed, onToggleSidebarCollapsed, onOcr, onDeleteDocument, deleteLabel, theme, onToggleTheme, collaboration, focusCanvas, onToggleFocus }: WorkspaceTopbarProps) {
  return (
    <header className="app-topbar glass-panel">
      <div className="flex min-w-0 items-center gap-3">
        <button className="focus-ring mobile-menu-button" onClick={onToggleSidebar} aria-label="Open navigation"><Menu size={18} /></button>
        <button className="focus-ring desktop-sidebar-toggle" onClick={onToggleSidebarCollapsed} aria-label={sidebarCollapsed ? "Show navigation sidebar" : "Hide navigation sidebar"} aria-pressed={sidebarCollapsed} title={sidebarCollapsed ? "Show navigation sidebar" : "Hide navigation sidebar"}>{sidebarCollapsed ? <PanelLeftOpen size={17}/> : <PanelLeftClose size={17}/>}</button>
        <div className="topbar-brand-mobile"><Brand compact /></div>
        <span className="topbar-divider hidden sm:block" />
        <div className="min-w-0">
          <p className="topbar-kicker hidden sm:block">YOUR DOCUMENT SPACE</p>
          <div className="flex items-center gap-2">
            <h1 className="topbar-title truncate">{fileName ?? "Workspace"}</h1>
            {fileName && <span className="filetype-chip">PDF</span>}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <div className="connection-pill hidden sm:inline-flex"><span /> On device</div>
        <button onClick={onRecent} aria-label="Open recent documents" title="Recent documents" className="focus-ring topbar-project-button"><Clock3 size={14}/><span className="hidden md:inline">Recent</span></button>
        {collaboration}
        {fileName && <button onClick={onToggleFocus} title={focusCanvas ? "Exit focused canvas" : "Focus on page"} aria-label={focusCanvas ? "Exit focused canvas" : "Focus on page"} aria-pressed={focusCanvas} className="focus-ring topbar-icon-button"><span className="sr-only">{focusCanvas ? "Exit focus" : "Focus canvas"}</span>{focusCanvas ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>}
        <button onClick={onToggleTheme} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} className="focus-ring topbar-icon-button"><span className="sr-only">{theme === "dark" ? <Sun size={15}/> : <Moon size={15}/>}</span>{theme === "dark" ? <Sun size={15}/> : <Moon size={15}/>}</button>
        {fileName ? (
          <>
            <button onClick={onDeleteDocument} title={deleteLabel} aria-label={deleteLabel} className="focus-ring topbar-icon-button"><Trash2 size={15}/></button>
            <button onClick={onOcr} title="Recognize text on this page" aria-label="Recognize text on this page" className="focus-ring topbar-project-button"><ScanText size={14}/><span className="hidden lg:inline">OCR page</span></button>
            <button onClick={onSaveProject} disabled={isSavingProject} aria-label="Save editable project" title="Save editable project" className="focus-ring topbar-project-button">
              {isSavingProject ? <LoaderCircle size={14} className="animate-spin" /> : <FolderDown size={14} />}
              <span className="hidden md:inline">Save project</span>
            </button>
            <button className="focus-ring topbar-icon-button hidden sm:grid" aria-label="Document options" title="Document options"><Settings2 size={16} /></button>
            <button onClick={onExport} disabled={isExporting} aria-label={isExporting ? "Exporting PDF" : "Choose PDF export options"} className="focus-ring topbar-download">
              {isExporting ? <LoaderCircle size={15} className="animate-spin" /> : <ArrowDownToLine size={15} />}
              <span className="hidden sm:inline">{isExporting ? "Exporting" : hasEdits ? "Export PDF" : "Export options"}</span>
            </button>
          </>
        ) : (
          <button onClick={onOpen} className="focus-ring topbar-open"><Plus size={15} /><span>Open PDF</span></button>
        )}
      </div>
    </header>
  );
}
