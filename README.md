# EgoTECH PDF Studio

A browser-first PDF workspace built with Next.js, TypeScript, PDF.js, pdf-lib, and Motion. PDF files are opened and edited locally in the browser.

## Run locally

Requirements: Node.js 20.9 or newer and npm.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Use **Open PDF** or drag a PDF onto the page. The app renders the file in your browser and does not upload it.

## Current scope

- Open a PDF from your device (up to 250 MB)
- Render and navigate every page with lazily loaded thumbnails
- Reorder pages by dragging; rotate, duplicate, delete, extract, and insert blank pages
- Undo and redo page operations, with confirmation before page deletion
- Zoom the current page
- Search existing PDF text with Ctrl/⌘+F, page snippets, result navigation, and on-page highlights (up to 500 matches)
- Add searchable text overlays to any page
- Add and style rectangles, ellipses, lines, highlights, images, and clickable web links
- Select a simple existing text line and visually replace it with editable text; adjust the cover color and replacement style
- Select, move, edit, resize, recolor, and delete added text; choose Helvetica, Times Roman, or Courier with bold/italic styles
- Undo and redo text edits
- Save and reopen a portable `.egopdf` project containing the current PDF and editable annotations
- Export a new PDF while preserving the source page content
- Download the original file when no edits are present
- Responsive desktop and mobile workspace

Search and replacement selection work on text already present in the PDF. Image-only scans, rotated pages, vertical text, and text converted to vector shapes are not selectable; OCR is not implemented yet. Existing-text replacement draws a cover and new text over the page; the original text object remains underneath and can be recovered, so this is not secure redaction. Font, spacing, and original ink color are approximated. Added text uses standard PDF fonts with a bundled Noto Sans fallback for many Unicode characters; coverage and script shaping are not universal. Page operations create a new in-memory PDF after each change; undo history is bounded and may use substantial memory for large PDFs. Some scripts, encrypted PDFs, and complex PDF features may not round-trip through the current export library. The `.egopdf` file contains the full current PDF plus edit metadata; keep it in a safe place like any other document.

## Product planning

- [Production PDF editor scope](docs/PRODUCT-SCOPE.md)
- [Privacy-first AI and ML roadmap](docs/AI-ML-ROADMAP.md)
- [Two-person work split](docs/TEAM-SPLIT.md)

## Deploy to Vercel

Import this Git repository into Vercel and keep the detected Next.js settings. The app can be deployed as a web frontend; PDF processing runs client-side. Offline support has not been added yet.
