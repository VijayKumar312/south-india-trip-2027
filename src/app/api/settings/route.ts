import { parseChanges } from "@/data/settings";
import { refuse } from "@/lib/access";
import { db } from "@/lib/db";

/** `set` replaces values. `seed` only fills in what nobody has chosen yet. */
export async function PUT(request: Request) {
  const no = await refuse();
  if (no) return no;
  const body = await request.json().catch(() => null);
  const set = parseChanges(body?.set), seed = parseChanges(body?.seed);
  if (!set || !seed) return Response.json({ error: "invalid" }, { status: 400 });
  const keep = (c: typeof set) => JSON.stringify(Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null)));
  const gone = Object.keys(set).filter((k) => set[k] === null);
  const sql = await db();
  await sql.transaction([
    sql`delete from trip_settings where key = any(${gone})`,
    sql`insert into trip_settings (key, value) select key, value from jsonb_each(${keep(set)}::jsonb)
        on conflict (key) do update set value = excluded.value, updated_at = now()`,
    sql`insert into trip_settings (key, value) select key, value from jsonb_each(${keep(seed)}::jsonb) on conflict (key) do nothing`,
  ]);
  return Response.json({ ok: true });
}
