import type { TextAnnotation } from "./annotations";

const PROJECT_MAGIC = new TextEncoder().encode("EGOTECHPDF1\n");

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
  const originalPdf = new Uint8Array(await pdfFile.arrayBuffer());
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
  const pdfStart = PROJECT_MAGIC.length + 4 + metadataLength;
  if (metadataLength === 0 || pdfStart >= bytes.length) throw new Error("This project file is incomplete.");
  let metadata: PdfProjectMetadata;
  try {
    metadata = JSON.parse(new TextDecoder().decode(bytes.subarray(PROJECT_MAGIC.length + 4, pdfStart))) as PdfProjectMetadata;
  } catch {
    throw new Error("This project file has invalid project data.");
  }
  if (metadata.version !== 1 || !Array.isArray(metadata.annotations) || typeof metadata.pdfName !== "string") {
    throw new Error("This project version is unsupported or incomplete.");
  }
  const pdfBytes = bytes.slice(pdfStart);
  const pdfFile = new File([pdfBytes], metadata.pdfName, { type: "application/pdf" });
  return { metadata, pdfFile };
}
