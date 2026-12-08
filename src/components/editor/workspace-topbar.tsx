import { ArrowDownToLine, FolderDown, LoaderCircle, Menu, Plus, ScanText, Settings2, Trash2 } from "lucide-react";
import { Brand } from "./brand";

type WorkspaceTopbarProps = {
  fileName: string | null;
  onOpen: () => void;
  onDownload: () => void;
  onExport: () => void;
  onSaveProject: () => void;
  hasEdits: boolean;
  isExporting: boolean;
  isSavingProject: boolean;
  onToggleSidebar: () => void;
  onOcr: () => void;
  onClearRecovery: () => void;
};

export function WorkspaceTopbar({ fileName, onOpen, onDownload, onExport, onSaveProject, hasEdits, isExporting, isSavingProject, onToggleSidebar, onOcr, onClearRecovery }: WorkspaceTopbarProps) {
  return (
    <header className="app-topbar glass-panel">
      <div className="flex min-w-0 items-center gap-3">
        <button className="focus-ring mobile-menu-button" onClick={onToggleSidebar} aria-label="Open navigation"><Menu size={18} /></button>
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
        <button onClick={onClearRecovery} title="Clear saved recovery data" aria-label="Clear saved recovery data" className="focus-ring topbar-icon-button hidden sm:grid"><Trash2 size={15}/></button>
        {fileName ? (
          <>
            <button onClick={onOcr} title="Recognize text on this page" aria-label="Recognize text on this page" className="focus-ring topbar-project-button"><ScanText size={14}/><span className="hidden lg:inline">OCR page</span></button>
            <button onClick={onSaveProject} disabled={isSavingProject} aria-label="Save editable project" title="Save editable project" className="focus-ring topbar-project-button">
              {isSavingProject ? <LoaderCircle size={14} className="animate-spin" /> : <FolderDown size={14} />}
              <span className="hidden md:inline">Save project</span>
            </button>
            <button className="focus-ring topbar-icon-button hidden sm:grid" aria-label="Document options" title="Document options"><Settings2 size={16} /></button>
            <button onClick={hasEdits ? onExport : onDownload} disabled={isExporting} aria-label={isExporting ? "Exporting PDF" : hasEdits ? "Export edited PDF" : "Download original PDF"} className="focus-ring topbar-download">
              {isExporting ? <LoaderCircle size={15} className="animate-spin" /> : <ArrowDownToLine size={15} />}
              <span className="hidden sm:inline">{isExporting ? "Exporting" : hasEdits ? "Export PDF" : "Download"}</span>
            </button>
          </>
        ) : (
          <button onClick={onOpen} className="focus-ring topbar-open"><Plus size={15} /><span>Open PDF</span></button>
        )}
      </div>
    </header>
  );
}
