import type { PDFDocumentProxy } from "pdfjs-dist";

export class PdfOpenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfOpenError";
  }
}

export async function loadPdf(file: File): Promise<PDFDocumentProxy> {
  if (!file.size) throw new PdfOpenError("This file is empty. Choose another PDF.");

  const signature = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  const header = new TextDecoder().decode(signature);
  if (header !== "%PDF-") {
    throw new PdfOpenError("That file doesn’t look like a PDF. Choose a .pdf file to continue.");
  }

  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const bytes = new Uint8Array(await file.arrayBuffer());
    return await pdfjs.getDocument({ data: bytes }).promise;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown PDF error";
    if (/password/i.test(message)) {
      throw new PdfOpenError("This PDF is password-protected. Password support is coming later.");
    }
    throw new PdfOpenError("We couldn’t read this PDF. It may be damaged or use unsupported features.");
  }
}
