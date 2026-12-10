
import Link from "next/link";
import { motion } from "motion/react";

import {
  ArrowRight,
  CircleHelp,
  FilePlus2,
  Files,
  FolderOpen,
  House,
  LayoutGrid,
  LockKeyhole,
  Plus,
  ScanText,
  PenLine,
  Trash2,
  TextCursorInput,
  LayoutTemplate,
} from "lucide-react";

import { Brand } from "./brand";

export type WorkspacePanel = "editor" | "organize" | "annotate" | "templates";

type WorkspaceSidebarProps = {
  openFile: () => void;
  onAddText: () => void;
  onOpenEditor: () => void;
  onOpenOrganizer: () => void;
  onOpenAnnotate: () => void;
  onOpenTemplates: () => void;
  activePanel: WorkspacePanel;
  hasDocument: boolean;
  onHelp: () => void;
  onClearLocalData: () => void;
  isSignedIn: boolean;
};

export function WorkspaceSidebar({
  openFile,
  onAddText,
  onOpenEditor,
  onOpenOrganizer,
  onOpenAnnotate,
  onOpenTemplates,
  activePanel,
  hasDocument,
  onHelp,
  onClearLocalData,
  isSignedIn,
}: WorkspaceSidebarProps) {
  return (
    <>
      {/* Brand */}
      <div className="sidebar-brand">
        <Brand />
      </div>

      {/* New Workspace */}
      <button
        onClick={openFile}
        className="focus-ring sidebar-new-button"
      >
        <FilePlus2 size={15} />
        <span>New workspace</span>

        <span className="sidebar-plus">
          <Plus size={13} />
        </span>
      </button>

      {/* Workspace Navigation */}
      <div className="sidebar-section">
        <span className="eyebrow px-3">
          Workspace
        </span>

        <nav
          className="mt-2 grid gap-1"
          aria-label="Workspace navigation"
        >
          <Link href="/" className="sidebar-link focus-ring" title="Return to the EgoTECH Studio home page">
            <House size={16} />
            <span>Home</span>
            <ArrowRight size={14} className="ml-auto text-slate-600" />
          </Link>
          {/* Editor */}
          <button
            onClick={onOpenEditor}
            className={`sidebar-link ${activePanel === "editor" ? "sidebar-link-active" : ""}`}
          >
            <LayoutGrid size={16} />
            <span>Editor</span>
            {activePanel === "editor" && <span className="nav-pip" />}
          </button>

          {/* Open File */}
          <button
            onClick={openFile}
            className="sidebar-link"
          >
            <FolderOpen size={16} />
            <span>Open a file</span>
            <span className="sidebar-shortcut">
              Ctrl/⌘ O
            </span>
          </button>

          {/* Organize Pages */}
          <button
            onClick={onOpenOrganizer}
            disabled={!hasDocument}
            className={`sidebar-link ${activePanel === "organize" ? "sidebar-link-active" : ""}`}
            title={hasDocument ? "Open page organizer" : "Open a PDF first"}
          >
            <Files size={16} />
            <span>Organize pages</span>
            {activePanel === "organize" && <span className="nav-pip" />}
          </button>

          {/* OCR Studio Navigation */}
          <Link
            href="/ocr-demo"
            prefetch={false}
            target={hasDocument ? "_blank" : undefined}
            rel={
              hasDocument
                ? "noopener noreferrer"
                : undefined
            }
            className="sidebar-link focus-ring"
            title={
              hasDocument
                ? "Open OCR Studio in a new tab"
                : "Open standalone OCR Studio"
            }
          >
            <ScanText size={16} />
            <span>OCR Studio</span>
            <ArrowRight
              size={14}
              className="ml-auto text-slate-600"
            />

            {hasDocument && (
              <span className="sr-only">
                (opens in a new tab)
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={onOpenTemplates}
            className={`sidebar-link focus-ring ${activePanel === "templates" ? "sidebar-link-active" : ""}`}
            title="Browse templates and open one in your PDF workspace"
          >
            <LayoutTemplate size={16} />
            <span>Design Studio</span>
            {activePanel === "templates" ? <span className="nav-pip" /> : <ArrowRight size={14} className="ml-auto text-slate-600" />}
          </button>
        </nav>
      </div>

      {/* Upcoming Tools */}
      <div className="sidebar-section mt-7">
        <span className="eyebrow px-3">
          Annotate
        </span>

        <nav
          className="mt-2 grid gap-1"
          aria-label="Upcoming tools"
        >

          {/* Add Text */}
          <button
            onClick={onAddText}
            disabled={!hasDocument}
            className="sidebar-link"
            title={
              hasDocument
                ? "Click a page to add text"
                : "Open a PDF first"
            }
          >
            <TextCursorInput size={16} />
            <span>Add text</span>
          </button>

          {/* Annotation Tools */}
          <button
            onClick={onOpenAnnotate}
            disabled={!hasDocument}
            className={`sidebar-link ${activePanel === "annotate" ? "sidebar-link-active" : ""}`}
            title={hasDocument ? "Open annotation tools" : "Open a PDF first"}
          >
            <PenLine size={16} />
            <span>Annotation tools</span>
            {activePanel === "annotate" && <span className="nav-pip" />}
          </button>
        </nav>
      </div>

      {/* Sidebar Bottom */}
      <div className="sidebar-bottom">

        {/* Privacy Card */}
        <div className="local-card">

          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-200">

            <span className="local-shield">
              <LockKeyhole size={13} />
            </span>

            {isSignedIn ? "Private cloud workspace" : "Private by design"}
          </div>

          <p className="mt-2 text-[10px] leading-[1.55] text-slate-500">
            {isSignedIn
              ? "Cloud PDFs are private to you and the people you invite. Files from your computer upload only when you choose Save to cloud."
              : "Your PDF stays in this browser session. It isn’t uploaded."}
          </p>

          <div className="mt-3 flex items-center gap-1.5 text-[9px] text-emerald-200/70">

            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />

            {isSignedIn ? "Account sync available" : "Local processing"}
          </div>

          <motion.button type="button" whileHover={{ y: -1, scale: 1.01 }} whileTap={{ scale: .97 }} onClick={onClearLocalData} className="focus-ring sidebar-clear-button mt-3">
            <Trash2 size={12}/> <span>Clear saved copies</span>
          </motion.button>

        </div>

        {/* Help and Feedback */}
        <motion.button type="button" whileHover={{ x: 2 }} whileTap={{ scale: .98 }} onClick={onHelp} className="sidebar-link sidebar-help-button mt-3">

          <CircleHelp size={16} />

          <span>Help & feedback</span>

          <ArrowRight
            size={14}
            className="ml-auto text-slate-600"
          />

        </motion.button>

        {/* Workspace Profile */}
        <div className="sidebar-profile">

          <div className="profile-orb">
            E
          </div>

          <div className="min-w-0 flex-1">

            <p className="truncate text-[11px] font-medium text-slate-200">
              {isSignedIn ? "Signed-in workspace" : "EgoTECH Studio"}
            </p>

            <p className="mt-0.5 text-[9px] text-slate-500">
              {isSignedIn ? "Private cloud account" : "Free workspace"}
            </p>

          </div>

          <span className="text-slate-500">
            •••
          </span>

        </div>

      </div>
    </>
  );
}
