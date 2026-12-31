import { useEffect, useSyncExternalStore } from "react";
import { parseExpense, type Expense } from "@/data/expense-items";

type Op = { put: Expense } | { del: string };
type Saved = { list: Expense[]; queue: Op[]; opened: boolean };
export type Access = "loading" | "ready" | "locked" | "setup" | "unreachable";
type State = {
  access: Access;
  /** The database's expenses with this phone's unsent changes on top, newest day first. */
  expenses: Expense[];
  /** Changes still waiting for a signal. */
  waiting: number;
  /** Set when an expense could not be saved at all. */
  rejected: boolean;
};

const KEY = "south-india-trip-expenses";
/** Proof that this device was unlocked. It is made from the passcode, but is not the passcode. */
const ACCESS_KEY = "south-india-trip-access";
const EMPTY: State = { access: "loading", expenses: [], waiting: 0, rejected: false };
const POLL_MS = 30_000;

let saved: Saved = { list: [], queue: [], opened: false };
let state = EMPTY;
let loaded = false, busy = false, again = false;
const subs = new Set<() => void>();

function publish(patch: Partial<State> = {}) {
  const byId = new Map(saved.list.map((e) => [e.id, e]));
  for (const op of saved.queue) {
    if ("put" in op) byId.set(op.put.id, op.put);
    else byId.delete(op.del);
  }
  const expenses = [...byId.values()].sort((a, b) => b.date.localeCompare(a.date));
  state = { ...state, expenses, waiting: saved.queue.length, ...patch };
  subs.forEach((f) => f());
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw) saved = { list: raw.list ?? [], queue: raw.queue ?? [], opened: !!raw.opened };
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

function send(url: string, init: { method?: string; body?: string } = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const key = localStorage.getItem(ACCESS_KEY);
    if (key) headers["x-trip-key"] = key;
  } catch {
    // The cookie still opens it
  }
  return fetch(url, { ...init, headers });
}
function keepKey(key: string | null) {
  try {
    if (key) localStorage.setItem(ACCESS_KEY, key);
    else localStorage.removeItem(ACCESS_KEY);
  } catch {
    // The cookie still opens it
  }
}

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
        const res = "put" in op
          ? await send("/api/expenses", { method: "PUT", body: JSON.stringify(op.put) })
          : await send(`/api/expenses?id=${op.del}`, { method: "DELETE" });
        if (!res.ok && res.status !== 400) return await stopped(res);
        const list = saved.list.filter((e) => e.id !== ("put" in op ? op.put.id : op.del));
        if (res.ok && "put" in op) list.unshift(op.put);
        store({ queue: saved.queue.filter((o) => o !== op), list: res.ok ? list : saved.list });
        publish(res.ok ? {} : { rejected: true });
      }
      const res = await send("/api/expenses");
      if (!res.ok) return await stopped(res);
      store({ list: (await res.json()).expenses, opened: true });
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
    store({ list: [], opened: false });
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
function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

/** Everyone's expenses, refreshed while the page is on screen. */
export function useExpenses() {
  const now = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(() => {
    if (!loaded) {
      loaded = true;
      load();
      publish(saved.opened ? { access: "ready" } : {});
    }
    const refresh = () => {
      if (document.visibilityState === "visible") void sync();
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
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      removeEventListener("online", refresh);
      removeEventListener("storage", otherTab);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return now;
}
export const retry = () => void sync();
