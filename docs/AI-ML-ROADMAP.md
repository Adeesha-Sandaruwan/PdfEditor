# AI and ML roadmap

EgoTECH PDF Studio should earn trust with reliable browser-side tools before offering generative AI. The current search index is the foundation: PDF.js extracts text from pages for local search; it does not upload document content.

## Principles

- Keep the default PDF workflow local. Never send a document, extracted text, or OCR output to an AI provider without a direct, informed user action.
- Use deterministic code for deterministic work. Search, page counts, geometry, export, and form validation do not need an LLM.
- Make every model result reviewable. AI can suggest; the person chooses whether to apply it. Keep undo and show source page references.
- Treat document text as untrusted input. Text in a PDF cannot trigger tools, exports, network requests, or edits by itself.
- Keep an understandable non-AI path for every core task. AI must be optional and must not gate opening, reading, annotating, or exporting a PDF.

## What to automate

| User problem | Automation | Recommended first implementation |
| --- | --- | --- |
| “Where does this PDF mention X?” | Exact and phrase search | Local PDF.js text index, result snippets, page navigation, and highlights; this exists in the current branch. |
| Scanned page has no selectable text | OCR | Render one page to a bounded-resolution canvas, run OCR in a Web Worker, show confidence and editable word boxes, and let the user review before adding a searchable text layer. |
| “Explain this paragraph” | Grounded explanation | Start from text the user selects. Show a concise explanation linked to the source page and passage. Never change the PDF automatically. |
| “Summarize this document” | Summarization | Summarize extracted page chunks, show page citations, and let the user inspect the cited passages. Make the scope (selected pages or whole file) explicit. |
| “Find all dates, names, or totals” | Structured extraction | Return a typed table with a source page and matched passage for every row; let the user copy or export after review. |
| “Fill in this form” | Form assistance | Detect fields and propose values from user-selected source text. Require confirmation for every field; do not sign or submit forms. |
| “What pages are rotated, blank, or duplicated?” | Page quality checks | Use image/text geometry and perceptual hashes first; explain each proposed action and preview it before applying. |
| “Help me redact this information” | Redaction discovery | Find candidate text locally and let the user verify each match. Secure redaction must remove underlying text, graphics, and metadata; a drawn cover or AI suggestion is not redaction. |

## Model placement

### Browser-only / offline-capable

Use PDF.js for text extraction and page rendering. For OCR, Tesseract.js runs OCR in a Web Worker/WebAssembly and recognizes images, so PDF pages first need to be rasterized. The project documentation says Tesseract.js itself does not process PDFs, and its default browser setup fetches worker/core/language data from CDNs. A truly offline OCR experience therefore needs those assets and the chosen language data self-hosted, cached, and included in the PWA offline test plan. Keep OCR on one page at a time, expose progress and a cancel action, and let users choose language and image quality.

Small ML models can run with Transformers.js and ONNX Runtime in the browser. Use a quantized model, lazy-load it only after the user requests the feature, and prefer the CPU/WASM path for broad compatibility. WebGPU can be an optional speed-up; it is experimental across browsers, so it cannot be a required path. Test model download size, memory use, mobile heat/battery, language quality, license, and low-memory fallback before shipping.

### Optional hosted AI

A hosted model can be easier to update and can handle larger documents, but sending text to it breaks the default local-only promise for that action. Only add it behind an explicit opt-in. Before sending, show the provider, exactly which pages or selected text will be sent, and whether the provider may retain it. Send the smallest possible text chunk through a server route with secrets stored server-side; never expose API keys in browser code. Do not log prompts, document text, or model responses. Validate citations against the indexed text and identify the response as AI-generated.

## Staged delivery

1. **Current foundation:** local extraction, exact search, page snippets, result navigation, and highlights.
2. **OCR prototype:** one-page-at-a-time OCR with progress, cancel, language choice, confidence, and a reviewed text layer. Keep model assets local or clearly explain their initial download.
3. **Document intelligence:** local keyword/entity extraction and document classification; benchmark against a hand-reviewed sample set before presenting results as dependable.
4. **Assistant preview:** opt-in selected-text explanation and cited summaries, with a strict page limit and no write access to editor state.
5. **Production gate:** threat model, privacy copy, model/license review, accessibility, latency and memory budgets, human evaluation, failure recovery, and a way to disable each model feature.

## Evaluation and safety checks

Measure OCR word error rate by language and scan quality; search recall on split text runs; citation correctness; summary factuality against cited passages; and time-to-complete for a novice task. Keep a consented, non-sensitive fixture corpus for evaluation. Do not collect customer PDFs to build a training set. Do not advertise legal, financial, medical, or secure-redaction accuracy based on a general-purpose model.

## References

- [PDF.js API](https://mozilla.github.io/pdf.js/api/)
- [Tesseract.js project and scope](https://github.com/naptha/tesseract.js/)
- [Tesseract.js browser asset setup](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md)
- [Transformers.js documentation](https://huggingface.co/docs/transformers.js/)
- [Transformers.js WebGPU guide](https://huggingface.co/docs/transformers.js/guides/webgpu)
