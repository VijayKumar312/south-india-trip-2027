import type { NextRequest } from "next/server";
import { isId, parseExpense } from "@/data/expense-items";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";

/** The device a change came from, as it describes itself. Good for spotting mix-ups, but not proof. */
function device(request: NextRequest) {
  const id = request.headers.get("x-trip-device");
  let name = "";
  try {
    name = decodeURIComponent(request.headers.get("x-trip-device-name") ?? "").slice(0, 80);
  } catch {
    // Not readable, so it is left out
  }
  return { id: isId(id) ? id : "", name: name || "Unknown device" };
}

/** Everything the group shares: expenses, and the choices kept as settings. */
export async function GET() {
  const no = await refuse();
  if (no) return no;
  const sql = await db();
  const [expenses, settings] = await sql.transaction([
    sql`
    select id, spent_on::text as date, item, amount::float8 as amount, note, paid_by as "paidBy", method,
      (select device from expense_log l where l.expense_id = expenses.id and action = 'add' order by l.id limit 1) as "addedOn",
      (select device from expense_log l where l.expense_id = expenses.id and action = 'change' order by l.id desc limit 1) as "changedOn"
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
  const from = device(request);
  await sql.transaction([
    // Logged first, while the old version is still there to compare with. A repeat of the same save is not logged.
    sql`insert into expense_log (expense_id, action, device_id, device, details)
      select ${e.id}, case when exists (select 1 from expenses where id = ${e.id}) then 'change' else 'add' end, ${from.id}, ${from.name}, ${JSON.stringify(e)}::jsonb
      where not exists (
        select 1 from expenses where id = ${e.id} and spent_on = ${e.date} and item = ${e.item} and amount = ${e.amount}
          and note = ${e.note} and paid_by = ${e.paidBy} and method = ${e.method}
      )`,
    sql`
      insert into expenses (id, spent_on, item, amount, note, paid_by, method) values (${e.id}, ${e.date}, ${e.item}, ${e.amount}, ${e.note}, ${e.paidBy}, ${e.method})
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
  const from = device(request);
  await sql.transaction([
    sql`insert into expense_log (expense_id, action, device_id, device)
      select id, 'delete', ${from.id}, ${from.name} from expenses where id = ${id} and deleted_at is null`,
    sql`update expenses set deleted_at = now() where id = ${id} and deleted_at is null`,
  ]);
  return Response.json({ ok: true });
}
