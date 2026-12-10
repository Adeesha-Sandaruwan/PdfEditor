"use client";

import { useEffect, useState } from "react";
import { Cloud, FileText, HardDrive, LoaderCircle } from "lucide-react";
import type { SharedDocument } from "@/lib/collaboration/types";
import type { RecentRecoveryDraft } from "@/lib/pdf/local-recovery";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

let previewQueue: Promise<void> = Promise.resolve();
function serializePreview<T>(work: () => Promise<T>) {
  const result = previewQueue.then(work, work);
  previewQueue = result.then(() => undefined, () => undefined);
  return result;
}

type Props = {
  draft?: RecentRecoveryDraft;
  cloudDocument?: SharedDocument;
  onClick: () => void;
  disabled: boolean;
  instanceId?: string;
};

export function RecentDocumentCard({ draft, cloudDocument, onClick, disabled, instanceId = "welcome" }: Props) {
  const [visible, setVisible] = useState(false);
  const [preview, setPreview] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const file = draft?.file;
  const sourceId = cloudDocument?.id ?? draft?.id ?? "recent-document";
  const elementId = `recent-document-${encodeURIComponent(sourceId)}-${instanceId}`;
  const title = cloudDocument?.title ?? file?.name ?? "PDF document";
  const editCount = cloudDocument?.annotations.length ?? 0;
  const savedAt = cloudDocument?.updated_at ?? (draft ? new Date(draft.savedAt).toISOString() : "");
  const savedDate = savedAt || "";

  useEffect(() => {
    const element = document.getElementById(elementId);
    if (!element) return;
    if (!("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "240px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [elementId]);

  useEffect(() => {
    if (!visible || preview || previewFailed) return;
    let cancelled = false;
    void serializePreview(async () => {
      if (cancelled) return;
      let destroyLoadingTask: (() => Promise<void>) | null = null;
      let destroyPdfDocument: (() => Promise<void>) | null = null;
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        let source: Parameters<typeof pdfjs.getDocument>[0];
        if (file) {
          source = { data: new Uint8Array(await file.arrayBuffer()) };
        } else if (cloudDocument) {
          const client = getSupabaseBrowserClient();
          if (!client) throw new Error("Cloud preview needs a signed-in Supabase session.");
          const { data, error } = await client.storage.from("shared-pdfs").createSignedUrl(cloudDocument.storage_path, 90);
          if (error || !data?.signedUrl) throw error ?? new Error("Could not prepare the private preview.");
          source = { url: data.signedUrl, disableAutoFetch: true, rangeChunkSize: 64 * 1024 };
        } else return;
        if (cancelled) return;
        const loadingTask = pdfjs.getDocument(source);
        destroyLoadingTask = () => loadingTask.destroy();
        const pdfDocument = await loadingTask.promise;
        destroyPdfDocument = () => pdfDocument.destroy();
        const page = await pdfDocument.getPage(1);
        const initial = page.getViewport({ scale: 1 });
        const scale = Math.min(250 / initial.width, 0.48);
        const viewport = page.getViewport({ scale });
        const canvas = window.document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas preview is unavailable.");
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        if (!cancelled) setPreview(canvas.toDataURL("image/jpeg", 0.78));
        page.cleanup();
      } catch {
        if (!cancelled) setPreviewFailed(true);
      } finally {
        if (destroyPdfDocument) await destroyPdfDocument().catch(() => undefined);
        else if (destroyLoadingTask) await destroyLoadingTask().catch(() => undefined);
      }
    });
    return () => { cancelled = true; };
  }, [cloudDocument, file, preview, previewFailed, visible]);

  return <button id={elementId} className="recent-document-tile recent-document-card" onClick={onClick} disabled={disabled}>
    <span className="recent-document-preview" aria-hidden="true">
      {preview ? <img src={preview} alt=""/> : previewFailed ? <FileText size={24}/> : <><span className="recent-preview-paper"><FileText size={18}/></span>{visible && <LoaderCircle className="recent-preview-loading animate-spin" size={13}/>}</>}
    </span>
    <span className="recent-document-copy"><strong>{title}</strong><small>{cloudDocument ? `${editCount} edits · ${new Date(savedDate).toLocaleDateString()}` : `${draft?.annotations.length ?? 0} edits · ${new Date(savedAt).toLocaleDateString()}`}</small></span>
    <span className={`recent-document-tag ${file ? "local" : ""}`}>{file ? <><HardDrive size={11}/> On this device</> : <><Cloud size={11}/> Cloud</>}</span>
  </button>;
}
