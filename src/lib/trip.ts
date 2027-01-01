import { useSyncExternalStore } from "react";
import { FIRST_PEOPLE } from "@/data/expense-items";
import { PLANS, type Plan } from "@/data/plans";
import type { Changes, Settings } from "@/data/settings";
import { peopleNow, saveSettings, seedSettings, settingsNow, subscribe } from "@/lib/sync";

/** Routing times are free-flow. Add a margin for towns, ghats and traffic. */
export const TIME_MARGIN = 1.2;
export const LONG_DAY_H = 8;
/** The first leg, Wanaparthy to Mysuru, is driven overnight. */
export const NIGHT_LEG = 1;
export const NIGHT_START = "21:00";

export type Trip = {
  /** The plan on this screen. */
  planId: string;
  /** The plan the group is following, which every visit opens on. */
  groupPlanId: string;
  /** Nights per stop, for each plan. */
  nights: Record<string, Record<string, number>>;
  start: string;
  done: Record<string, boolean>;
  budget: Budget;
  /** Your own distance for a plan. Without one, the mapped route is used. */
  km: Record<string, number>;
};
export type Budget = {
  people: number; rooms: number; room: number; houseboat: number; food: number; local: number; kmpl: number; fuel: number; car: number; tolls: number; extras: number;
};

/**
 * Tolls with FASTag, from plaza rates published between 2024 and 2026, added up:
 * Pullur to Mysuru and on to Bandipur 1,195, Kanyakumari to Pullur on NH44 1,785,
 * Devikulam 35 and Thiruvallam 160.
 */
const DEFAULTS: Trip = {
  planId: PLANS[0].id,
  groupPlanId: PLANS[0].id,
  nights: Object.fromEntries(PLANS.map((p) => [p.id, Object.fromEntries(p.stops.map((s) => [s.id, s.nights]))])),
  start: "2027-01-05",
  done: {},
  budget: { people: FIRST_PEOPLE.length, rooms: 0, room: 0, houseboat: 0, food: 0, local: 0, kmpl: 18, fuel: 105, car: 2300, tolls: 3175, extras: 0 },
  km: {},
};

/** One entry per choice, named as in data/settings.ts. */
function flatten(t: Trip): Settings {
  const out: Settings = { start: t.start };
  for (const [plan, stops] of Object.entries(t.nights)) for (const [stop, n] of Object.entries(stops)) out[`nights.${plan}.${stop}`] = n;
  for (const [task, done] of Object.entries(t.done)) out[`done.${task}`] = done;
  for (const [field, n] of Object.entries(t.budget)) out[`budget.${field}`] = n;
  for (const [plan, n] of Object.entries(t.km)) out[`km.${plan}`] = n;
  return out;
}
function difference(from: Trip, to: Trip) {
  const a = flatten(from), b = flatten(to), out: Changes = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) out[k] = b[k] ?? null;
  return out;
}
/** The suggested trip with the group's choices on top. Anything unknown is ignored. */
function build(settings: Settings, viewing: string | null, people: number): Trip {
  const t: Trip = { ...DEFAULTS, nights: Object.fromEntries(Object.entries(DEFAULTS.nights).map(([p, n]) => [p, { ...n }])), done: {}, km: {}, budget: { ...DEFAULTS.budget, people } };
  for (const [key, v] of Object.entries(settings)) {
    const [kind, a, b] = key.split(".");
    if (kind === "plan" && PLANS.some((p) => p.id === v)) t.groupPlanId = v as string;
    else if (kind === "start" && typeof v === "string") t.start = v;
    else if (kind === "nights" && typeof v === "number" && t.nights[a]?.[b] !== undefined) t.nights[a][b] = v;
    else if (kind === "done" && typeof v === "boolean") t.done[a] = v;
    else if (kind === "budget" && typeof v === "number" && a in t.budget) t.budget[a as keyof Budget] = v;
    else if (kind === "km" && typeof v === "number") t.km[a] = v;
  }
  t.planId = viewing ?? t.groupPlanId;
  return t;
}

// Looking at another plan stays on this screen, until someone makes it the group's plan
let viewing: string | null = null;
let from: Settings | null = null, count = 0, trip = DEFAULTS;

function read(): Trip {
  const settings = settingsNow(), people = peopleNow();
  if (settings !== from || people !== count || trip.planId !== (viewing ?? trip.groupPlanId)) {
    from = settings;
    count = people;
    trip = build(settings, viewing, people);
  }
  return trip;
}

const watchers = new Set<() => void>();
export function setTrip(patch: Partial<Omit<Trip, "planId" | "groupPlanId">>) {
  const now = read(), changes = difference(now, { ...now, ...patch });
  if (Object.keys(changes).length) saveSettings(changes);
}
export function viewPlan(id: string) {
  viewing = id;
  watchers.forEach((f) => f());
}
export const followPlan = (id: string) => saveSettings({ plan: id });
export const setNights = (planId: string, id: string, n: number) => {
  const all = read().nights;
  setTrip({ nights: { ...all, [planId]: { ...all[planId], [id]: n } } });
};
export const resetNights = (planId: string) => setTrip({ nights: { ...read().nights, [planId]: DEFAULTS.nights[planId] } });

/** Choices this phone made before they were shared. They fill gaps, and never replace what the group has set. */
export function bringOldChoices() {
  const OLD = "south-india-trip-v5";
  try {
    const raw = JSON.parse(localStorage.getItem(OLD) ?? "null");
    if (!raw) return;
    const old: Trip = {
      ...DEFAULTS,
      nights: Object.fromEntries(PLANS.map((p) => [p.id, { ...DEFAULTS.nights[p.id], ...raw.nights?.[p.id] }])),
      start: typeof raw.start === "string" ? raw.start : DEFAULTS.start,
      done: raw.done ?? {},
      km: raw.km ?? {},
      budget: { ...DEFAULTS.budget, ...raw.budget },
    };
    const seed = Object.fromEntries(Object.entries(difference(DEFAULTS, old)).filter((e): e is [string, Settings[string]] => e[1] !== null));
    if (Object.keys(seed).length) seedSettings(seed);
    localStorage.removeItem(OLD);
  } catch {
    // Nothing usable from before
  }
}

export const useTrip = () =>
  useSyncExternalStore(
    (f) => {
      const stop = subscribe(f);
      watchers.add(f);
      return () => {
        stop();
        watchers.delete(f);
      };
    },
    read,
    () => DEFAULTS,
  );

/** The chosen plan with its nights and worked-out days. */
export function usePlan() {
  const trip = useTrip();
  const plan = PLANS.find((p) => p.id === trip.planId) ?? PLANS[0];
  const nights = trip.nights[plan.id];
  return { trip, plan, nights, days: schedule(plan, nights) };
}

export type Row = {
  id: string; arrive: number; leave: number; km: number; hours: number;
  /** Total driving on the day you arrive here, set on that day's last stop. */
  dayHours: number | null;
};

export function schedule(plan: Plan, nights: Record<string, number>) {
  let day = 1, dayH = 0;
  const rows: Row[] = plan.stops.map((s, i) => {
    if (i === NIGHT_LEG) day += 1;
    const leg = i ? plan.legs[i - 1] : null;
    const hours = leg ? leg.h * TIME_MARGIN : 0;
    dayH += hours;
    const n = s.kind === "home" ? 0 : (nights[s.id] ?? 0);
    const row: Row = { id: s.id, arrive: day, leave: day + n, km: leg?.km ?? 0, hours, dayHours: null };
    if (n > 0 || i === NIGHT_LEG || i === plan.stops.length - 1) {
      row.dayHours = dayH;
      dayH = 0;
    }
    day += n;
    return row;
  });
  return { rows, days: day, nights: day - 1, km: rows.reduce((a, r) => a + r.km, 0), longest: Math.max(...rows.map((r) => r.dayHours ?? 0)) };
}

export function dateFor(start: string, day: number) {
  const [y, m, d] = start.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d + day - 1);
}
/** Which day of the trip a date is, or null if it falls before the trip. */
export function dayOf(start: string, date: string) {
  const a = Date.parse(start), b = Date.parse(date);
  return b >= a ? Math.round((b - a) / 864e5) + 1 : null;
}
export function today() {
  const d = new Date(), two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
// Written out by hand so the server and every browser produce identical text
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (d: Date) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const fmtHours = (h: number) => {
  const q = Math.round(h * 4) / 4, H = Math.floor(q), m = Math.round((q - H) * 60);
  return H ? (m ? `${H} h ${m} min` : `${H} h`) : `${m} min`;
};
export const rupees = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
