"use client";

import { useState, type FormEvent } from "react";
import { TODO_MAX, type AdminAction, type AdminData, type AdminNote, type AdminTodo } from "@/data/admin";
import { useAdminPage } from "@/lib/admin-call";
import { NoteList, noteTime } from "./NoteList";

type Props = { data: AdminData; busy: boolean; act: (a: AdminAction) => Promise<boolean> };

export function Notes({ data, busy, act }: Props) {
  const idOf = (name: string) => data.people.find((p) => p.name === name)?.id ?? null;
  const { q, found, failed, searching, search, setWanted } = useAdminPage<AdminNote>("/api/admin/notes", data);
  return (
    <section aria-labelledby="no">
      <h2 id="no">Notes</h2>
      <p>Only admins see private notes. The others are also on the trip page, where all of us can read and change them.</p>
      {failed && <p className="admin-problem" role="alert">Our notes could not be opened. Check the signal and try again.</p>}
      <NoteList
        draftKey="south-india-trip-note-draft" busy={busy} people={data.people} q={q} searching={searching} onSearch={search} onPage={setWanted}
        found={found && { ...found, rows: found.rows.map((n) => ({ id: n.id, body: n.body, by: n.by, private: n.private, about: `${noteTime(n.at)}${n.on ? `, on ${n.on}` : ""}` })) }}
        canBePrivate onAdd={(body, by, hidden) => act({ do: "add-note", body, who: idOf(by), private: hidden })}
        onEdit={(id, body, by, hidden) => act({ do: "edit-note", id, body, who: idOf(by), private: hidden })} onDelete={(id) => void act({ do: "delete-note", id })}
      />
    </section>
  );
}

export function Todos({ data, busy, act }: Props) {
  const open = data.todos.filter((t) => !t.done), done = data.todos.filter((t) => t.done);
  const list = (todos: AdminTodo[]) => <ul>{todos.map((t) => <Todo key={t.id} todo={t} data={data} busy={busy} act={act} />)}</ul>;
  return (
    <section aria-labelledby="td">
      <h2 id="td">To-do</h2>
      <p>Jobs to organise the trip. Only admins see these. What everyone packs and books stays in the Checklist.</p>
      <TodoForm label="New to-do" button="Add" data={data} busy={busy} onSave={(text, who) => act({ do: "add-todo", text, who })} />
      {open.length ? list(open) : <p className="admin-none">{done.length ? "All done." : "Nothing to do yet."}</p>}
      {done.length > 0 && <><h3>Done</h3>{list(done)}</>}
    </section>
  );
}

function TodoForm({ label, button, data, busy, todo, onSave, onCancel }: {
  label: string; button: string; data: AdminData; busy: boolean; todo?: AdminTodo; onSave: (text: string, who: number | null) => Promise<boolean>; onCancel?: () => void;
}) {
  const [text, setText] = useState(todo?.text ?? "");
  const [who, setWho] = useState<number | null>(todo?.who ?? null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!(await onSave(text, who)) || todo) return;
    setText("");
    setWho(null);
  };
  return (
    <form className="admin-form" onSubmit={submit}>
      <label className="wide"><span>{label}</span><input type="text" required autoFocus={!!todo} autoComplete="off" maxLength={TODO_MAX} placeholder="What needs doing" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <label>
        <span>Who</span>
        <select value={who ?? ""} onChange={(e) => setWho(e.target.value ? Number(e.target.value) : null)}>
          <option value="">Anyone</option>
          {data.people.filter((p) => p.active || p.id === who).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <button type="submit" className="btn" disabled={busy || !text.trim()}>{button}</button>
      {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
    </form>
  );
}

function Todo({ todo, data, busy, act }: { todo: AdminTodo } & Props) {
  const [editing, setEditing] = useState(false);
  // Shows the tick at once, while it is being saved
  const [ticking, setTicking] = useState(false);
  const who = data.people.find((p) => p.id === todo.who)?.name;
  if (editing)
    return (
      <li>
        <TodoForm
          label="Change this to-do" button="Save" data={data} busy={busy} todo={todo} onCancel={() => setEditing(false)}
          onSave={async (text, by) => {
            const ok = await act({ do: "edit-todo", id: todo.id, text, who: by });
            if (ok) setEditing(false);
            return ok;
          }}
        />
      </li>
    );
  return (
    <li className="todo">
      <label>
        <input
          type="checkbox" disabled={busy} checked={ticking ? !todo.done : todo.done}
          onChange={async () => {
            setTicking(true);
            await act({ do: "tick-todo", id: todo.id, done: !todo.done });
            setTicking(false);
          }}
        />
        <span>{todo.text}{who && <small>{who}</small>}</span>
      </label>
      <button type="button" className="textbtn" disabled={busy} onClick={() => setEditing(true)}>Edit<span className="sr"> {todo.text}</span></button>
      <button type="button" className="textbtn" disabled={busy} onClick={() => confirm(`Delete “${todo.text}”?`) && void act({ do: "delete-todo", id: todo.id })}>Delete<span className="sr"> {todo.text}</span></button>
    </li>
  );
}
