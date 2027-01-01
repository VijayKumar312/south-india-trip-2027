import { isId } from "@/data/expense-items";
import { newId } from "@/lib/id";

const KEY = "south-india-trip-device";
type Hints = { userAgentData?: { getHighEntropyValues(k: string[]): Promise<{ model?: string }> } };

/** "iPhone", "Android SM-A546E" and so on. Phones other than Android keep their exact model to themselves. */
async function kind() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/Android/.test(ua)) {
    const model = await (navigator as Hints).userAgentData?.getHighEntropyValues(["model"]).then((h) => h.model, () => "");
    return model ? `Android ${model}` : "Android phone";
  }
  return /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows computer" : "Computer";
}

export type Device = { id: string; name: string };
/** Says which device a change comes from. */
export async function deviceHeaders(): Promise<Record<string, string>> {
  const { id, name } = await thisDevice();
  return { "x-trip-device": id, "x-trip-device-name": encodeURIComponent(name) };
}

let known: Promise<Device> | null = null;

/** This device. The number is made up once and kept, so two phones of the same model can be told apart. */
export function thisDevice() {
  known ??= (async () => {
    let id = "";
    try {
      id = localStorage.getItem(KEY) ?? "";
      if (!isId(id)) localStorage.setItem(KEY, (id = newId()));
    } catch {
      id ||= newId();
    }
    return { id, name: `${await kind()} #${id.slice(0, 4).toUpperCase()}` };
  })();
  return known;
}
