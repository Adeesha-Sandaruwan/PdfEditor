"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFPageProxy } from "pdfjs-dist";
import type { PdfTextBlock } from "@/lib/pdf/text-blocks";
import { extractEditableTextBlocks } from "@/lib/pdf/text-blocks";

function sampleBackgroundColor(layer: HTMLDivElement | null, left: number, top: number, width: number, height: number) {
  const canvas = layer?.parentElement?.querySelector("canvas");
  const context = canvas?.getContext("2d", { willReadFrequently: true });
  const layerRect = layer?.getBoundingClientRect();
  const canvasRect = canvas?.getBoundingClientRect();
  if (!canvas || !context || !layerRect || !canvasRect) return undefined;
  try {
    const ratioX = canvas.width / canvasRect.width;
    const ratioY = canvas.height / canvasRect.height;
    const points = [
      [left + width * .2, top - 2], [left + width * .8, top - 2],
      [left + width * .2, top + height + 2], [left + width * .8, top + height + 2],
      [left - 2, top + height / 2], [left + width + 2, top + height / 2],
    ];
    const colors = points.map(([x, y]) => {
      const canvasX = Math.max(0, Math.min(canvas.width - 1, Math.round((layerRect.left + x - canvasRect.left) * ratioX)));
      const canvasY = Math.max(0, Math.min(canvas.height - 1, Math.round((layerRect.top + y - canvasRect.top) * ratioY)));
      return context.getImageData(canvasX, canvasY, 1, 1).data;
    }).filter((pixel) => pixel[3] > 180).sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    const pixel = colors[Math.floor(colors.length / 2)];
    return pixel ? `#${[pixel[0], pixel[1], pixel[2]].map((value) => value.toString(16).padStart(2, "0")).join("")}` : undefined;
  } catch {
    return undefined;
  }
}

export function ExistingTextLayer({ page, scale, enabled, mode, selectedBlockId, onSelect }: {
  page: PDFPageProxy;
  scale: number;
  enabled: boolean;
  mode: "replace" | "highlight";
  selectedBlockId: string | null;
  onSelect: (block: PdfTextBlock, coverColor?: string) => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [blocksState, setBlocksState] = useState<{ page: PDFPageProxy; blocks: PdfTextBlock[]; unavailableReason: string } | null>(null);
  const [layerSize, setLayerSize] = useState<{ width: number; height: number } | null>(null);
  const viewport = page.getViewport({ scale });
  const blocks = blocksState?.page === page ? blocksState.blocks : [];
  const scaleX = layerSize ? layerSize.width / viewport.width : 1;
  const scaleY = layerSize ? layerSize.height / viewport.height : 1;

  useEffect(() => {
    if (!enabled || page.rotate % 360 !== 0 || blocksState?.page === page) return;
    let active = true;
    void extractEditableTextBlocks(page, page.pageNumber - 1).then((nextBlocks) => {
      if (active) setBlocksState({ page, blocks: nextBlocks, unavailableReason: "" });
    }).catch(() => {
      if (active) setBlocksState({ page, blocks: [], unavailableReason: "Text could not be read on this page." });
    });
    return () => { active = false; };
  }, [enabled, page, blocksState?.page]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setLayerSize((previous) => previous && Math.abs(previous.width - width) < .5 && Math.abs(previous.height - height) < .5 ? previous : { width, height });
    });
    observer.observe(layer);
    return () => observer.disconnect();
  }, [page, scale]);

  if (!enabled) return null;

  return (
    <div ref={layerRef} className="existing-text-layer" aria-label="Selectable text in PDF">
      {blocks.length === 0 && <p className="existing-text-status" role="status">{page.rotate % 360 !== 0 ? "Rotated pages cannot be replaced safely yet." : blocksState?.page === page ? blocksState.unavailableReason || "No editable text was found on this page." : "Preparing selectable text…"}</p>}
      {blocks.map((block) => {
        const first = viewport.convertToViewportPoint(block.x, block.y + block.height * .8);
        const second = viewport.convertToViewportPoint(block.x + block.width, block.y - block.height * .25);
        const left = Math.min(first[0], second[0]);
        const top = Math.min(first[1], second[1]);
        const width = Math.abs(second[0] - first[0]);
        const height = Math.abs(second[1] - first[1]);
        return (
          <button
            key={block.id}
            type="button"
            className={`focus-ring existing-text-target ${mode === "highlight" ? "existing-text-target-highlight" : ""} ${selectedBlockId === block.id ? "existing-text-target-selected" : ""}`}
            aria-label={`${mode === "highlight" ? "Highlight" : "Select to replace"} existing text: ${block.text}`}
            title={mode === "highlight" ? "Click to highlight this detected text run" : "Click to select and replace this text"}
            onClick={(event) => { event.stopPropagation(); onSelect(block, sampleBackgroundColor(layerRef.current, left * scaleX, top * scaleY, width * scaleX, height * scaleY)); }}
            style={{
              left: `${left * scaleX}px`,
              top: `${top * scaleY}px`,
              width: `${Math.max(4, width * scaleX)}px`,
              height: `${Math.max(8, height * scaleY)}px`,
            }}
          >
            {block.text}
          </button>
        );
      })}
    </div>
  );
}
