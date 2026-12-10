import type { PDFPageProxy } from "pdfjs-dist";
import type { PdfFontFamily } from "./annotations";
import { isPdfTextItem, type PdfTextItem } from "./search";

export type PdfTextBlock = {
  id: string;
  pageIndex: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: PdfFontFamily;
  sourceFontName: string;
  sourceFontFamily: string;
  bold: boolean;
  italic: boolean;
};

type StyledItem = PdfTextItem & {
  sourceIndex: number;
  fontName: string;
  fontSize: number;
  fontFamily: PdfTextBlock["fontFamily"];
  sourceFontFamily: string;
  bold: boolean;
  italic: boolean;
  baseline: number;
  x: number;
  angle: number;
  vertical: boolean;
  direction: "ltr" | "rtl";
};

function fontFamilyFromName(name: string): PdfTextBlock["fontFamily"] {
  if (/courier|mono/i.test(name)) return "Courier";
  if (/georgia/i.test(name)) return "Georgia";
  if (/palatino/i.test(name)) return "Palatino";
  if (/garamond/i.test(name)) return "Garamond";
  if (/times|(?:^|[^-])serif(?:$|[^-])/i.test(name)) return "TimesRoman";
  if (/verdana/i.test(name)) return "Verdana";
  if (/tahoma/i.test(name)) return "Tahoma";
  if (/trebuchet/i.test(name)) return "TrebuchetMS";
  if (/comic/i.test(name)) return "ComicSansMS";
  if (/impact/i.test(name)) return "Impact";
  if (/narrow/i.test(name)) return "ArialNarrow";
  if (/arial/i.test(name)) return "Arial";
  return "Helvetica";
}

function normalizeText(item: PdfTextItem, sourceIndex: number, styles: Record<string, unknown>): StyledItem {
  const fontName = "fontName" in item && typeof item.fontName === "string" ? item.fontName : "";
  const style = fontName ? styles[fontName] : null;
  const fontFamilyName = style && typeof style === "object" && "fontFamily" in style && typeof style.fontFamily === "string" ? style.fontFamily : fontName;
  const family = fontFamilyFromName(fontFamilyName);
  const rawFontSize = Math.hypot(item.transform[0], item.transform[1]) || item.height;
  const fontSize = Math.max(1, Math.min(512, Number.isFinite(rawFontSize) ? rawFontSize : 12));
  const angle = Math.atan2(item.transform[1], item.transform[0]);
  const vertical = Boolean(style && typeof style === "object" && "vertical" in style && style.vertical === true);
  const direction = "dir" in item && item.dir === "rtl" ? "rtl" : "ltr";
  return {
    ...item,
    sourceIndex,
    fontName,
    sourceFontFamily: fontFamilyName,
    fontSize,
    fontFamily: family,
    bold: /bold|black|heavy/i.test(fontName),
    italic: /italic|oblique/i.test(fontName),
    baseline: item.transform[5],
    x: item.transform[4],
    angle,
    vertical,
    direction,
  };
}

export async function extractEditableTextBlocks(page: PDFPageProxy, pageIndex: number): Promise<PdfTextBlock[]> {
  const content = await page.getTextContent();
  const items = content.items
    .map((item, sourceIndex) => isPdfTextItem(item) ? normalizeText(item, sourceIndex, content.styles) : null)
    .filter((item): item is StyledItem => Boolean(item?.str.trim()))
    .filter((item) => Math.abs(item.angle) < 0.02 && !item.vertical);

  const rows: StyledItem[][] = [];
  for (const item of [...items].sort((a, b) => b.baseline - a.baseline || a.x - b.x)) {
    const row = rows.find((candidate) => Math.abs(candidate[0].baseline - item.baseline) <= Math.max(2, Math.min(candidate[0].fontSize, item.fontSize) * .28));
    if (row) row.push(item);
    else rows.push([item]);
  }

  return rows.flatMap((row) => {
    row.sort((a, b) => row[0].direction === "rtl" ? b.x - a.x : a.x - b.x);
    const groups: StyledItem[][] = [];
    for (const item of row) {
      const group = groups[groups.length - 1];
      const previous = group?.[group.length - 1];
      const gap = previous ? previous.direction === "rtl" ? previous.x - (item.x + item.width) : item.x - (previous.x + previous.width) : 0;
      if (previous && (gap > Math.max(18, previous.fontSize * 1.5) || item.fontName !== previous.fontName)) groups.push([item]);
      else if (group) group.push(item);
      else groups.push([item]);
    }
    return groups.map((group) => {
      const first = group[0];
      const left = Math.min(...group.map((item) => item.x));
      const right = Math.max(...group.map((item) => item.x + item.width));
      const height = Math.max(...group.map((item) => item.height));
      const text = group.reduce((value, item, index) => {
        if (index === 0) return item.str;
        const previous = group[index - 1];
        const gap = previous.direction === "rtl" ? previous.x - (item.x + item.width) : item.x - (previous.x + previous.width);
        const needsSpace = gap > Math.max(1, first.fontSize * .18) && !value.endsWith(" ") && !item.str.startsWith(" ");
        return value + (needsSpace ? " " : "") + item.str;
      }, "");
      return {
        id: `p${pageIndex}-t${first.sourceIndex}`,
        pageIndex,
        text,
        x: left,
        y: first.baseline,
        width: Math.max(1, right - left),
        height: Math.max(height, first.fontSize),
        fontSize: first.fontSize,
        fontFamily: first.fontFamily,
        sourceFontName: first.fontName,
        sourceFontFamily: first.sourceFontFamily,
        bold: first.bold,
        italic: first.italic,
      };
    });
  });
}
