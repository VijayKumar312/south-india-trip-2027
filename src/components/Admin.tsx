"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { AdminAction, AdminChoice, AdminData, AdminPerson, LogEntry } from "@/data/admin";
import { CHOICE_MAX, NAME_MAX, nameOf } from "@/data/expense-items";
import { call, useAdminPage } from "@/lib/admin-call";
import { rupees } from "@/lib/trip";
import { Notes, Todos } from "./AdminNotes";
import { Pager, SearchBox } from "./Finder";

const PROBLEMS: Record<string, string> = {
  taken: "That name is already on the list. If we removed it, we can bring it back below.",
  name: `A name needs 1 to ${NAME_MAX} letters.`,
  choice: `This needs a name of 1 to ${CHOICE_MAX} letters.`,
  "last-choice": "We need at least one value under “For”.",
  text: "That is empty or too long to save.",
  last: "We need at least one person on the trip.",
  wrong: "That is not the admin passcode. Try again.",
  wait: "Too many wrong tries. Wait 15 minutes.",
};
const FAILED = "That did not work. Check the signal and try again.";

const TABS = [
  { id: "people", name: "People" },
  { id: "for", name: "For" },
  { id: "paid-with", name: "Paid with" },
  { id: "phones", name: "Phones" },
  { id: "history", name: "History" },
  { id: "notes", name: "Notes" },
  { id: "to-do", name: "To-do" },
] as const;
const onHash = (f: () => void) => {
  addEventListener("hashchange", f);
  return () => removeEventListener("hashchange", f);
};

type View = "loading" | "open" | "locked" | "setup" | "same" | "failed";

export function Admin() {
  const [view, setView] = useState<View>("loading");
  const [data, setData] = useState<AdminData | null>(null);
  const [problem, setProblem] = useState("");
  // Kept in the address, so a reload or the back button lands on the same section
  const hash = useSyncExternalStore(onHash, () => location.hash.slice(1), () => "");
  const tab = TABS.find((t) => t.id === hash)?.id ?? "people";
  const [busy, setBusy] = useState(false);

  // On a phone the sections are one row to swipe, so bring the open one to the middle
  const tabs = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = tabs.current, on = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 });
  }, [tab, view]);

  const take = (r: Awaited<ReturnType<typeof call>>) => {
    if (r.ok) {
      setData(r.data);
      setView("open");
    } else if (r.status === 401) setView("locked");
    else if (r.status === 503) setView(r.data.error === "same" ? "same" : "setup");
    else return false;
    return true;
  };
  const open = async () => {
    if (!take(await call("/api/admin"))) setView("failed");
  };
  useEffect(() => {
    void call("/api/admin").then((r) => take(r) || setView("failed"));
  }, []);

  /** Returns true once it is saved. */
  const act = async (action: AdminAction) => {
    setBusy(true);
    setProblem("");
    const r = await call("/api/admin", "POST", action);
    if (!take(r)) setProblem(PROBLEMS[r.data.error] ?? FAILED);
    setBusy(false);
    return r.ok;
  };
  const close = async () => {
    const r = await call("/api/admin/unlock", "DELETE");
    if (!r.ok) return setProblem(FAILED);
    setData(null);
    setView("locked");
  };

  return (
    <div className="admin">
      <header>
        <div>
          {/* A full page load, so the trip page starts with the new names */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/#costs">Back to the trip</a>
          {view === "open" && <button type="button" onClick={() => void close()}>Lock this page</button>}
        </div>
        {view === "open" && (
          <nav aria-label="Sections" ref={tabs}>
            {TABS.map((t) => (
              <a key={t.id} href={`#${t.id}`} aria-current={t.id === tab ? "page" : undefined} onClick={() => { setProblem(""); scrollTo({ top: 0, behavior: "instant" }); }}>{t.name}</a>
            ))}
          </nav>
        )}
      </header>
      <main>
        <h1 className={view === "open" ? "sr" : undefined}>Manage the trip</h1>
        {view === "loading" && <p>Opening…</p>}
        {view === "failed" && <p>This page could not be opened. It needs a signal. <button type="button" className="textbtn" onClick={() => void open()}>Try again</button></p>}
        {view === "setup" && <p>This page is switched off until it has its own passcode. Add ADMIN_PASSCODE to the project&apos;s environment variables, then deploy again.</p>}
        {view === "same" && <p>The admin passcode is the same as the trip passcode, so everyone could get in here. Change ADMIN_PASSCODE, then deploy again.</p>}
        {view === "locked" && <AdminUnlock onOpen={open} />}
        {problem && <p className="admin-problem" role="alert">{problem}</p>}
        {view === "open" && data && (
          <>
            {tab === "people" && <People people={data.people} busy={busy} act={act} />}
            {tab === "for" && <ChoiceList kind="item" title="For" intro="What an expense can be for. Values we add ourselves are counted under “Other” in our costs." addLabel="New value" list={data.choices.items} busy={busy} act={act} />}
            {tab === "paid-with" && <ChoiceList kind="method" title="Paid with" intro="How we can pay. This stays optional on every expense." addLabel="New value" list={data.choices.methods} busy={busy} act={act} />}
            {tab === "phones" && <section aria-labelledby="ph">
              <h2 id="ph">Phones</h2>
              <p>When we say whose phone is whose, each expense shows it, like &ldquo;Added on Balu&rsquo;s iPhone&rdquo;. A phone appears here after its first expense.</p>
              {data.devices.length ? (
                <ul>
                  {data.devices.map((d) => (
                    <li key={d.id}>
                      <span><b>{d.name}</b><small>{d.entries} {d.entries === 1 ? "change" : "changes"}, last on {when(d.last)}</small></span>
                      <select aria-label={`Whose is ${d.name}?`} disabled={busy} value={d.owner ?? ""} onChange={(e) => void act({ do: "owner", device: d.id, id: e.target.value ? Number(e.target.value) : null })}>
                        <option value="">Not known</option>
                        {data.people.filter((p) => p.active || p.id === d.owner).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </li>
                  ))}
                </ul>
              ) : <p className="admin-none">No phones yet.</p>}
            </section>}
            {/* Kept in place while another tab is open, so nothing half-written is lost */}
            <div hidden={tab !== "notes"}><Notes data={data} busy={busy} act={act} /></div>
            <div hidden={tab !== "to-do"}><Todos data={data} busy={busy} act={act} /></div>
            {tab === "history" && <History data={data} busy={busy} act={act} />}
          </>
        )}
      </main>
    </div>
  );
}

function History({ data, busy, act }: { data: AdminData; busy: boolean; act: Act }) {
  const { q, found, failed, searching, search, setWanted } = useAdminPage<LogEntry>("/api/admin/history", data);
  return (
    <section aria-labelledby="hi">
      <h2 id="hi">Expense history</h2>
      <p>Every change to our expenses, newest first. We can restore anything deleted by mistake.</p>
      <SearchBox label="Search the history" placeholder="Name, phone, amount, deleted…" onSearch={search} />
      {failed && <p className="admin-problem" role="alert">{FAILED}</p>}
      {!found && !failed && <p className="admin-none">Opening…</p>}
      {searching && <p className="admin-none" role="status">Searching…</p>}
      {found && (found.total ? (
        <>
          {q && !searching && <p className="admin-none" role="status">{found.total} {found.total === 1 ? "change" : "changes"} found.</p>}
          <ol>
            {found.rows.map((l) => (
              <li key={l.id}>
                <span><b>{ACTIONS[l.action]} {describe(l, data)}</b>{l.action === "change" && <small>{changes(l, data)}</small>}<small>{l.device}, {when(l.at)}</small></span>
                {l.canRestore && <button type="button" className="textbtn" disabled={busy} onClick={() => void act({ do: "restore", expense: l.expenseId })}>Restore<span className="sr"> {describe(l, data)}</span></button>}
              </li>
            ))}
          </ol>
          <Pager
            page={found.page} pages={found.pages} label="Pages of history"
            onPage={(n) => {
              setWanted(n);
              scrollTo({ top: 0, behavior: "instant" });
            }}
          />
        </>
      ) : !searching && <p className="admin-none" role="status">{q ? "Nothing in the history matches that." : "Nothing recorded yet. Expenses from before we kept a history are not listed."}</p>)}
    </section>
  );
}

type Row = { id: number | string; name: string; active: boolean; detail: string };
type ListProps = {
  title: string; intro: string; addLabel: string; addButton: string; max: number; rows: Row[]; busy: boolean;
  onAdd: (name: string) => Promise<boolean>; onRename: (r: Row, name: string) => Promise<boolean>; onRemove: (r: Row) => void; onBringBack: (r: Row) => void;
};

/** A list of names we can add to, rename, remove from and bring back. */
function NameList({ title, intro, addLabel, addButton, max, rows, busy, onAdd, onRename, onRemove, onBringBack }: ListProps) {
  const head = useId();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: Row["id"]; name: string } | null>(null);
  const gone = rows.filter((r) => !r.active);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await onAdd(name)) setName("");
  };
  const rename = async (e: FormEvent, r: Row) => {
    e.preventDefault();
    if (editing && (await onRename(r, editing.name))) setEditing(null);
  };
  return (
    <section aria-labelledby={head}>
      <h2 id={head}>{title}</h2>
      <p>{intro}</p>
      <form className="admin-form" onSubmit={add}>
        <label><span>{addLabel}</span><input type="text" required maxLength={max} autoComplete="off" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button type="submit" className="btn" disabled={busy}>{addButton}</button>
      </form>
      <ul>
        {rows.filter((r) => r.active).map((r) => (
          <li key={r.id}>
            {editing?.id === r.id ? (
              <form className="admin-form" onSubmit={(e) => void rename(e, r)}>
                <label><span>New name for {r.name}</span><input type="text" required autoFocus maxLength={max} autoComplete="off" value={editing.name} onChange={(e) => setEditing({ id: r.id, name: e.target.value })} /></label>
                <button type="submit" className="btn" disabled={busy}>Save</button>
                <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
              </form>
            ) : (
              <>
                <span><b>{r.name}</b><small>{r.detail}</small></span>
                <button type="button" className="textbtn" disabled={busy} onClick={() => setEditing({ id: r.id, name: r.name })}>Rename<span className="sr"> {r.name}</span></button>
                <button
                  type="button" className="textbtn" disabled={busy}
                  onClick={() => confirm(`Remove ${r.name}? Past expenses stay as they are, and we can undo this later.`) && onRemove(r)}
                >
                  Remove<span className="sr"> {r.name}</span>
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      {gone.length > 0 && (
        <>
          <h3>Removed</h3>
          <ul>
            {gone.map((r) => (
              <li key={r.id}>
                <span><b>{r.name}</b><small>{r.detail}</small></span>
                <button type="button" className="textbtn" disabled={busy} onClick={() => onBringBack(r)}>Bring back<span className="sr"> {r.name}</span></button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

type Act = (a: AdminAction) => Promise<boolean>;
const expenses = (n: number) => `${n} ${n === 1 ? "expense" : "expenses"}`;

function People({ people, busy, act }: { people: AdminPerson[]; busy: boolean; act: Act }) {
  return (
    <NameList
      title="People" intro="These are the names we choose from under “Paid by”." addLabel="New person" addButton="Add person" max={NAME_MAX} busy={busy}
      rows={people.map((p) => ({ ...p, detail: p.entries ? `Paid ${rupees(p.paid)} in ${expenses(p.entries)}` : "No expenses yet" }))}
      onAdd={(name) => act({ do: "add", name })} onRename={(r, name) => act({ do: "rename", id: Number(r.id), name })}
      onRemove={(r) => void act({ do: "remove", id: Number(r.id) })} onBringBack={(r) => void act({ do: "bring-back", id: Number(r.id) })}
    />
  );
}

function ChoiceList({ kind, title, intro, addLabel, list, busy, act }: { kind: "item" | "method"; title: string; intro: string; addLabel: string; list: AdminChoice[]; busy: boolean; act: Act }) {
  return (
    <NameList
      title={title} intro={intro} addLabel={addLabel} addButton="Add" max={CHOICE_MAX} busy={busy}
      rows={list.map((c) => ({ ...c, detail: c.entries ? `Used in ${expenses(c.entries)}` : "Not used yet" }))}
      onAdd={(name) => act({ do: "add-choice", kind, name })} onRename={(r, name) => act({ do: "rename-choice", choice: String(r.id), name })}
      onRemove={(r) => void act({ do: "remove-choice", choice: String(r.id) })} onBringBack={(r) => void act({ do: "bring-back-choice", choice: String(r.id) })}
    />
  );
}

function AdminUnlock({ onOpen }: { onOpen: () => Promise<void> }) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setChecking(true);
    const r = await call("/api/admin/unlock", "POST", { passcode });
    if (r.ok) return onOpen();
    setError(PROBLEMS[r.data.error] ?? FAILED);
    setChecking(false);
  };
  return (
    <form className="admin-form" onSubmit={submit}>
      <label><span>Admin passcode</span><input type="password" autoComplete="current-password" required value={passcode} onChange={(e) => setPasscode(e.target.value)} /></label>
      <button type="submit" className="btn" disabled={checking}>{checking ? "Checking…" : "Open"}</button>
      {error && <p className="admin-problem" role="alert">{error}</p>}
    </form>
  );
}

const ACTIONS = { add: "Added", change: "Changed", delete: "Deleted", restore: "Restored" };
const when = (at: string) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function describe({ now }: LogEntry, { choices }: AdminData) {
  return now?.item ? `${nameOf(choices.items, now.item)}, ${rupees(now.amount)}, paid by ${now.paidBy}` : "an expense";
}
function changes({ now, before }: LogEntry, { choices }: AdminData) {
  if (!now || !before) return "What it was before is not recorded";
  const out: string[] = [];
  const say = (label: string, a: string, b: string) => a !== b && out.push(`${label} was ${a || "empty"}`);
  say("amount", rupees(before.amount), rupees(now.amount));
  say("for", nameOf(choices.items, before.item), nameOf(choices.items, now.item));
  say("payer", before.paidBy, now.paidBy);
  say("date", before.date, now.date);
  say("paid with", nameOf(choices.methods, before.method ?? ""), nameOf(choices.methods, now.method ?? ""));
  say("note", before.note, now.note);
  const text = out.join(", ");
  return text ? text[0].toUpperCase() + text.slice(1) : "No visible difference";
}
