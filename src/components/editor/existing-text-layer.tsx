"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFPageProxy } from "pdfjs-dist";
import type { PdfTextBlock } from "@/lib/pdf/text-blocks";
import { extractEditableTextBlocks } from "@/lib/pdf/text-blocks";

export function ExistingTextLayer({ page, scale, enabled, selectedBlockId, onSelect }: {
  page: PDFPageProxy;
  scale: number;
  enabled: boolean;
  selectedBlockId: string | null;
  onSelect: (block: PdfTextBlock) => void;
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
            className={`focus-ring existing-text-target ${selectedBlockId === block.id ? "existing-text-target-selected" : ""}`}
            aria-label={`Select existing text to replace: ${block.text}`}
            title="Click to select and replace this text"
            onClick={(event) => { event.stopPropagation(); onSelect(block); }}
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
