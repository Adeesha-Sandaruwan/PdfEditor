import { PDFDocument } from "pdf-lib";
import { exportAnnotatedPdf } from "./export-pdf";
import type { TextAnnotation } from "./annotations";
import { loadPdf } from "./load-pdf";

const MAX_OUTPUT_BYTES = 250 * 1024 * 1024;
const MAX_RENDER_PIXELS = 16_000_000;

/** Rasterizes every page after applying editor objects. The returned copy has no selectable text or interactive content. */
export async function flattenAnnotatedPdf(file: File, annotations: TextAnnotation[], onProgress?: (current: number, total: number) => void, signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException("Flattening cancelled.", "AbortError");
  const editedBytes = await exportAnnotatedPdf(file, annotations);
  if (editedBytes.byteLength > MAX_OUTPUT_BYTES) throw new Error("The edited PDF is too large to flatten within the 250 MB output limit.");
  const intermediateBuffer = new ArrayBuffer(editedBytes.byteLength);
  new Uint8Array(intermediateBuffer).set(editedBytes);
  const intermediate = new File([intermediateBuffer], file.name, { type: "application/pdf" });
  const source = await loadPdf(intermediate);
  const flattened = await PDFDocument.create();
  try {
    for (let number = 1; number <= source.numPages; number += 1) {
      if (signal?.aborted) throw new DOMException("Flattening cancelled.", "AbortError");
      const page = await source.getPage(number);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(1.5, Math.sqrt(MAX_RENDER_PIXELS / (base.width * base.height)));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("This browser could not prepare a flattened page.");
      context.fillStyle = "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height);
      const renderTask = page.render({ canvas, canvasContext: context, viewport });
      const abortRender = () => renderTask.cancel();
      signal?.addEventListener("abort", abortRender, { once: true });
      try { await renderTask.promise; } finally { signal?.removeEventListener("abort", abortRender); }
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("A page image could not be created.")), "image/png"));
      const image = await flattened.embedPng(await blob.arrayBuffer());
      const outputPage = flattened.addPage([viewport.width / scale, viewport.height / scale]);
      outputPage.drawImage(image, { x: 0, y: 0, width: outputPage.getWidth(), height: outputPage.getHeight() });
      canvas.width = 0; canvas.height = 0;
      page.cleanup();
      onProgress?.(number, source.numPages);
    }
    const bytes = await flattened.save({ useObjectStreams: true });
    if (bytes.byteLength > MAX_OUTPUT_BYTES) throw new Error("The flattened PDF exceeds the 250 MB output limit.");
    return bytes;
  } finally { await source.cleanup(); }
}
