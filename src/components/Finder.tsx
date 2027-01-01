"use client";

import { useCallback, useEffect, useState } from "react";

const TYPING_MS = 300;

/** A search box that waits for a pause in typing before it asks. */
export function SearchBox({ label, placeholder, onSearch }: { label: string; placeholder: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), TYPING_MS);
    return () => clearTimeout(timer);
  }, [text, onSearch]);
  return (
    <label className="finder">
      <span>{label}</span>
      <input type="search" enterKeyHint="search" autoComplete="off" maxLength={100} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}

export function Pager({ page, pages, label, onPage }: { page: number; pages: number; label: string; onPage: (page: number) => void }) {
  if (pages < 2) return null;
  return (
    <nav className="pager" aria-label={label}>
      <button type="button" className="btn ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Newer</button>
      <span aria-live="polite">Page {page} of {pages}</span>
      <button type="button" className="btn ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Older</button>
    </nav>
  );
}

/**
 * A searchable list with pages. The server answers, except while this phone has changes the server has not seen.
 * Until it answers, or without a signal, this phone's own copy is shown.
 */
export function useFinder<P>(all: unknown, waiting: number, ask: (q: string, page: number) => Promise<P | null>, here: (q: string, page: number) => P) {
  const [q, setQ] = useState("");
  const [wanted, setWanted] = useState(1);
  const [found, setFound] = useState<{ for: unknown[]; result: P } | null>(null);
  const search = useCallback((text: string) => {
    setQ(text);
    setWanted(1);
  }, []);
  useEffect(() => {
    if (waiting) return;
    let current = true;
    void ask(q, wanted).then((result) => {
      if (current && result) setFound({ for: [q, wanted, all], result });
    });
    return () => {
      current = false;
    };
  }, [q, wanted, all, waiting, ask]);
  const answered = !waiting && found && [q, wanted, all].every((x, i) => x === found.for[i]);
  return { q, search, setWanted, shown: answered ? found.result : here(q, wanted) };
}
