import { NOTES_PAGE, pageOf } from "@/data/search";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";
import { dayText, searchOf, textToSearch } from "@/lib/queries";

/** One page of the admins' own notes, last changed first: ?q=words&page=1 */
export async function GET(request: Request) {
  const no = await refuse("admin");
  if (no) return no;
  const { like, page: wanted } = searchOf(request);
  const sql = await db();
  const from = sql`from notes n left join people w on w.id = n.who where n.deleted_at is null
    and ${textToSearch(sql, sql`n.body, w.name, ${dayText(sql, sql`n.updated_at`)}`)} like all (${like}::text[])`;
  const [{ total }] = await sql`select count(*)::int as total ${from}`;
  const { page, pages } = pageOf(wanted, total, NOTES_PAGE);
  const rows = await sql`select n.id, n.body, coalesce(w.name, '') as by, n.updated_at as at ${from} order by n.updated_at desc, n.id desc limit ${NOTES_PAGE} offset ${(page - 1) * NOTES_PAGE}`;
  return Response.json({ rows, total, page, pages }, { headers: { "Cache-Control": "no-store" } });
}
