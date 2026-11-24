export type TextAnnotation = {
  id: string;
  pageIndex: number;
  /** PDF user-space point, lower-left origin. */
  x: number;
  /** Text baseline in PDF user-space points. */
  y: number;
  text: string;
  fontFamily: "Helvetica" | "TimesRoman" | "Courier";
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
};

export const DEFAULT_TEXT_ANNOTATION: Omit<TextAnnotation, "id" | "pageIndex" | "x" | "y"> = {
  text: "Your text",
  fontFamily: "Helvetica",
  fontSize: 18,
  color: "#191724",
  bold: false,
  italic: false,
};

export const MAX_TEXT_ANNOTATIONS = 200;
