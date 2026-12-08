# Local document workflows

## Page OCR

Open a PDF, select the page, and choose **OCR page**. Recognition renders the selected page in the browser and uses Tesseract.js. Review and correct the word boxes before accepting them; accepted words become editor text objects and are included in the document's search results. OCR needs the engine and English language assets, which currently load from a CDN on first use. The PDF page is not sent to an EgoTECH server, but this first-use dependency means OCR is not yet fully offline. Only English is currently offered. OCR text is an approximate visual overlay, not a reconstruction of the original embedded text or font.

## Recovery

The workspace debounces local recovery saves by about one second after document or annotation changes. IndexedDB stores the opened PDF `File`, editor objects, active page, and save time in this browser profile. On a later visit, users can restore or discard the draft. **Clear saved recovery data** removes that local draft and disables recovery saves until the workspace is reloaded. Browser storage can be evicted or blocked, so use **Editable project** for a portable backup.

## Export choices

- **PDF with edits · preserve original** adds visible editor objects over the source. Original covered content may still be recovered; this is not secure redaction.
- **Flattened PDF · image pages** rasterizes each edited page. The output no longer has selectable/searchable text, links, form fields, accessibility structure, or interactive PDF elements.
- **Editable project · .egopdf** keeps the original PDF and editor objects together for reopening in this app.

Exports are prepared in browser memory. Flattening renders one page at a time with a per-page pixel cap and supports cancellation during page rendering. Large files can exceed browser memory or output-size limits.
