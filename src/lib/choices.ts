import type { NeonQueryFunction } from "@neondatabase/serverless";
import type { Choice } from "@/data/expense-items";

/** Both lists, in the order they were added. "Anything else" stays at the end. */
export const choicesInOrder = (sql: NeonQueryFunction<false, false>) =>
  sql`select c.id, c.kind, c.name, c.active, (select count(*)::int from expenses e where e.deleted_at is null and (case when c.kind = 'item' then e.item else e.method end) = c.id) as entries
    from choices c order by c.id = 'other', c.place`;

export function byKind(rows: Record<string, unknown>[]) {
  const of = (kind: string) => rows.filter((r) => r.kind === kind).map(({ id, name, active, entries }) => ({ id, name, active, entries }) as Choice & { entries: number });
  return { items: of("item"), methods: of("method") };
}
