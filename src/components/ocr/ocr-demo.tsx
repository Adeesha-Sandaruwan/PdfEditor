
"use client";
import Link from "next/link";
import { ArrowLeft, Check, Clipboard, FileImage, Moon, ScanText, Sparkles, Sun, Upload, X } from "lucide-react";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

import { recognizePage } from "@/lib/ocr";
import type { OcrProgress, OcrResult } from "@/lib/ocr";

const buttonClass =
  "ocr-action inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-40";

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
  const [copied, setCopied] = useState(false);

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

  async function copyRecognizedText() {
    if (!result?.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Clipboard access is unavailable. Select and copy the extracted text instead.");
    }
  }

  return (
    <main data-theme={theme} className="ocr-studio min-h-screen bg-[#101018] px-4 py-5 text-white sm:px-6 sm:py-8 lg:px-10">
      <div className="ocr-shell mx-auto max-w-[1440px]">
        <header className="ocr-header">
          <Link href="/workspace" prefetch={false} className="ocr-back-link"><ArrowLeft size={16}/> <span>Workspace</span></Link>
          <div className="ocr-brand"><span className="ocr-brand-mark"><ScanText size={19}/></span><span><b>EgoTECH</b><small>PDF STUDIO</small></span></div>
          <button type="button" onClick={toggleTheme} className="ocr-theme-toggle" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>{theme === "dark" ? <Sun size={16}/> : <Moon size={16}/>}<span>{theme === "dark" ? "Light mode" : "Dark mode"}</span></button>
        </header>

        <section className="ocr-intro">
          <div><p className="ocr-kicker"><Sparkles size={14}/> LOCAL DOCUMENT INTELLIGENCE</p><h1>OCR <span>Studio</span></h1><p>Turn a scanned page into searchable, usable text. Review the result before you take it back to your document.</p></div>
          <div className="ocr-privacy-badge"><span/><span><b>Private by design</b><small>Recognition runs in your browser</small></span></div>
        </section>

        <section className="ocr-command-bar" aria-label="Recognition actions">
          <label className={`${buttonClass} ocr-button-secondary cursor-pointer`}><Upload size={16}/>{loadingImage ? "Loading image…" : hasImage ? "Choose another image" : "Choose page image"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={running || loadingImage} onChange={handleImageSelect}/></label>
          <button type="button" onClick={loadSample} disabled={running || loadingImage} className={`${buttonClass} ocr-button-secondary`}>Load sample</button>
          <button type="button" onClick={runOcr} disabled={!hasImage || running || loadingImage} className={`${buttonClass} ocr-button-primary`}><ScanText size={16}/>{running ? "Recognizing…" : "Recognize text"}</button>
          {running && <button type="button" onClick={cancelOcr} className={`${buttonClass} ocr-button-cancel`}><X size={15}/> Cancel</button>}
          <span className="ocr-file-name"><FileImage size={15}/>{fileName || "No page selected"}</span>
        </section>

        <section className="ocr-progress-card" aria-live="polite">
          <div className="ocr-progress-heading"><span><i className={running ? "is-working" : ""}/>{loadingImage ? "Preparing image" : progress.status}</span><b>{Math.round(progress.progress * 100)}%</b></div>
          <progress aria-label="Current OCR stage progress" value={progress.progress} max={1}/>
          <p>{running ? "Reading words and locating them on the page. You can cancel at any time." : "Choose a scanned page image to begin. Results are not sent to a server."}</p>
        </section>

        {error && <div role="alert" className="ocr-error">{error}</div>}

        <div className="ocr-work-grid">
          <section className="ocr-panel ocr-preview-panel">
            <div className="ocr-panel-heading"><div><span className="ocr-step">01</span><div><h2>Page preview</h2><p>Inspect the source and detected word positions.</p></div></div>{hasImage && <label className="ocr-checkbox"><input type="checkbox" checked={showBoxes} onChange={(event) => setShowBoxes(event.target.checked)}/> Show word boxes</label>}</div>
            {!hasImage && <div className="ocr-dropzone"><span className="ocr-upload-icon"><Upload size={21}/></span><b>Choose a page image</b><span>PNG, JPEG or WebP · up to 20 MB</span><label className="ocr-dropzone-browse">Browse files<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={running || loadingImage} onChange={handleImageSelect}/></label><button type="button" className="ocr-sample-button" onClick={loadSample}>Try a sample page</button></div>}
            <div className={hasImage ? "ocr-canvas-wrap" : "hidden"}><canvas ref={canvasRef} className="block h-auto w-full" aria-label="Scanned page preview"/>{showBoxes && result?.words.map((word) => <div key={word.id} title={`${word.text}: ${word.confidence.toFixed(1)}%`} className="ocr-word-box" style={{left:`${word.bbox.x*100}%`,top:`${word.bbox.y*100}%`,width:`${word.bbox.width*100}%`,height:`${word.bbox.height*100}%`}}/>)}</div>
          </section>

          <section className="ocr-panel ocr-results-panel">
            <div className="ocr-panel-heading"><div><span className="ocr-step">02</span><div><h2>Recognition results</h2><p>Check the captured text and confidence.</p></div></div>{result && <button type="button" className="ocr-copy-button" onClick={copyRecognizedText}>{copied ? <Check size={15}/> : <Clipboard size={15}/>} {copied ? "Copied" : "Copy text"}</button>}</div>
            {!result ? <div className="ocr-results-empty"><span><ScanText size={21}/></span><b>Your results will appear here</b><p>Run recognition to see the extracted text, word positions and confidence scores.</p></div> : <>
              <div className="ocr-stat-grid"><div><span>Detected words</span><b>{result.words.length}</b></div><div><span>Page confidence</span><b>{result.confidence.toFixed(1)}<small>%</small></b></div></div>
              <div className="ocr-result-block"><div className="ocr-result-title"><h3>Extracted text</h3><span>Editable text</span></div><pre className="ocr-extracted-text">{result.text}</pre></div>
              <details className="ocr-details"><summary>Word-level data <span>{result.words.length} words</span></summary><div className="ocr-table-wrap"><table><thead><tr><th>Word</th><th>Confidence</th><th>Position</th></tr></thead><tbody>{result.words.map((word) => <tr key={word.id}><td>{word.text}</td><td>{word.confidence.toFixed(1)}%</td><td>{[word.bbox.x,word.bbox.y,word.bbox.width,word.bbox.height].map((n) => n.toFixed(3)).join(", ")}</td></tr>)}</tbody></table></div></details>
              <details className="ocr-details"><summary>Structured JSON <span>Advanced</span></summary><pre className="ocr-json">{JSON.stringify(result,null,2)}</pre></details>
            </>}
          </section>
        </div>
        <footer className="ocr-footer"><span><span className="ocr-footer-dot"/> Local document processing</span><span>OCR engine assets load when needed · Your file stays on this device</span></footer>
      </div>
    </main>
  );
}
