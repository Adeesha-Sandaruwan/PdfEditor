import type { AddedElement, DesignDraft, DesignElement, DesignTemplate, SavedDesign } from "./types";
const kinds = ["rectangle","circle","line","star","check","mail","plus"];
const backgrounds = ["default","solid","gradient","dots","geometric"];
export const isColor = (v:unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export const clamp = (v:number,min:number,max:number) => Math.min(max,Math.max(min,v));
export function createDraft(templateId:string):DesignDraft { return {templateId,accent:"#6d28d9",background:"default",paperColor:"#ffffff",secondaryColor:"#e4d9fa",text:{},added:[]}; }
export function resolveColor(color:string,accent:string) { return color === "accent" ? accent : color; }
function mix(a:string,b:string,p:number) { const c=(s:string,i:number)=>parseInt(s.slice(i,i+2),16); return "#"+[1,3,5].map(i=>Math.round(c(a,i)*(1-p)+c(b,i)*p).toString(16).padStart(2,"0")).join(""); }
export function composeDesign(template:DesignTemplate,draft:DesignDraft):DesignElement[] {
  const result:DesignElement[]=[];
  const rect=(x:number,y:number,width:number,height:number,color:string)=>result.push({type:"rectangle",x,y,width,height,color});
  const line=(x:number,y:number,x2:number,y2:number,thickness:number,color:string)=>result.push({type:"line",x,y,x2,y2,thickness,color});
  const circle=(x:number,y:number,radius:number,color:string)=>result.push({type:"circle",x,y,radius,color});
  const p=template.paper??{x:0,y:0,width:template.width,height:template.height,after:0};
  rect(0,0,template.width,template.height,template.background);
  function paper() {
    const {x,y,width:w,height:h}=p;
    const a=draft.paperColor,b=draft.secondaryColor;
    rect(x,y,w,h,draft.background==="default"?template.background:a);
    if(draft.background==="gradient") {
      for(let i=0;i<64;i++) rect(x,y+h*i/64,w,h/64,mix(a,b,i/63));
    } else if(draft.background==="dots") {
      for(let yy=y+16;yy<=y+h-8;yy+=32) for(let xx=x+16;xx<=x+w-8;xx+=32) circle(xx,yy,2,b);
    } else if(draft.background==="geometric") {
      rect(x,y,w,18,b); rect(x,y+h-18,w,18,b); rect(x,y,10,h,b); rect(x+w-10,y,10,h,b);
    }
  }
  for(let i=0;i<=template.elements.length;i++) {
    if(i===p.after) paper();
    const e=template.elements[i]; if(!e) continue;
    const color=resolveColor(e.color,draft.accent);
    result.push(e.type==="text"?{...e,color,text:draft.text[String(i)]??e.text}:{...e,color});
  }
  for(const item of draft.added) {
    const s=clamp(item.size,12,120), x=clamp(item.x,0,100)/100*(template.width-s), y=clamp(item.y,0,100)/100*(template.height-s), c=item.color;
    const stroke=Math.max(1,s*.055), pad=stroke;
    const point=(a:number,b:number)=>[x+pad+a*(s-2*pad),y+pad+b*(s-2*pad)] as const;
    const path=(coords:number[][],closed=false)=>{const pairs=closed?[...coords,coords[0]]:coords; for(let i=1;i<pairs.length;i++){const a=point(pairs[i-1][0],pairs[i-1][1]),b=point(pairs[i][0],pairs[i][1]);line(...a,...b,stroke,c);}};
    switch(item.kind) {
      case "rectangle": rect(x,y,s,s*.65,c); break;
      case "circle": circle(x+s/2,y+s/2,s/2,c); break;
      case "line": path([[0,.5],[1,.5]]); break;
      case "plus": path([[.5,0],[.5,1]]);path([[0,.5],[1,.5]]);break;
      case "check": path([[.1,.52],[.4,.85],[.9,.15]]);break;
      case "mail": path([[.05,.18],[.95,.18],[.95,.82],[.05,.82]],true);path([[.05,.18],[.5,.57],[.95,.18]]);break;
      case "star": path(Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2===0?.48:.21;return [.5+Math.cos(a)*r,.5+Math.sin(a)*r];}),true);break;
    }
  }
  return result;
}
function object(v:unknown):v is Record<string,unknown>{return v!==null&&typeof v==="object"&&!Array.isArray(v);}
function validAdded(v:unknown):v is AddedElement {return object(v)&&typeof v.id==="string"&&v.id.length<=100&&typeof v.kind==="string"&&kinds.includes(v.kind)&&isColor(v.color)&&typeof v.x==="number"&&v.x>=0&&v.x<=100&&typeof v.y==="number"&&v.y>=0&&v.y<=100&&typeof v.size==="number"&&v.size>=12&&v.size<=120;}
export function parseSaved(raw:string,templateIds:readonly string[]):SavedDesign[]{
  try { const parsed:unknown=JSON.parse(raw);if(!Array.isArray(parsed))return [];
    return parsed.filter((v:unknown):v is SavedDesign=>{
      if(!object(v)||typeof v.id!=="string"||v.id.length>100||typeof v.name!=="string"||v.name.length>80||!object(v.draft))return false;
      const d=v.draft;
      return typeof d.templateId==="string"&&templateIds.includes(d.templateId)&&isColor(d.accent)&&isColor(d.paperColor)&&isColor(d.secondaryColor)&&typeof d.background==="string"&&backgrounds.includes(d.background)&&object(d.text)&&Object.keys(d.text).length<=100&&Object.entries(d.text).every(([k,t])=>/^\d+$/.test(k)&&typeof t==="string"&&t.length<=200)&&Array.isArray(d.added)&&d.added.length<=30&&d.added.every(validAdded)&&new Set(d.added.map(e=>e.id)).size===d.added.length;
    }).slice(0,12);
  }catch{return [];}
}
