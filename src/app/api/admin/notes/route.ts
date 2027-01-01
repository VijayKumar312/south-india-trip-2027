import { NOTES_PAGE, pageOf } from "@/data/search";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";
import { dayText, noteDevice, noteTables, searchOf, textToSearch } from "@/lib/queries";

/** One page of all notes, the private ones and those on the trip page, last changed first: ?q=words&page=1 */
export async function GET(request: Request) {
  const no = await refuse("admin");
  if (no) return no;
  const { like, page: wanted } = searchOf(request);
  const sql = await db();
  const from = sql`from (
      select n.id::text as id, n.body, coalesce(w.name, '') as by, n.updated_at as at, '' as "on", true as private
      from notes n left join people w on w.id = n.who where n.deleted_at is null
      union all
      select n.id::text, n.body, coalesce(w.name, ''), n.updated_at, ${noteDevice(sql)}, false from ${noteTables(sql)} where n.deleted_at is null
    ) a where ${textToSearch(sql, sql`body, by, "on", ${dayText(sql, sql`at`)}, case when private then 'private' else 'on the trip page' end`)} like all (${like}::text[])`;
  const [{ total }] = await sql`select count(*)::int as total ${from}`;
  const { page, pages } = pageOf(wanted, total, NOTES_PAGE);
  const rows = await sql`select * ${from} order by at desc, id limit ${NOTES_PAGE} offset ${(page - 1) * NOTES_PAGE}`;
  return Response.json({ rows, total, page, pages }, { headers: { "Cache-Control": "no-store" } });
}
