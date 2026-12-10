import type { TextAnnotation } from "./annotations";
import { MAX_ANNOTATIONS } from "./annotations";

const PROJECT_MAGIC = new TextEncoder().encode("EGOTECHPDF1\n");
// One 10 MB image becomes roughly 13.4 MB when base64 encoded. Leave room for
// several images and JSON overhead while keeping project parsing bounded.
const MAX_PROJECT_METADATA_BYTES = 64 * 1024 * 1024;
const MAX_PROJECT_FILE_BYTES = 250 * 1024 * 1024;

export type PdfProjectMetadata = {
  version: 1;
  pdfName: string;
  savedAt: string;
  annotations: TextAnnotation[];
};

export type PdfProject = {
  metadata: PdfProjectMetadata;
  pdfFile: File;
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteBounded(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function validateAnnotations(value: unknown): TextAnnotation[] {
  if (!Array.isArray(value) || value.length > MAX_ANNOTATIONS) throw new Error(`This project contains more than ${MAX_ANNOTATIONS} edits.`);
  const kinds = new Set(["text", "rectangle", "ellipse", "line", "arrow", "highlight", "image", "link", "ink", "note", "stamp"]);
  const fonts = new Set(["Helvetica", "Arial", "ArialNarrow", "Verdana", "Tahoma", "TrebuchetMS", "TimesRoman", "Georgia", "Palatino", "Garamond", "Courier", "ComicSansMS", "Impact"]);
  const ids = new Set<string>();
  return value.map((item) => {
    if (!isPlainRecord(item) || typeof item.id !== "string" || item.id.length > 100 || !Number.isInteger(item.pageIndex) || !isFiniteBounded(item.pageIndex, 0, 10000) || !isFiniteBounded(item.x, -100000, 100000) || !isFiniteBounded(item.y, -100000, 100000) || typeof item.text !== "string" || item.text.length > 10000 || !fonts.has(String(item.fontFamily)) || !isFiniteBounded(item.fontSize, 1, 512) || typeof item.color !== "string" || !/^#[\da-f]{6}$/i.test(item.color) || typeof item.bold !== "boolean" || typeof item.italic !== "boolean") {
      throw new Error("This project contains an invalid edit. The PDF was not opened.");
    }
    if (ids.has(item.id)) throw new Error("This project contains duplicate edit identifiers.");
    ids.add(item.id);
    if (item.kind !== undefined && !kinds.has(String(item.kind))) throw new Error("This project uses an unsupported edit type.");
    if (item.sourceText !== undefined && (typeof item.sourceText !== "string" || item.sourceText.length > 10000)) throw new Error("This project contains invalid source text.");
    if (item.sourceBlockId !== undefined && (typeof item.sourceBlockId !== "string" || item.sourceBlockId.length > 200)) throw new Error("This project contains an invalid source reference.");
    if (item.sourceFontName !== undefined && (typeof item.sourceFontName !== "string" || item.sourceFontName.length > 255)) throw new Error("This project contains invalid source font metadata.");
    if (item.sourceFontFamily !== undefined && (typeof item.sourceFontFamily !== "string" || item.sourceFontFamily.length > 255)) throw new Error("This project contains invalid source font metadata.");
    if (item.underline !== undefined && typeof item.underline !== "boolean") throw new Error("This project contains invalid text formatting.");
    if (item.strikethrough !== undefined && typeof item.strikethrough !== "boolean") throw new Error("This project contains invalid text formatting.");
    if (item.textAlign !== undefined && !["left", "center", "right", "justify"].includes(String(item.textAlign))) throw new Error("This project contains invalid paragraph alignment.");
    if (item.ocrSource !== undefined && typeof item.ocrSource !== "boolean") throw new Error("This project contains invalid OCR metadata.");
    if (item.width !== undefined && !isFiniteBounded(item.width, 0, 100000)) throw new Error("This project contains an invalid object width.");
    if (item.height !== undefined && !isFiniteBounded(item.height, 0, 100000)) throw new Error("This project contains an invalid object height.");
    if (item.opacity !== undefined && !isFiniteBounded(item.opacity, 0, 1)) throw new Error("This project contains an invalid opacity value.");
    if (item.fillColor !== undefined && (typeof item.fillColor !== "string" || !/^#[\da-f]{6}$/i.test(item.fillColor))) throw new Error("This project contains an invalid color.");
    if (item.imageDataUrl !== undefined && (typeof item.imageDataUrl !== "string" || item.imageDataUrl.length > 14 * 1024 * 1024 || !/^data:image\/(png|jpeg);base64,/.test(item.imageDataUrl))) throw new Error("This project contains an invalid image.");
    if (item.linkUrl !== undefined && (typeof item.linkUrl !== "string" || item.linkUrl.length > 2048 || !/^https?:\/\//i.test(item.linkUrl))) throw new Error("This project contains an invalid link address.");
    if (item.kind === "image" && item.imageDataUrl === undefined) throw new Error("This project contains an image edit without image data.");
    if (item.kind === "link" && item.linkUrl === undefined) throw new Error("This project contains a link edit without a destination.");
    if (item.points !== undefined && (!Array.isArray(item.points) || item.points.length > 4000 || item.points.some((point) => !isPlainRecord(point) || !isFiniteBounded(point.x, -100000, 100000) || !isFiniteBounded(point.y, -100000, 100000)))) throw new Error("This project contains an invalid drawing path.");
    if (item.kind === "ink" && (!Array.isArray(item.points) || item.points.length < 2)) throw new Error("This project contains an incomplete drawing.");
    if (item.coverBoxes !== undefined && (!Array.isArray(item.coverBoxes) || item.coverBoxes.length > 20 || item.coverBoxes.some((box) => !isPlainRecord(box) || !isFiniteBounded(box.x, -100000, 100000) || !isFiniteBounded(box.y, -100000, 100000) || !isFiniteBounded(box.width, 0, 100000) || !isFiniteBounded(box.height, 0, 100000) || typeof box.color !== "string" || !/^#[\da-f]{6}$/i.test(box.color)))) {
      throw new Error("This project contains an invalid replacement area.");
    }
    return item as unknown as TextAnnotation;
  });
}

export function isPdfProjectFile(file: File) {
  return file.name.toLowerCase().endsWith(".egopdf");
}

export async function createPdfProjectFile(pdfFile: File, annotations: TextAnnotation[]) {
  const metadata: PdfProjectMetadata = {
    version: 1,
    pdfName: pdfFile.name,
    savedAt: new Date().toISOString(),
    annotations,
  };
  const json = new TextEncoder().encode(JSON.stringify(metadata));
  if (json.byteLength > MAX_PROJECT_METADATA_BYTES) throw new Error("This project has too much edit data to save safely.");
  const originalPdf = new Uint8Array(await pdfFile.arrayBuffer());
  if (originalPdf.byteLength + PROJECT_MAGIC.byteLength + 4 + json.byteLength > MAX_PROJECT_FILE_BYTES) {
    throw new Error("This editable project would exceed the 250 MB project size limit. Remove large images or use a smaller PDF.");
  }
  const header = new Uint8Array(PROJECT_MAGIC.length + 4 + json.length);
  header.set(PROJECT_MAGIC, 0);
  new DataView(header.buffer).setUint32(PROJECT_MAGIC.length, json.length, false);
  header.set(json, PROJECT_MAGIC.length + 4);
  return new File([header, originalPdf], `${pdfFile.name.replace(/\.pdf$/i, "")}.egopdf`, { type: "application/vnd.egotech.pdf-project" });
}

export async function openPdfProjectFile(file: File): Promise<PdfProject> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length < PROJECT_MAGIC.length + 4 || !PROJECT_MAGIC.every((value, index) => bytes[index] === value)) {
    throw new Error("This is not a valid EgoTECH PDF project file.");
  }
  const metadataLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(PROJECT_MAGIC.length, false);
  if (metadataLength > MAX_PROJECT_METADATA_BYTES) throw new Error("This project metadata is too large.");
  const pdfStart = PROJECT_MAGIC.length + 4 + metadataLength;
  if (metadataLength === 0 || pdfStart >= bytes.length) throw new Error("This project file is incomplete.");
  let metadata: PdfProjectMetadata;
  try {
    metadata = JSON.parse(new TextDecoder().decode(bytes.subarray(PROJECT_MAGIC.length + 4, pdfStart))) as PdfProjectMetadata;
  } catch {
    throw new Error("This project file has invalid project data.");
  }
  if (!isPlainRecord(metadata)) throw new Error("This project file has invalid project data.");
  if (metadata.version !== 1 || typeof metadata.pdfName !== "string" || metadata.pdfName.length > 255) {
    throw new Error("This project version is unsupported or incomplete.");
  }
  const annotations = validateAnnotations(metadata.annotations);
  const pdfBytes = bytes.slice(pdfStart);
  if (!/%PDF-\d\.\d/.test(new TextDecoder().decode(pdfBytes.subarray(0, 1024)))) {
    throw new Error("The project does not contain a valid PDF document.");
  }
  const safeName = metadata.pdfName.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_") || "document.pdf";
  const pdfFile = new File([pdfBytes], safeName, { type: "application/pdf" });
  return { metadata: { ...metadata, annotations }, pdfFile };
}
