import type { NextRequest } from "next/server";
import { isId, parseExpense } from "@/data/expense-items";
import { refuse } from "@/lib/access";
import { byKind, choicesInOrder } from "@/lib/choices";
import { db, NAMES_LOCK } from "@/lib/db";
import { expenseColumns, noteDevice, noteTables } from "@/lib/queries";
import { sender } from "@/lib/sender";

/** Everything the group shares: expenses, notes, and the choices kept as settings. */
export async function GET() {
  const no = await refuse();
  if (no) return no;
  const sql = await db();
  const [expenses, settings, people, choices, notes] = await sql.transaction([
    sql`select ${expenseColumns(sql)} from expenses where deleted_at is null order by spent_on desc, created_at desc, expenses.id`,
    sql`select key, value from trip_settings order by key`,
    sql`select name, active from people order by id`,
    choicesInOrder(sql),
    sql`select n.id, n.body, coalesce(w.name, '') as by, n.updated_at as at, ${noteDevice(sql)} as "on" from ${noteTables(sql)} where n.deleted_at is null order by n.updated_at desc, n.id`,
  ]);
  return Response.json({ expenses, people, notes, choices: byKind(choices), settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) }, { headers: { "Cache-Control": "no-store" } });
}

/** Adds or changes one expense. Sending the same one twice is harmless, so phones can retry. */
export async function PUT(request: NextRequest) {
  const no = await refuse();
  if (no) return no;
  const e = parseExpense(await request.json().catch(() => null));
  if (!e) return Response.json({ error: "invalid" }, { status: 400 });
  const sql = await db();
  const known = await sql`select id from choices where (id = ${e.item} and kind = 'item') or (id = ${e.method} and kind = 'method')`;
  if (!known.some((c) => c.id === e.item)) return Response.json({ error: "item" }, { status: 400 });
  // It is optional, so an unknown one is not worth losing the expense for
  if (!known.some((c) => c.id === e.method)) e.method = "";
  const payers = await sql`select 1 from people where name = ${e.paidBy} or ${e.paidBy} = any(former)`;
  if (!payers.length) return Response.json({ error: "payer" }, { status: 400 });
  // The name as it is now, if it changed since this phone last had a signal
  const payer = sql`(select name from people where name = ${e.paidBy} or ${e.paidBy} = any(former) order by (name = ${e.paidBy}) desc limit 1)`;
  const from = sender(request);
  await sql.transaction([
    sql`select pg_advisory_xact_lock_shared(${NAMES_LOCK})`,
    // Logged first, while the old version is still there to compare with. A repeat of the same save is not logged.
    sql`insert into expense_log (expense_id, action, device_id, device, details)
      select ${e.id}, case when exists (select 1 from expenses where id = ${e.id}) then 'change' else 'add' end, ${from.id}, ${from.name},
        ${JSON.stringify(e)}::jsonb || jsonb_build_object('paidBy', ${payer})
      where not exists (
        select 1 from expenses where id = ${e.id} and spent_on = ${e.date} and item = ${e.item} and amount = ${e.amount}
          and note = ${e.note} and paid_by = ${payer} and method = ${e.method}
      )`,
    sql`
      insert into expenses (id, spent_on, item, amount, note, paid_by, method) values (${e.id}, ${e.date}, ${e.item}, ${e.amount}, ${e.note}, ${payer}, ${e.method})
      on conflict (id) do update set spent_on = excluded.spent_on, item = excluded.item, amount = excluded.amount, note = excluded.note, paid_by = excluded.paid_by, method = excluded.method, updated_at = now()`,
  ]);
  return Response.json({ ok: true });
}

/** Hides an expense. The row stays in the database, so a mistake can be put right. */
export async function DELETE(request: NextRequest) {
  const no = await refuse();
  if (no) return no;
  const id = request.nextUrl.searchParams.get("id");
  if (!isId(id)) return Response.json({ error: "invalid" }, { status: 400 });
  const sql = await db();
  const from = sender(request);
  await sql.transaction([
    sql`insert into expense_log (expense_id, action, device_id, device)
      select id, 'delete', ${from.id}, ${from.name} from expenses where id = ${id} and deleted_at is null`,
    sql`update expenses set deleted_at = now() where id = ${id} and deleted_at is null`,
  ]);
  return Response.json({ ok: true });
}
