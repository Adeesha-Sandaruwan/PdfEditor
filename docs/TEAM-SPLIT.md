# Two-person work split

Use feature ownership to keep parallel work out of each other’s files. The percentage is the approximate implementation effort for the PDF product, not a measure of importance.

## Primary developer — 70%

Own the PDF engine and product integration:

- PDF.js loading, rendering, text extraction, search, OCR pipeline, page operations, annotations, undo/redo, and PDF export.
- Local project format and recovery behavior, including storage limits and document lifecycle cleanup.
- Architecture decisions for local versus hosted processing and the user consent boundary.
- Integrate teammate PRs, maintain the supported-feature matrix, and run the final release checks.

**First follow-up deliverable:** search acceptance checklist and tested search feature; then a one-page local OCR prototype with cancellation and confidence review. Do not start hosted LLM calls before OCR/privacy behavior has a written decision.

## Teammate — 30%

Own user-facing guidance and independent quality work:

- First-run walkthroughs, plain-language tooltips, and beginner help for open, search, text edit, undo, and export.
- Responsive and accessibility review (keyboard-only, screen reader names/status, reduced motion, 200% zoom, and touch target checks).
- Maintain a non-sensitive PDF fixture set: born-digital text, scanned page, rotated page, many pages, and malformed/encrypted samples where licensing permits.
- Run the documented browser/device scenarios and file reproducible issues with browser, sample type, steps, expected behavior, and actual behavior.
- Review all privacy claims against actual network requests; never put a real user document in an issue or shared fixture.

**First follow-up deliverable:** a concise QA report for search, existing-text replacement, and text edit/export on desktop and one mobile browser. Include plain-text, rotated, scanned, and vector-outline pages; confirm the UI explains unsupported cases and the replacement/recoverability warning. Add novice-user friction points. Keep UI copy changes in their own small PR so the core PDF engine work can proceed in parallel.

## Integration agreement

- Agree on a feature contract before either person edits shared viewer props.
- The primary developer reviews and merges; the teammate’s QA findings are not silently fixed in the same branch without recording the issue.
- Each task includes a visible success state, an understandable failure state, and a documented limitation.
- Do not claim “offline” until a fresh browser profile can complete the promised workflow with network disabled after installation; do not claim “private” for an action that sends document text to a hosted service.
