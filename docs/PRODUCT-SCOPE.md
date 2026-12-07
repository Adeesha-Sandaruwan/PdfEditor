# Product scope: a human-friendly PDF workspace

This document separates the working preview from the product we want to earn the right to call production-ready. “PDF editor” is a broad product category; the work should ship as small, verified capabilities instead of implying every PDF feature is supported.

## Current working preview

- Open a local PDF, render it with PDF.js, and navigate pages.
- Search text that already exists in a PDF, with snippets, page navigation, and on-page highlights. Search extraction stays in browser memory.
- Add searchable text overlays, move/style/delete them, undo/redo, and export an edited copy.
- Organize in a dedicated page grid with batch selection, range selection, drag and keyboard reordering, rotation, duplication, deletion, extraction, and blank-page insertion.
- Annotate with drag-sized shapes, highlights, arrows, freehand pen, editable notes, review stamps, and images; export overlays while retaining the original page content.
- Select simple horizontal text runs and visually replace them with a cover plus searchable replacement text. The source object remains recoverable; this is not secure redaction.
- Responsive desktop/mobile workspace.

## Product capabilities to build toward

### Read and find

- Reliable rendering, thumbnails for long files, zoom/fit modes, page rotation, keyboard and touch navigation.
- Search with match counts, previous/next, phrase options, text selection, and OCR for image-only pages.
- Outline/bookmark navigation, document metadata, and accessible reading order where the source supports it.

### Organize pages and files

- Reorder, duplicate, rotate, delete, extract, and insert blank pages; merge and split PDFs.
- Drag-and-drop with clear page previews and a reversible operation history.
- Save and reopen editable local projects; autosave recovery must be explicit and local, with controls to inspect and clear stored data.

### Edit and annotate

- Add text, images, shapes, highlights, comments, links, stamps, and signatures drawn by the user.
- Fill common AcroForm fields and preserve values where possible.
- Clearly distinguish an overlay/cover from true sanitizing redaction. Never describe a visual cover as securely removing content.
- Preserve page content, links, metadata, and form data where supported; report limits before export.

### Export and accessibility

- Preserve-original export for reversible overlays, and flattened export only with a clear warning about lost text, links, forms, and accessibility.
- Font embedding, Unicode handling, file-size progress, cancellation when supported, and recoverable export errors.
- Accessible names and focus order, keyboard shortcuts, reduced motion, high contrast, screen-reader status, and touch targets.

### Privacy, security, and operations

- Validate file type and size, handle malformed/encrypted files safely, bound memory/CPU work, and cancel background jobs on close.
- Keep document processing client-side by default. No document text in logs, analytics, crash reports, or support telemetry.
- Treat PDFs as hostile input: isolate parsing/rendering, keep libraries patched, set a restrictive content security policy, and test malicious/malformed fixtures.
- Provide a visible local/private indicator only when it matches actual network behavior. Any hosted AI or cloud storage action needs separate opt-in and precise disclosure.
- Publish tested browser/device support and known limitations. Use private fixtures for quality assurance, not production user documents.

## Delivery gates

1. **Usable preview:** local open/read/search/text edit/export; the current branch is building toward this gate.
2. **Workflow MVP:** page organization, robust history, editable project recovery, and beginner walkthroughs.
3. **Quality release:** file compatibility matrix, accessibility review, performance budgets, privacy/security review, and cross-browser/mobile QA.
4. **Advanced tools:** OCR, forms, image/object tools, and only then AI assistance with citations and explicit consent.

A feature is not complete when its button appears. It is complete when a first-time user understands it, a failure has a helpful recovery path, the export behavior is explained, and it works on a supported mobile device and browser.
