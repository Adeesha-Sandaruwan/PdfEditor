
"use client";
import Link from "next/link";
import { ArrowLeft, Moon, Sun } from "lucide-react";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import { recognizePage } from "@/lib/ocr";
import type { OcrProgress, OcrResult } from "@/lib/ocr";

const buttonClass =
  "rounded-xl px-4 py-3 text-sm font-medium " +
  "transition disabled:cursor-not-allowed disabled:opacity-40";

export default function OcrDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const controllerRef = useRef<AbortController | null>(null);

  const [hasImage, setHasImage] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [fileName, setFileName] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [showBoxes, setShowBoxes] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const [result, setResult] = useState<OcrResult | null>(null);

  const [progress, setProgress] = useState<OcrProgress>({
    status: "Ready",
    progress: 0,
  });

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("egotech-pdf-theme");
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch { /* Keep the default theme if browser storage is unavailable. */ }
  }, []);

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      try { window.localStorage.setItem("egotech-pdf-theme", next); } catch { /* Theme still works for this session. */ }
      return next;
    });
  }

  function resetResults() {
    setResult(null);
    setError("");

    setProgress({
      status: "Ready",
      progress: 0,
    });
  }

  async function handleImageSelect(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || running || loadingImage) return;

    resetResults();

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please select a PNG, JPEG or WebP image.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("Image must be smaller than 20 MB.");
      return;
    }

    setLoadingImage(true);

    let bitmap: ImageBitmap | null = null;

    try {
      bitmap = await createImageBitmap(file);

      if (bitmap.width * bitmap.height > 25_000_000) {
        throw new Error("Image exceeds the 25 megapixel limit.");
      }

      const canvas = canvasRef.current;

      if (!canvas) return;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Canvas is unavailable.");
      }

      canvas.width = bitmap.width;
      canvas.height = bitmap.height;

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0);

      setFileName(file.name);
      setHasImage(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load image."
      );
    } finally {
      bitmap?.close();
      setLoadingImage(false);
    }
  }

  function loadSample() {
    const canvas = canvasRef.current;

    if (!canvas || running || loadingImage) return;

    const context = canvas.getContext("2d");

    if (!context) return;

    resetResults();

    canvas.width = 1200;
    canvas.height = 850;

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "#111111";
    context.font = "bold 54px Arial";
    context.fillText("EgoTECH PDF Studio", 70, 110);

    context.font = "32px Arial";

    const lines = [
      "Standalone OCR Module",
      "This is a sample scanned document.",
      "Recognize words and confidence scores.",
      "Bounding boxes use normalized coordinates.",
      "All document processing stays in the browser.",
      "The quick brown fox jumps over the lazy dog.",
    ];

    lines.forEach((line, index) => {
      context.fillText(line, 70, 220 + index * 85);
    });

    setFileName("Built-in sample page");
    setHasImage(true);
  }

  async function runOcr() {
    const canvas = canvasRef.current;

    if (
      !canvas ||
      !hasImage ||
      loadingImage ||
      controllerRef.current
    ) {
      return;
    }

    const controller = new AbortController();

    controllerRef.current = controller;

    resetResults();
    setRunning(true);

    try {
      const response = await recognizePage(canvas, {
        language: "eng",
        signal: controller.signal,

        onProgress: (update) => {
          if (controllerRef.current === controller) {
            setProgress(update);
          }
        },
      });

      if (controllerRef.current === controller) {
        setResult(response);
      }
    } catch (err) {
      if (controllerRef.current !== controller) return;

      if (controller.signal.aborted) {
        setProgress({
          status: "Cancelled",
          progress: 0,
        });
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "OCR failed."
        );

        setProgress({
          status: "Failed",
          progress: 0,
        });
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setRunning(false);
      }
    }
  }

  function cancelOcr() {
    controllerRef.current?.abort();
  }

  return (
    <main data-theme={theme} className="ocr-studio min-h-screen bg-[#101018] p-5 text-white md:p-10">
      <div className="mx-auto max-w-7xl space-y-6">

      <header className="space-y-5">

<div className="flex flex-wrap items-center justify-between gap-3"><Link
  href="/workspace"
  prefetch={false}
  className="inline-flex items-center gap-2 rounded-xl
             border border-white/10 bg-white/5
             px-4 py-2.5 text-sm text-zinc-300
             transition hover:border-violet-500/40
             hover:bg-violet-500/10 hover:text-violet-300
             focus-visible:outline-2
             focus-visible:outline-violet-400"
>
  <ArrowLeft size={16} />
  Back to Workspace
</Link>
<button type="button" onClick={toggleTheme} className="ocr-theme-toggle" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>{theme === "dark" ? <Sun size={16}/> : <Moon size={16}/>}<span>{theme === "dark" ? "Light mode" : "Dark mode"}</span></button></div>

<div>
  <p className="text-sm font-medium tracking-widest text-violet-400">
    EGOTECH PDF STUDIO
  </p>

  <h1 className="mt-2 text-3xl font-bold">
    OCR Studio
  </h1>

  <p className="mt-2 text-sm text-zinc-400">
    Standalone browser-side text recognition.
  </p>
</div>

</header>

        <section className="flex flex-wrap gap-3">

          <label className={`${buttonClass} cursor-pointer bg-zinc-800`}>
            Select page image

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={running || loadingImage}
              onChange={handleImageSelect}
            />
          </label>

          <button
            type="button"
            onClick={loadSample}
            disabled={running || loadingImage}
            className={`${buttonClass} bg-zinc-800`}
          >
            Load sample
          </button>

          <button
            type="button"
            onClick={runOcr}
            disabled={!hasImage || running || loadingImage}
            className={`${buttonClass} bg-violet-600 hover:bg-violet-500`}
          >
            {running ? "Processing..." : "Run OCR"}
          </button>

          <button
            type="button"
            onClick={cancelOcr}
            disabled={!running}
            className={`${buttonClass} border border-red-500/40 text-red-400`}
          >
            Cancel
          </button>

        </section>

        <section
          className="rounded-2xl border border-white/10 bg-white/5 p-5"
          aria-live="polite"
        >
          <div className="flex justify-between gap-3 text-sm">
            <span className="capitalize text-zinc-300">
              {loadingImage ? "Loading image" : progress.status}
            </span>

            <span className="text-violet-400">
              {Math.round(progress.progress * 100)}%
            </span>
          </div>

          <progress
            aria-label="Current OCR stage progress"
            value={progress.progress}
            max={1}
            className="mt-3 h-2 w-full accent-violet-500"
          />

          <p className="mt-2 text-xs text-zinc-500">
            Progress is shown for the current processing stage.
          </p>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300"
          >
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">
                Page preview
              </h2>

              <label className="flex items-center gap-2 text-sm text-zinc-400">
                <input
                  type="checkbox"
                  checked={showBoxes}
                  onChange={(event) =>
                    setShowBoxes(event.target.checked)
                  }
                />
                Show boxes
              </label>
            </div>

            <p className="mb-3 break-all text-xs text-zinc-500">
              {fileName || "Select a scanned page image"}
            </p>

            {!hasImage && (
              <div className="rounded-xl border border-dashed border-white/15 p-12 text-center text-zinc-500">
                Select an image or load the sample page.
              </div>
            )}

            <div className={hasImage ? "relative" : "hidden"}>

              <canvas
                ref={canvasRef}
                className="block h-auto w-full"
                aria-label="Scanned page preview"
              />

              {showBoxes && result?.words.map((word) => (
                <div
                  key={word.id}
                  title={`${word.text}: ${word.confidence.toFixed(1)}%`}
                  className="absolute border border-emerald-500 bg-emerald-500/10"
                  style={{
                    left: `${word.bbox.x * 100}%`,
                    top: `${word.bbox.y * 100}%`,
                    width: `${word.bbox.width * 100}%`,
                    height: `${word.bbox.height * 100}%`,
                  }}
                />
              ))}

            </div>
          </section>

          <section className="min-w-0 space-y-5 rounded-2xl border border-white/10 bg-white/5 p-5">

            <h2 className="font-semibold">
              Recognition results
            </h2>

            {!result ? (
              <p className="text-sm text-zinc-500">
                OCR results will appear here.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">

                  <div className="rounded-xl bg-black/20 p-4">
                    <p className="text-xs text-zinc-400">
                      Detected words
                    </p>

                    <p className="mt-2 text-2xl font-bold text-violet-400">
                      {result.words.length}
                    </p>
                  </div>

                  <div className="rounded-xl bg-black/20 p-4">
                    <p className="text-xs text-zinc-400">
                      Page confidence
                    </p>

                    <p className="mt-2 text-2xl font-bold text-emerald-400">
                      {result.confidence.toFixed(1)}%
                    </p>
                  </div>

                </div>

                <div>
                  <h3 className="mb-2 text-sm font-medium">
                    Extracted text
                  </h3>

                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-black/20 p-4 text-sm text-zinc-300">
                    {result.text}
                  </pre>
                </div>

                <div className="max-h-80 overflow-auto rounded-xl border border-white/10">

                  <table className="w-full text-left text-xs">

                    <thead className="sticky top-0 bg-zinc-900 text-zinc-400">
                      <tr>
                        <th className="p-3">Word</th>
                        <th className="p-3">Confidence</th>
                        <th className="p-3">Box</th>
                      </tr>
                    </thead>

                    <tbody>
                      {result.words.map((word) => (
                        <tr
                          key={word.id}
                          className="border-t border-white/5"
                        >
                          <td className="p-3">{word.text}</td>

                          <td className="p-3 text-emerald-400">
                            {word.confidence.toFixed(1)}%
                          </td>

                          <td className="p-3 text-zinc-400">
                            {[
                              word.bbox.x,
                              word.bbox.y,
                              word.bbox.width,
                              word.bbox.height,
                            ].map((n) => n.toFixed(3)).join(", ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-medium">
                    Structured JSON
                  </h3>

                  <pre className="max-h-64 overflow-auto rounded-xl bg-black/20 p-4 text-xs text-violet-300">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </div>
              </>
            )}

          </section>

        </div>

        <footer className="text-center text-xs text-zinc-500">
          Local document processing · OCR engine assets load on demand
        </footer>

      </div>
    </main>
  );
}
