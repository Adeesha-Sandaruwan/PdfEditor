"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MotionConfig, motion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, FileCheck2, FilePlus2, FileText, Files, Highlighter, LockKeyhole, Menu, MousePointer2, PenLine, Play, ShieldCheck, Sparkles, X } from "lucide-react";
import { templates } from "@/lib/design/templates";
import { composeDesign, createDraft } from "@/lib/design/composition";

const features = [
  { title: "Edit and annotate", label: "MAKE IT YOURS", copy: "Add and replace text, mark up a page, draw, sign and leave notes. Keep your edits right where you need them.", icon: PenLine, color: "lilac" },
  { title: "Shape every page", label: "STAY IN CONTROL", copy: "Reorder, rotate, duplicate, extract and remove pages with a clear visual overview of your whole document.", icon: Files, color: "blue" },
  { title: "Keep it private", label: "YOUR FILES STAY YOURS", copy: "Open PDFs directly in your browser. Choose when to save to your EgoTECH cloud workspace or keep work on your device.", icon: ShieldCheck, color: "mint" },
];
const serviceCards = [
  { n: "01", title: "Custom software", copy: "Business software built around your work: POS, ERP, web platforms and mobile applications.", tag: "SOFTWARE DEVELOPMENT" },
  { n: "02", title: "IT courses & training", copy: "Explore 20+ free and paid courses in programming, web development, AI and career skills.", tag: "LEARN WITH EGOTECH" },
  { n: "03", title: "IT job board", copy: "Discover opportunities and connect with employers in Sri Lanka and beyond.", tag: "CAREER OPPORTUNITIES" },
  { n: "04", title: "IT services", copy: "Get practical help with hosting, domains, debugging, databases and technical support.", tag: "HERE WHEN YOU NEED US" },
];

function MiniTemplate({ templateIndex }: { templateIndex: number }) {
  const template = templates[templateIndex % templates.length];
  const draft = createDraft(template.id);
  const elements = composeDesign(template, draft);
  return <svg viewBox={`0 0 ${template.width} ${template.height}`} aria-label={`${template.name} preview`} role="img" className="landing-template-art">
    {elements.map((element, index) => {
      if (element.type === "rectangle") return <rect key={index} x={element.x} y={element.y} width={element.width} height={element.height} fill={element.color}/>;
      if (element.type === "circle") return <circle key={index} cx={element.x} cy={element.y} r={element.radius} fill={element.color}/>;
      if (element.type === "line") return <line key={index} x1={element.x} y1={element.y} x2={element.x2} y2={element.y2} stroke={element.color} strokeWidth={element.thickness}/>;
      return <text key={index} x={element.x} y={element.y} fill={element.color} fontSize={element.fontSize} fontWeight={element.bold ? 700 : 400} fontFamily="Arial, sans-serif">{element.text}</text>;
    })}
  </svg>;
}

function ProductPreview() {
  return <div className="landing-product-wrap" aria-label="Preview of EgoTECH PDF Studio">
    <div className="landing-orbit landing-orbit-one"/><div className="landing-orbit landing-orbit-two"/>
    <motion.div className="landing-float-chip landing-chip-one" animate={{ y: [0, -7, 0], rotate: [0, -2, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}><span className="landing-chip-icon mint"><LockKeyhole size={15}/></span><span><b>Private by design</b><small>Processed in your browser</small></span><Check size={15} className="text-emerald-300"/></motion.div>
    <motion.div className="landing-float-chip landing-chip-two" animate={{ y: [0, 7, 0], rotate: [0, 2, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: .3 }}><span className="landing-chip-icon violet"><Highlighter size={15}/></span><span><b>Easy to edit</b><small>Text, notes and highlights</small></span></motion.div>
    <div className="landing-editor-card">
      <div className="landing-editor-top"><div className="flex items-center gap-2"><span className="landing-editor-mark"><FileText size={16}/></span><span><b>EgoTECH</b><small>PDF STUDIO</small></span></div><div className="landing-editor-actions"><i/><i/><i/></div></div>
      <div className="landing-editor-tools"><span className="landing-tool-active"><MousePointer2 size={13}/> Select</span><span><PenLine size={13}/> Text</span><span><Highlighter size={13}/> Highlight</span><span><Files size={13}/> Pages</span></div>
      <div className="landing-page-stage"><div className="landing-page-thumbs"><b>Pages</b><span/><span/><span/></div><div className="landing-paper-preview"><div className="landing-paper-brand"><span/><span/></div><div className="landing-paper-title"/><div className="landing-paper-subtitle"/><div className="landing-paper-lines"><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="landing-paper-highlight"/><div className="landing-paper-signature"/></div></div>
      <div className="landing-editor-foot"><span><span className="status-dot"/>On this device</span><span>Page 1 of 12</span><span>100%</span></div>
    </div>
    <div className="landing-sparkle landing-sparkle-a"><Sparkles size={22}/></div><div className="landing-sparkle landing-sparkle-b"><FileCheck2 size={24}/></div>
  </div>;
}

export function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const [featureIndex, setFeatureIndex] = useState(0);
  const [templateIndex, setTemplateIndex] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const glowY = useTransform(scrollYProgress, [0, .55], [0, 120]);
  const feature = features[featureIndex];
  const FeatureIcon = feature.icon;
  const template = templates[templateIndex % templates.length];

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!["invite", "edit", "code", "type", "error", "access_token", "token_hash"].some((key) => url.searchParams.has(key)) && !url.hash.includes("access_token=")) return;
    window.location.replace(`/workspace${url.search}${url.hash}`);
  }, []);

  const stepFeature = (direction: number) => setFeatureIndex((current) => (current + direction + features.length) % features.length);
  const stepTemplate = (direction: number) => setTemplateIndex((current) => (current + direction + templates.length) % templates.length);

  return <MotionConfig reducedMotion="user"><main className="landing-page" ref={heroRef}>
    <motion.div className="landing-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true"/>
    <div className="landing-ambient" aria-hidden="true"><motion.div style={{ y: glowY }} className="landing-ambient-orb landing-ambient-orb-a"/><motion.div style={{ y: glowY }} className="landing-ambient-orb landing-ambient-orb-b"/></div>
    <header className="landing-nav-wrap"><nav className="landing-nav" aria-label="Main navigation">
      <Link href="/" className="landing-brand" aria-label="EgoTECH PDF Studio home"><span className="landing-brand-icon"><FileText size={19}/></span><span><b>EgoTECH</b><small>PDF STUDIO</small></span></Link>
      <div className={`landing-nav-links ${mobileOpen ? "landing-nav-links-open" : ""}`}><a href="#studio" onClick={() => setMobileOpen(false)}>PDF Studio</a><a href="#templates" onClick={() => setMobileOpen(false)}>Templates</a><a href="#features" onClick={() => setMobileOpen(false)}>Features</a><a href="#company" onClick={() => setMobileOpen(false)}>EgoTECH</a></div>
      <div className="landing-nav-actions"><Link href="/workspace" className="landing-nav-signin">Open workspace <ArrowUpRight size={15}/></Link><Link href="/workspace?panel=templates" className="landing-button landing-button-small">Use a template <ArrowRight size={14}/></Link></div>
      <button type="button" className="landing-mobile-toggle" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>{mobileOpen ? <X size={20}/> : <Menu size={20}/>}</button>
    </nav></header>

    <section className="landing-hero" id="studio">
      <motion.div className="landing-hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65, ease: "easeOut" }}>
        <div className="landing-eyebrow"><span className="status-dot"/> A clearer way to work with documents</div>
        <h1>Make PDFs work<br/>for <span>you.</span></h1>
        <p className="landing-hero-description">Edit, organize and share your documents in one calm, capable workspace. Start in your browser, keep control of your files.</p>
        <div className="landing-hero-actions"><Link href="/workspace" className="landing-button"><FilePlus2 size={17}/> Open your workspace <ArrowRight size={16}/></Link><a href="#features" className="landing-secondary-link"><span><Play size={12} fill="currentColor"/></span> Explore what you can do</a></div>
        <div className="landing-proof-row"><span><ShieldCheck size={15}/> Local-first privacy</span><span><Check size={15}/> No install required</span></div>
      </motion.div>
      <motion.div className="landing-hero-visual" initial={{ opacity: 0, scale: .94, x: 18 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: .8, delay: .12, ease: "easeOut" }}><ProductPreview/></motion.div>
      <a href="#features" className="landing-scroll-cue"><span>SCROLL TO EXPLORE</span><ArrowDown size={14}/></a>
    </section>

    <section className="landing-trust-strip" aria-label="Product highlights"><div><span className="landing-trust-icon"><LockKeyhole size={16}/></span><span><b>Private by design</b><small>Your files stay yours</small></span></div><div><span className="landing-trust-icon"><PenLine size={16}/></span><span><b>Tools that feel simple</b><small>Work right on the page</small></span></div><div><span className="landing-trust-icon"><Files size={16}/></span><span><b>All your pages in view</b><small>Organize with confidence</small></span></div><div><span className="landing-trust-icon"><Sparkles size={16}/></span><span><b>Start from a template</b><small>Get to a first draft faster</small></span></div></section>

    <motion.section className="landing-feature-section landing-section" id="features" initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .18 }} transition={{ duration: .65 }}>
      <div className="landing-section-heading"><div><p className="landing-section-kicker">YOUR DOCUMENT, YOUR WAY</p><h2>Everything you need.<br/><span>Nothing in the way.</span></h2></div><p>Focused tools for everyday PDF work, in an interface that stays out of your way.</p></div>
      <div className="landing-feature-carousel">
        <div className="landing-feature-copy" key={feature.title}><span className={`landing-feature-icon ${feature.color}`}><FeatureIcon size={22}/></span><p className="landing-feature-label">{feature.label}</p><h3>{feature.title}</h3><p className="landing-feature-body">{feature.copy}</p><div className="landing-feature-pager"><button type="button" onClick={() => stepFeature(-1)} aria-label="Previous feature"><ArrowLeft size={16}/></button><span>{String(featureIndex + 1).padStart(2, "0")} <i/> {String(features.length).padStart(2, "0")}</span><button type="button" onClick={() => stepFeature(1)} aria-label="Next feature"><ArrowRight size={16}/></button></div></div>
        <div className="landing-feature-art"><div className="landing-feature-art-grid"/><motion.div key={`art-${featureIndex}`} initial={{ opacity: 0, scale: .93, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: .35 }} className="landing-feature-demo"><div className="landing-demo-sidebar"><span className="landing-demo-logo"/><i/><i/><i/><i/></div><div className="landing-demo-content"><div className="landing-demo-toolbar"><i/><i/><i/><b>Document.pdf</b><span/></div><div className="landing-demo-page"><div className="landing-demo-title"/><div className="landing-demo-line w70"/><div className="landing-demo-line w92"/><div className="landing-demo-line w83"/><div className="landing-demo-highlight"/><div className="landing-demo-line w88"/><div className="landing-demo-line w76"/><div className="landing-demo-sign"/></div><div className="landing-demo-note"><FeatureIcon size={15}/><span>{feature.title}</span></div></div></motion.div><div className="landing-feature-dots">{features.map((item, index) => <button type="button" key={item.title} onClick={() => setFeatureIndex(index)} aria-label={`Show ${item.title}`} aria-current={index === featureIndex} className={index === featureIndex ? "active" : ""}/>)}</div></div>
      </div>
    </motion.section>

    <motion.section className="landing-template-section landing-section" id="templates" initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .18 }} transition={{ duration: .65 }}>
      <div className="landing-section-heading"><div><p className="landing-section-kicker">A GOOD PLACE TO BEGIN</p><h2>Start with a layout.<br/><span>Make it yours.</span></h2></div><Link href="/workspace?panel=templates" className="landing-text-link">Browse all templates <ArrowRight size={15}/></Link></div>
      <div className="landing-template-carousel"><button type="button" className="landing-carousel-arrow" onClick={() => stepTemplate(-1)} aria-label="Previous template"><ArrowLeft size={17}/></button><motion.div key={template.id} className="landing-template-card" initial={{ opacity: .4, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .3 }}><div className="landing-template-preview"><div className="landing-template-paper"><MiniTemplate templateIndex={templateIndex}/></div><span className="landing-template-badge">POPULAR START</span></div><div className="landing-template-details"><div><span>{template.category}</span><h3>{template.name}</h3><p>{template.description}</p></div><Link href="/workspace?panel=templates" className="landing-template-use" aria-label={`Use ${template.name} template`}><ArrowUpRight size={17}/></Link></div></motion.div><button type="button" className="landing-carousel-arrow" onClick={() => stepTemplate(1)} aria-label="Next template"><ArrowRight size={17}/></button></div>
      <div className="landing-template-quicklinks">{templates.slice(0, 5).map((item, index) => <button key={item.id} type="button" onClick={() => setTemplateIndex(index)} aria-current={index === templateIndex}>{item.name}<ArrowUpRight size={13}/></button>)}</div>
    </motion.section>

    <motion.section className="landing-company-section landing-section" id="company" initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .16 }} transition={{ duration: .65 }}>
      <div className="landing-company-intro"><p className="landing-section-kicker">BUILT BY EGOTECHWORLD PVT LTD</p><h2>Technology that<br/><span>moves you forward.</span></h2><p>EgoTECHWORLD is a registered Sri Lankan software development company supporting people and businesses through useful technology, practical learning and reliable IT services.</p><a href="https://www.egotechworld.com" target="_blank" rel="noreferrer" className="landing-text-link">Discover EgoTECH <ArrowUpRight size={15}/></a><div className="landing-company-contact"><a href="mailto:contact@egotechworld.com">contact@egotechworld.com <ArrowUpRight size={12}/></a><a href="tel:+94743126123">+94 743 126 123 <ArrowUpRight size={12}/></a></div><div className="landing-company-mark"><span>E</span><small>SOFTWARE · LEARNING · SUPPORT</small></div></div>
      <div className="landing-services-grid">{serviceCards.map((service) => <motion.a key={service.n} href="https://www.egotechworld.com" target="_blank" rel="noreferrer" className="landing-service-card" whileHover={{ y: -5 }} transition={{ duration: .18 }}><span className="landing-service-number">{service.n}</span><span className="landing-service-tag">{service.tag}</span><h3>{service.title}</h3><p>{service.copy}</p><span className="landing-service-link">Learn more <ArrowUpRight size={14}/></span><span className="landing-service-glow"/></motion.a>)}</div>
    </motion.section>

    <motion.section className="landing-final-cta" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .3 }} transition={{ duration: .55 }}><div className="landing-cta-glow"/><div className="landing-cta-icon"><FileCheck2 size={24}/></div><p className="landing-section-kicker">YOUR NEXT DOCUMENT STARTS HERE</p><h2>Ready when you are.</h2><p>Open a file, start from a blank page or choose a template. Your workspace is one click away.</p><div><Link href="/workspace" className="landing-button"><FilePlus2 size={16}/> Open the workspace <ArrowRight size={16}/></Link><Link href="/workspace?panel=templates" className="landing-cta-secondary">Explore templates <ChevronDown size={14}/></Link></div></motion.section>

    <footer className="landing-footer"><Link href="/" className="landing-brand"><span className="landing-brand-icon"><FileText size={17}/></span><span><b>EgoTECH</b><small>PDF STUDIO</small></span></Link><span>© EgoTECHWORLD PVT LTD · Built for useful work.</span><div className="landing-footer-links"><a href="https://www.egotechworld.com/privacy.php" target="_blank" rel="noreferrer">Privacy</a><a href="https://www.egotechworld.com/terms.php" target="_blank" rel="noreferrer">Terms</a><a href="mailto:contact@egotechworld.com">Contact <ArrowUpRight size={13}/></a></div></footer>
  </main></MotionConfig>;
}
