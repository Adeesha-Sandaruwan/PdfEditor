import type { NormalizedBoundingBox } from "./types";

export type PixelBoundingBox = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function normalizeBoundingBox(
  bbox: PixelBoundingBox,
  imageWidth: number,
  imageHeight: number
): NormalizedBoundingBox {
  if (
    !Number.isFinite(imageWidth) ||
    !Number.isFinite(imageHeight) ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    throw new Error("Invalid image dimensions.");
  }

  const x0 = clamp(bbox.x0 / imageWidth);
  const y0 = clamp(bbox.y0 / imageHeight);
  const x1 = clamp(bbox.x1 / imageWidth);
  const y1 = clamp(bbox.y1 / imageHeight);

  return {
    x: x0,
    y: y0,
    width: Math.max(0, x1 - x0),
    height: Math.max(0, y1 - y0),
  };
}