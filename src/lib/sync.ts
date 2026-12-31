import { useEffect, useSyncExternalStore } from "react";
import { parseExpense, type Expense } from "@/data/expense-items";
import type { Changes, Settings } from "@/data/settings";
import { thisDevice } from "@/lib/device";
import { newId } from "@/lib/id";

type Op = { put: Expense } | { del: string };
type Saved = {
  list: Expense[];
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
  settings: Settings;
  /** Changes still waiting for a signal. */
  waiting: number;
  /** Set when an expense could not be saved at all. */
  rejected: boolean;
};

const KEY = "south-india-trip-expenses";
/** Proof that this device was unlocked. It is made from the passcode, but is not the passcode. */
const ACCESS_KEY = "south-india-trip-access";
const EMPTY: State = { access: "loading", expenses: [], settings: {}, waiting: 0, rejected: false };
const POLL_MS = 30_000;
const TYPING_MS = 700;

let saved: Saved = { list: [], queue: [], opened: false, settings: {}, pending: {}, seed: {} };
let state = EMPTY;
let loaded = false, busy = false, again = false;
const subs = new Set<() => void>();

/** The database's choices with this phone's unsent ones on top. */
function mergeSettings(): Settings {
  const all = { ...saved.seed, ...saved.settings, ...saved.pending };
  return Object.fromEntries(Object.entries(all).filter((e): e is [string, Settings[string]] => e[1] !== null));
}

function publish(patch: Partial<State> = {}) {
  const byId = new Map(saved.list.map((e) => [e.id, e]));
  for (const op of saved.queue) {
    if ("put" in op) byId.set(op.put.id, op.put);
    else byId.delete(op.del);
  }
  const expenses = [...byId.values()].sort((a, b) => b.date.localeCompare(a.date));
  const next = mergeSettings();
  // Same object while nothing changed, so the page does not redraw for every check
  const settings = JSON.stringify(next) === JSON.stringify(state.settings) ? state.settings : next;
  state = { ...state, expenses, settings, waiting: saved.queue.length + Object.keys(saved.pending).length, ...patch };
  subs.forEach((f) => f());
}

function load() {
  loaded = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw) saved = { list: raw.list ?? [], queue: raw.queue ?? [], opened: !!raw.opened, settings: raw.settings ?? {}, pending: raw.pending ?? {}, seed: raw.seed ?? {} };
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
  if (init.method) {
    const device = await thisDevice();
    headers["x-trip-device"] = device.id;
    headers["x-trip-device-name"] = encodeURIComponent(device.name);
  }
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
        const res = "put" in op
          ? await send("/api/expenses", { method: "PUT", body: JSON.stringify(op.put) })
          : await send(`/api/expenses?id=${op.del}`, { method: "DELETE" });
        if (!res.ok && res.status !== 400) return await stopped(res);
        const list = saved.list.filter((e) => e.id !== ("put" in op ? op.put.id : op.del));
        if (res.ok && "put" in op) list.unshift(op.put);
        store({ queue: saved.queue.filter((o) => o !== op), list: res.ok ? list : saved.list });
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
      const { expenses, settings } = await res.json();
      store({ list: expenses, settings, opened: true });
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
    state = { ...state, settings: mergeSettings() };
  }
  return state.settings;
}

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
