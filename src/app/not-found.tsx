import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { Brand } from "@/components/editor/brand";

export default function NotFound() {
  return (
    <main className="relative z-[1] grid min-h-dvh place-items-center px-6 py-12">
      <div className="glass-panel w-full max-w-md rounded-[24px] p-8 text-center sm:p-10">
        <div className="mb-7 flex justify-center"><Brand /></div>
        <span className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-violet-300/15 bg-violet-400/[.08] text-violet-200"><FileQuestion size={23} strokeWidth={1.6} /></span>
        <p className="eyebrow">That page went missing</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-[-.04em] text-white">Let’s get you back to work.</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">The address may be outdated, or the page may have moved.</p>
        <Link href="/workspace" className="focus-ring primary-button mx-auto mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white"><ArrowLeft size={15} /> Back to your workspace</Link>
      </div>
    </main>
  );
}
