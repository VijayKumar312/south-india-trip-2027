import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

const COOKIE = "trip-access";
const sign = (passcode: string) => createHmac("sha256", passcode).update("south-india-trip").digest();

export function checkPasscode(given: string) {
  const real = process.env.TRIP_PASSCODE;
  return !!real && timingSafeEqual(sign(given), sign(real));
}

/**
 * Keeps this device open. The key goes in a cookie and is also returned for local storage,
 * so losing one of them does not bring the passcode question back. It stops working when the passcode changes.
 */
export async function remember() {
  const key = sign(process.env.TRIP_PASSCODE!).toString("hex");
  (await cookies()).set(COOKIE, key, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 400, path: "/api",
  });
  return key;
}

/** A response to send back if this visitor may not see expenses, otherwise null. */
export async function refuse(): Promise<Response | null> {
  const given = [(await cookies()).get(COOKIE)?.value, (await headers()).get("x-trip-key")];
  const real = process.env.TRIP_PASSCODE;
  if (!real) {
    // Open on your own machine, never on the public site
    return process.env.NODE_ENV === "development" ? null : Response.json({ error: "setup" }, { status: 503 });
  }
  const want = Buffer.from(sign(real).toString("hex"));
  const open = given.some((g) => {
    const got = Buffer.from(g ?? "");
    return got.length === want.length && timingSafeEqual(got, want);
  });
  return open ? null : Response.json({ error: "locked" }, { status: 401 });
}
