import type { DesignDraft, DesignTemplate } from "./types";
import { composeDesign, createDraft, isColor } from "./composition";
export { resolveColor } from "./composition";
export async function createTemplatePdf(template:DesignTemplate, draftOrAccent:DesignDraft|string=createDraft(template.id)):Promise<Uint8Array>{
  const draft=typeof draftOrAccent==="string"?{...createDraft(template.id),accent:draftOrAccent}:draftOrAccent;
  const { PDFDocument, StandardFonts, rgb }=await import("pdf-lib");
  const pdf=await PDFDocument.create();
  const page=pdf.addPage([template.width,template.height]);
  const regular=await pdf.embedFont(StandardFonts.Helvetica), bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  function color(hex:string){if(!isColor(hex))throw new Error("Invalid design color.");return rgb(parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255);}
  for(const e of composeDesign(template,draft)){
    const c=color(e.color);
    switch(e.type){
      case "rectangle":page.drawRectangle({x:e.x,y:template.height-e.y-e.height,width:e.width,height:e.height,color:c});break;
      case "circle":page.drawCircle({x:e.x,y:template.height-e.y,size:e.radius,color:c});break;
      case "line":page.drawLine({start:{x:e.x,y:template.height-e.y},end:{x:e.x2,y:template.height-e.y2},thickness:e.thickness,color:c});break;
      case "text":{
        if(!e.text)break;
        const font=e.bold?bold:regular;
        let width:number;
        try{width=font.widthOfTextAtSize(e.text,e.fontSize);}catch{throw new Error("This template font cannot export some characters. Use supported Latin text for now.");}
        if(/[\r\n]/.test(e.text)||e.x+width>template.width-4)throw new Error(`Text does not fit on the page: ${e.text.slice(0,40)}. Shorten it and try again.`);
        page.drawText(e.text,{x:e.x,y:template.height-e.y,size:e.fontSize,font,color:c});break;
      }
    }
  }
  pdf.setTitle(template.name);pdf.setCreator("EgoTECH Design Studio");pdf.setSubject("Reusable PDF design template");
  return pdf.save({useObjectStreams:true});
}
