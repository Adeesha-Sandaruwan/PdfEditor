# EgoTECH PDF Studio

<div align="center">

<img width="1672" height="941" alt="EgoTech PDF Studio Hero" src="https://github.com/user-attachments/assets/5cbc05be-5350-49c7-b7ed-c441790e38c2" />
<a
  href="https://pdf-editor-nu-five.vercel.app/"
  target="_blank"
  rel="noopener noreferrer"
  style="display:inline-flex;align-items:center;gap:10px;padding:14px 24px;border-radius:14px;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;font:600 16px/1.2 Arial,sans-serif;text-decoration:none;box-shadow:0 8px 24px rgba(109,40,217,.32);transition:transform .2s ease,box-shadow .2s ease"
>
  ✨ Explore the live demo <span aria-hidden="true">↗</span>
</a>
**A calm, powerful PDF workspace for the way you actually work.**

Open, edit, organize, annotate, OCR, design and share PDFs — right from your browser.

[Workspace](#-quick-start) · [Features](#-what-you-can-do) · [Privacy](#-privacy) · [Setup](#-local-development) · [Documentation](#-documentation)

![Next.js](https://img.shields.io/badge/Next.js-16-111111?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PDF.js](https://img.shields.io/badge/PDF.js-6-EA4C89)
![Supabase](https://img.shields.io/badge/Supabase-Optional-3FCF8E?logo=supabase&logoColor=white)

</div>

---

## The workspace

EgoTECH PDF Studio brings the everyday PDF workflow into one focused, responsive experience:

- Open PDFs from your device or create a blank document
- Read, search and navigate large documents
- Edit existing text visually and add new searchable text
- Organize every page with a visual page manager
- Annotate, highlight, draw, stamp, link and comment
- Recognize text with browser-based OCR
- Create a design from a built-in template
- Save a portable editable project
- Export a finished PDF
- Continue from local recovery copies or collaborate in the cloud

No desktop application is required. The PDF editor is designed to work where you already work — in a modern browser.

## What you can do

### Read and find

- Open PDFs up to **250 MB**
- Lazy-loaded page thumbnails and smooth page navigation
- Adjustable zoom and focus-canvas mode
- Search existing PDF text with `Ctrl/⌘ + F`
- Page snippets, match navigation and on-page highlights
- Up to **500 search matches** per query
- Standalone OCR Studio for images and page recognition

### Edit and annotate

- Add searchable text overlays
- Select, move, resize, recolor, edit and delete added text
- Choose from common PDF fonts, size, weight and italics
- Highlight text, draw freehand paths, shapes, lines and arrows
- Add editable notes, review stamps and images
- Insert safe clickable web links
- Undo and redo text edits
- Visually replace simple, horizontally arranged PDF text runs

### Organize every page

- Multi-select and range-select pages
- Drag-and-drop reordering
- Keyboard page movement
- Rotate pages
- Duplicate pages
- Delete pages
- Extract selected pages
- Insert blank pages
- Independent undo and redo for page operations

### Create with the Design Studio

- Start from resumes, cover letters, reports, proposals, timelines and certificates
- Browse invoices, quotations, letterheads, meeting minutes and flyers
- Customize colors, backgrounds and document content
- Add shapes and icons
- Save up to 12 designs locally in My designs
- Open a generated PDF directly in the editor
- Download the design as a PDF

### Save and share

- Browser-local recovery after edits
- Recent local and cloud document tiles
- Portable `.egopdf` projects with the PDF and editable metadata
- **Preserve original** PDF export with added edits
- **Flattened** page export
- Optional Supabase sign-in and private cloud documents
- Share editable, commenter or viewer access
- Live annotation updates, comments and presence

## Quick start

### Prerequisites

- Node.js **20.9 or newer**
- npm

### Run locally

```powershell
npm install
npm run dev
```

Open **http://localhost:3000**.

| Destination | Address |
|---|---|
| Landing page | http://localhost:3000 |
| PDF workspace | http://localhost:3000/workspace |
| OCR Studio | http://localhost:3000/ocr-demo |
| Design Studio | http://localhost:3000/design-studio |

Open a PDF, drag one onto the workspace, or start with a blank page or template.

## Export options

| Option | Best for | Keep in mind |
|---|---|---|
| **PDF with edits** | Preserving the source document and annotations | Added overlays are exported above the original page content |
| **Editable project** | Continuing your work later | Saves the original PDF and editor metadata as `.egopdf` |
| **Flattened PDF** | Sending a fixed visual result | Images replace page content and remove selectable text, links and PDF structure |

> Visual text replacement and text covers are **not secure redaction**. The original covered content may remain in the PDF and may be recoverable.

## Privacy

PDF Studio is local-first.

- PDF rendering and editing happen in the browser
- Local documents are not uploaded during ordinary editing
- Recovery drafts stay in browser storage on the same device
- Cloud upload happens only when you explicitly save a PDF to the cloud
- Supabase credentials are optional
- OCR page images are processed by the browser module

The first OCR use may need to download Tesseract runtime assets and language data from a CDN, so fully offline OCR is not guaranteed.

See [Privacy and security details](docs/PRODUCT-SCOPE.md#privacy-security-and-operations) for the project boundary.

## Optional cloud collaboration

Cloud collaboration is available through Supabase.

1. Copy `.env.example` to `.env.local`
2. Add your Supabase project URL and publishable or anon key
3. Run the SQL migrations in `supabase/migrations/`
4. Restart the development server

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

Full setup instructions are in [Supabase accounts and collaboration](docs/supabase-collaboration.md).

## Local development

```powershell
npm run dev
npm run build
npm run start
npm run lint
```

Useful focused checks:

```powershell
npx tsc --noEmit
node --experimental-strip-types --test src/lib/ocr/normalize-box.test.mjs
node --experimental-strip-types --test src/lib/design/composition.test.mjs
```

## Technology

- [Next.js 16](https://nextjs.org/) and React 19
- TypeScript
- [PDF.js](https://mozilla.github.io/pdf.js/) for rendering
- [pdf-lib](https://pdf-lib.js.org/) for page operations and export
- [Tesseract.js](https://tesseract.projectnaptha.com/) for OCR
- [Motion](https://motion.dev/) for interface animation
- Lucide for icons
- Optional Supabase Auth, Storage, Realtime and row-level security

## Documentation

- [Product scope](docs/PRODUCT-SCOPE.md) — current capabilities and delivery boundaries
- [AI and ML roadmap](docs/AI-ML-ROADMAP.md) — privacy-first future directions
- [Team split](docs/TEAM-SPLIT.md) — development responsibilities
- [Local workflows](docs/local-workflows.md) — recovery, OCR and export behavior
- [Supabase collaboration](docs/supabase-collaboration.md) — cloud setup and security
- [Design Studio](src/lib/design/README.md) — template system
- [OCR module](src/lib/ocr/README.md) — recognition module

## Known limits

- Image-only, rotated, vertical or vector-only text may not be searchable or selectable
- OCR quality depends on image quality and is currently English-oriented
- Exported fonts may be substituted or may differ from the source
- PDF forms, signatures, bookmarks, layers and unusual embedded resources may not survive every operation
- Flattened export loses selectable text and interactive PDF features
- Very large PDFs may use substantial browser memory
- Local recovery is profile-specific and browser storage can be cleared or blocked
- Private cloud collaboration does not synchronize every page-operation or export action

## Deploy

The app deploys naturally to [Vercel](https://vercel.com/) as a Next.js application.

1. Import the repository
2. Keep the detected Next.js build settings
3. Add the optional Supabase environment variables
4. Deploy

PDF processing continues in the browser. Supabase configuration is only needed for sign-in and cloud collaboration.

---

<div align="center">

Built by **EgoTECHWORLD PVT LTD**

[Website](https://www.egotechworld.com) · [Privacy](https://www.egotechworld.com/privacy.php) · [Terms](https://www.egotechworld.com/terms.php) · [Contact](mailto:contact@egotechworld.com)

</div>
