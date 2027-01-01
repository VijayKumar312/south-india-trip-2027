"use client";

import { searchNotesHere } from "@/data/search";
import { deleteNote, findNotes, saveNote, useShared } from "@/lib/sync";
import { NotReady } from "./Costs";
import { useFinder } from "./Finder";
import { NoteList, noteTime } from "./NoteList";
import { SyncNote } from "./SyncNote";

export function TripNotes() {
  const { access, notes, people, waiting } = useShared();
  const { q, search, setWanted, shown } = useFinder(notes, access === "ready" ? waiting : 1, findNotes, (text, page) => searchNotesHere(notes, text, page));
  return (
    <section className="notes" id="notes" aria-labelledby="notes-h">
      <h2 id="notes-h">Our notes</h2>
      <p>Bookings, phone numbers, ideas and anything else we want to remember. All of us can read and change these.</p>
      {access === "ready" ? (
        <>
          <SyncNote />
          <NoteList
            draftKey="south-india-trip-note" people={people} q={q} onSearch={search} onPage={setWanted}
            found={{ ...shown, rows: shown.rows.map((n) => ({ id: n.id, body: n.body, by: n.by ?? "", about: `${noteTime(n.at)}${n.on ? `, on ${n.on}` : ""}` })) }}
            onAdd={(body, by) => saveNote(body, by)} onEdit={(id, body, by) => saveNote(body, by, id)} onDelete={deleteNote}
          />
        </>
      ) : <NotReady />}
    </section>
  );
}
