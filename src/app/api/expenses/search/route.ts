import { COSTS_PAGE, pageOf } from "@/data/search";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";
import { expenseColumns, searchOf, textToSearch } from "@/lib/queries";

/** One page of our expenses, newest first: ?q=words&page=1 */
export async function GET(request: Request) {
  const no = await refuse();
  if (no) return no;
  const { like, page: wanted } = searchOf(request);
  const sql = await db();
  const match = sql`deleted_at is null and ${textToSearch(sql, sql`
    (select name from choices where id = expenses.item), (select name from choices where id = expenses.method), paid_by, note, amount::text,
    to_char(spent_on, 'FMDD FMMonth YYYY'), spent_on::text`)} like all (${like}::text[])`;
  const [{ total, amount }] = await sql`select count(*)::int as total, coalesce(sum(amount), 0)::float8 as amount from expenses where ${match}`;
  const { page, pages } = pageOf(wanted, total, COSTS_PAGE);
  const rows = await sql`select ${expenseColumns(sql)} from expenses where ${match}
    order by spent_on desc, created_at desc, expenses.id limit ${COSTS_PAGE} offset ${(page - 1) * COSTS_PAGE}`;
  return Response.json({ rows, total, amount, page, pages }, { headers: { "Cache-Control": "no-store" } });
}
