import { useSyncExternalStore } from "react";
import route from "@/data/route.json";
import { STOPS } from "@/data/stops";

/** Routing times are free-flow. Add a margin for towns, ghats and traffic. */
export const TIME_MARGIN = 1.2;
export const LONG_DAY_H = 9;

export type Trip = {
  nights: Record<string, number>;
  start: string;
  done: Record<string, boolean>;
  budget: Budget;
};
export type Budget = {
  people: number; rooms: number; room: number; houseboat: number; food: number; kmpl: number; fuel: number; extras: number;
};

const DEFAULTS: Trip = {
  nights: Object.fromEntries(STOPS.map((s) => [s.id, s.nights])),
  start: "",
  done: {},
  budget: { people: 4, rooms: 2, room: 3000, houseboat: 12000, food: 800, kmpl: 15, fuel: 108, extras: 12000 },
};

const KEY = "south-india-trip";
let state: Trip = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();

function read(): Trip {
  if (!loaded) {
    loaded = true;
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (raw)
        state = {
          nights: { ...DEFAULTS.nights, ...raw.nights },
          start: typeof raw.start === "string" ? raw.start : "",
          done: raw.done ?? {},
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
export const resetNights = () => setTrip({ nights: DEFAULTS.nights });

export const useTrip = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    read,
    () => DEFAULTS,
  );

export type Row = {
  id: string; arrive: number; leave: number; km: number; hours: number;
  /** Total driving on the day you arrive here, set on that day's last stop. */
  dayHours: number | null;
};

export function schedule(nights: Record<string, number>) {
  let day = 1, dayH = 0;
  const rows: Row[] = STOPS.map((s, i) => {
    const leg = i ? route[i - 1] : null;
    const hours = leg ? leg.h * TIME_MARGIN : 0;
    dayH += hours;
    const n = s.kind === "home" ? 0 : (nights[s.id] ?? 0);
    const row: Row = { id: s.id, arrive: day, leave: day + n, km: leg?.km ?? 0, hours, dayHours: null };
    if (n > 0 || i === STOPS.length - 1) {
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
export const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
export const fmtHours = (h: number) => {
  const q = Math.round(h * 4) / 4, H = Math.floor(q), m = Math.round((q - H) * 60);
  return H ? (m ? `${H} h ${m} min` : `${H} h`) : `${m} min`;
};
export const rupees = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
