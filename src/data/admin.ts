import type { Choice, Expense } from "./expense-items";

/** What the admin page shows. */
export type AdminPerson = { id: number; name: string; active: boolean; entries: number; paid: number };
export type AdminDevice = { id: string; name: string; owner: number | null; entries: number; last: string };
export type LogEntry = {
  id: number;
  expenseId: string;
  at: string;
  action: "add" | "change" | "delete" | "restore";
  device: string;
  /** The expense as it was saved then, and before that. Null when nothing was recorded. */
  now: Omit<Expense, "id"> | null;
  before: Omit<Expense, "id"> | null;
  /** True on the row that deleted it, if it is still deleted. */
  canRestore: boolean;
};
export const TODO_MAX = 200;
/** `at` is when it was last changed. */
export type AdminNote = { id: number; body: string; by: string; at: string };
/** `who` is a person's id, or null for anyone. */
export type AdminTodo = { id: number; text: string; who: number | null; done: boolean };
export type AdminChoice = Choice & { entries: number };
export type AdminData = { people: AdminPerson[]; choices: { items: AdminChoice[]; methods: AdminChoice[] }; devices: AdminDevice[]; todos: AdminTodo[] };

export type AdminAction =
  | { do: "add"; name: string }
  | { do: "rename"; id: number; name: string }
  | { do: "remove" | "bring-back"; id: number }
  | { do: "add-choice"; kind: "item" | "method"; name: string }
  | { do: "rename-choice"; choice: string; name: string }
  | { do: "remove-choice" | "bring-back-choice"; choice: string }
  | { do: "owner"; device: string; id: number | null }
  | { do: "add-note"; body: string; who: number | null }
  | { do: "edit-note"; id: number; body: string; who: number | null }
  | { do: "add-todo"; text: string; who: number | null }
  | { do: "edit-todo"; id: number; text: string; who: number | null }
  | { do: "tick-todo"; id: number; done: boolean }
  | { do: "delete-note" | "delete-todo"; id: number }
  | { do: "restore"; expense: string };
