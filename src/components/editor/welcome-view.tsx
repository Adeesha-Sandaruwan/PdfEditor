"use client";

import { motion } from "motion/react";
import { BookOpenText, Cloud, FilePlus2, HardDrive, Highlighter, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { UploadCard } from "./upload-card";
import { useState } from "react";
import type { BlankPageSize } from "@/lib/pdf/create-blank-pdf";
import type { RecentRecoveryDraft } from "@/lib/pdf/local-recovery";
import type { SharedDocument } from "@/lib/collaboration/types";

type WelcomeViewProps = {
  error: string;
  isDragging: boolean;
  isLoading: boolean;
  onBrowse: () => void;
  onDrop: (file: File) => void;
  onDismissError: () => void;
  onCreateBlank: (pageSize: BlankPageSize) => void;
  localRecent: RecentRecoveryDraft[];
  cloudRecent: SharedDocument[];
  onOpenLocalRecent: (draft: RecentRecoveryDraft) => void;
  onOpenCloudRecent: (documentId: string) => void;
};

export function WelcomeView({ error, isDragging, isLoading, onBrowse, onDrop, onDismissError, onCreateBlank, localRecent, cloudRecent, onOpenLocalRecent, onOpenCloudRecent }: WelcomeViewProps) {
  const [blankPageSize, setBlankPageSize] = useState<BlankPageSize>("A4");
  return (
    <motion.section
      key="welcome"
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      transition={{ duration: .25 }}
      className="welcome-view"
    >
      <div className="welcome-heading">
        <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.19em] text-violet-200/65"><span className="h-px w-5 bg-violet-300/60" /> A calmer way to work with PDFs</div>
        <h2>Make room for <span>good work.</span></h2>
        <p>Your documents deserve a workspace that feels as clear as your thinking.</p>
      </div>
      {(localRecent.length > 0 || cloudRecent.length > 0) && <section className="recent-documents" aria-labelledby="recent-documents-title">
        <div className="recent-documents-heading"><div><span>Pick up where you left off</span><h3 id="recent-documents-title">Recent documents</h3></div><span className="recent-documents-count">{localRecent.length + cloudRecent.length} saved</span></div>
        <div className="recent-documents-grid">
          {cloudRecent.slice(0, 6).map((document) => <button key={`cloud:${document.id}`} className="recent-document-tile recent-cloud-tile" onClick={() => onOpenCloudRecent(document.id)} disabled={isLoading}>
            <span className="recent-document-icon"><Cloud size={17}/></span><span className="recent-document-copy"><strong>{document.title}</strong><small>{document.annotations.length} edits · {new Date(document.updated_at).toLocaleDateString()}</small></span><span className="recent-document-tag">Cloud</span>
          </button>)}
          {localRecent.filter((draft) => !cloudRecent.some((document) => document.title === draft.file.name)).slice(0, 6).map((draft) => <button key={`local:${draft.id}`} className="recent-document-tile" onClick={() => onOpenLocalRecent(draft)} disabled={isLoading}>
            <span className="recent-document-icon local"><HardDrive size={17}/></span><span className="recent-document-copy"><strong>{draft.file.name}</strong><small>{draft.annotations.length} edits · {new Date(draft.savedAt).toLocaleDateString()}</small></span><span className="recent-document-tag local">On this device</span>
          </button>)}
        </div>
      </section>}
      <UploadCard onBrowse={onBrowse} onDrop={onDrop} isDragging={isDragging} />
      <div className="blank-document-prompt"><span>Starting fresh?</span><label className="sr-only" htmlFor="blank-page-size">Blank page size</label><select id="blank-page-size" className="focus-ring" value={blankPageSize} onChange={(event) => setBlankPageSize(event.target.value as BlankPageSize)} disabled={isLoading}><option value="A4">A4</option><option value="Letter">US Letter</option></select><button type="button" className="focus-ring" onClick={() => onCreateBlank(blankPageSize)} disabled={isLoading}><FilePlus2 size={15} /> Create blank PDF</button></div>
      {error && <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} role="alert" className="error-banner"><span className="error-dot">!</span><p>{error}</p><button onClick={onDismissError} aria-label="Dismiss error"><X size={14} /></button></motion.div>}
      {isLoading && <div className="loading-toast" role="status"><span className="loading-ring" />Reading your PDF locally…</div>}
      <div className="feature-row">
        <div className="feature-card"><span className="feature-icon feature-icon-violet"><BookOpenText size={17} /></span><div><p>Read without friction</p><span>Pages, zoom, and easy navigation</span></div></div>
        <div className="feature-card"><span className="feature-icon feature-icon-blue"><ShieldCheck size={17} /></span><div><p>Stay in control</p><span>Your file stays right here</span></div></div>
        <div className="feature-card"><span className="feature-icon feature-icon-rose"><Highlighter size={17} /></span><div><p>Annotate with control</p><span>Text, highlights, shapes, and more</span></div></div>
      </div>
      <footer className="welcome-footer"><span>EGOTECH · PDF STUDIO</span><span><LockKeyhole size={12} /> Files are processed on this device</span><span className="hidden sm:inline">A thoughtful little PDF workspace</span></footer>
    </motion.section>
  );
}
