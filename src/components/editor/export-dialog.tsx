"use client";

import { Archive, ArrowDownToLine, FileImage, FileLock2, LoaderCircle, X } from "lucide-react";

type Props = { busy: boolean; progress: { current: number; total: number } | null; onClose: () => void; onCancel: () => void; onPreserve: () => void; onFlatten: () => void; onProject: () => void };
export function ExportDialog({ busy, progress, onClose, onCancel, onPreserve, onFlatten, onProject }: Props) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="export-title" className="glass-panel w-full max-w-xl rounded-2xl border border-white/10 bg-[#14151f] p-5 shadow-2xl">
      <header className="flex items-start justify-between"><div><h2 id="export-title" className="text-base font-semibold">Choose an export</h2><p className="mt-1 text-xs text-slate-400">Pick the copy that fits how you need to use this document.</p></div><button disabled={busy} onClick={onClose} aria-label="Close export options" className="rounded-lg p-2 text-slate-400"><X size={16}/></button></header>
      {busy && progress && <div role="status" className="mt-4 rounded-lg border border-violet-300/15 bg-violet-300/5 p-3 text-xs text-violet-100">Flattening page {progress.current} of {progress.total}<div className="mt-2 h-1 overflow-hidden rounded bg-white/10"><div className="h-full bg-violet-400" style={{width:`${progress.total ? progress.current / progress.total * 100 : 0}%`}}/></div></div>}
      <div className="mt-5 grid gap-3">
        <button disabled={busy} onClick={onPreserve} className="flex items-start gap-3 rounded-xl border border-white/10 p-4 text-left transition hover:border-violet-300/30 hover:bg-white/[.03]"><FileLock2 size={18} className="mt-0.5 text-violet-300"/><span><strong className="block text-sm">PDF with edits · preserve original</strong><small className="mt-1 block leading-5 text-slate-400">Keeps original page text, links, and forms where supported. Covered source content can still be recovered; this is not secure redaction.</small></span></button>
        <button disabled={busy} onClick={onFlatten} className="flex items-start gap-3 rounded-xl border border-white/10 p-4 text-left transition hover:border-violet-300/30 hover:bg-white/[.03]"><FileImage size={18} className="mt-0.5 text-violet-300"/><span><strong className="block text-sm">Flattened PDF · image pages</strong><small className="mt-1 block leading-5 text-slate-400">Bakes visible edits into page images. Removes searchable text, links, form fields, accessibility structure, and interactive elements. Harder to edit or recover later.</small></span></button>
        <button disabled={busy} onClick={onProject} className="flex items-start gap-3 rounded-xl border border-white/10 p-4 text-left transition hover:border-violet-300/30 hover:bg-white/[.03]"><Archive size={18} className="mt-0.5 text-violet-300"/><span><strong className="block text-sm">Editable project · .egopdf</strong><small className="mt-1 block leading-5 text-slate-400">Keeps the original PDF and your editor objects together so you can continue in EgoTECH PDF Studio.</small></span></button>
      </div>
      {busy && <p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><LoaderCircle size={13} className="animate-spin"/>Preparing your local export… <button onClick={onCancel} className="ml-auto underline">Cancel</button></p>}
      <div className="mt-4 flex justify-end"><button disabled={busy} onClick={onClose} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300"><ArrowDownToLine size={13}/> Close</button></div>
    </section>
  </div>;
}
