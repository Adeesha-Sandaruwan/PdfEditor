import type { PdfCoverBox } from "./annotations";
import type { PdfTextBlock } from "./text-blocks";

export function createReplacementCover(block: PdfTextBlock, color = "#ffffff"): PdfCoverBox {
  const horizontalPadding = Math.max(1, block.fontSize * .08);
  const coverHeight = Math.max(block.height * 1.2, block.fontSize * 1.15);
  return {
    x: block.x - horizontalPadding,
    y: block.y - coverHeight * .3,
    width: block.width + horizontalPadding * 2,
    height: coverHeight,
    color,
  };
}
