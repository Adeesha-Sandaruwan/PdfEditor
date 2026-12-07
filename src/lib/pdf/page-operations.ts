export type PageActionResult = {
  file: File;
  /** Old zero-based page index to its new zero-based page indexes. */
  pageMap: Map<number, number[]>;
};

async function readDocument(file: File) {
  const { PDFDocument } = await import("pdf-lib");
  return { PDFDocument, document: await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), { updateMetadata: false }) };
}

async function saveResult(original: File, document: Awaited<ReturnType<typeof readDocument>>["document"], pageMap: Map<number, number[]>) {
  const bytes = await document.save({ useObjectStreams: true });
  const filename = original.name.toLowerCase().endsWith(".pdf") ? original.name : "document.pdf";
  return { file: new File([new Uint8Array(bytes)], filename, { type: "application/pdf" }), pageMap };
}

export function remapAnnotationsForPageAction<T extends { pageIndex: number; id: string }>(annotations: T[], pageMap: Map<number, number[]>): T[] {
  return annotations.flatMap((annotation) => (pageMap.get(annotation.pageIndex) ?? []).map((pageIndex, duplicateIndex) => ({
    ...annotation,
    id: duplicateIndex === 0 ? annotation.id : crypto.randomUUID(),
    pageIndex,
    ...("sourceBlockId" in annotation && typeof annotation.sourceBlockId === "string" ? { sourceBlockId: annotation.sourceBlockId.replace(/^p\d+-/, `p${pageIndex}-`) } : {}),
  })));
}

export async function reorderPdfPages(file: File, order: number[]): Promise<PageActionResult> {
  const { PDFDocument, document } = await readDocument(file);
  if (order.length !== document.getPageCount() || new Set(order).size !== order.length || order.some((index) => index < 0 || index >= document.getPageCount())) {
    throw new Error("The page order is invalid.");
  }
  const reordered = await PDFDocument.create();
  const pages = await reordered.copyPages(document, order);
  pages.forEach((page, index) => {
    page.setRotation(document.getPage(order[index]).getRotation());
    reordered.addPage(page);
  });
  return saveResult(file, reordered, new Map(order.map((oldIndex, newIndex) => [oldIndex, [newIndex]])));
}

export async function rotatePdfPage(file: File, pageIndex: number, amount = 90): Promise<PageActionResult> {
  const { document } = await readDocument(file);
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= document.getPageCount()) throw new Error("The selected page does not exist.");
  const page = document.getPage(pageIndex);
  const { degrees } = await import("pdf-lib");
  page.setRotation(degrees((page.getRotation().angle + amount + 360) % 360));
  return saveResult(file, document, new Map(Array.from({ length: document.getPageCount() }, (_, index) => [index, [index]])));
}

export async function rotatePdfPages(file: File, pageIndexes: number[], amount = 90): Promise<PageActionResult> {
  const { document } = await readDocument(file);
  const indexes = [...new Set(pageIndexes)];
  if (!indexes.length || indexes.some((index) => !Number.isInteger(index) || index < 0 || index >= document.getPageCount())) throw new Error("One or more selected pages do not exist.");
  const { degrees } = await import("pdf-lib");
  for (const index of indexes) {
    const page = document.getPage(index);
    page.setRotation(degrees(((page.getRotation().angle + amount) % 360 + 360) % 360));
  }
  return saveResult(file, document, new Map(Array.from({ length: document.getPageCount() }, (_, index) => [index, [index]])));
}

export async function deletePdfPage(file: File, pageIndex: number): Promise<PageActionResult> {
  const { document } = await readDocument(file);
  if (document.getPageCount() <= 1) throw new Error("A PDF must keep at least one page.");
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= document.getPageCount()) throw new Error("The selected page does not exist.");
  document.removePage(pageIndex);
  const pageMap = new Map<number, number[]>();
  for (let oldIndex = 0; oldIndex < document.getPageCount() + 1; oldIndex += 1) {
    if (oldIndex !== pageIndex) pageMap.set(oldIndex, [oldIndex < pageIndex ? oldIndex : oldIndex - 1]);
  }
  return saveResult(file, document, pageMap);
}

export async function deletePdfPages(file: File, pageIndexes: number[]): Promise<PageActionResult> {
  const { document } = await readDocument(file);
  const pageCount = document.getPageCount();
  const indexes = [...new Set(pageIndexes)].sort((a, b) => a - b);
  if (!indexes.length || indexes.some((index) => !Number.isInteger(index) || index < 0 || index >= pageCount)) throw new Error("One or more selected pages do not exist.");
  if (indexes.length >= pageCount) throw new Error("A PDF must keep at least one page.");
  for (const index of [...indexes].sort((a, b) => b - a)) document.removePage(index);
  const removed = new Set(indexes);
  const pageMap = new Map<number, number[]>();
  let nextIndex = 0;
  for (let oldIndex = 0; oldIndex < pageCount; oldIndex += 1) if (!removed.has(oldIndex)) pageMap.set(oldIndex, [nextIndex++]);
  return saveResult(file, document, pageMap);
}

export async function duplicatePdfPage(file: File, pageIndex: number): Promise<PageActionResult> {
  const { PDFDocument, document } = await readDocument(file);
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= document.getPageCount()) throw new Error("The selected page does not exist.");
  const result = await PDFDocument.create();
  const order = Array.from({ length: document.getPageCount() }, (_, index) => index);
  order.splice(pageIndex + 1, 0, pageIndex);
  const pages = await result.copyPages(document, order);
  pages.forEach((page, index) => {
    page.setRotation(document.getPage(order[index]).getRotation());
    result.addPage(page);
  });
  const pageMap = new Map<number, number[]>();
  order.forEach((oldIndex, newIndex) => pageMap.set(oldIndex, [...(pageMap.get(oldIndex) ?? []), newIndex]));
  return saveResult(file, result, pageMap);
}

export async function duplicatePdfPages(file: File, pageIndexes: number[]): Promise<PageActionResult> {
  const { PDFDocument, document } = await readDocument(file);
  const pageCount = document.getPageCount();
  const selected = new Set(pageIndexes);
  if (!selected.size || [...selected].some((index) => !Number.isInteger(index) || index < 0 || index >= pageCount)) throw new Error("One or more selected pages do not exist.");
  const order = Array.from({ length: pageCount }, (_, index) => index).flatMap((index) => selected.has(index) ? [index, index] : [index]);
  const result = await PDFDocument.create();
  const pages = await result.copyPages(document, order);
  pages.forEach((page, index) => { page.setRotation(document.getPage(order[index]).getRotation()); result.addPage(page); });
  const pageMap = new Map<number, number[]>();
  order.forEach((oldIndex, newIndex) => pageMap.set(oldIndex, [...(pageMap.get(oldIndex) ?? []), newIndex]));
  return saveResult(file, result, pageMap);
}

export async function insertBlankPdfPage(file: File, pageIndex: number): Promise<PageActionResult> {
  const { document } = await readDocument(file);
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex > document.getPageCount()) throw new Error("The insert position is invalid.");
  const { PDFDocument } = await import("pdf-lib");
  const result = await PDFDocument.create();
  const order = Array.from({ length: document.getPageCount() }, (_, index) => index);
  const pages = await result.copyPages(document, order);
  const { width, height } = document.getPage(Math.min(pageIndex, document.getPageCount() - 1)).getSize();
  pages.forEach((page, index) => {
    page.setRotation(document.getPage(index).getRotation());
    result.addPage(index < pageIndex ? page : page);
  });
  result.insertPage(pageIndex, [width, height]);
  const pageMap = new Map<number, number[]>();
  order.forEach((oldIndex) => pageMap.set(oldIndex, [oldIndex < pageIndex ? oldIndex : oldIndex + 1]));
  return saveResult(file, result, pageMap);
}

export async function extractPdfPage(file: File, pageIndex: number): Promise<File> {
  const { PDFDocument, document } = await readDocument(file);
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= document.getPageCount()) throw new Error("The selected page does not exist.");
  const result = await PDFDocument.create();
  const [page] = await result.copyPages(document, [pageIndex]);
  page.setRotation(document.getPage(pageIndex).getRotation());
  result.addPage(page);
  return new File([new Uint8Array(await result.save({ useObjectStreams: true }))], `${file.name.replace(/\.pdf$/i, "")}-page-${pageIndex + 1}.pdf`, { type: "application/pdf" });
}

export async function extractPdfPages(file: File, pageIndexes: number[]): Promise<File> {
  const { PDFDocument, document } = await readDocument(file);
  const indexes = [...new Set(pageIndexes)].sort((a, b) => a - b);
  if (!indexes.length || indexes.some((index) => !Number.isInteger(index) || index < 0 || index >= document.getPageCount())) throw new Error("One or more selected pages do not exist.");
  const result = await PDFDocument.create();
  const pages = await result.copyPages(document, indexes);
  pages.forEach((page, index) => { page.setRotation(document.getPage(indexes[index]).getRotation()); result.addPage(page); });
  return new File([new Uint8Array(await result.save({ useObjectStreams: true }))], `${file.name.replace(/\.pdf$/i, "")}-pages.pdf`, { type: "application/pdf" });
}
