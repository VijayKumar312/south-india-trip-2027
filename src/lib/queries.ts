import type { NeonQueryFunction } from "@neondatabase/serverless";
import { wordsIn } from "@/data/search";

type Sql = NeonQueryFunction<false, false>;

/** The search in a request, as patterns for "like", with its own wildcards taken literally. */
export function searchOf(request: Request) {
  const p = new URL(request.url).searchParams;
  return { page: Number(p.get("page")) || 1, like: wordsIn(p.get("q") ?? "").map((w) => `%${w.replace(/[\\%_]/g, "\\$&")}%`) };
}

/** What the trip page shows of an expense. Needs the table as `expenses`. */
export const expenseColumns = (sql: Sql) => {
  const on = (action: string, order: ReturnType<Sql>) => sql`(
    select case when p.name is null then l.device else p.name || '''s ' || l.device end
    from expense_log l left join devices d on d.id = l.device_id left join people p on p.id = d.owner
    where l.expense_id = expenses.id and l.action = ${action} order by ${order} limit 1)`;
  return sql`expenses.id, spent_on::text as date, item, amount::float8 as amount, note, paid_by as "paidBy", method,
    ${on("add", sql`l.id`)} as "addedOn", ${on("change", sql`l.id desc`)} as "changedOn"`;
};

type Part = ReturnType<Sql>;
/** Everything a search looks through, in lower case, with "5,000" as 5000. */
export const textToSearch = (sql: Sql, parts: Part) => sql`regexp_replace(lower(concat_ws(' ', ${parts})), '(\\d),(?=\\d)', '\\1', 'g')`;
/** A moment as its day in India, like "5 January 2027". */
export const dayText = (sql: Sql, at: Part) => sql`to_char(${at} at time zone 'Asia/Kolkata', 'FMDD FMMonth YYYY')`;
/** The phone a note was last changed on. Needs the tables as n, d and p. */
export const noteDevice = (sql: Sql) => sql`case when p.name is null then n.device else p.name || '''s ' || n.device end`;
/** Shared notes with their people and phones. */
export const noteTables = (sql: Sql) => sql`trip_notes n left join devices d on d.id = n.device_id left join people p on p.id = d.owner left join people w on w.id = n.who`;
