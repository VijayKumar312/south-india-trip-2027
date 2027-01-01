import { TODO_MAX, type AdminAction } from "@/data/admin";
import { CHOICE_MAX, cleanName, isId } from "@/data/expense-items";
import { NOTE_MAX, textOf } from "@/data/notes";
import { refuse } from "@/lib/access";
import { byKind, choicesInOrder } from "@/lib/choices";
import { db, NAMES_LOCK } from "@/lib/db";
import { newId } from "@/lib/id";
import { sender } from "@/lib/sender";

const no400 = (error: string) => Response.json({ error }, { status: 400 });

async function everything() {
  const sql = await db();
  const [people, devices, choices, todos] = await sql.transaction([
    sql`
      select p.id, p.name, p.active, count(e.id)::int as entries, coalesce(sum(e.amount), 0)::float8 as paid
      from people p left join expenses e on e.paid_by = p.name and e.deleted_at is null group by p.id order by p.id`,
    sql`
      select l.device_id as id, (array_agg(l.device order by l.id desc))[1] as name, d.owner, count(*)::int as entries, max(l.at) as last
      from expense_log l left join devices d on d.id = l.device_id where l.device_id <> '' group by l.device_id, d.owner order by max(l.at) desc`,
    choicesInOrder(sql),
    sql`select id, text, who, done_at is not null as done from todos where deleted_at is null order by done_at desc nulls first, id`,
  ]);
  return Response.json({ people, devices, todos, choices: byKind(choices) }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  return (await refuse("admin")) ?? (await everything());
}

export async function POST(request: Request) {
  const no = await refuse("admin");
  if (no) return no;
  const a = (await request.json().catch(() => null)) as AdminAction | null;
  if (!a) return no400("invalid");
  const note = a.do === "edit-note" || a.do === "delete-note";
  // A note on the trip page has a long id from a phone, a private one has a number
  if (note ? !isId(a.id) && !/^\d{1,9}$/.test(String(a.id)) : "id" in a && !(Number.isInteger(a.id) || (a.do === "owner" && a.id === null))) return no400("invalid");
  const sql = await db();
  try {
    if (a.do === "add" || a.do === "rename") {
      const name = cleanName(a.name);
      if (!name) return no400("name");
      // A name in use again no longer stands for whoever had it before
      const free = sql`update people set former = array_remove(former, ${name}) where ${name} = any(former)`;
      if (a.do === "add") await sql.transaction([free, sql`insert into people (name) values (${name})`]);
      else
        await sql.transaction([
          sql`select pg_advisory_xact_lock(${NAMES_LOCK})`,
          sql`update expenses set paid_by = ${name} where paid_by = (select name from people where id = ${a.id})`,
          free,
          // Phones without a signal may still send the old name
          sql`update people set former = array_append(former, name), name = ${name} where id = ${a.id} and name <> ${name}`,
        ]);
    } else if (a.do === "remove") {
      // Someone has to be left to pay
      const gone = await sql`update people set active = false where id = ${a.id} and exists (select 1 from people where active and id <> ${a.id}) returning id`;
      if (!gone.length) return no400("last");
    } else if (a.do === "bring-back") {
      await sql`update people set active = true where id = ${a.id}`;
    } else if (a.do === "add-choice" || a.do === "rename-choice") {
      const name = cleanName(a.name, CHOICE_MAX);
      if (!name || (a.do === "add-choice" ? !["item", "method"].includes(a.kind) : typeof a.choice !== "string")) return no400("choice");
      if (a.do === "add-choice") await sql`insert into choices (id, kind, name) values (${newId()}, ${a.kind}, ${name})`;
      else await sql`update choices set name = ${name} where id = ${a.choice}`;
    } else if (a.do === "remove-choice") {
      // "For" has to offer something. "Paid with" is optional, so that list may be empty.
      const gone = await sql`update choices c set active = false where id = ${String(a.choice)}
        and (kind = 'method' or exists (select 1 from choices o where o.kind = 'item' and o.active and o.id <> c.id)) returning id`;
      if (!gone.length) return no400("last-choice");
    } else if (a.do === "bring-back-choice") {
      await sql`update choices set active = true where id = ${String(a.choice)}`;
    } else if (a.do === "owner") {
      if (!isId(a.device)) return no400("invalid");
      await sql`insert into devices (id, owner) select ${a.device}, ${a.id}::int where ${a.id}::int is null or exists (select 1 from people where id = ${a.id}::int)
        on conflict (id) do update set owner = excluded.owner`;
    } else if (a.do === "add-note" || a.do === "edit-note") {
      const body = textOf(a.body, NOTE_MAX);
      if (!body) return no400("text");
      if ((a.who !== null && !Number.isInteger(a.who)) || typeof a.private !== "boolean") return no400("invalid");
      const who = sql`(select id from people where id = ${a.who}::int)`, from = sender(request);
      if (a.do === "add-note") {
        if (a.private) await sql`insert into notes (body, who) values (${body}, ${who})`;
        else await sql`insert into trip_notes (id, body, who, device_id, device) values (${newId()}, ${body}, ${who}, ${from.id}, ${from.name})`;
      } else if (isId(a.id)) {
        // Made private: it leaves the table the trip page reads
        if (a.private) await sql`with gone as (update trip_notes set deleted_at = now() where id = ${a.id} and deleted_at is null returning id)
          insert into notes (body, who) select ${body}, ${who} from gone`;
        else await sql`update trip_notes set body = ${body}, who = ${who}, device_id = ${from.id}, device = ${from.name}, updated_at = now() where id = ${a.id} and deleted_at is null`;
      } else if (a.private) await sql`update notes set body = ${body}, who = ${who}, updated_at = now() where id = ${a.id}::int and deleted_at is null`;
      else await sql`with gone as (update notes set deleted_at = now() where id = ${a.id}::int and deleted_at is null returning id)
        insert into trip_notes (id, body, who, device_id, device) select ${newId()}::uuid, ${body}, ${who}, ${from.id}, ${from.name} from gone`;
    } else if (a.do === "add-todo" || a.do === "edit-todo") {
      const text = textOf(a.text, TODO_MAX);
      if (!text) return no400("text");
      if (a.who !== null && !Number.isInteger(a.who)) return no400("invalid");
      const who = sql`(select id from people where id = ${a.who}::int)`;
      if (a.do === "add-todo") await sql`insert into todos (text, who) values (${text}, ${who})`;
      else await sql`update todos set text = ${text}, who = ${who} where id = ${a.id}`;
    } else if (a.do === "tick-todo") {
      await sql`update todos set done_at = case when ${a.done === true} then coalesce(done_at, now()) end where id = ${a.id}`;
    } else if (a.do === "delete-note") {
      if (isId(a.id)) await sql`update trip_notes set deleted_at = now() where id = ${a.id} and deleted_at is null`;
      else await sql`update notes set deleted_at = now() where id = ${a.id}::int and deleted_at is null`;
    } else if (a.do === "delete-todo") {
      await sql`update todos set deleted_at = now() where id = ${a.id}`;
    } else if (a.do === "restore") {
      if (!isId(a.expense)) return no400("invalid");
      const from = sender(request);
      await sql.transaction([
        sql`insert into expense_log (expense_id, action, device_id, device) select id, 'restore', ${from.id}, ${from.name} from expenses where id = ${a.expense} and deleted_at is not null`,
        sql`update expenses set deleted_at = null, updated_at = now() where id = ${a.expense}`,
      ]);
    } else return no400("invalid");
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return no400("taken");
    throw e;
  }
  return everything();
}
