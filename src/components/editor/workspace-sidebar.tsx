import {
  ArrowRight,
  CircleHelp,
  FilePlus2,
  Files,
  FolderOpen,
  LayoutGrid,
  LockKeyhole,
  Plus,
  Sparkles,
  TextCursorInput,
} from "lucide-react";
import { Brand } from "./brand";

export function WorkspaceSidebar({ openFile, onAddText, hasDocument }: { openFile: () => void; onAddText: () => void; hasDocument: boolean }) {
  return (
    <>
      <div className="sidebar-brand"><Brand /></div>
      <button onClick={openFile} className="focus-ring sidebar-new-button"><FilePlus2 size={15} /><span>New workspace</span><span className="sidebar-plus"><Plus size={13} /></span></button>
      <div className="sidebar-section">
        <span className="eyebrow px-3">Workspace</span>
        <nav className="mt-2 grid gap-1" aria-label="Workspace navigation">
          <button className="sidebar-link sidebar-link-active"><LayoutGrid size={16} /><span>Editor</span><span className="nav-pip" /></button>
          <button onClick={openFile} className="sidebar-link"><FolderOpen size={16} /><span>Open a file</span><span className="sidebar-shortcut">Ctrl/⌘ O</span></button>
          <button className="sidebar-link" disabled title="Page organization is coming soon"><Files size={16} /><span>Organize pages</span><span className="soon-tag">Soon</span></button>
        </nav>
      </div>
      <div className="sidebar-section mt-7">
        <span className="eyebrow px-3">Coming into focus</span>
        <nav className="mt-2 grid gap-1" aria-label="Upcoming tools">
          <button onClick={onAddText} disabled={!hasDocument} className="sidebar-link" title={hasDocument ? "Click a page to add text" : "Open a PDF first"}><TextCursorInput size={16} /><span>Add text</span></button>
          <button className="sidebar-link" disabled title="Annotations are coming soon"><Sparkles size={16} /><span>Annotate</span></button>
        </nav>
      </div>
      <div className="sidebar-bottom">
        <div className="local-card">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-200"><span className="local-shield"><LockKeyhole size={13} /></span>Private by design</div>
          <p className="mt-2 text-[10px] leading-[1.55] text-slate-500">Your PDF stays in this browser session. It isn’t uploaded.</p>
          <div className="mt-3 flex items-center gap-1.5 text-[9px] text-emerald-200/70"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Local processing</div>
        </div>
        <button className="sidebar-link mt-3"><CircleHelp size={16} /><span>Help & feedback</span><ArrowRight size={14} className="ml-auto text-slate-600" /></button>
        <div className="sidebar-profile"><div className="profile-orb">E</div><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-medium text-slate-200">EgoTECH Studio</p><p className="mt-0.5 text-[9px] text-slate-500">Free workspace</p></div><span className="text-slate-500">•••</span></div>
      </div>
    </>
  );
}
