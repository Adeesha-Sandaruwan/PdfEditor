import { ArrowDownRight, CaseSensitive, Circle, Highlighter, ImagePlus, Link2, MessageSquareText, MousePointer2, PenLine, Replace, Ruler, Square, Stamp, Waypoints } from "lucide-react";
import type { PdfEditorTool } from "@/lib/pdf/types";

const toolOptions: { tool: PdfEditorTool; label: string; hint: string; icon: typeof MousePointer2 }[] = [
  { tool: "select", label: "Select", hint: "Move or edit an object", icon: MousePointer2 },
  { tool: "text", label: "Text", hint: "Place searchable text", icon: CaseSensitive },
  { tool: "replace", label: "Replace", hint: "Visually replace a text run", icon: Replace },
  { tool: "highlight", label: "Highlight", hint: "Mark an area on the page", icon: Highlighter },
  { tool: "ink", label: "Draw", hint: "Write or sketch freehand", icon: PenLine },
  { tool: "note", label: "Note", hint: "Add a note to the page", icon: MessageSquareText },
  { tool: "stamp", label: "Stamp", hint: "Add a review stamp", icon: Stamp },
  { tool: "rectangle", label: "Rectangle", hint: "Outline a region", icon: Square },
  { tool: "ellipse", label: "Ellipse", hint: "Mark a circular region", icon: Circle },
  { tool: "line", label: "Line", hint: "Draw a straight line", icon: Waypoints },
  { tool: "arrow", label: "Arrow", hint: "Point to a detail", icon: ArrowDownRight },
  { tool: "link", label: "Link", hint: "Add a clickable web link", icon: Link2 },
];

export function AnnotationToolTray({ activeTool, onSelectTool, onChooseImage, rulersEnabled, onToggleRulers }: { activeTool: PdfEditorTool; onSelectTool: (tool: PdfEditorTool) => void; onChooseImage: () => void; rulersEnabled: boolean; onToggleRulers: () => void }) {
  return (
    <section className="annotation-tool-tray" aria-label="Annotation tools">
      <div className="annotation-tool-tray-heading"><div><h2>Annotate your PDF</h2><p>Choose a tool, then place it on the page. Changes remain editable in this workspace.</p><small className="annotation-tool-scroll-hint">Swipe or scroll sideways to see every tool</small></div><div className="annotation-tray-actions"><button type="button" className={`focus-ring annotation-image-tool ${rulersEnabled ? "annotation-ruler-active" : ""}`} onClick={onToggleRulers} aria-pressed={rulersEnabled} title="Show rulers and drag guides onto the page"><Ruler size={15} /><span>{rulersEnabled ? "Hide rulers" : "Rulers"}</span></button><button type="button" className="focus-ring annotation-image-tool" onClick={onChooseImage}><ImagePlus size={15} /><span>Add image</span></button></div></div>
      <div className="annotation-tool-grid" role="region" aria-label="Scrollable annotation tools" tabIndex={0}>
        {toolOptions.map(({ tool, label, hint, icon: Icon }) => <button key={tool} type="button" className={`focus-ring annotation-tool-option ${activeTool === tool ? "annotation-tool-option-active" : ""}`} onClick={() => onSelectTool(tool)} aria-pressed={activeTool === tool}><Icon size={16} /><span>{label}</span><small>{hint}</small></button>)}
      </div>
      {activeTool === "replace" && <p className="annotation-tool-warning" role="note">Visual replacement only. The original PDF text remains underneath and can be recovered; this is not secure redaction.</p>}
    </section>
  );
}
