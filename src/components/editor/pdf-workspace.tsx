"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { FilePlus2, FileText, ShieldCheck, X, ScanText } from "lucide-react";
import type { PDFPageProxy } from "pdfjs-dist";
import { PdfViewer } from "./pdf-viewer";
import { PageOrganizer } from "./page-organizer";
import { WorkspaceSidebar, type WorkspacePanel } from "./workspace-sidebar";
import { WorkspaceTopbar } from "./workspace-topbar";
import { WelcomeView } from "./welcome-view";
import { loadPdf, PdfOpenError } from "@/lib/pdf/load-pdf";
import { formatFileSize, type OpenPdf } from "@/lib/pdf/types";
import { DEFAULT_TEXT_ANNOTATION, MAX_ANNOTATIONS } from "@/lib/pdf/annotations";
import { useTextAnnotations } from "./use-text-annotations";
import { downloadPdf } from "@/lib/pdf/download-pdf";
import { exportAnnotatedPdf, makeEditedFilename } from "@/lib/pdf/export-pdf";
import { usePdfSearch } from "./use-pdf-search";
import type { PdfSearchMatch } from "@/lib/pdf/search";
import type { PdfEditorTool } from "@/lib/pdf/types";
import type { PdfShapeTool } from "@/lib/pdf/types";
import type { PdfTextBlock } from "@/lib/pdf/text-blocks";
import { createReplacementCover } from "@/lib/pdf/text-replacement";
import { usePageHistory } from "./use-page-history";
import { deletePdfPage, deletePdfPages, duplicatePdfPage, duplicatePdfPages, extractPdfPage, extractPdfPages, insertBlankPdfPage, remapAnnotationsForPageAction, reorderPdfPages, rotatePdfPage, rotatePdfPages, type PageActionResult } from "@/lib/pdf/page-operations";
import { createPdfProjectFile, isPdfProjectFile, openPdfProjectFile } from "@/lib/pdf/project-file";
import { normalizeSafePdfLink } from "@/lib/pdf/safe-link";
import { createBlankPdfFile } from "@/lib/pdf/create-blank-pdf";
import { PageOcrDialog } from "@/components/ocr/page-ocr-dialog";
import type { OcrWord } from "@/lib/ocr/types";
import { clearActiveRecoveryDraft, clearRecoveryDraft, deleteRecentRecoveryDraft, listRecentRecoveryDrafts, readRecoveryDraft, saveRecoveryDraft, type RecentRecoveryDraft, type RecoveryDraft } from "@/lib/pdf/local-recovery";
import { ExportDialog } from "./export-dialog";
import { flattenAnnotatedPdf } from "@/lib/pdf/flatten-pdf";
import { HelpFeedbackDialog } from "./help-feedback-dialog";
import { CollaborationHub } from "@/components/collaboration/collaboration-hub";
import DesignStudio from "@/components/design/design-studio";
import { RecentDocumentsDialog } from "./recent-documents-dialog";
import type { SharedDocument } from "@/lib/collaboration/types";

const MAX_FILE_SIZE = 250 * 1024 * 1024;

export function PdfWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [openPdf, setOpenPdf] = useState<OpenPdf | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [loadedPage, setLoadedPage] = useState<{ documentId: OpenPdf["document"]; number: number; page: PDFPageProxy } | null>(null);
  const page = loadedPage && loadedPage.documentId === openPdf?.document && loadedPage.number === activePage ? loadedPage.page : null;
  const [zoom, setZoom] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [focusCanvas, setFocusCanvas] = useState(true);
  const [pageStripVisible, setPageStripVisible] = useState(true);
  const [workspacePanel, setWorkspacePanel] = useState<WorkspacePanel>("editor");
  const [tool, setTool] = useState<PdfEditorTool>("select");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMatches, setSearchMatches] = useState<PdfSearchMatch[]>([]);
  const [activeSearchMatchId, setActiveSearchMatchId] = useState<string | null>(null);
  const { annotations, canUndo: canUndoText, canRedo: canRedoText, add, update, remove, begin, end, undo, redo, reset, load: loadAnnotations } = useTextAnnotations();
  const { progress: searchProgress, isIndexing: isSearchIndexing, error: searchError, indexDocument, search, isIndexed: isSearchIndexed } = usePdfSearch(openPdf?.document ?? null, annotations);
  const { canUndo: canUndoPage, canRedo: canRedoPage, record: recordPageHistory, undo: undoPageHistory, redo: redoPageHistory, clear: clearPageHistory } = usePageHistory();
  const [isPageProcessing, setIsPageProcessing] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [recoveryCandidate, setRecoveryCandidate] = useState<RecoveryDraft | null>(null);
  const [localRecentDocuments, setLocalRecentDocuments] = useState<RecentRecoveryDraft[]>([]);
  const [cloudRecentDocuments, setCloudRecentDocuments] = useState<SharedDocument[]>([]);
  const [recoveryChecked, setRecoveryChecked] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryEnabled, setRecoveryEnabled] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [exportOpen, setExportOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const [collaborationReadOnly, setCollaborationReadOnly] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [cloudDocumentContext, setCloudDocumentContext] = useState<{ id: string; isOwner: boolean } | null>(null);
  const [flattenProgress, setFlattenProgress] = useState<{ current: number; total: number } | null>(null);
  const flattenController = useRef<AbortController | null>(null);
  const canUndo = canUndoText || canUndoPage;
  const canRedo = canRedoText || canRedoPage;
  const selectedAnnotation = annotations.find((annotation) => annotation.id === selectedId) ?? null;

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("panel") === "templates") setWorkspacePanel("templates");
  }, []);

  const openSharedDocument = useCallback(async (file: File, sharedAnnotations: typeof annotations) => {
    const document = await loadPdf(file);
    if (openPdf) await openPdf.document.cleanup();
    setOpenPdf({ file, document, pageCount: document.numPages, openedAt: Date.now() });
    loadAnnotations(sharedAnnotations);
    setActivePage(1);
    setSelectedPages([]);
    setZoom(1);
    setSelectedId(null);
    setWorkspacePanel("annotate");
    setTool("select");
    setSearchOpen(false);
    setSearchMatches([]);
    clearPageHistory();
  }, [clearPageHistory, loadAnnotations, openPdf]);

  const applyRemoteAnnotations = useCallback((remoteAnnotations: typeof annotations) => {
    loadAnnotations(remoteAnnotations);
    setSelectedId(null);
  }, [loadAnnotations]);

  useEffect(() => {
    let active = true;
    void Promise.all([readRecoveryDraft(), listRecentRecoveryDrafts()]).then(([draft, recent]) => {
      if (!active) return;
      const validDraft = draft?.file instanceof File && Array.isArray(draft.annotations) ? draft : null;
      setLocalRecentDocuments(recent);
      if (validDraft) {
        setRecoveryCandidate(validDraft);
        const alreadyListed = recent.some((entry) => entry.file.name === validDraft.file.name && entry.file.size === validDraft.file.size && entry.file.lastModified === validDraft.file.lastModified);
        if (!alreadyListed) void saveRecoveryDraft(validDraft).then(() => listRecentRecoveryDrafts()).then((migrated) => { if (active) setLocalRecentDocuments(migrated); }).catch(() => undefined);
      }
      setRecoveryChecked(true);
    }).catch(() => { if (active) { setRecoveryMessage("Local recovery storage is unavailable in this browser."); setRecoveryChecked(true); } });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("egotech-pdf-theme");
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    } catch { /* Theme remains usable for this session when storage is unavailable. */ }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      try { window.localStorage.setItem("egotech-pdf-theme", next); } catch { /* Keep the in-memory choice. */ }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!recoveryChecked || recoveryCandidate || !recoveryEnabled || !openPdf) return;
    const timer = window.setTimeout(() => {
      void saveRecoveryDraft({ file: openPdf.file, annotations, activePage, savedAt: Date.now() })
        .then(() => { setRecoveryMessage("Changes are being saved on this device."); return listRecentRecoveryDrafts(); })
        .then((recent) => setLocalRecentDocuments(recent))
        .catch(() => setRecoveryMessage("Local recovery could not save this document. Download a project to keep a copy."));
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [activePage, annotations, openPdf, recoveryCandidate, recoveryChecked, recoveryEnabled]);

  const clearSavedData = useCallback(async () => {
    setRecoveryEnabled(false);
    setRecoveryBusy(true);
    try { await clearRecoveryDraft(); setLocalRecentDocuments([]); setRecoveryMessage("Saved recovery data cleared. New work will not be autosaved until you reload the workspace."); }
    catch { setRecoveryMessage("Saved recovery data could not be cleared."); setRecoveryEnabled(true); }
    finally { setRecoveryBusy(false); }
  }, []);

  const discardRecovery = useCallback(async () => {
    setRecoveryBusy(true);
    try { await clearActiveRecoveryDraft(); setRecoveryCandidate(null); setRecoveryMessage("Recovered draft dismissed. Your recent document tile is still available."); }
    catch { setRecoveryMessage("Saved recovery data could not be cleared."); }
    finally { setRecoveryBusy(false); }
  }, []);

  const restoreRecovery = useCallback(async () => {
    if (!recoveryCandidate) return;
    setRecoveryBusy(true); setError("");
    try {
      const document = await loadPdf(recoveryCandidate.file);
      setOpenPdf({ file: recoveryCandidate.file, document, pageCount: document.numPages, openedAt: Date.now() });
      loadAnnotations(recoveryCandidate.annotations);
      setActivePage(Math.min(Math.max(1, recoveryCandidate.activePage), document.numPages));
      setWorkspacePanel("annotate");
      setTool("replace");
      setRecoveryCandidate(null);
      setRecoveryMessage("Recovered your last local draft.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The recovered document could not be opened."); }
    finally { setRecoveryBusy(false); }
  }, [loadAnnotations, recoveryCandidate]);

  const acceptOcrWords = useCallback((words: OcrWord[]) => {
    if (!page || !openPdf) return;
    const viewport = page.getViewport({ scale: 1 });
    const created = words.slice(0, Math.max(0, MAX_ANNOTATIONS - annotations.length)).map((word) => {
      const [left, bottom] = viewport.convertToPdfPoint(word.bbox.x * viewport.width, (word.bbox.y + word.bbox.height) * viewport.height);
      const [right, top] = viewport.convertToPdfPoint((word.bbox.x + word.bbox.width) * viewport.width, word.bbox.y * viewport.height);
      return { id: crypto.randomUUID(), pageIndex: activePage - 1, x: left, y: bottom, width: Math.max(2, right - left), height: Math.max(4, top - bottom), text: word.text, fontFamily: "Helvetica" as const, fontSize: Math.max(5, top - bottom), color: "#191724", bold: false, italic: false, ocrSource: true };
    });
    for (const annotation of created) add(annotation);
    setOcrOpen(false);
    setExportMessage(`${created.length} reviewed OCR word${created.length === 1 ? "" : "s"} added as searchable text. Review visual alignment before exporting.`);
  }, [activePage, add, annotations.length, openPdf, page]);

  const openFile = useCallback(async (file: File, recentDraft?: RecentRecoveryDraft) => {
    if (isLoading || isPageProcessing || isExporting || isSavingProject) return;
    setError("");
    if (file.size > MAX_FILE_SIZE) {
      setError("This PDF is larger than 250 MB. Try a smaller file for this early preview release.");
      return;
    }
    if ((annotations.length > 0 || canUndoPage) && !window.confirm("Opening another file will replace this document and its unsaved page or text changes. Continue?")) return;
    setIsLoading(true);
    try {
      const project = isPdfProjectFile(file) ? await openPdfProjectFile(file) : null;
      const pdfFile = project?.pdfFile ?? file;
      const document = await loadPdf(pdfFile);
      if (project && project.metadata.annotations.some((annotation) => annotation.pageIndex >= document.numPages)) {
        await document.cleanup();
        throw new PdfOpenError("This project contains edits for pages that no longer exist in its PDF.");
      }
      if (openPdf) await openPdf.document.cleanup();
      setOpenPdf({ file: pdfFile, document, pageCount: document.numPages, openedAt: Date.now() });
      setCollaborationReadOnly(false);
      setActivePage(recentDraft ? Math.min(Math.max(1, recentDraft.activePage), document.numPages) : 1);
      setSelectedPages([]);
      setZoom(1);
      setSidebarOpen(false);
      setWorkspacePanel("annotate");
      setSelectedId(null);
      setTool("replace");
      setSearchOpen(false);
      setSearchMatches([]);
      setActiveSearchMatchId(null);
      reset();
      if (project) loadAnnotations(project.metadata.annotations);
      else if (recentDraft) loadAnnotations(recentDraft.annotations);
      clearPageHistory();
      setExportMessage("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong while opening this PDF.");
    } finally {
      setIsLoading(false);
    }
  }, [annotations.length, canUndoPage, clearPageHistory, isExporting, isLoading, isPageProcessing, isSavingProject, loadAnnotations, openPdf, reset]);

  useEffect(() => {
    let current = true;
    if (!openPdf) return;
    openPdf.document.getPage(activePage).then((nextPage) => {
      if (current) setLoadedPage({ documentId: openPdf.document, number: activePage, page: nextPage });
    }).catch(() => {
      if (current) setError(`Page ${activePage} could not be opened.`);
    });
    return () => { current = false; };
  }, [openPdf, activePage]);

  const restorePageSnapshot = useCallback(async (snapshot: { file: File; annotations: typeof annotations }, direction: "undo" | "redo") => {
    const document = await loadPdf(snapshot.file);
    if (openPdf) await openPdf.document.cleanup();
    setOpenPdf({ file: snapshot.file, document, pageCount: document.numPages, openedAt: Date.now() });
    loadAnnotations(snapshot.annotations);
    setActivePage((current) => Math.min(current, document.numPages));
    setSelectedId(null);
    setTool("select");
    setExportMessage(`Page changes ${direction === "undo" ? "undone" : "redone"}.`);
  }, [loadAnnotations, openPdf]);

  const handleUndo = useCallback(() => {
    if (canUndoText) { undo(); return; }
    if (!openPdf) return;
    const snapshot = undoPageHistory({ file: openPdf.file, annotations });
    if (snapshot) void restorePageSnapshot(snapshot, "undo").catch(() => setError("The previous page state could not be restored."));
  }, [annotations, canUndoText, openPdf, restorePageSnapshot, undo, undoPageHistory]);

  const handleRedo = useCallback(() => {
    if (canRedoText) { redo(); return; }
    if (!openPdf) return;
    const snapshot = redoPageHistory({ file: openPdf.file, annotations });
    if (snapshot) void restorePageSnapshot(snapshot, "redo").catch(() => setError("The next page state could not be restored."));
  }, [annotations, canRedoText, openPdf, redo, redoPageHistory, restorePageSnapshot]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "o") {
        event.preventDefault();
        inputRef.current?.click();
      }
      if (event.key === "Escape") {
        setSidebarOpen(false);
        setSearchOpen(false);
        setActiveSearchMatchId(null);
        setSelectedId(null);
        setTool("select");
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f") {
        event.preventDefault();
        setSearchOpen(true);
      }
      const target = event.target;
      const isEditingText = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (!isEditingText && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
      }
      if (!isEditingText && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        handleRedo();
      }
      if (!isEditingText && selectedId && (event.key === "Delete" || event.key === "Backspace")) {
        event.preventDefault();
        remove(selectedId);
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [handleRedo, handleUndo, remove, selectedId]);

  const clearWorkspaceDocument = useCallback(() => {
    void openPdf?.document.cleanup();
    setOpenPdf(null);
    setActivePage(1);
    setZoom(1);
    setSelectedId(null);
    setTool("select");
    reset();
    clearPageHistory();
    setError("");
    setCollaborationReadOnly(false);
  }, [clearPageHistory, openPdf, reset]);

  const closeDocument = useCallback(() => {
    if (isLoading || isPageProcessing || isExporting || isSavingProject) return;
    if ((annotations.length > 0 || canUndoPage) && !window.confirm("Close this PDF and clear its unsaved changes from the workspace?")) return;
    clearWorkspaceDocument();
  }, [annotations.length, canUndoPage, clearWorkspaceDocument, isExporting, isLoading, isPageProcessing, isSavingProject]);

  const deleteLocalDocument = useCallback(async () => {
    if (!openPdf || isLoading || isPageProcessing || isExporting || isSavingProject) return;
    if (!window.confirm(`Remove “${openPdf.file.name}” from this workspace and delete its saved recovery copy? The original file on your computer will not be deleted.`)) return;
    let cleanupWarning = false;
    try {
      await deleteRecentRecoveryDraft(openPdf.file);
      setLocalRecentDocuments(await listRecentRecoveryDrafts());
    } catch { cleanupWarning = true; }
    clearWorkspaceDocument();
    setRecoveryMessage(cleanupWarning
      ? "Document closed, but its saved local recovery copy could not be deleted. Use Clear saved copies on this device to try again."
      : "Document removed from this workspace and local recents.");
  }, [clearWorkspaceDocument, isExporting, isLoading, isPageProcessing, isSavingProject, openPdf]);

  const deleteCurrentDocument = useCallback(() => {
    if (cloudDocumentContext) {
      window.dispatchEvent(new CustomEvent("egotech:delete-cloud-document", { detail: cloudDocumentContext.id }));
      return;
    }
    void deleteLocalDocument();
  }, [cloudDocumentContext, deleteLocalDocument]);

  const removeDeletedCloudLocalCopy = useCallback(async () => {
    if (!openPdf) return;
    await deleteRecentRecoveryDraft(openPdf.file);
    setLocalRecentDocuments(await listRecentRecoveryDrafts());
  }, [openPdf]);

  const handleDrop = useCallback((file: File) => {
    setIsDragging(false);
    void openFile(file);
  }, [openFile]);

  const changePage = (nextPage: number) => {
    if (!openPdf) return;
    if (!Number.isFinite(nextPage)) return;
    const pageNumber = Math.min(openPdf.pageCount, Math.max(1, Math.trunc(nextPage)));
    setActivePage(pageNumber);
    setSelectedId(null);
    setTool("select");
  };

  const applyPageOperation = useCallback(async (operation: () => Promise<PageActionResult>, nextActivePage?: number) => {
    if (!openPdf || isPageProcessing || isLoading || isExporting || isSavingProject) return;
    setIsPageProcessing(true);
    setError("");
    try {
      const result = await operation();
      const document = await loadPdf(result.file);
      const nextAnnotations = remapAnnotationsForPageAction(annotations, result.pageMap);
      const historySaved = recordPageHistory({ file: openPdf.file, annotations });
      loadAnnotations(nextAnnotations);
      await openPdf.document.cleanup();
      setOpenPdf({ file: result.file, document, pageCount: document.numPages, openedAt: Date.now() });
      setActivePage(Math.min(nextActivePage ?? activePage, document.numPages));
      setSelectedId(null);
      setTool("select");
      setExportMessage(historySaved
        ? "Page changes are applied. Download the PDF or save a project to keep them."
        : "Page changes are applied. This large document exceeded the local undo memory limit; save a project to keep a copy.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The page change could not be applied.");
    } finally {
      setIsPageProcessing(false);
    }
  }, [activePage, annotations, isExporting, isLoading, isPageProcessing, isSavingProject, loadAnnotations, openPdf, recordPageHistory]);

  const reorderPages = (from: number, to: number) => {
    if (!openPdf || from < 1 || to < 1 || from > openPdf.pageCount || to > openPdf.pageCount) return;
    const order = Array.from({ length: openPdf.pageCount }, (_, index) => index);
    const [moved] = order.splice(from - 1, 1);
    order.splice(to - 1, 0, moved);
    const newActive = activePage === from ? to : activePage > Math.min(from, to) && activePage <= Math.max(from, to) ? activePage + (from < to ? -1 : 1) : activePage;
    void applyPageOperation(() => reorderPdfPages(openPdf.file, order), newActive);
  };

  const rotatePage = (pageNumber: number) => openPdf && void applyPageOperation(() => rotatePdfPage(openPdf.file, pageNumber - 1));
  const duplicatePage = (pageNumber: number) => openPdf && void applyPageOperation(() => duplicatePdfPage(openPdf.file, pageNumber - 1), pageNumber + 1);
  const deletePage = (pageNumber: number) => {
    if (!openPdf || !window.confirm(`Delete page ${pageNumber}? This can be undone.`)) return;
    const nextActive = activePage > pageNumber ? activePage - 1 : Math.min(activePage, openPdf.pageCount - 1);
    void applyPageOperation(() => deletePdfPage(openPdf.file, pageNumber - 1), nextActive);
  };
  const insertBlankPage = (position: number) => openPdf && void applyPageOperation(() => insertBlankPdfPage(openPdf.file, position), position + 1);
  const rotatePages = (pages: number[]) => openPdf && void applyPageOperation(() => rotatePdfPages(openPdf.file, pages.map((number) => number - 1)));
  const duplicatePages = (pages: number[]) => openPdf && void applyPageOperation(() => duplicatePdfPages(openPdf.file, pages.map((number) => number - 1)), Math.min(openPdf.pageCount, Math.max(...pages) + 1));
  const deletePages = (pages: number[]) => {
    if (!openPdf || pages.length === 0 || pages.length >= openPdf.pageCount || !window.confirm(`Delete ${pages.length} selected page${pages.length === 1 ? "" : "s"}? This can be undone.`)) return;
    const removed = new Set(pages);
    const beforeActive = pages.filter((number) => number < activePage).length;
    const nextActive = removed.has(activePage) ? Math.max(1, activePage - beforeActive) : activePage - beforeActive;
    void applyPageOperation(() => deletePdfPages(openPdf.file, pages.map((number) => number - 1)), nextActive);
    setSelectedPages([]);
  };
  const extractPages = async (pages: number[]) => {
    if (!openPdf || isPageProcessing || isExporting || isLoading || isSavingProject) return;
    try {
      const editedBytes = annotations.length ? await exportAnnotatedPdf(openPdf.file, annotations) : null;
      const source = editedBytes ? new File([new Uint8Array(editedBytes).buffer as ArrayBuffer], openPdf.file.name, { type: "application/pdf" }) : openPdf.file;
      const extracted = await extractPdfPages(source, pages.map((number) => number - 1));
      downloadPdf(new Uint8Array(await extracted.arrayBuffer()), extracted.name);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The selected pages could not be extracted."); }
  };
  const extractPage = async (pageNumber: number) => {
    if (!openPdf || isPageProcessing || isExporting || isLoading || isSavingProject) return;
    try {
      const editedBytes = annotations.length > 0 ? await exportAnnotatedPdf(openPdf.file, annotations) : null;
      const source = editedBytes
        ? new File([new Uint8Array(editedBytes).buffer as ArrayBuffer], openPdf.file.name, { type: "application/pdf" })
        : openPdf.file;
      const extracted = await extractPdfPage(source, pageNumber - 1);
      downloadPdf(new Uint8Array(await extracted.arrayBuffer()), extracted.name);
    } catch { setError("The selected page could not be extracted with its current edits."); }
  };

  const handleSearch = useCallback((query: string) => {
    const nextMatches = search(query);
    setSearchMatches(nextMatches);
    setActiveSearchMatchId((current) => nextMatches.some((match) => match.id === current) ? current : nextMatches[0]?.id ?? null);
  }, [search]);

  const navigateToSearchMatch = useCallback((match: PdfSearchMatch) => {
    setActiveSearchMatchId(match.id);
    setActivePage(match.pageNumber);
  }, []);

  const toggleSearch = () => setSearchOpen((open) => !open);

  const createText = (x: number, y: number, forceText = false) => {
    if (annotations.length >= MAX_ANNOTATIONS) {
      setError(`This preview supports up to ${MAX_ANNOTATIONS} added objects per document.`);
      return;
    }
    const id = crypto.randomUUID();
    const kind = !forceText && (tool === "link" || tool === "note" || tool === "stamp") ? tool : "text";
    let linkUrl: string | undefined;
    if (kind === "link") {
      const inputUrl = window.prompt("Enter the web address for this link:", "https://")?.trim();
      if (!inputUrl) return;
      try { linkUrl = normalizeSafePdfLink(inputUrl); } catch (reason) { setError(reason instanceof Error ? reason.message : "Enter a valid web address."); return; }
    }
    const objectText = kind === "note" ? "Add your note…" : kind === "stamp" ? (window.prompt("Choose a stamp label:", "APPROVED") ?? "APPROVED").trim().slice(0, 32) : kind === "link" ? "Link" : DEFAULT_TEXT_ANNOTATION.text;
    if (kind === "stamp" && !objectText) return;
    const textWidth = Math.min(360, Math.max(90, (page?.view[2] ?? 595) - x - 20));
    add({ id, pageIndex: activePage - 1, x, y, ...DEFAULT_TEXT_ANNOTATION, text: objectText, kind, width: kind === "link" ? 150 : kind === "note" ? 180 : kind === "stamp" ? 130 : textWidth, height: kind === "link" ? 32 : kind === "note" ? 100 : 56, fillColor: kind === "note" ? "#fef3c7" : kind === "stamp" ? "#16a34a" : "#8b5cf6", opacity: kind === "note" || kind === "stamp" ? .95 : .2, linkUrl });
    setSelectedId(id);
    setTool(kind === "text" ? "select" : kind);
  };

  const createInk = (points: { x: number; y: number }[]) => {
    if (!openPdf || points.length < 2 || annotations.length >= MAX_ANNOTATIONS) return;
    const [first] = points;
    const id = crypto.randomUUID();
    add({ id, pageIndex: activePage - 1, x: first.x, y: first.y, ...DEFAULT_TEXT_ANNOTATION, text: "", kind: "ink", points, height: 2.5, color: "#1d4ed8" });
    setSelectedId(id);
  };

  const createShape = (kind: PdfShapeTool, bounds: { x: number; y: number; width: number; height: number }) => {
    if (!openPdf || annotations.length >= MAX_ANNOTATIONS) return;
    const id = crypto.randomUUID();
    const isHighlight = kind === "highlight";
    add({ id, pageIndex: activePage - 1, ...bounds, ...DEFAULT_TEXT_ANNOTATION, text: "", kind, fillColor: isHighlight ? "#fde047" : "#8b5cf6", opacity: isHighlight ? .35 : .2 });
    setSelectedId(id);
  };

  const addImage = async (file: File) => {
    if (annotations.length >= MAX_ANNOTATIONS) {
      setError(`This preview supports up to ${MAX_ANNOTATIONS} added objects per document.`);
      return;
    }
    if (!openPdf || !file.type.match(/^image\/(png|jpeg)$/) || file.size > 10 * 1024 * 1024) {
      setError("Choose a PNG or JPEG image smaller than 10 MB.");
      return;
    }
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      if (bitmap.width * bitmap.height > 24_000_000) {
        setError("This image’s pixel dimensions are too large. Resize it and try again.");
        return;
      }
      const scale = Math.min(1, 240 / bitmap.width, 180 / bitmap.height);
      const imageDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Image could not be read"));
        reader.onerror = () => reject(new Error("Image could not be read"));
        reader.readAsDataURL(file);
      });
      const id = crypto.randomUUID();
      const pageHeight = page?.view[3] ?? 792;
      add({ id, pageIndex: activePage - 1, x: 36, y: Math.max(36, pageHeight - bitmap.height * scale - 36), ...DEFAULT_TEXT_ANNOTATION, text: "", kind: "image", width: bitmap.width * scale, height: bitmap.height * scale, imageDataUrl });
      setSelectedId(id);
      setError("");
    } catch {
      setError("This image could not be added to the PDF.");
    } finally {
      bitmap?.close();
    }
  };

  const selectExistingText = useCallback((block: PdfTextBlock, coverColor?: string) => {
    if (tool === "highlight") {
      const existingHighlight = annotations.find((annotation) => annotation.kind === "highlight" && annotation.sourceBlockId === block.id);
      if (existingHighlight) {
        setSelectedId(existingHighlight.id);
        setTool("select");
        return;
      }
      if (annotations.length >= MAX_ANNOTATIONS) {
        setError(`This preview supports up to ${MAX_ANNOTATIONS} added objects per document.`);
        return;
      }
      const id = crypto.randomUUID();
      add({ id, pageIndex: block.pageIndex, x: block.x, y: block.y - block.height * .18, ...DEFAULT_TEXT_ANNOTATION, text: "", kind: "highlight", sourceBlockId: block.id, width: block.width, height: block.height * 1.18, fillColor: "#fde047", opacity: .36 });
      setSelectedId(id);
      setTool("select");
      setError("");
      return;
    }
    const existing = annotations.find((annotation) => annotation.sourceBlockId === block.id);
    if (existing) {
      setSelectedId(existing.id);
      setTool("replace");
      return;
    }
    if (annotations.length >= MAX_ANNOTATIONS) {
      setError(`This preview supports up to ${MAX_ANNOTATIONS} added objects per document.`);
      return;
    }
    const id = crypto.randomUUID();
    add({
      id,
      pageIndex: block.pageIndex,
      x: block.x,
      y: block.y,
      text: block.text,
      fontFamily: block.fontFamily,
      fontSize: block.fontSize,
      color: "#191724",
      bold: block.bold,
      italic: block.italic,
      sourceText: block.text,
      sourceBlockId: block.id,
      sourceFontName: block.sourceFontName,
      sourceFontFamily: block.sourceFontFamily,
      width: block.width,
      height: block.height,
      coverBoxes: [createReplacementCover(block, coverColor)],
    });
    setSelectedId(id);
    setTool("replace");
    setError("");
  }, [add, annotations, tool]);

  const deleteSelected = () => {
    if (!selectedId) return;
    remove(selectedId);
    setSelectedId(null);
  };

  const moveAnnotation = (id: string, x: number, y: number) => {
    const current = annotations.find((annotation) => annotation.id === id);
    if (current?.kind === "ink" && current.points) {
      const dx = x - current.x;
      const dy = y - current.y;
      update(id, { x, y, points: current.points.map((point) => ({ x: point.x + dx, y: point.y + dy })) });
    } else update(id, { x, y });
  };

  const exportPdf = async () => {
    if (!openPdf || isExporting || isPageProcessing || isLoading || isSavingProject) return;
    setIsExporting(true);
    setError("");
    try {
      const bytes = await exportAnnotatedPdf(openPdf.file, annotations);
      downloadPdf(bytes, annotations.length ? makeEditedFilename(openPdf.file.name) : openPdf.file.name);
      setExportOpen(false);
      setExportMessage(annotations.some((annotation) => annotation.sourceText)
        ? "Export ready. Covered source text remains recoverable; this is not secure redaction."
        : "Your edited PDF is ready in your downloads.");
      window.setTimeout(() => setExportMessage(""), 5000);
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : "Unknown export error";
      setError(/WinAnsi|encode|glyph|character/i.test(detail)
        ? "This font can’t export one or more characters in your text yet. Try basic Latin characters."
        : "This PDF could not be exported with the current text edit. The original file is still unchanged.");
    } finally {
      setIsExporting(false);
    }
  };

  const exportFlattened = async () => {
    if (!openPdf || isExporting || isPageProcessing || isLoading || isSavingProject) return;
    setIsExporting(true); setFlattenProgress({ current: 0, total: openPdf.pageCount }); setError("");
    const controller = new AbortController(); flattenController.current = controller;
    try {
      const bytes = await flattenAnnotatedPdf(openPdf.file, annotations, (current, total) => setFlattenProgress({ current, total }), controller.signal);
      downloadPdf(bytes, makeEditedFilename(openPdf.file.name).replace(/\.pdf$/i, "-flattened.pdf"));
      setExportMessage("Flattened PDF downloaded. Page content is now image-only; searchable text and interactive features were removed.");
      setExportOpen(false);
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") { setExportMessage("Flattening was cancelled. Your document has not been changed."); return; }
      setError(reason instanceof Error ? reason.message : "The flattened export could not be created. Your original document remains unchanged.");
    } finally { flattenController.current = null; setIsExporting(false); setFlattenProgress(null); }
  };

  const saveProject = async () => {
    if (!openPdf || isSavingProject || isPageProcessing || isLoading || isExporting) return;
    setIsSavingProject(true);
    setError("");
    try {
      const projectFile = await createPdfProjectFile(openPdf.file, annotations);
      downloadPdf(new Uint8Array(await projectFile.arrayBuffer()), projectFile.name);
      setExportMessage("Editable project saved. Keep the .egopdf file to continue later.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The editable project could not be saved. The open PDF and its changes are still here.");
    } finally {
      setIsSavingProject(false);
    }
  };

  const createBlankDocument = async (pageSize: "A4" | "Letter") => {
    if (isLoading) return;
    try {
      const blank = await createBlankPdfFile(pageSize);
      await openFile(blank);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "A blank document could not be created.");
    }
  };

  const handleDragEnter = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current += 1;
    if (event.dataTransfer.types.includes("Files")) setIsDragging(true);
  };
  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current -= 1;
    if (dragDepth.current <= 0) {
      dragDepth.current = 0;
      setIsDragging(false);
    }
  };
  const handleDropOnApp = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    const file = event.dataTransfer.files.item(0);
    if (file) handleDrop(file);
    else setIsDragging(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-backdrop" aria-hidden="true" />
      <div className={`app-frame relative z-[1] flex min-h-dvh w-full ${focusCanvas && openPdf ? "app-frame-canvas" : ""} ${sidebarCollapsed ? "app-frame-sidebar-collapsed" : ""}`} data-theme={theme} onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={(event) => event.preventDefault()} onDrop={handleDropOnApp}>
        <input ref={inputRef} type="file" accept="application/pdf,.pdf,.egopdf,application/vnd.egotech.pdf-project" className="sr-only" aria-label="Choose a PDF or EgoTECH project from your device" onChange={(event) => { const file = event.currentTarget.files?.item(0); if (file) void openFile(file); event.currentTarget.value = ""; }} />
        <input ref={imageInputRef} type="file" accept="image/png,image/jpeg" className="sr-only" aria-label="Choose an image to add to the PDF" onChange={(event) => { const file = event.currentTarget.files?.item(0); if (file) void addImage(file); event.currentTarget.value = ""; }} />
        <AnimatePresence>
          {sidebarOpen && <motion.button aria-label="Close navigation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} className="mobile-scrim fixed inset-0 z-30 bg-black/55 backdrop-blur-sm md:hidden" />}
        </AnimatePresence>
        <aside className={`app-sidebar glass-panel ${sidebarOpen ? "app-sidebar-open" : ""}`}><WorkspaceSidebar openFile={() => inputRef.current?.click()} onAddText={() => { setWorkspacePanel("annotate"); setTool("text"); setSelectedId(null); setSidebarOpen(false); }} onOpenEditor={() => { setWorkspacePanel("editor"); setSidebarOpen(false); }} onOpenOrganizer={() => { setWorkspacePanel("organize"); setSidebarOpen(false); }} onOpenAnnotate={() => { setWorkspacePanel("annotate"); setTool("select"); setSidebarOpen(false); }} onOpenTemplates={() => { setWorkspacePanel("templates"); setSidebarOpen(false); }} activePanel={workspacePanel} hasDocument={Boolean(openPdf)} onHelp={() => { setHelpOpen(true); setSidebarOpen(false); }} onClearLocalData={() => { if (window.confirm("Clear all saved local recovery copies and recent document tiles from this device? Open PDF files will remain on your computer.")) void clearSavedData(); }} isSignedIn={isSignedIn} /></aside>
        <main className="app-main min-w-0 flex-1">
          {helpOpen && <HelpFeedbackDialog onClose={() => setHelpOpen(false)} />}
          <WorkspaceTopbar fileName={openPdf?.file.name ?? null} onOpen={() => inputRef.current?.click()} onRecent={() => setRecentOpen(true)} onExport={() => setExportOpen(true)} onSaveProject={saveProject} hasEdits={annotations.length > 0} isExporting={isExporting} isSavingProject={isSavingProject} onToggleSidebar={() => setSidebarOpen(true)} sidebarCollapsed={sidebarCollapsed} onToggleSidebarCollapsed={() => { if (focusCanvas && openPdf) { setFocusCanvas(false); setSidebarCollapsed(false); } else setSidebarCollapsed((collapsed) => !collapsed); }} focusCanvas={focusCanvas && Boolean(openPdf)} onToggleFocus={() => setFocusCanvas((value) => !value)} onOcr={() => { if (!page) setError("Wait for the selected page to finish loading before starting OCR."); else setOcrOpen(true); }} onDeleteDocument={deleteCurrentDocument} deleteLabel={cloudDocumentContext ? cloudDocumentContext.isOwner ? "Delete shared cloud document" : "Close shared document" : "Delete document from workspace"} theme={theme} onToggleTheme={toggleTheme} collaboration={<CollaborationHub file={openPdf?.file ?? null} annotations={annotations} pageNumber={activePage} onOpenDocument={openSharedDocument} onRemoteAnnotations={applyRemoteAnnotations} onReadOnlyChange={setCollaborationReadOnly} onDocumentsChange={setCloudRecentDocuments} onSignedInChange={setIsSignedIn} onCloudDocumentChange={setCloudDocumentContext} onCloseWorkspace={clearWorkspaceDocument} onDeleteCloudLocalCopy={removeDeletedCloudLocalCopy} />} />
          {recentOpen && <RecentDocumentsDialog local={localRecentDocuments} cloud={cloudRecentDocuments} busy={isLoading || isExporting || isSavingProject || isPageProcessing} onClose={() => setRecentOpen(false)} onOpenLocal={(draft) => void openFile(draft.file, draft)} onOpenCloud={(id) => { if ((annotations.length > 0 || canUndoPage) && !window.confirm("Opening a cloud document will replace this document and its current edits. Continue?")) return; window.dispatchEvent(new CustomEvent("egotech:open-cloud-document", { detail: id })); }} onNew={() => inputRef.current?.click()} />}
          {exportOpen && <ExportDialog busy={isExporting || isSavingProject} progress={flattenProgress} onClose={() => setExportOpen(false)} onCancel={() => flattenController.current?.abort()} onPreserve={() => void exportPdf()} onFlatten={() => void exportFlattened()} onProject={() => { setExportOpen(false); void saveProject(); }} />}
          {ocrOpen && page && <PageOcrDialog page={page} pageNumber={activePage} remaining={MAX_ANNOTATIONS - annotations.length} onClose={() => setOcrOpen(false)} onAccept={acceptOcrWords} />}
          {recoveryCandidate && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/65 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="recovery-title" className="glass-panel w-full max-w-md rounded-2xl border border-white/10 bg-[#14151f] p-5 shadow-2xl"><h2 id="recovery-title" className="text-base font-semibold text-white">Recover your last document?</h2><p className="mt-2 text-sm leading-6 text-slate-400"><strong className="text-slate-200">{recoveryCandidate.file.name}</strong> · {recoveryCandidate.annotations.length} edits · saved {new Date(recoveryCandidate.savedAt).toLocaleString()}</p><p className="mt-2 text-xs leading-5 text-slate-500">This recovery copy is stored in this browser on this device.</p><div className="mt-5 flex justify-end gap-2"><button disabled={recoveryBusy} onClick={() => void discardRecovery()} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Discard</button><button disabled={recoveryBusy} onClick={() => void restoreRecovery()} className="rounded-lg bg-violet-500 px-3 py-2 text-xs font-medium text-white">{recoveryBusy ? "Working…" : "Restore document"}</button></div></section></div>}
          <div className={`workspace-content ${workspacePanel === "templates" ? "workspace-content-templates" : ""}`}>
            <AnimatePresence mode="wait" initial={false}>
              {workspacePanel === "templates" ? (
                <motion.div key="templates" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .2 }} className="design-studio-embedded">
                  <DesignStudio onClose={() => setWorkspacePanel("editor")} onUseTemplate={(file) => { setWorkspacePanel("editor"); void openFile(file); }} />
                </motion.div>
              ) : openPdf ? (
                <motion.section key="document" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .24, ease: "easeOut" }} className="document-workspace" aria-label="PDF preview workspace">
                  <div className="document-meta-row">
                    <div className="flex min-w-0 items-center gap-2"><span className="file-icon-tile"><FileText size={15} /></span><div className="min-w-0"><p className="truncate text-[12px] font-medium text-slate-200">{openPdf.file.name}</p><p className="mt-0.5 text-[10px] text-slate-500">{formatFileSize(openPdf.file.size)} <span className="px-1 text-slate-700">·</span> {openPdf.pageCount} {openPdf.pageCount === 1 ? "page" : "pages"}</p></div>{annotations.length > 0 && <span className="unsaved-chip">{annotations.length} text edit{annotations.length === 1 ? "" : "s"}</span>}</div>
                    <button onClick={closeDocument} className="focus-ring close-document-button"><X size={14} /><span className="hidden sm:inline">Close document</span></button>
                  </div>
                  {error && <div role="alert" className="error-banner"><span className="error-dot">!</span><p>{error}</p><button onClick={() => setError("")} aria-label="Dismiss error"><X size={14} /></button></div>}
                  {exportMessage && <div role="status" className="export-success"><span><ShieldCheck size={14} /></span>{exportMessage}</div>}
                  {collaborationReadOnly && <div role="status" className="collab-readonly-banner">You have view or comment access. PDF edits are disabled; you can still leave comments in Share.</div>}
                  {recoveryMessage && <p role="status" className="px-1 text-[10px] text-slate-500">{recoveryMessage}</p>}
                  {isLoading && <div className="loading-toast" role="status"><span className="loading-ring" />Opening another PDF locally…</div>}
                  {isPageProcessing && <div className="loading-toast" role="status"><span className="loading-ring" />Updating pages locally…</div>}
                  {workspacePanel === "organize" ? <PageOrganizer
                    document={openPdf.document}
                    pageCount={openPdf.pageCount}
                    activePage={activePage}
                    selectedPages={selectedPages}
                    isProcessing={isPageProcessing || collaborationReadOnly}
                    canUndo={canUndo && !collaborationReadOnly}
                    canRedo={canRedo && !collaborationReadOnly}
                    onUndo={collaborationReadOnly ? () => undefined : handleUndo}
                    onRedo={collaborationReadOnly ? () => undefined : handleRedo}
                    onSelectPage={changePage}
                    onSelectionChange={setSelectedPages}
                    onReorder={collaborationReadOnly ? () => undefined : reorderPages}
                    onRotate={collaborationReadOnly ? () => undefined : rotatePages}
                    onDuplicate={collaborationReadOnly ? () => undefined : duplicatePages}
                    onDelete={collaborationReadOnly ? () => undefined : deletePages}
                    onExtract={collaborationReadOnly ? () => undefined : extractPages}
                    onInsertBlank={collaborationReadOnly ? () => undefined : insertBlankPage}
                  /> : <PdfViewer
                    document={openPdf.document}
                    page={page}
                    pageCount={openPdf.pageCount}
                    activePage={activePage}
                    zoom={zoom}
                    tool={tool}
                    annotations={annotations}
                    selectedAnnotation={selectedAnnotation}
                    canUndo={canUndo && !collaborationReadOnly}
                    canRedo={canRedo && !collaborationReadOnly}
                    onPageChange={changePage}
                    onZoomChange={setZoom}
                    onToolChange={setTool}
                    onUndo={collaborationReadOnly ? () => undefined : handleUndo}
                    onRedo={collaborationReadOnly ? () => undefined : handleRedo}
                    onCreateText={collaborationReadOnly ? () => undefined : createText}
                    onDoubleClickText={collaborationReadOnly ? () => undefined : (x, y) => createText(x, y, true)}
                    onCreateInk={collaborationReadOnly ? () => undefined : createInk}
                    onCreateShape={collaborationReadOnly ? () => undefined : createShape}
                    onSelectAnnotation={setSelectedId}
                    onMoveAnnotation={collaborationReadOnly ? () => undefined : moveAnnotation}
                    onAnnotationChange={collaborationReadOnly ? () => undefined : update}
                    onAnnotationDelete={collaborationReadOnly ? () => undefined : deleteSelected}
                    onEditStart={collaborationReadOnly ? () => undefined : begin}
                    onEditEnd={collaborationReadOnly ? () => undefined : end}
                    onCloseProperties={() => setSelectedId(null)}
                    searchOpen={searchOpen}
                    searchMatches={searchOpen ? searchMatches : []}
                    activeSearchMatchId={activeSearchMatchId}
                    searchProgress={searchProgress}
                    isSearchIndexing={isSearchIndexing}
                    isSearchIndexed={isSearchIndexed}
                    searchError={searchError}
                    onSearch={handleSearch}
                    onSearchIndex={indexDocument}
                    onSearchNavigate={navigateToSearchMatch}
                    onToggleSearch={toggleSearch}
                    onSelectExistingText={collaborationReadOnly ? () => undefined : selectExistingText}
                    onReorderPages={collaborationReadOnly ? () => undefined : reorderPages}
                    onRotatePage={collaborationReadOnly ? () => undefined : rotatePage}
                    onDuplicatePage={collaborationReadOnly ? () => undefined : duplicatePage}
                    onDeletePage={collaborationReadOnly ? () => undefined : deletePage}
                    onExtractPage={collaborationReadOnly ? () => undefined : extractPage}
                    onInsertBlankPage={collaborationReadOnly ? () => undefined : insertBlankPage}
                    isPageProcessing={isPageProcessing}
                    onChooseImage={() => { if (!collaborationReadOnly) imageInputRef.current?.click(); }}
                    annotationMode={workspacePanel === "annotate" && !collaborationReadOnly}
                    pageStripVisible={pageStripVisible}
                    onTogglePageStrip={() => setPageStripVisible((visible) => !visible)}
                  />}
                </motion.section>
              ) : <WelcomeView error={error} isDragging={isDragging} isLoading={isLoading} onBrowse={() => inputRef.current?.click()} onDrop={handleDrop} onDismissError={() => setError("")} onCreateBlank={(pageSize) => void createBlankDocument(pageSize)} onOpenTemplates={() => setWorkspacePanel("templates")} localRecent={localRecentDocuments} cloudRecent={cloudRecentDocuments} onOpenLocalRecent={(draft) => void openFile(draft.file, draft)} onOpenCloudRecent={(documentId) => window.dispatchEvent(new CustomEvent("egotech:open-cloud-document", { detail: documentId }))} />}
            </AnimatePresence>
          </div>
          {isDragging && <div className="drop-overlay" aria-live="polite"><div className="drop-overlay-card"><FilePlus2 size={24} /><span>Drop your PDF to open it</span></div></div>}
        </main>
      </div>
    </MotionConfig>
  );
}
