import { useSyncExternalStore } from "react";
import { PEOPLE } from "@/data/expense-items";
import { PLANS, type Plan } from "@/data/plans";

/** Routing times are free-flow. Add a margin for towns, ghats and traffic. */
export const TIME_MARGIN = 1.2;
export const LONG_DAY_H = 8;
/** The first leg, Wanaparthy to Mysuru, is driven overnight. */
export const NIGHT_LEG = 1;
export const NIGHT_START = "21:00";

export type Trip = {
  planId: string;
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
  nights: Object.fromEntries(PLANS.map((p) => [p.id, Object.fromEntries(p.stops.map((s) => [s.id, s.nights]))])),
  start: "2027-01-05",
  done: {},
  budget: { people: PEOPLE.length, rooms: 0, room: 0, houseboat: 0, food: 0, local: 0, kmpl: 18, fuel: 105, car: 2300, tolls: 3175, extras: 0 },
  km: {},
};

const KEY = "south-india-trip-v5";

/** Plans were numbered before their order changed. */
const OLD_IDS: Record<string, string> = { p1: "soul", p2: "trail", p3: "sunset" };
const renamed = <T,>(o: Record<string, T> = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [OLD_IDS[k] ?? k, v]));

/** Starting figures from earlier versions. A saved one that matches was never the visitor's own. */
const OLD_BUDGET: Partial<Record<keyof Budget, number[]>> = {
  people: [0, 4], rooms: [2], room: [3000], houseboat: [12000], food: [800], local: [15], kmpl: [15], fuel: [108], tolls: [3500], extras: [8500, 12000],
};
const dropOld = (b: Partial<Budget> = {}) =>
  Object.fromEntries(Object.entries(b).filter(([k, v]) => !OLD_BUDGET[k as keyof Budget]?.includes(v)));

let state: Trip = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();

function read(): Trip {
  if (!loaded) {
    loaded = true;
    try {
      const get = (k: string) => JSON.parse(localStorage.getItem(k) ?? "null");
      let raw = get(KEY);
      if (!raw) {
        // Before v3 there was a single plan, the Great Southern Trail
        const v4 = get("south-india-trip-v4"), v3 = get("south-india-trip-v3"), v2 = get("south-india-trip-v2"), v1 = get("south-india-trip");
        if (v4) raw = v4;
        else if (v3) raw = v3;
        else if (v2) raw = { ...v2, nights: { p2: v2.nights } };
        else if (v1) raw = { done: v1.done, budget: v1.budget };
        if (raw) {
          raw.budget = dropOld(raw.budget);
          raw.nights = renamed(raw.nights);
          raw.km = renamed(raw.km);
        }
      }
      if (raw)
        state = {
          // Every visit opens on Plan 1, whatever was open last time
          planId: DEFAULTS.planId,
          nights: Object.fromEntries(PLANS.map((p) => [p.id, { ...DEFAULTS.nights[p.id], ...raw.nights?.[p.id] }])),
          start: typeof raw.start === "string" ? raw.start : DEFAULTS.start,
          done: raw.done ?? {},
          km: raw.km ?? {},
          budget: { ...DEFAULTS.budget, ...raw.budget },
        };
    } catch {
      // Storage blocked or corrupt: carry on with the suggested plan.
    }
  }
  return state;
}

export function setTrip(patch: Partial<Trip>) {
  state = { ...read(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Not persisted, still works for this visit.
  }
  subs.forEach((f) => f());
}
export const setNights = (planId: string, id: string, n: number) => {
  const all = read().nights;
  setTrip({ nights: { ...all, [planId]: { ...all[planId], [id]: n } } });
};
export const resetNights = (planId: string) => setTrip({ nights: { ...read().nights, [planId]: DEFAULTS.nights[planId] } });

export const useTrip = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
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
