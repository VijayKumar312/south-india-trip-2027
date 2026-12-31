import { checkPasscode, remember } from "@/lib/access";
import { db } from "@/lib/db";

const MAX_FAILS = 20;

export async function POST(request: Request) {
  if (!process.env.TRIP_PASSCODE) return Response.json({ error: "setup" }, { status: 503 });
  const body = await request.json().catch(() => null);
  const passcode = typeof body?.passcode === "string" ? body.passcode.slice(0, 200) : "";
  const sql = await db();
  // Slows down anyone guessing. Devices that are already unlocked are not affected.
  const [{ n }] = await sql`select count(*)::int as n from failed_unlocks where at > now() - interval '15 minutes'`;
  if (n >= MAX_FAILS) return Response.json({ error: "wait" }, { status: 429 });
  if (!checkPasscode(passcode)) {
    await sql`insert into failed_unlocks default values`;
    return Response.json({ error: "wrong" }, { status: 401 });
  }
  await remember();
  return Response.json({ ok: true });
}
