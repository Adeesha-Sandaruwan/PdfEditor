import type { OcrOptions, OcrResult, OcrWord } from "./types";
import { normalizeBoundingBox } from "./normalize-box";

export async function recognizePage(
  image: HTMLCanvasElement,
  options: OcrOptions = {}
): Promise<OcrResult> {
  if (typeof window === "undefined") {
    throw new Error("OCR must run in the browser.");
  }

  const imageWidth = image.width;
  const imageHeight = image.height;

  if (imageWidth <= 0 || imageHeight <= 0) {
    throw new Error("Invalid page image.");
  }

  const language = options.language ?? "eng";

  // Lazy-load Tesseract only when OCR is requested.
  const { createWorker, OEM, PSM } = await import("tesseract.js");

  const worker = await createWorker(
    language,
    OEM.LSTM_ONLY,
    {
      logger: (message) => {
        options.onProgress?.({
          status: message.status,
          progress: message.progress,
        });
      },
    }
  );

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.AUTO,
    });

    const { data } = await worker.recognize(
      image,
      {},
      {
        text: true,
        blocks: true,
      }
    );

    const words: OcrWord[] = [];

    for (const block of data.blocks ?? []) {
      for (const paragraph of block.paragraphs) {
        for (const line of paragraph.lines) {
          for (const word of line.words) {
            if (!word.text.trim()) {
              continue;
            }

            words.push({
              id: `word-${words.length + 1}`,
              text: word.text,
              confidence: word.confidence,
              bbox: normalizeBoundingBox(
                word.bbox,
                imageWidth,
                imageHeight
              ),
            });
          }
        }
      }
    }

    return {
      text: data.text,
      confidence: data.confidence,
      words,
      imageWidth,
      imageHeight,
      language,
    };
  } finally {
    await worker.terminate();
  }
}