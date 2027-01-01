"use client";

import { useRef, useState, type FormEvent } from "react";
import type { Person } from "@/data/expense-items";
import type { Page } from "@/data/search";
import { NOTE_MAX } from "@/data/notes";
import { Pager, SearchBox } from "./Finder";

type Shown = { id: string; body: string; /** Who added it, or empty. */ by: string; /** Under the note: when, and where from. */ about: string; /** Only where notes can be private. */ private?: boolean };
type Props = {
  /** The page to show, or null while it is being fetched. */
  found: Page<Shown> | null;
  q: string;
  /** True while `found` is still the answer to an earlier search. */
  searching?: boolean;
  onSearch: (q: string) => void;
  onPage: (page: number) => void;
  people: Person[];
  busy?: boolean;
  /** Where a half-written note is kept. Phones close pages in the background, for example while copying from another app. */
  draftKey: string;
  /** Offers to keep a note to the admins. */
  canBePrivate?: boolean;
  /** Each of these returns false if it was not saved. */
  onAdd: (body: string, by: string, hidden: boolean) => boolean | Promise<boolean>;
  onEdit: (id: string, body: string, by: string, hidden: boolean) => boolean | Promise<boolean>;
  onDelete: (id: string) => void;
};

export const noteTime = (at: string) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Each phone usually belongs to one person, so offer whoever wrote, or paid, here last. */
const AUTHOR_KEY = "south-india-trip-author";
function lastAuthor() {
  try {
    return localStorage.getItem(AUTHOR_KEY) ?? localStorage.getItem("south-india-trip-payer") ?? "";
  } catch {
    return "";
  }
}

function AddedBy({ people, by, onChange }: { people: Person[]; by: string; onChange: (by: string) => void }) {
  return (
    <label className="by">
      <span>Added by</span>
      <select value={by} onChange={(e) => onChange(e.target.value)}>
        <option value="">Optional</option>
        {people.filter((p) => p.active || p.name === by).map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
      </select>
    </label>
  );
}

function KeepPrivate({ hidden, onChange }: { hidden: boolean; onChange: (hidden: boolean) => void }) {
  return (
    <label className="private">
      <input type="checkbox" checked={hidden} onChange={(e) => onChange(e.target.checked)} />
      <span>Private<small>{hidden ? "Only admins see it." : "Everyone sees it on the trip page."}</small></span>
    </label>
  );
}

export function NoteList({ found, q, searching = false, onSearch, onPage, people, busy = false, draftKey, canBePrivate = false, onAdd, onEdit, onDelete }: Props) {
  const [body, setBody] = useState(() => {
    try {
      return localStorage.getItem(draftKey) ?? "";
    } catch {
      return "";
    }
  });
  const [chosen, setBy] = useState(lastAuthor);
  // Every new note starts private, so nothing is shared by accident
  const [hidden, setHidden] = useState(true);
  // Someone renamed or removed is no longer offered
  const by = people.some((p) => p.active && p.name === chosen) ? chosen : "";
  const list = useRef<HTMLDivElement>(null);
  const write = (text: string) => {
    setBody(text);
    try {
      if (text) localStorage.setItem(draftKey, text);
      else localStorage.removeItem(draftKey);
    } catch {
      // Only lost if the page closes before it is saved
    }
  };
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!(await onAdd(body.trim(), by, hidden))) return;
    write("");
    setHidden(true);
    onPage(1);
    try {
      if (by) localStorage.setItem(AUTHOR_KEY, by);
    } catch {
      // Not remembered, so it has to be chosen each time
    }
  };
  return (
    <div className="notepad">
      <form onSubmit={add}>
        <label><span>New note</span><textarea required rows={4} maxLength={NOTE_MAX} placeholder="The first line becomes the title" value={body} onChange={(e) => write(e.target.value)} /></label>
        <AddedBy people={people} by={by} onChange={setBy} />
        {canBePrivate && <KeepPrivate hidden={hidden} onChange={setHidden} />}
        <button type="submit" className="btn" disabled={busy || !body.trim()}>Save note</button>
      </form>
      <div className="notepad-list" ref={list}>
        {found && (found.total > 0 || q) && <SearchBox label="Search notes" placeholder="Words, name, phone or date" onSearch={onSearch} />}
        {searching && <p className="notepad-none" role="status">Searching…</p>}
        {found && q && !searching && <p className="notepad-none" role="status">{found.total ? `${found.total} ${found.total === 1 ? "note" : "notes"} found.` : "No notes match that."}</p>}
        {found && !found.total && !q && !searching && <p className="notepad-none">No notes yet.</p>}
        {found && found.total > 0 && (
          <>
            <ul>{found.rows.map((n) => <Note key={n.id} note={n} people={people} busy={busy} canBePrivate={canBePrivate} onEdit={onEdit} onDelete={onDelete} />)}</ul>
            <Pager
              page={found.page} pages={found.pages} label="Pages of notes"
              onPage={(n) => {
                onPage(n);
                list.current?.scrollIntoView({ block: "start" });
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}

function Note({ note, people, busy, canBePrivate, onEdit, onDelete }: { note: Shown; people: Person[]; busy: boolean } & Pick<Props, "canBePrivate" | "onEdit" | "onDelete">) {
  const [body, setBody] = useState<string | null>(null);
  const [by, setBy] = useState(note.by);
  const [hidden, setHidden] = useState(!!note.private);
  const [title, ...rest] = note.body.split("\n"), more = rest.join("\n").trim();
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (body !== null && (await onEdit(note.id, body.trim(), by, hidden))) setBody(null);
  };
  if (body !== null)
    return (
      <li>
        <form onSubmit={save}>
          <label><span>Change this note</span><textarea required autoFocus rows={Math.min(14, body.split("\n").length + 2)} maxLength={NOTE_MAX} value={body} onChange={(e) => setBody(e.target.value)} /></label>
          <AddedBy people={people} by={by} onChange={setBy} />
          {canBePrivate && <KeepPrivate hidden={hidden} onChange={setHidden} />}
          <button type="submit" className="btn" disabled={busy || !body.trim()}>Save</button>
          <button type="button" className="btn ghost" onClick={() => setBody(null)}>Cancel</button>
        </form>
      </li>
    );
  return (
    <li>
      <b>{title}</b>
      {more && <p>{more}</p>}
      <small>{canBePrivate && <b className="seen">{note.private ? "Private" : "On the trip page"}</b>}{note.by && `Added by ${note.by}, `}{note.about}</small>
      <div>
        <button type="button" className="textbtn" disabled={busy} onClick={() => { setBody(note.body); setBy(note.by); setHidden(!!note.private); }}>Edit<span className="sr"> {title}</span></button>
        <button type="button" className="textbtn" disabled={busy} onClick={() => confirm(`Delete the note “${title.slice(0, 60)}”?`) && onDelete(note.id)}>Delete<span className="sr"> {title}</span></button>
      </div>
    </li>
  );
}
