/** What an expense can be for. Shared by the form, the totals and the server. */
export const ITEMS = {
  diesel: "Diesel",
  rent: "Car rent",
  tolls: "Tolls",
  rooms: "Rooms",
  houseboat: "Houseboat",
  food: "Food",
  tickets: "Tickets, boat rides and parking",
  other: "Anything else",
} as const;
export type Item = keyof typeof ITEMS;

/** Everyone on the trip, for saying who paid. */
export const PEOPLE = ["Vijay", "Deepthi", "Balu", "Sudha", "Shekar", "Bhanu"] as const;
export type Person = (typeof PEOPLE)[number];
export const isPerson = (v: unknown): v is Person => PEOPLE.includes(v as Person);

/** How it was paid. Optional, so an expense may have none. */
export const METHODS = { cash: "Cash", upi: "UPI", card: "Card", online: "Online" } as const;
export type Method = keyof typeof METHODS;
const isMethod = (v: unknown): v is Method => typeof v === "string" && Object.hasOwn(METHODS, v);

export type Expense = { id: string; date: string; item: Item; amount: number; note: string; paidBy: Person; method?: Method | "";
  /** The devices it was added on and last changed on. Set by the server. */
  addedOn?: string | null;
  changedOn?: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Returns a clean expense, or null if anything in it is not usable. */
export function parseExpense(v: unknown): Expense | null {
  if (typeof v !== "object" || v === null) return null;
  const { id, date, item, amount, note, paidBy, method } = v as Record<string, unknown>;
  if (!isId(id) || typeof item !== "string" || !Object.hasOwn(ITEMS, item)) return null;
  if (!isPerson(paidBy)) return null;
  if (typeof date !== "string" || !/^20\d\d-\d\d-\d\d$/.test(date)) return null;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) return null;
  if (typeof amount !== "number" || !(amount >= 0.01 && amount <= 1e7)) return null;
  return { id, date, item: item as Item, amount: Math.round(amount * 100) / 100, note: typeof note === "string" ? note.trim().slice(0, 200) : "", paidBy, method: isMethod(method) ? method : "" };
}
