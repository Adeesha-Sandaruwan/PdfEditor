import type { DesignTemplate, DesignRectangle, DesignText } from "./types";
const W = 595.28, H = 841.89;
const ink = "#172033", muted = "#475569", white = "#ffffff";
const r = (x:number,y:number,width:number,height:number,color:string): DesignRectangle => ({type:"rectangle",x,y,width,height,color});
const t = (x:number,y:number,text:string,fontSize:number,color=ink,bold=false): DesignText => ({type:"text",x,y,text,fontSize,color,bold});
export const templates: DesignTemplate[] = [
  {id:"modern-resume", name:"Modern Resume", description:"A professional two-column resume.", category:"Resume", width:W,height:H,background:white,elements:[
    r(0,0,180,H,"accent"), t(22,70,"CONTACT",15,white,true), t(22,100,"hello@example.com",11,white), t(22,160,"SKILLS",15,white,true), t(22,190,"Communication",12,white), t(22,215,"Project Management",12,white), t(210,75,"ALEX MORGAN",30,ink,true),t(210,105,"Creative Professional",16,"accent"),r(210,125,340,3,"accent"), t(210,175,"PROFILE",18,"accent",true),t(210,210,"A motivated and creative professional.",12,muted),t(210,290,"EXPERIENCE",18,"accent",true),t(210,325,"Job Title - Company Name",14),t(210,440,"EDUCATION",18,"accent",true),t(210,475,"Degree - University Name",14),t(210,795,"References available on request",11,muted)
  ]},
  {id:"business-report",name:"Business Report",description:"A clean corporate report design.",category:"Report",width:W,height:H,background:white,elements:[
    r(0,0,W,260,"accent"),t(45,70,"COMPANY NAME",15,white),t(45,150,"BUSINESS REPORT",38,white,true),t(45,195,"Annual Performance Overview",18,white),t(45,325,"Executive Summary",23,"accent",true),t(45,365,"Enter your report summary here.",14,muted),r(45,450,505,160,"#f1f5f9"),t(65,490,"KEY OBJECTIVES",18,"accent",true),t(65,530,"01. Add your business objectives.",13,muted),t(65,560,"02. Add your performance targets.",13,muted),r(0,815,W,26.89,"accent")
  ]},
  {id:"achievement-certificate",name:"Achievement Certificate",description:"An elegant landscape certificate.",category:"Certificate",width:H,height:W,background:"#fffdf6",paper:{x:28,y:28,width:H-56,height:W-56,after:2},elements:[
    r(18,18,H-36,W-36,"accent"),r(25,25,H-50,W-50,"#b89b54"),t(240,135,"CERTIFICATE",48,"accent",true),t(325,175,"OF ACHIEVEMENT",18,muted),t(300,245,"PROUDLY PRESENTED TO",15,"#64748b"),t(295,310,"Alex Morgan",40,ink,true),r(180,335,480,2,"#b89b54"),t(220,385,"In recognition of outstanding achievement.",19,muted),r(100,490,190,1,"#64748b"),r(550,490,190,1,"#64748b"),t(165,515,"Date",14,muted),t(610,515,"Signature",14,muted)
  ]},
  {id:"modern-invoice",name:"Modern Invoice",description:"A reusable invoice with sample line items.",category:"Business",width:W,height:H,background:white,elements:[
    r(0,0,W,12,"accent"),t(42,75,"INVOICE",36,"accent",true),t(42,108,"Your Company",18,ink,true),t(42,130,"billing@example.com",12,muted),t(375,75,"INV-001",18,ink,true),t(375,105,"Date: DD/MM/YYYY",12,muted),t(42,205,"BILL TO",14,"accent",true),t(42,232,"Client Name",15),t(42,255,"Client address",12,muted),r(42,300,511,36,"accent"),t(55,323,"DESCRIPTION",12,white,true),t(390,323,"QTY",12,white,true),t(470,323,"AMOUNT",12,white,true),t(55,371,"Service or product",14),t(400,371,"1",14),t(470,371,"0.00",14),r(42,391,511,1,"#cbd5e1"),t(55,426,"Additional service",14),t(400,426,"1",14),t(470,426,"0.00",14),r(42,447,511,1,"#cbd5e1"),t(360,505,"TOTAL",19,"accent",true),t(470,505,"0.00",19,ink,true),t(42,700,"Payment terms: enter your terms here.",12,muted),t(42,760,"Thank you for your business!",17,"accent",true)
  ]},
  {id:"business-letterhead",name:"Business Letterhead",description:"A minimal professional correspondence page.",category:"Business",width:W,height:H,background:white,elements:[
    r(0,0,W,12,"accent"),t(45,75,"YOUR COMPANY",30,"accent",true),t(45,100,"Address | Phone | Email",12,muted),r(45,125,505,2,"accent"),t(45,195,"Date: DD/MM/YYYY",13,muted),t(45,250,"Dear Recipient,",16),t(45,295,"Write your letter here.",15),t(45,590,"Kind regards,",15),t(45,630,"Your Name",17,ink,true),r(45,760,505,1,"accent"),t(45,790,"www.example.com",12,muted),r(0,825,W,16.89,"accent")
  ]},
  {id:"event-flyer",name:"Event Flyer",description:"A bold promotional layout for events.",category:"Marketing",width:W,height:H,background:white,elements:[
    r(0,0,W,240,"accent"),t(40,70,"SAVE THE DATE",17,white,true),t(40,135,"YOUR NEXT",50,white,true),t(40,195,"BIG EVENT",50,white,true),t(40,310,"Join us for something special.",26,ink,true),t(40,365,"DATE / TIME",16,"accent",true),t(40,395,"DD Month YYYY | 10:00 AM",17),t(40,460,"LOCATION",16,"accent",true),t(40,490,"Your event venue",17),r(40,620,515,88,"accent"),t(65,672,"REGISTER NOW",30,white,true),t(40,775,"More information: www.example.com",14,muted)
  ]}
];
