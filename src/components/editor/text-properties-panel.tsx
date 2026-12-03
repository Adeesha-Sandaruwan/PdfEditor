"use client";

import { useEffect, useRef } from "react";
import { AlignLeft, Bold, CaseSensitive, Italic, Trash2, X } from "lucide-react";
import type { TextAnnotation } from "@/lib/pdf/annotations";

type TextPropertiesPanelProps = {
  annotation: TextAnnotation;
  onChange: (changes: Partial<Pick<TextAnnotation, "text" | "fontFamily" | "fontSize" | "color" | "bold" | "italic" | "coverBoxes">>) => void;
  onDelete: () => void;
  onClose: () => void;
  onEditStart: () => void;
  onEditEnd: () => void;
};

export function TextPropertiesPanel({ annotation, onChange, onDelete, onClose, onEditStart, onEditEnd }: TextPropertiesPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const maxTextLength = annotation.sourceText ? 10000 : 280;
  useEffect(() => {
    textareaRef.current?.focus({ preventScroll: true });
    textareaRef.current?.select();
  }, [annotation.id]);

  return (
    <aside className="text-properties glass-panel" aria-label="Text properties">
      <div className="properties-header">
        <div className="flex items-center gap-2"><span className="properties-icon"><CaseSensitive size={16} /></span><div><p className="text-[11px] font-semibold text-slate-200">{annotation.sourceText ? "Replace existing text" : "Text properties"}</p><p className="mt-0.5 text-[9px] text-slate-500">Page {annotation.pageIndex + 1}</p></div></div>
        <button onClick={onClose} className="focus-ring properties-close" aria-label="Close properties"><X size={15} /></button>
      </div>
      <label className="property-label" htmlFor="annotation-copy">Text</label>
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
      <div className="flex justify-between text-[9px] text-slate-600"><span>{annotation.sourceText ? "Replacement text" : "New text overlay"}</span><span>{annotation.text.length}/{maxTextLength}</span></div>

      {annotation.sourceText && <div className="source-text-preview"><span>Original text</span><p>{annotation.sourceText}</p></div>}
      {annotation.sourceText && <p className="property-note">The replacement approximates the source style. Font, spacing, and ink color may differ; review the page before exporting.</p>}

      <div className="property-divider" />
      <label className="property-label" htmlFor="annotation-font">Font family</label>
      <select
        id="annotation-font"
        value={annotation.fontFamily}
        onFocus={onEditStart}
        onChange={(event) => onChange({ fontFamily: event.target.value as TextAnnotation["fontFamily"] })}
        onBlur={onEditEnd}
        className="property-select focus-ring"
      >
        <option value="Helvetica">Helvetica</option>
        <option value="TimesRoman">Times Roman</option>
        <option value="Courier">Courier</option>
      </select>
      <div className="format-toggle-row">
        <button type="button" aria-label="Bold" aria-pressed={annotation.bold} onClick={() => { onEditStart(); onChange({ bold: !annotation.bold }); onEditEnd(); }} className={`focus-ring format-toggle ${annotation.bold ? "format-toggle-active" : ""}`}><Bold size={15} /><span>Bold</span></button>
        <button type="button" aria-label="Italic" aria-pressed={annotation.italic} onClick={() => { onEditStart(); onChange({ italic: !annotation.italic }); onEditEnd(); }} className={`focus-ring format-toggle ${annotation.italic ? "format-toggle-active" : ""}`}><Italic size={15} /><span>Italic</span></button>
      </div>

      <div className="property-divider" />
      <div className="flex items-center justify-between"><label className="property-label !mb-0" htmlFor="annotation-size"><span className="inline-flex items-center gap-1.5"><AlignLeft size={12} /> Font size</span></label><span className="property-value">{annotation.fontSize} pt</span></div>
      <input
        id="annotation-size"
        type="range"
        min="8"
        max="72"
        step="1"
        value={annotation.fontSize}
        onPointerDown={onEditStart}
        onChange={(event) => onChange({ fontSize: Number(event.target.value) })}
        onPointerUp={onEditEnd}
        onBlur={onEditEnd}
        className="property-range"
      />
      <div className="property-range-labels"><span>8 pt</span><span>72 pt</span></div>

      <div className="property-divider" />
      <label className="property-label" htmlFor="annotation-color">Text color</label>
      <div className="color-property-row">
        <span className="color-preview" style={{ backgroundColor: annotation.color }} />
        <input id="annotation-color" type="color" value={annotation.color} onFocus={onEditStart} onChange={(event) => onChange({ color: event.target.value })} onBlur={onEditEnd} className="property-color focus-ring" />
        <span className="property-value uppercase">{annotation.color}</span>
      </div>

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
      <button onClick={onDelete} className="focus-ring delete-annotation-button"><Trash2 size={14} /> Delete text</button>
    </aside>
  );
}
