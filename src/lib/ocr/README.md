# EgoTECH – Standalone OCR Module

## Overview

A standalone, browser-side Optical Character Recognition (OCR) module for recognizing text from one scanned page image at a time.

The module uses Tesseract.js v7.0.0 and operates independently of the existing PDF editor.

## Features

- Single-page image recognition
- Word-level text extraction
- Word-level confidence scores
- Normalized bounding boxes
- Processing progress reporting
- Cancellation using AbortController
- On-demand OCR engine initialization
- Worker cleanup
- Standalone demonstration component

## Module Structure

```text
src/
├── lib/
│   └── ocr/
│       ├── types.ts
│       ├── normalize-box.ts
│       ├── normalize-box.test.mjs
│       ├── ocr-engine.ts
│       ├── index.ts
│       └── README.md
└── components/
    └── ocr/
        └── ocr-demo.tsx
```

## Basic Usage

```ts
import { recognizePage } from "@/lib/ocr";

const controller = new AbortController();

const result = await recognizePage(canvas, {
  language: "eng",
  signal: controller.signal,
  onProgress: (progress) => {
    console.log(progress.status, progress.progress);
  },
});

console.log(result.words);
```

To cancel an active OCR operation, call:

```ts
controller.abort();
```

## Coordinate System

Bounding boxes are normalized relative to the input image dimensions.

- Origin: top-left corner of the image
- X-axis: left to right
- Y-axis: top to bottom
- Coordinate range: 0 to 1
- Confidence score range: 0 to 100

Example recognized word:

```json
{
  "id": "word-1",
  "text": "EgoTECH",
  "confidence": 97,
  "bbox": {
    "x": 0.1,
    "y": 0.2,
    "width": 0.15,
    "height": 0.05
  }
}
```

## Asset Loading

| Asset | Source |
|---|---|
| OCR module source code | Local project |
| Tesseract.js JavaScript API | Installed npm dependency |
| OCR worker script | Default CDN configuration |
| WebAssembly core | Default CDN configuration |
| Language trained data | Language CDN or browser cache |
| Selected page image | Local browser |
| Built-in sample image | Locally generated canvas |
| Recognition results | Local browser memory |

The OCR API is dynamically imported when recognition is requested. Worker initialization and language asset loading are performed on demand.

The first OCR operation may require an internet connection to download runtime assets. Subsequent operations may benefit from browser caching.

## Privacy

The input page image and recognition results are processed within the browser. The module does not implement document uploads or a server-side OCR endpoint.

External network requests may occur to obtain OCR runtime and language assets.

## Standalone Demo

The standalone OCR demo is available at `/ocr-demo`.

Start the application:

```bash
npm run dev
```

Open `http://localhost:3000` and select **OCR Studio** from the workspace sidebar.

Alternatively, access `http://localhost:3000/ocr-demo` directly.

The demo includes:

- Page image selection
- Built-in sample image
- OCR progress and cancellation
- Word-level bounding box overlays
- Confidence scores
- Structured JSON recognition results
- Back to Workspace navigation

When a PDF document is already open, the sidebar opens OCR Studio in a new browser tab to preserve the existing workspace.

Dashboard navigation does not integrate OCR with the PDF editor. The OCR module continues to operate independently without modifying PDF contents.
## Testing

Run the normalization unit tests:

```bash
node --experimental-strip-types --test src/lib/ocr/normalize-box.test.mjs
```

Run TypeScript and ESLint validation:

```bash
npx tsc --noEmit
npx eslint src/lib/ocr src/components/ocr
```

## Current Limitations

- Processes one page image per recognition request.
- English is the default language.
- The demo accepts PNG, JPEG and WebP images.
- The demo limits image files to 20 MB.
- Page images are limited to 25 megapixels.
- Worker initialization has a 120-second timeout.
- Recognition quality depends on image quality and language selection.
- Progress represents the current processing stage.
- During worker initialization, cancellation rejects the application request immediately, but underlying initialization may continue until a worker handle becomes available for termination.
- Fully offline OCR operation is not guaranteed.

## Integration Scope

This module does not modify PDF contents, replace text in PDFs, create annotations or integrate with the existing PDF workspace.

Existing editor and PDF export functionality remain outside the module's development scope.