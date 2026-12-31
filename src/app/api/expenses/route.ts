import type { NextRequest } from "next/server";
import { isId, parseExpense } from "@/data/expense-items";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";

/** Everything the group shares: expenses, and the choices kept as settings. */
export async function GET() {
  const no = await refuse();
  if (no) return no;
  const sql = await db();
  const [expenses, settings] = await sql.transaction([
    sql`
    select id, spent_on::text as date, item, amount::float8 as amount, note, paid_by as "paidBy"
    from expenses where deleted_at is null order by spent_on desc, created_at desc`,
    sql`select key, value from trip_settings order by key`,
  ]);
  return Response.json({ expenses, settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) }, { headers: { "Cache-Control": "no-store" } });
}

/** Adds or changes one expense. Sending the same one twice is harmless, so phones can retry. */
export async function PUT(request: NextRequest) {
  const no = await refuse();
  if (no) return no;
  const e = parseExpense(await request.json().catch(() => null));
  if (!e) return Response.json({ error: "invalid" }, { status: 400 });
  const sql = await db();
  await sql`
    insert into expenses (id, spent_on, item, amount, note, paid_by) values (${e.id}, ${e.date}, ${e.item}, ${e.amount}, ${e.note}, ${e.paidBy})
    on conflict (id) do update set spent_on = excluded.spent_on, item = excluded.item, amount = excluded.amount, note = excluded.note, paid_by = excluded.paid_by, updated_at = now()`;
  return Response.json({ ok: true });
}

/** Hides an expense. The row stays in the database, so a mistake can be put right. */
export async function DELETE(request: NextRequest) {
  const no = await refuse();
  if (no) return no;
  const id = request.nextUrl.searchParams.get("id");
  if (!isId(id)) return Response.json({ error: "invalid" }, { status: 400 });
  const sql = await db();
  await sql`update expenses set deleted_at = now() where id = ${id} and deleted_at is null`;
  return Response.json({ ok: true });
}
