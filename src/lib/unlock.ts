import { checkPasscode, remember, unusable, type Door } from "@/lib/access";
import { db } from "@/lib/db";

const MAX_FAILS = 20;

/** Checks a passcode sent by the page, and keeps the device open if it is right. */
export async function tryPasscode(request: Request, door: Door): Promise<{ key: string } | Response> {
  const why = unusable(door);
  if (why) return Response.json({ error: why }, { status: 503 });
  const body = await request.json().catch(() => null);
  const passcode = typeof body?.passcode === "string" ? body.passcode.slice(0, 200) : "";
  const sql = await db();
  // Slows down anyone guessing. Devices that are already unlocked are not affected.
  const [{ n }] = await sql`select count(*)::int as n from failed_unlocks where door = ${door} and at > now() - interval '15 minutes'`;
  if (n >= MAX_FAILS) return Response.json({ error: "wait" }, { status: 429 });
  if (!checkPasscode(passcode, door)) {
    await sql`insert into failed_unlocks (door) values (${door})`;
    return Response.json({ error: "wrong" }, { status: 401 });
  }
  return { key: await remember(door) };
}
