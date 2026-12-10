"use client";

import { useRef } from "react";
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, CaseSensitive, Italic, List, ListOrdered, Strikethrough, Trash2, Underline, X } from "lucide-react";
import { PDF_FONT_FAMILIES, type TextAnnotation } from "@/lib/pdf/annotations";
import { normalizeSafePdfLink } from "@/lib/pdf/safe-link";

type TextPropertiesPanelProps = {
  annotation: TextAnnotation;
  onChange: (changes: Partial<Pick<TextAnnotation, "text" | "fontFamily" | "fontSize" | "color" | "bold" | "italic" | "underline" | "strikethrough" | "textAlign" | "coverBoxes" | "fillColor" | "opacity" | "width" | "height" | "linkUrl">>) => void;
  onDelete: () => void;
  onClose: () => void;
  onEditStart: () => void;
  onEditEnd: () => void;
};

export function TextPropertiesPanel({ annotation, onChange, onDelete, onClose, onEditStart, onEditEnd }: TextPropertiesPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const kind = annotation.kind ?? "text";
  const hasFill = ["rectangle", "ellipse", "line", "arrow", "highlight", "link", "note", "stamp"].includes(kind);
  const hasEditableText = ["text", "note", "stamp"].includes(kind);
  const hasFontStyle = kind === "text";
  const hasSizeControl = kind === "text" || kind === "ink";
  const maxTextLength = annotation.sourceText ? 10000 : 280;
  const applyListStyle = (style: "bullet" | "numbered") => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const value = annotation.text;
    const start = value.lastIndexOf("\n", Math.max(0, textarea.selectionStart - 1)) + 1;
    const lineEnd = value.indexOf("\n", textarea.selectionEnd);
    const end = lineEnd < 0 ? value.length : lineEnd;
    const selectedLines = value.slice(start, end).split("\n");
    const prefixPattern = /^\s*(?:[-*•]|\d+[.)])\s+/;
    const alreadyStyled = selectedLines.every((line) => prefixPattern.test(line));
    const nextLines = selectedLines.map((line, index) => {
      const content = line.replace(prefixPattern, "");
      if (alreadyStyled) return content;
      return `${style === "bullet" ? "•" : `${index + 1}.`} ${content}`;
    });
    const nextText = `${value.slice(0, start)}${nextLines.join("\n")}${value.slice(end)}`;
    onEditStart();
    onChange({ text: nextText });
    requestAnimationFrame(() => { textarea.focus(); textarea.setSelectionRange(start, start + nextLines.join("\n").length); });
  };
  return (
    <aside className="text-properties glass-panel" aria-label="Text properties">
      <div className="properties-header">
        <div className="flex items-center gap-2"><span className="properties-icon"><CaseSensitive size={16} /></span><div><p className="text-[11px] font-semibold text-slate-200">{annotation.sourceText ? "Replace existing text" : kind === "text" ? "Text properties" : `${kind[0].toUpperCase()}${kind.slice(1)} properties`}</p><p className="mt-0.5 text-[9px] text-slate-500">Page {annotation.pageIndex + 1}</p></div></div>
        <button onClick={onClose} className="focus-ring properties-close" aria-label="Close properties"><X size={15} /></button>
      </div>
      {hasEditableText && !annotation.sourceText && <><label className="property-label" htmlFor="annotation-copy">{kind === "note" ? "Note text" : kind === "stamp" ? "Stamp label" : "Text"}</label>
      <textarea
        ref={textareaRef}
        id="annotation-copy"
        value={annotation.text}
        maxLength={maxTextLength}
        rows={4}
        onFocus={onEditStart}
        onChange={(event) => onChange({ text: event.target.value })}
        onBlur={onEditEnd}
        className="property-textarea focus-ring"
        placeholder="Type your text…"
      />
      <div className="flex justify-between text-[9px] text-slate-600"><span>New text overlay</span><span>{annotation.text.length}/{maxTextLength}</span></div>
      </>}

      {annotation.sourceText && <div className="inline-edit-hint" role="status"><strong>Type directly on the page</strong><span>The selected words are ready to replace. Start typing on the PDF; your text stays on that line.</span></div>}

      {annotation.sourceText && <div className="source-text-preview"><span>Original text</span><p>{annotation.sourceText}</p></div>}
      {annotation.sourceText && <div className="source-font-info"><span>Detected source style</span><strong>{annotation.sourceFontFamily || annotation.fontFamily} · {Number(annotation.fontSize.toFixed(2))} pt</strong>{annotation.sourceFontName && <small>PDF font resource: {annotation.sourceFontName}</small>}</div>}
      {annotation.sourceText && <p className="property-note">The replacement approximates the source style. Font, spacing, and ink color may differ; review the page before exporting.</p>}

      {hasFontStyle && <><div className="property-divider" />
      <label className="property-label" htmlFor="annotation-font">Font family</label>
      <select
        id="annotation-font"
        value={annotation.fontFamily}
        onFocus={onEditStart}
        onChange={(event) => onChange({ fontFamily: event.target.value as TextAnnotation["fontFamily"] })}
        onBlur={onEditEnd}
        className="property-select focus-ring"
      >
        {PDF_FONT_FAMILIES.map((font) => <option key={font} value={font}>{font === "TimesRoman" ? "Times New Roman" : font === "TrebuchetMS" ? "Trebuchet MS" : font === "ComicSansMS" ? "Comic Sans MS" : font === "ArialNarrow" ? "Arial Narrow" : font}</option>)}
      </select>
      <p className="property-note">PDFs can use embedded or licensed fonts that cannot always be reused. Export embeds standard PDF fonts; some choices use the closest built-in equivalent.</p>
      <div className="format-toggle-row">
        <button type="button" aria-label="Bold" aria-pressed={annotation.bold} onClick={() => { onEditStart(); onChange({ bold: !annotation.bold }); onEditEnd(); }} className={`focus-ring format-toggle ${annotation.bold ? "format-toggle-active" : ""}`}><Bold size={15} /><span>Bold</span></button>
        <button type="button" aria-label="Italic" aria-pressed={annotation.italic} onClick={() => { onEditStart(); onChange({ italic: !annotation.italic }); onEditEnd(); }} className={`focus-ring format-toggle ${annotation.italic ? "format-toggle-active" : ""}`}><Italic size={15} /><span>Italic</span></button>
        <button type="button" aria-label="Underline" aria-pressed={Boolean(annotation.underline)} onClick={() => { onEditStart(); onChange({ underline: !annotation.underline }); onEditEnd(); }} className={`focus-ring format-toggle ${annotation.underline ? "format-toggle-active" : ""}`}><Underline size={15} /><span>Underline</span></button>
        <button type="button" aria-label="Strikethrough" aria-pressed={Boolean(annotation.strikethrough)} onClick={() => { onEditStart(); onChange({ strikethrough: !annotation.strikethrough }); onEditEnd(); }} className={`focus-ring format-toggle ${annotation.strikethrough ? "format-toggle-active" : ""}`}><Strikethrough size={15} /><span>Strike</span></button>
      </div>
      <label className="property-label">Paragraph alignment</label>
      <div className="format-toggle-row" role="group" aria-label="Paragraph alignment">
        {([ ["left", AlignLeft, "Left"], ["center", AlignCenter, "Center"], ["right", AlignRight, "Right"], ["justify", AlignJustify, "Justify"] ] as const).map(([alignment, Icon, label]) => <button key={alignment} type="button" aria-label={`${label} align`} aria-pressed={(annotation.textAlign ?? "left") === alignment} onClick={() => { onEditStart(); onChange({ textAlign: alignment }); onEditEnd(); }} className={`focus-ring format-toggle ${(annotation.textAlign ?? "left") === alignment ? "format-toggle-active" : ""}`}><Icon size={14}/><span>{label}</span></button>)}
      </div>
      <div className="flex items-center justify-between"><label className="property-label !mb-0" htmlFor="annotation-text-width">Text box width</label><span className="property-value">{Math.round(annotation.width ?? 240)} pt</span></div>
      <input id="annotation-text-width" type="range" min="24" max="1200" step="4" value={Math.min(1200, Math.max(24, annotation.width ?? 240))} onPointerDown={onEditStart} onChange={(event) => onChange({ width: Number(event.target.value) })} onPointerUp={onEditEnd} onBlur={onEditEnd} className="property-range" />
      <div className="format-toggle-row"><button type="button" className="focus-ring format-toggle" onClick={() => applyListStyle("bullet")}><List size={14} /><span>Bulleted lines</span></button><button type="button" className="focus-ring format-toggle" onClick={() => applyListStyle("numbered")}><ListOrdered size={14} /><span>Numbered lines</span></button></div>
      </>}

      {hasSizeControl && <><div className="property-divider" />
      <div className="flex items-center justify-between"><label className="property-label !mb-0" htmlFor="annotation-size"><span className="inline-flex items-center gap-1.5"><AlignLeft size={12} /> {kind === "ink" ? "Stroke width" : "Font size"}</span></label><span className="property-value">{kind === "ink" ? `${annotation.height ?? 2.5} pt` : `${annotation.fontSize} pt`}</span></div>
      <input
        id="annotation-size"
        type="range"
        min={kind === "ink" ? 1 : annotation.sourceText ? 1 : 8}
        max={kind === "ink" ? 16 : annotation.sourceText ? 512 : 72}
        step={kind === "ink" ? 0.5 : annotation.sourceText ? 0.25 : 1}
        value={kind === "ink" ? annotation.height ?? 2.5 : annotation.fontSize}
        onPointerDown={onEditStart}
        onChange={(event) => onChange(kind === "ink" ? { height: Number(event.target.value) } : { fontSize: Number(event.target.value) })}
        onPointerUp={onEditEnd}
        onBlur={onEditEnd}
        className="property-range"
      />
      <div className="property-range-labels"><span>{kind === "ink" || annotation.sourceText ? "1 pt" : "8 pt"}</span><span>{kind === "ink" ? "16 pt" : annotation.sourceText ? "512 pt" : "72 pt"}</span></div>
      </>}

      {(kind === "text" || kind === "ink") && <><div className="property-divider" />
      <label className="property-label" htmlFor="annotation-color">{kind === "ink" ? "Pen color" : "Text color"}</label>
      <div className="color-property-row">
        <span className="color-preview" style={{ backgroundColor: annotation.color }} />
        <input id="annotation-color" type="color" value={annotation.color} onFocus={onEditStart} onChange={(event) => onChange({ color: event.target.value })} onBlur={onEditEnd} className="property-color focus-ring" />
        <span className="property-value uppercase">{annotation.color}</span>
      </div>
      </>}

      {kind !== "text" && kind !== "ink" && <>
        <div className="property-divider" />
        <div className="flex items-center justify-between"><label className="property-label !mb-0" htmlFor="object-width">Width</label><span className="property-value">{Math.round(annotation.width ?? 120)} pt</span></div>
        <input id="object-width" type="range" min="8" max="720" step="2" value={Math.round(annotation.width ?? 120)} onPointerDown={onEditStart} onChange={(event) => onChange({ width: Number(event.target.value) })} onPointerUp={onEditEnd} onBlur={onEditEnd} className="property-range" />
        <div className="flex items-center justify-between"><label className="property-label !mb-0" htmlFor="object-height">Height</label><span className="property-value">{Math.round(annotation.height ?? 56)} pt</span></div>
        <input id="object-height" type="range" min="2" max="500" step="2" value={Math.round(annotation.height ?? 56)} onPointerDown={onEditStart} onChange={(event) => onChange({ height: Number(event.target.value) })} onPointerUp={onEditEnd} onBlur={onEditEnd} className="property-range" />
      </>}

      {hasFill && <>
        <div className="property-divider" />
        <label className="property-label" htmlFor="annotation-fill-color">{kind === "highlight" ? "Highlight color" : "Object color"}</label>
        <div className="color-property-row">
          <span className="color-preview" style={{ backgroundColor: annotation.fillColor ?? "#8b5cf6" }} />
          <input id="annotation-fill-color" type="color" value={annotation.fillColor ?? "#8b5cf6"} onFocus={onEditStart} onChange={(event) => onChange({ fillColor: event.target.value })} onBlur={onEditEnd} className="property-color focus-ring" />
          <span className="property-value uppercase">{annotation.fillColor ?? "#8b5cf6"}</span>
        </div>
        {kind !== "link" && <>
          <div className="flex items-center justify-between"><label className="property-label !mb-0" htmlFor="object-opacity">Opacity</label><span className="property-value">{Math.round((annotation.opacity ?? .25) * 100)}%</span></div>
          <input id="object-opacity" type="range" min="5" max="100" value={Math.round((annotation.opacity ?? .25) * 100)} onPointerDown={onEditStart} onChange={(event) => onChange({ opacity: Number(event.target.value) / 100 })} onPointerUp={onEditEnd} onBlur={onEditEnd} className="property-range" />
        </>}
        {kind === "link" && <>
          <label className="property-label" htmlFor="annotation-link-url">Link address</label>
          <input id="annotation-link-url" type="url" value={annotation.linkUrl ?? ""} onFocus={onEditStart} onChange={(event) => onChange({ linkUrl: event.target.value })} onBlur={(event) => { onEditEnd(); try { onChange({ linkUrl: normalizeSafePdfLink(event.currentTarget.value) }); } catch { /* Keep the draft visible; export validates before writing. */ } }} className="property-select focus-ring" />
        </>}
      </>}

      <div className="property-divider" />
      <p className="property-note">{annotation.sourceText ? "The source text is visually covered and replacement text is added over it." : "This adds searchable text over the page without changing existing PDF text."}</p>
      {annotation.sourceText && <>
        <div className="property-divider" />
        <label className="property-label" htmlFor="annotation-cover-color">Cover color</label>
        <div className="color-property-row">
          <span className="color-preview" style={{ backgroundColor: annotation.coverBoxes?.[0]?.color ?? "#ffffff" }} />
          <input id="annotation-cover-color" type="color" value={annotation.coverBoxes?.[0]?.color ?? "#ffffff"} onFocus={onEditStart} onChange={(event) => onChange({ coverBoxes: annotation.coverBoxes?.map((box) => ({ ...box, color: event.target.value })) })} onBlur={onEditEnd} className="property-color focus-ring" />
          <span className="property-value uppercase">Match the page</span>
        </div>
        <p className="replacement-warning" role="note">Visual replacement only. The original words remain inside the PDF and can still be recovered. Do not use this for secure redaction.</p>
      </>}
      <button onClick={onDelete} className="focus-ring delete-annotation-button"><Trash2 size={14} /> Delete {kind === "text" ? "text" : "object"}</button>
    </aside>
  );
}
