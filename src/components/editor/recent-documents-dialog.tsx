"use client";

import { useEffect } from "react";
import { Clock3, FilePlus2, X } from "lucide-react";
import type { RecentRecoveryDraft } from "@/lib/pdf/local-recovery";
import type { SharedDocument } from "@/lib/collaboration/types";
import { RecentDocumentCard } from "./recent-document-card";

type Props = {
  local: RecentRecoveryDraft[];
  cloud: SharedDocument[];
  busy: boolean;
  onClose: () => void;
  onOpenLocal: (draft: RecentRecoveryDraft) => void;
  onOpenCloud: (documentId: string) => void;
  onNew: () => void;
};

export function RecentDocumentsDialog({ local, cloud, busy, onClose, onOpenLocal, onOpenCloud, onNew }: Props) {
  const hasDocuments = local.length + cloud.length > 0;
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return <div className="recent-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="recent-dialog glass-panel" role="dialog" aria-modal="true" aria-labelledby="recent-dialog-title">
      <header className="recent-dialog-header"><div className="flex items-center gap-3"><span className="recent-dialog-icon"><Clock3 size={18}/></span><div><p className="recent-dialog-kicker">YOUR LIBRARY</p><h2 id="recent-dialog-title">Recent documents</h2></div></div><button type="button" onClick={onClose} className="focus-ring topbar-icon-button" aria-label="Close recent documents"><X size={17}/></button></header>
      <div className="recent-dialog-body custom-scrollbar">
        {cloud.length > 0 && <section className="recent-dialog-section"><div className="recent-dialog-section-heading"><h3>Cloud workspace</h3><span>{cloud.length}</span></div><div className="recent-dialog-grid">{cloud.map((document) => <RecentDocumentCard key={`cloud:${document.id}`} cloudDocument={document} disabled={busy} instanceId="dialog" onClick={() => { onOpenCloud(document.id); onClose(); }}/>)}</div></section>}
        {local.length > 0 && <section className="recent-dialog-section"><div className="recent-dialog-section-heading"><h3>On this device</h3><span>{local.length}</span></div><div className="recent-dialog-grid">{local.map((draft) => <RecentDocumentCard key={`local:${draft.id}`} draft={draft} disabled={busy} instanceId="dialog" onClick={() => { onOpenLocal(draft); onClose(); }}/>)}</div></section>}
        {!hasDocuments && <div className="recent-dialog-empty"><span><FilePlus2 size={22}/></span><h3>Your recent work will show here</h3><p>Open a PDF or create a document. Saved documents stay available from this menu.</p></div>}
      </div>
      <footer className="recent-dialog-footer"><span>Local files stay on this device. Cloud files are stored in your EgoTECH account.</span><button type="button" className="focus-ring topbar-open" onClick={() => { onClose(); onNew(); }}><FilePlus2 size={15}/> New workspace</button></footer>
    </section>
  </div>;
}
