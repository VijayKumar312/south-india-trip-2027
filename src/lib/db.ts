import { neon } from "@neondatabase/serverless";

const connect = () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
};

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
    sql`create table if not exists trip_settings (
      key text primary key,
      value jsonb not null,
      updated_at timestamptz not null default now()
    )`,
    sql`create table if not exists failed_unlocks (at timestamptz not null default now())`,
  ]);
  try {
    await ready;
  } catch (e) {
    ready = null;
    throw e;
  }
  return sql;
}
