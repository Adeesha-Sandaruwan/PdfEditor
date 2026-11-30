import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

export type PdfTextItem = {
  str: string;
  transform: number[];
  width: number;
  height: number;
};

export type SearchBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PdfSearchMatch = {
  id: string;
  pageNumber: number;
  start: number;
  end: number;
  snippet: string;
  boxes: SearchBox[];
};

export type PdfSearchPage = {
  pageNumber: number;
  text: string;
  items: PdfTextItem[];
};

export type PdfSearchProgress = {
  current: number;
  total: number;
};

export const MAX_SEARCH_RESULTS = 500;
export const SEARCH_SNIPPET_RADIUS = 48;

export function isPdfTextItem(item: unknown): item is PdfTextItem {
  if (!item || typeof item !== "object" || !("str" in item) || !("transform" in item) || !("width" in item) || !("height" in item)) return false;
  return typeof item.str === "string" && Array.isArray(item.transform) && item.transform.length >= 6 && typeof item.width === "number" && typeof item.height === "number";
}

export function makeSearchSnippet(text: string, start: number, end: number) {
  const left = Math.max(0, start - SEARCH_SNIPPET_RADIUS);
  const right = Math.min(text.length, end + SEARCH_SNIPPET_RADIUS);
  return `${left > 0 ? "…" : ""}${text.slice(left, right).replace(/\s+/g, " ").trim()}${right < text.length ? "…" : ""}`;
}

export async function extractPdfSearchIndex(
  document: PDFDocumentProxy,
  onProgress?: (progress: PdfSearchProgress) => void,
  signal?: AbortSignal,
): Promise<PdfSearchPage[]> {
  const pages: PdfSearchPage[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    if (signal?.aborted) throw new DOMException("Search indexing cancelled", "AbortError");
    const page: PDFPageProxy = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = content.items.filter(isPdfTextItem).map((item) => {
      if (!isPdfTextItem(item)) throw new TypeError("Unexpected PDF text item");
      return item;
    });
    pages.push({ pageNumber, items, text: items.map((item) => item.str).join(" ") });
    onProgress?.({ current: pageNumber, total: document.numPages });
    if (pageNumber < document.numPages) await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  return pages;
}

export function searchPdfPages(pages: PdfSearchPage[], query: string): PdfSearchMatch[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [];
  const results: PdfSearchMatch[] = [];

  for (const page of pages) {
    const text = page.text.toLocaleLowerCase();
    let start = 0;
    while (results.length < MAX_SEARCH_RESULTS) {
      const matchStart = text.indexOf(needle, start);
      if (matchStart < 0) break;
      const matchEnd = matchStart + needle.length;
      const boxes: SearchBox[] = [];
      let itemStart = 0;
      for (const item of page.items) {
        const itemEnd = itemStart + item.str.length;
        const overlapStart = Math.max(matchStart, itemStart);
        const overlapEnd = Math.min(matchEnd, itemEnd);
        if (overlapStart < overlapEnd && item.str.length > 0) {
          const startRatio = overlapStart === itemStart ? 0 : (overlapStart - itemStart) / item.str.length;
          const endRatio = overlapEnd === itemEnd ? 1 : (overlapEnd - itemStart) / item.str.length;
          boxes.push({
            x: item.transform[4] + item.width * startRatio,
            y: item.transform[5],
            width: Math.max(1, item.width * (endRatio - startRatio)),
            height: Math.max(6, item.height),
          });
        }
        itemStart = itemEnd + 1;
      }
      results.push({
        id: `${page.pageNumber}:${matchStart}`,
        pageNumber: page.pageNumber,
        start: matchStart,
        end: matchEnd,
        snippet: makeSearchSnippet(page.text, matchStart, matchEnd),
        boxes,
      });
      start = matchStart + Math.max(needle.length, 1);
    }
    if (results.length >= MAX_SEARCH_RESULTS) break;
  }

  return results;
}
