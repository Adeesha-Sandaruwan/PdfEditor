"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, LoaderCircle, Search, X } from "lucide-react";
import type { PdfSearchMatch, PdfSearchProgress } from "@/lib/pdf/search";

type PdfSearchPanelProps = {
  matches: PdfSearchMatch[];
  activeMatchId: string | null;
  progress: PdfSearchProgress;
  isIndexing: boolean;
  isIndexed: boolean;
  error: string;
  onSearch: (query: string) => void;
  onIndex: () => void;
  onNavigate: (match: PdfSearchMatch) => void;
  onClose: () => void;
};

export function PdfSearchPanel({ matches, activeMatchId, progress, isIndexing, isIndexed, error, onSearch, onIndex, onNavigate, onClose }: PdfSearchPanelProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const activeResultRef = useRef<HTMLButtonElement>(null);
  const onIndexRef = useRef(onIndex);
  const activeIndex = matches.findIndex((match) => match.id === activeMatchId);

  const renderSnippet = (snippet: string) => {
    const normalizedSnippet = snippet.toLocaleLowerCase();
    const queryStart = query.trim() ? normalizedSnippet.indexOf(query.trim().toLocaleLowerCase()) : -1;
    if (queryStart < 0) return snippet;
    const queryEnd = queryStart + query.trim().length;
    return <>{snippet.slice(0, queryStart)}<mark className="pdf-search-term">{snippet.slice(queryStart, queryEnd)}</mark>{snippet.slice(queryEnd)}</>;
  };

  useEffect(() => { onIndexRef.current = onIndex; }, [onIndex]);

  useEffect(() => {
    onIndexRef.current();
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => onSearch(query), 120);
    return () => window.clearTimeout(timeout);
  }, [query, onSearch]);

  useEffect(() => {
    activeResultRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeMatchId]);

  const goToMatch = (index: number) => {
    if (!matches.length) return;
    const wrapped = (index + matches.length) % matches.length;
    onNavigate(matches[wrapped]);
  };

  return (
    <section className="pdf-search-panel" aria-label="Search document">
      <div className="pdf-search-input-row">
        <Search size={15} aria-hidden="true" />
        <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter") { event.preventDefault(); goToMatch(activeIndex + (event.shiftKey ? -1 : 1)); }
          if (event.key === "Escape") { event.preventDefault(); onClose(); }
        }} placeholder="Find text in this PDF" aria-label="Find text in this PDF" aria-describedby="pdf-search-help" />
        <span className="pdf-search-count" aria-live="polite">{isIndexing ? `${progress.current}/${progress.total}` : matches.length ? `${activeIndex + 1}/${matches.length}` : query.trim() && isIndexed ? "0 matches" : ""}</span>
        <button type="button" className="focus-ring pdf-search-nav" onClick={() => goToMatch(activeIndex - 1)} disabled={!matches.length} aria-label="Previous result"><ChevronUp size={15} /></button>
        <button type="button" className="focus-ring pdf-search-nav" onClick={() => goToMatch(activeIndex + 1)} disabled={!matches.length} aria-label="Next result"><ChevronDown size={15} /></button>
        <button type="button" className="focus-ring pdf-search-close" onClick={onClose} aria-label="Close search"><X size={15} /></button>
      </div>
      <p id="pdf-search-help" className="pdf-search-help">Search runs locally in your browser. Press Enter to move through matches.</p>
      {isIndexing && <div className="pdf-search-progress" role="status"><LoaderCircle size={13} className="animate-spin" />Reading page {progress.current} of {progress.total}…</div>}
      {error && <p role="alert" className="pdf-search-empty">{error}</p>}
      {!isIndexing && isIndexed && query.trim() && !matches.length && !error && <p className="pdf-search-empty">No matches found. Scanned pages may need OCR before they can be searched.</p>}
      {matches.length > 0 && <div className="pdf-search-results" role="list" aria-label={`${matches.length} search results`}>
        {matches.map((match, index) => (
          <div role="listitem" key={match.id}>
            <button ref={match.id === activeMatchId ? activeResultRef : undefined} type="button" onClick={() => onNavigate(match)} aria-current={match.id === activeMatchId ? "true" : undefined} className={`focus-ring pdf-search-result ${match.id === activeMatchId ? "pdf-search-result-active" : ""}`}>
              <span className="pdf-search-result-page">Page {match.pageNumber}<span>{index + 1}</span></span>
              <span className="pdf-search-result-snippet">{renderSnippet(match.snippet)}</span>
            </button>
          </div>
        ))}
      </div>}
      {matches.length >= 500 && <p className="pdf-search-help">Showing the first 500 matches. Add more words to narrow your search.</p>}
    </section>
  );
}
