import type { TextAnnotation } from "./annotations";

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

export async function exportAnnotatedPdf(file: File, annotations: TextAnnotation[]) {
  const { PDFDocument, StandardFonts, rgb, degrees } = await import("pdf-lib");
  const sourceBytes = new Uint8Array(await file.arrayBuffer());
  const pdfDocument = await PDFDocument.load(sourceBytes, { updateMetadata: false });
  const fonts = new Map<string, Awaited<ReturnType<typeof pdfDocument.embedFont>>>();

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
    const angle = page.getRotation().angle;
    const maxWidth = availableTextWidth(page.getWidth(), page.getHeight(), annotation.x, annotation.y, angle);
    const style = annotation.bold && annotation.italic ? "BoldItalic" : annotation.bold ? "Bold" : annotation.italic ? "Italic" : "Regular";
    const fontKey = `${annotation.fontFamily}-${style}`;
    const standardFont = annotation.fontFamily === "TimesRoman"
      ? style === "BoldItalic" ? StandardFonts.TimesRomanBoldItalic : style === "Bold" ? StandardFonts.TimesRomanBold : style === "Italic" ? StandardFonts.TimesRomanItalic : StandardFonts.TimesRoman
      : annotation.fontFamily === "Courier"
        ? style === "BoldItalic" ? StandardFonts.CourierBoldOblique : style === "Bold" ? StandardFonts.CourierBold : style === "Italic" ? StandardFonts.CourierOblique : StandardFonts.Courier
        : style === "BoldItalic" ? StandardFonts.HelveticaBoldOblique : style === "Bold" ? StandardFonts.HelveticaBold : style === "Italic" ? StandardFonts.HelveticaOblique : StandardFonts.Helvetica;
    let font = fonts.get(fontKey);
    if (!font) {
      font = await pdfDocument.embedFont(standardFont);
      fonts.set(fontKey, font);
    }
    page.drawText(annotation.text, {
      x: annotation.x,
      y: annotation.y,
      font,
      size: annotation.fontSize,
      color: rgb(...colorFromHex(annotation.color)),
      maxWidth,
      lineHeight: annotation.fontSize * 1.2,
      rotate: degrees(-angle),
    });
  }

  return pdfDocument.save({ useObjectStreams: true });
}

export function makeEditedFilename(originalName: string) {
  const stem = originalName.replace(/\.pdf$/i, "").trim() || "document";
  return `${stem}-edited.pdf`;
}
