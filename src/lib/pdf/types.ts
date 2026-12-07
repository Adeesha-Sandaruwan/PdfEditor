import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

export type OpenPdf = {
  file: File;
  document: PDFDocumentProxy;
  pageCount: number;
  openedAt: number;
};

export type PdfPage = PDFPageProxy;

export type PdfEditorTool = "select" | "text" | "replace" | "rectangle" | "ellipse" | "line" | "arrow" | "highlight" | "link" | "ink" | "note" | "stamp";
export type PdfShapeTool = Extract<PdfEditorTool, "rectangle" | "ellipse" | "line" | "arrow" | "highlight">;

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unit]}`;
}
