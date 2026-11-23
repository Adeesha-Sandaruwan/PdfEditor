"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { PdfCanvas } from "./pdf-canvas";

type PageStripProps = {
  document: PDFDocumentProxy;
  pageCount: number;
  activePage: number;
  onSelect: (pageNumber: number) => void;
};

export function PageStrip({ document, pageCount, activePage, onSelect }: PageStripProps) {
  const [loadedPages, setLoadedPages] = useState<{ document: PDFDocumentProxy; pages: Record<number, PDFPageProxy> } | null>(null);
  const pages = loadedPages?.document === document ? loadedPages.pages : {};

  useEffect(() => {
    let active = true;
    const load = async () => {
      const firstPages = await Promise.all(
        Array.from({ length: Math.min(pageCount, 12) }, (_, index) => index + 1).map((number) =>
          document.getPage(number).then((page) => [number, page] as const),
        ),
      );
      if (active) setLoadedPages({ document, pages: Object.fromEntries(firstPages) });
    };
    void load();
    return () => { active = false; };
  }, [document, pageCount]);

  return (
    <aside className="page-strip custom-scrollbar" aria-label="PDF pages">
      <div className="flex items-center justify-between px-1 pb-3">
        <span className="eyebrow">Pages</span>
        <span className="rounded-md bg-white/[.055] px-1.5 py-1 text-[10px] tabular-nums text-slate-400">{pageCount}</span>
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-2 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:pb-0">
        {Array.from({ length: Math.min(pageCount, 12) }, (_, index) => {
          const number = index + 1;
          const page = pages[number];
          return (
            <motion.button
              key={number}
              layout
              onClick={() => onSelect(number)}
              aria-label={`Go to page ${number}`}
              aria-current={activePage === number ? "page" : undefined}
              className={`focus-ring page-thumb group shrink-0 md:w-full ${activePage === number ? "page-thumb-active" : ""}`}
            >
              <div className="page-thumb-paper">
                {page ? <PdfCanvas page={page} scale={0.1} label={`Preview of page ${number}`} /> : <div className="page-thumb-skeleton" />}
              </div>
              <span className="mt-2 block text-center text-[10px] tabular-nums text-slate-500 group-hover:text-slate-300">{number}</span>
            </motion.button>
          );
        })}
        {pageCount > 12 && <p className="px-1 py-2 text-center text-[10px] leading-4 text-slate-500 md:text-left">Showing first 12 previews. Select later pages from the page control.</p>}
      </div>
    </aside>
  );
}
