import { FileText } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="brand-mark grid h-10 w-10 shrink-0 place-items-center rounded-[14px] text-white">
        <FileText size={19} strokeWidth={1.8} />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[14px] font-semibold tracking-[-.03em] text-white">EgoTECH</span>
          <span className="mt-1 block text-[10px] font-medium uppercase tracking-[.16em] text-violet-200/65">PDF Studio</span>
        </span>
      )}
    </div>
  );
}
