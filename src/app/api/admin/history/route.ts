import { HISTORY_PAGE, pageOf } from "@/data/search";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";
import { dayText, searchOf, textToSearch } from "@/lib/queries";

/** One page of everything done to our expenses, newest first: ?q=words&page=1 */
export async function GET(request: Request) {
  const no = await refuse("admin");
  if (no) return no;
  const { like, page: wanted } = searchOf(request);
  const sql = await db();
  const log = sql`(
    select l.id, l.expense_id, l.at, l.action, e.deleted_at, case when p.name is null then l.device else p.name || '''s ' || l.device end as device,
      coalesce(l.details, jsonb_build_object('item', e.item, 'amount', e.amount, 'paidBy', e.paid_by, 'date', e.spent_on, 'note', e.note, 'method', e.method)) as now
    from expense_log l left join expenses e on e.id = l.expense_id left join devices d on d.id = l.device_id left join people p on p.id = d.owner
  ) as h`;
  const match = sql`${textToSearch(sql, sql`
    case h.action when 'add' then 'added' when 'change' then 'changed' when 'delete' then 'deleted' else 'restored' end, h.device,
    (select name from choices where id = h.now->>'item'), (select name from choices where id = h.now->>'method'),
    h.now->>'paidBy', h.now->>'note', h.now->>'amount', ${dayText(sql, sql`h.at`)}`)} like all (${like}::text[])`;
  const [{ total }] = await sql`select count(*)::int as total from ${log} where ${match}`;
  const { page, pages } = pageOf(wanted, total, HISTORY_PAGE);
  const rows = await sql`
    select h.id::int, h.expense_id as "expenseId", h.at, h.action, h.device, h.now,
      (select b.details from expense_log b where b.expense_id = h.expense_id and b.id < h.id and b.details is not null order by b.id desc limit 1) as before,
      (h.action = 'delete' and h.deleted_at is not null and not exists (select 1 from expense_log n where n.expense_id = h.expense_id and n.id > h.id and n.action = 'delete')) as "canRestore"
    from ${log} where ${match} order by h.id desc limit ${HISTORY_PAGE} offset ${(page - 1) * HISTORY_PAGE}`;
  return Response.json({ rows, total, page, pages }, { headers: { "Cache-Control": "no-store" } });
}
