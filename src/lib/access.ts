import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

/** The trip passcode opens the expenses. The admin passcode opens only the admin page. */
const DOORS = {
  trip: { env: "TRIP_PASSCODE", cookie: "trip-access", path: "/api", salt: "south-india-trip" },
  admin: { env: "ADMIN_PASSCODE", cookie: "trip-admin", path: "/api/admin", salt: "south-india-trip admin" },
} as const;
export type Door = keyof typeof DOORS;

const real = (door: Door) => process.env[DOORS[door].env];
const sign = (passcode: string, door: Door) => createHmac("sha256", passcode).update(DOORS[door].salt).digest();
const cookieFor = (door: Door) => ({ httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: DOORS[door].path });

/** Why a door cannot be used at all, or null if it can. */
export function unusable(door: Door): "setup" | "same" | null {
  if (!real(door)) return "setup";
  // Otherwise everyone on the trip would be an admin
  return door === "admin" && real("admin") === real("trip") ? "same" : null;
}

export function checkPasscode(given: string, door: Door) {
  const passcode = real(door);
  return !!passcode && timingSafeEqual(sign(given, door), sign(passcode, door));
}

/**
 * Keeps this device open until the passcode changes. The trip page also puts the returned key in local storage,
 * so losing one of the two does not bring the passcode question back.
 */
export async function remember(door: Door) {
  const key = sign(real(door)!, door).toString("hex");
  (await cookies()).set(DOORS[door].cookie, key, { ...cookieFor(door), maxAge: 60 * 60 * 24 * 400 });
  return key;
}
export async function forget(door: Door) {
  (await cookies()).set(DOORS[door].cookie, "", { ...cookieFor(door), maxAge: 0 });
}

/** A response to send back if this visitor may not come in, otherwise null. */
export async function refuse(door: Door = "trip"): Promise<Response | null> {
  const given = [(await cookies()).get(DOORS[door].cookie)?.value, door === "trip" ? (await headers()).get("x-trip-key") : null];
  const passcode = real(door);
  // Open on our own machines, never on the public site
  if (!passcode && process.env.NODE_ENV === "development") return null;
  const why = unusable(door);
  if (!passcode || why) return Response.json({ error: why }, { status: 503 });
  const want = Buffer.from(sign(passcode, door).toString("hex"));
  const open = given.some((g) => {
    const got = Buffer.from(g ?? "");
    return got.length === want.length && timingSafeEqual(got, want);
  });
  return open ? null : Response.json({ error: "locked" }, { status: 401 });
}
