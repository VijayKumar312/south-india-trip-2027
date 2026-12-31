import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "trip-access";
const sign = (passcode: string) => createHmac("sha256", passcode).update("south-india-trip").digest();

export function checkPasscode(given: string) {
  const real = process.env.TRIP_PASSCODE;
  return !!real && timingSafeEqual(sign(given), sign(real));
}

export async function remember() {
  (await cookies()).set(COOKIE, sign(process.env.TRIP_PASSCODE!).toString("hex"), {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 90, path: "/api",
  });
}

/** A response to send back if this visitor may not see expenses, otherwise null. */
export async function refuse(): Promise<Response | null> {
  const given = (await cookies()).get(COOKIE)?.value ?? "";
  const real = process.env.TRIP_PASSCODE;
  if (!real) {
    // Open on your own machine, never on the public site
    return process.env.NODE_ENV === "development" ? null : Response.json({ error: "setup" }, { status: 503 });
  }
  const want = Buffer.from(sign(real).toString("hex")), got = Buffer.from(given);
  return got.length === want.length && timingSafeEqual(got, want) ? null : Response.json({ error: "locked" }, { status: 401 });
}
