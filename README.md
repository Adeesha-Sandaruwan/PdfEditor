# EgoTECH PDF Studio

A browser-first PDF workspace built with Next.js, TypeScript, PDF.js, pdf-lib, and Motion. PDF files are opened and edited locally in the browser.

## Run locally

Requirements: Node.js 20.9 or newer and npm.

```powershell
npm install
npm run dev
```

Open http://localhost:3000 for the EgoTECH landing page, then choose **Open your workspace**. The editor is also available directly at http://localhost:3000/workspace. Use **Open PDF** or drag a PDF onto the workspace to begin. Local files are processed in your browser and are not uploaded unless you explicitly save them to your cloud workspace.

## Current scope

- Open a PDF from your device (up to 250 MB)
- Render and navigate every page with lazily loaded thumbnails
- Organize pages in a dedicated grid: multi-select, range select, drag reorder, keyboard move, rotate, duplicate, delete, extract, and insert blank pages
- Undo and redo page operations, with confirmation before page deletion
- Zoom the current page
- Search existing PDF text with Ctrl/⌘+F, page snippets, result navigation, and on-page highlights (up to 500 matches)
- Add searchable text overlays to any page
- Annotate with searchable text, drag-sized rectangles/ellipses/lines/arrows/highlights, freehand pen strokes, editable notes, review stamps, images, and safe clickable web links
- Select a simple existing text run to view its detected PDF font metadata and exact point size, then visually replace it with editable text; cover color is sampled from the rendered page and can be adjusted
- Select, move, edit, resize, recolor, and delete added text; choose from 13 common font families with bold/italic styles
- Undo and redo text edits
- Save and reopen a portable `.egopdf` project containing the current PDF and editable annotations
- Export a new PDF while preserving the source page content
- Download the original file when no edits are present
- Responsive desktop and mobile workspace
- Searchable, tile-based template gallery with live preview and customization
- Recent-document picker available from the workspace header for local and cloud documents
- EgoTECH landing page with interactive feature and template carousels and scroll-reveal sections

Page organization and annotations are local edit overlays and page-tree operations. Batch deletion keeps one page minimum; selected-page extraction includes the visible annotation export. Freehand paths are capped at 4,000 points per stroke. These features remain subject to the PDF compatibility limits below.

Search and replacement selection work on text already present in the PDF. Image-only scans, rotated pages, vertical text, and text converted to vector shapes are not selectable; OCR is not implemented yet. Existing-text replacement draws a cover and new text over the page; the original text object remains underneath and can be recovered, so this is not secure redaction. The selected source font and size are detected and shown, but the export may substitute a supported standard font; exact font reuse and metric matching are not guaranteed. Added text uses standard PDF fonts with a bundled Noto Sans fallback for many Unicode characters; coverage and script shaping are not universal. Page operations create a new in-memory PDF after each change; undo history is bounded and may use substantial memory for large PDFs. Some scripts, encrypted PDFs, and complex PDF features may not round-trip through the current export library. The `.egopdf` file contains the full current PDF plus edit metadata; keep it in a safe place like any other document.

## Release boundaries

- PDF and project files are limited to 250 MB. Editable projects also limit annotation metadata to 64 MB; image data counts toward this limit.
- The page organizer shows 40 thumbnails at a time for large documents. Use the range controls or the page number field to reach any page.
- Page-operation undo is capped at 128 MB of snapshot data. A change to a very large PDF may apply without an undo snapshot; the workspace reports that condition.
- Page operations rebuild the page tree in the browser. Interactive forms, signatures, bookmarks, layers, and unusual embedded resources may not survive every operation or export.
- The app does not provide secure redaction, password-protected PDF support, OCR, digital-signature creation, or universal font shaping.
- “On device” means PDF bytes are processed by the browser application. Hosting, browser extensions, and third-party services can still observe ordinary web traffic; avoid opening sensitive PDFs on untrusted devices.
- The current deployment is online-first. The editor does not yet provide a complete offline install or background recovery of unsaved edits.

## Product planning

- [Production PDF editor scope](docs/PRODUCT-SCOPE.md)
- [Privacy-first AI and ML roadmap](docs/AI-ML-ROADMAP.md)
- [Two-person work split](docs/TEAM-SPLIT.md)

## Deploy to Vercel

Import this Git repository into Vercel and keep the detected Next.js settings. The app can be deployed as a web frontend; PDF processing runs client-side. Offline support has not been added yet.
