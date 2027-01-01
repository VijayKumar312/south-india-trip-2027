import { neon } from "@neondatabase/serverless";
import { FIRST_CHOICES, FIRST_PEOPLE } from "@/data/expense-items";

const connect = () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
};

/** Held while an expense is saved, and alone while someone is renamed, so no expense can slip in with the old name. */
export const NAMES_LOCK = 20270106;

let ready: Promise<unknown> | null = null;

/** A connection with the tables in place. They are created the first time a server starts. */
export async function db() {
  const sql = connect();
  ready ??= sql.transaction([
    // Two servers starting together must not both create the tables
    sql`select pg_advisory_xact_lock(20270105)`,
    sql`create table if not exists expenses (
      id uuid primary key,
      spent_on date not null,
      item text not null,
      amount numeric(10, 2) not null check (amount > 0),
      note text not null default '',
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      deleted_at timestamptz
    )`,
    sql`alter table expenses add column if not exists paid_by text not null default ''`,
    sql`alter table expenses add column if not exists method text not null default ''`,
    // Who did what: one row each time an expense is added, changed or deleted. Rows are never changed.
    sql`create table if not exists expense_log (
      id bigint generated always as identity primary key,
      at timestamptz not null default now(),
      expense_id uuid not null,
      action text not null,
      device_id text not null,
      device text not null,
      details jsonb
    )`,
    sql`create index if not exists expense_log_expense on expense_log (expense_id, id)`,
    // `former` holds earlier names, so a phone that was offline during a rename can still send its expenses
    sql`create table if not exists people (
      id integer generated always as identity primary key,
      name text not null,
      active boolean not null default true,
      former text[] not null default '{}'
    )`,
    sql`create unique index if not exists people_name on people (lower(name))`,
    sql`insert into people (name) select n from unnest(${FIRST_PEOPLE}::text[]) with ordinality as f (n, i) where not exists (select 1 from people) order by i`,
    // What we choose from under "For" (kind item) and "Paid with" (kind method)
    sql`create table if not exists choices (
      id text primary key,
      kind text not null,
      name text not null,
      active boolean not null default true,
      place integer generated always as identity
    )`,
    sql`create unique index if not exists choices_name on choices (kind, lower(name))`,
    ...(["items", "methods"] as const).map((list) => {
      const kind = list === "items" ? "item" : "method", all = FIRST_CHOICES[list];
      return sql`insert into choices (id, kind, name) select i, ${kind}, n from unnest(${all.map((c) => c.id)}::text[], ${all.map((c) => c.name)}::text[]) with ordinality as f (i, n, o)
        where not exists (select 1 from choices where kind = ${kind}) order by o`;
    }),
    sql`create table if not exists devices (id text primary key, owner integer references people (id))`,
    // Notes for everyone on the trip page
    sql`create table if not exists trip_notes (
      id uuid primary key,
      body text not null,
      device_id text not null,
      device text not null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      deleted_at timestamptz
    )`,
    sql`alter table trip_notes add column if not exists who integer references people (id)`,
    // Only for the admin page. Deleted ones stay here, like expenses.
    sql`create table if not exists notes (
      id integer generated always as identity primary key,
      body text not null,
      updated_at timestamptz not null default now(),
      deleted_at timestamptz
    )`,
    sql`alter table notes add column if not exists who integer references people (id)`,
    sql`create table if not exists todos (
      id integer generated always as identity primary key,
      text text not null,
      who integer references people (id),
      done_at timestamptz,
      deleted_at timestamptz
    )`,
    sql`create table if not exists trip_settings (
      key text primary key,
      value jsonb not null,
      updated_at timestamptz not null default now()
    )`,
    sql`create table if not exists failed_unlocks (at timestamptz not null default now())`,
    sql`alter table failed_unlocks add column if not exists door text not null default 'trip'`,
  ]);
  try {
    await ready;
  } catch (e) {
    ready = null;
    throw e;
  }
  return sql;
}
