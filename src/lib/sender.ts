import { isId } from "@/data/expense-items";

/** The device a change came from, as it describes itself. Good for spotting mix-ups, but not proof. */
export function sender(request: Request) {
  const id = request.headers.get("x-trip-device");
  let name = "";
  try {
    name = decodeURIComponent(request.headers.get("x-trip-device-name") ?? "").slice(0, 80);
  } catch {
    // Not readable, so it is left out
  }
  return { id: isId(id) ? id : "", name: name || "Unknown device" };
}
