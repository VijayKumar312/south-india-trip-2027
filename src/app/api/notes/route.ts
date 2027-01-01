import { isId } from "@/data/expense-items";
import { parseNote } from "@/data/notes";
import { NOTES_PAGE, pageOf } from "@/data/search";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";
import { dayText, noteDevice, noteTables, searchOf, textToSearch } from "@/lib/queries";
import { sender } from "@/lib/sender";

/** One page of our shared notes, last changed first: ?q=words&page=1 */
export async function GET(request: Request) {
  const no = await refuse();
  if (no) return no;
  const { like, page: wanted } = searchOf(request);
  const sql = await db();
  const from = sql`from ${noteTables(sql)} where n.deleted_at is null
    and ${textToSearch(sql, sql`n.body, w.name, ${noteDevice(sql)}, ${dayText(sql, sql`n.updated_at`)}`)} like all (${like}::text[])`;
  const [{ total }] = await sql`select count(*)::int as total ${from}`;
  const { page, pages } = pageOf(wanted, total, NOTES_PAGE);
  const rows = await sql`select n.id, n.body, coalesce(w.name, '') as by, n.updated_at as at, ${noteDevice(sql)} as "on" ${from}
    order by n.updated_at desc, n.id limit ${NOTES_PAGE} offset ${(page - 1) * NOTES_PAGE}`;
  return Response.json({ rows, total, page, pages }, { headers: { "Cache-Control": "no-store" } });
}

/** Adds or changes one of our shared notes. Sending the same one twice is harmless, so phones can retry. */
export async function PUT(request: Request) {
  const no = await refuse();
  if (no) return no;
  const note = parseNote(await request.json().catch(() => null));
  if (!note) return Response.json({ error: "invalid" }, { status: 400 });
  const sql = await db(), from = sender(request);
  // Also finds someone renamed since this phone last had a signal
  const who = sql`(select id from people where name = ${note.by} or ${note.by} = any(former) order by (name = ${note.by}) desc limit 1)`;
  await sql`insert into trip_notes (id, body, who, device_id, device) values (${note.id}, ${note.body}, ${who}, ${from.id}, ${from.name})
    on conflict (id) do update set body = excluded.body, who = excluded.who, device_id = excluded.device_id, device = excluded.device, updated_at = now() 
    where trip_notes.body <> excluded.body or trip_notes.who is distinct from excluded.who`;
  return Response.json({ ok: true });
}

/** Hides a note. It stays in the database, like expenses. */
export async function DELETE(request: Request) {
  const no = await refuse();
  if (no) return no;
  const id = new URL(request.url).searchParams.get("id");
  if (!isId(id)) return Response.json({ error: "invalid" }, { status: 400 });
  const sql = await db();
  await sql`update trip_notes set deleted_at = now() where id = ${id} and deleted_at is null`;
  return Response.json({ ok: true });
}
