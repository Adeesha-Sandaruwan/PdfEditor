import type { Worker } from "tesseract.js";
import type { OcrOptions, OcrResult, OcrWord } from "./types";
import { normalizeBoundingBox } from "./normalize-box";

const MAX_IMAGE_PIXELS = 25_000_000;
const INIT_TIMEOUT_MS = 120_000;

function abortError(): DOMException {
  return new DOMException("OCR cancelled.", "AbortError");
}

export async function recognizePage(
  image: HTMLCanvasElement,
  options: OcrOptions = {}
): Promise<OcrResult> {
  if (typeof window === "undefined") {
    throw new Error("OCR must run in the browser.");
  }

  const { signal, onProgress } = options;
  const language = options.language ?? "eng";

  const imageWidth = image.width;
  const imageHeight = image.height;

  if (imageWidth <= 0 || imageHeight <= 0) {
    throw new Error("Invalid page image.");
  }

  if (imageWidth * imageHeight > MAX_IMAGE_PIXELS) {
    throw new Error("Page image exceeds the 25 megapixel limit.");
  }

  if (signal?.aborted) {
    throw abortError();
  }

  let worker: Worker | null = null;
  let closed = false;

  let rejectStop!: (reason: unknown) => void;

  const stopped = new Promise<never>((_, reject) => {
    rejectStop = reject;
  });

  const handleAbort = () => {
    rejectStop(abortError());
  };

  signal?.addEventListener("abort", handleAbort, {
    once: true,
  });

  const initTimer = window.setTimeout(() => {
    rejectStop(
      new Error("OCR initialization timed out. Check your connection.")
    );
  }, INIT_TIMEOUT_MS);

  async function disposeWorker() {
    const activeWorker = worker;
    worker = null;

    if (activeWorker) {
      await activeWorker.terminate();
    }
  }

  function checkCancelled() {
    if (closed || signal?.aborted) {
      throw abortError();
    }
  }

  function reportProgress(status: string, progress: number) {
    if (!closed && !signal?.aborted) {
      onProgress?.({
        status,
        progress: Math.min(1, Math.max(0, progress)),
      });
    }
  }

  async function run(): Promise<OcrResult> {
    reportProgress("Loading OCR engine", 0);

    // Loaded only when recognition is requested.
    const { createWorker, OEM, PSM } = await import("tesseract.js");

    checkCancelled();

    const createdWorker = await createWorker(
      language,
      OEM.LSTM_ONLY,
      {
        logger: (message) => {
          reportProgress(message.status, message.progress);
        },

        errorHandler: (error: unknown) => {
          rejectStop(
            new Error(`OCR worker error: ${String(error)}`)
          );
        },
      }
    );

    // Handle cancellation during worker initialization.
    if (closed || signal?.aborted) {
      await createdWorker.terminate();
      throw abortError();
    }

    worker = createdWorker;
    window.clearTimeout(initTimer);

    await createdWorker.setParameters({
      tessedit_pageseg_mode: PSM.AUTO,
    });

    checkCancelled();

    reportProgress("recognizing text", 0);

    const { data } = await createdWorker.recognize(
      image,
      {},
      {
        text: true,
        blocks: true,
      }
    );

    checkCancelled();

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

    reportProgress("Completed", 1);

    return {
      text: data.text,
      confidence: data.confidence,
      words,
      imageWidth,
      imageHeight,
      language,
    };
  }

  try {
    return await Promise.race([
      run(),
      stopped,
    ]);
  } finally {
    closed = true;

    window.clearTimeout(initTimer);

    signal?.removeEventListener("abort", handleAbort);

    await disposeWorker();
  }
}