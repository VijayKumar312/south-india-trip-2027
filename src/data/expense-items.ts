/** What an expense can be for. The ones here have estimates, or a place in the totals. */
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

/** Who the trip starts with. After that the list lives in the database, and changes on the admin page. */
export const FIRST_PEOPLE = ["Vijay", "Deepthi", "Balu", "Sudha", "Shekar", "Bhanu"];
/** Someone removed stays listed as not active, so their expenses still have a name. */
export type Person = { name: string; active: boolean };
export const NAME_MAX = 30;
export const CHOICE_MAX = 40;
/** A usable name, or an empty string. */
export const cleanName = (v: unknown, max = NAME_MAX) => {
  const name = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  return name.length <= max ? name : "";
};

/** How it was paid, which is optional. */
export const METHODS = { cash: "Cash", upi: "UPI", card: "Card", online: "Online" } as const;

/**
 * One value to choose under "For" or "Paid with". ITEMS and METHODS are what the trip starts with.
 * After that both lists live in the database, and change on the admin page. Expenses store the id, so renaming is safe.
 */
export type Choice = { id: string; name: string; active: boolean };
export type Choices = { items: Choice[]; methods: Choice[] };
const first = (names: Record<string, string>) => Object.entries(names).map(([id, name]) => ({ id, name, active: true }));
export const FIRST_CHOICES: Choices = { items: first(ITEMS), methods: first(METHODS) };
export const nameOf = (list: Choice[], id: string) => list.find((c) => c.id === id)?.name ?? "";

export type Expense = { id: string; date: string; item: string; amount: number; note: string; paidBy: string; method?: string;
  /** The devices it was added on and last changed on. Set by the server. */
  addedOn?: string | null;
  changedOn?: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CHOICE = /^[a-z0-9-]{1,40}$/;
export const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Returns a clean expense, or null if anything in it is not usable. */
export function parseExpense(v: unknown): Expense | null {
  if (typeof v !== "object" || v === null) return null;
  const { id, date, item, amount, note, paidBy, method } = v as Record<string, unknown>;
  if (!isId(id) || typeof item !== "string" || !CHOICE.test(item)) return null;
  // Whether this person, and what it is for, exist is for the server to say
  const payer = cleanName(paidBy);
  if (!payer) return null;
  if (typeof date !== "string" || !/^20\d\d-\d\d-\d\d$/.test(date)) return null;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) return null;
  if (typeof amount !== "number" || !(amount >= 0.01 && amount <= 1e7)) return null;
  return { id, date, item, amount: Math.round(amount * 100) / 100, note: typeof note === "string" ? note.trim().slice(0, 200) : "", paidBy: payer, method: typeof method === "string" && CHOICE.test(method) ? method : "" };
}
