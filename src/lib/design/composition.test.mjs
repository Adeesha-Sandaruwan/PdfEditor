import test from "node:test";
import assert from "node:assert/strict";
import { composeDesign, createDraft, parseSaved } from "./composition.ts";
import { templates } from "./templates.ts";

test("all six templates produce valid geometry and resolved colors",()=>{
  assert.ok(templates.length >= 6);
  for(const t of templates){const list=composeDesign(t,createDraft(t.id));assert.ok(list.length>0);assert.ok(list.every(e=>/^#[0-9a-f]{6}$/i.test(e.color)));assert.equal(list[0].width,t.width);}
});
test("certificate custom paper stays inside its border",()=>{
  const t=templates.find(t=>t.category==="Certificate");const d={...createDraft(t.id),background:"solid",paperColor:"#abcdef"};const list=composeDesign(t,d);assert.equal(list[3].color,"#abcdef");assert.equal(list[3].x,28);assert.equal(list[3].width,t.width-56);
});
test("gradient renders from first to last selected color",()=>{
  const t=templates[0],d={...createDraft(t.id),background:"gradient",paperColor:"#000000",secondaryColor:"#ffffff"};const list=composeDesign(t,d);assert.equal(list[2].color,"#000000");assert.equal(list[65].color,"#ffffff");
});
test("text edits do not mutate reusable template",()=>{
  const t=templates[0],i=t.elements.findIndex(e=>e.type==="text"),original=t.elements[i].text;const list=composeDesign(t,{...createDraft(t.id),text:{[i]:"New text"}});assert.ok(list.some(e=>e.type==="text"&&e.text==="New text"));assert.equal(t.elements[i].text,original);
});
test("all added elements render inside the page at maximum positions",()=>{
  const t=templates[0],base=createDraft(t.id),kinds=["rectangle","circle","line","star","check","mail","plus"];
  for(const kind of kinds){const out=composeDesign(t,{...base,added:[{id:kind,kind,x:100,y:100,size:120,color:"#ff0000"}]}).filter(e=>e.color==="#ff0000");assert.ok(out.length>0);for(const e of out){assert.ok(e.x>=0&&e.x<=t.width&&e.y>=0&&e.y<=t.height);if(e.type==="rectangle")assert.ok(e.x+e.width<=t.width&&e.y+e.height<=t.height);if(e.type==="circle")assert.ok(e.x+e.radius<=t.width&&e.y+e.radius<=t.height);if(e.type==="line")assert.ok(e.x2<=t.width&&e.y2<=t.height);}}
});
test("saved design round trip and rejects malformed entries",()=>{
  const d=createDraft(templates[0].id),valid={id:"a",name:"Example",draft:d},bad={...valid,id:"b",draft:{...d,accent:"invalid"}};assert.deepEqual(parseSaved(JSON.stringify([valid,bad]),templates.map(t=>t.id)),[valid]);assert.deepEqual(parseSaved("bad json",[d.templateId]),[]);
});
