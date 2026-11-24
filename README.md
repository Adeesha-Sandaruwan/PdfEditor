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
- Render and navigate pages, with a first 12-page thumbnail strip
- Zoom the current page
- Add searchable text overlays to any page
- Select, move, edit, resize, recolor, and delete added text; choose Helvetica, Times Roman, or Courier with bold/italic styles
- Undo and redo text edits
- Export a new PDF while preserving the source page content
- Download the original file when no edits are present
- Responsive desktop and mobile workspace

Added text uses an embedded standard Helvetica font. Editing original PDF text objects, OCR, page reordering, merge, and editable project save are not implemented yet. Some scripts, encrypted PDFs, and complex PDF features may not round-trip through the current export library.

## Deploy to Vercel

Import this Git repository into Vercel and keep the detected Next.js settings. The app can be deployed as a web frontend; PDF processing runs client-side. Offline support has not been added yet.
