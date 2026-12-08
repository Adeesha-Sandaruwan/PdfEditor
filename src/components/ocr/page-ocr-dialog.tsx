"use client";

import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, ScanText, X } from "lucide-react";
import type { PDFPageProxy } from "pdfjs-dist";
import { recognizePage } from "@/lib/ocr";
import type { OcrProgress, OcrWord } from "@/lib/ocr/types";

type Props = { page: PDFPageProxy; pageNumber: number; remaining: number; onClose: () => void; onAccept: (words: OcrWord[]) => void };
const MAX_REVIEW_WORDS = 500;
export function PageOcrDialog({ page, pageNumber, remaining, onClose, onAccept }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [words, setWords] = useState<OcrWord[]>([]);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [busy, setBusy] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => controller.current?.abort(), []);
  const start = async () => {
    setBusy(true); setError(""); setWords([]); setHasRun(false);
    const abort = new AbortController(); controller.current = abort;
    try {
      const viewport = page.getViewport({ scale: Math.min(2, Math.sqrt(20_000_000 / (page.getViewport({ scale: 1 }).width * page.getViewport({ scale: 1 }).height))) });
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("OCR canvas is unavailable.");
      canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser could not prepare the page for OCR.");
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      const result = await recognizePage(canvas, { language: "eng", signal: abort.signal, onProgress: setProgress });
      setWords(result.words.slice(0, MAX_REVIEW_WORDS));
      setHasRun(true);
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === "AbortError")) setError(cause instanceof Error ? cause.message : "Recognition could not be completed.");
    } finally { if (controller.current === abort) controller.current = null; setBusy(false); }
  };
  const cancel = () => controller.current?.abort();
  const acceptReviewedWords = () => {
    const fields = [...document.querySelectorAll<HTMLInputElement>("[data-ocr-id]")];
    const accepted = words.flatMap((word, index) => {
      const field = fields[index];
      const checked = field?.closest("label")?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked;
      const text = field?.value.trim() ?? word.text;
      return checked && text ? [{ ...word, text }] : [];
    }).slice(0, remaining);
    onAccept(accepted);
  };
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="ocr-title" className="glass-panel flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14151f] shadow-2xl">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><h2 id="ocr-title" className="flex items-center gap-2 text-sm font-semibold"><ScanText size={17}/> Recognize page {pageNumber}</h2><p className="mt-1 text-xs text-slate-400">Local processing · English · Review every result before adding it.</p></div><button className="focus-ring rounded-lg p-2 text-slate-400" aria-label="Close OCR" disabled={busy} onClick={onClose}><X size={16}/></button></header>
      <div className="space-y-3 overflow-y-auto p-5">
        <canvas ref={canvasRef} className="hidden" />
        <div className="rounded-xl border border-amber-300/15 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100/80">The OCR engine may download its language model the first time. Page content stays in your browser; recognition currently requires an internet connection for the engine assets.</div>
        {busy && <div role="status" className="rounded-xl border border-white/10 p-4"><div className="flex items-center gap-2 text-sm"><LoaderCircle size={16} className="animate-spin"/>{progress?.status ?? "Preparing page…"}</div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-400 transition-all" style={{width:`${Math.round((progress?.progress ?? 0)*100)}%`}}/></div><button onClick={cancel} className="mt-3 text-xs text-slate-400 underline">Cancel recognition</button></div>}
        {error && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-200">{error}</p>}
        {!busy && words.length === 0 && <div className="py-5 text-center"><p className="text-sm text-slate-300">{hasRun ? "No words were recognized on this page." : "Scan this page for text"}</p><button onClick={() => void start()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-violet-500 px-4 py-2 text-sm font-medium text-white"><ScanText size={15}/> {hasRun ? "Try again" : "Start recognition"}</button></div>}
        {words.length > 0 && <><div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400"><span>{words.length} words available for review{words.length === MAX_REVIEW_WORDS ? " (review is capped at 500 words per page)" : ""}.</span><span>{remaining > 0 ? `Select up to ${remaining}; extra words are skipped.` : "The document object limit is reached. Remove an object before adding OCR text."}</span></div><div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">{words.map((word) => <label key={word.id} className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[.025] p-2"><input type="checkbox" defaultChecked className="accent-violet-400"/><input aria-label={`Correct ${word.text}`} defaultValue={word.text} data-ocr-id={word.id} className="min-w-0 flex-1 bg-transparent text-sm outline-none"/><span title="OCR confidence" className={`text-[10px] ${word.confidence < 55 ? "text-amber-300" : "text-slate-500"}`}>{Math.round(word.confidence)}%</span></label>)}</div></>}
      </div>
      <footer className="flex justify-end gap-2 border-t border-white/10 px-5 py-3"><button onClick={onClose} disabled={busy} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Close</button>{words.length > 0 && <button disabled={remaining <= 0} onClick={acceptReviewedWords} className="inline-flex items-center gap-2 rounded-lg bg-violet-500 px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"><Check size={14}/> Add reviewed text</button>}</footer>
    </section>
  </div>;
}
