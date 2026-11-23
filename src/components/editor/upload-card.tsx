"use client";

import { motion } from "motion/react";
import { ArrowUpRight, FileUp, ShieldCheck, Sparkles } from "lucide-react";

type UploadCardProps = {
  onBrowse: () => void;
  onDrop: (file: File) => void;
  isDragging: boolean;
};

export function UploadCard({ onBrowse, onDrop, isDragging }: UploadCardProps) {
  return (
    <motion.div
      layout
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files.item(0);
        if (file) onDrop(file);
      }}
      className={`upload-card glass-panel group relative overflow-hidden rounded-[28px] p-7 sm:p-10 ${isDragging ? "upload-card-active" : ""}`}
    >
      <div className="upload-glow" aria-hidden="true" />
      <div className="relative z-[1] mx-auto flex max-w-[600px] flex-col items-center text-center">
        <motion.div
          initial={{ y: 8, opacity: 0, scale: .94 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: .42, ease: [.2, .8, .2, 1] }}
          className="upload-icon-wrap mb-6 grid h-[76px] w-[76px] place-items-center rounded-[24px]"
        >
          <span className="upload-icon-orbit" />
          <FileUp size={29} strokeWidth={1.55} className="relative z-[1] text-violet-100" />
          <Sparkles size={13} className="absolute right-3 top-3 text-fuchsia-200" />
        </motion.div>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/[.08] bg-white/[.035] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[.14em] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_#6ee7b7]" />
          Your browser. Your files.
        </div>
        <h2 className="max-w-[520px] text-[clamp(1.65rem,4vw,2.35rem)] font-semibold leading-[1.12] tracking-[-.055em] text-white">
          Your next PDF, <span className="gradient-ink">made manageable.</span>
        </h2>
        <p className="mt-3 max-w-[420px] text-[13px] leading-6 text-slate-400 sm:text-sm">
          A quieter workspace for the documents that matter. Open a PDF to explore your pages.
        </p>
        <motion.button
          whileHover={{ y: -2, boxShadow: "0 12px 34px rgba(139,92,246,.3)" }}
          whileTap={{ scale: .98 }}
          onClick={onBrowse}
          className="focus-ring primary-button mt-7 inline-flex min-h-12 items-center gap-2.5 rounded-[14px] px-5 text-[13px] font-semibold text-white"
        >
          <FileUp size={16} />
          Open a PDF
          <ArrowUpRight size={14} className="ml-1 text-violet-100/75" />
        </motion.button>
        <p className="mt-3 text-[11px] text-slate-500">or drop a PDF anywhere on this page</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/[.07] pt-5 text-[10px] text-slate-500 sm:gap-x-7 sm:text-[11px]">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} className="text-emerald-300/80" /> No document uploads</span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" />
          <span>PDF files · up to 250 MB</span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" />
          <span>Works in your browser</span>
        </div>
      </div>
    </motion.div>
  );
}
