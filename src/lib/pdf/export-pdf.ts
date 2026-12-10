import type { TextAnnotation } from "./annotations";
import { normalizeSafePdfLink } from "./safe-link";

function colorFromHex(hex: string) {
  const normalized = hex.replace("#", "");
  const red = Number.parseInt(normalized.slice(0, 2), 16) / 255;
  const green = Number.parseInt(normalized.slice(2, 4), 16) / 255;
  const blue = Number.parseInt(normalized.slice(4, 6), 16) / 255;
  return [red, green, blue] as const;
}

function availableTextWidth(pageWidth: number, pageHeight: number, x: number, y: number, angle: number) {
  const radians = -angle * (Math.PI / 180);
  const directionX = Math.cos(radians);
  const directionY = Math.sin(radians);
  const distanceX = directionX > 0.001 ? (pageWidth - x) / directionX : directionX < -0.001 ? x / -directionX : Number.POSITIVE_INFINITY;
  const distanceY = directionY > 0.001 ? (pageHeight - y) / directionY : directionY < -0.001 ? y / -directionY : Number.POSITIVE_INFINITY;
  return Math.max(12, Math.min(distanceX, distanceY) - 12);
}

type MeasurableFont = { widthOfTextAtSize: (text: string, size: number) => number };
function wrapParagraphs(text: string, width: number, font: MeasurableFont, size: number) {
  const wrapped: { text: string; paragraphEnd: boolean }[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) { wrapped.push({ text: "", paragraphEnd: true }); continue; }
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(candidate, size) > width) {
        wrapped.push({ text: line, paragraphEnd: false });
        line = word;
      } else line = candidate;
    }
    wrapped.push({ text: line, paragraphEnd: true });
  }
  return wrapped;
}

export async function exportAnnotatedPdf(file: File, annotations: TextAnnotation[]) {
  const { PDFDocument, StandardFonts, rgb, degrees, PDFName, PDFString } = await import("pdf-lib");
  const sourceBytes = new Uint8Array(await file.arrayBuffer());
  const pdfDocument = await PDFDocument.load(sourceBytes, { updateMetadata: false });
  const fontkit = (await import("@pdf-lib/fontkit")).default;
  pdfDocument.registerFontkit(fontkit);
  const fonts = new Map<string, Awaited<ReturnType<typeof pdfDocument.embedFont>>>();
  let unicodeFont: Awaited<ReturnType<typeof pdfDocument.embedFont>> | null = null;

  for (const annotation of annotations) {
    const page = pdfDocument.getPage(annotation.pageIndex);
    for (const cover of annotation.coverBoxes ?? []) {
      page.drawRectangle({
        x: cover.x,
        y: cover.y,
        width: cover.width,
        height: cover.height,
        color: rgb(...colorFromHex(cover.color)),
      });
    }
    const kind = annotation.kind ?? "text";
    if (kind === "rectangle" || kind === "highlight") {
      page.drawRectangle({ x: annotation.x, y: annotation.y, width: annotation.width ?? 120, height: annotation.height ?? 56, color: rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6")), opacity: annotation.opacity ?? .25, borderColor: kind === "rectangle" ? rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6")) : undefined, borderWidth: kind === "rectangle" ? 1.5 : 0 });
      continue;
    }
    if (kind === "ellipse") {
      page.drawEllipse({ x: annotation.x + (annotation.width ?? 120) / 2, y: annotation.y + (annotation.height ?? 56) / 2, xScale: (annotation.width ?? 120) / 2, yScale: (annotation.height ?? 56) / 2, color: rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6")), opacity: annotation.opacity ?? .25, borderColor: rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6")), borderWidth: 1.5 });
      continue;
    }
    if (kind === "line") {
      page.drawLine({ start: { x: annotation.x, y: annotation.y }, end: { x: annotation.x + (annotation.width ?? 120), y: annotation.y }, thickness: Math.max(1, annotation.height ?? 2), color: rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6")), opacity: annotation.opacity ?? 1 });
      continue;
    }
    if (kind === "arrow") {
      const start = { x: annotation.x, y: annotation.y };
      const end = { x: annotation.x + (annotation.width ?? 120), y: annotation.y + (annotation.height ?? 56) };
      const color = rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6"));
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      const headLength = 12;
      page.drawLine({ start, end, thickness: 2, color });
      for (const side of [-1, 1]) page.drawLine({ start: end, end: { x: end.x - headLength * Math.cos(angle) + side * 5 * Math.sin(angle), y: end.y - headLength * Math.sin(angle) - side * 5 * Math.cos(angle) }, thickness: 2, color });
      continue;
    }
    if (kind === "note" || kind === "stamp") {
      const width = annotation.width ?? 180;
      const height = annotation.height ?? 80;
      const fill = rgb(...colorFromHex(annotation.fillColor ?? (kind === "note" ? "#fef3c7" : "#16a34a")));
      const opacity = annotation.opacity ?? .95;
      page.drawRectangle({ x: annotation.x, y: annotation.y, width, height, color: fill, opacity: kind === "note" ? opacity : opacity * .15, borderColor: fill, borderWidth: kind === "stamp" ? 2 : 1, borderOpacity: opacity });
      const font = await pdfDocument.embedFont(kind === "stamp" ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
      const size = kind === "stamp" ? 14 : 10;
      page.drawText(annotation.text, { x: annotation.x + 7, y: annotation.y + height - size - 7, font, size, color: rgb(...colorFromHex(kind === "stamp" ? annotation.fillColor ?? "#15803d" : "#422006")), opacity, maxWidth: Math.max(12, width - 14), lineHeight: size * 1.25 });
      continue;
    }
    if (kind === "ink" && annotation.points?.length) {
      const color = rgb(...colorFromHex(annotation.color));
      for (let index = 1; index < annotation.points.length; index += 1) {
        page.drawLine({ start: annotation.points[index - 1], end: annotation.points[index], thickness: annotation.height ?? 2.5, color, opacity: annotation.opacity ?? 1, lineCap: 1 });
      }
      continue;
    }
    if (kind === "image" && annotation.imageDataUrl) {
      const [header, encoded] = annotation.imageDataUrl.split(",");
      const imageBytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
      const image = header.includes("image/png") ? await pdfDocument.embedPng(imageBytes) : await pdfDocument.embedJpg(imageBytes);
      page.drawImage(image, { x: annotation.x, y: annotation.y, width: annotation.width ?? image.width, height: annotation.height ?? image.height });
      continue;
    }
    if (kind === "link" && annotation.linkUrl) {
      const safeLinkUrl = normalizeSafePdfLink(annotation.linkUrl);
      const width = annotation.width ?? 150;
      const height = annotation.height ?? 32;
      page.drawRectangle({ x: annotation.x, y: annotation.y, width, height, borderColor: rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6")), borderWidth: 1, opacity: .08 });
      const linkFont = await pdfDocument.embedFont(StandardFonts.Helvetica);
      page.drawText("Link", { x: annotation.x + 6, y: annotation.y + Math.max(6, (height - 8) / 2), font: linkFont, size: 8, color: rgb(...colorFromHex(annotation.fillColor ?? "#8b5cf6")) });
      const link = pdfDocument.context.obj({
        Type: PDFName.of("Annot"),
        Subtype: PDFName.of("Link"),
        Rect: [annotation.x, annotation.y, annotation.x + width, annotation.y + height],
        Border: [0, 0, 0],
        A: { Type: PDFName.of("Action"), S: PDFName.of("URI"), URI: PDFString.of(safeLinkUrl) },
      });
      page.node.addAnnot(pdfDocument.context.register(link));
      continue;
    }
    const angle = page.getRotation().angle;
    const maxWidth = availableTextWidth(page.getWidth(), page.getHeight(), annotation.x, annotation.y, angle);
    const style = annotation.bold && annotation.italic ? "BoldItalic" : annotation.bold ? "Bold" : annotation.italic ? "Italic" : "Regular";
    const pdfFontFamily = ["TimesRoman", "Georgia", "Palatino", "Garamond"].includes(annotation.fontFamily) ? "TimesRoman" : annotation.fontFamily === "Courier" ? "Courier" : "Helvetica";
    const fontKey = `${pdfFontFamily}-${style}`;
    const standardFont = pdfFontFamily === "TimesRoman"
      ? style === "BoldItalic" ? StandardFonts.TimesRomanBoldItalic : style === "Bold" ? StandardFonts.TimesRomanBold : style === "Italic" ? StandardFonts.TimesRomanItalic : StandardFonts.TimesRoman
      : pdfFontFamily === "Courier"
        ? style === "BoldItalic" ? StandardFonts.CourierBoldOblique : style === "Bold" ? StandardFonts.CourierBold : style === "Italic" ? StandardFonts.CourierOblique : StandardFonts.Courier
        : style === "BoldItalic" ? StandardFonts.HelveticaBoldOblique : style === "Bold" ? StandardFonts.HelveticaBold : style === "Italic" ? StandardFonts.HelveticaOblique : StandardFonts.Helvetica;
    let font = fonts.get(fontKey);
    if (!font) {
      font = await pdfDocument.embedFont(standardFont);
      fonts.set(fontKey, font);
    }
    try {
      font.encodeText(annotation.text);
    } catch {
      if (!unicodeFont) {
        const fontResponse = await fetch("/NotoSans.ttf");
        if (!fontResponse.ok) throw new Error("A Unicode font could not be loaded. Download the text with a supported standard font or try again online.");
        unicodeFont = await pdfDocument.embedFont(new Uint8Array(await fontResponse.arrayBuffer()), { subset: true });
      }
      font = unicodeFont;
      font.encodeText(annotation.text);
    }
    const textSize = annotation.fontSize;
    const lineHeight = textSize * 1.2;
    const textBoxWidth = Math.max(12, Math.min(annotation.width ?? 240, maxWidth));
    const lines = wrapParagraphs(annotation.text, textBoxWidth, font, textSize);
    const radians = -angle * Math.PI / 180;
    const directionX = Math.cos(radians);
    const directionY = Math.sin(radians);
    const lineStepX = Math.sin(radians) * lineHeight;
    const lineStepY = -Math.cos(radians) * lineHeight;
    lines.forEach((line, index) => {
      const words = line.text.split(/\s+/).filter(Boolean);
      const measuredWidth = font.widthOfTextAtSize(line.text, textSize);
      const isJustified = annotation.textAlign === "justify" && !line.paragraphEnd && words.length > 1;
      const naturalSpace = font.widthOfTextAtSize(" ", textSize);
      const wordsWidth = words.reduce((total, word) => total + font.widthOfTextAtSize(word, textSize), 0);
      const extraSpace = isJustified ? Math.max(0, (textBoxWidth - wordsWidth - naturalSpace * (words.length - 1)) / (words.length - 1)) : 0;
      const alignOffset = annotation.textAlign === "center" ? Math.max(0, (textBoxWidth - measuredWidth) / 2) : annotation.textAlign === "right" ? Math.max(0, textBoxWidth - measuredWidth) : 0;
      const x = annotation.x + directionX * alignOffset + lineStepX * index;
      const y = annotation.y + directionY * alignOffset + lineStepY * index;
      if (isJustified) {
        let cursorX = x;
        let cursorY = y;
        for (const word of words) {
          page.drawText(word, { x: cursorX, y: cursorY, font, size: textSize, color: rgb(...colorFromHex(annotation.color)), rotate: degrees(-angle) });
          const advance = font.widthOfTextAtSize(word, textSize) + naturalSpace + extraSpace;
          cursorX += advance * directionX;
          cursorY += advance * directionY;
        }
      } else if (line.text) {
        page.drawText(line.text, { x, y, font, size: textSize, color: rgb(...colorFromHex(annotation.color)), rotate: degrees(-angle) });
      }
    });
    if (annotation.underline || annotation.strikethrough) {
      const rotation = -angle * Math.PI / 180;
      for (const [lineIndex, line] of lines.entries()) {
        const measuredWidth = font.widthOfTextAtSize(line.text, textSize);
        const alignOffset = annotation.textAlign === "center" ? Math.max(0, (textBoxWidth - measuredWidth) / 2) : annotation.textAlign === "right" ? Math.max(0, textBoxWidth - measuredWidth) : 0;
        const justified = annotation.textAlign === "justify" && !line.paragraphEnd && line.text.trim().includes(" ");
        const lineWidth = justified ? textBoxWidth : measuredWidth;
        const offsets = [annotation.underline ? -Math.max(1, textSize * .08) : null, annotation.strikethrough ? textSize * .32 : null].filter((value): value is number => value !== null);
        for (const offset of offsets) {
          const start = { x: annotation.x + Math.cos(rotation) * alignOffset + Math.sin(rotation) * lineIndex * lineHeight - Math.sin(rotation) * offset, y: annotation.y + Math.sin(rotation) * alignOffset - Math.cos(rotation) * lineIndex * lineHeight + Math.cos(rotation) * offset };
          page.drawLine({ start, end: { x: start.x + lineWidth * Math.cos(rotation), y: start.y + lineWidth * Math.sin(rotation) }, thickness: Math.max(.5, textSize * .045), color: rgb(...colorFromHex(annotation.color)) });
        }
      }
    }
  }

  return pdfDocument.save({ useObjectStreams: true });
}

export function makeEditedFilename(originalName: string) {
  const stem = originalName.replace(/\.pdf$/i, "").trim() || "document";
  return `${stem}-edited.pdf`;
}
