"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, BookOpen, BriefcaseBusiness, Code2, GraduationCap, Mail, MessageCircle, Phone, ShieldCheck, X } from "lucide-react";

type Props = { onClose: () => void };

export function HelpFeedbackDialog({ onClose }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const [topic, setTopic] = useState("Product feedback");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    closeButton.current?.focus();
    const handleKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const sendFeedback = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) { setNotice("Write a short message before opening your email app."); return; }
    const subject = encodeURIComponent(`[PDF Studio] ${topic}`);
    const body = encodeURIComponent(`${message.trim()}${email.trim() ? `\n\nReply to: ${email.trim()}` : ""}`);
    window.location.href = `mailto:contact@egotechworld.com?subject=${subject}&body=${body}`;
    setNotice("Your email app should open with this feedback. Review and send it there.");
  };

  return <div className="fixed inset-0 z-[70] grid place-items-center bg-black/65 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="help-title" className="glass-panel flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14151f] shadow-2xl">
      <header className="flex items-start justify-between border-b border-white/10 px-5 py-4 sm:px-6"><div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-300">EgoTECH PDF Studio</p><h2 id="help-title" className="mt-1 text-lg font-semibold text-white">Help & feedback</h2><p className="mt-1 text-xs text-slate-400">Quick answers, product feedback, and EgoTECHWORLD contact details.</p></div><button ref={closeButton} onClick={onClose} aria-label="Close help and feedback" className="focus-ring rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={17}/></button></header>
      <div className="custom-scrollbar grid gap-5 overflow-y-auto p-5 sm:grid-cols-[1.15fr_.85fr] sm:p-6">
        <div className="space-y-5">
          <section><h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100"><BookOpen size={15} className="text-violet-300"/>Using PDF Studio</h3><div className="mt-3 grid gap-2">{[
            ["Open and organize", "Open a PDF or create a blank page. Use Organize Pages to reorder, rotate, duplicate, extract, or delete pages."],
            ["Edit and annotate", "Choose a tool, then click or drag on the page. Select an added object to change its properties. Use Ctrl/⌘+Z to undo."],
            ["Find or recognize text", "Search indexes selectable PDF text. For scanned pages, run OCR, correct the words, and accept them as editable searchable text."],
            ["Save and export", "Autosave recovery stays in this browser. Download an .egopdf project for a portable editable copy. Flattened exports become image pages."],
          ].map(([title, detail]) => <article key={title} className="rounded-xl border border-white/8 bg-white/[.025] p-3"><h4 className="text-xs font-semibold text-slate-200">{title}</h4><p className="mt-1 text-[11px] leading-5 text-slate-400">{detail}</p></article>)}</div></section>
          <section className="rounded-xl border border-emerald-300/15 bg-emerald-300/[.04] p-3"><h3 className="flex items-center gap-2 text-xs font-semibold text-emerald-100"><ShieldCheck size={14}/> Your documents and privacy</h3><p className="mt-1.5 text-[11px] leading-5 text-slate-400">PDF editing and recovery happen in your browser. Recovery data is stored in this browser profile; use the trash control in the top bar to clear it. OCR may download its engine and language assets from a CDN on first use, so OCR currently needs internet access. Avoid entering sensitive details into third-party ads.</p></section>
          <form onSubmit={sendFeedback} className="help-feedback-form space-y-3"><h3 className="text-sm font-semibold text-slate-100">Send product feedback</h3><label className="block text-[10px] text-slate-400">Topic<select value={topic} onChange={(event) => setTopic(event.target.value)} className="property-select mt-1 w-full"><option>Product feedback</option><option>Report a problem</option><option>Feature request</option><option>Accessibility feedback</option></select></label><label className="block text-[10px] text-slate-400">Message<textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={3} maxLength={4000} placeholder="Tell us what happened or what would help…" className="property-input mt-1 w-full resize-y"/></label><label className="block text-[10px] text-slate-400">Your email (optional)<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} placeholder="you@example.com" className="property-input mt-1 w-full"/></label><motion.button type="submit" whileHover={{ y: -2, scale: 1.01 }} whileTap={{ scale: .98 }} className="focus-ring feedback-submit-button"><Mail size={16}/> Open email to send feedback<ArrowUpRight size={14}/></motion.button><p role="status" className="min-h-4 text-[10px] text-slate-500">{notice || "Your mail app opens with a draft; nothing is sent from this page."}</p></form>
        </div>
        <aside className="space-y-4">
          <section className="rounded-xl border border-white/10 bg-white/[.025] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-violet-300">The company behind the workspace</p><h3 className="mt-2 text-base font-semibold text-slate-100">EgoTECHWORLD PVT LTD</h3><p className="mt-1 text-[10px] text-slate-500">Registered software development company in Sri Lanka · ROC No. PV00352315</p><p className="mt-3 text-[11px] leading-5 text-slate-400">EgoTECH builds custom software for businesses and provides IT education, job-board services, and technical support to learners, professionals, and organizations.</p><div className="mt-3 grid gap-2">{[[Code2,"Custom software","POS, ERP, web platforms, and mobile apps"],[GraduationCap,"IT courses & training","20+ free and paid courses in programming, web, AI, and career skills"],[BriefcaseBusiness,"IT job board","Connecting Sri Lankan and international technology talent with employers"],[ShieldCheck,"IT services","Hosting and domain advice, debugging, databases, and technical support"]].map(([Icon,title,body]) => { const ItemIcon = Icon as typeof Code2; return <div key={String(title)} className="flex gap-2 rounded-lg bg-white/[.025] p-2"><ItemIcon size={14} className="mt-0.5 shrink-0 text-violet-300"/><div><h4 className="text-[11px] font-medium text-slate-200">{String(title)}</h4><p className="mt-0.5 text-[10px] leading-4 text-slate-500">{String(body)}</p></div></div>; })}</div></section>
          <section className="help-contact-card rounded-xl border border-white/10 p-4"><h3 className="text-xs font-semibold text-slate-200">Contact EgoTECH</h3><div className="mt-3 grid gap-2"><motion.a whileHover={{ x: 2 }} whileTap={{ scale: .98 }} className="help-contact-action" href="mailto:contact@egotechworld.com"><Mail size={15}/><span>contact@egotechworld.com</span><ArrowUpRight size={13}/></motion.a><motion.a whileHover={{ x: 2 }} whileTap={{ scale: .98 }} className="help-contact-action" href="tel:+94743126123"><Phone size={15}/><span>+94 743 126 123</span><ArrowUpRight size={13}/></motion.a><motion.a whileHover={{ y: -2, scale: 1.01 }} whileTap={{ scale: .98 }} className="help-whatsapp-action" href="https://wa.me/94743126123" target="_blank" rel="noreferrer"><MessageCircle size={16}/><span>Chat with EgoTECH on WhatsApp</span><ArrowUpRight size={14}/></motion.a></div><motion.a whileHover={{ x: 2 }} whileTap={{ scale: .98 }} className="help-site-action mt-3" href="https://www.egotechworld.com/" target="_blank" rel="noreferrer"><span>Visit egotechworld.com</span><ArrowUpRight size={13}/></motion.a><div className="mt-3 flex gap-2 border-t border-white/8 pt-3"><motion.a whileHover={{ y: -1 }} whileTap={{ scale: .97 }} className="help-policy-action" href="https://www.egotechworld.com/privacy.php" target="_blank" rel="noreferrer">Privacy policy<ArrowUpRight size={11}/></motion.a><motion.a whileHover={{ y: -1 }} whileTap={{ scale: .97 }} className="help-policy-action" href="https://www.egotechworld.com/terms.php" target="_blank" rel="noreferrer">Terms<ArrowUpRight size={11}/></motion.a></div></section>
          <p className="px-1 text-[9px] leading-4 text-slate-600">© 2026 EgoTECHWORLD PVT LTD · EgoTECH PDF Studio</p>
        </aside>
      </div>
    </section>
  </div>;
}
