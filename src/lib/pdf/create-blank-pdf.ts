export type BlankPageSize = "A4" | "Letter";

const PAGE_SIZES: Record<BlankPageSize, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
};

export async function createBlankPdfFile(pageSize: BlankPageSize = "A4", title = "Untitled document") {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  pdf.addPage(PAGE_SIZES[pageSize]);
  pdf.setTitle(title.trim().slice(0, 120) || "Untitled document");
  pdf.setCreator("EgoTECH PDF Studio");
  const bytes = new Uint8Array(await pdf.save({ useObjectStreams: true }));
  return new File([bytes.buffer as ArrayBuffer], `${title.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 100) || "untitled"}.pdf`, { type: "application/pdf" });
}
