export const PDF_FONT_FAMILIES = [
  "Helvetica", "Arial", "ArialNarrow", "Verdana", "Tahoma", "TrebuchetMS",
  "TimesRoman", "Georgia", "Palatino", "Garamond", "Courier", "ComicSansMS", "Impact",
] as const;

export type PdfFontFamily = (typeof PDF_FONT_FAMILIES)[number];

export type TextAnnotation = {
  id: string;
  pageIndex: number;
  /** PDF user-space point, lower-left origin. */
  x: number;
  /** Text baseline in PDF user-space points. */
  y: number;
  text: string;
  fontFamily: PdfFontFamily;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  textAlign?: "left" | "center" | "right" | "justify";
  /** Source PDF area that this text visually covers during export. */
  coverBoxes?: PdfCoverBox[];
  sourceText?: string;
  sourceBlockId?: string;
  sourceFontName?: string;
  sourceFontFamily?: string;
  kind?: "text" | "rectangle" | "ellipse" | "line" | "arrow" | "highlight" | "image" | "link" | "ink" | "note" | "stamp";
  points?: { x: number; y: number }[];
  width?: number;
  height?: number;
  fillColor?: string;
  opacity?: number;
  imageDataUrl?: string;
  linkUrl?: string;
  /** Marks user-reviewed text inserted from local OCR. */
  ocrSource?: boolean;
};

export type PdfCoverBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
};

export const DEFAULT_TEXT_ANNOTATION: Omit<TextAnnotation, "id" | "pageIndex" | "x" | "y"> = {
  text: "Your text",
  fontFamily: "Helvetica",
  fontSize: 18,
  color: "#191724",
  bold: false,
  italic: false,
};

export const MAX_ANNOTATIONS = 200;
