import { useEffect, useSyncExternalStore } from "react";
import { FIRST_CHOICES, FIRST_PEOPLE, parseExpense, type Choices, type Expense, type Person } from "@/data/expense-items";
import { parseNote, type TripNote } from "@/data/notes";
import type { ExpensePage, Page } from "@/data/search";
import type { Changes, Settings } from "@/data/settings";
import { deviceHeaders } from "@/lib/device";
import { newId } from "@/lib/id";

type Op = { put: Expense } | { del: string } | { note: TripNote } | { delNote: string };
const request = (op: Op): [string, { method: string; body?: string }] => {
  if ("put" in op) return ["/api/expenses", { method: "PUT", body: JSON.stringify(op.put) }];
  if ("del" in op) return [`/api/expenses?id=${op.del}`, { method: "DELETE" }];
  if ("note" in op) return ["/api/notes", { method: "PUT", body: JSON.stringify(op.note) }];
  return [`/api/notes?id=${op.delNote}`, { method: "DELETE" }];
};
/** The lists as they are after a change. */
function apply(op: Op, list: Expense[], notes: TripNote[]): { list: Expense[]; notes: TripNote[] } {
  if ("put" in op) return { list: [op.put, ...list.filter((e) => e.id !== op.put.id)], notes };
  if ("del" in op) return { list: list.filter((e) => e.id !== op.del), notes };
  if ("note" in op) return { list, notes: [op.note, ...notes.filter((n) => n.id !== op.note.id)] };
  return { list, notes: notes.filter((n) => n.id !== op.delNote) };
}
type Saved = {
  list: Expense[];
  notes: TripNote[];
  people: Person[];
  choices: Choices;
  queue: Op[];
  opened: boolean;
  /** Shared choices as last seen in the database. */
  settings: Settings;
  /** Choices made here and not sent yet. */
  pending: Changes;
  /** Choices from before they were shared. They only fill gaps. */
  seed: Settings;
};
export type Access = "loading" | "ready" | "locked" | "setup" | "unreachable";
type State = {
  access: Access;
  /** The database's expenses with this phone's unsent changes on top, newest day first. */
  expenses: Expense[];
  /** Shared notes, last changed first. */
  notes: TripNote[];
  people: Person[];
  choices: Choices;
  settings: Settings;
  /** Changes still waiting for a signal. */
  waiting: number;
  /** Set when an expense could not be saved at all. */
  rejected: boolean;
};

const KEY = "south-india-trip-expenses";
/** Proof that this device was unlocked. It is made from the passcode, but is not the passcode. */
const ACCESS_KEY = "south-india-trip-access";
const FIRST: Person[] = FIRST_PEOPLE.map((name) => ({ name, active: true }));
const EMPTY: State = { access: "loading", expenses: [], notes: [], people: FIRST, choices: FIRST_CHOICES, settings: {}, waiting: 0, rejected: false };
const POLL_MS = 30_000;
const TYPING_MS = 700;

let saved: Saved = { list: [], notes: [], people: FIRST, choices: FIRST_CHOICES, queue: [], opened: false, settings: {}, pending: {}, seed: {} };
let state = EMPTY;
let loaded = false, busy = false, again = false;
const subs = new Set<() => void>();

/** The database's choices with this phone's unsent ones on top. */
function mergeSettings(): Settings {
  const all = { ...saved.seed, ...saved.settings, ...saved.pending };
  return Object.fromEntries(Object.entries(all).filter((e): e is [string, Settings[string]] => e[1] !== null));
}

/** The one already shown if nothing in it changed, so the page does not redraw or ask again for every check. */
const steady = <T,>(next: T, shown: T) => (JSON.stringify(next) === JSON.stringify(shown) ? shown : next);

function publish(patch: Partial<State> = {}) {
  const merged = saved.queue.reduce((now, op) => apply(op, now.list, now.notes), { list: saved.list, notes: saved.notes });
  const expenses = steady([...merged.list].sort((a, b) => b.date.localeCompare(a.date)), state.expenses);
  const notes = steady(merged.notes, state.notes);
  const settings = steady(mergeSettings(), state.settings);
  const people = steady(saved.people, state.people);
  const choices = steady(saved.choices, state.choices);
  state = { ...state, expenses, notes, people, choices, settings, waiting: saved.queue.length + Object.keys(saved.pending).length, ...patch };
  subs.forEach((f) => f());
}

function load() {
  loaded = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw) saved = { list: raw.list ?? [], notes: raw.notes ?? [], people: raw.people ?? FIRST, choices: raw.choices ?? FIRST_CHOICES, queue: raw.queue ?? [], opened: !!raw.opened, settings: raw.settings ?? {}, pending: raw.pending ?? {}, seed: raw.seed ?? {} };
  } catch {
    // Nothing readable: start from the database
  }
}
function store(next: Partial<Saved>) {
  saved = { ...saved, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Not kept on this phone, still sent to the database
  }
}

async function send(url: string, init: { method?: string; body?: string } = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.method) Object.assign(headers, await deviceHeaders());
  try {
    const key = localStorage.getItem(ACCESS_KEY);
    if (key) headers["x-trip-key"] = key;
  } catch {
    // The cookie still opens it
  }
  return fetch(url, { ...init, headers, keepalive: !!init.body });
}
function keepKey(key: string | null) {
  try {
    if (key) localStorage.setItem(ACCESS_KEY, key);
    else localStorage.removeItem(ACCESS_KEY);
  } catch {
    // The cookie still opens it
  }
}

const withChanges = (settings: Settings, changes: Changes) =>
  Object.fromEntries(Object.entries({ ...settings, ...changes }).filter((e): e is [string, Settings[string]] => e[1] !== null));

/** Sends waiting changes in order, then fetches everyone's expenses. */
async function sync() {
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  try {
    do {
      again = false;
      while (saved.queue.length) {
        const op = saved.queue[0];
        const res = await send(...request(op));
        if (!res.ok && res.status !== 400) return await stopped(res);
        store({ queue: saved.queue.filter((o) => o !== op), ...(res.ok && apply(op, saved.list, saved.notes)) });
        publish(res.ok ? {} : { rejected: true });
      }
      const { pending, seed } = saved;
      if (Object.keys(pending).length || Object.keys(seed).length) {
        const res = await send("/api/settings", { method: "PUT", body: JSON.stringify({ set: pending, seed }) });
        if (!res.ok && res.status !== 400) return await stopped(res);
        // Keep anything that was changed again while this was on its way
        const left = Object.fromEntries(Object.entries(saved.pending).filter(([k, v]) => v !== pending[k]));
        store({ pending: left, seed: {}, settings: res.ok ? withChanges(saved.settings, pending) : saved.settings });
      }
      const res = await send("/api/expenses");
      if (!res.ok) return await stopped(res);
      const { expenses, notes, people, choices, settings } = await res.json();
      store({ list: expenses, notes, people, choices, settings, opened: true });
      publish({ access: "ready" });
    } while (again);
  } catch {
    // No signal. Carry on with what this phone has.
    publish({ access: saved.opened ? "ready" : "unreachable" });
  } finally {
    busy = false;
  }
}

async function stopped(res: Response) {
  if (res.status === 401) {
    // Unsent changes stay, and go out once the passcode is entered
    keepKey(null);
    store({ list: [], notes: [], opened: false });
    publish({ access: "locked" });
    return;
  }
  const { error } = await res.json().catch(() => ({ error: "" }));
  publish({ access: error === "setup" ? "setup" : saved.opened ? "ready" : "unreachable" });
}

function push(op: Op) {
  store({ queue: [...saved.queue, op] });
  publish({ rejected: false });
  void sync();
}
/** Returns false if the expense is not complete. */
export function saveExpense(e: Omit<Expense, "id"> & { id?: string }) {
  const clean = parseExpense({ ...e, id: e.id ?? newId() });
  if (clean) push({ put: clean });
  return !!clean;
}
export const deleteExpense = (id: string) => push({ del: id });

/** Returns false if there is nothing to save. */
export function saveNote(body: string, by: string, id = newId()) {
  const note = parseNote({ id, body, by });
  if (note) push({ note: { ...note, at: new Date().toISOString() } });
  return !!note;
}
export const deleteNote = (id: string) => push({ delNote: id });

let typing: ReturnType<typeof setTimeout> | undefined;
export function saveSettings(changes: Changes) {
  store({ pending: { ...saved.pending, ...changes } });
  publish();
  // Wait for a pause, so typing a price does not send every digit
  clearTimeout(typing);
  typing = setTimeout(() => void sync(), TYPING_MS);
}
export function seedSettings(seed: Settings) {
  store({ seed });
  publish();
}
export function settingsNow(): Settings {
  if (!loaded) {
    load();
    state = { ...state, people: saved.people, choices: saved.choices, settings: mergeSettings() };
  }
  return state.settings;
}

/** Asks the server for one page of a list. Null when it cannot be reached. */
async function find<T>(url: string, q: string, page: number): Promise<T | null> {
  try {
    const res = await send(`${url}?${new URLSearchParams({ q, page: String(page) })}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export const findExpenses = (q: string, page: number) => find<ExpensePage>("/api/expenses/search", q, page);
export const findNotes = (q: string, page: number) => find<Page<TripNote>>("/api/notes", q, page);

/** How many of us are going. */
export const peopleNow = () => (settingsNow(), Math.max(1, state.people.filter((p) => p.active).length));

export async function unlock(passcode: string): Promise<"ok" | "wrong" | "wait" | "failed"> {
  try {
    const res = await send("/api/unlock", { method: "POST", body: JSON.stringify({ passcode }) });
    if (res.ok) {
      keepKey((await res.json()).key);
      await sync();
      return "ok";
    }
    return res.status === 401 ? "wrong" : res.status === 429 ? "wait" : "failed";
  } catch {
    return "failed";
  }
}

// crypto.randomUUID is missing when a phone opens the dev site over plain http
export const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export const useShared = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

/** Keeps this phone and the database in step while the page is on screen. Used once, by the app shell. */
export function useSync() {
  useEffect(() => {
    if (!loaded) load();
    publish(saved.opened ? { access: "ready" } : {});
    const refresh = () => {
      if (document.visibilityState === "visible") void sync();
    };
    const hide = () => {
      // Do not lose the last edit when the app is closed straight after it
      if (document.visibilityState === "hidden" && Object.keys(saved.pending).length) void sync();
      else refresh();
    };
    const otherTab = (e: StorageEvent) => {
      if (e.key === KEY) {
        load();
        publish();
      }
    };
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    addEventListener("online", refresh);
    addEventListener("storage", otherTab);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(timer);
      removeEventListener("online", refresh);
      removeEventListener("storage", otherTab);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
}
export const retry = () => void sync();
