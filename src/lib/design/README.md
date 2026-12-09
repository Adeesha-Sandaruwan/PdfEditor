# Design Studio V2

Open `/design-studio` in the existing Next.js application. This standalone module uses existing React, Lucide and pdf-lib dependencies. No document upload or new dependencies are introduced.

- Six original single-page A4 templates: resume, report, certificate, invoice, letterhead and flyer.
- Preset and custom accent colors; solid, banded gradient, dotted and geometric backgrounds.
- Add rectangles, circles, lines, stars, check marks, envelopes and plus icons. Adjust added objects using position, size and color controls.
- Edit individual single-line template placeholders; download a PDF or save a reusable copy in browser localStorage.
- Reload or delete saved designs in My designs (up to 12; up to 30 added elements per design). Browser site-data removal also removes saved designs. No cloud synchronization.
- Preview and PDF export share `composeDesign`. Standard Helvetica fonts support limited characters; non-supported or too-wide text is reported during export. Preview and PDF font metrics may differ slightly. Invoice amounts are placeholders, not automatic calculations.
- Dark/light appearance follows the existing workspace preference. No direct editor object integration, drag-and-drop editing, multipage layouts, or arbitrary imported backgrounds in this version. Exported PDF can be opened manually in the existing workspace.

## Checks

```sh
node --experimental-strip-types --test src/lib/design/composition.test.mjs
npx eslint src/lib/design src/components/design src/app/design-studio
npx tsc --noEmit
npm run build
```

Manually verify all template exports, backgrounds, icons, text edits, saved design reload/deletion, keyboard/mobile controls and theme. Project-wide compilation may be blocked by unrelated pre-existing editor errors. No existing editor files are modified by this package.
