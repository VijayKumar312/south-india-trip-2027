import { forget } from "@/lib/access";
import { tryPasscode } from "@/lib/unlock";

export async function POST(request: Request) {
  const result = await tryPasscode(request, "admin");
  // The cookie is enough here, so the key stays out of reach of the page
  return result instanceof Response ? result : Response.json({ ok: true });
}

/** Closes the admin page on this device. */
export async function DELETE() {
  await forget("admin");
  return Response.json({ ok: true });
}
