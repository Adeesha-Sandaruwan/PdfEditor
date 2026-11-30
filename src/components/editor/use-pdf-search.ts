"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { extractPdfSearchIndex, searchPdfPages, type PdfSearchPage, type PdfSearchProgress } from "@/lib/pdf/search";

const EMPTY_PAGES: PdfSearchPage[] = [];

export function usePdfSearch(document: PDFDocumentProxy | null) {
  const [state, setState] = useState<{
    document: PDFDocumentProxy | null;
    pages: PdfSearchPage[];
    progress: PdfSearchProgress;
    isIndexing: boolean;
    indexed: boolean;
    error: string;
  }>({ document, pages: [], progress: { current: 0, total: document?.numPages ?? 0 }, isIndexing: false, indexed: false, error: "" });
  const controllerRef = useRef<AbortController | null>(null);

  if (state.document !== document) {
    setState({ document, pages: [], progress: { current: 0, total: document?.numPages ?? 0 }, isIndexing: false, indexed: false, error: "" });
  }

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, [document]);

  const isCurrentDocument = state.document === document;
  const pages = isCurrentDocument ? state.pages : EMPTY_PAGES;
  const progress = isCurrentDocument ? state.progress : { current: 0, total: document?.numPages ?? 0 };
  const isIndexing = isCurrentDocument && state.isIndexing;
  const error = isCurrentDocument ? state.error : "";
  const isIndexed = Boolean(document && isCurrentDocument && state.indexed);

  const indexDocument = useCallback(async () => {
    if (!document || (state.document === document && (state.indexed || state.isIndexing))) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ document, pages: [], progress: { current: 0, total: document.numPages }, isIndexing: true, indexed: false, error: "" });
    try {
      const result = await extractPdfSearchIndex(document, (nextProgress) => {
        setState((previous) => previous.document === document ? { ...previous, progress: nextProgress } : previous);
      }, controller.signal);
      if (!controller.signal.aborted) {
        setState({ document, pages: result, progress: { current: document.numPages, total: document.numPages }, isIndexing: false, indexed: true, error: "" });
      }
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) {
        setState((previous) => previous.document === document ? { ...previous, isIndexing: false, error: "We couldn’t read the text in this PDF. It may be damaged or password protected." } : previous);
      }
    } finally {
      if (!controller.signal.aborted) setState((previous) => previous.document === document ? { ...previous, isIndexing: false } : previous);
    }
  }, [document, state.document, state.indexed, state.isIndexing]);

  const search = useCallback((query: string) => {
    return searchPdfPages(pages, query);
  }, [pages]);

  return { pages, progress, isIndexing, error, indexDocument, search, isIndexed };
}
