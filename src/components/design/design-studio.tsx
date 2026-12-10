"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Download, FilePlus2, LayoutTemplate, Search, Save, Trash2, Plus } from "lucide-react";
import { templates } from "@/lib/design/templates";
import { composeDesign, createDraft, parseSaved } from "@/lib/design/composition";
import { createTemplatePdf } from "@/lib/design/template-engine";
import { backgroundKinds, elementKinds } from "@/lib/design/types";
import type { AddedElement, DesignDraft, DesignTemplate, ElementKind, SavedDesign } from "@/lib/design/types";
import { downloadPdf } from "@/lib/pdf/download-pdf";

const storageKey = "egotech-design-studio-v2";
const storageEvent = "egotech-design-storage";
const templateIds = templates.map(t => t.id);
const categories = ["All", "Resume", "Business", "Report", "Certificate", "Marketing", "Education", "Personal", "Food"];
const accents = ["#6d28d9", "#2563eb", "#047857", "#be185d", "#172033", "#b45309"];
const control = "w-full rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-violet-500";
const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-current/20 px-3 py-2 text-sm transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:opacity-40";
const primary = `${button} border-transparent bg-violet-700 text-white`;
type DesignStudioProps = { onUseTemplate?: (file: File) => void; onClose?: () => void };
function subscribe(notify:()=>void){window.addEventListener("storage",notify);window.addEventListener(storageEvent,notify);return()=>{window.removeEventListener("storage",notify);window.removeEventListener(storageEvent,notify);};}
function readSaved(){try{return localStorage.getItem(storageKey)??"[]";}catch{return "[]";}}
function readTheme(){try{return localStorage.getItem("egotech-pdf-theme")==="light"?"light":"dark";}catch{return "dark";}}
function writeSaved(items:SavedDesign[]){localStorage.setItem(storageKey,JSON.stringify(items));window.dispatchEvent(new Event(storageEvent));}

function Preview({template,draft}:{template:DesignTemplate;draft:DesignDraft}){
  const elements=composeDesign(template,draft);
  return <svg viewBox={`0 0 ${template.width} ${template.height}`} role="img" aria-label={`${template.name} preview`} className="block h-auto max-h-[650px] w-full" style={{overflow:"hidden"}}>
    {elements.map((e,i)=>{
      switch(e.type){
        case "rectangle":return <rect key={i} x={e.x} y={e.y} width={e.width} height={e.height} fill={e.color}/>;
        case "circle":return <circle key={i} cx={e.x} cy={e.y} r={e.radius} fill={e.color}/>;
        case "line":return <line key={i} x1={e.x} y1={e.y} x2={e.x2} y2={e.y2} stroke={e.color} strokeWidth={e.thickness}/>;
        case "text":return <text key={i} x={e.x} y={e.y} fill={e.color} fontSize={e.fontSize} fontWeight={e.bold?700:400} fontFamily="Helvetica, Arial, sans-serif">{e.text}</text>;
      }
    })}
  </svg>;
}

export default function DesignStudio({onUseTemplate,onClose}:DesignStudioProps){
  const theme=useSyncExternalStore(subscribe,readTheme,()=>"dark");
  const rawSaved=useSyncExternalStore(subscribe,readSaved,()=>"[]");
  const saved=useMemo(()=>parseSaved(rawSaved,templateIds),[rawSaved]);
  const [draft,setDraft]=useState<DesignDraft>(()=>createDraft(templates[0].id));
  const [category,setCategory]=useState("All");
  const [view,setView]=useState<"library"|"editor">("library");
  const [search,setSearch]=useState("");
  const [tab,setTab]=useState<"background"|"elements"|"text"|"saved">("background");
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [name,setName]=useState("");
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const [error,setError]=useState("");
  const template=templates.find(t=>t.id===draft.templateId)??templates[0];
  const selected=draft.added.find(e=>e.id===selectedId);
  const filtered=templates.filter(t=>(category==="All"||t.category===category)&&`${t.name} ${t.description}`.toLowerCase().includes(search.trim().toLowerCase()));
  const panel=theme==="light"?"border-slate-200 bg-white":"border-white/10 bg-white/5";
  const muted=theme==="light"?"text-slate-600":"text-zinc-400";
  const field=theme==="light"?"bg-white text-slate-900":"bg-[#242431] text-white";
  const surface=`rounded-2xl border p-4 md:p-5 ${panel}`;
  function update(patch:Partial<DesignDraft>){setDraft(d=>({...d,...patch}));setStatus("");setError("");}
  function choose(t:DesignTemplate){if(t.id!==draft.templateId&&(Object.keys(draft.text).length||draft.added.length||draft.background!=="default"||draft.accent!=="#6d28d9")&&!window.confirm("Switch templates and discard the current unsaved changes?"))return;if(t.id!==draft.templateId){setDraft(createDraft(t.id));setSelectedId(null);setName("");setStatus("");setError("");}setView("editor");}
  function add(kind:ElementKind){if(draft.added.length>=30){setError("A design supports up to 30 added elements.");return;}const item:AddedElement={id:crypto.randomUUID(),kind,x:45,y:65,size:48,color:draft.accent};update({added:[...draft.added,item]});setSelectedId(item.id);}
  function editElement(patch:Partial<AddedElement>){if(!selected)return;update({added:draft.added.map(e=>e.id===selected.id?{...e,...patch}:e)});}
  function save(){const title=name.trim();if(!title){setError("Enter a name for the design.");return;}if(saved.length>=12){setError("You can save up to 12 designs. Delete one first.");return;}try{writeSaved([...saved,{id:crypto.randomUUID(),name:title,draft}]);setStatus("Design saved on this browser.");setError("");}catch{setError("Unable to save. Browser storage may be blocked or full.");}}
  function load(item:SavedDesign){if(!window.confirm("Replace the current design with this saved copy?"))return;setDraft(item.draft);setName(item.name);setSelectedId(null);setStatus("Saved design loaded.");setError("");}
  function remove(item:SavedDesign){if(!window.confirm(`Delete ${item.name}?`))return;try{writeSaved(saved.filter(x=>x.id!==item.id));setStatus("Saved design deleted.");setError("");}catch{setError("Unable to delete saved design.");}}
  async function exportPdf(){if(busy)return;setBusy(true);setError("");setStatus("");try{const bytes=await createTemplatePdf(template,draft);downloadPdf(bytes,`${template.id}.pdf`);setStatus("PDF download started.");}catch(e){setError(e instanceof Error?e.message:"Unable to generate PDF.");}finally{setBusy(false);}}
  async function useTemplate(){if(busy||!onUseTemplate)return;setBusy(true);setError("");setStatus("");try{const bytes=await createTemplatePdf(template,draft);const safeName=template.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"designed-document";onUseTemplate(new File([bytes.buffer as ArrayBuffer],`${safeName}.pdf`,{type:"application/pdf"}));}catch(e){setError(e instanceof Error?e.message:"Unable to open this template in the workspace.");}finally{setBusy(false);}}
  return <main className={`design-studio-view min-h-dvh p-4 md:p-8 ${theme==="light"?"bg-slate-100 text-slate-900":"bg-[#101018] text-white"}`}>
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div className="design-studio-breadcrumb">{view === "editor" ? <button type="button" onClick={() => setView("library")} className={button}><ArrowLeft size={16}/> All templates</button> : onClose ? <button type="button" onClick={onClose} className={button}><ArrowLeft size={16}/> Back to Workspace</button> : <Link href="/workspace" prefetch={false} className={button}><ArrowLeft size={16}/> Back to Workspace</Link>}<span>Design Studio <i>/</i> {view === "library" ? "Templates" : template.name}</span></div>
      <header className="design-studio-heading"><div className="design-studio-heading-icon"><LayoutTemplate size={22}/></div><div><p className="text-xs font-semibold tracking-widest text-violet-500">EGOTECH PDF STUDIO</p><h1>{view === "library" ? "Find your starting point." : template.name}</h1><p className={muted}>{view === "library" ? "Choose a polished layout, then make it your own." : "Personalize your page and open it in the editor when it is ready."}</p></div>{view === "editor" && <div className="design-studio-heading-actions"><button type="button" className={button} onClick={() => { if(window.confirm("Reset this design?")){setDraft(createDraft(template.id));setSelectedId(null);setError("");setStatus("");} }}>Reset</button></div>}</header>
      {view === "library" ? <section className="design-studio-browse" aria-label="Template library">
          <div className="design-studio-filterbar"><div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-3"/><input type="search" aria-label="Search templates" className={`${control} pl-9`} placeholder="Search resumes, invoices, reports…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="design-studio-categories">{categories.map(c=><motion.button key={c} type="button" whileHover={{y:-1}} whileTap={{scale:.97}} aria-pressed={category===c} className={category===c?primary:button} onClick={()=>setCategory(c)}>{c}</motion.button>)}</div><p className={muted}>{filtered.length} ready-to-use designs</p></div>
          <div className="design-studio-template-grid">{filtered.map((t,index)=><motion.button type="button" key={t.id} whileHover={{y:-5}} whileTap={{scale:.985}} aria-pressed={t.id===template.id} onClick={()=>choose(t)} className={`design-template-tile ${t.id===template.id?"is-selected":""}`}><span className="design-template-tile-art"><span className="design-template-index">{String(index+1).padStart(2,"0")}</span><Preview template={t} draft={{...createDraft(t.id),accent:draft.accent}}/><span className="design-template-tile-cta">Customize this layout <ArrowRight size={14}/></span></span><span className="design-template-tile-copy"><strong>{t.name}</strong><small>{t.category} <i/> {t.width>t.height?"Landscape":"Portrait"}</small></span></motion.button>)}</div>
          {!filtered.length&&<div className="design-studio-no-results">No matching layouts. Try a different search or category.</div>}
        </section> : <div className="design-studio-editor">
        <section className={`design-studio-preview ${surface} min-w-0 space-y-4 xl:self-start`} aria-label="Design preview">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold">Live preview</h2><p className={`text-xs ${muted}`}>A4 · {template.width>template.height?"Landscape":"Portrait"}</p></div><span className="design-studio-live-badge"><i/> Live design</span></div>
          <div className="mx-auto max-w-[700px] rounded-lg bg-slate-500/15 p-3 md:p-5"><Preview template={template} draft={draft}/></div>
          <p className={`text-xs ${muted}`}>Preview uses the same design geometry as the PDF. Font rendering may differ slightly. Added elements are drawn above template content.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {onUseTemplate&&<motion.button type="button" whileHover={{y:-2,scale:1.01}} whileTap={{scale:.98}} className={`${primary} template-use-button w-full`} onClick={()=>void useTemplate()} disabled={busy}><FilePlus2 size={18}/>{busy?"Opening template…":"Use this template"}</motion.button>}
            <motion.button type="button" whileHover={{y:-1}} whileTap={{scale:.98}} className={`${button} w-full ${onUseTemplate?"":"col-span-full"}`} onClick={()=>void exportPdf()} disabled={busy}><Download size={18}/>{busy?"Generating PDF...":"Download PDF"}</motion.button>
          </div>
          {status&&<p role="status" className="text-sm text-emerald-600">{status}</p>}{error&&<p role="alert" className={`text-sm ${theme==="light"?"text-red-700":"text-red-300"}`}>{error}</p>}
        </section>
        <aside className={`design-studio-customize ${surface} min-w-0 space-y-5 xl:self-start`} aria-label="Design customization">
          <h2 className="text-lg font-semibold">Customize</h2>
          <div className="space-y-2"><h3 className="text-sm font-medium">Accent color</h3><div className="flex flex-wrap gap-2">{accents.map(c=><button type="button" key={c} aria-label={`Accent ${c}`} aria-pressed={draft.accent===c} onClick={()=>update({accent:c})} className={`h-9 w-9 rounded-full border border-current/20 ${draft.accent===c?"ring-2 ring-violet-500 ring-offset-2":""}`} style={{backgroundColor:c}}/>)}</div><label className="flex items-center gap-3 text-sm"><input type="color" value={draft.accent} onChange={e=>update({accent:e.target.value})} className="h-9 w-12 cursor-pointer"/> Custom accent</label></div>
          <div className="grid grid-cols-2 gap-2">{([ ["background","Backgrounds"],["elements","Elements"],["text","Edit text"],["saved","My designs"] ] as const).map(([key,label])=><button type="button" key={key} aria-pressed={tab===key} className={tab===key?primary:button} onClick={()=>setTab(key)}>{label}</button>)}</div>
          {tab==="background"&&<section className="space-y-4"><label className="block space-y-2 text-sm"><span>Background style</span><select className={`${control} ${field}`} value={draft.background} onChange={e=>update({background:e.target.value as DesignDraft["background"]})}>{backgroundKinds.map(k=><option key={k} value={k}>{k}</option>)}</select></label><div className="grid grid-cols-2 gap-2"><label className="space-y-1 text-xs"><span>Paper color</span><input type="color" disabled={draft.background==="default"} value={draft.paperColor} onChange={e=>update({paperColor:e.target.value})} className="block h-10 w-full"/></label><label className="space-y-1 text-xs"><span>Secondary color</span><input type="color" disabled={draft.background==="default"||draft.background==="solid"} value={draft.secondaryColor} onChange={e=>update({secondaryColor:e.target.value})} className="block h-10 w-full"/></label></div><p className={`text-xs ${muted}`}>Backgrounds appear behind template content. Choose pale colors to keep text readable.</p></section>}
          {tab==="elements"&&<section className="space-y-4"><div className="grid grid-cols-2 gap-2">{elementKinds.map(kind=><button type="button" className={button} key={kind} onClick={()=>add(kind)}><Plus size={14}/>{kind}</button>)}</div><label className="block space-y-2 text-sm"><span>Selected element ({draft.added.length}/30)</span><select className={`${control} ${field}`} value={selectedId??""} onChange={e=>setSelectedId(e.target.value||null)}><option value="">Choose an element</option>{draft.added.map((e,i)=><option key={e.id} value={e.id}>{i+1}. {e.kind}</option>)}</select></label>{selected&&<div className="space-y-3">{([ ["x","Horizontal position",0,100],["y","Vertical position",0,100],["size","Size (pt)",12,120] ] as const).map(([key,label,min,max])=><label key={key} className="block space-y-1 text-sm"><span className="flex justify-between">{label}<span>{selected[key]}</span></span><input type="range" min={min} max={max} value={selected[key]} onChange={e=>editElement({[key]:Number(e.target.value)})} className="w-full accent-violet-500"/></label>)}<label className="flex items-center gap-2 text-sm"><input type="color" className="h-9 w-12" value={selected.color} onChange={e=>editElement({color:e.target.value})}/>Element color</label><button type="button" className={`${button} w-full`} onClick={()=>{update({added:draft.added.filter(e=>e.id!==selected.id)});setSelectedId(null);}}><Trash2 size={16}/>Remove element</button></div>}</section>}
          {tab==="text"&&<section className="max-h-[520px] space-y-3 overflow-auto pr-1"><p className={`text-xs ${muted}`}>Edit the template placeholders. Use supported Latin text and keep each line short.</p>{template.elements.map((e,i)=>e.type==="text"?<label className="block space-y-1" key={i}><span className={`text-xs ${muted}`}>{e.text}</span><input className={control} maxLength={200} value={draft.text[String(i)]??e.text} onChange={ev=>update({text:{...draft.text,[String(i)]:ev.target.value}})}/></label>:null)}</section>}
          {tab==="saved"&&<section className="space-y-3"><label className="block space-y-2 text-sm"><span>Design name</span><input className={control} value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder="My custom design"/></label><button type="button" className={`${primary} w-full`} onClick={save}><Save size={16}/>Save a copy</button><p className={`text-xs ${muted}`}>Saved in this browser only. Clearing site data removes saved designs. Do not save sensitive text on a shared device.</p><p className="text-sm font-medium">Saved designs ({saved.length}/12)</p>{saved.map(item=><div key={item.id} className="flex items-center gap-2 rounded-lg border border-current/15 p-2"><button type="button" className="min-w-0 flex-1 break-words text-left text-sm underline-offset-2 hover:underline" onClick={()=>load(item)}>{item.name}</button><button type="button" aria-label={`Delete ${item.name}`} className={button} onClick={()=>remove(item)}><Trash2 size={16}/></button></div>)}{!saved.length&&<p className={`text-sm ${muted}`}>No saved designs yet.</p>}</section>}
        </aside>
      </div>}
      <footer className={`text-center text-xs ${muted}`}>EgoTECH Design Studio · Local browser processing · PDF download</footer>
    </div>
  </main>;
}
