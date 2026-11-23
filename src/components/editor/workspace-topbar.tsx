import { ArrowDownToLine, Menu, Plus, Settings2 } from "lucide-react";
import { Brand } from "./brand";

type WorkspaceTopbarProps = {
  fileName: string | null;
  onOpen: () => void;
  onDownload: () => void;
  onToggleSidebar: () => void;
};

export function WorkspaceTopbar({ fileName, onOpen, onDownload, onToggleSidebar }: WorkspaceTopbarProps) {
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
        {fileName ? (
          <>
            <button className="focus-ring topbar-icon-button hidden sm:grid" aria-label="Document options" title="Document options"><Settings2 size={16} /></button>
            <button onClick={onDownload} className="focus-ring topbar-download"><ArrowDownToLine size={15} /><span className="hidden sm:inline">Download</span></button>
          </>
        ) : (
          <button onClick={onOpen} className="focus-ring topbar-open"><Plus size={15} /><span>Open PDF</span></button>
        )}
      </div>
    </header>
  );
}
