import { cleanName, isId } from "./expense-items";

export const NOTE_MAX = 5000;
/** A note everyone on the trip sees. `at` and `on` say when and where it was last changed. `on` is set by the server. */
export type TripNote = { id: string; body: string; /** Who added it, or empty. */ by?: string; at: string; on?: string };

/** Trimmed text, or an empty string if it is missing or too long. */
export const textOf = (v: unknown, max: number) => (typeof v === "string" && v.trim().length <= max ? v.trim() : "");

export function parseNote(v: unknown): { id: string; body: string; by: string } | null {
  const { id, body, by } = (v ?? {}) as Record<string, unknown>, text = textOf(body, NOTE_MAX);
  return isId(id) && text ? { id, body: text, by: cleanName(by) } : null;
}
